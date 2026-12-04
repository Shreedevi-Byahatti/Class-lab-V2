# Critique before the heavy work: the whole journey, top down (2026-12-04)

**Status: for discussion with Suneet.** Every step a lesson takes is followed from a curriculum row to a child in class,
and back to version 2: who acts, where the data goes, and what breaks.

Tags: [Certain] checked today; [Likely] strong inference; [Guessing] no basis. An independent reviewer read the plan
and the code without my conclusions; its findings are in section 5.

---

## 1. Verdict

**The MCP as planned makes lesson-making safer and repeatable. It does not make lessons fast, and it does not by itself
keep them at the benchmark's quality.** Three things decide that, and none of them is in the MCP.

1. **The app still needs new code for each new kind of activity.** [Certain]
   - The five benchmark lessons rest on about 6,700 lines of code written for them alone, in 16 board and diagram
     files.
   - 30 app files name specific lessons in their code.
   - AI02 needs 5 features that don't exist yet (`AI02-FACT-CHECK.md`).
   - Until activities are written as data in the lesson file, every AI02 lesson is a coding project. The MCP can't make
     it one sentence at a time.
2. **Review is the bottleneck.**
   - Suneet reviews every pass of 11 lessons: the learning deck, the examples, then story and activities. That is at
     least 33 reviews, plus pictures and new boards.
   - The benchmark needed many rounds: 20 deck critiques and a re-check, three reviews of the teacher notes, and a
     136-finding audit.
3. **The rules and decisions are scattered.** [Certain]
   - There are 14 rule files (about 1,800 lines) and 19 planning documents.
   - Today I asked questions that `ANSWERS-T1.md` had already answered.
   - The MCP serves whatever it is given, so it will repeat that mistake at scale unless the rules become one set first.

**What the MCP is good for:** guardrails in code (ids, branches, checks), screens numbered for feedback, the capability
map, and one repeatable path to staging. Keep version 1 thin, and fix the three things above around it.

## 2. The journey, step by step

