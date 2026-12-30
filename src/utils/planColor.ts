export const DEFAULT_PLAN_COLOR = "#2563EB";
const DARK_TEXT = "#0F172A";
const DARK_TEXT_LUMINANCE = 0.0089;

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The plan's color, with whichever of dark or white text is easier to read on it. */
export function planColors(color = DEFAULT_PLAN_COLOR) {
  const light = luminance(color) + 0.05;
  return { background: color, text: 1.05 / light >= light / (DARK_TEXT_LUMINANCE + 0.05) ? "#FFFFFF" : DARK_TEXT };
}
