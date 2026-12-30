import { app, plans, rupees, sessionPacks } from "@/lib/site";
import { BookButton } from "./Links";

const monthly = plans.find((plan) => plan.months === 1);

export function Plans() {
  return (
    <>
      <div className="plans" data-rise="children">
        {plans.map((plan) => {
          const saving = monthly ? monthly.price * plan.months - plan.price : 0;
          return (
            <article key={plan.name} className={`plan${plan.badge ? ` plan-${plan.badge.split(" ")[0].toLowerCase()}` : ""}`}>
              <header>
                <h3>{plan.name}</h3>
                {plan.badge && <span className="badge">{plan.badge}</span>}
              </header>
              <p className="price">
                {rupees(Math.round(plan.price / plan.months))}
                <small> a month</small>
              </p>
              <p className="plan-total">
                {plan.months === 1 ? "Paid once, for one month" : `${rupees(plan.price)} paid once, for ${plan.months} months`}
                {saving > 0 && <strong>Save {rupees(saving)} compared with paying monthly</strong>}
              </p>
              <p className="plan-note">{plan.note}</p>
              <ul>
                <li>{plan.sessions ? `${plan.sessions} live 1:1 sessions` : "Live 1:1 sessions on Google Meet"}</li>
                <li>Chat with your coach</li>
                <li>Workouts set by your coach</li>
                <li>Personal progress reviews</li>
              </ul>
              <a className="btn plan-btn" href={app.url}>
                Choose {plan.name.toLowerCase()}
              </a>
            </article>
          );
        })}
      </div>
      <div className="plan-extras" data-rise="children">
        <div>
          <h3>Not sure yet?</h3>
          <p>Take the free 30-minute consultation first. No payment details needed.</p>
          <BookButton tone="dark">Book it</BookButton>
        </div>
        <div>
          <h3>Need more sessions?</h3>
          <p>Add a pack to any active plan.</p>
          <ul className="packs">
            {sessionPacks.map((pack) => (
              <li key={pack.sessions}>
                <b>{pack.sessions}</b> sessions
                {pack.price !== null && <span>{rupees(pack.price)}</span>}
              </li>
            ))}
          </ul>
          {sessionPacks.some((pack) => pack.price === null) && <p className="small">See today&apos;s pack prices in the app.</p>}
        </div>
      </div>
      <p className="small plans-fine">
        Prices are in Indian rupees. {plans.some((plan) => plan.sessions === null) && "The number of sessions in each plan is shown in the app before you pay. "}
        Plans don&apos;t renew by themselves. Pay by UPI, card, net banking or wallet through Razorpay.
      </p>
    </>
  );
}
