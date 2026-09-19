import type { ComponentType } from "react";
import { Platform } from "react-native";
import { LandingPage } from "./LandingPage";
import { PrivacyPolicyPage } from "./PrivacyPolicyPage";
import { TermsPage } from "./TermsPage";

// Public, unauthenticated web pages served by the same bundle as the app.
// Anything not listed here (including "/app") renders the normal FitNerve
// application exactly as before. Native platforms never match — the lookup
// returns null before touching `window`.
//
// NOTE: "/" must stay in this bundle rather than becoming a static HTML file:
// on web, expo-auth-session's Google OAuth redirect URI resolves to the site
// origin, and the popup is completed by `maybeCompleteAuthSession()` running
// at module load of googleCalendar.service.ts — which only happens because
// this bundle is what loads at "/".
const PUBLIC_WEB_PAGES: Record<string, ComponentType> = {
  "/": LandingPage,
  "/privacy-policy": PrivacyPolicyPage,
  "/terms": TermsPage
};

export function getPublicWebPage(): ComponentType | null {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return null;
  }

  const path = window.location.pathname.replace(/\/+$/, "").toLowerCase() || "/";
  return PUBLIC_WEB_PAGES[path] ?? null;
}
