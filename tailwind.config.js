/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require("nativewind/preset")],
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}", "./global.css"],
  // Media-based dark mode makes react-native-css-interop's web color-scheme
  // observer throw ("Cannot manually set color scheme...") the moment
  // react-native-reanimated injects its layout-animation <style> tags into
  // <head> on web — the observer sees a head mutation and tries to set the
  // scheme, which is only legal in "class" mode. The app has no `dark:`
  // classes, so this has no visual effect; it just avoids that crash path.
  darkMode: "class",
  theme: {
    // Custom breakpoint for tablets (iPad mini portrait is 744pt, so the
    // default Tailwind "md" at 768 would miss it) — phones never reach 700pt
    // in either orientation, so `tablet:` classes only ever activate on
    // actual tablets, never on phones of any size.
    screens: {
      tablet: "700px"
    },
    extend: {
      colors: {
        primary: "#2563EB",
        secondary: "#06B6D4",
        success: "#22C55E",
        background: "#EEF4FF",
        text: "#081225",
        muted: "#6B7A90",
        card: "#FDFEFF",
        border: "#DCE8F8",
        panel: "#0D1B2A",
        panelSoft: "#13253B",
        accent: "#7DD3FC"
      },
      boxShadow: {
        soft: "0 12px 32px rgba(8, 18, 37, 0.10)",
        card: "0 18px 48px rgba(37, 99, 235, 0.10)"
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem"
      }
    }
  },
  plugins: []
};
