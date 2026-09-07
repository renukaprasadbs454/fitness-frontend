import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type UpcomingCalendarItem = {
  id: string;
  type: "APPOINTMENT" | "WORKOUT";
  title: string;
  coach: string | null;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
};

export async function getUpcoming(): Promise<UpcomingCalendarItem[]> {
  const response = await authedRequest<ApiEnvelope<UpcomingCalendarItem[]>>({ path: "/calendar/upcoming" });
  return response.data;
}

