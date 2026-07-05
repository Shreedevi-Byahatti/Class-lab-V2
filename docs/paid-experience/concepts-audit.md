All findings are grounded. Here is the audit report.

---

# ClassLab Concepts System — Audit Report

## 1. Overall health

The concepts data model is sound in the abstract (mastery derived from completed tasks, not a persisted duplicate; `index.json` gate keeps parked projects out of the catalog), but the **live surface is leaking defects into a real G1-2 classroom**. Three classes of confirmed problems: (a) **em-dashes in shipped kid-facing copy** — 5 rendered right now in the `loops` concept drawer plus 4 in the always-visible Concepts UI chrome, with 18 more latent in the facet source that will mirror into bodies; (b) **a mastery-tracking bug** where cross-project task-id collisions grant false credit (a kid who never opened Lesson 2 shows `debugging` at 2/5 "in progress"); and (c) **a lesson↔concept coverage/identity break** — the flagship `robo-big-day-out` fails `eval:lesson` (its introduced concept `events` teaches none of its 3 core facets, yet shows "Mastered" from one trivial step), and the `if/then` skill is split across two duplicate concept ids (`decisions` shipped-but-factless vs `conditionals` factful-but-never-taught). The shipped Tiny lessons L1/L2 are clean by comparison (both eval PASS, 0 warn); Robo is the weak link because it predates the facet/eval bar. Verified: `node scripts/eval-lesson.mjs robo-big-day-out` → 3 FAIL / 100 warn; `tiny-l1-signal` and `tiny-l2-kitchen` → 0 FAIL / 0 warn.

---

## 2. Content & depth — are shipped concepts accurate + deep enough for G1-2?

**Shipped concepts (10 of 214)** — the only ones with ≥1 teaching task, so the only ones a kid can reach a non-locked body for: `commands`(16 tasks), `sequencing`(22), `debugging`(5), `loops`(4), `decisions`(3), `drawing`(3), `block-programming`(2), `events`(1), `ai-as-tool`(1), `shipping-mindset`(1). All 10 have hand-written bodies; the other **182/214 concepts have no `body` at all** (verified via registry scan) and are grade 9-12 Python/AI-engineering topics.

Accuracy issues in shipped bodies:

- **P2 — wrong (swapped) Robo step numbers in two shipped bodies.** Actual robo order (verified from `robo-big-day-out.json` task order): `sparkys-flashlight`=Step 7, `paint-rocket`=Step 8, `save-glimmer`=Step 9.
  - `decisions.body` (registry.json:1348) says *"In Step 8, you put the decision INSIDE a loop"* — but Step 8 is `paint-rocket` (ai-as-tool). The decision-inside-a-loop is `save-glimmer` = **Step 9**.
  - `ai-as-tool.body` (registry.json:1381 region) says *"In Step 9, you paint Robo's rocket"* — but `paint-rocket` is **Step 8**.
  - The two bodies literally have each other's step numbers. (`loops.body` Steps 5/6/10 are correct.)
- **P2 — 5 shipped bodies hardcode "In Robo / Step N" prose** (`loops`, `decisions`, `ai-as-tool`, `events`, `sequencing`), which will read as nonsense the moment the same concept is also taught by a Tiny lesson (L1/L2 already teach `sequencing`/`commands`/`debugging`). The body should describe the concept, not one project's step index.
- **P2 — depth not coverage-enforced for 3 shipped concepts.** `drawing`, `ai-as-tool`, and `decisions` have **no `concept-facets.json` entry** (verified `hasFacets:false` for all three), so their sub-skills (line/corner/square; prompt-writing/iterate; look-first/if-then/plan-B) are never checked by the eval harness even though the bodies describe them.
- **P2 — `events` core facets describe behavior Robo never does.** `events.reactive-event` ("when tapped, when it drips") and `events.multiple-events` are marked `core:true` (concept-facets.json:34-35) but Robo only ever teaches a single green-flag start-event; the body never mirrors these two facets either.

Depth verdict: the bodies that exist are age-appropriate and concrete (good real-life anchors: brush/clap/hop for loops, umbrella/red-light for decisions). The defect is not shallowness of prose — it's **project-coupled prose + un-enforced sub-skills**.

