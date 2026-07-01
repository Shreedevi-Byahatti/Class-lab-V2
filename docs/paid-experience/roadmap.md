# Paid Coding Fundamentals — Roadmap & Per-Area Checklists

*The program-level plan to take ClassLab from a single demo lesson to a **paid, scheduled,
story-driven Coding Fundamentals module with real BrightChamps students** — built and proven
on local first, migrated in controlled phases. Companion to `content-architecture.md`,
`coding-fundamentals-module.md`, `cohort-experience-concept.md`, `build-requirements.md`.*

---

## Part 1 — The three currencies (mastery vs XP vs credits) + how post-class connects

ClassLab already has the pieces, just disconnected. The paid model **unifies them**:

| Layer | What it measures | Who it's for | Today | In the paid module |
|---|---|---|---|---|
| **Mastery** | *Did they learn the concept?* (the truth) | parent + teacher (pedagogy) | derived: ≥80% of teaching-tasks done; read-only; gates nothing | the **spine** — see below |
| **XP** | *Did they do stuff / feel rewarded?* (motivation) | the kid | cosmetic levels/badges | powers **Spark's growth** + the reward feel; generous & fun |
| **Credits** | *AI spend* (cost awareness) | system | the AI wallet | unchanged, separate |

**The bridge = the Wing.** A **Wing** is the collectible that represents *one mastered
concept*. So the **Wing Board is the mastery map** — rendered as a kid-delightful collection
*and* the parent's progress view at the same time. One artifact, three audiences.

**The mastery ladder (new — extends today's derived model with a post-class tier):**
```
  Introduced   concept taught in the lesson (story + concept step)
      ↓ in-class puzzles (pace-tiered)
  Practiced    succeeded in-class with help/teacher
      ↓ POST-CLASS mission (applied SOLO, no teacher)
  Mastered     confirmed independent → the WING is earned → parent concept-card fires
```
**This is why post-class is load-bearing, not a quiz.** A concept only graduates to
**Mastered** when the kid applies it *alone* between classes — so post-class is structurally
where mastery is *confirmed*, the Wing is awarded, and the parent gets the "your child learned
LOOPS" card. Post-class = the renewal trigger **and** the mastery gate, fused. (Builds on the
existing derived-mastery system: add a post-class task as a required input + a `confirmed`
tier; keep it mostly derived, no heavy new state.)

**XP vs Mastery kept separate on purpose:** XP can be generous and noisy (every action feels
good); mastery stays honest (only confirmed learning counts). The kid chases XP/Spark; the
parent trusts mastery; they meet at the Wing.

---

## Part 2 — Platform: ours vs Code.org (and per-module variation)

Neither is wholesale "better" — they're better at *different altitudes*:

| | **Across lessons** (navigation/progression) | **Inside a lesson** (the learning) |
|---|---|---|
| **Code.org** | ✅ strong: course→lesson→**level bubbles**, progress bars, **teacher per-student dashboard**, course map | ⚠️ bare utilitarian puzzle |
| **ClassLab** | ❌ none: a single immersive workspace assuming one project | ✅ strong: story, theory, crew, artifact, secure Blockly+stage, concepts/XP |

**Verdict — adopt a hybrid:** put a **Code.org-style progression shell on top** (Course Map +
lesson nodes + the Wing Board + a teacher session/dashboard view) and **keep ClassLab's
immersive lesson interior underneath**. We borrow their *across-lessons* pattern (the thing a
multi-lesson paid product needs and we lack) and keep our *inside-lesson* magic (the thing
that beats them).

**Yes — it can vary per module.** The shell is data-driven + themeable: Sky School gets a
flight-map; a future drill-style module could use a plain bubble grid; the engine set differs
per module too. The architecture (data-driven shell + pluggable stages) is what makes
per-module UX variation cheap. **The demo platform we have was built for one immersive lesson;
a stable *paid* product needs this shell + the teacher/parent surfaces — that's the real
"platform rework."**

---

## Part 3 — The phased roadmap (logical order, risk-gated)

> **Cardinal rule:** production is sacred and local `.env` points at prod. **No real student
> touches this until staging exists + the module is proven + the paid UX is stable.** Migration
> is the *last* phase, not the first.

