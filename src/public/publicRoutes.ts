import type { ComponentType } from "react";
import { Platform } from "react-native";
import { DeleteAccountPage } from "./DeleteAccountPage";
import { PrivacyPolicyPage } from "./PrivacyPolicyPage";
import { TermsPage } from "./TermsPage";

// Public, unauthenticated web pages served by the same bundle as the app.
// Anything not listed here renders the normal FitNerve application, including
// "/", which must keep loading this bundle: on web, expo-auth-session's Google
// OAuth redirect URI resolves to the site origin, and the popup is completed by
// `maybeCompleteAuthSession()` running at module load of
// googleCalendar.service.ts. Native platforms never match, because the lookup
// returns null before touching `window`.
const PUBLIC_WEB_PAGES: Record<string, ComponentType> = {
  "/privacy-policy": PrivacyPolicyPage,
  "/terms": TermsPage,
  // Google Play requires a web link where people can delete their account.
  "/delete-account": DeleteAccountPage
};

export function getPublicWebPage(): ComponentType | null {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return null;
  }

  const path = window.location.pathname.replace(/\/+$/, "").toLowerCase() || "/";
  return PUBLIC_WEB_PAGES[path] ?? null;
}
