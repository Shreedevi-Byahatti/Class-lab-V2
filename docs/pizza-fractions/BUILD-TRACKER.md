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
| ~~M1~~ | ~~Recipe-Card theme~~ **DROPPED** (read poorly) — keep current style; theming deferred. Coded fraction-diagram kit **kept** for activity boards. | ✅ reverted | — | — |
| **TEACHING FOCUS** ↓ | Per feedback: focus on the **teaching** (content · sequence · quizzes · activities) in the **current style**; defer all visual theming + backdrop. | — | — | — |
| **T1** (was M4) | **Lesson content + sequence + 2 quizzes** — re-sequence to the slice-first arc, write the concept copy + the mid-quiz (3) + end-quiz (5), all in the **current style**. *(the teaching core)* | ☐ **next** | ☐ Content ☐ Math | ☐ |
| **T2** (was M2) | **Compare** station ("which is bigger?") + a simple magnitude cue on Slice | ☐ | ☐ Math ☐ Game | ☐ |
| **T3** (was M3) | **SliceBot fix-it** (equal-parts) + **Serve** stations | ☐ | ☐ Math ☐ Game | ☐ |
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

## DELIVERED STATE (build-complete, review-fixed, gated)
**14 steps · 8 interactive · 5 scene types (slice · compare · top · serve + fix-it via slice) · 2 quizzes.**
Full G3–4 arc: hook → **slice** halves → fourths → **compare** (¼ vs ⅛, kills the denominator myth) →
**mid-quiz** → SliceBot **fix-it** (re-cut fair) → **top** ½ → **rush** (eighths) → **serve** 3 friends (thirds)
→ **signature** (¾ of a set) → **end-quiz** → town saved. Number line paired with every pizza; corrective
feedback that names the misconception; topping un-cheated (answer withheld). Character art (Nonna/Chef-Kid/
SliceBot) verified consistent. `typecheck` + `build` + `validate:lessons` all green. LOCAL only.

**Not done (honest):** the one gate I can't close — a **live end-to-end playtest** (localhost = prod, I can't
run the app; that's yours). **Deferred enhancements** (beyond a complete demo): the chained cook-off pipeline,
the 3.NF concept-registry wiring, the visual theming (dropped by request), and a reference-conditioned art
regen for pixel-perfect consistency + tighter story-match on 1–2 SliceBot slides.

## Change log (newest first)
- **Review fixes applied** — schema guards (odd-slices + non-dividing-topping footguns), topping answer
  withheld (un-cheat), birthday aligned to plain 1/3, compare equality + unit-only copy + responsive,
  confirm stays mounted on win, guest chips, fourth/quarter + grade-band consistency, unique gradient id.
- **Driving to 100%** — T3: SliceBot **fix-it** (re-cut fair) + new **ServeScene** (distribute to guests) +
  converted lunch-rush→slice-8, birthday→serve-3, signature→top-3/4; now **8/14 steps interactive**. T5:
  **number line** on the slice board (area+linear). Review panel (math/content + UX) running. All green.
- **T2: Compare station** — "which slice is bigger?" (¼ vs ⅛), pizza + bar together; tap-the-bigger + confirm,
  corrective "more cuts = smaller pieces". New step (SliceBot's 1/8>1/4 brag → teach → compare). 14 tasks, green.
- **T1 (part 1): quizzes added** — MID-QUIZ (3 Q) after the slicing puzzles + END-QUIZ (5 Q) before the finale,
  in the current MCQ style, per-option teaching feedback. validate (13 tasks) + build green. **→ reload & check the quizzes.**
- Recipe-card theme dropped (read poorly) → reverted to current style; teaching-first.
- **M1 built** — `FractionDiagrams.tsx` (EqualPartsPizza · FractionBar · CompareRow, coded/exact) +
  `RecipeCard.tsx` (Nonna's Secret card w/ the triple) + wired into `ConceptBeats` (`recipe` beat, gated) +
  schema/type + a live sample on the "One cut, two halves" step. typecheck + build + validate green.
  **→ awaiting screenshot of that step.**
- M0 signed off — building started.
