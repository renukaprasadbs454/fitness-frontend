import type { Metadata } from "next";
import { Closing } from "@/components/Closing";
import { PageHead } from "@/components/PageHead";
import { Phone } from "@/components/Phone";
import { Programmes } from "@/components/Programmes";
import { services } from "@/lib/content";

export const metadata: Metadata = {
  title: "What you get",
  description: "Live 1:1 coaching on Google Meet, workouts set by your coach, progress tracking, nutrition tips and reminders. See everything FitNerve includes."
};

const LOOK: Record<string, { screen: string; field: string }> = {
  coaching: { screen: "live", field: "#66ee68" },
  training: { screen: "week", field: "#174a5b" },
  progress: { screen: "progress", field: "#cfe9e4" },
  everyday: { screen: "chat", field: "#66ee68" }
};

export default function Services() {
  return (
    <>
      <PageHead title="Everything you get with FitNerve">
        <p>A plan pays for your trainer&apos;s time: live sessions and chat. The training, tracking and learning tools in the app are free.</p>
      </PageHead>
      {services.map((group) => (
        <section key={group.id} id={group.id} className="section white service">
          <div className="service-look" style={{ background: LOOK[group.id].field }}>
            <div className="phone">
              <Phone screen={LOOK[group.id].screen} />
            </div>
          </div>
          <div className="service-text">
            <h2 data-impulse>{group.name}</h2>
            <p className="lead">{group.lead}</p>
            <dl>
              {group.items.map((item) => (
                <div key={item.name}>
                  <dt>
                    {item.name}
                    {item.tag && <span className={`tag${item.tag === "Free" ? " free" : ""}`}>{item.tag}</span>}
                  </dt>
                  <dd>{item.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      ))}
      <section className="section dark">
        <div className="section-head">
          <h2 data-impulse>The workout library</h2>
          <p>Open a programme to see its exercises.</p>
        </div>
        <Programmes />
      </section>
      <Closing />
    </>
  );
}
