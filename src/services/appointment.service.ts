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
  coach: { user: { fullName: string } };
  user: { fullName: string; email: string };
};

export type CreateAppointmentPayload = {
  coachId: string;
  title: string;
  scheduledAt: string;
  durationMinutes?: number;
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

export async function getAppointments(params: { status?: AppointmentStatus; page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const response = await authedRequest<ApiEnvelope<Appointment[]>>({
    path: `/appointments${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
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
