# The Times-Table Machine: a 30-minute Grade 5-6 Python-blocks demo

**Status:** BUILT on `agent/g5-6-python-demo`, restructured 2026-09-24 after the product-feedback report; awaiting a real-Pyodide click-through on the preview (cut from production
`claude/relaxed-galileo-vspgn` at `4aa607f`). Date: 2026-09-17.
**Source:** the BrightCHAMPS deck "Multiplication Table, Demo Grade 5-6" (41 slides, EduBlocks
Python, 55 minutes) and its final program (functions, `int(input())`, `for … in range`, a list
of tuples). The ask: the same demo, on ClassLab, in **30 minutes**, for **Grade 5-6**, as a way to
try a new topic (Python) on the platform.

Every claim about the platform below is grounded in a file read on this branch.

---

## 1. What the deck is, and what it is not

The deck is a teacher script: warm-up (5) · teacher explains functions from slides (10) ·
activity 1, a table for one number (5) · assessment + checkpoint · activity 2, a table over a
range (10) · activity 3, the table as a list (10) · wrap-up. The child works in EduBlocks: drags
line-level Python blocks and sees the generated Python beside them.

What does not survive a 30-minute slot: the ten minutes of slide-reading and the third activity
(a list of tuples printed with `str(entry[0]) + " x " + …`). What must survive, because it is the
demo's wow: **the child builds a working program from blocks and watches real Python appear
next to it, then a real program asks them a question and answers with a whole table.**

## 2. What the platform has, and the one thing it lacks

- **Python runs in the browser** with no server: Pyodide from a CDN, stdout captured, a 15 s
  run timeout (`client/src/lib/pyodide.ts:16-22,141-150`). Used by the Grade 7-8 comic lessons.
- **A real grader** with AST forcing: `require_def`, `require_call`, `require_construct`,
  `stdout_contains_all`, `stdout_regex` (`client/src/lib/validatorOps.ts:17-58`,
  `pyodide.ts:455+`). An unknown op fails validation at authoring time (`schema.ts:1679`).
- **An EduBlocks-style block host exists, for the web runtime only:** `WebBlockLab.tsx`
  turns line-level blocks into HTML/CSS/JS text with a "See the code" panel and block-to-line
  highlighting (`:17-27`). It is gated on `lesson.runtime === "web"` everywhere
  (`ProjectWorkspacePage.tsx:468,1419,1442,1785`).
- **Lacking:** a Python block set and generator. `grep pythonGenerator|generatePython` is
  empty. So the build has one engine piece (a Python generator + canvas) and one content
  piece (the lesson).
- **`input()` is untested on this platform.** No lesson uses it; `pyodide.ts` never sets
  stdin. Pyodide's browser default is `window.prompt` [Likely, from its docs, not proven here:
  the sandbox's egress policy blocks the CDN, so it could not be run]. The build wires stdin
  explicitly to `window.prompt` with the program's own prompt text as the dialog message,
  and this MUST be clicked through on the Vercel preview before merge.

## 3. The storyline

**Anya's homework.** Your cousin Anya is in Grade 2. Her teacher set the whole class the
same homework: write out the times tables, one a night, seven to twelve, by hand. Anya is on
night one and already bored. You say the thing every programmer eventually says: *"I could make
the computer do that."* Thirty minutes later you hand her a machine: she types a number, and
the whole table appears before she can blink.

Every coding idea arrives as a need, not a definition, and **each step introduces one idea**:

| The problem in the story | The idea it forces | Python that appears |
|---|---|---|
| "Make the computer say something." | print | `print("Times-Table Machine")` |
| "The machine has to remember which table." | variables | `number = 7` · `print(number * 5)` |
| "Anya cannot edit code. Let her type." | input | `number = int(input("Which table? "))` |
| "Ten lines by hand is just Anya's homework again." | for + range | `for i in range(1, 11):` |
| "Tomorrow the 8s, and her friend wants one. Do not copy code." | functions | `def print_table(number):` |
| "Her teacher only wants 3 to 8 tonight." | parameters | `def print_table(number, start, end):` |
| Bonus: "Keep the answers, do not just print them." | lists | `table.append(number * i)` |
| "It was real Python all along. Edit it by hand." | text editing | `"x"` → `"times"` in the real editor |

## 4. Three levels, twelve steps (30 minutes core, 5 bonus)

The structure follows the product-feedback report on the original demo (2026-09): embedded
levels, each a complete outcome, one new concept per step, and a defined minimum (Level 1).
Two check moments only, because it is a short demo.

