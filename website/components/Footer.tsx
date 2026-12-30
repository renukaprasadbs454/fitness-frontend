import Link from "next/link";
import { app, company, contactEmail } from "@/lib/site";
import { Logo } from "./Logo";
import { Fill } from "./Missing";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-company">
          <p>
            FitNerve is a product of <Fill value={company.legalName} label="company legal name" />
          </p>
          <address>
            <Fill value={company.address} label="registered address" />
          </address>
          <p>
            <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            <br />
            {company.phone ? <a href={`tel:${company.phone.replace(/[^+\d]/g, "")}`}>{company.phone}</a> : <Fill value={null} label="phone number" />}
          </p>
        </div>
        <nav aria-label="Explore">
          <h2>Explore</h2>
          <Link href="/services">What you get</Link>
          <Link href="/pricing">Plans and prices</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
          <a href={app.url}>Open the app</a>
        </nav>
        <nav aria-label="Policies">
          <h2>Policies</h2>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms and conditions</Link>
          <Link href="/refunds">Refunds and cancellation</Link>
          <Link href="/delete-account">Delete your account</Link>
        </nav>
      </div>
      <p className="footer-note">FitNerve offers fitness coaching, not medical care. Speak to a doctor before you start if you are pregnant, injured or have a health condition.</p>
      <Logo className="footer-logo" letters="#1d5163" />
    </footer>
  );
}
