# Lesson Studio: who makes lessons, and how the data flows (D-1, round 5)

> **Built (2026-12-04): v0.1, the deck stage,** in `tools/studio-mcp/` (see its README). It covers the learning pass up to
> Suneet's review; the stages after the decks below are still the plan.

**Status: draft, for review.** This answers Suneet's question of 2026-12-03: should module and lesson generation live
in the CMS, or in an MCP that Claude uses? The interactive mock (`docs/design/studio/index.html`) now runs on the real
Teach the Machine module: the five benchmark lessons, every step and screen, copied read-only from the lesson files by
`docs/design/studio/gen-benchmark-data.mjs`.

> **Corrected 2026-12-04 (Suneet):** the mock's "Lesson 6" example is the wrong scope. The next module is Curriculum
> V2's `AI02`, eleven lessons authored from scratch (`ANSWERS-T1.md` Q1, `AI02-FACT-CHECK.md`). It is not Lessons 6-10
> of the live module. Read "Lesson 6" below as "the next new lesson"; the next mock round uses `AI02-N01`. Suneet is
> the critic for every pass, and each lesson starts with a teaching deck (`LESSON-RULES.md`, design order).

---

## 1. The answer

**Make lessons through an MCP that Claude uses. Keep the CMS for looking, feedback, small edits and approval.** The CMS
never generates.

Why:
1. **Making a lesson is a conversation, not a form.** It means brainstorming, pushing back, revising and stopping
   halfway. Claude Code already does this. A generator inside the CMS would rebuild chat, context loading and retries,
   and every AI change there needs the AI gate (CLAUDE.md section 2: quality, child safety, cost).
2. **The rules and the reference already live where Claude reads them:** `docs/LESSON-RULES.md`, the authoring guide
   (`docs/ai-studio/g1-2/authoring-guide.md`), the `classlab-ai-lessons` skill (`.claude/skills/classlab-ai-lessons/
   SKILL.md`), and the five benchmark lessons themselves.
3. **The checks already exist as scripts** (`pnpm validate:lessons`), so the MCP can run them before anything reaches
   the CMS.
4. **A lesson is a file** (`client/src/data/projects/<id>.json`). A draft can be a branch, and a version can be a
   commit. Lesson content needs no new storage.

