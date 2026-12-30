import { app } from "@/lib/site";
import { BookButton } from "./Links";

export function Closing() {
  return (
    <section className="closing">
      <h2 data-impulse>Your first 30 minutes are free.</h2>
      <div>
        <p>
          Meet a trainer, ask anything, and leave knowing what to do next.
          {app.playStore || app.appStore ? "" : " FitNerve runs in your browser today, with Android and iPhone apps on the way."}
        </p>
        <BookButton tone="dark" />
        {(app.playStore || app.appStore) && (
          <p className="stores">
            {app.playStore && <a href={app.playStore}>Get it on Google Play</a>}
            {app.appStore && <a href={app.appStore}>Download on the App Store</a>}
          </p>
        )}
      </div>
    </section>
  );
}
