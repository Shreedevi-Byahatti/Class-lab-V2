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

**Deploy-affecting changes** (anything under `api/`, the serverless function, `vercel.json`,
`.github/workflows`, env/secret wiring, or server runtime behavior) are **also** subject to
the **[release-verification protocol](.claude/skills/release-verification/SKILL.md)** — load
that skill first. Its law: **static-green is NOT shipped-working.** `typecheck`/`build`/unit
tests pass on the *source under `tsx`*; they do not prove the *deployed artifact* runs on
*Node ESM* behind *real HTTP*. A green `node scripts/verify-release.mjs <preview-url>` against
the Vercel **preview** is required *before* merge, and against **prod** after. *(Incident
2026-08-08: an ESM import missing `.js` passed every static gate, crashed the function at
load, and locked every teacher out — `docs/incidents/2026-08-08-api-esm-import-crash.md`.)*

Every PR answers: blast radius · reversibility (**a code rollback does NOT undo a
migration**) · how verified · blind spots.

---

## 3. Branching & delivery

- **Agents work on `agent/*` branches, open PRs, and NEVER push the production branch.**
- **Production branch is `claude/relaxed-galileo-vspgn`** (Vercel's Production Branch).
  `main` is legacy and hundreds of commits stale — it is NOT deployed and NOT a rollback point
  yet. Treat the deploy branch as production: never push code to it directly; open a PR
  with `--base claude/relaxed-galileo-vspgn`. **Only Suneet merges.**
- **Enforcement:** a local `pre-push` git hook (`.git/hooks/pre-push`) hard-blocks direct
  pushes to `claude/relaxed-galileo-vspgn` and `main`. `gh` default repo is set to
  `loadingpeacefully/class-lab` (PRs route there, not the `paul2lol` upstream).
- **Deploy = merge.** Merging a PR into the deploy branch ships to real classrooms within
  ~30–60s. Nothing auto-promotes into that merge — **the PR review IS the gate.** A staging
  app *does* exist (the `staging` branch → the `class-lab-staging` Vercel project); rehearse
  DB/migration work and risky UX there first, but it is not wired as an automatic gate on
  prod merges. Keep PRs small and reviewable. Rollback today = revert the merge commit
  (Vercel redeploys) or promote a previous Vercel deployment.
- **Migrations are applied by hand** to Supabase — a code PR assuming a new column won't
  work until the SQL is run. Flag any schema dependency explicitly in the PR.
- **Pre-irreversible-action gate:** before any `rm`, force-push, DB drop/destructive
  migration, branch delete, or overwriting move — name what could be lost and confirm.
- **Push before you stop (Suneet, 2026-11-25).** Nothing may live only on one laptop. At
  the end of every work session, commit your work (unfinished is fine: say "WIP" in the
  message) and push your `agent/*` branch to GitHub. Pushing an `agent/*` branch never
  touches production; only a merged PR does. Never commit any `.env*` file (including
  `.env.prodbak-*` backups): `git status` before every commit. If you can't push a branch
  (someone else's checkout), push a backup tag instead:
  `git push origin <sha>:refs/tags/backup/<date>/<name>` (tags start no CI or Vercel build).
  *(2026-11-25: Teach the Machine decks for Lessons 1-10 and 40 other pieces of work were
  found only on Suneet's laptop; they are now backed up as `backup/2026-11-25/*` tags.)*
- **Lesson rules live in `docs/LESSON-RULES.md`.** Read it before building or changing a
  lesson. When Suneet gives a new lesson rule, add it there, not only to private memory.

---

## 4. Running it locally

```bash
pnpm install
pnpm dev                 # client :5173  +  api :3001 (hot reload)
pnpm typecheck
pnpm build
pnpm validate:lessons    # static lesson-JSON validation (no DB needed)
```

**Staging EXISTS (since 2026-08-10) — but the dev-server env files still point at prod.**
Both halves matter; do not collapse them into "there is no staging."
- **Staging Supabase** — creds at repo root in `.env.staging` (`STAGING_SUPABASE_URL`,
  `STAGING_SUPABASE_ANON_KEY`, `STAGING_SUPABASE_SERVICE_ROLE_KEY`, `STAGING_DB_URL`).
  Schema bootstrapped from zero; a demo room + student are seeded.
- **Staging Vercel app** — deploys from the `staging` branch; client→staging isolation proven.
- **Scripts take `--staging`** and read `.env.staging` instead of `api/.env`:
  `node scripts/smoke.mjs --staging`, `node scripts/flip.mjs --list --staging`.
- ⚠️ **`.env`, `api/.env` and `client/.env` still target PRODUCTION.** So `pnpm dev` +
  clicking hits real classroom data and spends real money. Repointing those three at
  `.env.staging` is an open task — it is the ONLY thing between here and a safe local loop.

Until that repoint lands:
- **Do NOT `pnpm dev` and click through the UI** — signups, room/student creation, and AI
  generation hit real data.
- **Do NOT run any script that calls AI providers or writes to Supabase** *without*
  `--staging`.
- **Safe:** `typecheck`, `build`, `validate:lessons`, reading files, `git`, the read-only
  `smoke.mjs`, and anything purely static. The whole content-velocity track (schema →
  validation → headless playtest) is static by design and needs no DB.

If a task genuinely needs an interactive running app, use the staging Vercel app or point
local at `.env.staging` — do not "be careful with prod."

---

## 5. Architecture (map)

- **Client** `client/` — React **18.3** + Vite SPA (NOT 19 — no `use()`, no ref-as-prop, no
  form actions; `client/package.json` is the source of truth). Zustand store (localStorage-persisted,
  multi-context: sandbox / room / student-session). Blockly bundled. Pyodide via CDN.
  Self-hosted fonts.
  - **Learning engine** `client/src/lib/blockly/`: kid's blocks → generated JS → sandboxed
    **Web Worker** (`worker.ts`, `worker-runtime.ts`) that RPCs a **stage** on the main
    thread move-by-move. Stages dispatch via `stages/registry.tsx` — **13 of them today**;
    read the `StageType` union at `client/src/lib/blockly/stages/registry.tsx:23` rather than
    trusting any list written here. Add a stage by implementing the `StageRef` contract +
    registering. Blocks in `blocks*.ts`, palettes in `toolbox.ts`.
  - **Content** `client/src/data/projects/*.json` (one per project; registry
    `index.json`) + concept registry `client/src/data/concepts/registry.json`. Lessons are
    data, not code.
  - **Heavy files to respect** (refactor carefully, not casually) — counts as of 2026-08-15,
    re-measure before trusting: `store.ts` (~1.8k L, god-object),
    `components/concepts/ConceptBeats.tsx` (~3.4k L),
    `pages/ProjectWorkspacePage.tsx` (~2.2k L), `components/workspace/AppLabPanel.tsx`
    (~1.6k L), `lib/blockly/stages/MazeStage.tsx` (~2.2k L).
- **API** `api/` — one Express function on Vercel serverless (`api/index.ts`), routes in
  `api/_routes/` (ai, applab[disabled→404], auth, library, play, report, rooms, settings,
  state, tools, whats-new). Zod-validated routes. The mount list in `api/index.ts` is the
  source of truth.
- **Data/auth** — Supabase. Server uses the **service-role key, which bypasses RLS — so
  every query MUST filter by owner** (`user_id`/`teacher_id`). Two auth models: teachers =
  Supabase invite-only (`generateLink` activation link, **delivered by email via Resend** —
  `api/_utils/inviteEmail.ts`, migration 015; falls back to a manual link when unconfigured);
  students = `/play/<token>` localStorage session, no Supabase account
  (`api/_utils/playAuth.ts`).
- **AI** — OpenAI + fal.ai (Anthropic key also present), server-side only, behind
  per-student/teacher spend caps (`api/_utils/limits.ts`). Caps are currently in-instance
  memory — bounded leak on multi-instance serverless.

---

## 6. Authoring content (the velocity path)

To add a project today: drop `client/src/data/projects/<id>.json`, add `<id>` to
`index.json`. **Reuse an existing stage** via each task's `stageType` + `stageConfig` —
check the full `StageType` union in `lib/blockly/stages/registry.tsx` first; there are 13,
and rebuilding one that already exists is the most common wasted PR here.
**Validate with `pnpm validate:lessons` before
committing** — the Zod schema (`client/src/data/projects/schema.ts`) is the contract for
project/task/`stageConfig`; an unvalidated config typo can silently break a level for a
live kid.

**Known hardcoding to avoid / unwind** (these still assume one project — don't add more):
`isRoboProject` in `lib/blockly/toolbox.ts`, the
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
  any root-zoom change. (`client/src/App.tsx:51-60`.)
- **Two migration dirs:** `migrations/` (legacy, 2 files) and `api/migrations/`
  (authoritative, **21 files, 001–020**). A **fresh apply FAILS** — `user_profiles` lives
  only in the legacy dir. Never run a migration set against prod without a schema-diff +
  backup.
- **No client-side timeout on worker AI RPCs** (`lib/blockly/worker.ts`): a hung AI call
  freezes a kid's Run with no recovery. Add a timeout when touching that path.
- **Lossy rocket-paint buffer:** the workshop buffers 3 paint blocks and flushes only on
  program `done`; a mid-run error drops the partial buffer silently (`worker.ts`).
- **Left Files panel = files lessons ONLY.** The left Files/Assets panel is shown only when
  the lesson involves files or assets (`lessonUsesFiles` in `pages/ProjectWorkspacePage.tsx`:
  `files`, `seedAssets`, a typed code step, or an image/upload/open-file/open-editor/
  character-sheet/download-app CTA). Every other lesson never shows it, not even collapsed,
  and nothing may force it open for them (codeLab used to, unconditionally). New lesson
  type? Decide which side it is on in that one function, don't add a second switch.
- **The block-canvas tab is called "BlockLab"** in every lesson (EditorTabs' default and the
  web/Python block override). Never "Blocks" or a per-lesson name.
- **Docs drift:** root `README.md` describes an OLD product (Grade 9–12 "Superhero Comic")
  and a non-existent `server/migrations/` path. Don't trust it; it's a future cleanup task.

---

## 8. Where to look

**Current truth (start here):**
- **`docs/LESSON-RULES.md`** — the lesson rule book: how a lesson is shaped, written,
  drawn and checked. Required reading before any lesson work.
- **`docs/platform-foundations/STATUS.md`** — the canonical status source: what has shipped,
  what is in flight, what is pending. **`PLAN.md`** beside it holds the phase definitions.
- **`docs/NORTH-STAR.md`** — the direction every cycle plan answers to.
- **`BACKLOG.md`** — deferred product work.

**Historical — context, NOT marching orders. Do not act on these without checking
STATUS.md first:**
- **`docs/platform-state-2026-06-16.md`** — a deep line-level audit, but dated 2026-06-16
  and roughly half its P0/P1 findings have since been fixed (error boundary, tests, CI,
  rollback lever). Read it for the *shape* of the risks, never as a current to-do list.
- **`docs/PRD-platform-hardening.md`**, **`docs/operating-model.md`**,
  **`docs/execution-plan.md`** — superseded by `docs/platform-foundations/`.
- **`docs/deploy-flow-migration.md`** — ⚠️ **SUPERSEDED. DO NOT EXECUTE.** Its Phase 8 renames
  the live production branch.
- **`docs/paid-experience/`** — a design archive for earlier module concepts, most of which
  were replaced before shipping. Treat as history unless a file says otherwise.

When a decision changes the contract / data model / "what gets built and how," write it
down (an ADR-style note in `docs/`) before coding. Changing source is normal engineering →
PR + gate.