**Pushing to staging (revised after Suneet's reply, 2026-12-03).** Yes, the MCP can publish to staging, but only as
Suneet's command, and only through a PR whose checks pass. It should not merge on its own, and it should never touch
production:
- **Suneet merges, the MCP never does (corrected 2026-12-04).** `publish_to_staging` opens or updates the PR and
  waits for CI, then reports back. It has no merge code path. A Claude Code permission prompt goes to whoever runs
  the session, and an "always allow" setting skips it, so it is not a guard.
- **Through a PR, never a raw push.** CI runs on every pull request but not on a direct push to `staging`
  (`.github/workflows/ci.yml:5-8`). A raw push would skip `validate:lessons`.
- **The MCP's own refusal is the only guard on production today.** Neither `staging` nor the production branch is
  protected on GitHub (checked: `protected: false` on both); the only block is a local git hook. Section 8 asks for
  branch protection on production.
- **Staging has real users.** Pilot teachers will preview there, and `status: "draft"` does not hide a lesson from
  teachers (section 8). So publish a batch when it is ready for teachers to see.

---

## 2. The flow

1. **Brainstorm.** Suneet asks Claude (Claude Code first) to start a lesson. Claude reads the module's story, the
   earlier lessons and the rules through the MCP. It proposes and argues, then writes an outline and checks its shape.
2. **Draft.** Claude writes the lesson file on a branch (`studio/<lesson-id>`) and opens a draft PR to `staging`. CI
   runs `pnpm validate:lessons`, typecheck and build. Claude may stop halfway on purpose ("steps 1 to 4 written") so
   Suneet can look first.
3. **Review in the CMS.** The lesson appears in its module's table as "Draft by Claude". Suneet reads it screen by
   screen, leaves feedback on any screen, and fixes small things himself. One save is one commit on the draft branch.
4. **Revise.** Suneet tells Claude "continue Lesson 6". Claude reads the open feedback (`get_feedback`), changes those
   screens, writes the rest and commits. The CMS shows each change against what Suneet saw; he accepts or rejects it,
   screen by screen.
5. **Staging.** Suneet tells Claude to publish (`publish_to_staging`, section 8); later, he approves in the CMS. The PR is ready once CI is green, and Suneet merges it. Teachers can preview it on the staging app.
6. **Live.** A second PR goes to the production branch, and Suneet merges it. Deploy = merge.

Editing a lesson that is already live follows steps 3, 5 and 6 on a branch cut from the production branch. The
`USE-CASES.md` E rows (a step's `revision`, resuming after a removed step, ids locked) apply unchanged.

## 3. Where each thing lives

| What | Lives in | Why |
| --- | --- | --- |
| The lesson (steps, screens, notes, quizzes) | Its file in git. A draft is a branch, a version is a commit | One source of truth, the same file the app builds from |
| Unsaved edits in the CMS | A small Studio store on the staging database, per person | So "stop and come back tomorrow" works on any device |
| Feedback | The same Studio store, anchored to lesson, step id, screen and the commit it was written on | Step ids are stable. Screens can move, so the commit tells Claude which version was meant |
| Approvals and who did what | The Studio store, plus the PR history | |
| Children's progress | Production, untouched | |

**Note:** the mock keeps unsaved edits and feedback in the browser (`localStorage`) so the journeys work without a
backend. The real Studio keeps them on the staging database so they follow the person, not the browser.

## 4. The Studio MCP

*Superseded by the v1 tool list in section 8; kept for the later, CMS-backed version.*

| Tool | Does | Guardrail |
| --- | --- | --- |
| `get_rules` | Returns the lesson rules | From **one** file (section 6, R1) |
| `get_module`, `get_lesson` | A module's story and lessons; any lesson as live, staging or draft | Read only |
| `check_outline`, `run_checks` | Shape checks on an outline; the repo's own lesson checks on a draft | The same scripts CI runs |
| `write_draft` | Commits the lesson file on its draft branch | Only `studio/*` branches. Refuses an id already in `index.json` unless the draft edits that lesson (R2) |
| `get_feedback`, `mark_addressed` | Open feedback by step and screen; links each fix to its commit | |
| `open_draft_pr` | Opens or updates the draft PR to `staging` | Cannot merge |

**Never offered:** merge, delete, any write to the production branch, migrations.

**Where it runs.**
- **Version 1:** a local MCP inside the repo that Claude Code starts on Suneet's machine. It uses the git and GitHub
  access already set up there, and needs no new hosted service. It reads and writes feedback through the staging
  Studio API, as a Studio member.
- **Version 2:** a hosted MCP on the staging app, so Claude on claude.ai can use it too. Build this only if Version 1 is
  used.

## 5. The journeys, and where they are in the mock

| Journey | In the mock | How it works for real |
| --- | --- | --- |
| Read a module and its story | `#/module` | The module file (`client/src/data/modules/teach-the-machine.json`): story, ten lessons, five live, five planned |
| Read a lesson screen by screen | `#/lesson/2/2` (any `#/lesson/<n>/<step>`) | The lesson file, rendered screen by screen. The real Studio uses the real player components |
| The opening story | `#/lesson/2/0` | Today a TypeScript file per lesson (`<id>-slides.ts`); K3 moves it into the lesson file |
| Edit one screen | ✎ on a screen; the screen updates as you type | A field change in the draft |
| Edit several steps, then save some | Edit two steps, "Save…", untick one | One save = one commit holding the ticked steps; the rest stay unsaved |
| Stop and come back | Reload the page: "You left 1 unsaved change here" | Unsaved edits wait in the Studio store |
| Feedback for Claude, screen by screen | 💬 on a screen; "Send to Claude"; accept or reject its change | `get_feedback`; Claude's fix arrives as a commit; accepting keeps it, rejecting reverts it |
| Versions and code | "Versions" (the file's real git history), "Code" (the step's real JSON, Open on GitHub) | Git |
| Send to staging | "Send to staging" | Approve, and the draft PR merges to `staging` |
| Start a new lesson | "+ New lesson" on the module; "How lessons are made" | Claude through the MCP; the draft appears in the module's table |
| Claude stops halfway | `#/lesson/6`: 4 of 11 steps written; the rest is outline only | A partial draft commit; the PR says how far it got |
| Play the lesson as a child | "▶ Play" | Draft preview (P1): the Studio renders the draft with the real player, staging only |

Lesson 6 in the mock is **example content written for this mock**, under a new id (`doodle-l6-wrong-names`, see R2).
Lessons 1 to 5 are real and are never changed; mock edits stay in the browser.

## 6. What this changes, and what has to happen first

- **R1. One rules file.** The rules are spread over `docs/LESSON-RULES.md`, the authoring guide, the skill, and
  `docs/studio/AUTHORING-RULES.md` and `BENCHMARK-BRIEF.md`, and they already disagree. The skill says "45-minute
  pacing" (`SKILL.md:21`), and `LESSON-RULES.md` names no minutes target, while Suneet decided 50 to 60 (aim for 55).
  An MCP that "knows all the rules" needs one current file to serve. Consolidating it is a docs change; it comes
  first.
- **R2. A new lesson never reuses a taken id.** The module file plans Lessons 6 to 10 under ids that already hold the
  October lessons: `doodle-l6-mystery` is "The Sneaky Wrong Card", and Lessons 7 to 9 are also `published`; Lesson 10 is
  `teacher-preview`. All five are in `index.json`, so children may have progress under those ids. A Claude told to
  "write Lesson 6" into the id the module file names would overwrite a live lesson. The MCP refuses that; a new
  lesson gets a new id, and the module file is repointed only when the new lesson ships.
- **Drafts in git, not in a database.** This reverses `USE-CASES.md` choice 1, which recommended draft tables. With
  Claude writing the files, a branch per draft is simpler: there is one source of truth, and CI checks every draft. The
  database holds only feedback, unsaved edits and approvals.
- **P1 (draft preview)** stays needed. Lessons are compiled into the app (`TopNav.tsx:54` loads
  `@/data/projects/${id}.json`), so playing a draft needs the Studio to render the draft's JSON with the real player,
  on staging only. A Vercel preview of the draft PR might also play it. [Guessing] Whether preview builds sign in and
  which database they use must be checked in D-2.
- **K1, K2, K3** are unchanged. K3 must include the opening story, or the CMS cannot show or change it from the lesson
  file.

## 7. Choices for Suneet (my recommendation first)

1. **Generation:** Claude through the MCP, not in the CMS.
2. **Staging:** the MCP publishes to staging on Suneet's command, as a PR with green CI (section 8). It never merges on
   its own, and never to production.
3. **Rules:** one rules file, which the MCP serves; fix the 45 versus 55 conflict while merging them.
4. **Where the MCP runs:** a local MCP for Claude Code first; hosted later, if needed.
5. ~~**Teach the Machine Lessons 6 to 10:** make them, or let AI02 replace them.~~ **Answered (Suneet, 2026-12-04):**
   the next module is AI02, from scratch. The live module's Lessons 6-10 are not made.

## 8. MCP first: the build plan (Suneet, 2026-12-03)

> **Corrected 2026-12-04 after playing every lesson; see `STUDY.md` section 6:**
> - Teach the Machine lessons are built by Python builders, so `write_lesson` edits the builder;
> - previewing needs no app change;
> - `new_lesson_id` must also check unmerged work;
> - `run_checks` gains three checks;
> - a new `get_capabilities` tool.

**The decision:** build the MCP before the CMS. Lessons are viewed locally and discussed in Claude Code. The CMS (rounds 1
to 5 stay as its design) comes when people other than Suneet review lessons, or when feedback in chat stops being
enough.

### Prerequisites (small, and before the MCP writes anything)
1. **A safe way to view a lesson locally.**
   - **Not `pnpm dev`.** The local `.env`, `api/.env` and `client/.env` point at production (CLAUDE.md section 4), so
     opening a lesson in the app writes progress to the real database.
   - **Use the lesson page that needs no database instead.** The repo already has one: `client/src/preview-lessons.tsx`
     ("Local, DB-free walkthrough ... No room/student/prod"). It renders the real lesson player with no API, but it is
     hard-wired to one Grade 4 lesson.
   - **The change:** let it open any lesson id, including a draft file. The MCP's `preview_lesson` opens it.
2. **One rules file** (R1).
3. **A staging decision.** `staging` and production differ in 412 files (they split on 2026-11-02, at `592a73bf`), so a
   lesson checked on staging is checked on a different app than the one children use. Choose one:
   - realign `staging` to production first. Suneet's call: it rewrites the staging branch;
   - or keep staging as it is and do the final check on the Vercel preview of the production PR.

### MCP v1: a local MCP that Claude Code starts from the repo

| Tool | Does | Guardrail |
| --- | --- | --- |
| `list_modules`, `get_module`, `list_lessons`, `get_lesson` | Read modules and lessons (live, staging or a draft branch), screens numbered | Read only |
| `get_rules` | The rules | From one file (R1) |
| `new_lesson_id` | Proposes an id for a new lesson | Refuses any id already in `index.json` or with a file (R2); never `doodle-` for Curriculum V2 |
| `write_lesson` | Writes the lesson file, its `index.json` line and its module entry on `studio/<batch>` | Only `studio/*` branches; refuses a taken id unless it edits that lesson |
| `run_checks` | `pnpm validate:lessons` on the branch | Nothing publishes while it fails |
| `preview_lesson` | Opens the lesson in the local page that needs no database | No API, no database |
| `publish_to_staging` | Opens one PR to `staging` for the batch, waits for CI, and reports; Suneet merges | No merge code path; refuses on red CI; refuses unless the batch branch starts from the production tip; never production |
| `open_production_pr` | Opens the PR to the production branch | Never merges; Suneet merges |

- **A batch** is one or more lessons on one `agent/studio-<batch>` branch (`CLAUDE.md` section 3 names `agent/*`).
  Publishing a batch is one PR and one CI run; Suneet merges it.
- **Feedback screen by screen** happens in the chat in v1, for example "Lesson 6, step 3, screen 2: shorter".
  `get_lesson` numbers every screen, so Suneet and Claude point at the same one. A feedback store waits for the CMS.

### What Suneet can turn on in GitHub
**Branch protection on the production branch:** require a PR and green CI before merging. Today nothing on GitHub stops a
direct push; the guard is a local hook (CLAUDE.md section 3). This is a settings change, so it is his call.

### How the MCP itself is checked (Class B: tooling, no change to the app)
- One test per guardrail: a taken id is refused, the production branch is refused, and publishing is refused on red
  CI.
- A dry run against a throwaway `studio/test` branch.
- Nothing runs against production.

### Not now
The CMS, a hosted MCP for claude.ai, and a feedback database.

## 9. Confidence

**Verified** (read in this session): neither `staging` nor the production branch is protected on GitHub; CI runs on every PR and not on a direct push to `staging` (`ci.yml:5-8`); `staging` and production differ in 412 files, split at `592a73bf` (2026-11-02); `status: "draft"` blocks students only, in the browser, and teachers still see it (`schema.ts:2385-2390`, `catalog.ts:111-118`); the DB-free lesson page `client/src/preview-lessons.tsx`; the planned Lesson 6 to 10 ids already holding the October lessons (four
`published`, one `teacher-preview`, all in `index.json`); the five lessons' contents, step ids and revisions (generated from the files); the
module file's ten lessons, five open and five placeholders; the opening stories in `<id>-slides.ts`; the git history
shown under Versions; lessons compiled in (`TopNav.tsx:54`); the skill's "45-minute pacing" (`SKILL.md:21`); no minutes
target in `LESSON-RULES.md`.

**Inferred:** that a local MCP can use the GitHub access already on Suneet's machine; that Claude can stop and resume
cleanly from a partial draft branch plus open feedback.

**Guessing:** Vercel preview builds as a way to play drafts; the exact MCP tool names, which D-2 settles.
