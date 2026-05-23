import type { Config } from "tailwindcss";

// Mirrors /Users/paul/Documents/new_ad_analyzer/client/tailwind.config.js so ClassLab
// and BAD share the same design language. Existing class-lab semantic aliases
// (panel, panel2, edge, accent, text, muted, etc.) are mapped onto BAD's palette
// so legacy components keep rendering without per-file changes.
const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        // BAD palette ──────────────────────────────────────────────────────
        brand: {
          50: "#eef2ff", 100: "#e0e7ff", 200: "#c7d2fe", 300: "#a5b4fc",
          400: "#818cf8", 500: "#6366f1", 600: "#4f46e5", 700: "#4338ca",
          800: "#3730a3", 900: "#312e81", 950: "#1e1b4b",
        },
        // Note: BAD's "accent" (orange) namespace conflicts with class-lab's
        // legacy "accent" semantic token (brand-indigo). We rename BAD's
        // orange palette to `warmaccent` to keep both available.
        warmaccent: {
          50: "#fff7ed", 100: "#ffedd5", 200: "#fed7aa", 300: "#fdba74",
          400: "#fb923c", 500: "#f97316",
        },
        surface: {
          0:   "#0a0f1e",
          50:  "#0e1426",
          100: "#111827",
          200: "#1a2235",
          300: "#1f2937",
        },
        dt: {
          primary:   "#f1f5f9",
          secondary: "#94a3b8",
          tertiary:  "#64748b",
          muted:     "#475569",
        },
        // Legacy class-lab aliases mapped onto BAD palette ─────────────────
        bg: "#0a0f1e",         // = surface-0
        panel: "#111827",      // = surface-100
        panel2: "#1a2235",     // = surface-200
        edge: "#1f2937",       // = surface-300 (subtle border)
        accent: "#6366f1",     // = brand-500
        accent2: "#818cf8",    // = brand-400
        success: "#34d399",    // = emerald-400
        warn: "#fbbf24",       // = amber-400
        danger: "#f87171",     // = red-400
        text: "#f1f5f9",       // = dt-primary
        muted: "#8b95a8",      // sits between dt-secondary and dt-tertiary
      },
      fontFamily: {
        display: ['"DM Sans"', '"Inter"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgba(0, 0, 0, 0.2)",
        card: "0 0 0 1px rgba(255, 255, 255, 0.04), 0 1px 3px 0 rgba(0, 0, 0, 0.3)",
        "card-lg": "0 0 0 1px rgba(255, 255, 255, 0.06), 0 4px 12px -2px rgba(0, 0, 0, 0.4)",
        elevated: "0 0 0 1px rgba(255, 255, 255, 0.06), 0 8px 24px -4px rgba(0, 0, 0, 0.5)",
        modal: "0 0 0 1px rgba(255, 255, 255, 0.08), 0 20px 60px -12px rgba(0, 0, 0, 0.7)",
        nav: "0 1px 0 0 rgba(255, 255, 255, 0.04)",
        glow: "0 0 20px -4px rgba(99, 102, 241, 0.3)",
        "glow-lg": "0 0 30px -4px rgba(99, 102, 241, 0.4)",
        "inner-glow": "inset 0 1px 0 0 rgba(255, 255, 255, 0.04)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.25rem",
      },
      animation: {
        "slide-up": "slide-up 0.2s ease-out",
        "slide-in-right": "slide-in-right 0.25s ease-out",
        "fade-in": "fade-in 0.15s ease-out",
        "scale-in": "scale-in 0.15s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "glow-pulse": "glow-pulse 2s ease-in-out infinite alternate",
      },
      keyframes: {
        "slide-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-right": {
          from: { opacity: "0", transform: "translateX(40px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.95)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "glow-pulse": {
          from: { boxShadow: "0 0 20px -4px rgba(99, 102, 241, 0.2)" },
          to: { boxShadow: "0 0 30px -2px rgba(99, 102, 241, 0.4)" },
        },
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.4, 0, 0.2, 1)",
      },
    },
  },
  plugins: [],
};
export default config;
