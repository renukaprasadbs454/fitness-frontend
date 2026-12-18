import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type AppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

export type Appointment = {
  id: string;
  userId: string;
  coachId: string;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
  status: AppointmentStatus;
  notes: string | null;
  reminderSentAt: string | null;
  createdAt: string;
  updatedAt: string;
  // Join link for the session; GOOGLE_MEET links are generated per session by the platform.
  meetingLink: string | null;
  meetingProvider: "MANUAL" | "GOOGLE_MEET" | null;
  coach: { user: { fullName: string; email?: string } };
  user: { id?: string; fullName: string; email: string };
};

export type CreateAppointmentPayload = {
  coachId: string;
  title: string;
  scheduledAt: string;
  durationMinutes?: number;
  bookingKind?: "STANDARD" | "CONSULTATION" | "SESSION_CREDIT";
  consultationToken?: string;
  consultationPhone?: string;
  notes?: string;
};

export async function createAppointment(payload: CreateAppointmentPayload): Promise<Appointment> {
  const response = await authedRequest<ApiEnvelope<Appointment>>({
    path: "/appointments",
    method: "POST",
    body: payload
  });
  return response.data;
}

// Coaches see the sessions clients booked with them, not ones they booked themselves.
export async function getAppointments(params: { status?: AppointmentStatus; page?: number; limit?: number; asCoach?: boolean } = {}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const base = params.asCoach ? "/coaches/me/appointments" : "/appointments";
  const response = await authedRequest<ApiEnvelope<Appointment[]>>({
    path: `${base}${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
}

export type ScheduleSessionsPayload = {
  userId: string;
  /** Head coach only: the coach the session is with (defaults to the signed-in coach). */
  coachId?: string;
  title: string;
  scheduledAt: string;
  durationMinutes?: number;
  notes?: string;
  /** Extra weekly sessions after the first (0 = just one). */
  repeatWeeks?: number;
  /** Optional link used for every session; leave out to get a Google Meet link per session when connected. */
  meetingLink?: string;
};

export type ScheduleSessionsResult = {
  created: Appointment[];
  skipped: { scheduledAt: string; reason: string }[];
};

export type SchedulableClient = { id: string; fullName: string; email: string; username: string; assigned: boolean };

/**
 * Coach: the clients you can schedule sessions with (assigned to you, or booked with you).
 * canScheduleAnyone is true for the head coach, who can also find any other client by searching.
 */
export async function getSchedulableClients(): Promise<{ clients: SchedulableClient[]; canScheduleAnyone: boolean }> {
  const response = await authedRequest<ApiEnvelope<{ clients: SchedulableClient[]; canScheduleAnyone: boolean }>>({
    path: "/appointments/sessions/clients"
  });
  return response.data;
}

/** Coach: put one session, or a weekly series, on a client's calendar (created confirmed). */
export async function scheduleSessions(payload: ScheduleSessionsPayload): Promise<ScheduleSessionsResult> {
  const response = await authedRequest<ApiEnvelope<ScheduleSessionsResult>>({
    path: "/appointments/sessions",
    method: "POST",
    body: payload
  });
  return response.data;
}

export async function getMeetingStatus(): Promise<{ googleMeetConnected: boolean }> {
  const response = await authedRequest<ApiEnvelope<{ googleMeetConnected: boolean }>>({ path: "/appointments/meeting-status" });
  return response.data;
}

/** Coach/admin: set a pasted meeting link, or clear it with null. */
export async function setMeetingLink(id: string, meetingLink: string | null): Promise<Appointment> {
  const response = await authedRequest<ApiEnvelope<Appointment>>({
    path: `/appointments/${id}/meeting-link`,
    method: "PATCH",
    body: { meetingLink }
  });
  return response.data;
}

/** Coach/admin: create a unique Google Meet link through the platform's Google account. */
export async function generateMeetingLink(id: string): Promise<Appointment> {
  const response = await authedRequest<ApiEnvelope<Appointment>>({
    path: `/appointments/${id}/meeting-link/generate`,
    method: "POST"
  });
  return response.data;
}

export async function getAppointmentById(id: string): Promise<Appointment> {
  const response = await authedRequest<ApiEnvelope<Appointment>>({ path: `/appointments/${id}` });
  return response.data;
}

export async function updateAppointmentStatus(id: string, status: AppointmentStatus): Promise<Appointment> {
  const response = await authedRequest<ApiEnvelope<Appointment>>({
    path: `/appointments/${id}/status`,
    method: "PATCH",
    body: { status }
  });
  return response.data;
}

export async function rescheduleAppointment(id: string, payload: { scheduledAt: string; durationMinutes?: number }): Promise<Appointment> {
  const response = await authedRequest<ApiEnvelope<Appointment>>({
    path: `/appointments/${id}/reschedule`,
    method: "PATCH",
    body: payload
  });
  return response.data;
}

export async function updateAppointmentDetails(id: string, payload: { title?: string; notes?: string }): Promise<Appointment> {
  const response = await authedRequest<ApiEnvelope<Appointment>>({
    path: `/appointments/${id}`,
    method: "PATCH",
    body: payload
  });
  return response.data;
}

export async function deleteAppointment(id: string): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({
    path: `/appointments/${id}`,
    method: "DELETE"
  });
}
