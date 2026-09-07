import { useWindowDimensions } from "react-native";

// Design baseline: most of this app's spacing/typography was tuned against a
// ~375pt-wide phone (iPhone-standard). We scale up/down from that baseline
// rather than assuming a fixed size, so the same layout reads correctly on a
// small Android phone (~320pt), a large phone (~430pt), or an iPad (~744pt+).
const BASELINE_WIDTH = 375;
const TABLET_BREAKPOINT = 700;

/** Moderate scaling: moves `size` toward the screen-relative scale factor,
 * but only by `factor` (0-1) of the full difference — avoids text/icons
 * blowing up 2x on a tablet just because the width doubled. */
function moderateScale(size: number, width: number, factor = 0.3) {
  const scale = width / BASELINE_WIDTH;
  return size + (scale - 1) * size * factor;
}

// Full-bleed on every platform, including web on a desktop monitor — no
// phone-width cap. (Flip these back to "max-w-2xl w-full self-center" /
// "max-w-xl w-full self-center" if the web build should ever go back to a
// centered phone-width column instead of filling the browser window.)
export const WEB_CONTAINED_2XL = "";
export const WEB_CONTAINED_XL = "";

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= TABLET_BREAKPOINT;
  const isSmallPhone = width <= 360;

  return {
    width,
    height,
    isTablet,
    isSmallPhone,
    /** Scale a size (fonts, icons, avatar dimensions) moderately with screen width. */
    scale: (size: number, factor = 0.3) => moderateScale(size, width, factor),
    /** Clamp a value between a min and max — handy for images/logos that
     * shouldn't shrink below or grow past a sane size on extreme screens. */
    clamp: (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
  };
}

