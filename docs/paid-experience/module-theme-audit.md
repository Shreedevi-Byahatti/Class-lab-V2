# "Game Maker" Theme — Pre-mortem & Cross-Lesson Handling

*A skeptical audit of the Module-1 theme. For each way it can fail, the **invariant** that
must hold **every lesson** to keep it alive — and what that means early / mid / late. Verdict
at the bottom: viable, but two risks are load-bearing.*

---

## R1 — The payoff is back-loaded (the most dangerous one)

**Where it fails:** The killer concept-mapping (events/conditionals/score) only kicks in from
~Lesson 6. The first 4–5 lessons — Commands, Sequence, Debugging, Loops — are *moving a
character to a goal*. That's a **maze**. So the first third feels exactly like Robo, just
labeled "your game," and the child won't *feel* like a game maker until they can press a
button and play. Promised game-making, delivered maze-walking → bait-and-switch.

**The fix (invariant, every lesson): the cabinet is real from minute one, and the front arc
is honestly named "build the game" not "play the game."**
- It's a *game-dev order*, and we say so: **"first you build the hero and the world, then you
  make it playable, then you add rules and score."** Real studios build levels before
  controls — that's the story, not a cover-up.
- From **L1** the screen is an **arcade cabinet**: Pip animates, there's sound, a score
  readout (showing 0), a "win" flourish. The *frame* is a game even when the *mechanic* is
  simple. Each early lesson ends with "press Play and watch your game run."
- **Early (L1–4):** "you're building your game's hero + first level." **Mid (L5–8):** "now you
  make it playable — controls, rules, score." **Late (L9–12):** "now design your own."
- Honesty about identity: the maker badge *grows*; we don't pretend a 6-year-old designs a
  game on day one.

---

## R2 — The engine can't cash the check (the other load-bearing risk)

**Where it fails:** "Playable games" = real-time controls (press→jump), live score, level
design, a Game Jam others can play. ClassLab is **maze/turn-based** today. If we can't build
real-time input + score + a shareable play surface, the theme collapses — you can't run a Jam
of games that don't play.

