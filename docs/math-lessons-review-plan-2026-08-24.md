# Maths lessons — external review triage & update plan

**Date:** 2026-08-24 · **Baseline:** `claude/relaxed-galileo-vspgn` @ `2334335` (live)
**Reviews:** `Fraction_Pizzeria_Review.docx`, `Maya's Tower Crew Review (1).docx`,
`Tiny's Candy Shop review (1).docx` — a page-by-page curriculum review across
**147 screens**.

**Status: analysis only. No code changed.**

---

## 1. What is live

| Lesson | id | Band | Est. | Tasks | Stage | Coded figures |
|---|---|---|---|---|---|---|
| Fraction Pizzeria | `pizza-fractions` | Grade 3 | 40 min | 11 | `pizza` | `EqualPartsPizza`, `FractionBar` |
| Maya's Tower Crew | `maya-tower-crew` | Grade 2 | 30 min | 11 | `tower` | `pv-*` in `LessonDiagrams.tsx`, `PlaceChart` |
| Tiny's Candy Shop | `candy-shop-combos` | K–1 | 30 min | 10 | `candy` | `learnBoard`, `handBond`, `bondStaircase`, `tenFrame`, `bondScene` |

Reviewer severity totals:

| | Critical | Major | Minor | No issue |
|---|---|---|---|---|
| Pizza | **7** | 18 | 20 | 1 |
| Tower | 0 | **23** | 24 | 3 |
| Candy | 0 | 8 (+2 moderate) | 17 | 12 |

7 critical + 46 major is a lot, but they collapse into far fewer *causes* — see §3.

---

## 2. Verification pass — I checked the claims before planning against them

Per the truth contract, every claim below was checked against live code or the
supplied screenshots. **Three reviewer claims are wrong**, and they matter,
because acting on them would have burned real effort.

### Confirmed (fix these)

| Claim | Verdict | Evidence |
|---|---|---|
| Tower expanded-form cards state `1 + 4 = 14` | **CONFIRMED** | `LessonDiagrams.tsx:895` — `PvPlaceBox` draws `{digit}` at **fontSize 44**, `= {value}` at **13**; `PvNumber` joins with `+`/`=` at 30. Screenshot `image11.png` shows `1 + 4 = 14` as the largest thing on screen. |
| Zero card reads "holds the place", not a value | **CONFIRMED** | `LessonDiagrams.tsx:901` — `{ph ? "holds the place" : \`= ${value}\`}` |
| Recap art doesn't match its values | **CONFIRMED** | `image23.png`: floor drawn ~7 windows, tower ~10 — labelled `= 10` / `= 100` |
| Tower instruction names the small word | **CONFIRMED** | `TowerCrewGame.tsx:312` `Tap the ${…"TOWERS":"FLOORS":"ROOMS"} box!` vs `:517-520` cards render `cap="HUNDREDS"` with `sub="TOWERS"` |
| "Not that box!" gives no reason | **CONFIRMED** | `TowerCrewGame.tsx:247` |
| Comparison tags say "more" not "greater" | **CONFIRMED** | `LessonDiagrams.tsx` `PvCompare` → `TagPill … label="more"` |
| Answer-reveal teaches nothing | **CONFIRMED** | `ConceptBeats.tsx:1018` hardcoded `The answer is highlighted above 👆`. No per-question reveal field exists in the schema. |
| Candy lets the total blow past the target (16/5) | **CONFIRMED** | `CandyStage.tsx:508` `maxPerTray = config.maxPerTray ?? 16` — cap is **per jar**, not the target. Two jars ⇒ up to 32 against a target of 5. |
| Pizza fourths activity passes through a **thirds** state | **CONFIRMED** | `PizzaStage.tsx:712` `addPiece` steps `1→2→3→4`; each tap re-partitions the whole into *n* equal parts |
| Pizza teaches fraction-of-a-set (off-grade) | **CONFIRMED** | `pizza-fractions.json` task 5 `{scene:"topping", spots:8, topNumerator:1, topDenominator:4}`; task 8 `{scene:"capstone", spots:8}`; test beat `t9b3` "8 mushrooms, half of them". Outcome skill "Take a fraction of a set of toppings". |
| The capstone pizza is uncut | **CONFIRMED — worse than described** | `image42.png`: no cut lines at all; 8 scattered dashed spots. "1/2 pepperoni" = 4 of 8 spots. Nothing on the finished pizza shows 1/2. |
| Comparison stems omit the same-whole condition | **CONFIRMED** | `t9b4` "Which slice is **bigger**, 1/4 or 1/8?" — no "same size" anywhere in stem or `say` |
| Candy make-a-ten figure doesn't show make-a-ten | **CONFIRMED** | `t6b1` figure is `{kind:"bondScene", whole:13, a:8, b:5}` — a plain bond. The `say` text describes 8+2+3; the picture doesn't. |

