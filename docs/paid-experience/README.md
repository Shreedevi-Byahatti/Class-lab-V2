# Paid Project Experience — ideation

Design docs for turning ClassLab from a single-project demo into a **paid, scheduled,
multi-project class**. Ideation drafts for reaction — no code yet.

- **[roadmap.md](./roadmap.md)** — 🗺️ **the master plan**: the 3 currencies (mastery/XP/
  credits) + how post-class connects, the platform verdict (ours vs Code.org hybrid), the
  phased roadmap (build-on-local → staging → pilot → rollout), and **per-area checklists**
  (curriculum · mastery · production · engine · 10 lessons · paid UX · cohort/DB · migration).
- **[content-architecture.md](./content-architecture.md)** — ⭐ **the finalized structure**:
  the six-level content model (Curriculum → Course → Module → Lesson → Step → Stage), the
  typed-step lesson, the story spine, and the post-class framework. Read this first.
- **[build-requirements.md](./build-requirements.md)** — 🔨 **the build plan**: the learning
  context (who/where/when kids learn — the 4 surfaces), the first code slice (grow `schema.ts`
  + author Lesson 2 on the existing maze stage), functional requirements + acceptance criteria.
  *(Branch: `agent/coding-fundamentals-module`.)*
- **[cohort-experience-concept.md](./cohort-experience-concept.md)** — Workstream A: the
  subscribed-student + scheduled live-cohort UX/flow, the additive data model (course +
  schedule + subscription, built on existing `classes`/`students`/`student_progress`), the
  actor journeys, and the core Course-Map screen.
- **[coding-fundamentals-module.md](./coding-fundamentals-module.md)** — ⭐ **LOCKED module
  spec**: the "Skyforge Academy" world + buildable "Sparkwing" companion + the 10-beat arc
  (Skyforge × the real BrightChamps concept ladder) + Wing Board + engine implications.
  *(Supersedes `coding-fundamentals-10project-module.md`, the earlier ideation draft.)*

- **[source-brightchamps/](./source-brightchamps/)** — the original BrightChamps Coding
  Fundamentals curriculum (10 session decks + 10 per-lesson Notes + the module CSV).
  *Local-only / gitignored — see its README.*
- **[source-code.org/](./source-code.org/)** — scraped Code.org Course A structure (lesson
  meta / activities / level JSON) — the platform the source curriculum is built on.

Decisions needed from Suneet are listed at the bottom of each doc.
