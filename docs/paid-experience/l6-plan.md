# L6 · Crumbs for the Road (Variables) — complete plan to the L1–L5 bar

## Where L6 is now (verified)
10 steps, eval PASS 0/0, and **already strong**: the concept is genuinely **forced** — the home door stays LOCKED until the `Crumbs` variable reaches `gateCount`, so a kid can't just walk to the door; they must build the count. It has a real debug step (missing `add 1` inside the loop) and an open create step. Story + cliffhanger into L7 are in place.

Solution ladder (all gate-forced, good escalation):
`gateCount` 1 (guided) → 3 (add per crumb) → 5 (add inside a loop) → 6 (count-first) → 4 (debug) → 8 (challenge) → 5 (create).

## Gaps vs the bar (what makes it "below bar")
1. **All 4 story images 404** — `garden-wide`, `crumbs`, `basket-full`, `leaf-jungle`. (Same as L5 before the fix.)
2. **Concept scenes are the old boxed `<Frame>`** (VarBox/VarCount/VarLife/VarYourTurn) — the sparse look you flagged.
3. **Only 1 checkpoint** (bar = 2). Missing a `big-check`.
4. **No `reflect` step** (bar = 1, before celebrate).
5. **No dedicated `unplugged` step** — the "fill a jar" analogy is only a beat inside the 13-min guided step.
6. **Guided step is 13 min** — too long for one puzzle for age 6 (QA flagged 8–9 min as already optimistic).
7. **Pib is barely present** (1 mention). L5's payoff was *rescuing Pib*; L6 should show Pib **traveling alongside** — the goal-becomes-companion beat the spine calls for.

## Target L6 — 12 steps, ~45 min
Same forced `gateCount` ladder (keep it — it's the strong part), re-shaped to the arc:

| # | Step | Type | ~min | What / why | Forcing |
|---|---|---|---|---|---|
| 1 | the-long-way-home | story | 2 | Tiny **+ Pib** in the garden; gate LOCKED, need crumb-energy | — |
| 2 | **fill-the-jar** (NEW) | unplugged | 4 | Body analogy: drop a bean per clap into a jar; the jar **remembers** the count. "A variable is a jar that holds a number." | — |
| 3 | whats-a-variable | guided | 7 | Walk to a crumb, `🍞 add 1`, watch `Crumbs 0→1`, door unlocks. (Trim from 13→7; the unplugged beat moves to step 2.) | gate 1 |
| 4 | gather-a-few | practice | 4 | `add 1` per crumb to reach 3 | gate 3 |
| 5 | **quick-check** | checkpoint | 2 | "What does the box do?" / "what does `add 1` do?" / "when does the door open?" | — |
| 6 | loop-to-gather | practice | 4 | `repeat 5 [ move, add 1 ]` — add **inside** a loop | gate 5 |
| 7 | how-many | practice | 4 | Count first, then loop to hold exactly 6 | gate 6 |
| 8 | fix-the-count | debug | 3 | `add 1` missing inside the loop → box stuck at 0, door won't open | gate 4 |
| 9 | make-your-own-gather | create | 4 | Open build to 5; **Pib helps** ("Pib carries the jar while you loop") | gate 5 |
| 10 | **big-check** (NEW) | checkpoint | 3 | variable vs loop · why `add 1` goes *inside* the loop · fix a miscount | — |
| 11 | **crumbs-count** (NEW) | reflect | 3 | A variable = a box that **remembers** a number; it **changes** with `add 1`; **count** carefully | — |
| 12 | you-did-it | celebrate | 2 | Gate swings open; cliffhanger → L7 wall of leaves | — |

(Drops the standalone `bonus-big-door` challenge to hold ~45 min; its gate-8 idea can fold into `how-many` as an optional star.)

## Work items
**Content (JSON):**
- Add steps 2 (unplugged), 10 (big-check), 11 (reflect); trim guided to 7 min; drop/fold bonus-big-door.
- Thread **Pib as companion** through the copy (story, create, celebrate) — the rescued friend now travels with Tiny.
- Grade-1 copy, 0 em-dashes, both checkpoints with valid keys + per-option feedback.

**Art / scenes (mirror the L5 fix):**
- Recompose **VarBox, VarCount, VarLife, VarYourTurn** from boxed `<Frame>` → full-bleed.
- Turn the 4 story slots into **full-bleed scenes now** (garden-wide, crumbs, basket-full, leaf-jungle) so nothing 404s; write PNG prompts (`l6-story-image-prompts.md`) for the optional real-art upgrade — with **Pib visible beside Tiny**.

**Engine:** none required — `gateCount` / `changeVar` / `var_change_crumbs` all exist and work. (A gameplay *companion sprite* for Pib on the board would be a nice stretch but needs MazeStage work; plan keeps Pib in story/scene copy for now.)

**Verify:** `eval` 0/0 (gate ladder solvable, arc present, ≤45 min) · `validate:lessons` · `typecheck` · `build` · every image slot resolves (scene or PNG).

## Open question for you
The forced `gateCount` ladder and the story are good — this is a **polish-to-bar** pass, not a redesign. Two calls I'll make unless you say otherwise: (a) recompose scenes + swap the 4 story slots to full-bleed scenes now (real PNGs later, prompts provided), and (b) keep Pib as a story/copy companion this pass (a board-sprite companion is a separate engine task). Say the word and I'll build the 12-step L6 and gate it.
