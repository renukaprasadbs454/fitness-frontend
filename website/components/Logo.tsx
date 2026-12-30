import { LOGO_LETTERS, LOGO_RUNNER } from "@/lib/logo";

export function Logo({ className, letters = "#fff" }: { className?: string; letters?: string }) {
  return (
    <svg className={className} viewBox="0 0 2151 372" role="img" aria-label="FitNerve">
      <path d={LOGO_LETTERS} fill={letters} fillRule="evenodd" />
      <path className="runner" d={LOGO_RUNNER} fill="#66ee68" />
    </svg>
  );
}
