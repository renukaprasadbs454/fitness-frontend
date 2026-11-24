import { authedRequest } from "./httpClient";
import { Platform } from "react-native";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type NotificationType = "WORKOUT_REMINDER" | "WORKOUT_ASSIGNED" | "APPOINTMENT_REMINDER" | "APPOINTMENT_CHANGED" | "COACH_MESSAGE" | "ANNOUNCEMENT" | "SYSTEM";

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

export async function getNotifications(params: { unreadOnly?: boolean; page?: number; limit?: number; type?: NotificationType } = {}) {
  const query = new URLSearchParams();
  if (params.unreadOnly) query.set("unreadOnly", "true");
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.type) query.set("type", params.type);

  const response = await authedRequest<ApiEnvelope<Notification[]>>({
    path: `/notifications${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
}

/** The badge must use the server's authoritative unread count, not a page meta total. */
export async function getUnreadNotificationCount(): Promise<number> {
  const response = await authedRequest<ApiEnvelope<{ count: number }>>({ path: "/notifications/unread-count" });
  return Math.max(0, Number(response.data?.count) || 0);
}

export async function markNotificationRead(id: string) {
  await authedRequest({ path: `/notifications/${id}/read`, method: "PATCH" });
}

export async function markAllNotificationsRead() {
  await authedRequest({ path: "/notifications/read-all", method: "PATCH" });
}

export async function markNotificationsByTypeRead(type: NotificationType) {
  await authedRequest({ path: `/notifications/read-type/${type}`, method: "PATCH" });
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

export async function registerPushDevice(token: string) {
  await authedRequest({
    path: "/device-tokens",
    method: "POST",
    body: { token, platform: Platform.OS === "ios" ? "IOS" : "ANDROID" }
  });
}

export async function unregisterPushDevice(token: string) {
  await authedRequest({ path: "/device-tokens", method: "DELETE", body: { token } });
}
