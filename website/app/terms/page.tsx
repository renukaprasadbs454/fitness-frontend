import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/Legal";
import { Fill } from "@/components/Missing";
import { company, contactEmail, policies } from "@/lib/site";

export const metadata: Metadata = { title: "Terms and conditions", description: "The agreement between you and FitNerve when you use the app, the website and live coaching." };

export default function Terms() {
  return (
    <Legal
      title="Terms and conditions"
      intro="The agreement between you and FitNerve when you use the app, this website or a coaching session."
      sections={[
        {
          title: "The agreement",
          body: (
            <p>
              FitNerve is provided by <Fill value={company.legalName} label="company legal name" /> (&ldquo;FitNerve&rdquo;, &ldquo;we&rdquo;). By creating an account or buying a plan, you agree to these terms and to the <Link href="/privacy">privacy policy</Link>.
            </p>
          )
        },
        {
          title: "Your account",
          body: (
            <p>
              You must be at least <Fill value={policies.minimumAge} label="minimum age" />. Give accurate details, keep your password to yourself and tell us if you think someone else has used your account. One account is for one person.
            </p>
          )
        },
        {
          title: "Your health",
          body: (
            <>
              <p>FitNerve offers fitness coaching and general guidance. It is not medical advice, diagnosis or treatment, and we don&apos;t promise any particular result.</p>
              <p>Speak to a doctor before you start if you are pregnant, injured, taking medication or living with a health condition. Tell your coach about anything that affects how you train, and stop at once if you feel pain, dizziness or shortness of breath.</p>
            </>
          )
        },
        {
          title: "Live sessions",
          body: (
            <>
              <p>Sessions are one to one, online, over Google Meet. You need a suitable device, a stable connection and a safe space to move in.</p>
              <p>You can reschedule or cancel in the app before a session starts. The session then goes back into your plan. A session that has already started can&apos;t be cancelled.</p>
              <p>Please don&apos;t record a session without your coach&apos;s agreement. Your coach needs yours too.</p>
            </>
          )
        },
        {
          title: "Plans and payment",
          body: (
            <>
              <p>The price, length and number of sessions of a plan are shown before you pay. A plan starts when payment is confirmed and ends on the date shown in the app. Plans don&apos;t renew by themselves. Unused sessions end with the plan.</p>
              <p>Extra session packs need an active plan to book with. Promo codes can&apos;t be exchanged for cash. The free consultation is limited to one per phone number.</p>
              <p>
                Payments are processed by Razorpay. Refunds follow our <Link href="/refunds">refund and cancellation policy</Link>.
              </p>
            </>
          )
        },
        {
          title: "Fair use",
          body: <p>Treat coaches and staff with respect. Don&apos;t misuse the service, share someone else&apos;s private information, try to break into any part of it or copy its content for resale. We may suspend an account that does.</p>
        },
        {
          title: "Our responsibility",
          body: <p>We take reasonable care to keep FitNerve available and accurate, but we can&apos;t promise it will never be interrupted. We aren&apos;t responsible for loss caused by ignoring safety guidance or by services we don&apos;t control. Nothing here limits rights you have by law.</p>
        },
        {
          title: "Ending the agreement",
          body: (
            <p>
              You can stop at any time and <Link href="/delete-account">delete your account</Link>. Deleting it also ends any remaining plan and unused sessions.
            </p>
          )
        },
        {
          title: "Law and disputes",
          body: (
            <p>
              These terms follow the laws of India. Disputes go to the courts of <Fill value={company.jurisdiction} label="city" />. Please write to <a href={`mailto:${contactEmail}`}>{contactEmail}</a> first, because most problems can be solved quickly.
            </p>
          )
        }
      ]}
    />
  );
}
