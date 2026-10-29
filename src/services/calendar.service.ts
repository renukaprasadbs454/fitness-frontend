import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type UpcomingCalendarItem = {
  // Google Calendar events are merged in by the backend with ids prefixed "google:".
  id: string;
  type: "APPOINTMENT" | "WORKOUT" | "GOOGLE_EVENT";
  title: string;
  coach: string | null;
  scheduledAt: string;
  // null for all-day Google events (they carry a date but no start/end time).
  durationMinutes: number | null;
  status: string;
  // Only present on Google events.
  source?: "GOOGLE_CALENDAR";
  // Session join link (appointments only).
  meetingLink?: string | null;
};

export async function getUpcoming(): Promise<UpcomingCalendarItem[]> {
  const response = await authedRequest<ApiEnvelope<UpcomingCalendarItem[]>>({ path: "/calendar/upcoming" });
  return response.data;
}
