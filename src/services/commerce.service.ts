import { Platform } from "react-native";
import { authedRequest } from "./httpClient";

type Envelope<T> = { data: T };
export type PackSize = 12 | 24 | 36;
export type Product = { type: "MEMBERSHIP"; packageId: string } | { type: "SESSION_PACK"; packSize: PackSize };
export type Quote = {
  name: string;
  currency: string;
  amountPaise: number;
  basePaise: number;
  discountPaise: number;
  durationMonths?: number;
  durationDays?: number | null;
  /** 1:1 sessions in the plan; null means no limit. */
  sessionCount?: number | null;
  packSize?: PackSize;
  color?: string;
  promoCode: string | null;
};
export type Checkout = Omit<Quote, "promoCode"> & {
  id: string;
  status: "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";
  purpose: "SUBSCRIPTION" | "SESSION_PACK";
  checkoutUrl: string | null;
  expiresAt: string;
  transactionId: string | null;
};
export type CommerceCatalog = {
  checkoutAvailable: boolean;
  consultationAvailable: boolean;
  consultationVerification: "SMS" | "ACCOUNT_PHONE" | null;
  hasConsultationPhone: boolean;
  packs: { size: PackSize; amountPaise: number }[];
  sessionCredits: number;
};

export function supportsRazorpay(type: Product["type"]) {
  if (Platform.OS === "web") return true;
  if (Platform.OS === "ios") {
    return type === "MEMBERSHIP"
      ? process.env.EXPO_PUBLIC_RAZORPAY_IOS_MEMBERSHIP === "true"
      : process.env.EXPO_PUBLIC_RAZORPAY_IOS_SESSION_PACK === "true";
  }
  return Platform.OS === "android" && (type === "MEMBERSHIP"
    ? process.env.EXPO_PUBLIC_RAZORPAY_ANDROID_MEMBERSHIP === "true"
    : process.env.EXPO_PUBLIC_RAZORPAY_ANDROID_SESSION_PACK === "true");
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const result = await authedRequest<Envelope<T>>({
    path: `/commerce${path}`,
    ...(body ? { method: "POST", body } : {})
  });
  return result.data;
}

export const getCommerceCatalog = () => request<CommerceCatalog>("/catalog");
export const getQuote = (product: Product, promoCode?: string) => request<Quote>("/quote", { ...product, promoCode });
export const startCheckout = (product: Product, quote: Quote, requestId: string) =>
  request<Checkout>("/checkouts", { ...product, promoCode: quote.promoCode ?? undefined, expectedAmountPaise: quote.amountPaise, requestId });
export const getCheckout = (id: string) => request<Checkout>(`/checkouts/${id}`);
export const getRecentCheckouts = () => request<Checkout[]>("/checkouts");
export const sendConsultationCode = (phone: string) => request<{ challenge: string }>("/consultations/verify/start", { phone });
export const verifyConsultationCode = (challenge: string, code: string) =>
  request<{ consultationToken: string }>("/consultations/verify/check", { challenge, code });
