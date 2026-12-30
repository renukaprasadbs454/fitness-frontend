import { faqs } from "@/lib/content";

export function Faq() {
  return (
    <div className="faq">
      {faqs.map((item) => (
        <details key={item.q} name="faq">
          <summary>
            {item.q}
            <i aria-hidden="true" />
          </summary>
          <p>{item.a}</p>
        </details>
      ))}
    </div>
  );
}
