# Lesson Studio: D-1 design (draft for review)

**Status: DRAFT, for review.** Not ready to build. Reviewers: the G1-5 session first, against `AUTHORING-RULES.md`,
`BENCHMARK-BRIEF.md` and `CONTEXT.md`. Then Suneet decides. Nothing in D-2, D-3 or D-4 starts until the design is
approved, and no K1, K2 or K3 pull request opens until its plan (section 12) has been shown to the lead.

**The mocks:** `docs/design/studio/index.html`. Open it in a browser from a checkout of the repo. It is static HTML with no
backend and no build step, and it loads real pictures and the logo from `client/public/`. The dark "Mock screens" button
at the bottom left jumps to any of the 27 screens; it is a tool for reviewing, not part of the design. Content is the real AI02 module (`curriculum-data.js` is generated from the
`docs/curriculum-v2/` rows) and one lesson drafted far enough to show every stage: **AI02-N02 "Teach your own AI"**, id
`ai02-n02-teach-your-own-ai`.

Mocked and checked at 1470x695 (Suneet's laptop) and 1194x834 (tablet), and spot-checked at 1920x907. No script errors
and no sideways scroll at any of the three.

**Inputs this answers to:** `DESIGN-FIRST.md` (the brief), `PLAN.md` sections 5 and 6 (stages and screens), `FEEDBACK.md`
items 1-8, `BENCHMARK-BRIEF.md` sections 1-8, `REVIEW-TEACH-BACK.md` rounds 1-3, `TEACH-BACK.md` section 5.

`docs/platform-foundations/STATUS.md` is stale for this work: it says "Last updated: 2026-08-09" (line 7) and does not
mention the Studio. It is noted here and deliberately not edited.

---

## 0. Round 2: the Studio looks like the rest of the app

**Suneet's feedback (2026-12-03):** the first mocks were cluttered, showed too much up front and were not in the app's
style. He is right on all three counts, and the cause was structural, not cosmetic. Round 1 stacked three layers of
chrome (the top nav, a second Studio bar, a 12-item side nav), put two dense tables side by side, and gave almost every
cell a colored chip. The app does none of that.

Round 2 rebuilds every screen from the app's own pages, read from the code and rendered locally:

| The app does this | Where | The Studio now does the same |
| --- | --- | --- |
| One top nav, centered pills, the active one in the mauve-to-pink gradient | `TopNav.tsx:181-193`, `index.css:346-358` | A "Studio" pill in the same nav, only for Studio members on staging; no second bar, no side nav |
| One centered column (`max-w-5xl`), a 24px title, one 13px line under it | `RoomsListPage.tsx:91-104` | Every page |
| At most one gradient button, top right | `RoomsListPage.tsx:107-116` | One primary action per page ("+ New lesson", "Review boards", "Approve board") |
| A segmented pill control for the page's views | `RoomsListPage.tsx:121-128` | Grade bands, module views, lesson views, Child or Teacher |
| Three stat tiles with a colored dot | `RoomsListPage.tsx:131-136` | Home, module and import only |
| Cards: an icon tile, one small-caps status line, a title, one quiet meta line with one link | `RoomsListPage.tsx:335-390` | Modules, lessons, inbox, findings, templates, rules |
| List on the left, the chosen item live on the right | `RoomDetailPage.tsx` (students and "Live workspace") | The lesson page: steps on the left, the step as the child or the teacher sees it on the right |

**Details on demand.** What is not needed first opens only when asked: the 14 stages (a drawer behind "All stages"), the
in-Studio chat (a drawer), the Claude Code session (a drawer from History), K1 to K3 (a drawer from one quiet line), new
and edit (dialogs), and the 19 passing checks (one line, "Show all").

**Departures from `PLAN.md` section 6, for review:**
- **No pipeline matrix.** With one module in progress, an 11 by 14 grid is noise. Each lesson card shows its stage and a
  progress bar; the module page counts what is in review, drafting and blocked; "All stages" lists the 14 for one lesson.
  A cross-module board can come back when several modules are in flight.
- **The lesson page is built around steps, not ten stage tabs.** An author thinks "step 7", not "the Learning stage".
  The stage is shown as a status and a progress bar; the page has four tabs (Steps, Pictures, Checks, History).
- **No "where it lives" screen.** The recommendation is argued in section 2; the mock simply shows the Studio pill in
  the app's nav.
- **The rules, findings and decisions moved** into the Library and the "Waiting for you" inbox instead of pages of their
  own.

---

## 1. The answers, on one page

| DESIGN-FIRST asks | This design says | Mock |
| --- | --- | --- |
| Where it lives | Inside ClassLab at `/studio`, in the staging build only, reached from a "Studio" pill in the top nav that only Studio members see. Fenced twice: a build flag and a server flag (`STUDIO_ENABLED`) that fails closed. | every page's nav |
| End-to-end flow | 14 stages from the curriculum row to Prod. Every stage has an owner and an approver; the AI only drafts. | `#/lesson/stages`, `#/module` |
| The screens | Every screen in `PLAN.md` section 6, with the departures listed in section 0. | all |
| Live preview | The real player, templates and rail, fed the draft: Child or Teacher on every step, three window sizes in the board studio. | `#/lesson`, `#/lesson/teacher`, `#/board` |
| AI drafts vs person approves | Table in section 4. The AI never approves, never builds, never merges. | `#/lesson/stages` |
| One lesson outside the pipeline | "New lesson" and "Edit lesson". Three ways to make a change (editors, in-Studio chat with a diff, Claude Code through MCP), one path to children. Edits reopen only the stages they touch. Build the editors first. | `#/new`, `#/new/edit`, `#/lesson/chat`, `#/lesson/mcp` |

---

## 2. Where the Studio lives (recommendation: inside ClassLab)

**Recommend A: inside ClassLab at `/studio`.** Suneet decides.

| | A. Inside ClassLab, `/studio` (recommended) | B. A separate app |
| --- | --- | --- |
| Sign-in | Reuses teacher sign-in and `whoami`; adds a Studio member list | A second login, or Supabase auth wired again |
| Live preview | The real player, templates and rail, fed the draft | A copy of the player that drifts from what children see |
| Deploy risk | The route is compiled only into the staging app; the server answers 404 unless `STUDIO_ENABLED` is set | None to the classroom app, but a second deploy to keep alive |
| Staging only | The staging Vercel project sets the flag; production never has it | Its own project, pointed at staging |
| Cost | One lazy-loaded area; no extra bundle for children | A new package, CI and hosting |

**Why A.** The Studio's main promise is "see it exactly as a child and a teacher will". Only the real player keeps that
promise. A copy in a second app is a constructed artifact, not ground truth (CLAUDE.md, meta-principles).

**How you get in.** A "Studio" pill in the app's own top nav, shown only on the staging build and only to Studio members.
The nav already shows pills by role (Rooms and What's New are hidden from students, `TopNav.tsx:181-191`), and the
member check follows Invites: `SettingsModal.tsx:462` shows Invites when `whoami` reports `canManageInvites`
(`api/migrations/020_invite_managers.sql`). The nav's right side carries a small "Staging" marker on every Studio page.

**Access states** (`#/noaccess`): not signed in (the app's sign-in), signed in but not a member ("Ask Suneet for access",
and no Studio pill), member, admin.

**Risk to name.** Route A puts Studio code in the same repo and the same client bundle graph as the classroom app. The
fences are (1) a build flag so the route is absent from the production bundle, (2) the server flag that fails closed, (3)
every Studio write goes to a PR, never to a lesson file on a deployed branch. D-2 must prove fence 1 with a bundle check
(the production build contains no `/studio` chunk).

---

## 3. The flow: 14 stages, who acts, what approval looks like

Each stage has a status (Not started, Drafting, In review, Changes requested, Approved), an owner, the draft, a comment
thread, a version history and its rules as a checklist (`PLAN.md` section 5). The module page shows each lesson's stage
and progress; "All stages" on a lesson lists the 14 with who approves each; "Waiting for you" (`#/inbox`) collects what
needs a person.

| # | Stage | Level | Who drafts | Who approves | What approval looks like |
| --- | --- | --- | --- | --- | --- |
| 1 | Direction | module | import from `docs/curriculum-v2/` | Suneet | Rows mapped to lessons; shape checks green (`#/import`) |
| 2 | Module brief | module | AI | Suneet | Story, capstone, carry-forward map, variety table (`#/module`) |
| 3 | Lesson plan | lesson | AI | G1-5 review, then Suneet | Six anchors, ingredients, minutes, code step choice |
| 4 | Learning | lesson | AI | G1-5 review, then Suneet | Beat by beat, caps checked |
| 5 | Examples | lesson | AI, pinned on the real engine | reviewer | Examples run on the real engine |
| 6 | Story | lesson | AI | Suneet | 4+ onboarding pictures; no caption states an AI result |
| 7 | Boards | lesson | AI (storyboard, then data) | Suneet, board by board | Storyboard OK, then live preview at three sizes (S7 default: this IS his storyboard OK) |
| 8 | Pictures | lesson | AI plans; generation only after a cost quote | Suneet | Every new picture's quote approved before spend; fit check |
| 9 | Teacher | lesson | AI | reviewer | Teaching line, two points, note per step; key derived |
| 10 | Build | lesson | the Studio (code, not AI) | automatic checks | Lesson files written, every check run, PR opened |
| 11 | QA | lesson | people | reviewer | Played as a child and as a teacher; findings logged |
| 12 | Critique | lesson | outside reviewer | reviewer | No P0 open |
| 13 | Staging | lesson | Build PR to `staging` | Suneet | Played on staging |
| 14 | Prod | lesson | PR to the production branch | Suneet only | Release checks, then he merges |

The board's cells use five marks: done, in review, draft, reopened by an edit, rerun. AI02-N01 is shown blocked at Build
because K1, K2 and K3 are not merged (section 12).

---

## 4. What the AI drafts and what a person approves

| Stage | AI drafts | A person must |
| --- | --- | --- |
| Direction | nothing (import is deterministic) | confirm the row-to-lesson mapping |
| Module brief | story, capstone, carry-forward map, variety table | approve; own the story |
| Lesson plan | steps, anchors, ingredients, minutes | approve the plan and the code step choice |
| Learning | beats, slide text | approve each beat |
| Examples | example sets | approve after they run on the real engine |
| Story | onboarding captions, picture plan | approve; check no caption states an AI result |
| Boards | storyboard, template choice, data | approve the storyboard, then the live board |
| Pictures | picture prompts | approve the cost quote, then each picture |
| Teacher | teaching line, points, notes | approve; the key is derived, never typed |
| Build, QA, Critique, Staging, Prod | nothing | play, log findings, merge (Suneet only) |

The AI never approves a stage, never runs Build, never opens or merges a PR on its own say. In the MCP mock the tool
`open_build_pr` is refused while checks fail (`#/lesson/mcp`).

---

## 5. One lesson, outside the full pipeline (FEEDBACK item 2)

**Buttons** (`#/new`, `#/new/edit`). "New lesson" (from a curriculum row, or blank) on the module page and the home screen. "Edit
lesson" on any built lesson. Editing an approved lesson reopens only the stages the change touches, shown as a strip
before you confirm. Example: change one board, so Boards reopens; Build, QA and Staging rerun; every other stage keeps its
approval.

**Three ways to make the change**, all landing on the same draft:

| Way | Mock | Example on AI02-N02 | Build order |
| --- | --- | --- | --- |
| (a) Stage editors | `#/board`, `#/lesson/teacher` | Edit board b4 "Which squares?" on ChoiceTiles; see it live at three sizes | **First** |
| (b) Chat in the Studio | `#/lesson/chat` | "Step 9's title is too long for the rail." The AI proposes "Think, then Teach" as a visible diff; it reopens Plan and Boards; accept or reject | Second |
| (c) MCP | `#/lesson/mcp` | From Claude Code: `read_lesson`, `propose_change`, `run_checks`. `open_build_pr` refused: a person approves first, and the checks must pass | Third |

**One path to children, whichever way:** draft, checks, a person approves, Build writes the lesson files and opens a PR,
it is played on staging, Suneet merges. No route writes to production.

**Recommendation: build (a) first.** (b) and (c) both call an AI, so both go through the AI gate in CLAUDE.md section 2
(child safety, cost caps, quality eval) and the AI-assist prompts must be retuned for ages 6-8 before either ships. (a)
needs none of that and is what (b) and (c) write into anyway.

---

## 6. The lesson page (`#/lesson`)

Laid out like the Room page. The header holds the title, one line (id, steps, minutes, version) and two actions:
"✨ Change with AI" and the one primary action for the stage the lesson is in ("Review boards"). Under it, four tabs
(Steps, Pictures, Checks · 3 to fix, History) and, on the same row, the stage and its progress with "All stages".

**Steps** lists the 12 steps on the left, one line each: a dot in the rail's color for the step kind, the number, the
title, the minutes, or a red mark when the step needs a fix. The chosen step shows on the right in the real player,
as the **Child** or the **Teacher** sees it. Under it: the step's board (with "Open in board studio"), or in the teacher
view the notes fields and the derived key.

**The plan's rules are checks, not a tab.** They run on every draft and show on the Checks tab:
- **The six anchors** (intro, unplugged, debug, 3-question quiz, 5-question quiz, summary) are required. The quizzes are
  not adjacent.
- **Ingredients, not a template** (D2, accepted). The nine benchmark parts are ingredients. The plan is checked for the
  anchors plus variety, not slot by slot. N02's plan: 6 Learn or Puzzle sections, 6 meaningful puzzles (debug and
  unplugged are not counted).
- **Minutes** 50-60, aiming for 55. Under 50 is a finding.
- **Step titles** 23 characters or fewer (`scripts/step-title-check.mjs:38`). The mock's step 9 is 29 and fails.
- **Beat caps**: at most 5 beats on a step (`LESSON-RULES.md:11`, `:42`). A quiz step is the "Quiz time" card plus 3 or
  5 questions; the card does not count (ANSWERS-CONTEXT-CHECK A2).
- **Code step, per lesson** (S3, default). Short steps in N03, N04, N05; BlockLab required in N08, N10, N11; none
  elsewhere. Where a code step is optional, the checks give the minutes both ways (N02: 55, or 60 with one).
- **Ids** never start with `doodle-`. AI02 ids are `ai02-nNN-<slug>`.

**Learning.** Each step's cards show in the player preview. N02 step 7 "How the machine sees" is a teacher-led slide
with a coded diagram of the child's own drawing on a grid (settled, round 2).

**Story.** The Expo story is stretched across N01-N11: N01 names the Expo, N02 does not show it, the countdown art is
kept for N08-N09. The Pictures tab flags the one N02 picture that breaks this.

**History** shows each change, who made it and when; a change from Claude Code opens its session.

---

## 7. Boards as data, tags, reuse, template requests

**Model.** A board is data on a template (ChoiceTiles, MatchLinks, RevealTiles, RoundChoice, RunStage + Says, and the
others in the Library, `#/library`). Or it is a benchmark board reused exactly as it is.

**Every board carries one tag** (shown on the step as "Reads nothing saved", "Saves to this lesson only" or "Reads this lesson's AI"):
- **stateless**: reads nothing saved (b1 `m8l2-could-it-say`, b2, b4, b5 `m8l2-ready-check` with its fixed prepared
  cards).
- **writes this lesson**: saves the child's work to its own lesson only (b3 `m8l2-make-examples`, through
  `useMyLedger(projectId)`, `DoodleM8L2Activities.tsx:104-114`).
