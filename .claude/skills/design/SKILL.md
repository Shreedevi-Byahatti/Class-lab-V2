---
name: design
description: Design and review ClassLab's UI with craft — visual hierarchy, color/type/spacing, and kid-legible layouts — honoring the existing design system and the platform's hard-won rendering gotchas. Use when building/reviewing a component, page, or visual, or when asked to make something look right.
---

# design — the visual-craft lens

Two audiences, two bars: **kids (6–8)** need big, legible, playful, forgiving UI; **teachers**
need a calm, scannable dashboard. Honor what's already there before inventing.

## Honor the existing system first
- **Theme:** Catppuccin CSS variables (`var(--ctp-base|mantle|surface0|text|subtext0|mauve|
  green|yellow|blue…)`) + the SNAP accent gradients (`--snap-pink`, `--snap-yellow`). Use the
  tokens; don't hardcode hex.
- **Type/spacing:** self-hosted fonts; match the existing scale + the `text-[13px]/[14px]`,
  `rounded-full`, `press-bounce` idioms already in the pages. Read a sibling component and match
  its density, not a generic template.
- Precedence: the user's words → the existing system → your choices.

## Kid-facing craft
- Big tap targets, bold weights, immediate visual feedback, playful but not noisy. Copy is
  Grade-1 (simple words, no em-dashes). Emoji is OS-native by design.
- The learning animation IS content — never freeze it (see gotchas).

## Teacher-facing craft (dashboards are scanned, not read)
- Summary before detail; encode state in FORM as well as number (pill/chip/dot: active ·
  completed · locked). Live data should look live. Tables scroll inside their own container;
  the page body never scrolls sideways.

## Hard rendering gotchas — do NOT re-introduce (CLAUDE.md §7)
- **No bundled emoji font** (Noto Color Emoji) in the CSS/Tailwind stack — Safari renders the
  COLRv1 subset BLANK, blanking maze sprites/icons. OS-native emoji is intentional.
- **No blanket `@media (prefers-reduced-motion){ * }` reset** — it froze the educational
  animations. The robot moving is the lesson.
- **No CSS `zoom` on `<html>`** (density/auto-fit) — it breaks Blockly's `getBoundingClientRect`
  drag hit-targets. Test BlockLab drag before shipping any root-zoom change.

## Reviewing a design
Does it use the tokens (not stray hex)? Match the sibling components' density/idioms? Legible +
forgiving for a 6-yo (or calm + scannable for a teacher)? Respect the emoji/motion/zoom gotchas?
Body never scrolls sideways; keyboard focus visible? Screenshot-compare against the reference if
recreating one (CLAUDE.md website-recreation flow: iterate to ~2-3px).
