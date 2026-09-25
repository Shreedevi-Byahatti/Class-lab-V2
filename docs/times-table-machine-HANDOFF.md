# HANDOFF: The Times-Table Machine (Grade 5-6 Python-blocks demo)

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
```

Expected: `pyblocks-check: ALL PROOFS PASS` with one ⚠ (step 9, see §6), and the walk printing
`→ Step N of 12` after every action up to `s12 finish: true`. Console errors about
`saveProject 500` and `ERR_TUNNEL` are expected with no API and no CDN.

To play it as a person: the Vercel preview URL in §1, log in as a teacher, open the lesson, or
Rooms → New room → "🧮 The Times-Table Machine · Grades 5-6" and open a student link.

## 6. What is NOT verified, and known weak spots

1. **A real Pyodide run.** Nothing in this sandbox could reach the Pyodide CDN, so every run in
   the proofs used real python3 through a shim. The runtime path itself (`getPyodide`,
   `setStdin` with `window.prompt`, the prompt text arriving via flushed stdout) has never
   executed here. Suneet reported "code is not running" once on an early build without details;
   it was never reproduced. **First job for whoever picks this up: on the preview, press
   ▶ Run & Check on step 2 and report exactly what the Output band says.** If the prompt dialog
   shows generic text instead of "Which table?", the stdout flush assumption in
   `pyodide.ts` (`lastLine`) is wrong; the fallback design is a small Inputs box in the rail.
2. **Step 9 (`any-part-of-the-table`) forces nothing.** The grader has no op that can tell a
   three-input program from the one-input program of step 8, so pressing Run again passes. It is
   declared with `forcingProof: "weak"` and the proof reports it as a warning, not hidden.
3. **Production has moved.** Thirteen commits landed on `claude/relaxed-galileo-vspgn` after this
   branch was cut. `git diff origin/claude/relaxed-galileo-vspgn` shows unrelated deletions
   because of that; diff against the merge-base (`git merge-base HEAD origin/claude/relaxed-galileo-vspgn`)
   to see only this branch's work. Before a PR: merge production in, resolve, rerun everything.
4. **No teacher guide.** The product-feedback report asked for one; Suneet chose to skip it. The
   per-step `teacherNote`, `hints`, `commonError`, `teacherKey` fields exist and are checked.
5. **Blocks, not typing.** The source demo positions itself as text-based Python. This lesson is
   blocks that write Python with the code always visible, plus the typed step 11. That trade
   was made for the 30-minute slot; it is a product decision to revisit if parents read it as
   "Scratch again".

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
