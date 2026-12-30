import { authedRequest } from "./httpClient";
import { ApiError } from "./apiClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type MembershipPackage = {
  id: string;
  name: string;
  tagline: string | null;
  description?: string | null;
  durationMonths: number;
  durationDays?: number | null;
  /** 1:1 sessions included; null means no limit. */
  sessionCount?: number | null;
  price: number;
  originalPrice: number;
  pricePerMonth: number;
  discountPercent: number;
  currency: string;
  features: string[];
  badge: string | null;
  /** Hex color chosen by an admin. */
  color?: string;
};

export async function getPackages(): Promise<MembershipPackage[]> {
  const response = await authedRequest<ApiEnvelope<MembershipPackage[]>>({ path: "/packages" });
  return response.data;
}

export type MembershipStatus = {
  id: string;
  package: { id: string; name: string; color?: string; access?: { coachBooking?: boolean } };
  status: "ACTIVE" | "EXPIRED" | "REVOKED" | "SCHEDULED";
  source: "TRIAL" | "PAYMENT";
  startsAt: string;
  endsAt: string;
  /** 1:1 sessions the client can still book; null means no limit. */
  sessionsLeft?: number | null;
};

export async function getMembership(): Promise<MembershipStatus | null> {
  const response = await authedRequest<ApiEnvelope<MembershipStatus | null>>({ path: "/packages/membership" });
  return response.data;
}

export function requiresMembership(error: unknown) {
  return error instanceof ApiError && error.code === "MEMBERSHIP_REQUIRED";
}

export function formatPrice(amount: number, currency = "INR") {
  const symbol = currency === "INR" ? "₹" : `${currency} `;
  const minimumFractionDigits = Number.isInteger(amount) ? 0 : 2;
  return `${symbol}${amount.toLocaleString("en-IN", { minimumFractionDigits, maximumFractionDigits: 2 })}`;
}

export function formatSessions(count: number) {
  return count === 1 ? "1 session" : `${count} sessions`;
}

export function formatDuration(months: number, days?: number | null) {
  if (days) return days === 1 ? "1 day" : `${days} days`;
  if (months % 12 === 0) {
    const years = months / 12;
    return years === 1 ? "12 months" : `${years} years`;
  }
  return months === 1 ? "1 month" : `${months} months`;
}
