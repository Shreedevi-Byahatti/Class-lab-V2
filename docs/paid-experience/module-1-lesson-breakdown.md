# Module 1 — "Game Maker" — 12-Lesson Breakdown

*The locked chapter breakdown, built on the agreed concept order, the "Game Maker" theme, and
the 9 invariants (`module-theme-audit.md`). Each lesson = one chapter, one concept, one
playable piece, its "I can" skills, one creative choice. 45 min · 2/week · ~6 weeks.*

---

## The three cabinets (how it accumulates — invariant R4)

The arcade fills with **3 cabinets**, each grown across ~4 lessons and finished on a Build
Day. This also phases the engine (R2) and stages the maker-identity (R1):

| Cabinet | Lessons | Arc | What the child feels | Engine |
|---|---|---|---|---|
| **1 · "Pip Runs"** (a runner) | L1–5 | **Build the game** (hero + level) | "I built a game world" | existing maze/tile + loops — *buildable now* |
| **2 · "Coin Dash"** (a catch game) | L6–9 | **Make it playable** (controls + rules + score) | "I can *play* my game" | **new** event + collision + score canvas |
| **3 · "Your Own Game"** | L10–12 | **Design your own** | "I made *my* game" | level-design + create template + share surface |

Front arc is honestly named *build*, middle *make playable*, late *design* — the real
game-dev order (R1).

---

## The 12 lessons at a glance

| # | Chapter | Concept | "I can…" | Playable piece built | Cabinet |
|---|---|---|---|---|---|
| 1 | **Switch On Pip** | Commands | give one exact command Pip obeys | Pip appears & moves on the cabinet | 1 |
| 2 | **The First Level** | Sequence | order steps so Pip reaches the goal | a level with a path + goal | 1 |
| 3 | **Fix the Glitch** | Debugging | find & fix a wrong step | the level works reliably | 1 |
| 4 | **Fill the Level** | Loops | repeat with a loop, not a stack | the level fills with coins/obstacles | 1 |
| 5 | ⭐ **Pip's First Game!** | *(combine)* | build, fix & finish a game | **Cabinet 1 — a finished runner** | 1 ✅ |
| 6 | **Hands On!** | Events | make Pip respond to *me* (press → move) | live controls — *now you can play it* | 2 |
| 7 | **The Rules** | Conditionals | make the game decide (if coin → +pt; if spike → over) | win/lose rules | 2 |
| 8 | **Keep Score** | Variables | use a score that changes | a live scoreboard | 2 |
| 9 | ⭐ **The Coin Dash!** | *(combine)* | build a playable game with rules + score | **Cabinet 2 — a finished catch game** | 2 ✅ |
| 10 | **Design a Level** | Nested loops / patterns | make a pattern (loop-in-loop) | a designed level / background | 3 |
| 11 | **Make It Yours** | Create | design my own game | your signature game | 3 |
| 12 | ⭐ **The Game Jam!** | *(showcase)* | finish & share; play others' | **the arcade opens — friends play your games** | 3 ✅ |

---

## Per-lesson cards

Each card: **Concept** · **"I can" skills** (the mastery checkpoints, evidence) · **Story
beat** · **Build** (the playable piece) · **One creative choice** (R3) · **Accumulates** ·
**Unplugged hook** (concrete-first, R8) · **Canvas needed** (R2).

### Cabinet 1 — "Pip Runs" (build the game)

**L1 · Switch On Pip — Commands**
- *I can:* give one exact command a computer follows.
- *Story:* Pip is a frozen sprite on a dark cabinet. Your first commands switch Pip on.
- *Build:* drag 1–3 move commands → press Play → Pip moves (sound + a score readout at 0).
- *Choice:* pick Pip's look/color (3 options).
- *Accumulates:* starts Cabinet 1.
- *Unplugged:* "Command Captain" — give a partner one exact instruction; they do it literally.
- *Canvas:* existing tile stage, turn-based — **now**.

**L2 · The First Level — Sequence**
- *I can:* put steps in order to reach a goal. *(Commands → practiced.)*
- *Story:* Pip needs to cross the first level to the goal flag — the order *is* the solution.
- *Build:* order commands so Pip walks the path to the goal; swapping two breaks it.
- *Choice:* place the goal (2 spots) or pick the path shape.
- *Accumulates:* Cabinet 1 gains a level + goal.
- *Unplugged:* order routine cards (socks→shoes) / a recipe.
- *Canvas:* tile stage — **now**.

