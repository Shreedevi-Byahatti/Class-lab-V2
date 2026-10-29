# Module 7 Batch 1 (L2-L4): build plan against the Lesson 1 template

Written 2026-10-27 on `agent/qm-l1-slice` at `32d87f5`. **Step 0 only: nothing below is built yet.** It waits
for Suneet's answers to §5.

**Sources, in order of authority for this batch:**
1. `CLAUDE.md`.
2. Suneet's brief for this batch (no mascot; teacher notes in code, never on screen; a coded figure in every
   teaching step; 1:1, so "partner" = teacher; lesson ids kept).
3. The **built** Lesson 1 = the template: `agent-l1-full-command.json`, `agent-l1-slides.ts`,
   `lib/agent/quizMasterLab.ts`, `components/workspace/AgentLabPanel.tsx`, `reference-l1.md`.
4. `redesign-quiz-master.md` v2.1 Part B (signed off 2026-10-08): **what** each lesson teaches.
5. `update-plan.md` §4-§6: process and Definition of Done.
6. `module-7-lessons.md`: superseded outline, used for nothing (see §4, conflict 1).

**Slots (ids kept, content replaced):** L2 = `agent-l2-structure` holds "Who Is Quiz Master For?"; L3 =
`agent-l3-prompt-is-code` holds "Make It Game-Ready"; L4 = `agent-l4-give-it-hands` holds "Your Prompt Is the
Recipe". Every task id and file name is new (update-plan §4: old `codeBuffers` must not restore into new steps).

---

## 1. What "the Lesson 1 template" actually is (verified)

The built L1 is **not** the redesign's L1. It is "Ask It, Then Check It", 9 steps, offline (recorded replies
only), one Science excerpt, a Check Log. What a new lesson can reuse without touching shared code:

| Template piece | Where | Reusable by L2-L4 as is? |
|---|---|---|
| Step shapes: `story`, `guided`, `practice`, `unplugged`, `checkpoint`, `debug`, `celebrate`, with paged `theory.beats` | `agent-l1-full-command.json` | **Yes** |
| Painted opener as a `story` beat (`image`, `imageFit: contain`, `caption`, `say`) | L1 `is-it-true`, `what-we-learned` | **Yes**, with labelled placeholder art |
| Onboarding slides + chips | `agent-l1-slides.ts` | **Yes**, one new `agent-lN-slides.ts` per lesson (needs wiring, see §3) |
| Coded figures, registered by key | `components/concepts/QuizMasterDiagrams.tsx` (`qm-*`) | **Yes, by adding keys.** Existing keys untouched |
| Static gates: `require_call`, `require_construct`, `require_except` (bare `except:` fails), `require_collection_min`, `files_exist`, `stdout_*` | `lib/validatorOps.ts` | **Yes**: every gate in this plan uses an existing op |
| Carry a file between lessons: `carryFiles` | `schema.ts:2197` | **Yes** (Python path) |
| Card lab: a card picks a recording; an edited question is refused (`precheckFor`) | `quizMasterLab.ts` `LABS`, `agentPanel: "request"` | **Yes, by adding a `LABS` entry** (data, not behaviour) |
| `agentPanel: "repeat"` (predict, then 3 calls) | `AgentLabPanel.tsx:308-337` | **No.** Its words are fixed to L1 ("three", "the same") |
| `agentPanel: "check"` (claim vs excerpt) | `AgentCheckWorkspace` | Not needed in L2-L4 |
| Finish refused while steps are open; AI help off; local chat; console cleared per step | `ProjectWorkspacePage.tsx:2126`, `:2595`, `:1762`, all keyed on `labFor(projectId)` | **Only for a lesson with a card lab.** L2 has no AI calls, so no lab (§3, problem T2) |
| Recap built from saved evidence | `composeRecap` + `qm-l1-recap` | Pattern reusable; the function is L1-specific (task ids hard-coded) |
| Quiz preview in the rail, Mistake Log, chapter picker, "Use the ready-made Quiz Master" | redesign Part A / Part C 7-9 | **Do not exist.** Phase 3 said build them before the pilot; they were not built |

---

## 2. Lesson by lesson

Format per step: `# · title · L1 shape reused · what the child does · gate (reads) · figure`.
"Static" = a validator op on the code; "check run" = the same code on the recorded reply.

### L2 · `agent-l2-structure` · "Who Is Quiz Master For?" (45 min, 7 steps, no AI calls)

Idea (redesign Part B): before you build, find out what the person actually needs. New word: none.

