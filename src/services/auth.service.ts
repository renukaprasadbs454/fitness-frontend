import { ApiError, requestJson } from "./apiClient";
import { clearAuthSession, loadAuthSession, saveAuthSession } from "./sessionStorage";

export type AuthUser = {
  id?: string;
  fullName?: string;
  name?: string;
  username?: string;
  email?: string;
  phone?: string;
  role?: string;
  profileImageUri?: string;
  age?: string | number;
  weight?: string | number;
  height?: string | number;
  gender?: string;
  fitnessGoals?: string[];
  goalSummary?: string;
  [key: string]: unknown;
};

export type AuthSession = {
  accessToken: string;
  refreshToken?: string;
  tokenType?: string;
  expiresAt?: number;
  user?: AuthUser | null;
};

export type PasswordResetRequestResult = {
  email: string;
  message?: string;
};

export type PasswordResetResult = {
  message?: string;
  session: AuthSession | null;
  user?: AuthUser | null;
};

type JsonRecord = Record<string, unknown>;

const AUTH_ENDPOINTS = {
  login: "/auth/login",
  register: "/auth/register",
  verifyEmail: "/auth/verify-email",
  resendOtp: "/auth/resend-otp",
  forgotPassword: "/auth/forgot-password",
  verifyResetCode: "/auth/verify-reset-code",
  resetPassword: "/auth/reset-password",
  refresh: "/auth/refresh",
  logout: "/auth/logout"
} as const;

function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function pickString(payload: JsonRecord | undefined, keys: string[]) {
  if (!payload) {
    return undefined;
  }

  for (const key of keys) {
    const candidate = payload[key];

    if (typeof candidate === "string" && candidate.trim()) {
      return candidate;
    }
  }

  return undefined;
}

function pickBoolean(payload: JsonRecord | undefined, keys: string[]) {
  if (!payload) {
    return undefined;
  }

  for (const key of keys) {
    const candidate = payload[key];

    if (typeof candidate === "boolean") {
      return candidate;
    }
  }

  return undefined;
}

function pickNumber(payload: JsonRecord | undefined, keys: string[]) {
  if (!payload) {
    return undefined;
  }

  for (const key of keys) {
    const candidate = payload[key];

    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }
  }

  return undefined;
}

function unwrapObject(payload: unknown) {
  if (!isRecord(payload)) {
    return undefined;
  }

  if (isRecord(payload.data)) {
    return payload.data;
  }

  return payload;
}

function extractUser(payload: unknown): AuthUser | null {
  const unwrapped = unwrapObject(payload);

  if (!isRecord(unwrapped)) {
    return null;
  }

  const candidate = unwrapped.user ?? unwrapped.profile ?? unwrapped.account ?? unwrapped.currentUser ?? unwrapped;

  return isRecord(candidate) ? (candidate as AuthUser) : null;
}

function extractSession(payload: unknown, fallbackRefreshToken?: string): AuthSession | null {
  const unwrapped = unwrapObject(payload);

  if (!isRecord(unwrapped)) {
    return null;
  }

  const accessToken = pickString(unwrapped, ["accessToken", "token", "jwt", "authToken"]);
  const refreshToken = pickString(unwrapped, ["refreshToken", "refresh_token"]);
  const tokenType = pickString(unwrapped, ["tokenType", "type"]);
  const expiresAt = pickNumber(unwrapped, ["expiresAt", "expires_at"]);

  if (!accessToken) {
    return null;
  }

  return {
    accessToken,
    refreshToken: refreshToken ?? fallbackRefreshToken,
    tokenType,
    expiresAt,
    user: extractUser(unwrapped)
  };
}

function extractMessage(payload: unknown, fallback: string) {
  if (!isRecord(payload)) {
    return fallback;
  }

  const candidate = payload.message ?? payload.error ?? payload.detail ?? payload.title;
  return typeof candidate === "string" && candidate.trim() ? candidate : fallback;
}

function extractFieldErrors(payload: unknown) {
  if (!isRecord(payload)) {
    return undefined;
  }

  const candidate = payload.errors ?? payload.fieldErrors ?? payload.validationErrors;

  if (!isRecord(candidate)) {
    return undefined;
  }

  const fieldErrors: Record<string, string> = {};

  Object.entries(candidate).forEach(([key, value]) => {
    if (typeof value === "string") {
      fieldErrors[key] = value;
      return;
    }

    if (Array.isArray(value) && value.length > 0 && typeof value[0] === "string") {
      fieldErrors[key] = value[0];
    }
  });

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}

function normalizeError(error: unknown) {
  if (error instanceof ApiError) {
    return error;
  }

  return new ApiError(error instanceof Error ? error.message : "A network error occurred.", 0);
}

async function persistSession(session: AuthSession) {
  await saveAuthSession(session);
  return session;
}

async function parseSessionResponse(response: unknown) {
  const session = extractSession(response);
  const user = extractUser(response);

  if (!session) {
    return { session: null, user, message: extractMessage(response, "Request completed successfully.") };
  }

  const nextSession = await persistSession({ ...session, user: user ?? session.user ?? null });
  return { session: nextSession, user: nextSession.user ?? null, message: extractMessage(response, "Request completed successfully.") };
}

export async function loginWithPassword(payload: { email: string; password: string }) {
  try {
    const response = await requestJson<JsonRecord>({
      path: AUTH_ENDPOINTS.login,
      method: "POST",
      body: {
        email: payload.email.trim().toLowerCase(),
        password: payload.password
      }
    });

    const result = await parseSessionResponse(response);
    return { ...result, message: extractMessage(response, "Login successful.") };
  } catch (error) {
    throw normalizeError(error);
  }
}

