/**
 * Everything the founders may need to change lives in this file.
 *
 * Anything set to `null` is not known yet. The site shows a yellow "To add"
 * label in its place and asks search engines not to list the site until every
 * required value is filled in. Run `npm run check:launch` to see what is left.
 */

export type Person = { name: string; role: string; bio: string; photo?: string };

export const company = {
  /** Exactly as on the D-U-N-S record. */
  legalName: null as string | null,
  /** Registered address, exactly as on the D-U-N-S record. */
  address: null as string | null,
  /** Public phone number with country code, such as "+91 98765 43210". */
  phone: null as string | null,
  /** Must be on the website's own domain, such as hello@yourdomain.com. */
  email: null as string | null,
  /** The support address the app uses today. Shown until `email` is filled in, and kept for app support. */
  supportEmail: "fitnervesupport@gmail.com",
  /** City whose courts handle disputes, for the terms. */
  jurisdiction: null as string | null,
  /** The full address of this website, such as "https://yourdomain.com". */
  siteUrl: null as string | null
};

/** Photos are optional: put them in /public/img and write "/img/name.webp". */
export const founders: Person[] = [];
export const trainers: Person[] = [];

export const policies = {
  /** How a client gets a refund on a plan they have not used up. One or two sentences. */
  refundRule: null as string | null,
  /** Youngest age allowed to hold an account, such as 18. */
  minimumAge: null as number | null,
  /** Date the policies were last changed. */
  updated: "30 December 2026"
};

export const app = {
  url: "https://app.fitnerve.com",
  deleteAccount: "https://app.fitnerve.com/delete-account",
  /** Fill these in once the store listings are live. The site then shows them. */
  playStore: null as string | null,
  appStore: null as string | null
};

/** Keep these the same as Memberships in the admin panel. Prices are in rupees. */
export type Plan = { name: string; months: number; price: number; sessions: number | null; note: string; badge?: string };
export const plans: Plan[] = [
  { name: "Monthly", months: 1, price: 1499, sessions: null, note: "Start here if you want to try coaching for a few weeks." },
  { name: "Quarterly", months: 3, price: 3499, sessions: null, note: "Long enough to build a habit and see it hold.", badge: "Most popular" },
  { name: "Yearly", months: 12, price: 9999, sessions: null, note: "The lowest monthly price, for training all year round.", badge: "Best value" }
];

/** Extra sessions for clients who already have a plan. A null price shows as "See the price in the app". */
export const sessionPacks: { sessions: number; price: number | null }[] = [
  { sessions: 12, price: null },
  { sessions: 24, price: null },
  { sessions: 36, price: null }
];

const required: [string, unknown][] = [
  ["Company legal name", company.legalName],
  ["Registered address", company.address],
  ["Phone number", company.phone],
  ["Email on the website's domain", company.email],
  ["City for legal disputes", company.jurisdiction],
  ["Website address", company.siteUrl],
  ["Founders", founders.length || null],
  ["Trainers", trainers.length || null],
  ["Refund rule", policies.refundRule],
  ["Minimum age", policies.minimumAge]
];

/** What still has to be filled in before launch. */
export const missing = required.filter(([, value]) => value === null).map(([label]) => label);

export const contactEmail = company.email ?? company.supportEmail;
export const rupees = (amount: number) => "₹" + amount.toLocaleString("en-IN");
export const siteUrl =
  company.siteUrl ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
