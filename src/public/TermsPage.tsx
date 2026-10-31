import { BulletList, DocumentPage, OFFICIAL_EMAIL, Paragraph, PUBLIC_LINKS, Section, WebLink } from "./PublicLayout";

const LAST_UPDATED = "September 19, 2026";

export function TermsPage() {
  return (
    <DocumentPage
      title="Terms of Service"
      lastUpdated={LAST_UPDATED}
      intro="These Terms of Service (“Terms”) govern your use of the FitNerve fitness and wellness application, including the Android app, the web app at fitnerve.vercel.app and the related services (together, “FitNerve” or the “Service”). Please read them carefully."
    >
      <Section title="1. Acceptance of Terms">
        <Paragraph>
          By creating an account or using FitNerve you agree to these Terms and to our{" "}
          <WebLink href={PUBLIC_LINKS.privacy} className="text-base font-semibold text-primary">
            Privacy Policy
          </WebLink>
          , which explains how we handle your information. If you do not agree, do not use the Service.
        </Paragraph>
      </Section>

      <Section title="2. Description of the Service">
        <Paragraph>FitNerve is a fitness and wellness application that lets members:</Paragraph>
        <BulletList
          items={[
            "browse, create, schedule and complete workouts, including custom workouts and workouts assigned by a coach;",
            "track activity and progress, including step counts (on Android via Health Connect), measurements, BMI and calorie calculations and progress photos;",
            "find coaches, book and manage appointments, and chat with coaches;",
            "read articles, workout tips and nutrition tips;",
            "optionally connect Google Calendar to see upcoming events alongside FitNerve appointments and workouts."
          ]}
        />
        <Paragraph>Coaches use FitNerve to manage their appointments, assign workouts and communicate with the members they train.</Paragraph>
      </Section>

      <Section title="3. Eligibility and accounts">
        <BulletList
          items={[
            "You must be at least 13 years old to use FitNerve. If you are under the age of majority where you live, you may use FitNerve only with the involvement of a parent or guardian.",
            "You must provide accurate registration details (name, email address, phone number) and verify your email address when asked.",
            "You are responsible for keeping your password confidential and for all activity under your account. Tell us immediately if you suspect unauthorised use.",
            "Coach accounts are created and managed by FitNerve administrators. Coaches must provide accurate professional information and act in good faith towards members."
          ]}
        />
      </Section>

      <Section title="4. Your responsibilities">
        <Paragraph>When using FitNerve you agree not to:</Paragraph>
        <BulletList
          items={[
            "use the Service for any unlawful purpose or in violation of these Terms;",
            "upload content (including photos and messages) that is unlawful, abusive, harassing, sexually explicit, or that infringes someone else's rights;",
            "impersonate another person or misrepresent your affiliation with any person or organisation;",
            "attempt to gain unauthorised access to the Service, other accounts, or the systems that run FitNerve;",
            "interfere with or disrupt the Service, or copy, scrape or reverse-engineer it."
          ]}
        />
      </Section>

      <Section title="5. Your content">
        <Paragraph>
          You keep ownership of the content you submit to FitNerve, such as profile and progress photos, custom workouts and chat messages. You grant
          FitNerve a limited, non-exclusive licence to store, process and display that content solely to operate and provide the Service to you and to
          the coaches you choose to work with. You are responsible for having the rights to anything you upload.
        </Paragraph>
      </Section>

      <Section title="6. Fitness and wellness disclaimer">
        <Paragraph>
          FitNerve provides general fitness information and tools for organising your training. It does not provide medical advice, diagnosis or
          treatment, and it is not a substitute for advice from a qualified healthcare professional. Calculators such as BMI and calorie estimates are
          general-purpose estimates only.
        </Paragraph>
        <Paragraph>
          Consult a doctor before beginning any exercise or nutrition programme, especially if you have a medical condition, are pregnant, or have not
          exercised regularly. You are responsible for exercising safely and within your own limits. Coaches on FitNerve provide fitness guidance,
          not medical care.
        </Paragraph>
      </Section>

      <Section title="7. Third-party integrations">
        <Paragraph>
          FitNerve can connect to third-party services at your request, including Google Calendar and Google Health Connect (Android). These services
          are provided by third parties under their own terms and privacy policies. FitNerve is not responsible for their availability, accuracy or
          conduct. Some workout screens link to YouTube; leaving FitNerve to a third-party site is at your own discretion.
        </Paragraph>
      </Section>

      <Section title="8. Google Calendar integration">
        <BulletList
          items={[
            "Connecting Google Calendar is optional and requires you to sign in with Google and grant FitNerve read-only calendar access.",
            "FitNerve uses this access only to display your upcoming Google Calendar events inside the app. It does not create, modify or delete events.",
            "You can disconnect Google Calendar at any time from inside FitNerve or from your Google Account settings.",
            "FitNerve's use of information received from Google APIs complies with the Google API Services User Data Policy, including the Limited Use requirements, as described in our Privacy Policy."
          ]}
        />
      </Section>

      <Section title="9. Intellectual property">
        <Paragraph>
          The FitNerve name, logo, app, design and content provided by FitNerve (including workout programs, articles and tips) are owned by FitNerve or
          its licensors and are protected by applicable intellectual-property laws. You may use them only as part of the Service and for your personal,
          non-commercial use, unless we agree otherwise in writing.
        </Paragraph>
      </Section>

      <Section title="10. Service availability and changes">
        <Paragraph>
          We work to keep FitNerve available, but the Service is provided “as is” and “as available”. We may change, suspend or discontinue any part of
          FitNerve at any time, and we may impose limits on certain features. We are not liable for any interruption or loss of data, although we make
          reasonable efforts to protect your information as described in the Privacy Policy.
        </Paragraph>
      </Section>

      <Section title="11. Limitation of liability">
        <Paragraph>
          To the fullest extent permitted by law, FitNerve and the people who build and operate it are not liable for any indirect, incidental,
          special, consequential or punitive damages, or for any loss of data, profits or goodwill, arising out of or related to your use of the
          Service, including any injury that results from exercise or from following guidance provided through FitNerve. Nothing in these Terms
          limits liability that cannot be limited under applicable law.
        </Paragraph>
      </Section>

      <Section title="12. Termination">
        <BulletList
          items={[
            "You may stop using FitNerve at any time and may request deletion of your account by contacting support.",
            "We may suspend or terminate your access if you breach these Terms, if required by law, or if continuing to provide the Service becomes impractical.",
            "On termination, the licence granted to you under these Terms ends. Sections that by their nature should survive (including 5, 6, 9, 11 and 14) continue to apply."
          ]}
        />
      </Section>

      <Section title="13. Changes to these Terms">
        <Paragraph>
          We may update these Terms from time to time. The “Last updated” date at the top shows when they were last revised, and the current version is
          always available at fitnerve.vercel.app/terms. Continuing to use FitNerve after a change means you accept the updated Terms.
        </Paragraph>
      </Section>

      <Section title="14. Governing law">
        <Paragraph>
          These Terms are governed by the laws of the jurisdiction in which the FitNerve team operates, without regard to conflict-of-law rules, and
          any dispute will be resolved in the courts of that jurisdiction unless applicable consumer-protection law gives you the right to bring a
          claim elsewhere.
        </Paragraph>
      </Section>

      <Section title="15. Contact">
        <Paragraph>
          Questions about these Terms or other FitNerve communications? Email{" "}
          <WebLink href={`mailto:${OFFICIAL_EMAIL}`} className="text-base font-semibold text-primary">
            {OFFICIAL_EMAIL}
          </WebLink>
          .
        </Paragraph>
      </Section>
    </DocumentPage>
  );
}
