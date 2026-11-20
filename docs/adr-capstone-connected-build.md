# ADR: "Capstone Connected-Build" Project Category

Status: Accepted (implemented) — CapstoneStage + schema + verbs + `tiny-l10-capstone` lesson + `scripts/capstone-check.mjs` simulator all shipped on `agent/tiny-l10-capstone` (uncommitted). L10 module still marked "placeholder".
Date: 2026-07-16
Worktree grounded: `/Users/suneetjagdev/class-lab-l10`
First instance: L10 "Home at Last" (`tiny-l10-capstone`)

---

## 1. Summary

A "capstone connected-build" is a new first-class project category in which the whole lesson builds ONE persistent artifact incrementally, instead of every task rendering its own throwaway board. One artifact scene (for L10, a cutaway house) is on screen the entire lesson, starts bare, and each build step runs the child's code to add a permanent piece that accumulates and never resets between steps, ending in a finished, unique, shareable creation. The category is expressed as data (a project-level `kind: "capstone"` marker plus a per-step `piece` declaration) rendered by one new `stageType` whose accumulated look is a pure function of which steps the child has genuinely won.

## 2. The artifact-accumulation model

The defining property, and the exact thing today's stages cannot do: the artifact persists and grows across steps.

Every existing stage is architecturally a reset-per-step board. One stage instance persists across steps and an effect calls `activeStageRef()?.reset()` on step change (`AppLabPanel.tsx:717-726`); `MazeStage.reset()` wipes state back to that step's config (`MazeStage.tsx:1051-1075`) and `getResult()` recomputes the win purely from current config (`:1076-1091`). There is no cross-task persistent artifact state anywhere.

The capstone inverts this. The load-bearing choice: the accumulated look is derived from the persisted "won" set, not held in component state. This is a proven precedent: the pizzeria reconstructs its filled look from persisted `wonTaskIds` via `railSeatsFor(lesson.tasks, won)` (`SproutSidebar.tsx:82-90`, comment: "Derived from persisted `wonTaskIds` so the window stays full across reloads"). The capstone's `decor` (lights, cheese count, lanterns, plates, music) is the same shape: a pure function of completed steps, reconstructed on every mount.

## 3. Schema (additive, expand->contract safe)

`stageConfig` is `.strict()` (`schema.ts:11,67`), so `validate:lessons` fails on any undeclared key.

(a) Project marker: add optional `kind: z.enum(["standard","capstone"]).optional()` to `ProjectSchema` (`schema.ts:669`). Absent = today's behavior; every existing project unaffected.

(b) New `stageType: "capstone"` wired in lockstep (partial change passes typecheck but drifts): `STAGE_TYPES` (`schema.ts:63`), `StageType` union (`registry.tsx:23`), `KNOWN_STAGES` (`:35`), `hasGetResult` (`:64-66`), `STAGE_CONFIG_SCHEMAS` (`schema.ts:459-471`), render arm (`AppLabPanel.tsx:1050-1102`).

(c) New strict `CapstoneConfig` (mirror `PizzaConfig`, `schema.ts:345-456`): `piece` (the one new concept: `"lights"|"cheese"|"lanterns"|"plates"|"music"`), `scene`/`artifact`, placement geometry (`slots`/`count`), reused forcing (`requireBlockType`/`maxBlocks`/`forcingHint`/`gateCount`/`varLabel`), an `assets` block, and a `final` flag on the last build step. L10 already authored the forcing values (lights `controls_repeat_ext` `:277`; cheese `gateCount:6` `:616`; nested `:892`; plates `sensor_light_on` `:761`; music `:338`).

## 4. Cross-step state (the crux) — already exists

Per-project state that accumulates, persists, resets on restart, and is per-context is proven in production. Unit of accumulation: `ProjectStateLocal` (`store.ts:93-175`), one per project (`store.ts:192`); Zustand `persist`+`partialize` writes the whole `projects` map to localStorage (`:1425-1434`); per-context isolation via persist `name` (sandbox / `room-<id>` / `stu-<token>`, `:1414-1424`); `resetProject()` = bare (`:785-830`). Precedents that are literally "pieces added to a persistent artifact": `rescuedFriends` idempotent append (`store.ts:986-1008`), `workshopFills` (`:963-984`).

Recommendation: derive placed pieces from `wonTaskIds` (`store.ts:121-126`; set only on genuine `win`, not fakeable via the "I did it" toggle). This sidesteps the CRITICAL hazard: `appLabProjects` does NOT restore from server on a fresh device (`ensureProject` seeds `{}` truthy, short-circuiting the merge, `store.ts:1243,1265,1293,1357`). Deriving `decor` from `wonTaskIds` (union-synced) makes the artifact device-portable + self-healing. If any parallel list is stored anyway: `string[]` only (union dedups objects by reference, unbounded growth `:1254`), URL/asset ids not dataURLs (localStorage quota `:1534-1541`), and a `?? []` backfill in `merge()` (`:1524-1559`, no persist version/migrate).

## 5. The artifact scene — new stageType (renderer + wrapper)

Copy the `pizzaScene.tsx`/`AmbientScene` family: a backdrop PNG pinned by `useCoverRect` bottom-biased (JS-px, not CSS units, per Safari/FF note `PizzaStage.tsx:186-222`); overlays in image fractions anchored to calibrated floor/wall lines (`pizzaScene.tsx:154-167,550`); a grows-with-count warmth glow (analog of `seats`, `PizzaStage.tsx:413-419`). Whole look derived from one `decor` object. Hosts the per-step coding board as `children` (like `SceneBackdrop.tsx:213-215`).

