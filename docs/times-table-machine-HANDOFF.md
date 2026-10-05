# HANDOFF: The Times-Table Machine (Grade 5-6 Python-blocks demo)

Read this first if you are an agent or a person picking this lesson up. It says where the
work is, what it is, how to run and verify it, what is still open, and the decisions already
made. Design rationale lives in **`docs/times-table-machine-v2.md`**. Every claim below was
true on 2026-10-05.

---

## 1. Where it is

| What | Value |
|---|---|
| Repository | `loadingpeacefully/class-lab` |
| Branch | **`agent/ttm-v2`**, based on production `claude/relaxed-galileo-vspgn` (prod merged in at `b1bd355e`) |
| Lesson id | `times-table-machine` |
| Lesson data | `client/src/data/projects/times-table-machine.json` |
| Onboarding | `client/src/data/projects/times-table-machine-slides.ts` + `onboarding.ts` (`TTM`) |
| Art | `client/public/demo/ttm/*` (png + webp twins; chip icons `chip-*.png`) |
| Staging | built on `agent/ttm-v2-staging` (cherry-picks onto `origin/staging`), live at `https://class-lab-staging.vercel.app/projects/times-table-machine` |
| Production | **not shipped**. The prod PR is raised from `agent/ttm-v2`, never from the staging branch. |

## 2. What it is

A 30-minute, 9-step Python-blocks demo for Grades 5-6, rebuilt from the EduBlocks
multiplication deck. Arjun (12) builds a Times-Table Machine for his cousin Anya, whose
homework is writing out times tables by hand. The child snaps Python blocks (every block is
one real line) and the Machine prints Anya's homework sheet live in the right rail.

| # | id | Step | Idea |
|---|---|---|---|
| 1 | anyas-homework | The plan (story) | the six ideas |
| 2 | say-hello | Switch it on | `print` |
| 3 | let-anya-choose | The Machine asks | `input`, `int`, a variable |
| 4 | ten-lines-in-one | Ten lines in one | `for … in range(1, 11)` |
| 5 | machine-v1-check | Machine v1 works (quiz + rank card) | checkpoint |
| 6 | build-the-function | Give it a recipe | `def` + call |
| 7 | any-part-of-the-table | Any part of it | parameters, `range(start, end + 1)` |
| 8 | keep-the-answers | Keep the answers | lists, `append` |
| 9 | machine-built | Machine built (finale) | recap |

Step ids are unchanged from v1 (saved progress and teacher keys still match). Step 1 kept its
id `anyas-homework` when it became "The plan".

## 3. How it is laid out (Planner's BlockLab, on purpose)

Suneet's bar: **"planner version of blocklab is my expectation"**, and output in ONE place.

- **Centre:** BlockLab gets the full width. The Python is hidden behind **`</> See the code`**
  (a side column when open).
- **Right rail** (`CodeLabSidebar`, the standard rail width `clamp(380px, 27vw, 500px)`):
  step tracker → the step's instructions → **Live preview** (Anya's sheet, `PySheet.tsx`,
  portalled in from `PyBlockLab` via `sheetSlot`) → the **standard bottom nav** (← · 🔒 Run &
  Check first / ✓ Next step → · →). Off the canvas (slides, reading steps) the rail shows the
  whole step list instead (`StepTracker pinnedOpen`), like every other lesson rail.
- **Bottom Console:** all output and every reason ("Not done yet: …", tracebacks + a plain-words
  💡 hint). Collapsed until opened; the tab shows an **unread** badge. A Python run never pops it open.
- **The sheet shows state only:** ghost goal rows that the program's real output fills, Anya's
  answer boxes (they feed `input()`), "printed twice" / "not on Anya's sheet" row marks, a
  status chip, "Jammed on line N". No reason text (that is Console output).

Shared rail parts live in **`components/workspace/railParts.tsx`** (step-list card, ← → arrows,
pill styles), used by `SproutSidebar`, `StepTracker` and `CodeLabSidebar`. Change them there.

## 4. Grading (the sheet is part of the grade)

`▶ Run & Check` runs the program with Anya's answers, then:
1. the step's `validator` (AST + stdout ops, `lib/pyodide.ts gradeSolution`), and
2. **`sheetCheck`** (`PySheet.tsx`): every goal row right, no extra or doubled rows, the list
   printed exactly once. Its reason beats the validator's when the sheet is wrong; when the rows
   are right but the step's block is missing, the message says exactly that.

Live runs (debounced) never grade, but they also run the validator so the chip says **"Add the
new block"** instead of "Looks right!" when the rows only match because the previous step's
program prints them. Named mistakes: doubled rows, `range(start, end)` (row 8 missing),
`print(table)` inside the loop, a call left inside its own def, "Hello!" left as the name.

## 5. How to run and verify it