**L3 · Fix the Glitch — Debugging**
- *I can:* find and fix a wrong step. *(Sequence → practiced.)*
- *Story:* Pip's program has a glitch — walks into a wall / misses the goal. Squash the glitch.
- *Build:* a broken sequence; use **Step** (run one block at a time) to find the bad block; fix; Pip wins.
- *Choice:* pick Pip's "fixed it!" celebration.
- *Accumulates:* the level now works reliably.
- *Unplugged:* a maze drawn wrong — trace red (wrong) vs green (right) to find the bad turn.
- *Canvas:* tile stage + a **Step-run mode** (small add) — near-now.

**L4 · Fill the Level — Loops**
- *I can:* repeat with one loop instead of stacking. *(Sequence/commands → practiced.)*
- *Story:* the level needs lots of coins — stacking blocks is exhausting; `repeat` fills it fast.
- *Build:* feel the pain of stacking, then replace with `repeat` to lay a row of coins / a climb.
- *Choice:* the repeat count and what's repeated (coins or blocks).
- *Accumulates:* Cabinet 1 fills with stuff.
- *Unplugged:* "repeat: clap 3 times" / stamp a row.
- *Canvas:* tile stage + loops (exist) — **now**.

**L5 · ⭐ Pip's First Game! — Build Day (portfolio)**
- *I can:* build, debug & finish a whole game. *(Combines L1–4.)*
- *Story:* Cabinet 1 lights up fully — Pip runs your level start to finish. Polish, name, share.
- *Build:* assemble level + debug + decorate with loops → a complete turn-based game; add a title.
- *Choice:* **open** — design your own level layout on the grid.
- *Accumulates:* **Cabinet 1 finished** (first portfolio project). *Proves the theme on today's engine.*
- *Canvas:* tile stage — **now**.

### Cabinet 2 — "Coin Dash" (make it playable)

**L6 · Hands On! — Events** *(the payoff lesson)*
- *I can:* make Pip respond to me — "when I press/tap → Pip moves."
- *Story:* until now you *programmed* Pip; now you give the **player controls** — Pip reacts to hands. *Now it's a game you play.*
- *Build:* "when [key/tap] → Pip jumps/moves"; control Pip live.
- *Choice:* the control (tap vs arrows) and Pip's action (jump vs dash).
- *Accumulates:* starts Cabinet 2 — a controllable Pip.
- *Unplugged:* "when I clap, you jump" (alarm clock, doorbell = event → action).
- *Canvas:* **NEW — input/event capability. Must land before L6 (the R2 milestone).**

**L7 · The Rules — Conditionals**
- *I can:* make the game decide — "if Pip catches a coin → +point; if Pip hits a spike → game over."
- *Story:* a game needs stakes. Add the rules.
- *Build:* `if touch coin → +1`; `if touch spike → game over (Pip bonks, instant retry)`.
- *Choice:* what's good/bad, and the reward.
- *Accumulates:* Cabinet 2 gains stakes.
- *Unplugged:* "if it's raining → umbrella" — if/then sorting.
- *Canvas:* game canvas + collision + branch.

**L8 · Keep Score — Variables**
- *I can:* use a score that changes — up when Pip catches a coin.
- *Story:* the game must remember points. Add the scoreboard.
- *Build:* a score variable; +1 per coin; shown on the cabinet; win at N.
- *Choice:* points-per-coin and the score-to-win.
- *Accumulates:* Cabinet 2 gains a live scoreboard.
- *Unplugged:* a tally that changes — count claps; a score going up.
- *Canvas:* game canvas + score variable + display.

**L9 · ⭐ The Coin Dash! — Build Day (portfolio)**
- *I can:* build a playable game with controls + rules + score. *(Combines L6–8.)*
- *Story:* Cabinet 2 lights up — a real game you control. Tune it, polish, share.
- *Build:* assemble controls + rules + score into a playable catch game.
- *Choice:* **open** — your coins, your rules, your win-score.
- *Accumulates:* **Cabinet 2 finished** (portfolio project 2).
- *Canvas:* full event+score game canvas.

### Cabinet 3 — "Your Own Game" (design & showcase)

**L10 · Design a Level — Nested Loops / Patterns**
- *I can:* make a pattern — a loop inside a loop builds a level grid / background.
- *Story:* a great game needs *designed* levels, not random. Lay one out with nested loops.
- *Build:* `repeat(repeat(...))` → a grid of blocks / a tiled background / row-by-row level.
- *Choice:* the pattern — your level's layout/decoration.
- *Accumulates:* starts Cabinet 3 — a designed level.
- *Unplugged:* a tiled floor / bead pattern (rows × columns).
- *Canvas:* tile layout via nested loops.