| # | Step | L1 shape | Child does | Gate (reads) | Coded figure |
|---|---|---|---|---|---|
| 1 | Whose hour? | `story` (= `meet-quiz-master`) + painted opener | Reads Mrs. Iyer's Thursday problem | Seen | `qm-whose-hour`: Thursday evening timeline, one hour block marked "quiz" |
| 2 | Guess first | `unplugged` (= `two-answers-paper`) | On paper: guesses how many questions, how hard, what she never wants | Seen (paper is not gradable) | `qm-guess-sheet`: three blank guess boxes |
| 3 | Ask Mrs. Iyer | `story` beats, one per question | Pages through 4 questions; each reveals her scripted answer. The surprise: "Start with one easy question, or the weak students give up" | Seen | `qm-guess-vs-answer`: guess column (blank, theirs) vs her answers. Shown **after** the 4 answers, so it doesn't spoil the surprise |
| 4 | Quiz Master's rules | `guided` (= `first-request` without AI) | Edits a `rules` dict (`size`, `level`, `first_question`, ...), adds one key of their own, `json.dump`s it to `quiz_master.json` | Static: `require_collection_min:rules,N+1` + `files_exist:quiz_master.json` + `stdout_contains_all` on the read-back | `qm-answers-to-rules`: her answer → one rule → one JSON key |
| 5 | Not doing | `practice` (= `ask-again`, `seedFromTask`) | Adds `wont_do`: 2 of the 5 listed cards, each with a one-line reason | Static: `require_collection_min:wont_do,2` + read-back printed | `qm-do-vs-wont`: two columns, "does alone" / "won't do" |
| 6 | Quick check | `checkpoint` (= `request-check`) | 2 questions from Part B, 3 options each, one real misconception, own feedback per option | Answered | Question beats (L1 has none on its checkpoints either) |
| 7 | Quiz Master has a job | `celebrate` (= `what-we-learned`) | Their rules card + optional home interview line | Seen | `qm-l2-recap`: the rules card drawn from their saved `quiz_master.json`, "Not done yet" when absent |

- **Teacher moments (on screen, one line):** S3 "Your teacher can read Mrs. Iyer's answers aloud."
- **Teacher notes (in code only, §3 T4):** S3 "Let them ask in their own words first; the answers are on screen."
  Home: "Optional: ask a real teacher or a friend the same 4 questions."
- **Hands-on:** S2-S5. Typing: the own rule + 2 reasons = 3 free-text fields (limit ~4).
- **Difference from redesign:** "one tap each" turns into editing a dict, because no tap-to-rule panel exists.
  The code is Module 3-6 level (dict, `json.dump`).

### L3 · `agent-l3-prompt-is-code` · "Make It Game-Ready" (45 min, 6 steps)

Idea: AI talks in sentences; the game needs exact data, so ask for a shape and check it. New word: none.

| # | Step | L1 shape | Child does | Gate (reads) | Coded figure |
|---|---|---|---|---|---|
| 1 | A paragraph can't be a button | `story` + painted opener | Reads "the game showed one long paragraph" | Seen | `qm-paragraph-vs-card`: a text blob vs a card with a question and 4 buttons |
| 2 | Ask for JSON | `guided` + `agentPanel: "request"` (one card) | Runs `raw = await ai.ask(...)` "as JSON", then `json.loads(raw)`. **It crashes** | Static: `require_call:ask && require_call:loads`; check run: the wrapped reply raises `JSONDecodeError` (stderr) | `qm-json-shape`: `question` / `options` / `answer` labelled. **No wrapped reply on any figure before this Run** |
| 3 | Rescue it | `debug` (= `request-never-left`) | `try: json.loads(raw)` / `except json.JSONDecodeError:` then slice from the first `{` to the last `}`. Prints the card as text: question + A-D | Static: `require_except:JSONDecodeError` (bare `except:` fails with its reason) + `require_construct:try`; check run: `stdout_contains_all` on the question and 4 options | `qm-find-the-braces`: the real recorded reply, braces highlighted (shown **in this step**, after the crash) |
| 4 | Is the answer an option? | `practice` + `agentPanel: "request"` | Loops 5 asks; prints `Checked ✅` / `Answer not in the options ❌` using `answer in options` | Static: `require_construct:for` + `stdout_regex` for 5 verdict lines; check run: one recorded reply has the answer missing, so a ❌ must print | `qm-answer-in-options`: 4 options, the answer slot matched or not |
| 5 | Quick check | `checkpoint` | 2 Part B questions, 3 options each | Answered | — |
| 6 | Playable | `celebrate` | Their card and the ❌ they caught | Seen | `qm-l3-recap` from saved runs, "Not done yet" when absent |

- **Teacher notes (code only):** S2 "Don't fix it for them; ask which character it tripped on."
- **Recordings:** none exist for Quiz Master JSON (the old `agent-l2-prose-wrapped` is a chore, not a quiz). I can
  only write **development fixtures**, labelled, in `devFixtures.ts`. A production build blocks the step
  ("practice not ready"), and `lab-release-check` fails if the lesson is `published` (§5 Q2).
