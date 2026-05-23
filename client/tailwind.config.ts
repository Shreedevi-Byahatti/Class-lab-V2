import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0b0f17",
        panel: "#121826",
        panel2: "#1a2233",
        edge: "#243049",
        accent: "#7862ee",
        accent2: "#b47bff",
        success: "#6bcb77",
        warn: "#ffd93d",
        danger: "#ff6b6b",
        text: "#e6ebf5",
        muted: "#8a93a6",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Helvetica", "sans-serif"],
        mono: ["JetBrains Mono", "Menlo", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
