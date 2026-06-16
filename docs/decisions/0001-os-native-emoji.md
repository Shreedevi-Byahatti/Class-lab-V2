# ADR-0001: OS-native emoji, not a bundled emoji font

- **Status:** accepted
- **Date:** 2026-06-16
- **Deciders:** Suneet, Claude

## Context
The app's game art and many icons ARE emoji (robot, walls, asteroids, concept
chips, toolbox icons). We bundled "Noto Color Emoji" (self-hosted COLRv1) to make
emoji render identically across devices. On **Safari/iPad, our bundled Noto
rendered blank** — and because nothing earlier in the font stack carried emoji
glyphs, Safari reached Noto for every emoji and drew nothing: maze sprites, the
onboarding concept-chip icons, and toolbox/concept-card icons were all invisible.
Chrome rendered Noto fine, so it only broke on Safari. (Confirmed: the chips use a
fixed `rem` font-size yet were *also* blank — ruling out a sizing cause and
isolating it to the font stack.)

## Decision
Do **not** include any bundled emoji font (Noto Color Emoji) in the CSS/Tailwind
`font-family` stacks. Let each OS render its native emoji (Apple / Segoe /
system-Noto).

## Rationale
**Visibility > cross-device consistency.** A child who can't see the robot can't
play; cosmetic per-OS emoji differences are acceptable. Putting Noto "last" did not
help (it still gets reached when nothing before it has emoji) — it must be absent.

## Consequences
- Emoji art differs slightly per OS (accepted). Pixel-identical emoji, if ever
  needed, is a separate **SVG-icon** workstream for the few critical affordances.
- **Do not re-add a bundled emoji font to the stack** (CLAUDE.md §6). Re-introducing
  it re-blanks Safari. Code: `client/src/index.css`, `client/tailwind.config.ts`.

## Alternatives considered
- Noto earlier in the stack → worse (blanks more on Safari).
- SVG icons for everything → correct long-term but a large change; deferred.
