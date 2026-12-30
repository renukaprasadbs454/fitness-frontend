import Image from "next/image";
import type { ReactNode } from "react";

/**
 * Drawn versions of the FitNerve app's own screens, in the app's colours.
 * They are illustrations with sample content, so screen readers skip them.
 */
const Button = ({ children }: { children: ReactNode }) => <div className="p-btn">{children}</div>;

const screens: Record<string, ReactNode> = {
  talk: (
    <>
      <h4>Free consultation</h4>
      <p className="p-sub">30 minutes with a coach</p>
      <div className="p-days">
        {["Mon 11", "Tue 12", "Wed 13", "Thu 14"].map((day, i) => (
          <span key={day} className={i === 1 ? "on" : ""}>
            {day.slice(0, 3)}
            <b>{day.slice(4)}</b>
          </span>
        ))}
      </div>
      <div className="p-slots">
        {["7:00 am", "8:30 am", "12:00 pm", "5:30 pm", "6:30 pm", "8:00 pm"].map((slot, i) => (
          <span key={slot} className={i === 4 ? "pick" : ""}>
            {slot}
          </span>
        ))}
      </div>
      <div className="p-card p-note">
        <b>Tue 12 Jan, 6:30 pm</b>
        <small>Your meeting link appears here once your coach confirms.</small>
      </div>
      <Button>Book free consultation</Button>
    </>
  ),
  plan: (
    <>
      <h4>Checkout</h4>
      <div className="p-card">
        <div className="p-plan">
          <b>Quarterly</b>
          <small>3 months</small>
        </div>
        <div className="p-row">
          <span>Price</span>
          <span>₹3,499</span>
        </div>
        <div className="p-row p-total">
          <b>Total</b>
          <b>₹3,499</b>
        </div>
        <Button>Pay ₹3,499</Button>
        <small className="p-centre">UPI, cards, net banking and wallets. Payments are handled securely by Razorpay.</small>
      </div>
      <div className="p-card p-paid">
        <svg viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="20" />
          <path d="m15 25 6 6 13-14" />
        </svg>
        <div>
          <b>Payment successful</b>
          <small>Your plan is active.</small>
        </div>
      </div>
    </>
  ),
  live: (
    <div className="p-call">
      <Image src="/img/yoga.webp" alt="" fill sizes="340px" />
      <div className="p-live">
        <i /> Live, 24:10
      </div>
      <div className="p-coach">
        <svg viewBox="0 0 60 60">
          <circle cx="30" cy="22" r="11" />
          <path d="M8 60c0-15 10-23 22-23s22 8 22 23" />
        </svg>
        <span>Your coach</span>
        <em>
          <i />
          <i />
          <i />
        </em>
      </div>
      <p className="p-caption">&ldquo;Sit tall. Let the left shoulder drop.&rdquo;</p>
      <div className="p-controls">
        <span />
        <span />
        <span className="end" />
      </div>
    </div>
  ),
  week: (
    <>
      <h4>This week</h4>
      <p className="p-sub">Assigned by your coach</p>
      <ul className="p-week">
        {[
          ["Mon", "Strength", "50 min"],
          ["Tue", "Live session", "6:30 pm"],
          ["Wed", "Cardio", "35 min"],
          ["Thu", "Rest and stretch", "Walk today"],
          ["Fri", "Strength", "50 min"],
          ["Sat", "Yoga", "40 min"]
        ].map(([day, name, time], i) => (
          <li key={day} className={i < 3 ? "done" : i === 3 ? "today" : ""} style={{ "--i": i } as React.CSSProperties}>
            <span>{day}</span>
            <div>
              <b>{name}</b>
              <small>{time}</small>
            </div>
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" />
              <path d="m7.5 12.5 3 3 6-7" />
            </svg>
          </li>
        ))}
      </ul>
    </>
  ),
  chat: (
    <>
      <h4>Your coach</h4>
      <p className="p-sub">Chat</p>
      <div className="p-chat">
        <p style={{ "--i": 0 } as React.CSSProperties}>How did Monday&apos;s squats feel?</p>
        <p className="me" style={{ "--i": 1 } as React.CSSProperties}>
          Good! My heels lift on the last few reps though.
        </p>
        <p style={{ "--i": 2 } as React.CSSProperties}>That&apos;s tight ankles. Put a small plate under each heel on Friday, and I&apos;ll check your form live.</p>
        <p className="me" style={{ "--i": 3 } as React.CSSProperties}>
          Perfect. Also travelling Saturday.
        </p>
        <p style={{ "--i": 4 } as React.CSSProperties}>No problem, I&apos;ve moved yoga to Sunday.</p>
      </div>
      <div className="p-input">Message</div>
    </>
  ),
  progress: (
    <>
      <h4>Progress</h4>
      <div className="p-card">
        <div className="p-row">
          <span>Weight</span>
          <b>71.4 kg</b>
        </div>
        <svg className="p-chart" viewBox="0 0 260 110">
          <path className="grid" d="M0 20h260M0 55h260M0 90h260" />
          <path className="line" pathLength="1" d="M4 18C30 22 40 34 62 32s34 14 56 18 36 0 58 14 38 12 78 26" />
          <circle cx="254" cy="90" r="6" />
        </svg>
      </div>
      <div className="p-duo">
        <div className="p-card">
          <small>BMI</small>
          <b>23.3</b>
        </div>
        <div className="p-card">
          <small>Daily target</small>
          <b>2,140 kcal</b>
        </div>
      </div>
      <div className="p-card">
        <small>Photo set</small>
        <div className="p-poses">
          {["Front", "Back", "Left", "Right"].map((pose, i) => (
            <span key={pose}>
              <svg viewBox="0 0 40 70">
                <circle cx="20" cy="11" r="6" />
                {i < 2 ? <path d="M20 20v22M20 24 9 40M20 24l11 16M20 42l-7 24M20 42l7 24" /> : <path d={i === 2 ? "M20 20v22M20 25l-4 16M20 42l-3 24M20 42l3 24" : "M20 20v22M20 25l4 16M20 42l-3 24M20 42l3 24"} />}
              </svg>
              {pose}
            </span>
          ))}
        </div>
      </div>
    </>
  )
};

export function Phone({ screen, active = true }: { screen: string; active?: boolean }) {
  return (
    <div className={`p-screen s-${screen}${active ? " active" : ""}`} aria-hidden="true">
      {screens[screen]}
    </div>
  );
}
