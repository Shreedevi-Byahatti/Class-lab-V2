import type { Config } from "tailwindcss";

// Catppuccin Mocha palette (https://github.com/catppuccin/discord)
// Applied to ClassLab as a Discord-style theme. Existing semantic aliases
// (panel, panel2, accent, text, muted, etc.) are mapped onto Catppuccin so
// legacy components inherit the look without per-file changes.
const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Catppuccin Mocha — Surfaces
        ctp: {
          base:     "#1e1e2e", // page bg
          mantle:   "#181825", // sidebar
          crust:    "#11111b", // darkest (header, inputs)
          surface0: "#313244", // raised
          surface1: "#45475a", // hover
          surface2: "#585b70",
          overlay0: "#6c7086",
          overlay1: "#7f849c",
          overlay2: "#9399b2",
          // Catppuccin Mocha — Text
          subtext0: "#a6adc8",
          subtext1: "#bac2de",
          text:     "#cdd6f4",
          // Catppuccin Mocha — Accents
          rosewater:"#f5e0dc",
          flamingo: "#f2cdcd",
          pink:     "#f5c2e7",
          mauve:    "#cba6f7",  // primary accent
          red:      "#f38ba8",
          maroon:   "#eba0ac",
          peach:    "#fab387",
          yellow:   "#f9e2af",
          green:    "#a6e3a1",
          teal:     "#94e2d5",
          sky:      "#89dceb",
          sapphire: "#74c7ec",
          blue:     "#89b4fa",  // alt accent for links
          lavender: "#b4befe",
        },

        // Snapchat energy accents (used sparingly for celebratory moments) ─
        snap: {
          yellow: "#FFFC00",  // ghost yellow — "NEW" badges, FAB
          pink:   "#FF2D87",  // hot pink — streak fire, level-up bursts
          flame:  "#FF6B35",  // orange flame
        },

        // Legacy class-lab aliases mapped onto Catppuccin Mocha ────────
        bg:      "#1e1e2e",  // = ctp.base
        panel:   "#181825",  // = ctp.mantle
        panel2:  "#313244",  // = ctp.surface0
        edge:    "#45475a",  // = ctp.surface1
        accent:  "#cba6f7",  // = ctp.mauve (primary)
        accent2: "#b4befe",  // = ctp.lavender
        success: "#a6e3a1",  // = ctp.green
        warn:    "#f9e2af",  // = ctp.yellow
        danger:  "#f38ba8",  // = ctp.red
        text:    "#cdd6f4",  // = ctp.text
        muted:   "#a6adc8",  // = ctp.subtext0
      },
      fontFamily: {
        // "Noto Color Emoji" sits BEFORE `sans-serif`: each @font-face has a
        // unicode-range covering only emoji codepoints, so text characters
        // cascade past it to gg sans / Noto Sans, but emoji characters
        // resolve to our bundled font instead of falling through to
        // `sans-serif` (which triggers OS emoji — Apple on Mac, Segoe on
        // Windows — and defeats the whole point of bundling Noto).
        sans: [
          '"gg sans"',
          '"Noto Sans"',
          '"Noto Color Emoji"',
          '"Helvetica Neue"',
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        display: [
          '"gg sans"',
          '"Noto Sans"',
          '"Noto Color Emoji"',
          '"Helvetica Neue"',
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: ['"JetBrains Mono"', '"Noto Color Emoji"', "Menlo", "Consolas", "ui-monospace", "monospace"],
      },
      borderRadius: {
        DEFAULT: "0.375rem",
      },
      boxShadow: {
        elevated: "0 8px 16px rgba(17,17,27,0.4)",
        modal:    "0 0 0 1px rgba(17,17,27,0.6), 0 8px 32px rgba(17,17,27,0.6)",
      },
    },
  },
  plugins: [],
};
export default config;
