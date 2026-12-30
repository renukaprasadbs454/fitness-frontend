import Link from "next/link";
import { Calculator } from "@/components/Calculator";
import { Closing } from "@/components/Closing";
import { Faq } from "@/components/Faq";
import { HeroTitle } from "@/components/HeroTitle";
import { Journey } from "@/components/Journey";
import { BookButton, TextLink } from "@/components/Links";
import { NerveRunner } from "@/components/NerveRunner";
import { Plans } from "@/components/Plans";
import { Programmes } from "@/components/Programmes";
import { services } from "@/lib/content";

export default function Home() {
  return (
    <>
      <section className="stage" data-stage>
        <div className="stage-sticky">
          <NerveRunner />
        </div>
        <div className="hero">
          <HeroTitle lines={["A real coach,", "watching", "every rep."]} />
          <div className="hero-side">
            <p>FitNerve is live 1:1 fitness coaching online. Meet your own trainer on Google Meet, and let the app carry the plan between sessions.</p>
            <div className="hero-actions">
              <BookButton />
              <TextLink href="/pricing">See the plans</TextLink>
            </div>
          </div>
        </div>
        <div className="statement" data-fill-scope>
          <p data-fill>A video can&apos;t see your knees cave in. A person can. So every FitNerve session is a live call with one trainer, who knows your name, your goal and what you lifted last week.</p>
        </div>
      </section>

      <section className="section paper" id="how">
        <div className="section-head">
          <h2 data-impulse>From first call to first results</h2>
          <p>One coach, one app and six simple steps.</p>
        </div>
        <Journey />
      </section>

      <section className="section dark">
        <div className="section-head">
          <h2 data-impulse>Train for what you want</h2>
          <p>Five programmes come with the app. Your coach can use them as they are, or build one around you.</p>
        </div>
        <Programmes />
      </section>

      <section className="section white">
        <div className="section-head">
          <h2 data-impulse>Everything that comes with it</h2>
          <TextLink href="/services">See every feature</TextLink>
        </div>
        <div className="index" data-rise="children">
          {services.map((group) => (
            <Link key={group.id} href={`/services#${group.id}`} className="index-row">
              <h3>{group.name}</h3>
              <p>{group.lead}</p>
              <ul>
                {group.items.map((item) => (
                  <li key={item.name}>{item.name}</li>
                ))}
              </ul>
            </Link>
          ))}
        </div>
      </section>

      <section className="section mint">
        <div className="section-head">
          <h2 data-impulse>Find your starting point</h2>
          <p>Move the sliders to see a daily calorie target. It&apos;s the same calculation the app uses.</p>
        </div>
        <Calculator />
      </section>

      <section className="section paper" id="plans">
        <div className="section-head">
          <h2 data-impulse>Plans that cost less the longer you train</h2>
          <p>Every plan includes live 1:1 sessions and chat with your coach.</p>
        </div>
        <Plans />
      </section>

      <section className="section white split">
        <div className="section-head">
          <h2 data-impulse>Questions people ask first</h2>
          <TextLink href="/contact">Ask us something else</TextLink>
        </div>
        <Faq />
      </section>

      <Closing />
    </>
  );
}
