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
  price: number;
  originalPrice: number;
  pricePerMonth: number;
  discountPercent: number;
  currency: string;
  features: string[];
  badge: string | null;
};

export type CheckoutMethod = "CARD" | "UPI" | "NETBANKING" | "WALLET";

export type CheckoutResult = {
  paymentId: string;
  status: "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";
  amount: number;
  currency: string;
  method: CheckoutMethod;
  package: MembershipPackage;
};

export async function getPackages(): Promise<MembershipPackage[]> {
  const response = await authedRequest<ApiEnvelope<MembershipPackage[]>>({ path: "/packages" });
  return response.data;
}

export type MembershipStatus = {
  id: string;
  package: { id: string; name: string };
  status: "ACTIVE" | "EXPIRED" | "REVOKED" | "SCHEDULED";
  source: "TRIAL" | "PAYMENT";
  startsAt: string;
  endsAt: string;
};

export async function getMembership(): Promise<MembershipStatus | null> {
  const response = await authedRequest<ApiEnvelope<MembershipStatus | null>>({ path: "/packages/membership" });
  return response.data;
}

export function requiresMembership(error: unknown) {
  return error instanceof ApiError && error.code === "MEMBERSHIP_REQUIRED";
}

export async function checkoutPackage(packageId: string, method: CheckoutMethod): Promise<CheckoutResult> {
  const response = await authedRequest<ApiEnvelope<CheckoutResult>>({
    path: `/packages/${packageId}/checkout`,
    method: "POST",
    body: { method }
  });
  return response.data;
}

export function formatPrice(amount: number, currency = "INR") {
  const symbol = currency === "INR" ? "₹" : `${currency} `;
  return `${symbol}${amount.toLocaleString("en-IN")}`;
}

export function formatDuration(months: number, days?: number | null) {
  if (days) return days === 1 ? "1 day" : `${days} days`;
  if (months % 12 === 0) {
    const years = months / 12;
    return years === 1 ? "12 months" : `${years} years`;
  }
  return months === 1 ? "1 month" : `${months} months`;
}
