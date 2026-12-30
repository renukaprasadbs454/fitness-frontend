import type { ReactNode } from "react";
import { policies } from "@/lib/site";
import { PageHead } from "./PageHead";

export type LegalSection = { title: string; body: ReactNode };

export function Legal({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  const id = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <>
      <PageHead title={title}>
        <p>{intro}</p>
        <p className="small">Last updated {policies.updated}</p>
      </PageHead>
      <div className="section white legal">
        <nav aria-label="On this page">
          {sections.map((section) => (
            <a key={section.title} href={`#${id(section.title)}`}>
              {section.title}
            </a>
          ))}
        </nav>
        <div className="legal-text">
          {sections.map((section) => (
            <section key={section.title} id={id(section.title)}>
              <h2>{section.title}</h2>
              {section.body}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
