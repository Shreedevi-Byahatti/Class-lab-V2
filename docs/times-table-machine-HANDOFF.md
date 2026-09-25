# HANDOFF: The Times-Table Machine (Grade 5-6 Python-blocks demo)

> **2026-09-25 — v2 supersedes the lesson described below.** Suneet rejected the 12-step
> document version ("not useful"). v2 is 9 steps, Hawkeye-style slides with painted art,
> a Planner-style always-visible output (Anya's homework sheet, `PySheet.tsx`) and one
> milestone (Machine v1). Design + decisions: **`docs/times-table-machine-v2.md`**. Branch:
> `agent/ttm-v2` (off latest prod). The engine fixes in §6 all carry over; the machine-card
> overlay, learning-page scenes and the typed step (§3, §6) are retired.


Read this first if you are an agent or a person picking this project up. It says where the
work is, what it is, how to run and verify it, what is still unproven, and the rules of this
repo that apply. Every claim below was true at commit `9f02186` on 2026-09-25.

---

## 1. Where it is

| What | Value |
|---|---|
| Repository | `loadingpeacefully/class-lab` (GitHub) |
| Branch | **`agent/g5-6-python-demo`** (cut from production `claude/relaxed-galileo-vspgn` at `4aa607f`) |
| Latest commit | `9f02186` "feat(python-lab): three levels, two checks, and a typed graduation step" |
| Lesson id | `times-table-machine` |
| Lesson data | `client/src/data/projects/times-table-machine.json` |
| Design + rationale | `docs/g5-6-python-express-demo.md` (storyline, beats, the feedback report's asks, deviations) |
| Vercel preview | `https://classlab-brightchamps-git-agent-g5-6-python-demo-loadingpeacefullys-projects.vercel.app/projects/times-table-machine` (Vercel SSO, then a ClassLab teacher login) |
| Status | Built and verified statically and in a headless browser. **Not merged. No PR open.** |

Two other branches are noise from the same session and are NOT this project:
`agent/g3-5-express-demo` (dead, holds nothing unique, could not be deleted through the git
proxy, delete it from the GitHub UI) and `agent/grade8-demo` (a pre-existing Grade 8 branch,
restored to its original tip, already merged into production).

## 2. What it is, in one paragraph

A 30-minute demo lesson for Grades 5-6 that rebuilds a BrightCHAMPS EduBlocks "multiplication
table" Python demo on ClassLab. The child snaps **line-level Python blocks** together on a
canvas; every block is one real line of Python, the generated program is shown beside the
blocks, and ▶ Run & Check runs it through the platform's existing in-browser Python (Pyodide)
and grades it with the existing AST-forcing validators. Story: cousin Anya has to write out
times tables by hand every night, so you build her a machine. Three levels, twelve steps:
Level 1 (print, variable, input, loop) ends with a working machine at minute 15 and is the
minimum outcome; Level 2 wraps it in a function with parameters; Level 3 is a list bonus and a
"type it yourself" step where the child's own generated program opens in the real text editor
and they change one word.

## 3. What the branch adds (20 files, diff against the merge-base `4aa607f`)

**Engine (new, additive, gated on a python lesson whose step declares `blockCanvas`):**
- `client/src/lib/blockly/blocks-python.ts`: an isolated `CodeGenerator("Py")`, 11 EduBlocks-style
  blocks, five cumulative palettes `py-basics` → `py-input` → `py-loops` → `py-functions` →
  `py-lists`, and `generatePython(ws)`. Exports `PyBlockly` so the headless proof uses the same
  Blockly instance.
- `client/src/components/workspace/PyBlockLab.tsx`: the canvas host. Code panel open by default,
  block-to-line highlight, hints, ▶ Run & Check, teacher key. A sibling of `WebBlockLab.tsx`, on
  purpose not a generalisation of it (the web host is live in classrooms).
- `client/src/pages/ProjectWorkspacePage.tsx`: the four `runtime === "web" && blockCanvas` gates
  now accept a python lesson; a python block step grades its own generated buffer
  (`codeBuffers[taskId]`) through the unchanged Pyodide `run()` path; `seedFromTask` steps are
  seeded on arrival and hidden from the Files panel until then.
- `client/src/lib/pyodide.ts`: explicit stdin via `window.prompt`, dialog text = the program's own
  prompt line. **This is the one piece never exercised for real (see §6).**
- `client/src/data/projects/schema.ts`: two new optional task fields, `forcingProof: "weak"` and
  `seedFromTask: string[]`, both documented inline. `blockCanvas` comment updated.
- `client/src/components/workspace/TeacherKeyBlocks.tsx`: imports the python blocks so the key
  renders them. `LessonSidebar.tsx`: the task type gains `seedFromTask`.

**Content:** the lesson JSON, cover `client/public/demo/python/times-table-cover.svg`, catalog
module `python-lab` under curriculum `coding-g5-6-demo` (`client/src/data/catalog/*.json`,
regenerated `catalog.generated.json` + lock + `concept-index.generated.json`), `index.json`,
one line in `client/src/components/rooms/NewRoomDialog.tsx`.

**Proofs:** `scripts/pyblocks-check.mjs` and `scripts/pyblocks-browser-walk.mjs` (§5).

## 4. Rules of this repo that bind you (from `CLAUDE.md`)

- Production branch is `claude/relaxed-galileo-vspgn`. **Never push it.** Agents work on
  `agent/*` branches and open PRs with `--base claude/relaxed-galileo-vspgn`. Only Suneet merges.
  Merge = deploy to real classrooms.
- Local `.env` files point at the PRODUCTION database. Do not click through the app against
  prod as an agent. The browser walk below runs the client alone, with no API, on purpose.
- Every claim cites `file:line` or pasted output. Run before you describe.
- Gates before "done": `pnpm typecheck` · `pnpm build` · `pnpm validate:lessons` ·
  `pnpm check:teacher-key`, plus the two proofs in §5.
- Teacher-key format: `.claude/skills/teacher-key/SKILL.md`. Rail instructions render `**bold**`
  only; bold cannot contain `*` and backticks print literally (this bit us once).

## 5. How to run and verify it

```bash
git fetch origin agent/g5-6-python-demo
git checkout agent/g5-6-python-demo
pnpm install --frozen-lockfile

# static gates
pnpm typecheck && pnpm build && pnpm validate:lessons && pnpm check:teacher-key

# proof 1: every build step's solution generates, runs (python3), passes its own
# validator, and REJECTS the previous step's program (forcing). ~10 s.
pnpm check:pyblocks            # = node scripts/pyblocks-check.mjs

# proof 2: headless Chromium drives all twelve steps on the real canvas + editor.
# Pyodide is shimmed to python3 because sandboxes often cannot reach the CDN.
# Terminal A (client only, dummy Supabase env so it boots, no API on purpose):
cd client && VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_ANON_KEY=x npx vite --port 5190
# Terminal B:
PORT=5190 OUT=/tmp/walk node scripts/pyblocks-browser-walk.mjs   # screenshots in /tmp/walk
# On macOS vite listens on localhost (IPv6): pass URL=http://localhost:5190/projects/times-table-machine
# PW_CHROMIUM=/path/to/chromium overrides the browser; default is Playwright's own install.
```

Expected: `pyblocks-check: ALL PROOFS PASS` with no ⚠ (step 9 now forces three inputs), and the
walk printing `→ Step N of 12` up to `s12 finish: true`, with steps 5 and 10 reported as
`held on canvas` (machine card shown) before `card Next: true`. Console errors about
`saveProject` (401/500, missing Bearer token) and `ERR_TUNNEL` are expected with no API and no CDN.

To play it as a person: the Vercel preview URL in §1, log in as a teacher, open the lesson, or
Rooms → New room → "🧮 The Times-Table Machine · Grades 5-6" and open a student link.

## 6. QA pass (2026-09-25) — what was found and fixed

A full visual QA played all twelve steps in a real browser, with **real Pyodide from the CDN**
(client only, dummy Supabase env, no API), using real Blockly drags, not `__pyLoad`. The old
browser walk loaded each step's solution straight onto the canvas and never dragged a block,
which is why the drag bugs below were never seen. Everything here was fixed and re-verified live.

| Found | Fix |
|---|---|
| input() dialog showed the PREVIOUS printed line ("Hello!"); step 9's three dialogs were identical | `pyodide.ts`: stdout captured raw (`write`), so the unflushed prompt is the dialog text; the typed answer is echoed into stdout (`Which table? 7`) and returned as `RunResult.inputs` |
| A variable from the PREVIOUS Run survived, so a program using `number` before `input()` "worked" | `pyodide.ts`: each Run gets a fresh `__main__` namespace (imports stay cached) |
| Output band never scrolled: the child never saw their table appear | `ConsolePanel.tsx` follows the newest entry; Clear moved to its own row (text slid under it) |
| Drawer scrollbar left a grey band through the blocks (hid the "1," of `range(1, 11)`) | `index.css`: the `.web-block-lab` fixes now also cover `.py-block-lab` |
| Drawer labels `#cdd6f4` on white (~1.4:1) | same CSS block: dark labels, card tabs |
| 5 of 10 careful drags missed the socket and dropped ON TOP of the program | snap radius 48 / 68 while PyBlockLab is mounted (restored on unmount) + a "block isn't snapped in" warning |
| "Bin number = 7" also binned every line under it | drag moves ONE line, the rest closes up (Alt/Ctrl/⌘ drags the tail); patched on the drag-strategy prototype, gated to PyBlockLab workspaces |
| Run on a step you just arrived at graded an EMPTY program ("define a function" against one that did) | `ProjectWorkspacePage.run()` reads the flushed buffer fresh from the store for block steps |
| Passing step 5 jumped straight to the quiz page, so Machine v1's output was never seen | block steps that lead into a reading page HOLD on the canvas; the machine card offers "Next →" |
| Tablet width squeezed the canvas to ~240px | PyBlockLab stacks the code panel under the canvas below 860px |
| Step 9 forced nothing (`forcingProof: "weak"`) | `require_call:input*3` (new `name*N` count form, `validatorOps.parseCallRequirement`, mirrored in `pyblocks-check`); weak flag removed |
| Level 3 blocks (`for item in`, `return`) in the drawers from step 5 | moved to the Lists drawer |
| Raw Pyodide traceback with internal frames | `cleanTraceback` keeps only the learner's frames; the card adds plain-English hints for int()/NameError/SyntaxError/indentation |
| XP "Level 2/3" toasts clashed with the lesson's Level 1/2/3 | lesson levels renamed **Machine v1 / v2 / v3** (task ids unchanged, so saved progress is untouched) |

**Wow layer (new):**
- `PyMachineCard.tsx`: after every Run the program's real output prints onto a "machine" over
  the canvas: table lines as `7 × 3 = 21` tiles, each input() as "Anya typed 7", a list as chips,
  "10 lines of the table · from 4 lines of code", and on a pass Anya's reaction (the step's
  `success` line). On an error: "jammed on line N" + the line red in the code panel. Configured
  by the lesson's new `pyMachine: { title, persona }`.
- `timesTableScenes.tsx`: four coded, animated learning-page scenes (`theory.scene` + `[[scene]]`):
  `ttm-homework` (step 1), `ttm-recipe` (step 7), `ttm-typed` (step 11, which now has a theory
  page), `ttm-blueprint` (finale). Play-once or tap-to-step; nothing auto-cycles under a reader.

**Still not verified / known limits**
1. The Vercel preview has not been re-deployed with these changes; everything above was run locally.
2. Once, right after a viewport resize, the machine card did not open after a Run (the header's
   🧮 Machine button reopened it). It did not reproduce in three attempts.
3. The fresh-namespace and Output auto-scroll changes apply to EVERY Python lesson. PIL, file
   output, `__name__ == "__main__"` and imports were checked in real Pyodide; other lessons
   were not played end to end.
4. The persona face and the scenes are coded SVG, not commissioned art.

## 7. Decisions already made (do not relitigate without new information)

- Grade band 5-6, 30 minutes core, `status: "published"` so demo-room students can open it.
- Three levels with Level 1 as the minimum, one new idea per step, at most two check moments.
- `print(number, "x", i, "=", number * i)` instead of the deck's `str(...) + " x " + ...`.
- The list activity keeps a plain list, not a list of tuples.
- Concept ids: `print`, `variables`, `user-input`, `loops-for`, `range`, `functions`,
  `function-args`, `lists`. **Never `function-calling`**: that is the Gen-AI tool-calling concept.

## 8. Likely next tasks

- The real-Pyodide check on the preview (§6.1), then fix whatever it shows.
- Merge production into the branch, rerun §5, open the PR to `claude/relaxed-galileo-vspgn`
  (blast radius B: new component + gated workspace edits; no migration; rollback = revert).
- Optional: a grader op that can force step 9 (for example a call-count or parameter-count
  check), then drop the `forcingProof: "weak"` flag.
- Optional: the teacher guide the feedback report asked for, if Suneet changes his mind.

## 9. Prompt to hand another agent

> Work in `loadingpeacefully/class-lab` on branch `agent/g5-6-python-demo`. Read
> `docs/times-table-machine-HANDOFF.md` first, then `CLAUDE.md`, then
> `docs/g5-6-python-express-demo.md`. The project is the Grade 5-6 "Times-Table Machine"
> Python-blocks demo lesson (`times-table-machine`). Never push `claude/relaxed-galileo-vspgn`
> or `main`. Run the gates and both proofs in the handoff's §5 before claiming anything works.
> Your task: <fill in>.