- **reads X from lesson Y**: b6 and b7 read the picture AI from this lesson (N02).

**Reuse rule.** A benchmark board may be reused as it is only if it reads no other lesson's work. Two were refused:
`m8l3-test-mine` reads the AI from `doodle-l2-make-examples` (`m8l3Activities.ts:23`); `m8l5-before/after` reads
`doodle-l4-find-where` (`m8l5Activities.ts:25`).

**For the lead to confirm:** I read b3 as "writes this lesson, reads no other". The store saves a ledger for any lesson id
(`store.ts:1481-1487`) and the server keeps it in `extra` for any id (`play.routes.ts:284`). So work inside one AI02
lesson saves and reloads today without K2. [Likely, not yet played on staging.]

**Board studio** (`#/board`): pick a template, edit its data, see it live at 1470, 1194 and 1920 in three states (start,
wrong, right). The answer is data the key reads.

**New template request** (`#/library/request`): when no template fits, the author files a request instead of hand-building a
one-off. TR-1 "Before-and-after pair" is needed by N02 step 10, N05 and N06. Its data shape names where the AI comes
from and its fallback: `"ai": {"from": "AI02-N02", "fallback": "practice"}`. A picture box is the other L4-L5 candidate.

---

## 8. Teacher notes and the answers-only key (`#/lesson/teacher`, FEEDBACK item 5)

