import { authedRequest } from "./httpClient";
import type { AuthUser } from "./auth.service";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type UpdateProfilePayload = {
  fullName?: string;
  username?: string;
  heightCm?: number;
  weightKg?: number;
  age?: number;
  gender?: "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY";
  goal?: "WEIGHT_LOSS" | "MUSCLE_GAIN" | "STRENGTH" | "ENDURANCE" | "GENERAL_FITNESS" | "REHAB" | null;
  fitnessGoals?: string[];
};

export async function getMe(): Promise<AuthUser> {
  const response = await authedRequest<ApiEnvelope<AuthUser>>({ path: "/users/me" });
  return response.data;
}

export async function updateMe(payload: UpdateProfilePayload): Promise<AuthUser> {
  const response = await authedRequest<ApiEnvelope<AuthUser>>({
    path: "/users/me",
    method: "PUT",
    body: payload
  });
  return response.data;
}
