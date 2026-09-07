import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type Gender = "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY";
export type ActivityLevel = "SEDENTARY" | "LIGHT" | "MODERATE" | "ACTIVE" | "VERY_ACTIVE";
export type Goal = "WEIGHT_LOSS" | "MUSCLE_GAIN" | "STRENGTH" | "ENDURANCE" | "GENERAL_FITNESS" | "REHAB";

export const GENDER_VALUES: Gender[] = ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"];
export const ACTIVITY_LEVEL_VALUES: ActivityLevel[] = ["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"];
export const GOAL_VALUES: Goal[] = ["WEIGHT_LOSS", "MUSCLE_GAIN", "STRENGTH", "ENDURANCE", "GENERAL_FITNESS", "REHAB"];

export type CalorieLog = {
  id: string;
  userId: string;
  age: number;
  gender: Gender;
  heightCm: string;
  weightKg: string;
  activityLevel: ActivityLevel;
  goal: Goal;
  bmr: string;
  tdee: string;
  targetCalories: string;
  createdAt: string;
};

export type CalculateCaloriesPayload = {
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
};

export async function calculateCalories(payload: CalculateCaloriesPayload): Promise<CalorieLog> {
  const response = await authedRequest<ApiEnvelope<CalorieLog>>({
    path: "/calorie/calculate",
    method: "POST",
    body: payload
  });
  return response.data;
}

export async function getCalorieHistory(params: { page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const response = await authedRequest<ApiEnvelope<CalorieLog[]>>({
    path: `/calorie/history${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
}