Every step has a teaching line, two points and a teacher note. A step that lacks one is marked in the step list. The key is
**derived, never typed**: quiz answers come from the options' right flags, board answers from the board's data, code
answers from solution blocks. The key shows answers only; the teaching line lives in the teacher notes (K1).

The Child or Teacher switch shows the rail both ways: the child's has no key and no brief; the teacher's has the brief,
then "🗝️ Key", then the steps.

---

## 9. Checks (`#/lesson/checks`)

The tab shows only what needs action: **3 to fix** (each with a link that fixes it: "Fix with AI", "Write it", "Pick
another"), then **waiting on someone else** (K1 to K3 for the module; play checks after staging), then one line for the
**19 passed**, with "Show all". Behind "Show all" sit nine groups, each check **auto** (Build fails on it) or
**reviewer** (a person ticks it):

| Group | Checks | Kind |
| --- | --- | --- |
| Shape | six anchors; quizzes not adjacent; titles 23 or fewer; ingredients and variety; 50-60 minutes; code step choice | auto, variety by reviewer |
| Pictures | 4 onboarding, 4-5 in lesson, 9-10 total; every picture fits its words; new art approved | auto + reviewer |
| Answers | code steps have solution blocks; every board answer is data the key reads; quiz answers derived | auto |
| Teacher | teaching line on every step (fails a Studio lesson that lacks it, K1); two points; teacher note | auto |
| Boards | every board tagged; reused boards read no other lesson | auto |
| Carry | the summary has a labeled fallback; every consumer on the module's carry-forward map has one too (section 10) | auto |
| Copy | no em dashes; US English; no "ClassLab" in child text | auto |
| Wiring | K1, K2, K3 merged (a module blocker, shown as a warning, not this lesson's fault); id is new | auto |
| Play | played as a child and as a teacher; three window sizes | reviewer |

The failing three in the mock: step 9 title is 29 characters; the "try it next" picture shows the Expo too early; step 10
has no teaching line.

---

## 10. Carry-forward and the risk it rests on (`#/module/thread`)

The module page shows, per lesson, what it **produces**, what it **consumes**, and the **labeled fallback** a child sees
if the earlier work is missing. A consumer with no fallback fails a check: the mock's N07 reads the Tricky List with no
fallback ("a child who missed N04 sees nothing").

"Your picture AI" shows only when it is the child's own, made in AI02. Otherwise the screen says "a practice AI".

**Risk note (round 2).** The doodle world is global to the `doodle-` prefix today. A reused bench, board or yard does not
know AI02 exists:
- `isDoodleProject` is a prefix test (`doodleWorld.ts:44-48`) and the lesson order is the `doodle-` ids
  (`doodleWorld.ts:52`).
- The C boards gather every `doodle-` lesson on the device and give any other lesson an empty ledger
  (`DoodleInteractionsC.tsx:28-35`). A reused C board in an AI02 lesson would show the child's benchmark AI, or none.
- The same fold is used by the D boards, record diagrams, bench, world stage and code-step plan
  (`DoodleInteractionsD.tsx:40`, `DoodleRecordDiagrams.tsx:35`, `DoodleBench.tsx:79`, `WorldStage.tsx:70`,
  `AppLabPanel.tsx:234`).
- The teacher peek's sibling query matches only `blip-` and `doodle-` (`api/_routes/rooms.routes.ts:503-511`).

So the mocks show **module-scoped carry-forward as the end state**, and every surface that reads earlier work carries a
**"needs K2"** chip (every "consumes" cell on the module page). Work inside one lesson does not need K2 (section 7).

---

## 11. Live preview, pictures, findings, rules, activity

- **Live preview** (`#/lesson`, `#/board`): the draft in the real player. Child or Teacher on every step; laptop, tablet
  and big screen in the board studio, each at its true shape.
- **Pictures** (`#/lesson/pictures`, `#/library/pictures`): each picture with its slot and words, marked Reused, New
  art (needs your OK, cost shown first; S6 default) or Doesn't match its words.
- **Waiting for you** (`#/inbox`): what needs a person, then findings by severity, then the decisions register.
- **Rules** (`#/library/rules`): 13 rules, each marked "Checked automatically", "A person checks" or both, read from
  `docs/LESSON-RULES.md`. One text for the generator, the checks and people.
- **History** (`#/lesson/history`): every change, who, when. AI and Claude Code changes are labeled as such.

**N11 Expo.** A classmate visitor says what to tap while the teacher plays the child's stand on her shared screen (S4,
D3, closed). No share link, no portfolio requirement. A playtest mode can come later.

---

## 12. Code changes the Studio's first lessons need (plans only)

None of these is built yet. Each plan goes to the lead before its PR opens, and nothing is built before Suneet sees D-1.
Each is its own small PR. Release class in brackets.

### K1. The teaching line moves to the teacher notes; the key shows answers only [B]

**Today.** `teacherKey.teaches` is the one line the key prints and the rail brief reads:
- the rail brief reads `task.teacherKey?.teaches` (`railTeacher.tsx:43-59`, printed at :69);
- `TeacherKeyCard` prints `teaches` (`TeacherKeyCard.tsx:115`), passed from the LabConcepts quiz key
  (`LabConceptsPanel.tsx:167,190`), the BlockLab keys (`PyBlockLab.tsx:406,425`, `WebBlockLab.tsx:341,358`), the App Lab
  key (`AppLabPanel.tsx:295`) and `preview-key.tsx:99`;
- `teacher-key-check.mjs` counts `teaches` as a key (:62) and checks its length and dashes (:135-147).

**Plan.**
1. Add an optional teacher-notes field for the one teaching line on a step (schema, next to `teacherNote` and
   `teacherPoints`, `schema.ts:2144-2155`).
2. The rail brief reads the new field first and falls back to `teacherKey.teaches`, so the benchmark and every live
   lesson look the same.
3. The key cards stop printing `teaches`. They show answers only.
4. `teacher-key-check.mjs` requires the new line on every Studio lesson step and fails a Studio lesson that lacks it.
   Live lessons keep today's rules.

**Proof.** The existing teacher-key tests pass; a new test shows the brief reads the new field first; the key renders
with no teaching line; `pnpm validate:lessons` green.

### K2. Module-scoped continuity, client and server [C: touches `api/`]

**Today.** See section 10: the world is folded from every `doodle-` row on the device, and the teacher peek fetches
`doodle-%` rows.

**Plan.**
1. Resolve "this module's lessons" from the lesson's module, not from the `doodle-` prefix. AI02 ids carry their
   module (`ai02-`). The benchmark keeps resolving exactly as today.
2. Client: the fold, Tricky List, bench, C and D boards, record diagrams, code-step plan and teacher peek take the module
   key. An AI02 lesson folds only AI02 rows.
3. Server: the sibling query in `rooms.routes.ts` takes the same module key (today `/^(blip|doodle)-/` and
   `.like("project_id", "doodle-%")`, :503-511).
4. Reuse the `blipCarry` pattern (per-session sibling rows). **No new storage**: work is already saved per student
   (S8 closed).
5. When the child has no AI made in this module, show a practice AI labeled "practice". When they have one, show it,
   attributed as theirs. An earlier lesson the teacher never unlocked has no saved work, because a paid student's save
   is refused with `403 lesson_locked` (`play.routes.ts:187-190`, found by the lead, round 3 addendum). K2 treats it as
   "not done": the labeled practice AI, never an error.
6. Additive. Benchmark behavior is unchanged. Lands before AI02-N01 reaches staging.

**Acceptance test (round 2).** On a device that holds benchmark and legacy work, an AI02 lesson that needs the child's AI
shows no benchmark or legacy AI. It shows a practice AI labeled "practice" until the child makes one in AI02, then that
AI, attributed. The teacher peek shows the same.

**Release.** It touches `api/`, so the release-verification protocol applies
(`.claude/skills/release-verification/SKILL.md`). Static green is not shipped working. Before merge: a green
`node scripts/verify-release.mjs <preview-url>` against the Vercel preview. After merge: the same against the deployed
app. Plus a test covering the change, an adversarial review and a written rollback (revert the merge commit).

**Open for the lead.** Whether the server should read the module key from the lesson id prefix or from a module field
sent by the client. I lean to the id prefix, as it cannot be spoofed into another module's rows and needs no new request
field. [Guessing on which the lead prefers.]

### K3. The standard look and held rewards become lesson-file fields [B]

**Today.** Three id lists decide how a lesson looks and behaves:
- `STANDARD_SIZE_LESSONS` (`standardSizes.ts:5-15`): the type scale, the "getting ready" cover and the Concy avatar.
  Read at `RoboOnboardingOverlay.tsx:220`, `SproutSidebar.tsx:289`, `ChatPanel.tsx:47`, `ConceptBeats.tsx:707`,
  `ProjectWorkspacePage.tsx:3526`.
- `HELD_REWARD_LESSONS` (`doodleWorld.ts:24`, read at :37): reward toasts held for teacher holds.
- `getOnboarding` matches ids one by one (`onboarding.ts:416-423`).

**Plan.** Lesson-file fields (for example `look: "standard"` and `rewards: "held"`) replace the two lists; the helpers
read the field first and keep the lists for the five benchmark lessons, so nothing live changes. Onboarding is
registered from the lesson file, not by id. One wrinkle: held rewards are decided "from the route id alone, so it holds
before the lesson JSON has loaded" (`doodleWorld.ts:27-28`). The field must be readable before the lesson loads (from
the project index) or the hold flickers. Lands with K1, before the first pilot lesson reaches staging.

