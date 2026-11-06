import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type StepLog = {
  id: string;
  userId: string;
  date: string;
  steps: number;
  distanceKm: string | null;
  caloriesBurned: number | null;
  activeMinutes: number | null;
  createdAt: string;
  updatedAt: string;
};

export type ActivityReport = {
  range: string;
  since: string;
  totals: { steps: number; calories: number; activityCalories: number; workoutCalories: number; activeMinutes: number; distanceKm: number; workoutsCompleted: number };
  averages: { stepsPerDay: number };
  daysLogged: number;
  dailyBreakdown: Array<{ date: string; steps: number; caloriesBurned: number | null; activityCalories: number; workoutCalories: number; activeMinutes: number | null }>;
  recentActivity: string[];
};

export type LogStepsPayload = {
  date?: string;
  steps: number;
  distanceKm?: number;
  caloriesBurned?: number;
  activeMinutes?: number;
};

export async function logSteps(payload: LogStepsPayload): Promise<StepLog> {
  const response = await authedRequest<ApiEnvelope<StepLog>>({
    path: "/steps",
    method: "POST",
    body: payload
  });
  return response.data;
}

export async function getSteps(params: { from?: string; to?: string; page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const response = await authedRequest<ApiEnvelope<StepLog[]>>({
    path: `/steps${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
}

export async function getActivityReport(params: { range?: "daily" | "weekly" | "monthly" } = {}): Promise<ActivityReport> {
  const query = new URLSearchParams();
  if (params.range) query.set("range", params.range);

  const response = await authedRequest<ApiEnvelope<ActivityReport>>({
    path: `/activity/report${query.toString() ? `?${query}` : ""}`
  });
  return response.data;
}

export type ActivityFeedItem = {
  id: string;
  type: string;
  description: string;
  createdAt: string;
};

export async function getActivityFeed(params: { page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const response = await authedRequest<ApiEnvelope<ActivityFeedItem[]>>({
    path: `/activity/feed${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
}
