# Play kit: play any lesson in the real app, with no database

**Status: scratch tools, kept so they are not lost (2026-12-04).** Nothing imports these files and CI does not run them.
The proposal is to move them into `scripts/` in a small tooling PR (`docs/studio/QUESTIONS.md` Q18, Q19).

## Safety

- **Only the client runs.** The Supabase address is a dead local port. The browser lets through only the dev server's
  own files: `/api` and every other origin are refused.
- **Values set in the shell win over `.env` files in Vite.** [Likely] That keeps this safe even on a laptop whose `.env`
  points at production. Check it once there before relying on it.
- **Never run `pnpm dev`** (client plus API) for this.

```bash
cd client && VITE_SUPABASE_URL=http://127.0.0.1:9 VITE_SUPABASE_ANON_KEY=dummy npx vite --port 5243 --strictPort
```

## The tools

| File | What it does |
| --- | --- |
| `play.cjs` | Plays one lesson as a child (details below), then writes `report.json` and a screenshot of each moment |
| `tiny-solutions.cjs` | Writes block solutions for the 61 tiny and Robo levels that have only a written `intendedSolution` |
| `sizes.cjs` | Opens the first screen of every step at one size. Reports page-wide scroll and text cut off by its box |
| `teacher.cjs` | Screenshots the two offline teacher views: the key preview (6 demo lessons) and the rail brief (Teach the Machine L1-L3) |
| `maps.cjs` | Prints each maze level as text (`S` start, `T` target, `#` blocked, `c` collectible), to write or check a solution |
| `pw-shim.mjs` | A preload. It lets the repo's own Playwright scripts launch this machine's browser, unmodified |

**What `play.cjs` does, in order:**
1. Opens the story: the cover and every slide.
2. Selects each step.
3. Pages every slide.
4. Answers every quiz: the first question wrong, then right.
5. On a code step:
   - loads the solution onto the real Blockly canvas;
   - presses Play, or Check on web block steps;
   - reads the app's own saved progress (`completedTaskIds`) to see whether the step counted as done.

## Running

```bash
node docs/studio/play-kit/tiny-solutions.cjs /tmp/sol
```

```bash
PW_CHROMIUM=/opt/pw-browsers/chromium node docs/studio/play-kit/play.cjs tiny-l3-loops /tmp/plays/tiny-l3 1470x695 /tmp/sol/tiny-l3-loops.json
```

```bash
PW_CHROMIUM=/opt/pw-browsers/chromium node docs/studio/play-kit/sizes.cjs /tmp/sizes 1194x834 tiny-l1-signal doodle-l1-meet-ai
```

```bash
node --import ./docs/studio/play-kit/pw-shim.mjs scripts/doodle-l2-make-examples-walk.mjs http://localhost:5243 /tmp/walk 1470 695
```

`PW_CHROMIUM` is needed only where Playwright's own browser is missing. The repo pins Playwright 1.56.1.

## What it cannot do

- **AI calls** (image generation, Concy). They are refused on purpose.
- **Python on Pyodide.** For the Times-Table Machine, use `scripts/pyblocks-browser-walk.mjs`, which runs the code with
  local `python3`.
- **The signed-in teacher's room view.**
- **Teach the Machine boards.** Use the repo's `scripts/doodle-l*-walk.mjs`, which know each board.
