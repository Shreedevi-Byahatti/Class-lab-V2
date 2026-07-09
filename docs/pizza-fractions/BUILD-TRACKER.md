# Nonna's Pizzeria — Build Tracker (live)
### So you're never blank. Updated + committed at every milestone. Status: ☐ todo · ⏳ in progress · ✅ done

> Design: `LESSON-DESIGN.md` · Production blueprint: `PRODUCTION-PLAN.md`. Review lenses per milestone:
> **Math** (accuracy/standards) · **Content** (copy/reading-level) · **Design** (layout/theme) ·
> **Game** (fun/feedback) · **Consistency** (Nonna & co identical) · **A11y** (tap/contrast).

---

## Status board

| Milestone | What | Status | Reviews passed | Screenshot? |
|---|---|---|---|---|
| **M0** | Design + production plan + tracker finalized & signed off | ✅ | — | — |
| **M1** | Content-design foundation: Recipe-Card renderer + fraction-diagram kit (EqualPartsPizza · FractionBar · CompareRow) | ⏳ built — **awaiting your screenshot** | self ✅ Math; pending Design | 👉 **now** |
| **M2** | Fraction bar wired into Slice; **Compare** station ("which is bigger?") | ☐ | ☐ Math ☐ Game ☐ Design | ☐ |
| **M3** | **SliceBot fix-it** + **Serve** stations | ☐ | ☐ Math ☐ Game | ☐ |
| **M4** | Lesson rewrite: full 16-step arc, all copy, concept cards, **2 quizzes** (3-mid, 5-end) | ☐ | ☐ Content ☐ Math ☐ Game | ✅ yes |
| **M5** | Sequence engine + **cook-off** chained order (top→slice→serve) + rail reactions | ☐ | ☐ Game ☐ Design | ✅ yes |
| **M6** | Art: ~12 story images (consistency pipeline) + sprite reactions + wire diagrams | ☐ | ☐ Consistency ☐ Design | ✅ yes |
| **M7** | Concept registry (math/3.NF) + full review panel + polish | ☐ | ☐ ALL | ☐ |

---

## Milestone detail

### M1 — Content-design foundation
- [ ] `FractionDiagrams.tsx`: `EqualPartsPizza(n, shaded?)`, `FractionBar(n, m)`, `CompareRow(a,b)` (coded SVG, accurate, shared)
- [ ] Recipe-Card skin for concept beats (gated to pizza project; cream card + checkered motif + "Nonna's Secret #N")
- [ ] one sample concept card ("One Half") end-to-end → screenshot

### M2 — Slice + Compare
- [ ] fraction bar co-present on the Slice board (pizza + bar + word + symbol)
- [ ] `compare` scene: ¼ vs 1/8 on bars + pizzas; pick bigger; diagnostic feedback

### M3 — Fix-it + Serve
- [ ] `fixit` scene: SliceBot's unequal "fourths" → spot + re-cut fair
- [ ] `serve` scene: hand each guest their equal share

### M4 — Lesson rewrite + quizzes
- [ ] `pizza-fractions.json` → the §2 16-step arc; recast story copy (fill-the-order-right + SliceBot-as-misconception)
- [ ] every concept card written (warm, G3–4)
- [ ] MID-QUIZ (3 Q) + END-QUIZ (5 Q) with per-option feedback (§3)
- [ ] `validate:lessons` green

### M5 — Cook-off pipeline
- [ ] sequence engine + shared `PizzaModel` (state carries station→station)
- [ ] cook-off step: top → slice → serve on one canvas, SliceBot racing
- [ ] rail reactions per station (Nonna acts / twins cheer / SliceBot smirk)

### M6 — Art + consistency
- [ ] lock character reference sheets (Nonna, Chef-Kid, SliceBot) → upload refs to fal
- [ ] generate ~12 story images (reference-conditioned) → key/crop
- [ ] consistency review (grid all images; regen outliers)
- [ ] sprite reactions (Nonna cut/top, SliceBot smug/glitch, customer cheer)

### M7 — Concepts + final polish
- [ ] `concepts/registry.json`: math category → 3.NF concepts; link `outcomes`
- [ ] full review panel (all 6 lenses) → fix findings
- [ ] end-to-end playthrough screenshot review

---

## Change log (newest first)
- **M1 built** — `FractionDiagrams.tsx` (EqualPartsPizza · FractionBar · CompareRow, coded/exact) +
  `RecipeCard.tsx` (Nonna's Secret card w/ the triple) + wired into `ConceptBeats` (`recipe` beat, gated) +
  schema/type + a live sample on the "One cut, two halves" step. typecheck + build + validate green.
  **→ awaiting screenshot of that step.**
- M0 signed off — building started.
