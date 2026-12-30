import type { Metadata } from "next";
import { Legal } from "@/components/Legal";
import { Fill } from "@/components/Missing";
import { app, company, contactEmail, policies } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy", description: "What personal and health data FitNerve collects, why, who can see it, and how to get a copy or have it deleted." };

const mail = <a href={`mailto:${contactEmail}`}>{contactEmail}</a>;

export default function Privacy() {
  return (
    <Legal
      title="Privacy policy"
      intro="What FitNerve collects, why we need it, who can see it and how you stay in control."
      sections={[
        {
          title: "Who we are",
          body: (
            <p>
              FitNerve is a product of <Fill value={company.legalName} label="company legal name" />, <Fill value={company.address} label="registered address" />. This policy covers this website and the FitNerve app. For anything about your data, write to {mail}.
            </p>
          )
        },
        {
          title: "What we collect",
          body: (
            <>
              <p>We only collect what the features you use need:</p>
              <ul>
                <li>
                  <b>Account details:</b> your name, email, phone number and password. Passwords are stored in a scrambled form that we can&apos;t read.
                </li>
                <li>
                  <b>Health and fitness data you enter:</b> height, weight, age, sex, BMI, calorie targets, goals, workouts and progress photos.
                </li>
                <li>
                  <b>Steps and activity:</b> on Android, from Health Connect, only if you allow it.
                </li>
                <li>
                  <b>Coaching data:</b> your sessions, assigned workouts, and messages and photos you exchange with your coach.
                </li>
                <li>
                  <b>Google Calendar events:</b> only if you connect your calendar, and only to show them beside your sessions.
                </li>
                <li>
                  <b>Payments:</b> what you bought, the amount, the status and a payment reference. Razorpay handles your card or bank details, and we never receive them.
                </li>
                <li>
                  <b>Notifications:</b> a device token, only if you turn notifications on.
                </li>
              </ul>
              <p>This website has no advertising trackers. The calculator works in your browser and doesn&apos;t send your numbers to us.</p>
            </>
          )
        },
        {
          title: "Why we use it",
          body: (
            <ul>
              <li>To create and protect your account.</li>
              <li>To run the fitness features you choose to use.</li>
              <li>To arrange your sessions and let your coach plan for you.</li>
              <li>To take payments, send receipts and keep the records the law requires.</li>
              <li>To answer you when you ask for help.</li>
            </ul>
          )
        },
        {
          title: "Who can see it",
          body: (
            <>
              <p>The coach you book or are assigned can see what they need to coach you. A small number of FitNerve administrators can see data to run and support the service.</p>
              <p>We use service providers for hosting, email, notifications, file storage, video meetings (Google Meet) and payments (Razorpay). They may handle your data only to provide those services. We don&apos;t sell your data, and we don&apos;t use health data for advertising.</p>
            </>
          )
        },
        {
          title: "Google and Health Connect data",
          body: (
            <>
              <p>Calendar access is read-only. FitNerve never creates, edits or deletes events in your personal calendar, and doesn&apos;t show your events to other users. You can disconnect at any time in the app or in your Google Account, which deletes the stored connection.</p>
              <p>FitNerve&apos;s use of information received from Google APIs follows the Google API Services User Data Policy, including its Limited Use requirements. Health Connect data is used only for your activity reports, and is never sold or used for advertising.</p>
            </>
          )
        },
        {
          title: "How long we keep it",
          body: (
            <p>
              We keep your data while your account is open. When you delete your account, your profile, health data, photos and messages are deleted. If you paid through FitNerve, we keep the payment, plan and session records for accounting and legal reasons, without your name, email or phone number.
            </p>
          )
        },
        {
          title: "Your choices",
          body: (
            <>
              <p>In the app, under Profile, then Privacy &amp; Security, you can:</p>
              <ul>
                <li>download a copy of your information</li>
                <li>ask us to correct it</li>
                <li>withdraw consent you gave earlier</li>
                <li>name someone to act for you</li>
                <li>raise a grievance</li>
              </ul>
              <p>
                You can also <a href={app.deleteAccount}>delete your account on the web</a> or write to {mail}.
              </p>
            </>
          )
        },
        {
          title: "Children",
          body: (
            <p>
              You must be at least <Fill value={policies.minimumAge} label="minimum age" /> to have a FitNerve account. If you think a child has signed up, tell us and we&apos;ll remove the account.
            </p>
          )
        },
        {
          title: "Changes to this policy",
          body: <p>If we change how we use your data, we&apos;ll update this page and the notice in the app, and change the date at the top.</p>
        }
      ]}
    />
  );
}
