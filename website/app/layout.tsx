import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { Motion } from "@/components/Motion";
import { Nav } from "@/components/Nav";
import { company, contactEmail, missing, siteUrl } from "@/lib/site";

const description = "FitNerve is live 1:1 online fitness coaching. Meet your own trainer on Google Meet, and follow workouts, nutrition and progress in the app between sessions.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "FitNerve | Live 1:1 online fitness coaching", template: "%s | FitNerve" },
  description,
  openGraph: { type: "website", siteName: "FitNerve", locale: "en_IN", title: "FitNerve | Live 1:1 online fitness coaching", description },
  twitter: { card: "summary_large_image" },
  // Kept out of search results until the company details in lib/site.ts are complete.
  robots: missing.length ? { index: false, follow: true } : { index: true, follow: true }
};

export const viewport: Viewport = { themeColor: "#0e242c" };

export default function RootLayout({ children }: { children: ReactNode }) {
  const organisation = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "FitNerve",
    url: siteUrl,
    logo: `${siteUrl}/icon.svg`,
    email: contactEmail,
    ...(company.legalName && { legalName: company.legalName }),
    ...(company.phone && { telephone: company.phone }),
    ...(company.address && { address: company.address })
  };
  return (
    <html lang="en-IN">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
        <Motion />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organisation).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