- **Difference from redesign:** the "4 tappable buttons" card and the Mistake Log entry do not exist (§3 T1, T3).
  The card is printed as text; the ❌ is a printed line plus a saved run.

### L4 · `agent-l4-give-it-hands` · "Your Prompt Is the Recipe" (45 min, 6 steps)

Idea: how I ask changes what I get, one rule at a time. New word: none.

| # | Step | L1 shape | Child does | Gate (reads) | Coded figure |
|---|---|---|---|---|---|
| 1 | The recipe | `story` + painted opener (dhaba order) | Reads "too easy, too wordy, answer inside the question" | Seen | `qm-vague-vs-exact`: "something to eat" vs an exact order |
| 2 | One rule at a time | `guided` + `agentPanel: "request"` with **prompt cards** v0-v4 | Starts from `"Write a quiz question."`; picks the next card, which adds one rule (Class 7 level · 4 options · one correct · under 20 words · no answer in the question); runs each. Their L2 `quiz_master.json` is printed beside it for comparison | Static: `require_call:ask`; milestone: at least 3 distinct prompt cards run, the last meets every rule (check run on the recorded reply) | `qm-one-rule-a-time`: a row of cards, each one rule longer |
| 3 | A second pair of eyes | `unplugged` (teacher) + a short `practice` | The teacher gives 3 notes (shape? unsure? never?); the child types them into `notes = [...]` | Static: `require_collection_min:notes,3` | `qm-three-notes`: the 3 questions as sticky notes |
| 4 | Fix one | `practice` + `agentPanel: "request"` | Picks the note card that matches one note ("if unsure, say so" / "reply as JSON" / "never put the answer in the question"); runs | A note card run after S2's last card | `qm-before-after`: first card vs latest card |
| 5 | Quick check | `checkpoint` | 2 Part B questions, 3 options each | Answered | — |
| 6 | Sharper | `celebrate` | First and latest cards side by side | Seen | `qm-l4-recap` from saved runs |

- **Teacher notes (code only):** S3 "Give real notes on their prompt, kind and specific; one about what it does
  when it doesn't know."
- **Recordings:** 5 rule cards + 3 note cards = 8 prompts, dev fixtures only (§5 Q2).
- **Difference from redesign:** offline, the child cannot write a free prompt (the precheck refuses any prompt
  without a recording). Rules come in a **fixed order**, so "which rules to add" becomes "how far to go, and which
  note to act on". "Your rules from lesson 2" can be shown, not used to build the prompt (§4, conflict 5).

---

## 3. Template problems (each is Suneet's decision; none is patched lesson by lesson)

- **T1. No quiz preview.** Redesign's visible thread (L3's "4 option buttons", L4's card row) has nowhere to
  render. L1's rail shows the lab panel and the console only. Without it, L3's payoff ("a question they can play")
  is a printed card.
- **T2. The template's lesson behaviour is keyed to having a card lab.** Finish-refused-while-open, "AI help is off",
  local LabChat, console reset per step all hang off `labFor(projectId)` (`ProjectWorkspacePage.tsx:2126`,
  `:2595`, `:1762`). L2 has no AI calls, so no lab. Registering a lab with no cards breaks `lab-release-check`
  ("could not read the lab configs"). As is, **L2 would get live LabChat and a Finish that ships with open
  steps.**