### Phase 0 — Foundations *(local, no DB, no students)* ← we are here
Lock the structure, the mastery/XP model, and the production system on paper + schema.

### Phase 1 — Build the module on local *(static, no DB)*
Grow the schema (typed steps, pace tiers, containers) → build net-new engines in concept order
→ author lessons 1–10 through the production gates → playtest harness → the **typed-step lesson
player + the progression shell (Course Map + Wing Board)** rendered locally with mock data.
**Exit:** the full 10-lesson module is playable end-to-end on local; mastery/XP/post-class wired.

### Phase 2 — Stand up the paid platform *(needs staging DB — the keystone)*
Staging Supabase → cohort/delivery tables (course/schedule/subscription + `classes.type`) →
the paid UX (Course Map, lesson player, **teacher live-session view, parent mastery view**) →
entitlement gate. **Exit:** a paid cohort can be created, scheduled, and run on staging with
test students.

### Phase 3 — Pilot migration *(first real students — tiny, monitored)*
**One pilot cohort, ~5–10 students** (ideally friendly/internal families), **lessons 1–2 live**,
2–4 weeks, heavy monitoring. **Exit:** delivery + retention + the mastery/Wing/parent loop work
with real kids; bugs found and fixed.

### Phase 4 — Controlled rollout
**One full cohort, all 10 lessons** over a term → iterate on real signal → then ramp to **N
cohorts**. **Exit:** the module runs reliably at small scale; metrics (completion, mastery,
renewal) are healthy.

### Phase 5 — Scale + next module
Repeat the pipeline for module 2 (Game Makers…); prove the per-module UX/engine variation;
grow the AI-authoring system.

---

## Part 4 — Per-area checklists (what to actually work on)

### A. Curriculum architecture & schema *(Phase 0–1)*
- [ ] Six-level model encoded: Curriculum → Course → Module → Lesson → Step → Stage.
- [ ] `schema.ts` grown: **typed steps** (warmup/story/unplugged/concept/puzzle/build/checkpoint/celebrate).
- [ ] **Three real pace tiers** (easy/medium/hard) per puzzle/build step.
- [ ] Per-step config-as-data: `toolbox`/`paletteUnlock`/`seed` (de-hardcode the Robo branches).
- [ ] Module container (story/world/hero/arc/wings/Spark) + Course + Curriculum stubs.
- [ ] Lesson metadata: storyBeat, objectives, vocabulary, concepts intro/reinforced, artifact, postClass, earnsWing.
- [ ] `validate:lessons` updated; new clean format (Robo left in legacy lane, eventually deleted).
- [ ] Data-driven **stage registry** (`stageType → {component, configSchema}`).

### B. Concept / mastery / XP / post-class model *(Phase 0–2)*
- [ ] Mastery ladder: Introduced → Practiced → **Mastered (post-class confirmed)**.
- [ ] Wings = mastery tokens; **Wing Board = mastery map** (kid + parent surfaces).
- [ ] Post-class as the mastery-confirmation gate + parent concept-card emitter.
- [ ] XP retuned for the module (per step/wing/mission) — kept separate from mastery.
- [ ] Spark growth tied to XP/Wings (the avatar accretes).
- [ ] Concept registry: add/align the 6–8yo coding-fundamentals concepts (commands, sequence, debugging, loops, events, conditionals, variables, nested loops).
- [ ] Parent-facing **mastery view** (per child, per concept) — net-new.
- [ ] Decide persistence: keep mastery mostly-derived vs add a `confirmedConcepts` set.

### C. Content production system *(the multi-gate pipeline)* *(Phase 0–1)*
- [ ] Define the **quality gates** per lesson: pedagogy · content/copy · story-beat · gamification/flow · puzzle-design · tech (schema) · QA (playtest) · child-safety · accessibility · parent-value.
- [ ] Tech check (schema validation) — automate.
- [ ] **Auto-playtester** (robot plays a step, asserts win) — automate.
- [ ] AI-assisted **content generation** (draft steps/copy/puzzles from the concept + arc).
- [ ] Human/AI **judgment reviews** (pedagogy, beat, design, safety) — checklist + prompts.
- [ ] Build **Lesson 1 by hand through every gate** to *define* the system, then tool-ify.
- [ ] `/author-lesson` skill that runs generate → validate → playtest.

