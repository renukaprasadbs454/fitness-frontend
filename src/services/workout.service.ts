import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type WorkoutCategoryKey = "WEIGHT_LOSS" | "MUSCLE_GAIN" | "STRENGTH" | "CARDIO" | "YOGA" | "GENERAL_FITNESS";
export type WorkoutDifficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export type ExerciseDetail = {
  id: string;
  name: string;
  muscleGroup: string | null;
  equipment: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  caloriesPerRep: number | null;
  sets: number | null;
  reps: number | null;
};

export type WorkoutPlan = {
  id: string;
  title: string;
  description: string | null;
  duration: string;
  difficulty: string;
  accent: string;
  category: string;
  imageUrl: string | null;
  videoUrl: string | null;
  exercises: string[];
  exerciseDetails: ExerciseDetail[];
};

export type RecommendedWorkouts = {
  basedOn: {
    goal: string | null;
    bmiCategory: string | null;
    activityLevel: string | null;
    coachAssigned: boolean;
    completionsConsidered: number;
    recommendedCategory: string;
    recommendedDifficulty: string;
  };
  plans: WorkoutPlan[];
};

export async function getWorkouts(params: { category?: WorkoutCategoryKey; difficulty?: WorkoutDifficulty; page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  if (params.difficulty) query.set("difficulty", params.difficulty);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const response = await authedRequest<ApiEnvelope<WorkoutPlan[]>>({
    path: `/workouts${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
}

export async function getWorkoutById(id: string): Promise<WorkoutPlan> {
  const response = await authedRequest<ApiEnvelope<WorkoutPlan>>({ path: `/workouts/${id}` });
  return response.data;
}

export async function getRecommendedWorkouts(): Promise<RecommendedWorkouts> {
  const response = await authedRequest<ApiEnvelope<RecommendedWorkouts>>({ path: "/workouts/recommended" });
  return response.data;
}

export async function completeWorkout(id: string, exerciseReps: { exerciseId: string; repsCompleted: number }[] = []) {
  const response = await authedRequest<ApiEnvelope<{ id: string; userId: string; planId: string; completedAt: string; caloriesBurned: number | null }>>({
    path: `/workouts/${id}/complete`,
    method: "POST",
    body: { exerciseReps }
  });
  return response.data;
}

export type ScheduledWorkoutStatus = "SCHEDULED" | "COMPLETED" | "SKIPPED";

export type ScheduledWorkout = {
  id: string;
  planId: string;
  planTitle: string;
  category: string;
  difficulty: string;
  durationMinutes: number;
  accent: string;
  scheduledAt: string;
  status: ScheduledWorkoutStatus;
};

export async function scheduleWorkout(planId: string, scheduledAt: string): Promise<ScheduledWorkout> {
  const response = await authedRequest<ApiEnvelope<ScheduledWorkout>>({
    path: "/workouts/schedule",
    method: "POST",
    body: { planId, scheduledAt }
  });
  return response.data;
}

export async function getScheduledWorkouts(params: { from?: string; to?: string; status?: ScheduledWorkoutStatus } = {}): Promise<ScheduledWorkout[]> {
  const query = new URLSearchParams();
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  if (params.status) query.set("status", params.status);

  const response = await authedRequest<ApiEnvelope<ScheduledWorkout[]>>({
    path: `/workouts/schedule${query.toString() ? `?${query}` : ""}`
  });
  return response.data;
}

export async function updateScheduledWorkoutStatus(id: string, status: "COMPLETED" | "SKIPPED"): Promise<ScheduledWorkout> {
  const response = await authedRequest<ApiEnvelope<ScheduledWorkout>>({
    path: `/workouts/schedule/${id}/status`,
    method: "PATCH",
    body: { status }
  });
  return response.data;
}

export async function cancelScheduledWorkout(id: string): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({
    path: `/workouts/schedule/${id}`,
    method: "DELETE"
  });
}

// ── Custom workouts (user-authored, private to the creator) ────────────

export type CustomWorkoutExercise = {
  id: string;
  name: string;
  muscleGroup: string | null;
  equipment: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  sets: number | null;
  reps: number | null;
};

export type CustomWorkout = {
  id: string;
  title: string;
  description: string | null;
  durationMinutes: number | null;
  difficulty: WorkoutDifficulty | null;
  categoryKey: WorkoutCategoryKey | null;
  accentColor: string;
  imageUrl: string | null;
  videoUrl: string | null;
  isAvailable: boolean;
  scheduledAt?: string | null;
  scheduleType?: "ONCE" | "DAILY" | "WEEKLY";
  scheduleDays?: string[];
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  assignedBy: { id: string; fullName: string } | null;
  exercises: CustomWorkoutExercise[];
};

export type CustomWorkoutExerciseInput = {
  name: string;
  muscleGroup?: string;
  equipment?: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  sets?: number;
  reps?: number;
};

export type CreateCustomWorkoutInput = {
  title: string;
  description?: string;
  durationMinutes?: number;
  difficulty?: WorkoutDifficulty;
  categoryKey?: WorkoutCategoryKey;
  imageUrl?: string | null;
  exercises?: CustomWorkoutExerciseInput[];
};

export async function getCustomWorkouts(): Promise<CustomWorkout[]> {
  const response = await authedRequest<ApiEnvelope<CustomWorkout[]>>({ path: "/custom-workouts" });
  return response.data;
}

export async function getCustomWorkoutById(id: string): Promise<CustomWorkout> {
  const response = await authedRequest<ApiEnvelope<CustomWorkout>>({ path: `/custom-workouts/${id}` });
  return response.data;
}

export async function createCustomWorkout(payload: CreateCustomWorkoutInput): Promise<CustomWorkout> {
  const response = await authedRequest<ApiEnvelope<CustomWorkout>>({
    path: "/custom-workouts",
    method: "POST",
    body: payload
  });
  return response.data;
}

export async function deleteCustomWorkout(id: string): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({
    path: `/custom-workouts/${id}`,
    method: "DELETE"
  });
}

export async function completeAssignedCustomWorkout(id: string): Promise<CustomWorkout> {
  const response = await authedRequest<ApiEnvelope<CustomWorkout>>({ path: `/custom-workouts/${id}/complete`, method: "POST" });
  return response.data;
}

// ── Workouts assigned to the current user by their coach ───────────────

export type AssignedWorkoutPlan = {
  id: string;
  note: string | null;
  scheduledAt: string | null;
  createdAt: string;
  plan: WorkoutPlan;
  assignedByName: string;
};

export async function getAssignedWorkouts(): Promise<AssignedWorkoutPlan[]> {
  const response = await authedRequest<ApiEnvelope<AssignedWorkoutPlan[]>>({ path: "/workouts/assigned" });
  return response.data;
}

export async function updateAssignedWorkout(id: string, payload: { note?: string | null; scheduledAt?: string | null }): Promise<void> {
  await authedRequest<ApiEnvelope<unknown>>({
    path: `/workout-assignments/${id}`,
    method: "PATCH",
    body: payload
  });
}

export async function deleteAssignedWorkout(id: string): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({
    path: `/workout-assignments/${id}`,
    method: "DELETE"
  });
}