Host shape (decision): (A) derive-from-progress, remount per task — reconstruct full `decor` from won set on mount; cheapest, fits today's plumbing. (B) one persistent lesson-long host (key by lesson id) — nicest add-a-piece animation, needs new `SproutSidebar`/`ProjectWorkspacePage` plumbing. Recommend A first.

`StageRef` (`registry.tsx:29-33`, `MazeStageRef` `MazeStage.tsx:499-511`): `handlers` (worker decor verbs + concept sensors), `reset()` clears only THIS step's just-placed piece and re-derives prior decor (the key departure from `MazeStage.reset()`), `getResult()` returns `win` once this step's piece is placed.

## 6. Coding mechanic per step — worker-driven (reuse maze model)

The child writes code; the running program adds the piece. The worker RPCs verbs into the stage (`worker.ts:314-448`), each dispatch guarding `typeof stage.x === "function"`. Precedents where a code verb mutates persistent state: `changeVar(n)` (`:408-412`), `forward()`/`turn()`. Add semantic decor verbs to `StageHandlers` + one no-op-safe dispatch case each (`stringLight()`, `placeCheese(n)`, `hangLantern()`, `setPlate()`, `startMusic()`). Optional handler fields + guarded dispatch = additive, no other stage regresses. Forcing lives in `CapstoneConfig` so the child cannot place a piece without writing the target concept.

## 7. Sharing — re-run the accumulated workspace

The finished home is the deterministic output of the accumulated Blockly program. There is NO scene-state encoder in the repo (`drawingShare`/`lz-string`/`pako` all empty). The only share machinery is the App Lab public player: route `/u/:handle/a/:slug` -> `AppPlayerPage` (public, outside AuthGate, `App.tsx:83`) which fetches the workspace serialization, runs `workspaceToCode`, executes it in the same worker+stage (`AppPlayerPage.tsx:64-97`). Because a capstone is ONE connected workspace, the final step's single `blocks` serialization contains the whole built home — share that blob and re-run it.

- Path A (pretty `/u/<handle>/a/<slug>`): endpoint is a 404 stub (`applab.routes.ts:15-21`), Share UI commented out (`AppLabPanel.tsx:903-937`). Reviving needs a rewrite to query student state (`student_progress`) + a handle-uniqueness fix (`handle` not unique, `migrations/001_classroom.sql:51-61`) = a migration, class C (public endpoint over service-role key). 
- Path B (client-only, URL-hash-encoded blocks) [RECOMMENDED]: encode the final `blocks` (compressed) into the share URL hash; `AppPlayerPage` decodes from hash instead of fetching. No migration, no auth, no handle collision, permanent link — fits account-less students. Cost: a new compress/encode util + URL-length care.

Net-new either way: house-backdrop stage in the player (`StagePreview` today takes only `petUrl`, `StagePreview.tsx:31-35`) + a certificate render.

## 8. L10 mapping — "Home at Last"

| Build step | Concept | Piece added (permanent) | Existing forcing |
|---|---|---|---|
| Lights | loop | lights string stays up | `requireBlockType:["controls_repeat_ext"]` (`:277`) |
| Cheese feast | count | cheese fills the table | `gateCount:6` + `var_change_crumbs` (`:616`) |
| Lanterns | nested loop | a lantern on every wall | nested forcing (`:892`) |
| Plates | if-else | plates set | `sensor_light_on` (`:761`) |
| Music | event | music starts | event (`:338`) |
| Finish | -- | finished home + certificate | `cta.action:"share"` (`:1152`) |

New art (cannot ship without it): a cutaway house backdrop PNG (calibrated floor/wall anchor lines, pizza `FLOORS` style); per-piece sprites (lights, cheese, lantern, plate, music note); a grows-with-count warmth/glow layer; optional certificate frame.

## 9. Build plan (phased)

Reuse: store accumulation + per-context persistence (`store.ts`), derive-from-progress (`railSeatsFor`), pizza COVER-rect render family, worker RPC dispatch, the share re-run renderer + route, concept-forcing fields.

New: `kind` + `CapstoneConfig` + `"capstone"` stageType (lockstep); the capstone stage (persistent render + coding-board host + the `reset()` split); decor verbs; the house art; share (encode util + hash-decode + backdrop in player + certificate).

Smallest first vertical slice (proves the whole connected model): a 2-build-step capstone on the home scene — step 1 loop->lights, step 2 count->cheese. Prove: (a) step 1 places lights, (b) going to step 2 KEEPS the lights, (c) step 2 shows lights AND cheese, (d) reload keeps both, (e) `resetProject` returns to bare. Two verbs, no share/certificate yet.

Shipping constraint: the scene/visual work CANNOT ship without Suneet's local visual QA. Per CLAUDE.md and the maze/L6 scars, the builder has no local render; COVER-rect calibration, floor/wall anchoring, and the glow only reveal correctness on a real render at multiple sizes.

## 10. Open questions (need Suneet)

1. Share: Path B (client-only, no migration) [recommended] vs Path A (pretty handle links, class C migration).
2. Host shape A (remount, recommended) vs B (persistent lesson-long).
3. Certificate surface: `AppPlayerPage` vs `PortfolioPage`.
4. Confirm derive-from-`wonTaskIds` (device-portable) over storing in `appLabProjects` (not cross-device).
5. Enum-lockstep discipline when adding `"capstone"`.
6. AI-authoring path is untouched; flag if the new category needs it later.