**The fix (invariant): every lesson's mechanic must be expressible in ONE data-driven game
canvas, and the canvas capability is built *before* the lesson that needs it.**
- **Define "game" minimally for G1:** even **turn-based** ("write the program, press Play,
  watch Pip win/lose with a score") is a legitimate game cabinet. We do *not* promise
  real-time arcade physics for 6-year-olds.
- **Phase the engine to the ladder:** L1–4 (commands/sequence/debug/loops) ride the existing
  maze/tile + pixel stage — *buildable now*. The **event + score overlay** is a contained
  build that must land *before L6*. A light **real-time control** mode lands before the
  capstone. Each is small and reused by every later lesson.
- **One canvas, authored as data** (level/rules/score as `stageConfig`, like maze today) so
  lessons are content, not bespoke code.

---

## R3 — "You're the maker" is partly a fiction

**Where it fails:** A 6-year-old can't *design* a game; BrightChamps' "builds" are guided
remixes. If we sell authorship but deliver follow-the-steps, the agency rings hollow.

**The fix (invariant): every lesson gives ONE bounded, real creative choice — never zero,
never open-ended.**
- The build is scaffolded, but the child *decides something that visibly changes their game*:
  pick the hero, choose the rule (coin = +1 **or** +5?), set the score-to-win, choose the
  obstacle. Small, constrained, but **theirs and visible**.
- Agency **widens** with the ladder: L1–4 = pick-from-2 choices; L5–8 = tune rules/values;
  **Create/Capstone = open design**. Honest, growing ownership — not a fake "you made it all."

---

## R4 — Accumulation is fake (one giant game OR ten disconnected ones)

**Where it fails:** "Pieces reuse across all 12 lessons" is hard to engineer and hard for a
kid to track. If each lesson is a separate game, the arcade is just BrightChamps' disconnect
collected in one room. If it's one growing game, it becomes an unmanageable codebase for a
6-year-old.

**The fix (invariant): accumulation is per-CABINET, not global. ~3 anchor cabinets, each
grown across ~4 lessons, finished on a Build Day.**
- The arcade has **a few cabinets**, not 12 games and not 1 mega-game. Cabinet 1 (a runner)
  is built L1→Build-Day-1; Cabinet 2 (a catch game) L6→Build-Day-2; Capstone = your own.
- **Reuse is *within* a cabinet** (the coins you spawned in L4 are the coins you score in L8 —
  *same game*), which is tractable to build and obvious to the child. Cross-arcade "connection"
  is the **shared canvas + shared hero (Pip)**, not shared code.
- The hub is a **lightweight arcade map** (cabinets lit/unlit) — a saved gallery, not a giant
  editable project.

---

## R5 — Failure & competition can demotivate 6–8s

**Where it fails:** Games have losing. "If hit spike → game over," scores, a "Jam" → stakes
and comparison that can discourage anxious or struggling first-graders.

**The fix (invariant): every lesson, failure is instant-retry + playful, and nothing is
compared between kids.**
- "Game over" = Pip bonks, giggles, **resets in one tap**. Debugging is "find the glitch,"
  never failure. Score is **personal** (beat your own), never a leaderboard.
- The **Game Jam is a showcase, not a contest** — *every* child's game is played and
  celebrated; there are no winners/losers.

---

## R6 — Pip ≈ Robo re-skin (the thing just rejected)

**Where it fails:** "A sprite that comes to life as you code it" is the same device as
"Robo wakes up." Reads as a re-paint of the rejected theme.

**The fix (invariant): lead with the MAKER frame, not the mascot. The differentiator is the
*audience and output*.**
- The hook is **"you make games other people play,"** not "help a character on its journey."
  Pip is a *tool/star in your games*, kept light — not the protagonist of an adventure.
- What makes it genuinely different from Robo: the **output is games**, the **payoff is others
  playing them**, and the child is an **author**, not a helper. Keep that front and center
  every lesson so it never collapses back into "Robo with a hat."

---

## R7 — Authoring burden vs content-velocity

**Where it fails:** A consistent game canvas + interlocking cabinets is more to author than
maze JSON, working against the content-velocity goal.

**The fix (invariant): the game is authored as DATA in one schema; no bespoke code per lesson.**
- Level layout, rules, score, win/lose → a `stageConfig`-style schema validated like lessons
  today. Reuse the tile/pixel engine. A new lesson = new content rows, not new components.
- Per-cabinet accumulation is a **content structure** (a cabinet = a config that grows), not
  custom engineering each week.

---

## R8 — Over-indexing on screen time

**Where it fails:** A "make games" frame can crowd out the unplugged, real-life teaching
(PB&J = sequence, alarm = event) that actually works for 6–8.

**The fix (invariant): the game is the BUILD half only; every lesson still opens unplugged.**
- The 45-min model holds: **Spark → Show (unplugged concrete-first) → Build (the game) →
  Stretch → Share**. The concept is *felt off-screen first*, then built into the game.

---

## The cross-lesson invariant sheet (the rules that keep the theme alive)

Every lesson must satisfy all of these — this *is* the "handle it across all lessons" answer:

| # | Invariant (holds **every** lesson) |
|---|---|
| 1 | The screen is an **arcade cabinet from minute one** (Pip animates, sound, score readout) |
| 2 | The build is **one small mechanic** in **one consistent canvas** (no new lab to learn) |
| 3 | Exactly **one bounded creative choice** the child makes (agency widens over the arc) |
| 4 | Accumulation is **per-cabinet** (~3 cabinets across the module), reuse **within** a game |
| 5 | Failure is **instant-retry + playful**; score is **personal**; no kid-vs-kid comparison |
| 6 | Lead with **"games others play"** (maker/author), keep Pip light |
| 7 | The game is **authored as data** in one schema — content, not bespoke code |
| 8 | The lesson **opens unplugged** (concrete-first); the game is the build half |
| 9 | The lesson's mechanic is **expressible in the current canvas capability** (engine phased ahead of need) |

---

## Verdict

**The theme is sound on the thing that matters most — concept fit — and survives the audit
*if the invariants hold*.** Two risks are genuinely load-bearing and could kill it:

- **R1 (back-loaded payoff):** handled by naming the front arc "build the game" honestly and
  making the cabinet real from L1 — but if we ignore it, lessons 1–4 *are* just Robo's maze.
- **R2 (engine):** handled by a minimal turn-based definition + phasing the event/score/
  realtime canvas ahead of need — but if the canvas slips, the Game Jam is hollow.

Everything else (agency, accumulation, failure-tone, re-skin, authoring, screen-time) is a
solved problem *given the invariants*. **Recommendation: keep the theme, adopt the 9
invariants as non-negotiable per-lesson constraints, and treat R1 + R2 as the two things to
de-risk before authoring.**