### Wrong or stale — do **not** action

| Claim | Verdict | Evidence |
|---|---|---|
| "No feedback exists for '4' at all"; "8/4 receives no feedback"; "No feedback is provided for any option" (pizza, ×4 screens) | **FALSE** | Every option in all three lessons already has `feedback`. Counted: pizza 38/38, tower 33/33, candy 30/30. The reviewer saw the *reveal* state (which is genuinely bare) and inferred missing option feedback. **The fix is the reveal, not 20 new feedback lines.** |
| "Selecting 1/8 already triggers wrong-answer feedback, then BIGGER! lights green" | **Diagnosis wrong, observation valid** | `PizzaStage.tsx:1131` `wrong = tries > 0 && …` — feedback fires only *after* confirm. But after a wrong confirm `picked` stays selected and `confirmReady` stays true, so the wrong card keeps its gold ring beside a live button. Real, but a much smaller fix than "remove the button". |
| "Each floor shows about 5 rooms instead of 10" | **FALSE for the game** | `TowerCrewGame.tsx:422` renders `Array.from({length: 10})` segments per slab. The complaint is valid only for the *concept diagrams* (`PvRecap`), not the activity. |

---

## 3. The real finding: 53 screens, three causes

Nearly every Critical/Major reduces to one of these. This is what makes the work
tractable.

### Cause A — the words are right, the picture contradicts them
The single most repeated finding, and it appears in all three reviews.
`10 + 4 = 14` in the prose above a figure reading `1 + 4 = 14`. A caption saying
"ten rooms make the floor" over art showing rooms hovering above a *different*
floor. "Make a ten, then a few more" over a figure that just shows 8 + 5. A
capstone ordering `1/2 pepperoni` on an uncut pizza.

At ages 6–9 **the picture wins**. Every one of these teaches the opposite of its caption.

### Cause B — the answer-reveal is a dead end
One hardcoded string, `ConceptBeats.tsx:1018`, shared by **every lesson in the
product**. The child who has failed twice — the one who most needs the
explanation — is the only one who gets none. The reviewers flagged this ~12 times
across three documents without realising it was one line.

### Cause C — instructions name a different word than the UI shows
`Tap the TOWERS box!` over a card captioned `HUNDREDS`. `Tap to drop rooms` over a
button reading `+ Add a room`. Early readers hunt for the word they were told.

---

## 4. Debate — what I disagree with the reviewer about

Taking all 114 recommendations at face value would be the wrong call. Four places
where I'd diverge:

### 4.1 The pizza capstone: **convert, don't delete** ⚠️ *main disagreement*
The reviewer is right on the maths. CCSS 3.NF.A.1–3 is explicitly *parts of one
whole*; `a/b of a set` is 4.NF.B.4c / 5.NF.B.4. The lesson teaches off-grade
content and then **assesses** it. That must go.

But the recommendation — "remove this screen and the sequence that follows" —
would delete the **capstone**, the culminating build, and take a third of the
lesson with it. That trades one defect for another.

The reviewer's own better idea is buried in a later screen: rebuild it on a *cut*
pizza. Four equal slices, the child assigns a topping to each — 2 pepperoni,
1 mushroom, 1 olive. Same mechanic, same joy, same "signature pizza" payoff, and
now it is in-grade **and** it makes `1/2 = 2/4` visible instead of asserted. Two
adjacent same-colour quarters do the teaching the current screen only claims.

**Recommendation: keep the capstone, re-base it on the cut pizza.** Delete only
the assessment item, which has no such redeeming path.

### 4.2 Candy overfill: the reviewer wants the wrong fix
"Prevent the student from adding beyond the target" appears five times, all Major.
But allowing over-add is deliberate — `CandyStage.tsx:33`: *"KEPT so the child
adjusts, never restarts"* — and **"Fix a total that is too small or too big" is a
declared learning outcome of this lesson.** Hard-capping at the target deletes a
stated objective.

The defect is the *magnitude*, not the existence. `maxPerTray ?? 16` against a
target of 5 permits 32/5. Correcting an 11-candy overfill is not productive
struggle; it's a UI accident.

**Recommendation: bound the overshoot instead of banning it** — cap each jar at
the target (worst case ~2× target, and typically a 1–3 candy correction). Keeps
the objective, kills the absurd state, one line.

