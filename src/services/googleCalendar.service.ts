import { Platform } from "react-native";
import Constants from "expo-constants";
import { ApiError } from "./apiClient";
import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type GoogleCalendarStatus = {
  connected: boolean;
  googleAccountId?: string | null;
  scope?: string | null;
  connectedAt?: string | null;
};

type GoogleOAuthConfig = {
  scope: string;
  clientIds: { android: string | null; ios: string | null; web: string | null };
};

type ExchangePlatform = "ANDROID" | "IOS" | "WEB";

export type GoogleCalendarConnectResult = { status: "connected" } | { status: "cancelled" } | { status: "denied" };

/** An error with a message that is safe to show to the user as-is. */
export class GoogleCalendarError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GoogleCalendarError";
  }
}

// Google's public OAuth 2.0 endpoints (the same values expo-auth-session's Google
// provider uses). Only the authorization endpoint is used from the app — the code
// exchange and all token handling happen on the backend.
const GOOGLE_DISCOVERY = {
  authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenEndpoint: "https://oauth2.googleapis.com/token",
  revocationEndpoint: "https://oauth2.googleapis.com/revoke"
};

// Backend enum values for POST /calendar/google/exchange.
const EXCHANGE_PLATFORMS: Partial<Record<typeof Platform.OS, ExchangePlatform>> = {
  android: "ANDROID",
  ios: "IOS",
  web: "WEB"
};

if (Platform.OS === "web") {
  // On web the authorization happens in a popup that loads this app at the redirect
  // URI; this hands the result back to the opener tab and closes the popup.
  import("expo-web-browser")
    .then((WebBrowser) => WebBrowser.maybeCompleteAuthSession())
    .catch(() => undefined);
}

export async function getGoogleCalendarStatus(): Promise<GoogleCalendarStatus> {
  const response = await authedRequest<ApiEnvelope<GoogleCalendarStatus>>({ path: "/calendar/google/status" });
  return response.data;
}

async function getGoogleOAuthConfig(): Promise<GoogleOAuthConfig> {
  const response = await authedRequest<ApiEnvelope<GoogleOAuthConfig>>({ path: "/calendar/google/connect/start" });
  return response.data;
}

async function exchangeAuthorizationCode(body: {
  platform: ExchangePlatform;
  code: string;
  codeVerifier: string;
  redirectUri: string;
}) {
  await authedRequest<ApiEnvelope<{ connected: boolean; googleAccountId: string | null }>>({
    path: "/calendar/google/exchange",
    method: "POST",
    body
  });
}

export async function disconnectGoogleCalendar(): Promise<void> {
  await authedRequest<ApiEnvelope<{ connected: boolean }>>({ path: "/calendar/google", method: "DELETE" });
}

/**
 * Runs Google's authorization in the system browser (Authorization Code + PKCE + state)
 * and hands the resulting code to the backend, which exchanges and stores the tokens.
 * No Google access/refresh token ever reaches the app.
 */
export async function connectGoogleCalendar(): Promise<GoogleCalendarConnectResult> {
  const platform = EXCHANGE_PLATFORMS[Platform.OS];
  if (!platform) {
    throw new GoogleCalendarError("Google Calendar can't be connected on this platform.");
  }

  const config = await getGoogleOAuthConfig();
  const clientId = config.clientIds[platform.toLowerCase() as keyof GoogleOAuthConfig["clientIds"]];
  if (!clientId) {
    throw new GoogleCalendarError("Google Calendar isn't set up for this platform yet.");
  }

  // expo-auth-session loads the expo-web-browser native module on import, which only
  // exists in builds made after it was added — importing lazily keeps the calendar
  // screen usable on older dev builds (Connect then fails with a friendly message).
  const { AuthRequest, Prompt, ResponseType, makeRedirectUri } = await import("expo-auth-session");

  const request = new AuthRequest({
    clientId,
    redirectUri: makeRedirectUri(resolveNativeRedirect()),
    scopes: config.scope.split(/\s+/).filter(Boolean),
    responseType: ResponseType.Code,
    usePKCE: true,
    // The backend requires a refresh token. Google only issues one for offline access,
    // and only on a consented grant — forcing consent guarantees it on every connect.
    prompt: Prompt.Consent,
    extraParams: { access_type: "offline" }
  });

  const result = await request.promptAsync(GOOGLE_DISCOVERY);

  if (result.type === "cancel" || result.type === "dismiss") {
    return { status: "cancelled" };
  }

  if (result.type === "locked") {
    throw new GoogleCalendarError("Another sign-in is still in progress. Please try again.");
  }

  if (result.type !== "success") {
    if (result.type === "error" && result.error?.code === "access_denied") {
      return { status: "denied" };
    }
    // Covers state mismatch and any other OAuth error; details are intentionally not shown.
    throw new GoogleCalendarError("Google sign-in couldn't be completed. Please try again.");
  }

  const code = result.params.code;
  if (!code || !request.codeVerifier) {
    throw new GoogleCalendarError("Google didn't return an authorization code. Please try again.");
  }

  await exchangeAuthorizationCode({
    platform,
    code,
    codeVerifier: request.codeVerifier,
    redirectUri: request.redirectUri
  });

  return { status: "connected" };
}

/**
 * Same convention as expo-auth-session's Google provider: `<applicationId>:/oauthredirect`,
 * which Google accepts for Android/iOS OAuth clients. The scheme is registered in app.json,
 * AndroidManifest.xml and Info.plist. On web `makeRedirectUri()` resolves to the page origin.
 */
function resolveNativeRedirect(): { native?: string } {
  if (Platform.OS === "web") {
    return {};
  }

  const applicationId = Platform.select({
    android: Constants.expoConfig?.android?.package,
    ios: Constants.expoConfig?.ios?.bundleIdentifier
  });

  if (!applicationId) {
    throw new GoogleCalendarError("Google Calendar isn't available in this build.");
  }

  return { native: `${applicationId}:/oauthredirect` };
}

/** User-facing message for a failed Google Calendar action; never surfaces OAuth internals. */
export function getGoogleCalendarErrorMessage(error: unknown, fallback: string) {
  if (error instanceof GoogleCalendarError) {
    return error.message;
  }

  if (error instanceof ApiError) {
    return error.status === 401 ? "Your session has expired. Please sign in again." : error.message || fallback;
  }

  // fetch() rejects with a TypeError when the backend can't be reached.
  if (error instanceof TypeError) {
    return "Couldn't reach FitNerve. Check your connection and try again.";
  }

  return fallback;
}
