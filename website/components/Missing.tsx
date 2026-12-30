/** Shows a value, or a clear label when the founders still have to supply it. */
export function Fill({ value, label }: { value: string | number | null; label: string }) {
  return value === null ? <span className="missing">To add: {label}</span> : <>{value}</>;
}
