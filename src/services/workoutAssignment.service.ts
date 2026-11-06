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
  scheduledAt?: string | null;
  scheduleType?: "ONCE" | "DAILY" | "WEEKLY";
  scheduleDays?: string[];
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

export type CoachCustomAssignment = AssignCustomWorkoutPayload & {
  id: string;
  createdAt: string;
  user: { id: string; fullName: string; email: string };
  exercises: NonNullable<AssignCustomWorkoutPayload["exercises"]>;
};

export async function getMyCoachAssignments(): Promise<{ customAssignments: CoachCustomAssignment[] }> {
  const response = await authedRequest<ApiEnvelope<{ customAssignments: { items: CoachCustomAssignment[] } }>>({ path: "/workout-assignments/mine?limit=100" });
  return { customAssignments: response.data.customAssignments.items };
}

export async function updateCoachCustomAssignment(id: string, payload: Partial<AssignCustomWorkoutPayload>) {
  const response = await authedRequest<ApiEnvelope<CoachCustomAssignment>>({
    path: `/workout-assignments/custom/${id}`,
    method: "PATCH",
    body: payload
  });
  return response.data;
}

export async function copyCoachCustomAssignment(id: string, payload: { userId: string; scheduledAt?: string | null; scheduleType?: "ONCE" | "DAILY" | "WEEKLY"; scheduleDays?: string[] }) {
  const response = await authedRequest<ApiEnvelope<CoachCustomAssignment>>({
    path: `/workout-assignments/custom/${id}/copy`,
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
