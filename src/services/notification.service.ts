import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type NotificationType = "WORKOUT_REMINDER" | "WORKOUT_ASSIGNED" | "APPOINTMENT_REMINDER" | "COACH_MESSAGE" | "ANNOUNCEMENT" | "SYSTEM";

export type Notification = {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
};

export type NotificationPreferences = {
  id?: string;
  userId: string;
  workoutReminders: boolean;
  appointmentReminders: boolean;
  coachMessages: boolean;
  announcements: boolean;
  updatedAt?: string;
};

export async function getNotifications(params: { unreadOnly?: boolean; page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.unreadOnly) query.set("unreadOnly", "true");
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const response = await authedRequest<ApiEnvelope<Notification[]>>({
    path: `/notifications${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
}

export async function markNotificationRead(id: string) {
  await authedRequest({ path: `/notifications/${id}/read`, method: "PATCH" });
}

export async function markAllNotificationsRead() {
  await authedRequest({ path: "/notifications/read-all", method: "PATCH" });
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const response = await authedRequest<ApiEnvelope<NotificationPreferences>>({ path: "/notifications/preferences" });
  return response.data;
}

export async function updateNotificationPreferences(payload: Partial<Pick<NotificationPreferences, "workoutReminders" | "appointmentReminders" | "coachMessages" | "announcements">>): Promise<NotificationPreferences> {
  const response = await authedRequest<ApiEnvelope<NotificationPreferences>>({
    path: "/notifications/preferences",
    method: "PATCH",
    body: payload
  });
  return response.data;
}
