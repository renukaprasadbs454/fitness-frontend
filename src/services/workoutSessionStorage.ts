import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export type WorkoutSessionState = {
  startedAt: number;
  completedReps: Record<string, number>;
  completedExercises?: Record<string, boolean>;
};

const keyFor = (workoutId: string) => `fitnerve.workout.session.${workoutId}`;

export async function readWorkoutSession(workoutId: string): Promise<WorkoutSessionState | null> {
  try {
    const raw = Platform.OS === "web"
      ? globalThis.localStorage?.getItem(keyFor(workoutId)) ?? null
      : await SecureStore.getItemAsync(keyFor(workoutId));
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<WorkoutSessionState>;
    if (typeof value.startedAt !== "number") return null;
    const legacyReps = Object.fromEntries(Object.entries(value.completedExercises ?? {}).filter(([, done]) => done).map(([id]) => [id, 1]));
    return {
      startedAt: value.startedAt,
      completedReps: value.completedReps ?? legacyReps,
      completedExercises: value.completedExercises
    };
  } catch {
    return null;
  }
}

export async function saveWorkoutSession(workoutId: string, state: WorkoutSessionState) {
  const value = JSON.stringify(state);
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(keyFor(workoutId), value);
    else await SecureStore.setItemAsync(keyFor(workoutId), value);
  } catch {
    // Keep the workout usable if device storage is temporarily unavailable.
  }
}

export async function clearWorkoutSession(workoutId: string) {
  try {
    if (Platform.OS === "web") globalThis.localStorage?.removeItem(keyFor(workoutId));
    else await SecureStore.deleteItemAsync(keyFor(workoutId));
  } catch {
    // Completion is already saved on the server; local cleanup can be retried.
  }
}
