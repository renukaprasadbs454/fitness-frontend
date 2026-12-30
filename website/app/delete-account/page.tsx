import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { app, company } from "@/lib/site";

export const metadata: Metadata = { title: "Delete your account", description: "How to delete your FitNerve account and what happens to your data." };

export default function DeleteAccount() {
  return (
    <>
      <PageHead title="Delete your account">
        <p>You can delete your account yourself, on the web or in the app. It takes effect at once and can&apos;t be undone.</p>
      </PageHead>
      <section className="section white">
        <div className="beliefs">
          <div>
            <h2>On the web</h2>
            <p>Sign in on the account deletion page and confirm.</p>
            <a className="btn dark" href={app.deleteAccount}>
              Go to account deletion
            </a>
          </div>
          <div>
            <h2>In the app</h2>
            <p>Open Profile, then Privacy &amp; Security, and choose to delete your account.</p>
          </div>
          <div>
            <h2>Can&apos;t sign in?</h2>
            <p>
              Write to <a href={`mailto:${company.supportEmail}`}>{company.supportEmail}</a> from the email address on your account.
            </p>
          </div>
        </div>
        <div className="beliefs two">
          <div>
            <h2>What is deleted</h2>
            <p>Your profile and sign-in details, workouts, activity, measurements, progress photos, coach messages, sessions and notifications, and any remaining plan or unused sessions.</p>
          </div>
          <div>
            <h2>What is kept</h2>
            <p>If you paid through FitNerve, we keep the payment, plan and session records for accounting and legal reasons, without your name, email or phone number.</p>
          </div>
        </div>
      </section>
    </>
  );
}
