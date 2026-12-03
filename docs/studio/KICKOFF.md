# Studio kickoff (task T1)

Written 2026-12-03 by the Studio builder session (Claude Code on the web). **Revised the same day** after Suneet's
decisions (`ANSWERS-T1.md`, `FEEDBACK.md` items 4-7, handover commit `a6e1284b`). `ANSWERS-T1.md` is authoritative
where the two differ. The first version of this note (commit `2fc79d1e`) planned for the Studio to track the existing
Teach the Machine files; that plan is withdrawn and its mapping table removed.

Tags: **Verified** (checked, with the file or command named), **Inferred** (believed, not checked). Each finding also
carries a status: **Answered** (decided by Suneet), **Benchmark-only** (describes the existing lessons, which the
Studio neither tracks nor edits; it tells new lessons what to match or avoid), **Future code work** (needs a code
change, later and in its own PR, not in D-1), or **Design input** (D-1 must show how the Studio handles it).

## 1. My understanding

1. The Lesson Studio is an internal, login-protected tool in which every **coding** Curriculum V2 module is authored
   **from scratch**: from a curriculum row to lessons live for children, one human-approved stage at a time
   (`PLAN.md` section 5). Maths is out of scope.
2. The curriculum gives each module's starting lesson list; the count, titles and split can change while authoring.
   A Studio lesson item is keyed by its curriculum Lesson ID and gets a lesson file only when Build creates one.
3. Teach the Machine Lessons 1-5 (`doodle-l1-meet-ai` ... `doodle-l5-make-better`) are the **quality benchmark**:
   every new lesson must be at least as good. Their pictures, boards and stages may be reused where they fit. No
   existing lesson file, slide, picture or test is tracked or edited by the Studio.
4. The Studio's database holds working state only (briefs, drafts, versions, approvals, comments, pictures under
   review, findings, history). Lesson files in the repo stay the published truth (D1).
5. Its only output to the product is a pull request; the PR and the existing checks stay the gate (D1).
6. It runs on staging only, behind a server-side `STUDIO_ENABLED` flag that fails closed (D2, Q6).
7. Sign-in is the teacher sign-in plus a server-checked `studio_members` table: Admin, Editor, Reviewer (D3).
8. AI drafts, people approve (D4). In-Studio AI (drafts, chat, MCP) goes through the AI gate in `CLAUDE.md`.
9. New lessons are planned for **50-60 minutes**; under 50 is a finding. The teacher key shows **answers only**;
   teaching guidance lives in the teacher notes on the right rail, which every paid lesson gets.
10. Order: design the finished Studio first (D-1), then work backwards (`DESIGN-FIRST.md`). The pilot is **AI02 Teach
    the Machine, authored new** from its Curriculum V2 rows.

## 2. What I found in the repo, and where each finding stands now

| # | Finding (2026-12-03) | Status now |
| --- | --- | --- |
| F1 | Two Lesson 1-5 sets are live; the curriculum named the older one. (Verified: `index.json:34-48`; tests call `doodle-l1-two-jobs` "legacy".) | **Answered:** no mapping. The newer set (`doodle-l1-meet-ai` ...) is the benchmark; the older set is ignored. The curriculum no longer names any file (`docs/curriculum-v2/README.md`). |
| F2 | Lessons 6-11 had no settled files. | **Answered:** no longer relevant; AI02's lessons are decided while authoring it. |
| F3 | Staging is far behind production (97 commits; a PR into `staging` showed 393 files). (Verified: `git rev-list`, `git diff --shortstat`.) | **Answered (Q4):** docs and design PRs base on `agent/studio-handover`; staging is synced only when there is Studio runtime to try. |
| F4 | The next migration number is contested (two `022` files on different branches; PR #169 uses `027`). (Verified: `git ls-tree` over branches.) | **Answered (Q5):** no migration until the design is approved; Suneet then says what staging has. |
| F5 | No server-side signal says "this is staging". (Verified: `api/` reads only `SUPABASE_URL` and keys.) | **Answered (Q6):** `STUDIO_ENABLED`, staging Vercel project only, fail closed. **Future code work** (D-4). |
| F6 | Every existing lesson is timed 45-51 minutes; `scripts/hands-on-pacing-check.mjs:3` is written around "a 45-minute class". | **Answered:** new lessons 50-60; existing lessons not re-timed (**Benchmark-only**). Basing the pacing check on 50-60 for new lessons is **Future code work** (D-3). |
| F7 | Curriculum ids (`AI02`) and catalog ids (`teach-the-machine`) are separate namespaces. | **Answered (Q7):** the mapping lives in the Studio's own data; `modules.json` untouched. **Design input** (D-2). |
| F8 | `STATUS.md` is stale (2026-08-09); `inviteManagers.ts` (migration 020) is the access pattern to copy; "Studio" already names other things. | **Answered (Q8, Q10):** "Lesson Studio" on screen, `studio_*` / `/studio` in code; `STATUS.md` noted as stale in the design doc, not edited. |

## 3. Questions

All ten are answered in `ANSWERS-T1.md`: Q1-Q3 are superseded by "every module from scratch", and Q4-Q10 are
approved as recommended (Q9 changed to 50-60 minutes). Questions raised by the readiness check are in
`CONTEXT-CHECK.md`.

## 4. Not covered by this note

- I did not run `typecheck` or `build`: this PR changes Markdown only. `pnpm validate:lessons` was run for
  `CONTEXT-CHECK.md` (exit 0).
- I have no access to the staging database or Vercel; F4 and F5 come from the repo only.