### D. Engine build *(net-new stages, concept order)* *(Phase 1)*
- [ ] **Artist/draw canvas** (commands/sequence/draw-loop — lessons 1,3,10; biggest surface).
- [ ] **Fix-it / debug mode** (lesson 3).
- [ ] **Events/tap wiring** (lessons 5,9 — light up the parked sprite blocks).
- [ ] **Variables + on-screen counter** (lesson 7).
- [ ] **Nested-loop affordance** (lesson 8).
- [ ] **Spark avatar system** (parts/skins, persisted).
- [ ] Reuse maze/scavenge/sprite as-is where possible.

### E. The 10 lessons (content) *(Phase 1)*
- [ ] Lock the **corrected learning order** (commands→sequence→debugging→loops→events→conditionals→variables→nested→apply→capstone) + kid-friendly names (Sky School / Spark / Captain Sky / Bolt / Professor Ada / the Tangle).
- [ ] Author each lesson as data through the production gates (steps + 3 pace tiers + story beat + post-class).
- [ ] Each ships fully playable (engine bit built just-in-time).
- [ ] Each produces a shareable artifact + earns a Wing.

### F. Platform / paid UX rework *(Phase 1–2)*
- [ ] **Typed-step lesson player** (renders the 8 step types) — replaces today's flat task list.
- [ ] **Course Map** progression shell (lesson nodes, locked/unlocked, countdowns) + **Wing Board**.
- [ ] **Teacher live-session view** (run the flow, pace tiers, roster/progress, unlock).
- [ ] **Parent view** (mastery + artifacts + "leveled up" signal).
- [ ] Themeable shell (per-module variation) + reuse Code.org's level-bubble/progress patterns.
- [ ] Stability pass for paid (error boundaries, the Blockly zoom/drag gotcha, no-AI-timeout fix).

### G. Cohort / delivery / subscription layer *(Phase 2 — needs staging DB)*
- [ ] **Staging Supabase** stood up (the keystone — unblocks all DB work).
- [ ] Tables: `courses`, `course_projects`, `class_sessions` (schedule), `subscriptions`, + `classes.type` (`demo|paid|masterclass|self_serve`).
- [ ] Confirm/ship `student_progress` PK `(student_id, project_id)` (verify 006c is live in prod).
- [ ] Scheduled unlock rule + entitlement gate.
- [ ] Migration consolidation (the two-migration-dir hazard) + schema-diff vs prod.

### H. Student migration *(Phase 3–4 — last, gated, Tier-C critical)*
- [ ] **Hard gate:** staging + cohort layer + module proven + paid UX stable — *none before all four*.
- [ ] **Pilot first:** 1 cohort, ~5–10 students, lessons 1–2, friendly families, monitored. **Never big-bang.**
- [ ] Only migrate students we can serve **end-to-end** (don't strand a kid mid-journey).
- [ ] Full critical-change gate: backup, schema-diff = empty, backward-compatible, written rollback, adversarial review.
- [ ] Define the migration limit per phase (pilot ≤10 → one full cohort → ramp to N), each gated on the prior phase's metrics (completion, mastery, renewal).
- [ ] Child-safety + data-privacy review for real student data.

---

## Part 5 — Cross-cutting (don't forget)
- [ ] **Staging DB is the single biggest unblock** — everything in Phases 2–4 waits on it.
- [ ] **Child-safety** gate on any AI generation (content + art) — re-tune the grades-9–12 prompts for 6–8yo.
- [ ] **Accessibility** for non-readers (TTS, big drag targets, color-safe).
- [ ] **Metrics** to define before pilot: lesson completion, concept mastery, post-class completion, weekly retention, parent renewal.
- [ ] **Rollback discipline:** a code rollback does NOT undo a migration.

---

## Immediate next step (Phase 0 → 1)
Build **Lesson 1 "First Flap" by hand, walking every production gate** (A+B+C+E above) — to
*define the production system from a real example* — then turn the repeatable gates into
tooling so lessons 2–10 fly through. Everything stays on local; no DB, no students.
