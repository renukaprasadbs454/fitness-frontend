import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type DayOfWeek = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

export type CoachAvailabilitySlot = {
  id: string;
  coachId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  isActive: boolean;
  createdAt: string;
};

export type Coach = {
  id: string;
  userId: string;
  bio: string | null;
  specialties: string[];
  experienceYears: number | null;
  profileImageUrl: string | null;
  isAcceptingClients: boolean;
  isHeadCoach?: boolean;
  /** Note sent to a client in Chats when they book a session with this coach. */
  bookingMessage?: string | null;
  createdAt: string;
  updatedAt: string;
  user: { fullName: string; email: string };
  availability: CoachAvailabilitySlot[];
};

export type AssignedCoach = { id: string; userId: string; user: { fullName: string; email: string } };

export async function getCoaches(params: { page?: number; limit?: number; specialty?: string; sortBy?: "createdAt" | "experienceYears"; sortOrder?: "asc" | "desc" } = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.specialty) query.set("specialty", params.specialty);
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);

  const response = await authedRequest<ApiEnvelope<Coach[]>>({
    path: `/coaches${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
}

export async function getCoachById(id: string): Promise<Coach> {
  const response = await authedRequest<ApiEnvelope<Coach>>({ path: `/coaches/${id}` });
  return response.data;
}

export async function getCoachAvailability(coachId: string): Promise<CoachAvailabilitySlot[]> {
  const response = await authedRequest<ApiEnvelope<CoachAvailabilitySlot[]>>({
    path: `/coaches/${coachId}/availability`
  });
  return response.data;
}

export type CoachBookedWindow = { scheduledAt: string; durationMinutes: number };

export async function getCoachBookingWindows(coachId: string, from: Date, to: Date): Promise<CoachBookedWindow[]> {
  const query = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  const response = await authedRequest<ApiEnvelope<CoachBookedWindow[]>>({
    path: `/coaches/${coachId}/booking-windows?${query}`
  });
  return response.data;
}

export type AvailabilitySlotInput = { dayOfWeek: DayOfWeek; startTime: string; endTime: string; isActive?: boolean };

export async function addAvailabilitySlot(coachId: string, slot: AvailabilitySlotInput): Promise<CoachAvailabilitySlot> {
  const response = await authedRequest<ApiEnvelope<CoachAvailabilitySlot>>({
    path: `/coaches/${coachId}/availability`,
    method: "POST",
    body: slot
  });
  return response.data;
}

export async function updateAvailabilitySlot(
  coachId: string,
  slotId: string,
  changes: Partial<AvailabilitySlotInput>
): Promise<CoachAvailabilitySlot> {
  const response = await authedRequest<ApiEnvelope<CoachAvailabilitySlot>>({
    path: `/coaches/${coachId}/availability/${slotId}`,
    method: "PUT",
    body: changes
  });
  return response.data;
}

export async function deleteAvailabilitySlot(coachId: string, slotId: string): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({ path: `/coaches/${coachId}/availability/${slotId}`, method: "DELETE" });
}

export async function getMyCoachProfile(): Promise<Coach> {
  const response = await authedRequest<ApiEnvelope<Coach>>({ path: "/coaches/me" });
  return response.data;
}

export type UpdateCoachProfilePayload = {
  bio?: string;
  specialties?: string[];
  experienceYears?: number;
  isAcceptingClients?: boolean;
  bookingMessage?: string | null;
};

export async function updateMyCoachProfile(payload: UpdateCoachProfilePayload): Promise<Coach> {
  const response = await authedRequest<ApiEnvelope<Coach>>({
    path: "/coaches/me",
    method: "PUT",
    body: payload
  });
  return response.data;
}
