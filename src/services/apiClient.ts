import { Platform } from "react-native";

export type JsonObject = Record<string, unknown>;

export class ApiError extends Error {
  status: number;
  code?: string;
  fieldErrors?: Record<string, string>;
  payload?: unknown;

  constructor(message: string, status: number, options?: { code?: string; fieldErrors?: Record<string, string>; payload?: unknown }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = options?.code;
    this.fieldErrors = options?.fieldErrors;
    this.payload = options?.payload;
  }
}

function getBaseUrl() {
  const value = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();

  if (!value) {
    throw new Error("EXPO_PUBLIC_API_BASE_URL is not set.");
  }

  return value.replace(/\/$/, "");
}

function buildUrl(path: string) {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getBaseUrl()}${normalizedPath}`;
}

function isJsonObject(value: unknown): value is JsonObject {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function extractFieldErrors(payload: unknown) {
  if (!isJsonObject(payload)) {
    return undefined;
  }

  if (Array.isArray(payload.details)) {
    const fromDetails: Record<string, string> = {};

    payload.details.forEach((detail) => {
      if (isJsonObject(detail) && typeof detail.field === "string" && typeof detail.message === "string" && !fromDetails[detail.field]) {
        fromDetails[detail.field] = detail.message;
      }
    });

    if (Object.keys(fromDetails).length > 0) {
      return fromDetails;
    }
  }

  const candidate = payload.errors ?? payload.fieldErrors ?? payload.validationErrors;

  if (!isJsonObject(candidate)) {
    return undefined;
  }

  const fieldErrors: Record<string, string> = {};

  Object.entries(candidate).forEach(([key, value]) => {
    if (Array.isArray(value) && value.length > 0) {
      fieldErrors[key] = String(value[0]);
      return;
    }

    if (typeof value === "string") {
      fieldErrors[key] = value;
    }
  });

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}

function extractMessage(payload: unknown, fallback: string) {
  if (!isJsonObject(payload)) {
    return fallback;
  }

  const candidate = payload.message ?? payload.error ?? payload.detail ?? payload.title;
  return typeof candidate === "string" && candidate.trim() ? candidate : fallback;
}

function extractCode(payload: unknown) {
  if (!isJsonObject(payload)) {
    return undefined;
  }

  const candidate = payload.code ?? payload.errorCode ?? payload.statusCode;
  return typeof candidate === "string" ? candidate : undefined;
}

export function getApiOrigin() {
  return getBaseUrl().replace(/\/api\/v\d+$/i, "");
}

async function fetchWithFriendlyNetworkError(url: string, init: RequestInit) {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("We couldn't connect to FitNerve. Check your internet connection and try again.", 0, { code: "NETWORK_ERROR" });
  }
}

export type RequestJsonOptions = {
  path: string;
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  accessToken?: string;
  signal?: AbortSignal;
};

export async function requestJson<T>({ path, method = "GET", body, headers = {}, accessToken, signal }: RequestJsonOptions): Promise<T> {
  const response = await fetchWithFriendlyNetworkError(buildUrl(path), {
    method,
    signal,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const contentType = response.headers.get("content-type") ?? "";
  const rawText = await response.text();
  let payload: unknown = rawText;
  if (rawText && contentType.includes("application/json")) {
    try { payload = JSON.parse(rawText) as unknown; }
    catch { throw new ApiError("FitNerve received an unreadable response. Please try again.", response.status, { code: "INVALID_SERVER_RESPONSE" }); }
  }

  if (!response.ok) {
    throw new ApiError(extractMessage(payload, `Request failed with status ${response.status}.`), response.status, {
      code: extractCode(payload),
      fieldErrors: extractFieldErrors(payload),
      payload
    });
  }

  if (!rawText) {
    return undefined as T;
  }

  return payload as T;
}

export type UploadMultipartOptions = {
  path: string;
  method?: string;
  fields?: Record<string, string>;
  file?: { uri: string; name: string; mimeType: string };
  fileFieldName?: string;
  accessToken?: string;
};

export async function uploadMultipart<T>({
  path,
  method = "POST",
  fields = {},
  file,
  fileFieldName = "file",
  accessToken
}: UploadMultipartOptions): Promise<T> {
  const form = new FormData();

  Object.entries(fields).forEach(([key, value]) => {
    form.append(key, value);
  });

  if (file) {
    if (Platform.OS === "web") {
      // Real browser FormData needs an actual Blob/File — the RN {uri,name,type}
      // object shape below is a React Native-only convention and silently
      // fails (no valid file part reaches the server) when run via `npm run web`.
      const blob = await (await fetch(file.uri)).blob();
      form.append(fileFieldName, blob, file.name);
    } else {
      // React Native's FormData accepts this {uri, name, type} object shape for file parts.
      form.append(fileFieldName, { uri: file.uri, name: file.name, type: file.mimeType } as unknown as Blob);
    }
  }

  const response = await fetchWithFriendlyNetworkError(buildUrl(path), {
    method,
    headers: {
      Accept: "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
    },
    body: form
  });

  const contentType = response.headers.get("content-type") ?? "";
  const rawText = await response.text();
  let payload: unknown = rawText;
  if (rawText && contentType.includes("application/json")) {
    try { payload = JSON.parse(rawText) as unknown; }
    catch { throw new ApiError("FitNerve received an unreadable response. Please try again.", response.status, { code: "INVALID_SERVER_RESPONSE" }); }
  }

  if (!response.ok) {
    throw new ApiError(extractMessage(payload, `Upload failed with status ${response.status}.`), response.status, {
      code: extractCode(payload),
      fieldErrors: extractFieldErrors(payload),
      payload
    });
  }

  return payload as T;
}

/** Resolves a possibly-relative backend URL (e.g. local file storage) to an absolute one. */
export function resolveMediaUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${getApiOrigin()}${url.startsWith("/") ? "" : "/"}${url}`;
}
