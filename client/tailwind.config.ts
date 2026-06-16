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
        // Inter (self-hosted) is the primary UI face — replaced the dead
        // "gg sans" discord.com hotlink. "Noto Color Emoji" sits LAST —
        // after `sans-serif` — so OS emoji wins on every device
        // (Apple/Segoe/system-Noto); bundled Noto is a safety net for
        // systems with no emoji font. We tried putting Noto earlier
        // (commit 6a49f82) for cross-device pixel-identical emoji, but
        // Safari failed on several Noto subsets and icons went blank
        // (concept cards, toolbox categories, crew tiles). Visibility >
        // consistency. Cross-device emoji consistency is a separate
        // workstream — SVG icons for critical UI like Move-block arrows.
        sans: [
          '"Inter"',
          '"Helvetica Neue"',
          "Helvetica",
          "Arial",
          "sans-serif",
          '"Noto Color Emoji"',
        ],
        display: [
          '"Inter"',
          '"Helvetica Neue"',
          "Helvetica",
          "Arial",
          "sans-serif",
          '"Noto Color Emoji"',
        ],
        mono: ['"JetBrains Mono"', "Menlo", "Consolas", "ui-monospace", "monospace", '"Noto Color Emoji"'],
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
