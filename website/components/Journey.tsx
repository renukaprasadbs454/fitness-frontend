"use client";

import { useEffect, useRef, useState } from "react";
import { journey } from "@/lib/content";
import { Phone } from "./Phone";

/** Six steps on the left; one phone on the right that follows along. */
export function Journey() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const steps = Array.from(ref.current!.querySelectorAll<HTMLElement>("[data-step]"));
    const watcher = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(Number((entry.target as HTMLElement).dataset.step))),
      { rootMargin: "-50% 0px -50% 0px" }
    );
    steps.forEach((step) => watcher.observe(step));
    return () => watcher.disconnect();
  }, []);

  return (
    <div className="journey" ref={ref}>
      <ol className="journey-steps">
        {journey.map((step, i) => (
          <li key={step.id} data-step={i} className={i === active ? "active" : ""}>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            <div className="journey-inline" style={{ background: step.field }}>
              <div className="phone">
                <Phone screen={step.id} />
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="journey-field" style={{ background: journey[active].field }}>
        <div className="phone phone-big">
          {journey.map((step, i) => (
            <Phone key={step.id} screen={step.id} active={i === active} />
          ))}
        </div>
        <div className="journey-dots" aria-hidden="true">
          {journey.map((step, i) => (
            <i key={step.id} className={i === active ? "on" : ""} />
          ))}
        </div>
      </div>
      <p className="journey-note">App screens are drawn with sample content.</p>
    </div>
  );
}
