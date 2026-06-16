# CLAUDE.md — how work is done in this repo

Read this first, every session. It is the tie-breaker for every "should I…?" moment.
ClassLab is a **live coding product used by children (K-2) in classrooms.** Production
is sacred; everything else is disposable. When unsure, re-read this.

---

## 1. Truth Contract (non-negotiable)

1. **View before claim.** Every assertion cites a primary source — code at
   `file:line`, or actual command/tool output (pasted, not paraphrased). If you
   can't cite it, you don't know it. *(This repo's costly mistakes came from
   asserting an unverified cause; e.g. a "cq-font-size" theory that was wrong — the
   real cause was found by reading the actual font stack.)*
2. **Run before describe.** "It should work" is not a result. Paste the real
   output, errors included.
3. **Confidence block** before any change >10 lines or any new file — three honest
   buckets: **Verified** (checked, with `file:line`/output) · **Inferred** (believe,
   didn't check) · **Guessing** (no basis — needs explicit OK). Hallucinations hide
   in "didn't check" dressed as "verified."
4. **Stop and push back — don't silently execute — when:** the approach contradicts
   a prior decision (see `docs/decisions/`); a change deletes a test without
   replacement; a second viable approach exists and wasn't discussed; the user's
   framing assumes something unverifiable. **You do not have to agree with the user;
   check whether it actually makes the project better.**
5. **End-of-task gates before "done":** `pnpm -r typecheck` + build pass on touched
   work; any touched tests run with output pasted. Never summarize success on a
   failing tree.

**Meta-principles:**
- **Honestly broken beats fabricated-fine.** Ship the real broken state with a
  visible note + tracked fix, never a patch that *looks* fine and hides breakage.
  *(We chose OS-native emoji — cosmetically inconsistent but visible — over a
  bundled font that rendered blank on Safari. Visibility > faked consistency.)*
- **Constructed artifacts are not ground truth.** A mock, a migration file, a seed,
  a generated doc — each is useful for what it was *built for*, not as proof of
  production reality. (This is *why* migrations get a `schema-diff vs a prod dump`.)
- **Enable, don't script.** When an autonomous part misbehaves, fix its
  perception/inputs so the right behavior emerges; don't hardcode the behavior.

---

## 2. The Release Gate (every change)

Classify by blast radius, run the matching checks. **When in doubt, classify up.**
Full detail: `docs/execution-plan.md` Part A · `docs/PRD-platform-hardening.md` §7.

- **A — cosmetic/content** (copy, CSS, one presentational component): typecheck+build
  → local check → ship with a revert ready → watch.
- **B — logic/UX** (component logic, state, routing): + tests + preview review + approval.
- **C — critical** (DB/migrations, auth, money/AI, API contracts, prod-data writes):
  + a test covering the change + staging migration dry-run + **schema-diff vs prod =
  empty** + backward-compatible (expand/contract) migration + backup-before-destructive
  + **an adversarial critic pass** (a separate skeptical review against the actual
  filesystem) + human review + a written rollback.
- **AI** (any prompt/model/tool change): + quality + **child-safety** + cost eval.

Every PR answers: blast radius · reversibility (a code rollback does **not** undo a
migration) · how verified · blind spots.

---

## 3. Branching & delivery

- **Agents work on branches (`agent/*`), open PRs, and NEVER push the production
  branch.** Humans use `feat/*`.
- **Current reality (until Phase 3):** production deploys from
  `claude/relaxed-galileo-vspgn` (an interim arrangement we are unwinding —
  `main` is stale). Treat that branch as production: do not push code to it
  directly; open a PR. Docs/Tier-A may land there until the pipeline exists, but
  prefer a PR.
- **Pre-irreversible-action gate:** before any `rm`, force-push, DB drop/destructive
  migration, branch delete, or overwriting move — name what could be lost and confirm.

---

## 4. Running it locally

```bash
pnpm install
pnpm dev            # client :5173  +  api :3001 (hot reload)
pnpm -r typecheck
pnpm -F @class-lab/client build
```
⚠️ **Local is NOT safe yet:** there is no staging database, so local/preview point at
**production Supabase** — writes hit real data. Until **Phase 2** stands up staging +
a seed, do not run data-affecting work locally against prod. (This is the keystone
fix; see the PRD.)

---

## 5. Architecture (map)

- **Client** `client/` — React + Vite SPA, Zustand (localStorage-persisted), Blockly
  (bundled), Pyodide (CDN), self-hosted fonts.
- **API** `api/` — one Express function on Vercel serverless (`api/index.ts`),
  routes in `api/_routes/` (ai, applab[disabled→404], auth, library, play, rooms,
  settings, state, tools).
- **Data/auth** — Supabase. Server uses the **service-role key, which bypasses RLS —
  so every query MUST filter by owner** (`user_id`/`teacher_id`). Two auth models:
  teachers = Supabase invite-only (email-free `generateLink` activation links);
  students = `/play/<token>` localStorage session, no Supabase account.
- **AI** — OpenAI / Anthropic / FAL, server-side only, behind per-student/teacher
  spend caps (`api/_utils/limits.ts`).

---

## 6. Gotchas already paid for (do not re-introduce)

- **Emoji font:** do NOT add a bundled emoji font (e.g. Noto Color Emoji) to the
  CSS/Tailwind font stack — Safari renders our COLRv1 subset blank, blanking maze
  sprites/icons. OS-native emoji is intentional. (ADR-0001; `client/src/index.css`,
  `client/tailwind.config.ts`.)
- **Reduced-motion:** do NOT add a blanket `@media (prefers-reduced-motion) { * }`
  animation reset — it made infinite animations vibrate, then (when capped) froze the
  *educational* animations. The robot moving IS the lesson. (ADR-0002.)
- **CSS `zoom` ↔ Blockly:** CSS `zoom` on `<html>` (density / any auto-fit) breaks
  Blockly's `getBoundingClientRect` drag hit-targets. Test BlockLab drag before
  shipping any root-zoom change. (`App.tsx:38-43`.)
- **Migrations:** there are TWO migration dirs (`migrations/` is legacy/partly-dead;
  `api/migrations/` is authoritative but a fresh apply FAILS — `user_profiles` lives
  only in the legacy dir). Consolidate in Phase 2; never run a migration set against
  prod without a schema-diff + backup.
- **Docs drift:** the root `README.md` describes an OLD product (Grade 9-12 "Superhero
  Comic"), not the live K-2 Robo app. Don't trust it; fix it in Phase 6.

---

## 7. The doc set (source of truth, in order)
- `docs/PRD-platform-hardening.md` — the spec (requirements, phases, acceptance).
- `docs/platform-state-2026-06-16.md` — the deep audit (line-level findings, P0–P3).
- `docs/operating-model.md` — ways of working.
- `docs/execution-plan.md` — the gate + phase detail.
- `docs/deploy-flow-migration.md` — branch/staging mechanics.
- `docs/decisions/` — ADRs (governance-grade decisions; never delete, supersede).
- `docs/STATUS.md` — live handoff: what's in flight, what's next.
- `BACKLOG.md` — deferred product work.

**Governance vs engineering:** changing the contract / data model / "what gets built
and how" is **governance** → write an ADR first. Changing source is **engineering** →
normal PR + gate.
