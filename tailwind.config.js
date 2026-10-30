/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require("nativewind/preset")],
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}", "./global.css"],
  // Keep class-based dark mode to avoid the web color-scheme observer error.
  darkMode: "class",
  theme: {
    extend: {
      screens: { tablet: "700px" },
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
      borderRadius: { "4xl": "2rem", "5xl": "2.5rem" }
    }
  },
  plugins: []
};
