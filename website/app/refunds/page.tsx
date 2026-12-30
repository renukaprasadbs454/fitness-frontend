import type { Metadata } from "next";
import { Legal } from "@/components/Legal";
import { Fill } from "@/components/Missing";
import { contactEmail, policies } from "@/lib/site";

export const metadata: Metadata = { title: "Refunds and cancellation", description: "How to cancel a FitNerve session or plan, and when you get your money back." };

const mail = <a href={`mailto:${contactEmail}`}>{contactEmail}</a>;

export default function Refunds() {
  return (
    <Legal
      title="Refunds and cancellation"
      intro="How to cancel a session or a plan, and when you get your money back."
      sections={[
        {
          title: "Cancelling a session",
          body: (
            <>
              <p>Open the session in Appointments and choose Cancel or Reschedule, any time before it starts. The session goes back into your plan, and you can book it again while the plan is active.</p>
              <p>Once a session has started it counts as used, even if you don&apos;t join.</p>
            </>
          )
        },
        {
          title: "If your coach cancels",
          body: <p>If your coach cancels or can&apos;t attend, the session doesn&apos;t count. Book another time, or ask us to move you to a different coach.</p>
        },
        {
          title: "Cancelling a plan",
          body: (
            <>
              <p>Plans don&apos;t renew by themselves, so there&apos;s nothing to switch off. Your plan simply ends on the date shown in the app.</p>
              <p>
                <Fill value={policies.refundRule} label="your refund rule for plans that aren't used up" />
              </p>
            </>
          )
        },
        {
          title: "When we always refund",
          body: (
            <ul>
              <li>You were charged twice for the same purchase.</li>
              <li>You were charged, but your plan or session pack never became active.</li>
              <li>We can&apos;t provide the coaching you paid for.</li>
            </ul>
          )
        },
        {
          title: "How to ask",
          body: (
            <p>
              Write to {mail} from the email address on your account, with the payment ID from your receipt. We usually reply within one to two business days.
            </p>
          )
        },
        {
          title: "How you are paid back",
          body: <p>Refunds go back through Razorpay to the card, account or wallet you paid with. Your bank decides how quickly the money shows up after that.</p>
        }
      ]}
    />
  );
}
