# ADR-0002: No blanket `prefers-reduced-motion` reset

- **Status:** accepted
- **Date:** 2026-06-16
- **Deciders:** Suneet, Claude

## Context
A global `@media (prefers-reduced-motion: reduce) { *,*::before,*::after }` rule set
`animation-duration: 0.01ms`. On machines with reduce-motion enabled (e.g. a Windows
laptop with "Animation effects" off — confirmed by the user), every `...infinite`
animation — the robot idle breathe, part pulses, asteroid spin, level-complete glow,
and the whole ConceptBeats library — looped ~100,000×/sec = **violent vibration**.
Capping `animation-iteration-count: 1` stopped the vibration but then **froze the
educational animations** (frozen beats, lifeless robot). For ClassLab the motion IS
the lesson — the robot stepping through the maze and the beats demonstrating
loops/decisions are content, not decoration.

## Decision
Remove the blanket reduced-motion reset entirely. Our animations are deliberately
gentle (slow breathe, 600 ms cell steps), so they read as calm, not jarring.

## Rationale
A blanket "kill all motion" rule is the wrong tool for a motion-based learning
product. Removing it fixes BOTH failures at once: no duration-shrink → no vibration;
no disable → animations still play. Windows then matches Mac.

## Consequences
- The app no longer honors the OS reduce-motion preference globally (accepted for a
  motion-centric K-2 tool). If ever needed for genuinely *decorative* effects
  (aurora, confetti), scope it to those classes — **never a global `*` reset**
  (CLAUDE.md §6).

## Alternatives considered
- Cap iteration-count to 1 → froze teaching animations (rejected).
- Per-element reduce-motion exemptions → high effort across MazeStage + every beat;
  deferred.
