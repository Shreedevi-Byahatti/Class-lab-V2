import type { Config } from "tailwindcss";

// Discord-inspired palette. Existing class-lab semantic aliases (panel, panel2,
// edge, accent, text, muted, etc.) are mapped onto Discord's tokens so legacy
// components inherit the look without per-file changes.
const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Discord palette ───────────────────────────────────────────────
        blurple: {
          DEFAULT: "#5865F2",
          50: "#EEF0FE",
          100: "#DDE1FD",
          200: "#BBC4FB",
          300: "#98A6F9",
          400: "#7689F6",
          500: "#5865F2", // primary CTA
          600: "#4752C4", // hover / pressed
          700: "#3C45A5",
          800: "#313885",
          900: "#262B66",
        },
        // Discord neutrals (greys)
        discord: {
          black:     "#1E1F22", // darkest — server list rail
          darker:    "#202225",
          dark:      "#2B2D31", // sidebar
          medium:    "#313338", // main bg
          light:     "#383A40", // hover / input
          lighter:   "#404249", // inputs hover
          border:    "#3F4147", // divider
        },
        // Status colors
        success: "#23A55A",
        warn:    "#F0B232",
        danger:  "#F23F43",
        // Text hierarchy
        "discord-text": {
          DEFAULT:    "#F2F3F5", // header / strong
          normal:     "#DBDEE1", // body
          muted:      "#B5BAC1", // secondary
          faint:      "#80848E", // tertiary / placeholder
        },

        // Legacy class-lab aliases (mapped onto Discord palette) ────────
        bg:      "#1E1F22", // = discord.black (page bg)
        panel:   "#2B2D31", // = discord.dark
        panel2:  "#313338", // = discord.medium
        edge:    "#3F4147", // = discord.border
        accent:  "#5865F2", // = blurple
        accent2: "#4752C4", // = blurple-600 (hover)
        text:    "#F2F3F5", // = discord-text
        muted:   "#B5BAC1", // = discord-text.muted
      },
      fontFamily: {
        sans: [
          '"gg sans"',
          '"Noto Sans"',
          '"Helvetica Neue"',
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        display: [
          '"gg sans"',
          '"Noto Sans"',
          '"Helvetica Neue"',
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: ['"JetBrains Mono"', "Menlo", "Consolas", "ui-monospace", "monospace"],
      },
      borderRadius: {
        DEFAULT: "0.25rem", // Discord uses tighter corners than the default
      },
      boxShadow: {
        elevated: "0 8px 16px rgba(0,0,0,0.24)",
        modal:    "0 0 0 1px rgba(0,0,0,0.4), 0 4px 20px rgba(0,0,0,0.5)",
      },
    },
  },
  plugins: [],
};
export default config;