- **T3. No Mistake Log.** L1 has a Check Log (`checks`, claim verdicts). L3 and L4 log mistakes ("answer not in the
  options", "gives the answer away"). Options: a printed line + saved run (my default), or a Mistake Log component.
- **T4. Teacher notes render.** L1 uses beat `teacherNote`, which the Tips tab shows to a teacher
  (`ProjectWorkspacePage.tsx:3284`, gated on `focusTeacherAllowed`). On a shared screen the child sees it.
  `teacherNotesHidden` does not exist, and task keys are strict (`schema.ts:1799`). My default for L2-L4: **no
  `teacherNote` at all**; notes live in `client/src/data/projects/agent-l{2,3,4}-teacher-notes.ts`, imported by a
  test only (the test asserts no component imports them). L1 keeps its `teacherNote`s (template).
- **T5. `repeat` panel words are L1's.** "three", "the same" are fixed strings (`AgentLabPanel.tsx:308-337`). L3 S4
  (5 runs) cannot use it, so L3 S4 uses `request` with a loop and no prediction.
- **T6. `composeRecap` and the onboarding slides are wired to L1 ids.** Recaps for L2-L4 need new figure code
  (additive). Slides are looked up by id in `client/src/data/projects/onboarding.ts:413`
  (`if (projectId === "agent-l1-full-command") return AGENT_L1;`); L2-L4 each add one `Onboarding` const and one
  line there (additive).

**Shared files the build would touch (additive only):** `quizMasterLab.ts` (`LABS` entries for L3, L4),
`devFixtures.ts` (labelled fixtures), `QuizMasterDiagrams.tsx` (new `qm-*` keys), `onboarding.ts` (3 lookup lines), `proofs/` (four-ways programs),
`public/demo/qm/` (placeholder art). **Not touched:** `index.json`, `registry.tsx`, `store.ts`, `schema.ts`, `api/`,
migrations, other modules.

---

## 4. Where the docs disagree, and which one I follow

1. **`module-7-lessons.md` vs the redesign.** The outline has L2 "Text Is Not Data" + Agent Card, L3 "The Prompt
   Is Source Code", L4 "Give It Hands". The redesign has L2 interview, L3 JSON, L4 prompts. **Follow the
   redesign:** it is signed off (2026-10-08), and `update-plan.md` §0 makes Part B the single source of truth. The id
   names (`structure`, `prompt-is-code`, `give-it-hands`) no longer describe their content; kept by decision 9.
2. **Redesign L1 vs built L1.** Redesign: 7 steps, live, chapter picker, Mistake Log, quiz preview. Built: 9
   steps, recorded only, one Science excerpt, Check Log. **Follow the built L1 for shapes** (your brief: it is the
   template); follow the redesign for what L2-L4 teach. Consequence: T1, T3.
3. **Teacher notes.** Redesign + update-plan: `teacherNotesHidden`, never rendered. Built L1: rendered
   `teacherNote`. **Follow the brief** ("stored in code, never shown"): sidecar TS file (T4).
4. **Live AI.** Redesign decision 1: every call live. Brief + built L1: no keys, recordings and labelled fixtures.
   **Follow the brief.** Hardest hit: L4, whose idea is "your prompt changes the reply".
5. **L4's callback.** Redesign: "Your rules from lesson 2 are waiting in `quiz_master.json`" and the prompt is
   built from them. Offline, a prompt built from a child's own file never matches a recording, and the precheck
   (correctly) refuses it. **Follow the honesty rule** (reference-l1 rule 2, `precheckFor`): L2's file is shown,
   prompt cards are fixed.
6. **Chapters.** Redesign: three chapters, the L2 surprise "fixed per chapter". Only one Science excerpt exists (Q4
   open). **Follow L1:** Science, Nutrition in Plants, `SCIENCE_EXCERPT_V1`.
7. **Recordings.** update-plan Phase 4: fresh recordings per batch, on staging. Impossible here. **Fixtures,
   labelled**, never in the shipping registry.
8. **The brief vs the tree.** The brief says `validate:lessons` fails on purpose at `lab-release-check`. On `32d87f5`
   it passes: `✓ lab release: 1 card lab(s), every card recording ships` (the L1 recordings shipped in that wip
   commit). `reference-l1.md` also says "no Git commit was performed", which `32d87f5` made untrue.
9. **"Partner".** L4 S3 is a teacher moment (1:1). L2's interview is scripted on screen; the home interview is
   optional.

---

## 5. Questions for Suneet

- **Q1 (T2).** L2 has no AI calls. Should it get the Quiz Master lesson behaviour (Finish refused while open, local
  help, no live chat)? That needs `labFor` and `lab-release-check` to accept a lab without cards: a template change.
  Without it, L2 behaves like an ordinary codeLab lesson.
- **Q2 (recordings).** L3 and L4 can only run on dev fixtures. Ship them as `status: "draft"` until real recordings
  exist (keeps `lab-release-check` honest and green), or keep `published` and accept a new, deliberate
  `lab-release-check` failure like L1 had?
- **Q3 (T1, T3).** Accept a printed card and a printed ❌ for L3/L4 in this batch, or build the quiz preview and
  Mistake Log first (Phase 3 work)?
- **Q4 (T4).** Teacher notes in a sidecar `.ts` file for L2-L4: OK? And should L1's rendered `teacherNote`s move
  there too (template change)?
- **Q5 (L4).** Fixed rule order offline, so the choice is "how far" and "which note": acceptable until live AI?
- **Q6 (art).** Painted openers: placeholder SVGs labelled "PLACEHOLDER", like L1's `.svg` drafts. OK?

## 6. Build order after approval

One commit per lesson: L2, then L3, then L4. Each commit: lesson JSON, slides, teacher-notes file, figures, lab
entry (L3/L4), fixtures (L3/L4), four-ways proofs, tests. Gates before each push: `pnpm install`, `pnpm typecheck`,
`pnpm build`, `pnpm validate:lessons`, `pnpm --filter client exec vitest run src/lib/agent`.
