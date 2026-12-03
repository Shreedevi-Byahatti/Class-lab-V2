# Lesson Studio: who makes lessons, and how the data flows (D-1, round 5)

**Status: draft, for review.** This answers Suneet's question of 2026-12-03: should module and lesson generation live
in the CMS, or in an MCP that Claude uses? The interactive mock (`docs/design/studio/index.html`) now runs on the real
Teach the Machine module: the five benchmark lessons, every step and screen, copied read-only from the lesson files by
`docs/design/studio/gen-benchmark-data.mjs`.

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

**Where I disagree with "the MCP pushes the lesson to staging".** The MCP should carry the whole flow **up to** staging,
not into it:
- **Staging has real users.** The staging app is where pilot teachers will preview the AI02 module. An unreviewed AI
  draft merged there is seen by them.
- **The process already requires approval.** In this repo the PR review is the gate (`CLAUDE.md:93`), and
  `DESIGN-FIRST.md:76` sends Studio work to `staging` as PRs that Suneet approves.

So the MCP opens and updates a **draft PR**, and the CMS shows that PR's lesson. Suneet's approval in the CMS is what
merges it to staging. Only Suneet merges to production.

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
5. **Staging.** Suneet approves in the CMS and the PR merges to `staging`. Teachers can preview it on the staging app.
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
2. **Staging:** the MCP opens draft PRs, and Suneet's approval merges them. Not: the MCP merges to staging itself.
3. **Rules:** one rules file, which the MCP serves; fix the 45 versus 55 conflict while merging them.
4. **Where the MCP runs:** a local MCP for Claude Code first; hosted later, if needed.
5. **Teach the Machine Lessons 6 to 10:** make them (as the mock shows for Lesson 6), or let AI02 replace them (S2, still
   open). The mock uses Lesson 6 only because the module file already plans it.

## 8. Confidence

**Verified** (read in this session): the planned Lesson 6 to 10 ids already holding the October lessons (four
`published`, one `teacher-preview`, all in `index.json`); the five lessons' contents, step ids and revisions (generated from the files); the
module file's ten lessons, five open and five placeholders; the opening stories in `<id>-slides.ts`; the git history
shown under Versions; lessons compiled in (`TopNav.tsx:54`); the skill's "45-minute pacing" (`SKILL.md:21`); no minutes
target in `LESSON-RULES.md`.

**Inferred:** that a local MCP can use the GitHub access already on Suneet's machine; that Claude can stop and resume
cleanly from a partial draft branch plus open feedback.

**Guessing:** Vercel preview builds as a way to play drafts; the exact MCP tool names, which D-2 settles.