| Level | # | id | kind | min | palette | proof (validator) |
|---|---|---|---|---|---|---|
| | 1 | `anyas-homework` | story page | 2 | | |
| **1 · the machine works** | 2 | `say-hello` | build | 2 | py-basics | `require_call:print && stdout_regex:\S` |
| | 3 | `remember-the-table` | build | 2 | py-basics | `require_call:print && stdout_contains_all:35` |
| | 4 | `let-anya-choose` | build | 3 | py-input | `require_call:input && require_call:print && stdout_regex:\d` |
| | 5 | `ten-lines-in-one` | build | 4 | py-loops | `require_construct:for && require_call:input && stdout_contains_all:x 10 =` |
| | 6 | `level-1-check` | checkpoint, 2 questions | 2 | | question beats |
| **2 · reusable** | 7 | `what-is-a-function` | teach page, 1 check | 3 | | check gate |
| | 8 | `build-the-function` | build | 4 | py-functions | `require_def:print_table && require_call:print_table && require_construct:for && stdout_contains_all:x 10 =` |
| | 9 | `any-part-of-the-table` | build | 4 | py-functions | `require_def … && require_call:input && stdout_regex:\d+ x \d+ = \d+` (declared weak) |
| **3 · extras** | 10 | `keep-the-answers` | build, **bonus** | 5 | py-lists | `require_call:append && stdout_regex:\[` |
| | 11 | `type-it-yourself` | typed, seeded from the child's own program | 3 | editor | `stdout_regex:times \d+ =` |
| | 12 | `machine-built` | celebrate | 1 | | |

Core sum: **30**. Level 1 alone (steps 1 to 6) is 15 minutes and ends with a working machine,
which is the stopping point for a late or slow child. Level 2 is 11 more. The bonus is
skippable from the rail.

**The typed graduation step** answers the report's "text-based programming" positioning: the
child's own block-generated program opens in the real Python editor (`seedFromTask`, seeded on
arrival, falling back to `starterCode`), and they change one word by typing. A parent sees the
blocks were writing real Python all along.

Deviations from the deck, on purpose:
- `print(number, "x", i, "=", number * i)` instead of `str(number) + " x " + …`. Same output,
  one idea fewer in a 30-minute slot.
- The list activity keeps a plain list of answers, not a list of tuples printed with indexes.
- No slide-read: every idea is taught inside the step that needs it, then proven by the grader.

## 5. The platform build (what changes, and blast radius)

**Engine (blast B, additive, gated on a python lesson having `blockCanvas`):**
- `client/src/lib/blockly/blocks-python.ts`: an isolated `pyGenerator = new CodeGenerator("Py")`
  (the same isolation boundary as `webGenerator`), 11 line-level blocks, four cumulative
  palettes `py-basics` › `py-functions` › `py-input` › `py-lists`, `generatePython(ws)`.
- `client/src/components/workspace/PyBlockLab.tsx`: the canvas host. One program, the code
  panel open by default, block-to-line highlight, hints, ▶ Run & Check, the teacher key.
- `ProjectWorkspacePage.tsx`: the four `runtime === "web" && blockCanvas` gates become
  `blockCanvas` (a python lesson never had `blockCanvas` before, so no existing lesson changes
  path); a python block step writes its generated program into the step's own
  `codeBuffers[taskId]` and `run()` grades that buffer through the unchanged Pyodide path.
- `pyodide.ts`: explicit stdin (`window.prompt`, message = the program's prompt line).

**Content (blast A):** `times-table-machine.json` + `index.json`; catalog module `python-lab`
under `coding-g5-6-demo`; a `NewRoomDialog` entry; a cover SVG; teacher keys on every build
step; `scripts/pyblocks-check.mjs`, which loads each build step's `solutionBlocks` into a
headless Blockly workspace, generates the Python, runs it with `python3` on scripted stdin,
and grades it with the step's own validator (the forcing proof, like `shootout-playtest`).

**Gates before the PR:** `pnpm typecheck` · `pnpm build` · `pnpm validate:lessons` ·
`pnpm check:teacher-key` · `node scripts/pyblocks-check.mjs` · a click-through of all ten
steps on the Vercel preview, including the three `input()` prompts.

## 6. How a teacher runs it (the flow)

1. Rooms › New room › "🧮 The Times-Table Machine · Grades 5-6". One room, one lesson.
2. Each child opens `/play/<token>`, lands on the lesson card (30 min), starts at step 1.
3. Steps 2, 3, 5, 6, 8 are the build; the teacher watches the avatar strip and opens the
   🗝️ key on any build step for the finished blocks.
4. Step 7 is the pace check (the deck's checkpoint, without the marks).
5. Fast finishers take the bonus; everyone reaches step 10 and hands the machine to Anya.

## 7. Open questions

- **A. `input()` on the preview.** The one thing this sandbox could not prove (§2). If the
  prompt dialog misbehaves, the fallback is a small "Inputs" box in the rail that feeds stdin.
- **B. Grade band on the card.** Authored `ageBand: "5-6"` per your last message; the catalog
  places it beside Hawkeye in `coding-g5-6-demo`.
- **C. Status.** Authored `published` so a demo room's students can open it; flip to
  `teacher-preview` if you want a teacher-only trial first.