| # | Step | Who acts, with what | Where the data lives / moves | What breaks today, or is missing |
| --- | --- | --- | --- | --- |
| 1 | **Curriculum row** | Suneet, in his Google Sheet | Sheet → hand export → `docs/curriculum-v2/*.csv` | The sheet isn't reachable from this session's Drive. My changes go to `ADDENDUM.md` and don't reach the sheet. Two sources can drift. |
| 2 | **Module plan** (story, variety table, thread) | Claude drafts, Suneet reviews | New: a module file in the repo | No format and no place yet. The rule book wants it before any lesson (`LESSON-RULES.md` section 2). |
| 3 | **Learning deck** (pass 1) | Claude drafts, an AI pre-check, then Suneet | `docs/ai-studio/...decks/` as slide HTML (the claude.ai Slides artifact format) | **How does Suneet review it?** A folder of HTML on a laptop has no comments. The format was made for claude.ai artifacts, which take comments that the MCP can read back. Not decided. |
| 4 | **Examples** (pass 2) | Claude probes the picture AI | Real drawings → engine (k = 1) → pinned tests in `client/src/lib/doodle/*.test.ts` | Each new test has to be added by hand to one long line in `package.json` (`test:client`). Forget it, and the test never runs. |
| 5 | **Story and pictures** | Claude writes prompts, fal.ai paints, Suneet approves | `scripts/generate-doodle-lesson-art.ts` reads `FAL_KEY` from the laptop's `.env` → pictures in `client/public/...`, served by Vercel | About $0.15 a picture. No budget or approval step in the tooling. "Art matches words" is checked by eye only. The image plan is still "needs rework" (style master first). **Option (2026-12-04): Higgsfield.** Suneet's plan is Max (893.79 credits); Nano Banana Pro is there, marked unlimited-capable, and takes up to 14 reference pictures. This session's connector is read-only and cannot generate. Not yet confirmed: that pictures made through Claude are unlimited rather than paid from credits (test: one picture, balance before and after), how files reach the repo (a download host on the sandbox's allow list), and the commercial-use terms. |
| 6 | **Activities and boards** | Today: hand-written React per lesson. Plan: data on templates | `client/src/components/concepts/DoodleM8L*.tsx` | **The biggest gap.** 5 templates exist, but no lesson file can use one. New boards mean new code and a new PR, which is outside what the MCP can do as data. |
| 7 | **Code steps** | Claude, with the toolbox and stage | Lesson JSON (`stageType`, `toolbox`, `solutionBlocks`) | AI02-N08 needs the child's character from `SAFE01` and worlds. No character carries across modules. |
| 8 | **Lesson file and wiring** | MCP `write_lesson` | Spread over 6-8 places: the lesson file, `index.json`, `catalog/modules.json`, the catalog lock, the opening story (TS file + `onboarding.ts`), quality enrolment, tests, pictures | Half of these are code files. A forgotten one fails CI, which is good, or quietly skips a feature, which is bad (the opening story and id lists). |
| 9 | **Checks** | MCP `run_checks` = CI | `validate:lessons` (16 checks), unit tests, typecheck/build, playtest (new: 3 lessons) | The playtest plays slides, quizzes and code steps, **not the Lab-tab boards**, which are the core activity. New boards need their own walk scripts. |
| 10 | **Preview** | The offline player locally, or a Vercel preview | Local: no database. **Vercel preview: the production database** | **Every branch the MCP pushes gets a preview wired to production data** (production and preview share `SUPABASE_URL` and the service key). [Certain] They sit behind your Vercel login. One teacher logging in to "try the lesson" on a preview would write to the real database. [Likely] |
| 11 | **Staging** | MCP opens a PR → Suneet merges | `staging` branch → `class-lab-staging` (Vercel) → staging database | Lesson branches merged into staging but not shipped make staging drift from production again. The staging database has no migration history (migrations by hand; we found `020` missing). No teacher login for review. |
| 12 | **Production** | MCP opens a PR → Suneet merges → live in a minute | Production branch → Vercel → production database | Hiding draft lessons is client-only (`catalog.ts:117-118`). The id lock means a published id never disappears. "Only Suneet merges" is a rule, not a lock: the GitHub plan has no branch protection. |
| 13 | **Teacher in class** | The teacher picks the module and lesson for a room; rail brief, key, live peek | Room → lesson → `student_progress` and events (production database) | AI02 lessons fall outside the "doodle world", because a lesson is in it only if its id starts with `doodle-` (`client/src/lib/doodleWorld.ts:44-48`). [Certain] So bench, boards, record diagrams and teacher peek won't recognise them until K2 (`BENCHMARK-BRIEF.md` G1). **This blocks AI02 on staging.** |
| 14 | **Child in class** | Draws, teaches, tests, codes | Each lesson's work is saved per student on the server (`student_progress.extra`) and in the browser | Lesson N doesn't read the child's work from lesson N-1 (G4), and the thread (my AI, Tricky List) is the module's point. N09 and N11 need **playtest mode**, which isn't built; the fallback, the teacher's shared screen, is awkward in a remote class. |
| 15 | **Feedback** | Teachers press Report | `POST /api/report` → `bug_reports` (production database, 122 rows) | Nothing turns reports into lesson changes. Your October feedback arrives by hand. |
| 16 | **Version 2** | MCP edits the lesson → same path | Same id; `revision` on a changed step (`lib/taskRevision.ts`) | Works for children midway, if the MCP sets `revision` whenever a step's task changes. That isn't in the MCP plan. |

## 3. Critique by angle

### Product
- **P1. Velocity comes from data, not from the MCP.**
  - The tiny lessons show it: 9 lessons on one maze stage and 36 named toolboxes, with every level written as data.
  - The benchmark is the opposite: 6,700 lines of one-off code.
  - **Fix:** "activities as data" (templates in the lesson file, answers as data) comes before AI02 content.
- **P2. Who uses the MCP, and from where?**
  - Version 1 is local: Claude Code on Suneet's laptop.
  - The coding teacher would need a repo clone, Node, pnpm, Claude Code and the MCP. That's a developer setup, and
    her laptop's `.env` files would point at production (`CLAUDE.md` section 4).
  - If she reviews only, she needs a review surface, not the MCP.
  - **Decision needed.**
- **P3. Your review time is the limit.**
  - **Fix:**
    - review the module plan for all 11 lessons first;
    - an AI pre-check of facts, rules and words before anything reaches you, so you judge only the teaching;
    - review in batches, with comments on the slide itself rather than "lesson 6, step 3" in chat.
- **P4. Set expectations.** The five benchmark lessons took many rounds over about two weeks
  (`git log` 10-17 Nov). [Likely] Eleven AI02 lessons at the same bar is weeks, not days. [Guessing on the exact number]

### System architecture
- **A1. Lesson ids are written into app code.**
  - Where: 30 files; the `doodle-` world; the onboarding list; the yard's `source` list; the finish-screen mascot.
  - **Fix before AI02 reaches staging:** these become lesson fields (`BENCHMARK-BRIEF.md` G1-G4, K2, K3).