**L11 · Make It Yours — Create**
- *I can:* design my own game — pick the hero, rules, level, and win.
- *Story:* now *you* design a game from your pieces. Open creation.
- *Build:* choose mechanic (runner **or** catch), build a level, set rules + score — your own game.
- *Choice:* **fully open** (within the canvas).
- *Accumulates:* Cabinet 3 — your signature game.
- *Unplugged:* sketch your game on the LabBoard first (plan before build).
- *Canvas:* full canvas + a "make your own" template.

**L12 · ⭐ The Game Jam! — Showcase (capstone)**
- *I can:* finish, debug, and **share** my game; play others'.
- *Story:* the arcade is full — 3 cabinets lit. Open the doors; friends & family play *your* games.
- *Build:* finalize + polish; the **Game Jam** — classmates/parents play via share links.
- *Choice:* full ownership.
- *Accumulates:* **capstone portfolio + showcase.** Payoff: *"people are playing what I made."*
- *Canvas:* a **play-a-saved-game / share surface** (minimal — R2).

---

## Engine phasing (the R2 roadmap, derived from the breakdown)

| Phase | Lessons | Capability needed | Status |
|---|---|---|---|
| A | L1–2 | tile stage, turn-based move + goal | exists |
| B | L3–4 | + Step-run mode, + loops/collectibles | small adds |
| C | L5 | + level authoring + save/share (Cabinet 1) | small |
| **D** | **L6–9** | **input/events + collision + rules + score (the game canvas)** | **the milestone build — before L6** |
| E | L10 | nested-loop tile layout | small |
| F | L11–12 | create template + play-others/share surface | medium |

**Everything through Cabinet 1 (L1–5) ships on today's engine.** The one real build is the
**event+score game canvas (Phase D)**, needed before L6 — exactly the R2 risk, now scheduled.

---

## Invariant check (does every lesson hold the 9 rules?)

- **Cabinet from minute one (R1):** ✓ L1 opens on an arcade cabinet (Pip + sound + score readout).
- **One consistent canvas (R2):** ✓ same visual cabinet throughout; it *gains* capability at L6 (the honest "now playable" jump), never changes look.
- **One bounded choice (R3):** ✓ every card has exactly one; widens to open at L5/L9/L11.
- **Per-cabinet accumulation (R4):** ✓ 3 cabinets, reuse within each.
- **Playful retry / no comparison (R5):** ✓ bonk+retry; Jam is a showcase.
- **Maker frame (R6):** ✓ every chapter is "build/make/design *your* game."
- **Data-authored (R7):** ✓ levels/rules/score = stageConfig schema.
- **Unplugged open (R8):** ✓ every card has a concrete-first hook.
- **Mechanic fits current canvas (R9):** ✓ enforced by the engine-phasing table.

---

---

## Lesson Template — required fields (v2, post-BrightChamps audit)

Every lesson's detailed plan (see `curriculum-csv/Level_NN.csv`) MUST carry these. They close
the four gaps the BrightChamps comparison exposed — so each lesson is classroom-ready *without*
their drag. (We reclaim their ~10 min of platform-signup overhead and their lab-switching, and
spend it on practice instead.)

**A. Header block**
- Outcome ("I can…"), Cabinet goal, the ONE creative choice.
- **Words we learned** — 1–2 kid-defined terms (the vocabulary gap). *e.g. L1: COMMAND, PROGRAM.*
- **Brain break** — name where the stand-up/movement moment is (often the unplugged activity).
- Structure line — # of steps · 5 phases · # of core challenges + a Challenge Bank.

**B. Step table** — one row per step, columns:
`Step · Phase · Min · Teacher does/says · Student does · On-screen · Blocks/mechanic ·`
**`Pace: needs-support → stretch`** *(the differentiation gap — filled for every Build step)* `·`
**`Checkpoint (done · if stuck → reteach)`** *(the assessment gap — every checkpoint states what
counts as done AND the reteach move).*

**C. Challenge Bank** — 3–4 fast-finisher extras on the *same canvas, no new concept* (the
practice-volume gap). **Decision:** we do **3 core challenges everyone does + a bank the fast
lane pulls from** — rather than BrightChamps' 7 graded puzzles for all (their volume is *why*
they drag and overrun). Core path = mastery for struggling/average; the bank keeps fast kids
deep without forcing everyone through it.

**The 45-min shape (unchanged):** Spark (~5) → Show: unplugged + demo (~8) → Build: 3 rising
challenges (~22) → Stretch / bank (~5) → Share & name (~5).

**Gold standard:** `curriculum-csv/Level_01.csv` is built to this spec. The other 11 follow it.

---

*Next: bring **Levels 2–12** to the Level-1 v2 depth (step table + pace lanes + reteach + vocab
+ challenge bank), then move to authoring the lesson JSON.*
