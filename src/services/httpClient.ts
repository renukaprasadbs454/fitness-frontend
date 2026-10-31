import { ApiError, requestJson, uploadMultipart, type RequestJsonOptions, type UploadMultipartOptions } from "./apiClient";
import { refreshSession } from "./auth.service";
import { clearAuthSession, loadAuthSession, saveAuthSession } from "./sessionStorage";
import type { useAppStore as UseAppStore } from "@/store/appStore";

// Lazy/dynamic import (not a static top-level import) is deliberate: httpClient
// is imported by nearly every domain service, and appStore imports one of
// those services (user.service, for refreshProfile) — a static import of the
// store here would create a require cycle (appStore -> user.service ->
// httpClient -> appStore). Deferring the import until first use breaks it.
async function getStore(): Promise<typeof UseAppStore> {
  const mod = await import("@/store/appStore");
  return mod.useAppStore;
}

let refreshPromise: Promise<string | null> | null = null;

async function performRefresh(): Promise<string | null> {
  const useAppStore = await getStore();
  const inMemorySession = useAppStore.getState().authSession;
  const storedSession = inMemorySession?.refreshToken ? null : await loadAuthSession();
  const currentSession = inMemorySession?.refreshToken ? inMemorySession : storedSession;
  const currentRefreshToken = currentSession?.refreshToken;

  if (!currentRefreshToken) {
    return null;
  }

  try {
    const nextSession = await refreshSession(currentRefreshToken);

    if (!nextSession) {
      return null;
    }

    useAppStore.setState((state) => ({
      authSession: nextSession,
      authUser: nextSession.user ?? state.authUser,
      isAuthenticated: true,
      authStatus: "authenticated"
    }));
    await saveAuthSession(nextSession);

    return nextSession.accessToken;
  } catch {
    return null;
  }
}

async function refreshAccessTokenOnce(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

export async function refreshAccessTokenForLiveConnection(): Promise<string | null> {
  return refreshAccessTokenOnce();
}

async function forceLocalLogout() {
  const useAppStore = await getStore();
  await clearAuthSession();
  useAppStore.setState({
    isAuthenticated: false,
    authStatus: "unauthenticated",
    authSession: null,
    authUser: null
  });
}

export async function authedRequest<T>(opts: Omit<RequestJsonOptions, "accessToken">): Promise<T> {
  const useAppStore = await getStore();
  let accessToken = useAppStore.getState().authSession?.accessToken;
  if (!accessToken) {
    const storedSession = await loadAuthSession();
    if (storedSession?.accessToken) {
      accessToken = storedSession.accessToken;
      useAppStore.setState((state) => ({
        authSession: storedSession,
        authUser: storedSession.user ?? state.authUser,
        isAuthenticated: true,
        authStatus: "authenticated"
      }));
    }
  }

  try {
    return await requestJson<T>({ ...opts, accessToken });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const newAccessToken = await refreshAccessTokenOnce();

      if (newAccessToken) {
        return requestJson<T>({ ...opts, accessToken: newAccessToken });
      }

      await forceLocalLogout();
    }

    throw error;
  }
}

export async function authedUpload<T>(opts: Omit<UploadMultipartOptions, "accessToken">): Promise<T> {
  const useAppStore = await getStore();
  const accessToken = useAppStore.getState().authSession?.accessToken;

  try {
    return await uploadMultipart<T>({ ...opts, accessToken });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const newAccessToken = await refreshAccessTokenOnce();

      if (newAccessToken) {
        return uploadMultipart<T>({ ...opts, accessToken: newAccessToken });
      }

      await forceLocalLogout();
    }

    throw error;
  }
}
