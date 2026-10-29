# Teacher live preview: the teacher never sees a blank screen (plan)

2026-10-29, G6-8 AI Studio session. Status: **PLAN, nothing built.** Branch `agent/teacher-preview` (from production
`3adc1b8a`).

**Scope (Suneet, 2026-10-29): coding labs only** (blocks, code, the AI Studio labs). Maths boards are simulations and are left as they are.

**The goal (Suneet, 2026-10-29):** whatever a child is doing, in any lab format (BlockLab, a Python file, a board,
a drawing, a slide, a quiz), the teacher who clicks that child's avatar sees what the child is doing, live. Never a
blank box, never "not available".

---

## 1. How it works today (read from the code, then played on staging)

- The student avatars in the top bar (`RoomAvatarStrip.tsx`) open the side panel (`PeekPanel.tsx`).
- It loads the child's saved state once (`GET /api/rooms/:id/students/:studentId`), then updates live through
  Supabase realtime on `student_progress`.
- Every change the child makes is saved about half a second later as one row holding **the child's whole saved
  state** (`extra`), so it reaches the teacher at once. Quiz answers arrive live as events.
- The panel decides what to draw in this order (`PeekPanel.tsx:357-384`):
  1. a quiz check step shows the child's answers;
  2. any doodle lesson shows the doodle panel;
  3. any code lesson shows **"Live workspace preview isn't available for this lesson"**;
  4. everything else shows the **Blockly mirror**.

### Measured on staging (a paid test student did real work, then I looked as the teacher)

| Lab format | What the child did | What the teacher saw | Why |
|---|---|---|---|
| **BlockLab** (World Cup, demo) | Placed "when green flag clicked → shoot!", pressed Run | **Blank dark box** | The mirror only loads 3 of the 9 block sets. World Cup blocks fail with "Invalid block definition for type: shootout_shoot" (caught, logged, nothing drawn). Archery, web, Python and world blocks fail the same way. **This is live on production for the demo lessons** |
| **Python file** (Hero Comic, demo) | Opened `first-code.py`, added a line, ran it, got output | **"Live workspace preview isn't available"** | The code IS saved (`codeBuffers`, 6 files); the panel just doesn't show it. The console output is never saved |
| **Story / Learn slide** (Doodle, Bridge) | On step 1 | Doodle panel / "No blocks placed yet" | Slide position isn't saved; the panel has no slide view |

### By lesson type (63 lessons; inventory from the code)

| Type | Lessons | What the teacher sees today | Is the child's work saved? |
|---|---|---|---|
| Blockly stages (maze, sink, workshop) | 11 | ✅ blocks | ✅ |
| Blockly stages (shootout, archery) | 2 demo | ❌ blank (block sets not loaded) | ✅ |
| Doodle bench, world | 10 paid | ✅ doodle panel (cards, trays, trials) | ✅ ledger (pen strokes in progress: no) |
| My Hatch boards (blip) | 9 paid | ❌ "No blocks placed yet" | ✅ `hatch` ledger |
| Maths boards (pizza, candy, tower, bridge, coord, probability, linear) | 8 demo | ❌ "No blocks placed yet" | ❌ only "won / done"; the board is component state |
| Python code (pages + editor) | 12 | ❌ "not available" | ✅ code; ❌ console output |
| Python + recorded AI (Quiz Master) | 9 paid | ❌ "not available" | ✅ code; Quiz Master boards ✅ `agentLab` (on `agent/qm-l1-slice` only) |
| Web blocks (Planner), Python blocks (Times-Table) | 2 demo | ❌ "not available", though the blocks ARE saved | ✅ blocks; ❌ phone preview, input sheet |
| Story / Learn / concept slides | 39 lessons have them | ❌ blank, or the step's block mirror | ❌ which slide they're on |
| Quiz checks | 41 lessons | ✅ answers | ✅ events |
| Concy chat | all | ❌ not shown | ✅ (last 30) + traces |

**One more bug, found by the inventory:** the live subscription listens to every lesson row of that child
(`roomPresence.ts:101-133`, filter on `student_id` only). A paid child with several lessons can overwrite the
teacher's view with a different lesson's row.

## 2. The rule: a ladder, so nothing is ever empty

Every step, for every child, shows the **first** of these that exists:

1. **The child's own work, live**: blocks, code, the board as they left it, their drawings, the AI module's ledger.
2. **What the child is looking at**: the step's own content (the slide title and its first lines, or the task
   instruction), so the teacher can follow along.
3. **What the child has done on this step**: time on step, runs, tries, last result, quiz answers, Concy questions.

Plus, on every screen, a **"Now" bar**:
- the step;
- the kind of step ("BlockLab", "Python: first-code.py", "Board", "Slide 3 of 5", "Quiz");
- time on this step;
- the last time the child did something.

"Not available" and an empty box are banned. A test enforces that (§5).

## 3. Work, in order

### Phase 1: quick fixes, client only, no new saved data (≈ 1 day)

1. **Load every block set in the mirror** (copy the list `TeacherKeyBlocks.tsx:20-41` already uses). Fixes World
   Cup and Archery today, and makes Planner's and Times-Table's saved blocks drawable.
2. **Show code**: for code lessons, the child's saved code for the current step, read-only, with line numbers and a
   file tab per file. Live, because `codeBuffers` is already in every save.
3. **Block canvases inside code lessons** (Planner, Times-Table): show their blocks with the mirror instead of "not
   available".
4. **Listen to the right lesson**: filter the live updates to the room's active lesson row.
5. **The "Now" bar and the ladder fallback** (§2), so steps without saved work still show the step's own content
   (read from the lesson JSON the panel already loads) and the activity facts.
