import type { Metadata } from "next";
import Image from "next/image";
import { Closing } from "@/components/Closing";
import { Fill } from "@/components/Missing";
import { PageHead } from "@/components/PageHead";
import { company, founders, trainers, type Person } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "FitNerve is an online fitness coaching company. Meet the people behind it and how we work."
};

function People({ people, label }: { people: Person[]; label: string }) {
  if (!people.length) {
    return (
      <p className="people-empty">
        <Fill value={null} label={label} />
      </p>
    );
  }
  return (
    <div className="people" data-rise="children">
      {people.map((person) => (
        <article key={person.name}>
          {person.photo && <Image src={person.photo} alt={person.name} width={480} height={560} />}
          <h3>{person.name}</h3>
          <p className="role">{person.role}</p>
          <p>{person.bio}</p>
        </article>
      ))}
    </div>
  );
}

export default function About() {
  return (
    <>
      <PageHead title="Coaching works when someone is paying attention">
        <p>FitNerve connects people with their own fitness trainer, live and online, wherever they live.</p>
      </PageHead>
      <section className="section white">
        <div className="beliefs" data-rise="children">
          <div>
            <h2>One trainer, one client</h2>
            <p>We don&apos;t run group classes. In a FitNerve session, your trainer has one person to watch, and it&apos;s you.</p>
          </div>
          <div>
            <h2>The plan lives with you</h2>
            <p>A session ends but the week goes on. Workouts, notes, reminders and chat keep the plan going until the next call.</p>
          </div>
          <div>
            <h2>Honest about the body</h2>
            <p>We don&apos;t promise a number on a scale. Results depend on you, your health and your time, and your trainer plans with all three.</p>
          </div>
        </div>
      </section>
      <section className="section mint">
        <div className="section-head">
          <h2 data-impulse>The founders</h2>
        </div>
        <People people={founders} label="founders' names, roles and short bios" />
      </section>
      <section className="section paper">
        <div className="section-head">
          <h2 data-impulse>The trainers</h2>
        </div>
        <People people={trainers} label="trainers' names, qualifications and short bios" />
      </section>
      <section className="section white">
        <div className="section-head">
          <h2 data-impulse>The company</h2>
        </div>
        <dl className="facts">
          <div>
            <dt>Legal name</dt>
            <dd>
              <Fill value={company.legalName} label="company legal name" />
            </dd>
          </div>
          <div>
            <dt>Registered address</dt>
            <dd>
              <Fill value={company.address} label="registered address" />
            </dd>
          </div>
          <div>
            <dt>Product</dt>
            <dd>FitNerve, live 1:1 online fitness coaching</dd>
          </div>
        </dl>
      </section>
      <Closing />
    </>
  );
}
