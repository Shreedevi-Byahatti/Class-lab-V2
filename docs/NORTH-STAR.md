# ClassLab North Star — the direction, set at 10%

**Date:** 2026-08-07 · **Status:** direction document — sits above every cycle plan.
**Owner's intent:** "the best and most advanced learning platform in the world. I have
created only ~10% of it, so I want to set the direction right in the beginning."

---

## 1 · The one-sentence north star

> **ClassLab is the platform where a child's learning is *proven*, not proxied —
> a live human teacher, amplified by machines, producing per-concept evidence
> that the child actually understands.**

Every future feature is judged by one question: *does it strengthen the evidence loop
(teach → attempt → evidence → mastery → next best thing to learn), or is it decoration?*

## 2 · Why this is the right hill

The strongest replicated result in learning science is Bloom's two-sigma finding: 1:1
tutoring with mastery-based progression outperforms conventional classrooms by about two
standard deviations. Nearly every famous platform (Khan, Duolingo, Brilliant, Math Academy)
is an attempt to *approximate* that setting with software. **ClassLab doesn't have to
approximate it — a live teacher and one child are already in the room.** The most advanced
platform in the world is therefore not the one that replaces the teacher; it is the one
that gives that teacher superpowers and *proves* the outcome.

Second asset, already built and genuinely rare: **forcing-by-construction** — game
mechanics where the wrong state is unrepresentable and the win *requires* the concept
(pizzaSim's doctrine; the Cookie Jar's golden jars separating understanding from guessing).
Most platforms measure clicks; ClassLab's mechanics are little proof engines.

Third asset: the **agentic content factory** — lessons authored, validated, headlessly
playtested, and adversarially audited by agent fleets. Content velocity with quality gates
is the moat that lets one small team out-ship studios.

Direction, then: **double down on evidence, teacher amplification, and the factory.**
"Best at everything" at 10% is directionless; best at *verified learning in live 1:1
classes* is a hill nobody else is standing on.

## 3 · The seven commitments (the spine of the other 90%)

1. **The concept graph is first-class data.** Concepts have ids (frozen by the same
   ADR-001 grammar), prerequisite edges, and lesson/item mappings. A lesson *claims* to
   teach concepts; assessment items *test* concepts. The catalog is the delivery layer of
   the graph, not the other way around.
2. **Evidence over activity.** Every "the child knows X" claim traces to evidence events:
   (child, concept, item, result, independence — was it guessed, hinted, or clean —
   latency, timestamp). Golden-jars generalized platform-wide. Completion and XP are
   *derived views* of evidence, never the source of truth.
3. **Mastery is a model, not a checkbox** — per-child, per-concept, strengthening with
   clean evidence and decaying with time (spaced review). Built *later*; made possible
   *now* by commitments 1-2.
4. **The teacher is the superpower.** Real-time "who is stuck on which concept, and what
   should I do next" in class; auto-generated evidence-backed parent reports after class.
   The platform makes an average teacher great — that is the product a parent pays for.
5. **Adaptivity closes the loop.** Next-best-lesson and review queues driven by the
   mastery model. Starts as simple review scheduling; earns its way to full adaptive
   sequencing. Never before commitments 1-3 exist.
6. **The content factory is a product.** World/engine separated from concept/content
   (a world like the pizzeria teaches many concepts), authored in data, gated by
   validators + headless playtests + eval harnesses + adversarial audits. New lesson in
   days, provably sound.
7. **Trust is a feature of the architecture.** Child-safe AI (written safety case,
   red-teamed), COPPA-grade privacy (minimization, hashed tokens, retention), and
   class-time reliability (SLOs, CI, smoke) — the best platform for children must be the
   most trusted one, and trust must be *checkable*, not claimed.

## 4 · What this changes in the current cycle (three amendments, all cheap now, expensive later)

The platform-foundations plan (PLAN.md) survives — catalog, entitlements, progress truth
and the board are the correct prerequisites for everything above. Three direction-setting
requirements get added so the 90% can compound on the 10%:

- **P2 (catalog):** the generated catalog carries the **concept graph** — concept ids under
  the ADR-001 grammar, prerequisite edges, lesson→concepts and item→concept mappings
  (the concept registry exists; edges and item mappings are the additions). Integrity
  checks extend to the graph (no dangling concept, no cycle).
- **P7 (progress truth):** define the **evidence-event shape** now and emit it alongside
  existing writes (`student_events` gains typed evidence events with concept_id, item_id,
  result, independence, latency). The mastery engine is deferred; its *fuel* starts
  accumulating immediately — retroactive evidence cannot be invented later.
- **P8 (profile):** the profile envelope stores **per-concept evidence strength**
  (monotonic counts, last-evidence-at), not just a flat concept set — the seed the mastery
  model will read, portable to the future learner identity per ADR-003.

## 5 · The horizon after this cycle (sequenced, each earning the next)

- **H1 — Mastery + review:** per-concept mastery model over the evidence stream; simple
  spaced review queues; "beat my score" replays (the conversion north-star memory).
- **H2 — Teacher cockpit:** live class view keyed to concepts and evidence; the
  auto-generated parent report (the demo's report card, industrialized).
- **H3 — Adaptive sequencing:** next-best-lesson from the graph + mastery; per-child
  difficulty within worlds.
- **H4 — Factory productization:** world SDK + agentic authoring pipeline as an internal
  product; a new world per fortnight with proofs.
- **H5 — AI tutor-assist (safety-cased):** teacher-facing first (suggested interventions,
  generated practice), child-facing only behind the written safety case and evals.

Each H-phase gets the same treatment as this cycle: ground truth → plan → adversarial
review → phased delivery with gates.

## 6 · What we deliberately do NOT chase

Self-serve mass-market content (the teacher IS the product) · replacing the human teacher ·
engagement mechanics that inflate activity without evidence (streak-farming) · a general
LMS (OneRoster-compatible *shapes* yes, LMS feature war no) · multi-tenant white-labeling
before one tenant is world-class.

## 7 · How to use this document

Every cycle plan cites which commitments it advances. Every new feature answers the
north-star question in one line. When a decision conflicts with a commitment, the
commitment wins or this document is amended — never silently.
