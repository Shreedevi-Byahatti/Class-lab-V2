# Supported browsers & devices

The contract for what we test and commit to. Bounds QA; sets expectations. ClassLab
is used by K-2 students (often on school-managed devices) and by teachers.

## Tier 1 — fully supported (must work; tested before release)
| Platform | Browser | Notes |
|---|---|---|
| Windows 10/11 laptop | Chrome / Edge (current) | **Watch DPI scaling** — 100% on scaled displays cramps the K-2 rail; the auto-fit/typography fix is tracked. |
| macOS | Chrome, **Safari (current)** | Safari is its own engine — re-test emoji/layout here, not via Chrome responsive mode. |
| iPad | **Safari (current)** | The primary tablet; reduced-motion + touch drag must work. |
| ChromeOS (Chromebook) | Chrome (current) | Common school device; system-Noto emoji. |

## Tier 2 — should work (fix if reported, not release-blocking)
- Firefox (desktop) — note: CSS `zoom` (density) is non-standard; verify if used.
- Older Safari (< 2 versions back) — emoji/container-query edge cases.

## Out of scope
- IE / legacy Edge. Mobile phones (the workspace needs tablet+ screen size).

## Known device-specific gotchas
- **Windows DPI cramping** — fixed-px UI is large at 100% on scaled displays; 80%
  browser zoom fits. Real fix = fluid typography (deferred, behind a flag).
- **Safari emoji** — OS-native (Apple Color Emoji); do NOT add a bundled emoji font
  to the stack (renders blank on Safari). See `CLAUDE.md` §6.
- **Reduced-motion** machines (e.g. Windows "Animation effects" off) — we do NOT
  honor a blanket reduced-motion reset; educational motion still plays.

## How we test the matrix
- Local + your own browser for fast iteration.
- A shareable **staging** preview (Phase 2) for cross-device checks.
- Manual real-device pass for Tier 1 on any visual change; **real Safari + real
  Windows** specifically, since they surface issues Chrome-on-Mac hides.
