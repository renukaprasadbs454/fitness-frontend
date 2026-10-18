import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type MembershipPackage = {
  id: string;
  name: string;
  tagline: string | null;
  durationMonths: number;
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

export function formatDuration(months: number) {
  if (months % 12 === 0) {
    const years = months / 12;
    return years === 1 ? "12 months" : `${years} years`;
  }
  return months === 1 ? "1 month" : `${months} months`;
}
