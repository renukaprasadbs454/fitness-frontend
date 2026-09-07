import { authedRequest, authedUpload } from "./httpClient";
import type { Media } from "./media.service";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type WeightLog = { id: string; userId: string; weightKg: string; loggedAt: string };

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

export async function logWeight(payload: { weightKg: number; loggedAt?: string }): Promise<WeightLog> {
  const response = await authedRequest<ApiEnvelope<WeightLog>>({
    path: "/progress/weight",
    method: "POST",
    body: payload
  });
  return response.data;
}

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

export async function uploadProgressPhoto(uri: string): Promise<Media> {
  const name = uri.split("/").pop() ?? "progress.jpg";
  const response = await authedUpload<ApiEnvelope<Media>>({
    path: "/progress/photo",
    file: { uri, name, mimeType: "image/jpeg" }
  });
  return response.data;
}

export async function getProgressReport(params: { range?: "weekly" | "monthly" } = {}): Promise<ProgressReport> {
  const query = new URLSearchParams();
  if (params.range) query.set("range", params.range);

  const response = await authedRequest<ApiEnvelope<ProgressReport>>({
    path: `/progress/report${query.toString() ? `?${query}` : ""}`
  });
  return response.data;
}

