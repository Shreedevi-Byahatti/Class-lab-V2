# CLAUDE.md — how work is done in this repo

Read this first, every session. It is the tie-breaker for every "should I…?" moment.

ClassLab is a **live, story-first coding product used by children (ages 6–8, Grades 1–2)
in real classrooms.** Production is sacred; everything else is disposable. When unsure,
re-read this.

**Direction (current):** scale from one shipped project into a real **multi-project
content platform**. The near-term north star is **content velocity** — authoring and
shipping new lessons cheaply, safely, and (eventually) with AI assistance. Forward plan
lives in the approved plan file referenced in `docs/` work; this file is the operating
constitution behind it.

---

## 1. Truth Contract (non-negotiable)

1. **View before claim.** Every assertion cites a primary source — code at `file:line`,
   or actual command/tool output (pasted, not paraphrased). If you can't cite it, you
   don't know it. *(This repo's costly mistakes came from asserting an unverified cause.)*
2. **Run before describe.** "It should work" is not a result. Paste the real output,
   errors included.
3. **Confidence block** before any change >10 lines or any new file — three honest
   buckets: **Verified** (checked, with `file:line`/output) · **Inferred** (believe,
   didn't check) · **Guessing** (no basis — needs explicit OK). Hallucinations hide in
   "didn't check" dressed as "verified."
4. **Stop and push back — don't silently execute — when:** the approach contradicts a
   prior decision; a change deletes a test without replacement; a second viable approach
   exists and wasn't discussed; the user's framing assumes something unverifiable. **You
   do not have to agree with the user; check whether it actually makes the product better.**
5. **End-of-task gates before "done":** `pnpm typecheck` + `pnpm build` pass on touched
   work; for lesson/content changes, `pnpm validate:lessons` passes; any touched tests run
   with output pasted. Never summarize success on a failing tree.

**Meta-principles:**
- **Honestly broken beats fabricated-fine.** Ship the real broken state with a visible
  note + tracked fix, never a patch that *looks* fine and hides breakage. *(We chose
  OS-native emoji — cosmetically inconsistent but visible — over a bundled font that
  rendered blank on Safari. Visibility > faked consistency.)*
- **Constructed artifacts are not ground truth.** A mock, a migration file, a seed, a
  generated lesson JSON — each is useful for what it was *built for*, not as proof of
  production reality.
- **Enable, don't script.** When an autonomous part misbehaves, fix its perception/inputs
  so the right behavior emerges; don't hardcode the behavior.

---

## 2. The Release Gate (every change)

Classify by blast radius, run the matching checks. **When in doubt, classify up.**

- **A — cosmetic/content** (copy, CSS, one presentational component, a new lesson JSON):
  `typecheck` + `build` (+ `validate:lessons` if content) → local check → PR with a revert
  ready.
- **B — logic/UX** (component logic, state, routing, schema/validator code): + tests/
  validation for the change + preview review + approval.
- **C — critical** (DB/migrations, auth, money/AI, API contracts, prod-data writes): + a
  test covering the change + migration dry-run on a non-prod DB + **schema-diff vs prod =
  empty** + backward-compatible (expand/contract) migration + backup-before-destructive +
  **an adversarial critic pass** (a separate skeptical review against the real filesystem)
  + human review + a written rollback.
- **AI** (any prompt/model/tool change): + quality + **child-safety** + cost eval. Note:
  the AI-assist prompts currently target an older "grades 9–12" audience — re-tune for
  6–8-year-olds when touched.

Every PR answers: blast radius · reversibility (**a code rollback does NOT undo a
migration**) · how verified · blind spots.

---

## 3. Branching & delivery

- **Agents work on `agent/*` branches, open PRs, and NEVER push the production branch.**
- **Production branch is `claude/relaxed-galileo-vspgn`** (Vercel's Production Branch).
  `main` is legacy and ~227 commits stale — it is NOT deployed and NOT a rollback point
  yet. Treat the deploy branch as production: never push code to it directly; open a PR
  with `--base claude/relaxed-galileo-vspgn`. **Only Suneet merges.**
- **Enforcement:** a local `pre-push` git hook (`.git/hooks/pre-push`) hard-blocks direct
  pushes to `claude/relaxed-galileo-vspgn` and `main`. `gh` default repo is set to
  `loadingpeacefully/class-lab` (PRs route there, not the `paul2lol` upstream).
- **Deploy = merge.** Merging a PR into the deploy branch ships to real classrooms within
  ~30–60s. There is no staging gate yet — **the PR review IS the gate.** Keep PRs small
  and reviewable. Rollback today = revert the merge commit (Vercel redeploys) or promote a
  previous Vercel deployment.
- **Migrations are applied by hand** to Supabase — a code PR assuming a new column won't
  work until the SQL is run. Flag any schema dependency explicitly in the PR.
- **Pre-irreversible-action gate:** before any `rm`, force-push, DB drop/destructive
  migration, branch delete, or overwriting move — name what could be lost and confirm.

---

## 4. Running it locally

```bash
pnpm install
pnpm dev                 # client :5173  +  api :3001 (hot reload)
pnpm typecheck
pnpm build
pnpm validate:lessons    # static lesson-JSON validation (no DB needed)
```

⚠️ **Local is NOT safe to *run* yet:** there is no staging database — local `.env`,
`api/.env`, and `client/.env` all point at **production Supabase**. So:
- **Do NOT `pnpm dev` and click through the UI** — signups, room/student creation, and AI
  generation hit real data and spend real money.
- **Do NOT run any script that calls AI providers or writes to Supabase.**
- **Safe:** `typecheck`, `build`, `validate:lessons`, reading files, `git`, and anything
  purely static. The whole content-velocity track (schema → validation → headless
  playtest) is static by design and needs no DB.

If a task genuinely needs an interactive running app, that's the signal to stand up
staging Supabase — not to "be careful with prod."

---

## 5. Architecture (map)

- **Client** `client/` — React 19 + Vite SPA. Zustand store (localStorage-persisted,
  multi-context: sandbox / room / student-session). Blockly bundled. Pyodide via CDN.
  Self-hosted fonts.
  - **Learning engine** `client/src/lib/blockly/`: kid's blocks → generated JS → sandboxed
    **Web Worker** (`worker.ts`, `worker-runtime.ts`) that RPCs a **stage** on the main
    thread move-by-move. Stages dispatch via `stages/registry.tsx`
    (`sprite | maze | scavenge | workshop | cockpit`); add a stage by implementing the
    `StageRef` contract + registering. Blocks in `blocks*.ts`, palettes in `toolbox.ts`.
  - **Content** `client/src/data/projects/*.json` (one per project; registry
    `index.json`) + concept registry `client/src/data/concepts/registry.json`. Lessons are
    data, not code.
  - **Heavy files to respect** (refactor carefully, not casually): `store.ts` (~1.6k L,
    god-object), `components/concepts/ConceptBeats.tsx` (~2.5k L),
    `pages/ProjectWorkspacePage.tsx` (~1.1k L), `components/workspace/AppLabPanel.tsx`
    (~1k L), `lib/blockly/stages/MazeStage.tsx` (~1k L).
- **API** `api/` — one Express function on Vercel serverless (`api/index.ts`), routes in
  `api/_routes/` (ai, applab[disabled→404], auth, library, play, rooms, settings, state,
  tools). Zod-validated routes.
- **Data/auth** — Supabase. Server uses the **service-role key, which bypasses RLS — so
  every query MUST filter by owner** (`user_id`/`teacher_id`). Two auth models: teachers =
  Supabase invite-only (email-free `generateLink` activation); students = `/play/<token>`
  localStorage session, no Supabase account (`api/_utils/playAuth.ts`).
- **AI** — OpenAI + fal.ai (Anthropic key also present), server-side only, behind
  per-student/teacher spend caps (`api/_utils/limits.ts`). Caps are currently in-instance
  memory — bounded leak on multi-instance serverless.

---

## 6. Authoring content (the velocity path)

To add a project today: drop `client/src/data/projects/<id>.json`, add `<id>` to
`index.json`. Reuse existing stages (`maze`/`scavenge`/`workshop`/`cockpit`) via each
task's `stageType` + `stageConfig`. **Validate with `pnpm validate:lessons` before
committing** — the Zod schema (`client/src/data/projects/schema.ts`) is the contract for
project/task/`stageConfig`; an unvalidated config typo can silently break a level for a
live kid.

**Known hardcoding to avoid / unwind** (these still assume one project — don't add more):
`isRoboProject` / `PALETTE_UNLOCK_ROBO_BIG_DAY_OUT` in `lib/blockly/toolbox.ts`, the
project list in `components/rooms/NewRoomDialog.tsx`, `components/rooms/RoomAvatarStrip.tsx`,
and `lib/blockly/seedProjects/*`. The plan is to lift per-project config (toolbox, palette
unlock, onboarding) into the project JSON.

---

## 7. Gotchas already paid for (do not re-introduce)

- **Emoji font:** do NOT add a bundled emoji font (e.g. Noto Color Emoji) to the CSS/
  Tailwind font stack — Safari renders the COLRv1 subset blank, blanking maze sprites/
  icons. OS-native emoji is intentional. (`client/src/index.css`, `client/tailwind.config.ts`.)
- **Reduced-motion:** do NOT add a blanket `@media (prefers-reduced-motion) { * }` reset —
  it froze the *educational* animations. The robot moving IS the lesson.
- **CSS `zoom` ↔ Blockly:** CSS `zoom` on `<html>` (density / any auto-fit) breaks
  Blockly's `getBoundingClientRect` drag hit-targets. Test BlockLab drag before shipping
  any root-zoom change. (`client/src/App.tsx:38-43`.)
- **Two migration dirs:** `migrations/` (legacy, 2 files) and `api/migrations/`
  (authoritative, 11 files). A **fresh apply FAILS** — `user_profiles` lives only in the
  legacy dir. Never run a migration set against prod without a schema-diff + backup.
- **No client-side timeout on worker AI RPCs** (`lib/blockly/worker.ts`): a hung AI call
  freezes a kid's Run with no recovery. Add a timeout when touching that path.
- **Lossy rocket-paint buffer:** the workshop buffers 3 paint blocks and flushes only on
  program `done`; a mid-run error drops the partial buffer silently (`worker.ts`).
- **Docs drift:** root `README.md` describes an OLD product (Grade 9–12 "Superhero Comic")
  and a non-existent `server/migrations/` path. Don't trust it; it's a future cleanup task.

---

## 8. Where to look

- **`docs/platform-state-2026-06-16.md`** — the deep audit (line-level P0–P3 findings).
  Highest-signal reference for current risks.
- **`docs/PRD-platform-hardening.md`**, **`docs/operating-model.md`**,
  **`docs/execution-plan.md`**, **`docs/deploy-flow-migration.md`** — platform-hardening
  background (some predates the current "scale the product" direction; read as context,
  not marching orders).
- **`BACKLOG.md`** — deferred product work.

When a decision changes the contract / data model / "what gets built and how," write it
down (an ADR-style note in `docs/`) before coding. Changing source is normal engineering →
PR + gate.

---

## 9. Session close-out ritual (keep the next session accurate)

**Read `STATE.md` at the START of every session** — it's the live status (what's in prod,
which migrations were hand-applied, open PRs, the branch map). CLAUDE.md is the *rules*;
`STATE.md` is the *situation*.

**Before ending a work session, update it** — this is the mechanism that keeps every future
session (and every memory refresh) grounded in current truth:

1. **`STATE.md`** — reconcile against reality:
   - `gh pr list` → refresh Open PRs (and drop merged ones).
   - Any **migration hand-applied to prod this session** → add it to the migrations table + date it. *This is the one fact git can never tell you* — deploy = merge, but SQL is applied by hand.
   - `git branch -a` → update the branch map (new / merged / deleted / diverged).
   - Move finished items out of *Next-up*; add newly-parked work.
2. **Memory** (`~/.claude/.../memory/`) — write new durable facts (decisions, gotchas, corrected findings); delete memories proven wrong; update `MEMORY.md`. *Memory is point-in-time — re-verify file:line claims against code before asserting.*
3. **Leave the tree honest** — list open PRs, state gate status truthfully (never claim green on a failing tree), flag anything known-broken.

There is no staging and migrations are hand-applied, so `STATE.md`'s migrations table + PR
list ARE the operational memory. If it isn't written here, the next session re-learns it the
hard way. (This ritual exists because we did.) The `session-handoff` skill runs this checklist.