---

## 3. Connection & coverage — are lesson↔concept tags correct + complete?

**The `decisions`/`conditionals` id split is a real, confirmed break (P1).** The registry contains two near-identical cards for one skill:
- `decisions` (registry.json:1348) — title "Decisions (if / then)", icon 🚦, engineering/basic. **This is the shipped id** — robo introduces & tags it (`sparkys-flashlight` introduces=decisions, plus `save-glimmer`, `big-party` → 3 teaching tasks → reaches "Mastered"). It has **no facets entry**.
- `conditionals` (registry.json:1411) — title "Conditionals", **same 🚦 icon, same engineering/basic**, body about the sneaking-past-the-guard-cat. **No shipped lesson tags it** (grep of all `projects/*.json` conceptIds returns none) → permanently "Coming soon." Yet it holds the **entire if/then facet ladder** (`sense`/`if`/`if-else`/`loop-a-decision`/`debug-conditional`, concept-facets.json:39-45).

Net learner effect: a kid who masters if/then in Robo sees **`decisions` = Mastered ★ AND `conditionals` = Coming soon** for the same skill, and the sub-skills of the skill they actually reached are never coverage-enforced because the facets live on the untaught twin. **Fix: pick one id.** Either move the facet block onto `decisions` and delete/merge `conditionals`, or retag Robo to `conditionals`. (Same near-duplicate pattern, lower stakes: `draw` "Draw Loops" vs `drawing` "Drawing with Code" — both 🎨 engineering/basic, only `drawing` shipped; and `loops` vs dormant `loops-while`.)

**Coverage gaps (facets a shipping lesson introduces but never teaches):**

- **P1 — Robo introduces `events` but teaches 0 of its 3 core facets.** `node scripts/eval-lesson.mjs robo-big-day-out` → `✗ coverage: "events" core facet "start-event"/"reactive-event"/"multiple-events" is never taught`. Root cause: **every one of Robo's 12 tasks has `facets:[]`** (verified — `covered` set is empty). Contrast: L1 and L2 tag facets and pass clean.
- **P1 — the flagship lesson fails `eval:lesson` but passes the shipping gate.** `pnpm validate:lessons` → "OK — all 3 project(s) valid" (it only runs Zod + conceptId-in-registry). The deeper facet-coverage/completeness checks live in `scripts/eval-lesson.mjs`, which is **not wired into the gate** — so Robo shipped with 3 coverage FAILs + 100 warns (every coding task missing `success`/`intendedSolution`/`difficulty`/`teacherNote`/`toolbox`).
- **P2 — the coverage check only inspects the FIRST introduced concept.** `scripts/eval-lesson.mjs:188`: `const headline = tasks.find(t => t.introducesConcept)?.introducesConcept;` — for Robo that's `events` (Step 1). Robo also introduces `sequencing`, `loops`, `decisions`, `ai-as-tool`, `shipping-mindset`, and **none of their coverage is ever checked.** So the `events` FAIL is only the tip; `loops`/`decisions` coverage is silently unaudited.
- **P2 — L2 tags its debug steps with a `sequencing` facet, not a `debugging` facet.** `tiny-l2-kitchen` introduces `debugging` but its facet tags satisfy `sequencing` (the eval passes because `sequencing` is the first-introduced headline in some tasks); `debugging`'s own core facets (`find-bug`/`fix-bug`) are not the ones being counted. Worth a targeted re-tag.

---

## 4. Mastery tracking — does it advance correctly and stay locked for dormant?

**Locked/dormant behavior is correct.** `conceptProgress` (concepts.ts:139-157) returns `locked` when a concept has 0 teaching tasks (line 145-148), so all 204 dormant concepts correctly read "Coming soon." Confirmed by simulation.

**Two real bugs on shipped concepts:**

