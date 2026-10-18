import { authedRequest } from "./httpClient";
import type { Coach } from "./coach.service";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

// ── Favourite coaches ─────────────────────────────────────

export async function getFavoriteCoachIds(): Promise<string[]> {
  const response = await authedRequest<ApiEnvelope<string[]>>({ path: "/favorites/coaches/ids" });
  return response.data;
}

export async function getFavoriteCoaches(): Promise<Coach[]> {
  const response = await authedRequest<ApiEnvelope<Coach[]>>({ path: "/favorites/coaches" });
  return response.data;
}

/** Stars or unstars a coach; resolves with the updated list of favourite ids. */
export async function setCoachFavorite(coachId: string, favorite: boolean): Promise<string[]> {
  const response = await authedRequest<ApiEnvelope<string[]>>({
    path: `/favorites/coaches/${coachId}`,
    method: favorite ? "POST" : "DELETE"
  });
  return response.data;
}

// ── Coach reports ─────────────────────────────────────────

export type CoachReportReason =
  | "UNRESPONSIVE"
  | "MISSED_SESSIONS"
  | "UNPROFESSIONAL"
  | "NOT_A_GOOD_FIT"
  | "INAPPROPRIATE_BEHAVIOUR"
  | "OTHER";

export type CoachReportStatus = "OPEN" | "REVIEWING" | "RESOLVED" | "DISMISSED";

export type CoachReport = {
  id: string;
  coachId: string;
  coachName: string | null;
  reason: CoachReportReason;
  reasonLabel: string;
  details: string | null;
  wantsNewCoach: boolean;
  status: CoachReportStatus;
  adminNote: string | null;
  reassignedToCoachId: string | null;
  reassignedToCoachName: string | null;
  resolvedAt: string | null;
  createdAt: string;
};

export const REPORT_REASONS: { value: CoachReportReason; label: string }[] = [
  { value: "UNRESPONSIVE", label: "Not responding" },
  { value: "MISSED_SESSIONS", label: "Missed sessions" },
  { value: "UNPROFESSIONAL", label: "Unprofessional" },
  { value: "NOT_A_GOOD_FIT", label: "Not a good fit" },
  { value: "INAPPROPRIATE_BEHAVIOUR", label: "Inappropriate behaviour" },
  { value: "OTHER", label: "Something else" }
];

export async function reportCoach(payload: {
  coachId: string;
  reason: CoachReportReason;
  details?: string;
  wantsNewCoach?: boolean;
}): Promise<CoachReport> {
  const response = await authedRequest<ApiEnvelope<CoachReport>>({ path: "/coach-reports", method: "POST", body: payload });
  return response.data;
}

export async function getMyCoachReports(): Promise<CoachReport[]> {
  const response = await authedRequest<ApiEnvelope<CoachReport[]>>({ path: "/coach-reports/mine" });
  return response.data;
}

// ── Support requests ──────────────────────────────────────

export type SupportCategory = "GENERAL" | "ACCOUNT" | "PAYMENT" | "TECHNICAL" | "COACH" | "OTHER";
export type SupportStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export type SupportTicket = {
  id: string;
  category: SupportCategory;
  subject: string;
  message: string;
  status: SupportStatus;
  adminReply: string | null;
  repliedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
};

export const SUPPORT_CATEGORIES: { value: SupportCategory; label: string }[] = [
  { value: "GENERAL", label: "General" },
  { value: "ACCOUNT", label: "Account" },
  { value: "PAYMENT", label: "Payment" },
  { value: "TECHNICAL", label: "App problem" },
  { value: "COACH", label: "Coach" },
  { value: "OTHER", label: "Other" }
];

export async function createSupportTicket(payload: { category: SupportCategory; subject: string; message: string }): Promise<SupportTicket> {
  const response = await authedRequest<ApiEnvelope<SupportTicket>>({ path: "/support/tickets", method: "POST", body: payload });
  return response.data;
}

export async function updateSupportTicket(
  id: string,
  payload: { category?: SupportCategory; subject?: string; message?: string }
): Promise<SupportTicket> {
  const response = await authedRequest<ApiEnvelope<SupportTicket>>({ path: `/support/tickets/${id}`, method: "PUT", body: payload });
  return response.data;
}

export async function deleteSupportTicket(id: string): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({ path: `/support/tickets/${id}`, method: "DELETE" });
}

export async function getMySupportTickets(): Promise<SupportTicket[]> {
  const response = await authedRequest<ApiEnvelope<SupportTicket[]>>({ path: "/support/tickets/mine" });
  return response.data;
}
