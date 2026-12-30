import Link from "next/link";
import type { ReactNode } from "react";
import { app } from "@/lib/site";

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M3 10h13M11 4.5 16.5 10 11 15.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The one main action on the site: opens the FitNerve web app. */
export function BookButton({ children = "Book your free consultation", tone = "green" }: { children?: ReactNode; tone?: "green" | "dark" }) {
  return (
    <a className={`btn ${tone}`} href={app.url} data-magnet>
      <span>{children}</span>
      <Arrow />
    </a>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="textlink" href={href}>
      {children}
      <Arrow />
    </Link>
  );
}