### 4.3 ALL-CAPS: do it product-wide or not at all
Flagged ~10 times ("reads as shouting, Grade 2 children read all-caps more
slowly"). The readability point is legitimate. But caps are this product's
established emphasis convention across all 19 lessons. Fixing it in the three
maths lessons alone buys a readability gain and pays for it in
product-wide inconsistency.

**Recommendation: defer.** Log it as a product-wide typography decision. Not a
maths fix.

### 4.4 Art regeneration is a separate track, not part of this pass
A large share of Majors are "redraw it": SliceBot's slices drawn equal while the
caption says crooked; towers with 8 floors; celebration imagery spent before the
work. All real. All require the art pipeline, not a JSON edit.

Mixing them into a content pass makes the PR unreviewable and stalls the cheap
fixes behind the expensive ones. **Split them.** Note that the *coded* figures
(`PvRecap`, `bondScene`) are cheap and deterministic — those stay in the main track.

### 4.5 Also deferring
- **"Skip story" guarding** — the reviewer calls it a scoping question for the product owner. Agreed; not a content defect.
- **Counter restarts** (`1 of 5` story → `1 of 11` tasks) — an artifact of the slides/tasks split. Platform nav change; medium effort, low pedagogical payoff.
- **30/40-minute length + no save signal** — real, but a product concern. → `BACKLOG.md`.
- **K–1 band on Candy Shop** — genuinely ambiguous and an owner decision, not something to guess at. **Needs your call.**

---

## 5. The plan

Ordered by leverage-per-line, not by reviewer severity. Each phase is its own PR
against `claude/relaxed-galileo-vspgn`.

### Phase 0 — two shared fixes, ~13 screens · **highest leverage**

**0a · `PvPlaceBox` / `PvNumber` — put the true statement in the biggest type**
Swap the type scale: `200 + 30 + 4 = 234` at card size, digits demoted to small
chips above with their place labels. Zero card becomes `tens (floors) = 0`,
keeping the dashed border.
*Fixes tower screens 11, 16, 26, 31, 42 in one edit.*
Blast radius **A** — verified `pv-*` is used by `maya-tower-crew.json` **only**.

**0b · authored answer-reveal**
Add optional `reveal` to the question-beat schema; render it in `ConceptBeats.tsx:1016-1020`,
falling back to today's string when absent. Then author reveal lines for the
maths lessons.
Blast radius **B** — the renderer is shared by every lesson. Additive and
backward-compatible, but it needs `validate:lessons` + a preview check.

### Phase 1 — pizza scope correction (all 7 Criticals)
1. Re-base the capstone (`t8`) on a cut pizza — 4 slices, one topping each (§4.1).
2. Convert `quarter-olives` (`t5`) from *1/4 of 8 spots* to *1/4 of the pizza* (1 of 4 slices).
3. Replace test item `t9b3` (half of 8 mushrooms) with the comparison item the reviewer proposes — comparison is currently **untested** despite being the lesson's headline skill.
4. Drop "Take a fraction of a set of toppings" from `outcomes.skills`; fix the subtitle to carry the same-whole condition.
5. Remove the thirds state: `addPiece` goes `1 → 2 → 4` (halve, then halve again — which is also how you actually cut a pizza).
6. Correct the recap's mislabelled circles and the overgeneralised closing rule.

### Phase 2 — copy & correctness sweep (data-only, no code)
Cheap, safe, individually small. Grouped per lesson:
- **Tower** — "more" → "greater"; reasons on every blocked tap ("406 has 0 floors, so the floors box stays empty"); hint names the maths word; the false rule *"first place means hundreds"*; the invented *"floors place"*; title reading 234 during a 462 question; the 406 option set where two options say the same thing.
- **Pizza** — same-whole condition on every comparison stem; "Great guess" → "Good thinking"; `fair` vs `equal` disentangled; word-problem screens pose an actual question.
- **Candy** — box/jar terminology settled; "Give Finn **her** box" → "his"; subtitle and the three learning goals given mathematical descriptions; the unexplained jump to 13 framed as an extension.

### Phase 3 — candy overshoot bound (one line, §4.2)

### Phase 4 — coded-figure truth pass (Cause A, the parts that are code)
- `PvRecap`: floor = 10 countable rooms, tower = 10×10 = 100, sized so ×10 *looks* like ×10.
- Candy `bondScene` for 13: show `8 + 2 → 10`, then `+3 → 13`, instead of a flat 8 + 5.

### Phase 5 — art regeneration (separate track, §4.4)
SliceBot's unequal slices · 10-floor towers wherever a building is drawn ·
celebration imagery moved to the end and replaced with launch/anticipation art at
the start (both pizza and tower).

### Gates
Every phase: `pnpm typecheck` + `pnpm build` + `pnpm validate:lessons`, plus a
local preview of each touched screen before "done" (house rule — no UI change
ships unseen). Phase 0b additionally needs a regression check on a non-maths
lesson, since the renderer is shared.

---

## 6. Open questions for you

1. **Candy Shop grade band** — K–1 spans two bands and the reviewer flags the entry point as unclear. Your call, not mine to guess.
2. **Capstone: convert or delete?** I recommend convert (§4.1). This is the one place I'd push back hardest on the reviewer.
3. **Phase order** — Phase 0 is the best value, but Phase 1 clears all 7 Criticals. If external scrutiny is imminent, lead with Phase 1.
4. **ALL-CAPS** — product-wide decision, or leave as is?
