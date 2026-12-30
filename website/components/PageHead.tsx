import type { ReactNode } from "react";

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="pagehead">
      <svg className="pagehead-signal" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path key={i} style={{ "--i": i } as React.CSSProperties} pathLength="1" d={`M0 ${60 + i * 20}H${820 + i * 18}c26 0 30-${74 - i * 8} 46-${74 - i * 8}s18 ${104 - i * 11} 38 ${104 - i * 11} 22-${30 - i * 3} 48-${30 - i * 3}H1440`} />
        ))}
      </svg>
      <h1 data-impulse>{title}</h1>
      {children && <div className="pagehead-lead">{children}</div>}
    </header>
  );
}
