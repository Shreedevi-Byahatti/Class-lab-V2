# Differentiation & Checkpoints — the ClassLab story-world model

*The one gap where BrightChamps is genuinely ahead of us: every activity is differentiated
(3 pace lanes) and gated by a checkpoint after every block. This doc defines how we close that
gap inside the Tiny story-world — honestly, given what the engine can and can't do today.*

---

## 1. The honest engine reality

A ClassLab lesson is a **linear list of steps**; the engine has **no adaptive pacing** (it
can't auto-assign a child to a lane, branch, or skip). So — exactly like BrightChamps, whose
differentiation is **teacher-led from the deck** (the teacher picks puzzle ranges per lane) —
ours is **teacher-led + content-scaffolded**, not auto-adaptive. The levers we actually have:

| Lever | Lane it serves | Status |
|---|---|---|
| **Progressive hints** (per step, 2 levels) | Support | EXISTS |
| **Replay the concept slide** (‹ › nav re-watches the teach) | Reteach | EXISTS |
| **Challenge Bank** (extra harder puzzles, same world, no new concept) | Stretch | authored as content / teacher-routed |
| **Per-step support / stretch guidance** (in the lesson CSV) | All | authored |
| ~~Auto-adaptive pacing / per-child lane assignment~~ | — | **NOT built — future engine + teacher-dashboard feature** |

Calling out the missing piece plainly: until we build a pacing/dashboard layer, "lanes" are a
**teacher move**, not an app feature. That is the same model BrightChamps ships — so it's a fair
match, not a fake.

---

## 2. The three explorer paths (story-themed lanes)

Instead of Slow / Medium / Fast, we name them in-world so the teacher (and child) feel them as
roles, not labels:

| Path | Who | What changes | Maps to |
|---|---|---|---|
| 🐣 **Helper** | needs support | both hints up front · teacher traces the route together · stop at the core goal | Slow |
| 🐭 **Trail** | on-track | the step as built · one hint if stuck | Medium |
| 🦅 **Pathfinder** | fast finisher | a Challenge-Bank bonus (longer / extra obstacle / fewest-blocks) · no hints | Fast |

The **core puzzle is the same for everyone** (no child is locked out); the paths change *how
much help* and *how much extra*, never the goal. Differentiation by scaffolding, not by
gatekeeping.

---

## 3. Checkpoints (story-themed, with reteach gates)

BrightChamps gates after **every** block (0–3 reteach · 4–5 continue · 6–8 stretch). We add
**two** gentle checkpoints per lesson — enough to catch a lost child, not so many it nags a
6-year-old. They are real in-app steps (teach stage + gated MCQ beats).

| Checkpoint | When | Gate |
|---|---|---|
| 🧭 **Compass Check** (mid-lesson) | after the "planning" act | 0 wrong → 🦅 Pathfinder bonus · 1 wrong → 🐭 continue · 2 wrong → 🐣 **replay the concept slide** before going on |
| ✅ **Quick Check** (end) | before the celebrate | same gate; 2 wrong → reteach the weakest idea, then celebrate |

A checkpoint is **not a test** — no marks shown to the child. It tells the *teacher* who needs
the reteach (replay the slide) and who's ready for the Challenge Bank.

---

## 4. The Challenge Bank (the Stretch lane, in-world)

Fast finishers pull from a bank of bonus puzzles in the **same kitchen**, no new concept —
exactly BrightChamps' "extra puzzles" idea. For Lesson 2:

| # | Bonus | Stretches |
|---|---|---|
| B1 | **Fewest blocks** — reach the door with the shortest plan | planning / efficiency |
| B2 | **Two doors** — plan a route that reaches one door, then the other | longer sequences |
| B3 | **The crowded floor** — a denser maze, no hints | independent planning |
| B4 | **Plan it blind** — say the whole plan aloud, then build it once, no edits | reading-ahead |

(Authored in the lesson CSV; a teacher routes Pathfinders here. When the engine grows optional
bonus steps, these become in-app.)

---

## 5. How it lands in the lesson data

- **Support** is already real: every step ships 2 progressive `hints`.
- **Stretch / Checkpoints / per-path guidance** live in `curriculum-csv/Lesson_02.csv`
  (support → on-track → stretch column per step + the two checkpoint rows + the Challenge Bank).
- **The mid-lesson Compass Check** is a real step in `tiny-l2-kitchen.json`.
- The future-work flag (auto-adaptive pacing) is tracked here so we don't pretend it exists.