- **P1 — cross-project task-id collision grants FALSE mastery credit.** `TEACHING_TASKS_BY_CONCEPT` keys on the **bare** `task.id` (concepts.ts:90 `.add(task.id)`), and `completedTaskIdSet` flattens **every project's** `completedTaskIds` into one bare-id Set (concepts.ts:117-125) — even though the store namespaces completions per project (`store.ts:848`, inside `s.projects[projectId]`). Three task ids collide across the two shipped Tiny lessons: **`quick-check`, `big-check`, `you-did-it` exist in BOTH `tiny-l1-signal` and `tiny-l2-kitchen`** (verified). Running the real logic: a kid who completes **only** `tiny-l1-signal` (never opens L2) shows:
  ```
  debugging   {status:"in-progress", completed:2, total:5, pct:0.4}
  ```
  …but `debugging` is taught **exclusively by L2** (`broken-plan`/`fix-again`/`big-check`/`plan-first`/`you-did-it`) — the shared `big-check`+`you-did-it` leak the credit. It also **undercounts denominators**: `sequencing` reports `total:22` when there are actually **25** distinct (project,task) teaching pairs (bare-id de-dupe collapses the 3 collisions). Fix: qualify ids as `${projectId}::${task.id}` on both the teaching map (line 90) and the completed set (line 122), and add a `validate:lessons` check for duplicate task ids across shipped projects.

- **P1 — "Mastered" is reachable from a single trivial task, decoupled from facet coverage.** `events` is tagged on exactly **one** task (`wake-up`, robo Step 1, a 1-move maze); `TEACHING_TASKS_BY_CONCEPT["events"].size === 1`, so completing it = 1/1 = 100% ≥ `MASTERY_PCT` (0.8) → `status:"mastered"` ★ (concepts.ts:151-154). Meanwhile the same lesson **fails** events' 3-facet coverage. So the drawer shows "★ Mastered · 1 of 1 task done" (ConceptDetail.tsx:104,138-142) for a concept whose core sub-skills were demonstrably never taught. `ai-as-tool` and `shipping-mindset` are the identical 1-task auto-master pattern. Denominators are wildly uneven overall (mastery needs 1 task for `events` vs ~18 for `sequencing`), so the ★ badge means very different things per concept.

- **P3 — a second, ignored concept store exists.** `store.ts` maintains `profile.concepts` (unlockConcepts, store.ts:520-523), but the Concepts page derives everything from `completedTaskIdSet(projects)` (ConceptsPage.tsx:21) and never reads `profile.concepts`. Two stores that can drift; the mastery UI silently ignores one.

---

## 5. Em-dashes — the complete list (banned in kid copy)

The eval em-dash lint (`scripts/eval-lesson.mjs:170-171`) scans **only lesson task strings**, never `registry.json` or `concept-facets.json` — which is exactly why all of these slipped the gate. The minimal markdown renderer passes `—` through verbatim (`markdown.tsx` `renderInline` does no punctuation transform), so anything in a rendered body shows on screen.

### SHIPPED — rendered to kids now (fix before/with any L1/L2/Robo work)

| Location (concept-id.field / file:line) | Em-dashes | Rendered? |
|---|---|---|
| `loops.body` — registry.json:1372 | **5** | **YES** — `loops` is not-locked (4 teaching tasks), ConceptDetail.tsx:106 renders the full body. All 5 in the "## The parts of a loop" bullets ("Repeat one thing — …", "Repeat a pattern — …", "Set the count — …", "Fix a loop — …", "Fewer blocks — …") |
| `ConceptsPage.tsx:62` (page subtitle) | 1 | YES — "Every idea your projects teach — readable any time." shown to every kid |
| `ConceptCard.tsx:118` ("Coming soon — a future project will teach this.") | 1 | YES — on every locked tile (204 of 214 cards) |
| `ConceptCard.tsx:62` (card `aria-label`) | 1 | Screen readers |
| `ConceptCard.tsx:148` (progress-ring `title` tooltip) | 1 | Hover tooltip ("— mastered") |
| `ConceptBeats.tsx:579` ("Your turn — tap step to walk Tiny…") | 1 | YES — rendered caption in the Tiny beats slide player (in-lesson, secondary to the catalog) |

### SHIPPED-concept facet source (concept-facets.json) — latent, mirrors into bodies

These aren't rendered directly (the facets file is authoring/eval only), but the `_doc` says facets are "mirrored into the concept body" — and `loops` already was (that's the 5 above). Fixing the body without fixing the source lets them re-appear on the next mirror.