/** Checks the credentials and returns a short-lived token without saving a session on this device. */
export async function requestAccessToken(payload: { email: string; password: string }): Promise<string> {
  const response = await requestJson<JsonRecord>({
    path: AUTH_ENDPOINTS.login,
    method: "POST",
    body: { email: payload.email.trim().toLowerCase(), password: payload.password }
  });
  const session = extractSession(response);
  if (!session) throw new ApiError("We couldn't sign you in. Please try again.", 0);
  return session.accessToken;
}

export type CurrentLegalDocuments = { version: string; title: string; body: string; policyUrl?: string | null; termsVersion: string; termsTitle: string; termsBody: string; effectiveAt?: string };

export async function getCurrentPrivacyNotice(): Promise<CurrentLegalDocuments> {
  const response = await requestJson<JsonRecord>({ path: "/privacy/notice" });
  return unwrapObject(response) as CurrentLegalDocuments;
}

export async function registerWithPassword(payload: { fullName: string; email: string; phone: string; password: string; role: "USER"; privacyNoticeAccepted: true; privacyNoticeVersion: string; termsAccepted: true; termsVersion: string }) {
  try {
    const response = await requestJson<JsonRecord>({
      path: AUTH_ENDPOINTS.register,
      method: "POST",
      body: {
        fullName: payload.fullName.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone.trim(),
        password: payload.password,
        role: payload.role,
        privacyNoticeAccepted: payload.privacyNoticeAccepted,
        privacyNoticeVersion: payload.privacyNoticeVersion,
        termsAccepted: payload.termsAccepted,
        termsVersion: payload.termsVersion
      }
    });

    const result = await parseSessionResponse(response);
    const unwrapped = unwrapObject(response);
    const requiresVerification = pickBoolean(unwrapped, ["requiresVerification"]) ?? false;

    return {
      ...result,
      requiresVerification,
      email: payload.email.trim().toLowerCase(),
      message: extractMessage(response, "Account created successfully.")
    };
  } catch (error) {
    throw normalizeError(error);
  }
}

export async function verifyEmail(payload: { email: string; code: string }) {
  try {
    const response = await requestJson<JsonRecord>({
      path: AUTH_ENDPOINTS.verifyEmail,
      method: "POST",
      body: { email: payload.email.trim().toLowerCase(), code: payload.code.trim() }
    });

    const result = await parseSessionResponse(response);
    return { ...result, message: extractMessage(response, "Email verified successfully.") };
  } catch (error) {
    throw normalizeError(error);
  }
}

export async function resendOtp(payload: { email: string; purpose: "REGISTRATION" | "PASSWORD_RESET" }) {
  try {
    const response = await requestJson<JsonRecord>({
      path: AUTH_ENDPOINTS.resendOtp,
      method: "POST",
      body: { email: payload.email.trim().toLowerCase(), purpose: payload.purpose }
    });

    return { message: extractMessage(response, "If an account with that email exists, a new code has been sent.") };
  } catch (error) {
    throw normalizeError(error);
  }
}

export async function requestPasswordReset(payload: { email: string }): Promise<PasswordResetRequestResult> {
  try {
    const response = await requestJson<JsonRecord>({
      path: AUTH_ENDPOINTS.forgotPassword,
      method: "POST",
      body: { email: payload.email.trim().toLowerCase() }
    });

    return {
      email: payload.email.trim().toLowerCase(),
      message: extractMessage(response, "Password reset link sent to your email.")
    };
  } catch (error) {
    throw normalizeError(error);
  }
}

export async function verifyResetCode(payload: { email: string; code: string }) {
  try {
    await requestJson<JsonRecord>({
      path: AUTH_ENDPOINTS.verifyResetCode,
      method: "POST",
      body: { email: payload.email.trim().toLowerCase(), code: payload.code.trim() }
    });
  } catch (error) {
    throw normalizeError(error);
  }
}

export async function resetPassword(payload: { email: string; code: string; newPassword: string }) {
  try {
    const response = await requestJson<JsonRecord>({
      path: AUTH_ENDPOINTS.resetPassword,
      method: "POST",
      body: {
        email: payload.email.trim().toLowerCase(),
        code: payload.code.trim(),
        newPassword: payload.newPassword
      }
    });

    return {
      ...await parseSessionResponse(response),
      message: extractMessage(response, "Password reset successfully.")
    };
  } catch (error) {
    throw normalizeError(error);
  }
}

export async function refreshSession(refreshToken: string): Promise<AuthSession | null> {
  try {
    const response = await requestJson<JsonRecord>({
      path: AUTH_ENDPOINTS.refresh,
      method: "POST",
      body: { refreshToken }
    });

    return extractSession(response, refreshToken);
  } catch {
    return null;
  }
}

export async function restoreAuthSession() {
  const storedSession = await loadAuthSession();

  if (!storedSession?.accessToken) {
    return null;
  }

  if (storedSession.expiresAt && storedSession.expiresAt <= Date.now()) {
    await clearAuthSession();
    return null;
  }

  return storedSession;
}

export async function logoutFromBackend(refreshToken?: string | null) {
  if (refreshToken) {
    try {
      await requestJson<JsonRecord>({
        path: AUTH_ENDPOINTS.logout,
        method: "POST",
        body: { refreshToken }
      });
    } catch {
      // Best-effort revoke — proceed with clearing the local session regardless.
    }
  }

  await clearAuthSession();
}

export function isAuthError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getAuthErrorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (error instanceof ApiError) {
    return error.message || fallback;
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  return fallback;
}

export function getAuthErrorFieldErrors(error: unknown) {
  return error instanceof ApiError ? error.fieldErrors ?? undefined : undefined;
}
