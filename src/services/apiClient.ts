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

export type RequestJsonOptions = {
  path: string;
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  accessToken?: string;
  signal?: AbortSignal;
};

export async function requestJson<T>({ path, method = "GET", body, headers = {}, accessToken, signal }: RequestJsonOptions): Promise<T> {
  const response = await fetch(buildUrl(path), {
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
  const payload = rawText && contentType.includes("application/json") ? (JSON.parse(rawText) as unknown) : rawText;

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