| concept-id.facet.field — line | # | core |
|---|---|---|
| `loops.repeat-single.explain` — :4 | 1 | ✓ |
| `loops.repeat-pattern.explain` — :5 | 2 | ✓ |
| `loops.set-count.explain` — :6 | 1 | ✓ |
| `loops.debug-loop.explain` — :7 | 1 | — |
| `loops.efficiency.explain` — :8 | 1 | — |
| `commands.verbs.explain` — :13 | 1 | — |
| `events.reactive-event.explain` — :34 | 1 | ✓ |
| `events.multiple-events.explain` — :35 | 1 | ✓ |
| `events.debug-event.explain` — :37 | 1 | — |

Subtotal shipped-concept facets: **10** (loops 6, commands 1, events 3).

### DORMANT — not taught by a shipped lesson (fix before the concept ships)

| concept-id.field — line | # | note |
|---|---|---|
| `counting.body` — registry.json:1381 | 1 | "Not 'about 5' — 5" |
| `efficiency.fewest-blocks.explain` — facets:30 | 1 | core |
| `conditionals.sense.explain` — facets:40 | 1 | core — *semantic twin of shipped `decisions`* |
| `conditionals.if-else.explain` — facets:42 | 1 | core |
| `conditionals.debug-conditional.explain` — facets:44 | 1 | — |
| `variables.change-value.explain` — facets:48 | 1 | core |
| `variables.use-in-decision.explain` — facets:49 | 1 | — |
| `variables.debug-variable.explain` — facets:50 | 1 | — |
| `nested-loops.loop-in-loop.explain` — facets:53 | 1 | core |

Subtotal dormant: registry 1 + facets 8 = **9**.

**Totals (excluding code comments):** registry bodies **6** (loops 5 + counting 1) · facets **18** · UI chrome **4** = **28 em-dashes** in the concepts data + chrome. Of those, **10 render to kids today** (5 in loops.body + 4 UI chrome + 1 beats caption).

---

## 6. Structure / UX

- **P3 — duplicate concept title "Caching" ×2** in the catalog (verified — the only duplicated title; no duplicate ids). Two indistinguishable cards.
- **P2 — near-duplicate concept cards fragment the catalog**: `decisions`/`conditionals` (§3), `draw`/`drawing`, `loops`/`loops-while`, `decisions`/`if-else` — same skill shown as multiple cards, splitting tracking and confusing the "Coming soon" surface.
- **P2 — unguarded crash on the `alwaysOpen` render path.** ConceptDetail.tsx:106 renders `<Markdown body={concept.body} />` for any non-locked/alwaysOpen concept; `tokenize()` (markdown.tsx:42) immediately calls `body.split("\n")` **with no null guard**. 182/214 concepts have no `body`. The normal page is safe (locked concepts render `LockedBody` from `summary`), but the in-workspace medallion/theory popup passes `alwaysOpen`, so opening a bodyless concept there throws. Latent today (shipped concepts all have bodies) but a live footgun as the catalog is used in-lesson.
- **P3 — `categoryMeta` has no fallback** (concepts.ts:105-107 `return CATEGORIES[cat]`). A single mistyped `category` on any of the 214 concepts returns `undefined` and crashes the whole Concepts page at `m.icon`/`m.tint` (ConceptsPage.tsx:93). All current categories are valid, so latent.
- **P3 — Python and Design tabs are 100% locked** (80 python + 30 design concepts, all bodyless/dormant) and render a "0 / 0"-style counter to a 6-8-year-old — dead surface for the current audience.
- **Positive:** the derive-from-completed-tasks model, the `index.json` shipped-gate (concepts.ts:73-85 correctly excludes parked `magic-pet`/`robot-home`/WIP projects), and the L1/L2 lessons themselves are clean and well-authored.

---

## 7. Fix list (prioritized)

### Must fix before any L1/L2/Robo concept work ships (touches live copy/tracking)

