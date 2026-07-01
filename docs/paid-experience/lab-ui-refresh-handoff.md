# Handoff — Lab UI Refresh (Robo + stepFocus lessons)

**Date:** 2026-06-25 · **Branch:** `agent/workspace-shell` · **Status:** ✅ done, validated, **local only — not yet deployed**

---

## TL;DR

The BlockLab/lesson workspace got a full visual refresh — flat white chrome, Gmail-style
tabs, a restructured right rail, a light Blockly toolbox, and an edge-to-edge maze stage.
It's good and **ready to ship to real classrooms**, but everything is currently **local**.
Deploy = open a PR into the production branch (`claude/relaxed-galileo-vspgn`) per
`CLAUDE.md` and have Suneet merge. `pnpm typecheck` is green.

This refresh was built/tested against the **`robo-big-day-out-copy`** sandbox project, but
**the changes live in shared components**, so they apply to *every* stepFocus lesson
(live Robo + Coding-Fundamentals) once deployed.

---

## What changed (user-facing)

**Top chrome → clean white**
- Global header (`TopNav`) and the editor **tab strip** are now white (were Latte gray
  `--ctp-mantle`).
- Tabs are **flat, Gmail-style**: icon + label, no chrome-tab boxes. Active tab = a
  rectangular soft-mauve fill + extrabold mauve label + a thin mauve underline; inactive =
  neutral gray with a light hover tint. Tab strip height is `h-11`, aligned to the rail's
  top bar.

**Right rail (`SproutSidebar`) restructured**
- Top bar shows **`Step N of M`** + a **dots dropdown** that opens the step timeline as an
  **overlay** (no longer shrinks the stage).
- **Instruction block sits above the stage**: step **title** (left) parallel to the
  **📚 Learn** pill (right), with the instruction text below (the leading 🎯 was removed).
- **Crew HUD lives inside the stage** (the `0/4`-style indicator), not as a rail row — frees
  vertical space. Applies to maze + sky.
- Rail background, stage background, top bar, and dock are **white**; dock arrows softened
  off-gray to light lavender; dock has more outer padding (`px-4 py-5`).

**Toolbar controls → icons**
- Play / Reset / **Hint** are icon-only round buttons with hover-name tooltips (`▶️ / ↺ / 💡`).
- The hint button was toned down from a bright cream circle to a **soft translucent amber**.

**Blockly left toolbox → light** (`AppLabPanel` theme config + `index.css`)
- Category rail → white, palette/flyout → light `#f7f8fc` (were dark `#181825`/`#11111b`),
  labels darkened with the old dark text-shadow removed. **Blocks themselves untouched.**
- Selected category is now a **uniform 84px centered box** with a soft mauve fill + subtle
  inset ring (was `width:auto`, so each highlight hugged its own content and looked broken).

**Maze stage → edge-to-edge** (`MazeStage` + rail)
- Removed the 6px frame border, the distinct inner `frameBg` box, rounded corners, and drop
  shadow; removed the rail's `p-4` around maze. The scene (`wrapperBg`) now fills the whole
  stage like the sky stage — no "boundary box."

**Misc**
- `LabConceptsPanel`: removed the top mauve→pink→yellow gradient accent strip (it stacked a
  second line under the tabs).
- Sizing note: the app's overall scale is driven by **profile Density** (a root CSS `zoom`:
  compact = 1×, standard = 1.1×, comfortable = 1.2×). For a 1:1 match to mockups, use
  **Compact**.

---

## Files touched (the refresh)

Shared UI (these are the deployable refresh — **blast radius A/B, all cosmetic/UX**):
- `client/src/components/TopNav.tsx` — white header
- `client/src/components/workspace/EditorTabs.tsx` — flat Gmail tabs, `h-11`
- `client/src/components/workspace/SproutSidebar.tsx` — rail restructure, white, dock padding
- `client/src/components/workspace/AppLabPanel.tsx` — icon toolbar, light Blockly theme config
- `client/src/components/workspace/LabConceptsPanel.tsx` — removed top gradient bar
- `client/src/lib/blockly/stages/MazeStage.tsx` — edge-to-edge, no frame/border
- `client/src/index.css` — light toolbox/flyout + uniform selected-category

⚠️ **Shared = global.** None of the refresh is gated to the copy; merging it changes the
look for **live Robo and every stepFocus lesson**. That's intended — but it IS the blast
radius to call out in the PR.

---

## What is NOT part of this deploy (keep local)

- **`client/src/data/projects/robo-big-day-out-copy.json`** + its entry in `index.json` — a
  **local sandbox duplicate** of Robo used to test the refresh (and next, the pixel stage).
  **Exclude from the deploy PR** (or it ships as a duplicate "Robo (Copy)" project to kids).
- **Coding-Fundamentals track** (separate feature, also in the working tree): `SkyStage.tsx`,
  `coding-fundamentals-lesson-1.json`, the `teach`/`sky` stage types in `registry.tsx` +
  `schema.ts`, `ConceptBeats`/`scenes`, `ModulePage`, `StageHeroLessonPage`, the
  `docs/paid-experience/*` files. The shared components already support these (additive), so
  they ride along — decide whether to ship them with the refresh or split into its own PR.

---

## How to verify + deploy

```bash
pnpm typecheck          # ✅ green
pnpm build              # run before PR
pnpm validate:lessons   # ✅ (3 projects valid incl. the copy)
```

Per `CLAUDE.md`:
- Open a PR with `--base claude/relaxed-galileo-vspgn` (the production branch). **Never push
  it directly.** Only Suneet merges; the PR review is the gate (no staging).
- No DB/migrations involved → pure code rollback is safe (revert the merge).
- In the PR description, scope it: "shared lab UI refresh — cosmetic/UX, affects all
  stepFocus lessons," list blast radius + reversibility, and **drop the
  `robo-big-day-out-copy` files** from the diff.

---

## Next (in progress, do NOT deploy)

**Pixel-world stage** — replacing the emoji maze with a tile-based pixel world (canvas
renderer + data-defined grid + animated sprite), modeled on the MIT `pixel-agents` office
engine. Spike target: a `PixelMazeStage` wired to the existing worker contract, tested in
**`robo-big-day-out-copy`** so it can be compared side-by-side with the emoji maze before
any commitment. See `docs/paid-experience/robo-layout-teardown.md` / chat notes.