---

## 13. Decisions register (`#/inbox/decisions`)

| # | Decision | Status |
| --- | --- | --- |
| S1 | School Excellence modules with maths content stay in scope | Default: yes |
| S2 | AI02 replaces the live module after the pilot | Decide after the pilot |
| S3 | Code steps beyond N08, N10, N11 | Default: short in N03, N04, N05 |
| S4 | Expo visitors | **Closed:** teacher's shared screen (N09, N11 rows) |
| S5 | Individual checks recorded per child | Default: played only |
| S6 | AI02 art budget | Default: reuse where words match; ask first |
| S7 | Studio approve = Suneet's storyboard OK | Default: yes |
| S8 | New server storage for AI02 work | **Closed:** no, already saved per student; K2 reads it |
| D1 | Continuity is module-scoped (K2 before N01) | **Closed:** accepted, round 3 |
| D2 | Ingredients, not a nine-slot template | **Closed:** accepted, round 3 |
| D3 | No portfolio share link | **Closed:** accepted, round 3 |

The defaults do not block D-1. Suneet can change any of them.

---

## 14. FEEDBACK.md items

| # | Item | Where this design answers it |
| --- | --- | --- |
| 1 | Design the UI first; inside ClassLab or separate | This document and the mocks; section 2 recommends inside |
| 2 | One lesson outside the pipeline | Section 5; `#/new`, `#/new/edit`, `#/lesson/chat`, `#/lesson/mcp` |
| 3 | The builder knows ClassLab completely | `TEACH-BACK.md` (reconciled, round 3) |
| 4 | Every module from scratch; L1-L5 as benchmark; reuse where it fits | Sections 6, 7, 10; refused boards; picture reuse |
| 5 | Key shows answers only; guidance in teacher notes | Section 8; K1 |
| 6 | Coding only, no maths | The home screen lists coding modules only; S1 is the one open edge |
| 7 | 50-60 minutes | Section 6 checks (aim 55) |
| 8 | Cluttered, not our style; details only when needed | Section 0: every screen rebuilt from the app's own pages |