6. **Concy and alerts**: a "Chat" tab in the panel showing the child's last chat messages (already saved), next to
   the Alerts section built in phase 0.

### Phase 2: render the work that is saved but not shown (≈ 2-3 days)

7. **My Hatch (9 paid lessons)**: a read-only summary from the `hatch` ledger: the child's cards, datasets, last run
   and its result. `HatchDiagrams` already draws these from the store; give it the ledger as a prop.
8. **Quiz Master (when it ships)**: the child's runs (the replies they saw), card 1, the check verdicts and the
   Mistake Log, from `agentLab`. `MistakeLog.tsx` and the recap pieces are reusable.
9. **Doodle**: add the world-program step (L8/L10) to the doodle panel, which today shows only the bench.
10. **Buddy (Grades 3-5 Module 8, when it ships)**: the child's latest Buddy Card version and its rules, the last
    conversation, and their submitted checks and test runs. All of it is on the server and read through
    `/play/buddy/state` (Buddy session, 2026-10-29), so nothing new is saved. Buddy boards aren't Blockly, so the
    block-set bug doesn't affect them. Today the only teacher view is `BuddyChecksPanel` on the room page. Once
    Buddy moves onto the shared live-AI layer, its turns also appear in the trace and the teacher's alerts.

### Phase 3: save what is invisible today, so it can be shown (≈ 3-4 days; changes what is saved)

11. **Last run output for code lessons**: save the last run's console (cut to about 2 KB) and its result per step,
    so the teacher sees "it printed this / it failed with this error".
12. ~~Maths boards~~: **out of scope**. Suneet, 2026-10-29: "only coding. maths board are simulation and need to be treated as they are" (and "don't make any changes on maths board"). The teacher-preview work covers coding labs only; maths boards are left exactly as they are.
13. **Slide position**: save which slide of a teaching step the child is on ("slide 3 of 5").
14. **Planner phone preview, Times-Table input sheet**: save their last result.

### What shipped against the G1-5 stress test (2026-10-29, branch `agent/teacher-preview-full`)

The G1-5 session's testers graded every step with real child work in four staging stress rooms
(blocks, code, World Cup + Archery, AI Studio). Suneet chose all five batches in one PR.

- **F1-F3 (live on prod)**: cross-lesson quiz answers, earlier programs on steps the child only passed,
  the panel hidden behind the step list.
- **Batch 2, no false labels or claims**: Doodle "taught" only for the child's own model; step labels
  by the step's real surface; blocks only where blocks can be built; code files only on their own steps;
  no markdown, no mid-word cuts; a just-opened step is never shown with the previous step's blocks.
- **Batch 3, My Hatch as the child sees it**: the room route returns the child's other blip/doodle rows
  (two JSON paths only), the panel folds them with the child's own fold; L7-L9 records in words.
- **Batch 4, saved but not shown**: quick-check answers, form and picker choices, the room page's box
  IS the panel, the block mirror fits the program.
- **Finding A (root cause of false snapshots)**: the server stamped whatever canvas a save carried, so
  going back re-stamped earlier steps. The server now stamps a step only when the blocks changed, and
  the panel trusts the child's own per-step map first.
- **Batch 5, save what was invisible**: code runs (count, passed / not yet / error, output tail) and
  finished Doodle boards' picks, as small capped traces the child's app never reads (`lib/teacherTrace`).

**By design, not a gap**: wrong attempts are kept as a run count and the LAST run only, not every
wrong program. The teacher sees how many tries and where the child is now; a full history is the
phase 4 timeline.

### Phase 4: the activity timeline

15. A **timeline tab** per child: step started and finished, runs, errors, quiz answers, Concy questions, alerts.
    This uses the step events the server already accepts but nothing sends (`run`, `task_start`,
    `task_complete`, `crash`), which the live-AI plan's tracing also needs. One piece of work serves both.

## 4. Things to decide

- **D1 Phase 1 now as its own small PR?** It's client-only and fixes a live production blank (World Cup and Archery
  on demo). Recommended.
- **D2 Saving more (phase 3)**: board snapshots and run output make every save a little bigger (each save already
  carries the whole state). Keep each snapshot small (cut to about 2 KB), and measure the row size on staging before
  and after. Fine to proceed with that limit?
- **D3 Screen sharing**: the panel shows the child's code, chat and alerts. Teachers often share their screen. Show
  chat and alerts only when the teacher opens those tabs (default tab = the work). Recommended.

## 5. How every phase is tested (no "it should work")

- **A harness page** (`client/src/preview-peek.tsx`, like the 48 existing `preview-*.tsx` pages) renders the real
  `PeekPanel` against saved-state fixtures for **every lesson type × every step kind**:
  - blocks, code, board, doodle, hatch, slide, quiz;
  - fresh (nothing done yet) and in progress.
  - No database, no sign-in.
- **A never-blank probe** (Playwright, like the existing walks) opens each fixture and fails if the panel shows
  "not available", "No blocks placed yet" with no other content, or an empty canvas (a Blockly mirror with 0
  blocks drawn when blocks were saved).
- **On staging, end to end, at every phase**:
  - the "Teacher preview test (delete me)" room: one paid student, one lesson per format;
  - the child does real work in each format (blocks placed and run, a Python file edited and run, a board move, a
    drawing, a slide moved on);
  - the teacher's view is checked for each, with screenshots.
  - The other Claude session repeats it on a different grade.
- **Gates**: `pnpm typecheck`, `pnpm build`, `pnpm test:client`, the existing walks.

## 6. Not in this plan

- Teacher control of the child's screen.
- Replaying a child's whole session.
- Comparing several children side by side. That's a later step built on the timeline.
