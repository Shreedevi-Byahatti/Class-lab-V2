# The Times-Table Machine v2 — design (2026-09-25)

Supersedes the 12-step document version. Suneet's review of v1: "most of the steps are small
paragraphs with a build", "I don't like the document version", "currently it is not useful".
Asks: Hawkeye-style visuals, **max 9 steps**, **one mid milestone**, finish at step 9, everything
**block based**, and a Planner-like experience where **the output is always visible**.

## Decisions

| # | Decision | Why |
|---|---|---|
| 1 | **Teaching = Hawkeye's beat pattern**, not learning pages. Each build step opens with 3 beats: a painted story panel, a concept slide with a coded diagram, a concept slide with the REAL Python blocks. | Hawkeye is the shipped visual bar; pages read as homework. |
| 2 | **Workspace = Planner's pattern**: blocks on the left, and on the right an always-visible live output, **Anya's homework sheet**, above the generated Python. | Suneet: "planner demo project like experience, output always visible". |
| 3 | **The sheet is the win condition made visible.** Each step's goal is drawn as ghost rows (`7 × _ = __`); the program's real output fills them. A step passes when the grader passes AND the sheet shows it. | Hawkeye's target: you can see you won. |
| 4 | **No input() dialogs.** Anya's answers live on the sheet as labelled boxes, one per `input()` the program makes ("Which table? [7]"). The sheet re-runs the program live (debounced) with those answers. | Live output would otherwise pop a browser dialog on every edit. Also fixes the v1 dialog confusion for good. |
| 5 | **Live runs never grade.** ▶ Run & Check is still the only thing that completes a step. Live runs are capped (line count + time) so a `range(1, 1000000)` cannot freeze the tab. | Grading stays deliberate; the preview stays safe. |
| 6 | **Everything block based**: the typed-edit step is dropped; lists stay (the deck's Activity 3). | Suneet's answer to the step-8 question. |
| 7 | **One milestone**: "Machine v1" rank card after the step-5 checkpoint (code-keyed `MILESTONES`, the Hawkeye/World Cup route on prod). | "1 mid milestone/checkpoint then finish at step 9". |
| 8 | **Art**: fal-generated 16:9 story panels, one Anya reference sheet ref-chained through every panel, no text in any image. Diagrams are CODED (the Python on them must be exact). | Hawkeye pipeline; comic quality rules. Spend approved 2026-09-25. |

## The 9 steps (~30 min)

| # | id | Step | Child builds (blocks) | Sheet goal |
|---|---|---|---|---|
| 1 | anyas-homework | Anya's homework (story) | — | 3 story panels |
| 2 | say-hello | Switch the machine on | `print("…")` | the name plate lights with the machine's name |
| 3 | let-anya-choose | The machine asks | `number = int(input())`, `print(number, "x", 1, "=", number * 1)` | Anya's box + row 1 |
| 4 | ten-lines-in-one | Ten lines in one | `for i in range(1, 11):` around the print | all 10 rows |
| 5 | machine-v1-check | ✦ Machine v1 (checkpoint) | 3 questions → **rank card** | — |
| 6 | build-the-function | Give the recipe a name | `def print_table(number):` + call | 10 rows, from the recipe |
| 7 | any-part-of-the-table | Any part of the table | `start`, `end`, `range(start, end + 1)`, 3-arg def + call | only rows 3–8 ghosted |
| 8 | keep-the-answers | Keep the answers | `table = []`, `table.append(number * i)`, `print(table)` | rows + the answers tray |
| 9 | machine-built | Machine built (finale) | — | celebrate panel + journey recap |

Task ids that survive from v1 keep their ids (saved progress, teacher keys).

## Blast radius / what stays from v1
Kept: PyBlockLab (one-line drag, wider snap, loose-block warning, CSS fixes), fresh namespace per
Run, raw-stdout prompt capture, call-count forcing (`input*3`), trimmed tracebacks, the hold-on-canvas
before a reading step. Retired: the machine-card overlay (the sheet replaces it), the learning-page
scenes (replaced by beats + coded diagrams), the typed step.

## Built (2026-09-25, revised 2026-10-05)

- **Layout = Planner's BlockLab** (Suneet: "planner version of blocklab is my expectation"):
  blocks get the full centre; the Python is hidden behind `</> See the code`; Anya's sheet
  (`PySheet.tsx`) is the rail's **Live preview**, portalled in from `PyBlockLab` (`sheetSlot`);
  the rail uses the standard width and the standard bottom nav; off the canvas the rail shows
  the whole step list. Supersedes decision 2's "sheet beside the canvas".
- **Output in ONE place:** the bottom Console (collapsed, unread badge) carries every reason and
  traceback (+ a plain-words 💡 hint). The sheet shows state only; the BlockLab header shows no
  check message for machine lessons.
- **Grading:** decision 3 is wired: Run & Check = validator AND `sheetCheck`. Live runs also run
  the validator so "Looks right!" needs the step's own block ("Add the new block" otherwise).
- **Onboarding:** Hawkeye-style story deck (`times-table-machine-slides.ts`, 5 slides + 6 image
  chips, CTA "Switch it on"). Step 1 became **"The plan"** (2 new panels + the six ideas) so it
  no longer replays the onboarding.
- **Art:** 22 fal panels at Hawkeye maturity, ref-chained off one character sheet (Arjun 12,
  Anya ~9, the Machine with an LED visor, no face) + 6 chip icons; every image viewed.
- **Shared rail parts:** `components/workspace/railParts.tsx` (step-list card, ← → arrows, pill
  styles), used by SproutSidebar, StepTracker and CodeLabSidebar.
- Diagrams: `TtmDiagrams.tsx` (coded, 380-wide). Milestone: `MILESTONES["times-table-machine"]`.
- Proofs: `check:pyblocks`, `scripts/pyblocks-browser-walk.mjs` (9/9 through the onboarding).

Known / not done: see `docs/times-table-machine-HANDOFF.md` §7 (drag placement needs a real hand;
toasts bottom-left; step 8 figure small).