The items stay "Open" in `FEEDBACK.md` until the PR that settles each one. This draft does not mark them done.

---

## 15. Mock index

| Screen | Route |
| --- | --- |
| Studio home (grade bands, modules) | `#/home`, `#/home/jc` |
| Import curriculum | `#/import` |
| Waiting for you, findings, decisions | `#/inbox`, `#/inbox/findings`, `#/inbox/decisions` |
| Module: lessons, story thread, brief | `#/module`, `#/module/thread`, `#/module/brief` |
| Before staging (K1, K2, K3) | `#/module/lessons/wiring` |
| New lesson, Edit lesson | `#/new`, `#/new/edit` |
| Lesson: steps, child view (any step: `#/lesson/s/<n>`) | `#/lesson` |
| Lesson: teacher view and notes | `#/lesson/teacher` |
| All 14 stages | `#/lesson/stages` |
| Change with AI (diff) | `#/lesson/chat` |
| Change from Claude Code (MCP) | `#/lesson/mcp` |
| Lesson: pictures, checks, history | `#/lesson/pictures`, `#/lesson/checks`, `#/lesson/history` |
| Board studio (states and sizes) | `#/board`, `#/board/wrong/1194` |
| Library: templates, request, pictures, rules | `#/library`, `#/library/request`, `#/library/pictures`, `#/library/rules` |
| Not a Studio member | `#/noaccess` |

