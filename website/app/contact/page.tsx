import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { Fill } from "@/components/Missing";
import { PageHead } from "@/components/PageHead";
import { company, contactEmail } from "@/lib/site";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with FitNerve about coaching, plans, payments, the app or your data." };

export default function Contact() {
  return (
    <>
      <PageHead title="Talk to us">
        <p>We usually reply within one to two business days.</p>
      </PageHead>
      <section className="section white contact">
        <dl className="facts">
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
              {!company.email && (
                <>
                  <br />
                  <Fill value={null} label="email on your own domain" />
                </>
              )}
            </dd>
          </div>
          <div>
            <dt>Phone</dt>
            <dd>{company.phone ? <a href={`tel:${company.phone.replace(/[^+\d]/g, "")}`}>{company.phone}</a> : <Fill value={null} label="phone number" />}</dd>
          </div>
          <div>
            <dt>Company</dt>
            <dd>
              <Fill value={company.legalName} label="company legal name" />
            </dd>
          </div>
          <div>
            <dt>Registered address</dt>
            <dd>
              <Fill value={company.address} label="registered address" />
            </dd>
          </div>
        </dl>
        <ContactForm email={contactEmail} />
      </section>
    </>
  );
}
