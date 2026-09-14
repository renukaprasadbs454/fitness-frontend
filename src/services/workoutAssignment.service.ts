import { authedRequest } from "./httpClient";
import type { WorkoutCategoryKey, WorkoutDifficulty } from "./workout.service";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type UserLite = {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: string;
};

export async function searchUsersToAssign(search: string): Promise<UserLite[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  const response = await authedRequest<ApiEnvelope<UserLite[]>>({ path: `/workout-assignments/search-users${query}` });
  return response.data;
}

export type AssignWorkoutPlanPayload = {
  planId: string;
  note?: string;
  scheduledAt?: string;
};

export async function assignWorkoutPlanToUser(userId: string, payload: AssignWorkoutPlanPayload) {
  const response = await authedRequest<ApiEnvelope<unknown>>({
    path: `/workout-assignments/${userId}/plan`,
    method: "POST",
    body: payload
  });
  return response.data;
}

export type AssignCustomWorkoutPayload = {
  title: string;
  description?: string;
  durationMinutes?: number;
  difficulty?: WorkoutDifficulty;
  categoryKey?: WorkoutCategoryKey;
  exercises?: Array<{ name: string; muscleGroup?: string; equipment?: string; sets?: number; reps?: number }>;
};

export async function assignCustomWorkoutToUser(userId: string, payload: AssignCustomWorkoutPayload) {
  const response = await authedRequest<ApiEnvelope<unknown>>({
    path: `/workout-assignments/${userId}/custom`,
    method: "POST",
    body: payload
  });
  return response.data;
}

export async function unassignWorkoutPlan(id: string): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({
    path: `/workout-assignments/${id}`,
    method: "DELETE"
  });
}
