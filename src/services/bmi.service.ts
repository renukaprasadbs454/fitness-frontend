import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type BmiLog = {
  id: string;
  userId: string;
  heightCm: string;
  weightKg: string;
  bmi: string;
  category: string;
  createdAt: string;
};

export async function calculateBmi(payload: { heightCm: number; weightKg: number }): Promise<BmiLog> {
  const response = await authedRequest<ApiEnvelope<BmiLog>>({
    path: "/bmi/calculate",
    method: "POST",
    body: payload
  });
  return response.data;
}

export async function getBmiHistory(params: { page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const response = await authedRequest<ApiEnvelope<BmiLog[]>>({
    path: `/bmi/history${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
}