1. **[P1 · em-dash] `loops.body` (registry.json:1372)** — replace all **5** em-dashes with colons/periods (e.g. "**Repeat one thing:** put ONE block inside; it runs many times."). Rendered to kids now.
2. **[P1 · em-dash] Concepts UI chrome** — `ConceptsPage.tsx:62`, `ConceptCard.tsx:118`, `:62` (aria), `:148` (tooltip). Replace each `—` with a comma/period. Always-visible.
3. **[P1 · em-dash] Shipped-concept facet source** — strip the 10 em-dashes in `loops.*` (concept-facets.json:4-8), `commands.verbs` (:13), `events.*` (:34,35,37) so they don't re-mirror into bodies. Then re-mirror `loops.body` in lockstep with #1.
4. **[P1 · mastery] Task-id collision (concepts.ts:90 + :122)** — key `TEACHING_TASKS_BY_CONCEPT` and `completedTaskIdSet` on `${projectId}::${task.id}`. Fixes the false `debugging` 2/5 credit and the `sequencing` 22-vs-25 undercount. Add a `validate:lessons` duplicate-task-id check.
5. **[P1 · connection/id] `decisions`↔`conditionals`** — pick one id. Recommend: move the facet ladder onto **`decisions`** (the shipped id) and delete/merge the `conditionals` card, so the taught skill is coverage-enforced and stops showing as both "Mastered" and "Coming soon."
6. **[P1 · coverage] Robo `events` facets** — add `facets` tags to Robo's tasks (at minimum `["start-event"]` on `wake-up`), and **demote `reactive-event`/`multiple-events` from `core`** (concept-facets.json:34-35) since Robo structurally can't teach them — or reassign them to a future tap/drip lesson. This clears the 3 coverage FAILs.
7. **[P1 · gate] Wire `eval:lesson` into the shipping gate** — `pnpm validate:lessons` currently passes Robo despite 3 FAILs. Have the gate run the facet-coverage checks (and lint `registry.json` body/summary + `concept-facets.json` explain for `—`), so a coverage FAIL or a stray em-dash blocks merge.
8. **[P1 · mastery] Cap "Mastered" for 1-task concepts** — gate `mastered` on a minimum task count or on facet coverage so `events`/`ai-as-tool`/`shipping-mindset` can't read ★ Mastered from a single trivial step (concepts.ts:151-154).

### Should fix soon (shipped content quality)

9. **[P2 · content] Swapped Robo step numbers** — `decisions.body` "Step 8" → **Step 9**; `ai-as-tool.body` "Step 9" → **Step 8** (registry.json).
10. **[P2 · depth] Add facets for shipped `drawing`, `decisions`, `ai-as-tool`** (concept-facets.json) so their sub-skills are coverage-enforced.
11. **[P2 · coverage] Multi-concept coverage** — `scripts/eval-lesson.mjs:188` should iterate **all** `introducesConcept` in a lesson, not just the first, so Robo's `loops`/`decisions`/`ai-as-tool` coverage is checked.
12. **[P2 · content] De-couple bodies from Robo step indices** for the 5 concepts also (or soon) taught by Tiny lessons.
13. **[P2 · structure] `alwaysOpen` crash guard** — add `if (!body) return []` at the top of `tokenize()` (markdown.tsx:42) or short-circuit in ConceptDetail before rendering an empty body.

### Dormant / later (fix before the concept ships; not live yet)

14. **[P2 · em-dash] Dormant facet/body em-dashes** — the 9 in `counting.body` + `efficiency`/`conditionals`/`variables`/`nested-loops` facets. (Note: `conditionals` becomes live the moment #5 is resolved in its favor, so treat its 3 as near-term.)
15. **[P2 · structure] De-dup the catalog** — merge `draw`/`drawing`, resolve the two "Caching" cards, and reconcile `loops`/`loops-while`, `decisions`/`if-else`.
16. **[P3 · UX] `categoryMeta` fallback** (concepts.ts:105) and hide/relabel the 100%-locked Python/Design tabs for the G1-2 audience.

**Traceability:** every claim above cites `file:line` or a reproducible `node`/eval command. Shipped-vs-dormant status is computed from `index.json` + the three project JSONs' `conceptIds` (the same logic as `concepts.ts:77-93`); em-dash counts are from direct scans of `registry.json` and `concept-facets.json`; the mastery leak and step-number errors were reproduced by running the real `conceptProgress` logic and reading `robo-big-day-out.json` task order.