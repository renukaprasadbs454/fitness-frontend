import { requestJson } from "./apiClient";
import { requestAccessToken } from "./auth.service";
import { authedFetch, authedRequest } from "./httpClient";

type Envelope<T> = { success: boolean; message: string; data: T; meta?: { page: number; limit: number; total: number } };
export type PrivacyPurpose = { key: string; name: string; description: string; dataCategories: string[]; essential: boolean };
export type PrivacyDashboard = {
  notice: { version: string; title: string; body: string; policyUrl: string | null; termsVersion?: string | null; termsTitle?: string | null; termsBody?: string | null } | null;
  purposes: PrivacyPurpose[];
  currentConsents: Record<string, boolean>;
  consentHistory: Array<{ id: string; granted: boolean; createdAt: string; purpose: { name: string }; notice: { version: string } }>;
  requests: Array<{ id: string; type: string; status: string; subject: string; response: string | null; createdAt: string }>;
  grievances: Array<{ id: string; reference: string; subject: string; status: string; response: string | null; createdAt: string }>;
  nominees: Array<{ id: string; fullName: string; email: string; relationship: string; verifiedAt: string | null }>;
};
export async function getPrivacyDashboard() {
  const r = await authedRequest<Envelope<PrivacyDashboard>>({ path: "/privacy/me" }); return r.data;
}
export async function setPrivacyConsent(key: string, granted: boolean) {
  await authedRequest({ path: `/privacy/me/consents/${encodeURIComponent(key)}`, method: "PUT", body: { granted } });
}
export async function submitPrivacyRequest(body: { type: "ACCESS" | "CORRECTION" | "DELETION"; subject: string; details: string; requestedFields?: string[] }) {
  await authedRequest({ path: "/privacy/me/requests", method: "POST", body });
}
const DELETE_ACCOUNT = { path: "/privacy/me/delete-account", method: "POST" };
/** Permanently deletes the signed-in client's account. */
export async function deleteMyAccount(password: string) {
  await authedRequest({ ...DELETE_ACCOUNT, body: { password } });
}
/** Same, from the public web page: signs in only for this request and never stores a session. */
export async function deleteAccountWithCredentials(email: string, password: string) {
  const accessToken = await requestAccessToken({ email, password });
  await requestJson({ ...DELETE_ACCOUNT, body: { password }, accessToken });
}
export async function submitPrivacyGrievance(body: { subject: string; message: string }) {
  await authedRequest({ path: "/privacy/me/grievances", method: "POST", body });
}
export async function addPrivacyNominee(body: { fullName: string; email: string; relationship: string }) {
  await authedRequest({ path: "/privacy/me/nominees", method: "POST", body });
}
export async function removePrivacyNominee(id: string) {
  await authedRequest({ path: `/privacy/me/nominees/${encodeURIComponent(id)}`, method: "DELETE" });
}
export async function getMyPrivacyExport(format: "json" | "csv") {
  const response = await authedFetch(`/privacy/me/export?format=${format}`);
  return format === "csv" ? response.text() : (await response.json() as Envelope<Record<string, unknown>>).data;
}