Files: `index.html`, `studio.css` (the app's Latte tokens and page patterns; the player's own "Aurora" tokens for the
previews), `studio.js` (shell, home, inbox, module, library), `studio-lesson.js` (lesson page, drawers, board studio,
new and edit), `curriculum-data.js`, `studio-data.js`.

---

## 16. Confidence and blind spots

**Verified** (file and line cited above, or Playwright run): the id-keyed continuity and its call sites; the server
sibling query; the three id lists K3 replaces; the K1 readers of `teaches`; the 23-character title cap; reuse refusals
for `m8l3-test-mine` and `m8l5-before/after`; the store and server saving a ledger for any id; the mocks render without
errors and without sideways scroll at the three sizes. Round 2's patterns come from the app's code (cited in section 0)
and from the real Rooms, Room, Projects, Concepts and What's New pages, rendered locally with the client only: no
`.env` files exist in this container and every `/api` call was stubbed, so no production data was touched.

**Inferred** (believed, not checked end to end): that an AI02 lesson's own-lesson work reloads on staging without K2 (code
read, not played); that a build flag can keep `/studio` out of the production bundle (D-2 must prove it); that the
`blipCarry` pattern stretches to a module key without new storage.

**Guessing** (needs an OK): the exact field names in K1 and K3; the K2 module key source (id prefix vs field); the
Studio member list table (D-2).

**Blind spots.** The mocks draw the app's style in plain HTML; they are not the app's React components. D-4 must
build the Studio from those components (the same TopNav, pills, stat tiles and cards), not copy this CSS. The mocks are static: no real drag, no real board run, no real cost numbers. The N02 lesson content is a
draft to show the tool, not an approved lesson. Its pictures and boards are proposals for review, not decisions.
