import { authedRequest } from "./httpClient";
import type { CustomWorkoutExerciseInput, WorkoutCategoryKey, WorkoutDifficulty } from "./workout.service";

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
  description?: string | null;
  durationMinutes?: number | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  difficulty?: WorkoutDifficulty;
  categoryKey?: WorkoutCategoryKey;
  scheduledAt?: string | null;
  scheduleType?: "ONCE" | "DAILY" | "WEEKLY";
  scheduleDays?: string[];
  exercises?: CustomWorkoutExerciseInput[];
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

export type CoachPlanAssignment = {
  id: string;
  note: string | null;
  scheduledAt: string | null;
  createdAt: string;
  plan: { id: string; title: string };
  user: { id: string; fullName: string; email: string };
};

export async function getMyCoachAssignments(): Promise<{ customAssignments: CoachCustomAssignment[]; planAssignments: CoachPlanAssignment[] }> {
  const response = await authedRequest<ApiEnvelope<{ customAssignments: { items: CoachCustomAssignment[] }; planAssignments: { items: CoachPlanAssignment[] } }>>({ path: "/workout-assignments/mine?limit=100" });
  return { customAssignments: response.data.customAssignments.items, planAssignments: response.data.planAssignments.items };
}

export async function updateCoachCustomAssignment(id: string, payload: Partial<AssignCustomWorkoutPayload>) {
  const response = await authedRequest<ApiEnvelope<CoachCustomAssignment>>({
    path: `/workout-assignments/custom/${id}`,
    method: "PATCH",
    body: payload
  });
  return response.data;
}

export async function copyCoachCustomAssignment(id: string, payload: Partial<AssignCustomWorkoutPayload> & { userId: string }) {
  const response = await authedRequest<ApiEnvelope<CoachCustomAssignment>>({
    path: `/workout-assignments/custom/${id}/copy`,
    method: "POST",
    body: payload
  });
  return response.data;
}

export type WorkoutBundleEntry = {
  kind: "PLAN" | "CUSTOM";
  workoutId: string;
  dayOffset: number;
  timezoneOffset: number;
  title: string;
  note?: string;
};

export type WorkoutBundle = {
  id: string;
  title: string;
  startDate: string;
  entries: WorkoutBundleEntry[];
  recipientCount: number;
};

export async function getWorkoutBundles(page: number) {
  const response = await authedRequest<ApiEnvelope<WorkoutBundle[]>>({
    path: `/workout-assignments/bundles?page=${page}&limit=15`
  });
  return { items: response.data, hasMore: !!response.meta && page < response.meta.totalPages };
}

export async function assignWorkoutBundle(payload: {
  requestId: string;
  title: string;
  startDate: string;
  recipientIds: string[];
  entries: WorkoutBundleEntry[];
}) {
  const response = await authedRequest<ApiEnvelope<WorkoutBundle>>({
    path: "/workout-assignments/bundles",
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