```bash
pnpm typecheck
pnpm build
pnpm validate:lessons     # includes staging's extra gates when run on the staging branch
pnpm check:pyblocks       # every step's solution passes and the previous step's program fails
pnpm test:client
```

Local play WITHOUT touching prod data (the `.env` files point at prod): the `ttm-qa` launch
config runs the client only, with a dummy Supabase URL. Then:

```bash
URL=http://localhost:5190/projects/times-table-machine node scripts/pyblocks-browser-walk.mjs
```

The walk enters through the story onboarding, plays 9/9 (slides → Build it → load the
solution → Run & Check → "Step done" → the rail's Next step), sees the rank card, and finishes.
It loads solutions with the dev-only `window.__pyLoad`; it does not prove drags. A drag check
needs a real hand (see §7).

## 6. Engine fixes this lesson depends on (from the v1 QA, all still in force)

| Fix | Where |
|---|---|
| `input()` prompts captured raw; answers echoed into stdout and returned as `RunResult.inputs`; answers come from the sheet's boxes (`runPython(..., { stdin })`), never a dialog | `lib/pyodide.ts` |
| Each Run gets a fresh `__main__` (a variable from the last Run cannot leak in) | `lib/pyodide.ts` |
| Live runs capped (`maxOutputLines`), queued behind Run & Check | `lib/pyodide.ts`, `PyBlockLab` |
| Snap radius 48 / 68 while PyBlockLab is mounted; "block isn't snapped in" warning | `PyBlockLab.tsx` |
| Dragging a block moves ONE line (Alt/Ctrl/⌘ drags the tail), patched on the drag-strategy prototype | `PyBlockLab.tsx` |
| Run reads the flushed code buffer fresh from the store | `ProjectWorkspacePage.run()` |
| `require_call:name*N` count form (step 7 forces three `input()` calls) | `lib/validatorOps.ts`, `scripts/pyblocks-check.mjs` |
| Tracebacks trimmed to the learner's frames | `lib/pyodide.ts cleanTraceback` |
| Drawer pills (`height:auto` + flex), isolated injection div (the toolbox no longer covers the Console) | `index.css` (`.py-block-lab`) |

Retired from v1 (do not bring back): the machine-card overlay (`PyMachineCard`), the
learning-page scenes, the typed graduation step, input() dialogs, output beside the canvas.

## 7. Open / known

1. **Drag placement: why big blocks land one slot high, and how step 6 avoids it.** Measured
   with a Blockly change-listener (2026-10-05): when a TALL block (a def, a for) is dragged
   down a stack, its insertion marker catches the FIRST slot it passes and pushes every line
   below down by the block's height (~60px). The slot you aimed at is now 60px further away,
   and our sticky `connectingSnapRadius` (68) keeps the marker where it is. The same happens
   when you drag a block a short way from its own slot: it snaps back. So the def is never
   inserted mid-stack: step 6 now says drop the def on empty space, put the for loop in its
   mouth, drag the def back under the input (the end of the stack), then add the call at the
   bottom. With tool drags, all four drops landed first try. Small one-line inserts (step 7's
   inputs, step 8's `table = []`) displace only ~28px and passed on staging. Not changed: the
   snap radii (they were widened for short kid drops). Still unproven with a real hand.
2. Reward toasts sit bottom-left on machine lessons (they covered the rail's Next step) and
   briefly overlap the start of a slide caption.
3. On step 8 the real-blocks figure on its concept slide renders small.
4. Two step navigators exist (the slide header's ‹ › and the rail's ← →); that is the
   standard layout, left as is.
5. Shared-code changes ride along with this lesson and touch Planner: its rail step list now
   uses the standard card, its canvas tip is the one-line "Open a drawer…" + OK, and the
   Console badge counts UNREAD entries in every lesson. Replay Planner before shipping.
6. The lesson JSON is now edited directly. The scratchpad generator used to build it is
   gone (tmp was cleaned), so the JSON is the source of truth.
7. Open question for Suneet: Planner's left Files panel still opens on its LabConcepts tab
   (its app files count as files under `lessonUsesFiles`).

## 8. Decisions already made (do not relitigate without new information)

- 9 steps, one mid milestone (Machine v1), finish at step 9, everything block based.
- Hawkeye maturity for art (realistic proportions, cinematic night, a 12-year-old lead, a
  Machine with an LED visor and no face). Diagrams stay coded: the Python on them must be exact.
- Story onboarding in Hawkeye's shape: 5 slides, 2-5 word captions, one-line subs, 2-3
  sentence narration building to the mission, story CTA ("Switch it on").
- Output and reasons in ONE place (the Console + unread badge). Never in the header, never on the sheet.
- Reuse the standard rail pieces; do not design new ones.
- The left Files panel never appears for a lesson with no files or assets (CLAUDE.md §7).
- The block tab is "BlockLab" in every lesson (CLAUDE.md §7).
