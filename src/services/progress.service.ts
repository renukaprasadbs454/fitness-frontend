import { resolveMediaUrl } from "./apiClient";
import { authedRequest, authedUpload } from "./httpClient";
import type { PickedImage } from "@/utils/imagePicker";
import type { Media } from "./media.service";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type BodyMeasurement = {
  id: string;
  userId: string;
  chestCm: string | null;
  waistCm: string | null;
  hipCm: string | null;
  armCm: string | null;
  thighCm: string | null;
  loggedAt: string;
};

export type ProgressReport = {
  range: string;
  since: string;
  weightTrend: number[];
  bmiTrend: number[];
  latestMeasurement: BodyMeasurement | null;
  stats: Array<{ label: string; value: string }>;
  photos: Array<{ id: string; url: string; createdAt: string }>;
  timeline: string[];
};

export type PhotoAngle = "FRONT" | "BACK" | "LEFT" | "RIGHT";

export type ProgressPhotoSession = {
  sessionId: string;
  createdAt: string;
  frozen?: boolean;
  photos: Array<{ id: string; angle: PhotoAngle; url: string; createdAt: string }>;
};

export async function logMeasurements(payload: {
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  armCm?: number;
  thighCm?: number;
  loggedAt?: string;
}): Promise<BodyMeasurement> {
  const response = await authedRequest<ApiEnvelope<BodyMeasurement>>({
    path: "/progress/measurements",
    method: "POST",
    body: payload
  });
  return response.data;
}

export async function uploadProgressPhoto(image: PickedImage, angle: PhotoAngle, sessionId?: string): Promise<Media> {
  const response = await authedUpload<ApiEnvelope<Media>>({
    path: "/progress/photo",
    file: { uri: image.uri, name: image.name, mimeType: image.mimeType },
    fields: { angle, ...(sessionId ? { sessionId } : {}) }
  });
  return response.data;
}

export async function freezeProgressPhotoSet(sessionId: string): Promise<void> {
  await authedRequest<ApiEnvelope<unknown>>({
    path: `/progress/photo-sessions/${encodeURIComponent(sessionId)}/freeze`,
    method: "POST",
    body: {}
  });
}

export async function getProgressPhotoSessions(): Promise<ProgressPhotoSession[]> {
  const response = await authedRequest<ApiEnvelope<ProgressPhotoSession[]>>({
    path: "/progress/photo-sessions"
  });
  // Local-storage uploads come back as relative paths ("/uploads/..."), which
  // expo-image can't load on native — make them absolute here so every screen
  // that renders these photos gets a usable URL.
  return response.data.map((session) => ({
    ...session,
    frozen: session.frozen ?? false,
    photos: session.photos.map((photo) => ({ ...photo, url: resolveMediaUrl(photo.url) ?? photo.url }))
  }));
}

export async function getProgressReport(params: { range?: "weekly" | "monthly" } = {}): Promise<ProgressReport> {
  const query = new URLSearchParams();
  if (params.range) query.set("range", params.range);

  const response = await authedRequest<ApiEnvelope<ProgressReport>>({
    path: `/progress/report${query.toString() ? `?${query}` : ""}`
  });
  return {
    ...response.data,
    photos: response.data.photos.map((photo) => ({ ...photo, url: resolveMediaUrl(photo.url) ?? photo.url }))
  };
}
