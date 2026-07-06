---
name: author-lesson
description: Scaffold, validate, and playtest a new ClassLab lesson (project JSON) against the Zod schema + eval harness. Use when authoring a new Tiny/Robo lesson, adding a project, or building the content-authoring pipeline. Enforces the G1-2 authoring principles and the ship gates.
---

# author-lesson

Lessons are **data, not code** — `client/src/data/projects/<id>.json`, registered in
`index.json`. This skill scaffolds one to the contract and runs the gates. It does NOT touch
prod (all static).

## Ground truth
- Schema (the contract): `client/src/data/projects/schema.ts` — project → task → `stageConfig`
  discriminated union (`maze | scavenge | workshop | cockpit | sprite | sink | turtle`).
- Registry: add `<id>` to `client/src/data/projects/index.json`.
- Stages you can reuse: `client/src/lib/blockly/stages/*` (implement `StageRef` + register in
  `registry.tsx` only if a new stage is truly needed).
- Concepts: `client/src/data/concepts/registry.json`; a task's `introducesConcept` (primary
  LabConcepts tag) vs `conceptIds` (broader chips).
- Onboarding (optional): a `<id>-slides.ts` deck wired into `onboarding.ts` (else no overlay).

## Authoring principles (Tiny, G1-2) — see memory `tiny-lesson-authoring-principles`
- **Concept must be FORCED**, not winnable by brute-force/stacking/hardcoding. Use the real
  forcing primitives: `crashOnWall` (order), `maxBlocks`/`requireBlockType` (loops/efficiency
  — enforced in `AppLabPanel`, NOT the eval harness), `stealth.random` (conditionals), tap
  (events). If a step REQUIRES a block to pass, **name that block in the instruction** (memory
  `instruction-names-required-block`).
- **Arc, not puzzle-grind:** Hook → Unplugged → I/We-Do demo → 3–4 forced You-Do → Create → Reflect.
- **Grade-1 copy:** simple words, zero em-dashes, story spine intact.

## Steps
1. **Scaffold** `<id>.json` from `schema.ts` (title, subtitle, ageBand, concept, tasks with
   stageType + stageConfig). Add `<id>` to `index.json`.
2. **Validate:** `COREPACK_ENABLE_STRICT=0 pnpm validate:lessons` — 0 errors. A `stageConfig`
   typo silently breaks a level for a live kid; this is the contract check.
3. **Eval / playtest:** `node scripts/eval-lesson.mjs <id>` — 0 fail. Simulate the naive
   solution: brute-force should LOSE or earn only 2★; the concept program 3★s. (Green eval is
   necessary NOT sufficient — forcing lives in AppLabPanel.)
4. **Images:** every `theory.beats[].image` / stage asset path must resolve under
   `client/public/`. Grep the JSON for image paths and confirm each file exists.
5. **Gate:** `pnpm typecheck` + `pnpm build` green.

## Ship note
A new lesson JSON is Class A (content) — but registering it in `index.json` makes it PLAYABLE
in prod on merge. Ensure any engine deps it relies on are already on the deploy tip (see the
L4/L5 port lesson in `STATE.md` — content can be stranded on a diverged branch).
