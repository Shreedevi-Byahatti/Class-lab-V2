# Math Catalogue Roadmap — Grades 1–4

**Status:** 2026-08-20. Grade 4 (fractions) is being built now on `feat/g4-fractions`. Everything
else in this document is the **parked roadmap we resume after G4 ships.** This is a decision record,
not a spec — the per-lesson specs get written when each lesson is picked up.

**Origin:** a review of the internal "Demo Topic Selection (Grades 1–4, US Common Core)" document
against what we have actually shipped (Candy Shop G1, Tower Crew G2, Fraction Pizzeria G3), run
through an agreement filter (keep what's defensible, drop what isn't, fill the real gaps).

---

## 1. The catalogue we're committing to

| Grade | Primary | Second | CCSS | Status |
|---|---|---|---|---|
| **1** | **Candy Shop** — number bonds, friends-of-ten, make-a-ten | **Tens & Ones** | 1.OA.C.6 · 1.NBT.B.2 | keep + rework Candy |
| **2** | **Tower Crew** — place value, expanded form, compare, zero | **Regrouping within 100** | 2.NBT.A · 2.NBT.B.5 | keep + reuse Tower world |
| **3** | **Equal Groups → Area** (multiplication, distributive) | **Pizza** — fractions | 3.OA/3.MD.C.7 · 3.NF | build + keep |
| **4** | **Bridge-Builder** — build-from-parts + equivalence → add/subtract like denominators | *(future)* | 4.NF.A.1/A.2 · 4.NF.B.3 | **building now** |

---

## 2. Critique of the source document (what we kept / changed / dropped)

**Kept — the doc's strengths:** the "two *linked* topics, chosen for a before/after artifact" frame;
the tight pairs at G2 (Place Value → Regrouping) and G3 (Distributive → Area, where the area model
*is* the distributive property); the "correctness ≠ evidence" insistence (→ our platform track, §5).

**Dropped:**
- The **"3 routes per grade" (Demo A/B/C) fan-out** — premature (the doc's own §8 says build the
  primary first, add routes only when real diagnostic data justifies). Nine lessons is over-build.

**Reordered:**
- **G4 pairing.** The doc leads with Equivalent Fractions, but equivalence is *not* a prerequisite for
  adding like denominators — adding 3/8+2/8 needs only "a fraction is a count of unit parts"
  (4.NF.B.3a/b). The parent-WOW misconception (3/8+2/8=5/16) is exposed by counting parts, not by
  equivalence. So Ch1 = build-from-equal-parts (with equivalence seen by re-cutting), Ch2 = add by
  counting parts. Equivalence is the glue, not the load-bearing prerequisite.

**Strongly agreed and acted on:**
- **G3 must be multiplication.** It's the grade's whole point (additive → multiplicative reasoning),
  it's our single biggest catalogue gap (zero multiplication anywhere today), and it is **cheap** —
  `PizzaStage` already ships unused `ArrayScene` + `GroupsScene`. Pizza stays as the G3 fractions
  second lesson, so nothing shipped is wasted and G3→G4 becomes a clean fractions vertical.

**Doc inconsistencies to fix before any published artifact:** "45-minute" (header) vs "30-minute"
(§6/§9); "3–4 diagnostic questions" is thin to reliably separate strategies.

---

## 3. How our shipped G1–G3 actually align (CCSS reality, verified in the lesson JSON)

- **G1 Candy Shop** = number bonds / friends-of-ten / missing-part / make-a-ten-within-20 (1.OA.C.6,
  K.OA.A.3/A.4). **No place value** — only grazes 1.NBT.B.2 via teen numbers. → it's the doc's G1
  *alternate*; the "treat a ten as a unit" leap is missing.
- **G2 Tower Crew** = place value / expanded form / compare (2.NBT.A.1/A.3/A.4). Its "regrouping" is
  *unit composition* (10→1); there is **no add/subtract regrouping (2.NBT.B.5)** and no arithmetic.
- **G3 Pizza** = fractions + partitioning (3.NF.A.1/A.2/A.3, 3.G.A.2). **No multiplication.**

So for G1/G2 we built the first topic of the doc's pair and skipped the second; for G3 we built the
doc's *alternate* (fractions) not its *primary* (multiplication). The roadmap closes those gaps.

---

## 4. Build strategy per grade — create / reuse / rework (the key engineering call)

Do **not** build four lessons from scratch. One new engine, one scene-reuse, one world-reuse, one
rework — so the catalogue reads as one connected world-set:

- **G1 Tens & Ones = REWORK Candy** (not a separate lesson). Candy's ten-frame is the exact bridge:
  a full frame = 1 ten → "2 full boxes + 4 = 24". Extend the existing candy lesson/stage (mostly
  authoring + a light stage nudge to bundle/stack tens). One coherent G1 lesson:
  bonds → make-a-ten → *a ten is a unit* → tens & ones.
- **G2 Regrouping = REUSE the Tower world.** Regrouping *is* trading, and the tower already trades
  10→1. A new **sibling** lesson in the tower world with an add/subtract-with-trading mode (the doc's
  own "trading post" story). Reuse art + engine, add one stage mode. Do **not** fold into Tower Crew
  (would bloat a 30-min lesson).
- **G3 Multiplication = REUSE Pizza's hidden scenes.** `PizzaStage` already has `ArrayScene` +
  `GroupsScene` (equal groups + area). New lesson + new theme/art (tile-layer or garden: equal rows →
  area); the engine is largely done. Keep Pizza as the G3 fractions second lesson.
- **G4 Bridge-Builder = CREATE NEW.** The only grade with no reusable interactive engine (pizza is
  circular, tower is whole-number). New linear-plank/bridge stage + art; reuse only the
  `client/src/lib/fractions/FractionDiagrams.tsx` figure kit. **In progress.**

---

## 5. Platform track (SEPARATE — not lesson authoring)

The document's real differentiator ("evidence of transfer / strategy patterns / before-after /
teacher taps / parent report") is **platform** work, and today it does not exist beyond dormant
enum values and mocked types. Pursue as its own track, independent of the lessons:

- **Strategy/method capture** — math stages emit only `getResult: win|running`; even the candy
  board's chosen split (`t1`/`t2`) is discarded. No per-attempt/time/retry telemetry.
- **Persist the authored `misconception` tags** (candy/tower have them; dead metadata today).
- **Real per-item metrics** (first-try rate, avg attempts) — currently only dev-mocked.
- **Adaptive / diagnostic routing** (Demo A/B/C selection) — task array is flat, no branch/condition.
- **Before→after strategy replay for math** (only coding has block snapshots).
- **Teacher one-tap observation** writing to a report; and **a parent-report surface** — none exist.

The lessons in §1 do not depend on any of this; the WOW moments are authorable today (MCQ + figure).

---

## 6. Build priority
1. **G4 Bridge-Builder** — in progress (`feat/g4-fractions`).
2. **G3 multiplication** — biggest gap, cheapest build (engine scenes exist), highest parent value.
3. **G2 Regrouping** — completes the G2 pair.
4. **G1 Tens & Ones** — Candy rework.
(Platform track runs in parallel when resourced.)

---

## 7. References
- Source: internal "Demo Topic Selection (Grades 1–4, US Common Core Mathematics)".
- Standards: Common Core State Standards, Mathematics (thecorestandards.org) — G1 OA/NBT, G2 NBT/OA,
  G3 OA/MD/NF, G4 NF/OA/NBT. Paraphrased here; use official language in any published artifact.
- Related repo doc: `docs/grade78-demo-analysis.md` (prior grade-demo analysis precedent).
