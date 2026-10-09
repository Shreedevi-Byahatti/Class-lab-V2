# Prompt for Codex: second-eye review of the redesigned "Teach the Machine" lessons (G1-2)

You are reviewing a children's coding lesson module as an independent second reviewer. Be skeptical.
The author of these lessons (another AI agent) has already played some of them and written notes. Do
not simply agree with those notes. Form your own view, and say where you think the author is wrong.

## Who it is for
ClassLab: a live product used in real classrooms by children aged 6-8 (Grades 1-2). Many teachers are
Indian ESL teachers who share their screen. The module is "Teach the Machine": a child teaches a tiny
AI to tell ⭕ circles from 🔺 triangles, tests it, gets it fooled, fixes it, and finally makes it do
something with blocks. The mentor character is Concy.

## Where the right code is (important: there are OLD versions elsewhere)
- Review ONLY this worktree: `/Users/suneetjagdev/class-lab/.claude/worktrees/blip-l6-l9`
- Branch `agent/ttm-redesign`, commit `2602c733` (also pushed to `origin/agent/ttm-redesign`).
- Do NOT review `claude/relaxed-galileo-vspgn` (production) or `main`. They hold the OLD lessons with
  the same file names, and a review of those would be worthless.
- Check before you start: `git -C <worktree> rev-parse --abbrev-ref HEAD` must print `agent/ttm-redesign`.

File ids are persistence keys, so the content moved off its original file. The map is:

| Lesson | Title | File (`client/src/data/projects/`) |
|---|---|---|
| L1 | Meet the Guessing Machine | `doodle-l1-two-jobs.json` |
| L2 | Teach Your Own AI | `doodle-l2-teach-it.json` |
| L3 | Test It With New Drawings | `doodle-l3-tester.json` |
| L4 | Trick It! | `doodle-l4-which-way-up.json` |
| L5 | Fix It! | `doodle-l5-mixed-up-tray.json` |
| L6 | The Sneaky Wrong Card | `doodle-l6-mystery.json` |
| L7 | Things It Never Learned | `doodle-l7-make-it-do.json` |
| L8 | Make It Do Something (blocks + world) | `doodle-l8-studio-swap.json` |
| L9 | A Friend's Turn | `doodle-l9-ready-for-guests.json` |
| L10 | (legacy, deliberately NOT redesigned) | `doodle-l10-expo.json`: **out of scope** |

Read these first:
- The spec: `docs/ai-studio/g1-2/teach-the-machine-redesign.md` (Part B, plus an "As built" note per
  lesson). Judge the lessons against what the spec says each one should teach.
- Story decks: `client/src/data/projects/doodle-l1-two-jobs-slides.ts`, `doodle-l2-teach-it-slides.ts`,
  and `doodle-l3-l6-slides.ts` (which despite its name holds L3-L10), wired in
  `client/src/data/projects/onboarding.ts`. Deck pictures are in `client/public/tiny/doodle/beats/`.
- Boards: `client/src/lib/blockly/stages/Doodle*.tsx` (DoodleBench, DoodleBenchKit,
  DoodleInteractions*, DoodleFixBoard, DoodleCheckTrays, DoodleFriendBoards, DoodleTrickCards,
  DoodleTrickyList, DoodleRecordDiagrams, DoodleDiagrams), `WorldStage.tsx` (L8), the block runner in
  `client/src/components/workspace/AppLabPanel.tsx`.
- The child's record: `client/src/lib/doodle/` (ledger, fold, trays, checkGate, worldSeed). Every lesson
  reads what the earlier lessons recorded.
- The author's own notes so far (L1-L5 full, L6 partial):
  `docs/ai-studio/g1-2/playthrough-2026-10-08.md`.

## How to run it (safely)
- This worktree has NO `client/.env`, so the client cannot reach the production database. Keep it that
  way. **Never** run `pnpm dev` from the main checkout `/Users/suneetjagdev/class-lab`: its env files
  point at production and real classroom data.
- Start the client only: `cd <worktree>/client && npx vite --port 5187 --strictPort`. If port 5187 is
  already taken, a server for this worktree is probably already running; check it serves this branch
  and reuse it.
- Open each lesson as `http://localhost:5187/projects/<file id>?bypass=on` (a dummy backend, no login).
- Play as ONE new child: clear localStorage once, then play L1 → L9 in order. Later lessons only make
  sense with the record the earlier ones left (trays, Tricky List, fixes).
- Do not call any AI or image provider, and do not run scripts that need API keys.
- Optional static checks, all safe: `pnpm typecheck`, `pnpm validate:lessons`, `pnpm test:client`,
  `pnpm check:doodle`, and with the client up `PORT=5187 node scripts/doodle-playtest.mjs` and
  `PORT=5187 node scripts/world-playtest.mjs`.
- Test three window sizes: 1366×768 (a school laptop), 1024×768 (a tablet), and about 800×470 (a small
  pane).

## What to review, in priority order
1. **Screen density and layout (Suneet's main complaint).** On L6 step 1 he saw a screen that is
   overcrowded and spills past the frame, two Concys on screen at once, and one screen holding the
   whole run → find → move → Teach → run-again loop. For EVERY step in L1-L9, check:
   - Does it fit without scrolling at each window size?
   - Is there exactly one Concy, or none?
   - Does the child have one job on screen at a time?
   - Are stale prompts or stale Concy lines left behind after the step is done?

   Where a screen fails, propose the cleaner design concretely: split it into steps, reveal stages one
   after another, or merge cards. Say which component and roughly how. This is the most important
   output.
2. **Does each board check the idea it teaches?** Or can a child pass by doing the very mistake the
   lesson is about? For example, the author found that L4 "Draw your own tricks" accepts an upright
   triangle when it asks for an upside-down one. Try wrong and careless input on purpose.
3. **Honesty.** Every summary, celebration and "It said …" row must match what actually happened in the
   child's record. Nothing may be stamped or claimed that the record does not show.
4. **Grade-1 reading level.** Short sentences, words a 6-year-old can read. No jargon such as "entry",
   "renamed copy", "dataset" or "model". One name for the AI ("Concy's AI" / "your AI").
5. **Quizzes.** Look for give-aways: the right answer is the only option with an emoji, or a wrong
   answer's hint states the right one. Look for questions repeated across lessons, and for wrong answer
   keys.
6. **Art.** The machine's screen stays blank. Concy is drawn as in the reference art. No text on cards.
   Older art sometimes shows children's faces, which the new rule forbids. Look at every picture.
7. **The arc across L1-L9.** Does each lesson add one new idea? Is anything taught before its lesson
   (for example "🚫 Neither group" appears from L1, but is taught in L7)? Is anything monotonous?

## Rules
- Review only. Do not edit code, commit, push, open a PR, or touch any other branch or worktree.
- Every claim needs evidence: a `file:line`, or what you saw on screen at a given window size (attach
  screenshots if you can). Mark anything you did not verify as "not verified".
- Severity: **P1** = the child is blocked, misled, or marked wrong for an honest answer, or the screen
  breaks. **P2** = confusing, but the child gets through. **P3** = polish.

## Output
Write the report to `<worktree>/docs/ai-studio/g1-2/codex-review-2026-10-08.md`:
1. A top-10 list across the module, worst first.
2. For each lesson and step:
   - what the child sees and does;
   - your findings with severity and evidence;
   - for each overcrowded screen, your cleaner layout.
3. "Where I disagree with the author's notes", with reasons.
4. "Not checked", listing anything you could not play.