- **A2. One lesson lives in 6-8 places, plus the sheet.**
  - **Fix:** the MCP writes every place in one change. A check fails when they disagree.
  - AI02 uses one pattern: a JSON lesson file written by the MCP, with computed values (AI answers, quiz pictures)
    produced by a check script. Not a third pattern of Python builders.
- **A3. Previews use the production database.**
  - **Fix before the MCP pushes anything:** point the production project's *Preview* settings at the staging database.
    Production itself is unchanged.
- **A4. Staging drift.**
  - **Fix:**
    - a lesson branch goes to staging and then to production from the same branch, or it is reverted from staging;
    - the MCP re-syncs staging with production after each ship;
    - a schema check (staging tables against production tables, read from the Supabase connector) runs before every
      publish.
- **A5. Boards are untested in CI.**
  - **Fix:** templates already carry their right answers (`isCorrect`), so one generic board player can test every
    board built from data. Until then, each new board ships with its own walk.
- **A6. One rule set.**
  - Compile the 14 rule files into one set, with each rule's id and source, plus one decisions register.
  - `get_rules` serves it, and checks cite rule ids.
  - Until this exists, the MCP is only as right as the last document someone read.
- **A7. Enforcement.** No branch protection on this GitHub plan, and your colleague has write access, so the MCP's
  guard is advisory. That's fine for two people. GitHub Pro if the team grows.
- **A8. Don't over-build the MCP.**
  - Claude Code already has git, `gh`, tests and the browser.
  - The MCP adds only:
    - guardrails in code;
    - structured reads (numbered screens, the capability map);
    - the single write path.
  - Everything else stays in scripts that CI also runs.

### Teacher (reviewer and live-class teacher)
- **T1. No review setup on staging.** The reviewer needs a staging teacher login, a demo room and a test student. The
  staging database is a separate database, so this touches no real data.
- **T2. Remote class reality.** N09 and N11 depend on a friend or visitor trying the child's AI. Either build playtest
  mode, or redesign those two lessons for remote, one-child-per-device classes.
- **T3. The teacher's side has to be as good as the benchmark's:** the rail brief, an answers-only key, and notes on
  every slide.
  - Register the new AI02 module for all quality checks. CI forces the registration (`quality-cohorts.mjs:197-208`),
    but it could be registered with exemptions.
  - Concy is now introduced by the teacher, so N01's teacher notes must say when and how.
- **T4. 60 minutes.** The benchmark ran 45-51. AI02 fills 60 with hands-on work and teacher moments, never padding
  (`BENCHMARK-BRIEF.md` R1).

### The child
- **C1. The thread is the point.** My picture AI and Tricky List grow from lesson to lesson. Without cross-lesson carry
  (A1/G4), every lesson starts from a practice AI. That is honest, but it isn't the promise.
- **C2. Privacy in playtest mode.** A classmate draws on another child's AI. Decide what is stored, and whose it is,
  before building it.
- **C3. Honest results.** No AI answer on a slide without a pinned test (pass 2). That holds only if the MCP refuses to
  write a printed answer that no test pins.

### Safety and operations
- **S1. Laptop `.env` files point at production** (`CLAUDE.md` section 4). The MCP's preview must never start the API;
  the offline player doesn't. Anyone who runs `pnpm dev` while testing a lesson writes to production.
- **S2. Money:** pictures (fal.ai) and any AI calls. Give the MCP a spend budget, and an approval before any paid
  generation. If Higgsfield's unlimited mode is confirmed (step 5), pictures stop costing money, and only Suneet's
  art approval remains.
- **S3. Two Claude sessions** (G1-5 and this one) plus two people. Ownership has overlapped already (staging sync). One
  owners list is needed.

## 4. Fix now, before the heavy work (in order)

1. **Safety:**
   - point previews at the staging database (A3);
   - the staging flow rule and the schema check (A4).
2. **Platform first:**
   - lesson ids become lesson data (A1);
   - activities become data on the 5 templates, with a generic board player (P1, A5);
   - cross-lesson carry (C1).
3. **One rule set and one decisions register** (A6).
4. **Decide the MCP's users and surface** (P2). Keep version 1 thin (A8).
5. **The review plan:**
   - the module plan first;
   - an AI pre-check;
   - batches, with comments on slides (P3, step 3).
6. **The reviewer's setup on staging** (T1). **A decision on playtest mode** (T2, C2).

PRs #183 (staging = production) and #184 (browser tests) are unaffected. Both are prerequisites for the fixes above.

## 5. The independent reviewer's findings

Pending. The independent reviewer is still reading the plan and the code; its findings will be added here,
marked where they differ from sections 1-4.
