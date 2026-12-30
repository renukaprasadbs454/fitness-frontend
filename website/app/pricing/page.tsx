import type { Metadata } from "next";
import { Closing } from "@/components/Closing";
import { TextLink } from "@/components/Links";
import { PageHead } from "@/components/PageHead";
import { Plans } from "@/components/Plans";

export const metadata: Metadata = {
  title: "Plans and prices",
  description: "FitNerve coaching plans for one month, three months or a year, with live 1:1 sessions on Google Meet. Start with a free 30-minute consultation."
};

const ROWS: [string, boolean, boolean][] = [
  ["Workout library and custom workouts", true, true],
  ["Workouts assigned by a coach", true, true],
  ["Weight, BMI, calories and photo tracking", true, true],
  ["Training and nutrition tips", true, true],
  ["One free 30-minute consultation", true, true],
  ["Live 1:1 sessions on Google Meet", false, true],
  ["Chat with your coach", false, true],
  ["Personal progress reviews", false, true],
  ["Extra packs of 12, 24 or 36 sessions", false, true]
];

const Mark = ({ yes }: { yes: boolean }) => (
  <td className={yes ? "yes" : "no"}>
    <span className="sr">{yes ? "Included" : "Not included"}</span>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={yes ? "m5 12.5 4.5 4.5L19 7" : "M7 12h10"} />
    </svg>
  </td>
);

export default function Pricing() {
  return (
    <>
      <PageHead title="Simple plans, paid once">
        <p>Choose how long you want to train. There&apos;s no automatic renewal, and the free consultation comes first if you want it.</p>
      </PageHead>
      <section className="section paper">
        <Plans />
      </section>
      <section className="section white">
        <div className="section-head">
          <h2 data-impulse>Free account or a plan</h2>
          <TextLink href="/refunds">Read the refund policy</TextLink>
        </div>
        <table className="compare">
          <thead>
            <tr>
              <th scope="col">What&apos;s included</th>
              <th scope="col">Free</th>
              <th scope="col">Any plan</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, free, plan]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <Mark yes={free} />
                <Mark yes={plan} />
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <Closing />
    </>
  );
}
