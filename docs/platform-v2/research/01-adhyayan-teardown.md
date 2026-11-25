# 01 — Teardown: the BrightChamps Adhyayan templatized platform

Everything here was read in the three repos cloned on 2026-08-20:
`~/core-adhyayan-cms`, `~/learning-dashboard-be`, `~/learning-dashboard-fe`.
Line references are to those working trees at the heads recorded below.

| Repo | Head | Stack |
|---|---|---|
| `core-adhyayan-cms` | `fb40bd1` | TS · Express · **Mongoose/MongoDB** · Redis · OTel · k8s |
| `learning-dashboard-be` (pkg name `adhyayan`) | `b2598c4` | Node · Express · **MySQL/Sequelize** · Redis · serverless + Jenkins |
| `learning-dashboard-fe` | `bfe9580c` | Vite · React 18 · TS · Redux Toolkit · MUI |

---

## 1. The service shape

One API gateway, path-routed per service
([`url.ts:1-30`](../../../learning-dashboard-fe/src/constants/platformConstants/url.ts)):

```
learning-dashboard-fe  (student app + /cms/* authoring UI, S3+CloudFront)
   ├─ {gw}/adhyayan/api/v1/learning ─────► learning-dashboard-be   (MySQL: users, attempts, progress)
   └─ {gw}/adhyayan-cms/api/v1 ──────────► core-adhyayan-cms       (Mongo: content)
                                              ▲
learning-dashboard-be ────────────────────────┘  (server-to-server content reads,
                                                  cms.baseUrl in config/config.*.json)
```

Three properties worth copying:

1. **Content store and learner store are different databases with different shapes.**
   Content is schemaless-ish document data (Mongo); learners/progress/attempts are
   relational (MySQL, 25 models). ClassLab already has this split by accident
   (JSON files vs Supabase) — v2 should make it deliberate.
2. **The content API is tiny and dumb.** Six route groups, ~4 entities, no business logic:
   `tasks`, `moduleContents`, `projectKeyContents`, `moduleKeyContents`,
   `moduleClonedTasks`, `assets` ([`routers/index.ts:15-20`](../../../core-adhyayan-cms/routers/index.ts)).
   The CMS never interprets content. All meaning lives in the renderer.
3. **The authoring UI is a section of the student app**, not a separate product
   (`learning-dashboard-fe/src/cms/`, mounted at the `/cms/*` route). One deploy, and the
   preview is by construction the real renderer. This is a genuinely good decision and
   ClassLab should copy it.

Also worth noting for later: there are **two write paths into content** — the CMS UI writes
to the CMS directly, *and* `learning-dashboard-be` proxies task writes
(`POST /tasks`, `POST /tasks/bulk/:moduleId`, `PUT /tasks/:id`, `DELETE /tasks/:id`,
`POST /tasks/:id/refresh` in `routers/learning_path.js`). Two doors into the same room is
how invariants get bypassed.

---

## 2. The template model, exactly

A task is **one polymorphic Mongo document**. `entities/Task.ts` has ~65 fields; apart from
`moduleId`, `rank`, `title`, `active` and `template`, essentially every one is
`Schema.Types.Mixed`:

```ts
// core-adhyayan-cms/entities/Task.ts:6-77  (abridged)
new Schema({
  moduleId: { type: String, required: true },
  rank:     { type: Number, required: true },
  template: { type: String, required: true },   // ← the discriminator
  mcq: Mixed, grid: Mixed, crossword: Mixed, hotspot: Mixed, labelling: Mixed,
  cardFlip: Mixed, cardFlipGame: Mixed, spinTheWheel: Mixed, guessWord: Mixed,
  jumblePuzzle: Mixed, questionnaire: Mixed, fillBlanks: Mixed, flowChart: Mixed,
  /* …~50 more sibling payload blobs… */
})
```

`template` selects **which sibling blob is read** and **which React component renders it**:

```
template: "activity-mcq"       → task.mcq       → <LearningTaskMcq>
template: "activity-crossword" → task.crossword → <LearningTaskCrossword>
template: "readonly"           → task.content   → <LearningTaskReadOnly>
```

Dispatch is one 685-line switch:
[`LearningTaskTemplate.tsx:219-682`](../../../learning-dashboard-fe/src/components/organisms/LearningTaskTemplate/LearningTaskTemplate.tsx).

### The 46 templates, by family

| Family | Count | Members |
|---|---|---|
| Presentation / frame | 3 | `readonly`, `introduction-screen`, `summary-screen` |
| MCQ | 7 | `activity-mcq`, `-mcq-tiles`, `-schola-mcq`, `-riddle`, `-mcq-feedback`, `-mcq-quiz-test`, `-mcq-quiz-summary-report` |
| Typed / written input | 6 | `activity-input`, `-subjective`, `-fill-blanks`, `-guess-word`, `-questionnaire`, `-table` |
| Drag & arrange | 8 | `activity-drag-n-drop`, `-drag-n-drop-items`, `-bucketing`, `-bucketing-v1`, `-reorder`, `-linking`, `-jumble-puzzle`, `-pick-items` |
| Select-on-image / spatial | 4 | `activity-hotspot`, `-labelling`, `-grid-select`, `-find-a-letter` |
| Reveal & game mechanics | 9 | `activity-card-flip`, `-card-flip-game`, `-flip-card-sequence`, `-flip-multi-card`, `-scratch`, `-scratch-card`, `-spin-the-wheel`, `-crossword`, `-range-slider` |
| Character / dialogue | 4 | `activity-conversation`, `-conversation-demo`, `-animate-conversation`, `-character-feedback` |
| Feedback & survey | 3 | `activity-rating`, `-feedback-form`, `-typeform` |
| Other | 2 | `activity-flow-chart`, `activity-simulator` |

Note the accretion pairs: `-bucketing` / `-bucketing-v1`, `-scratch` / `-scratch-card`,
`-conversation` / `-conversation-demo` / `-animate-conversation`. Old variants stay alive
forever because live content references them and nothing tracks which template a lesson
actually uses. **This is what an unversioned content store costs.**

### Cross-cutting fields (the good part)

Independent of `template`, any task may carry `overlay`, `prompts` (teacher/bot nudges),
`dialogues`, `characters`, `feedback`, `audio`, `backgroundAudio`, `assetsToPlay`,
`timerConfig`, `solution`, `badges`, `medal`, `currency`, `chatbotTrigger`,
`prevButton`/`nextButton`, `skipToSlideNumber`, `templateTag`/`jumpToTag`
([`models/task.ts:1047-1121`](../../../learning-dashboard-fe/src/models/task.ts)).

**So "template" only decides the interaction. Reward, narration, timing, branching and audio
are orthogonal layers on top.** That separation is the single best idea in this codebase and
v2 should adopt it explicitly (doc 03 §4).

### Two levels of type

Modules have their own type: `ModuleType = "normal" | "quiz" | "activity"`
([`cms.ts:70`](../../../learning-dashboard-fe/src/models/cms.ts)), and it changes editor
behaviour — [`TaskEditor.tsx:310`](../../../learning-dashboard-fe/src/cms/editor/TaskEditor.tsx)
skips a submit path when `currentModule?.type !== "normal"`. So there *is* a second tier,
but it is a behaviour flag rather than a real archetype, and it carries no layout.

---

## 3. Where the model leaks

The template set is declared in **five** places, and only one pair agrees. I computed the
diffs with `comm`, not by reading:

| Source | Count |
|---|---|
| `TemplateTypes` union — [`types.ts:3-49`](../../../learning-dashboard-fe/src/models/types.ts) | **46** |
| Render dispatcher — `LearningTaskTemplate.tsx:219-682` | **46** (identical set, both directions empty) |
| `docs/TEMPLATES.md` | **35** (1 stale, 12 missing) |
| `TEMPLATE_TYPES` + form registry — [`typesConst.ts:1`](../../../learning-dashboard-fe/src/constants/templateConstants/typesConst.ts), [`TaskEditorForm.tsx:109`](../../../learning-dashboard-fe/src/cms/TaskEditorForm/TaskEditorForm.tsx) | **18** |
| Legacy `TaskTemplates` dropdown — [`cms/constants.ts:8-37`](../../../learning-dashboard-fe/src/cms/constants.ts) | **7** |
| CMS server | **0** — no enum anywhere |

Consequences, each one a design lesson:

1. **No server-side validation of the discriminator.**
   [`TasksValidator.ts:5`](../../../core-adhyayan-cms/validators/TasksValidator.ts) is
   `body("tasks.*.template").isString()` and nothing else. A typo is accepted, stored, served,
   and lands on `default: return <></>` at `LearningTaskTemplate.tsx:681` — **a silently blank
   task in front of a child.** No error, no fallback, no log, no alert.
   → *v2: the discriminator must be a closed enum validated at write time, and the renderer's
   fallback must be a visible, reportable error surface, never `<></>`.*
2. **28 of 46 templates have no authoring form.** They can only be hand-written as JSON in a
   Monaco editor ([`CodeEditor.tsx`](../../../learning-dashboard-fe/src/cms/editor/CodeEditor.tsx),
   upload/download at `TaskEditor.tsx:410-458`). `activity-crossword` even has a finished form
   component that is commented out in both the registry and `TEMPLATE_TYPES`.
   → *v2: forms are generated from the schema, so coverage is 100% by construction.*
3. **Docs drift is structural, not sloppiness.** A hand-written `TEMPLATES.md` cannot track a
   hand-written union. It is 12 types behind.
   → *v2: docs are generated from the same registry as the forms.*
4. **Every payload is `Mixed` server-side and effectively `any` client-side**, so a malformed
   `mcq` block fails at render, in class.
   → *v2: per-template Zod schema, validated on write and in CI.*
5. **Answers are stored untyped.** `LearningModuleTaskSubmission { type: TemplateTypes; value: any }`
   ([`module.ts:168`](../../../learning-dashboard-fe/src/models/module.ts)) lands in
   `learning_module_responses` as a single `response` TEXT column (columns:
   `user_id, attempt_id, module_id, task_id, response`). No per-type schema, no `is_correct`;
   correctness is authored into the content and evaluated client-side.
   → *v2: if we ever want mastery analytics across 1,000 lessons, the response shape has to be
   typed per template at the same moment the template is registered.*
6. **No content versioning at all.** No `version`, no publish state, no immutable snapshot in
   the task schema — just `active: boolean` and `timestamps`. Editing a live task changes what
   a child in class sees, now.
   → *v2: immutable versions + per-room pinning (doc 04 §2).*

---

## 4. Verdict table

### Steal

| Idea | Why |
|---|---|
| One discriminator + orthogonal cross-cutting layers | Interaction is one axis; reward/narration/timing/audio are separate. Cleanly extensible. |
| Authoring UI inside the student app | Preview is the real renderer for free; one deploy; no drift between preview and class. |
| Content API dumb and small | Six routes, no interpretation. Content service should never know pedagogy. |
| Content DB ≠ learner DB | Different shapes, different scaling, different blast radius. |
| A JSON escape hatch for authors | Even with great forms, power authors need raw JSON + upload/download. Keep it — but validate on save. |
| `templateOptions` / per-task style overrides | Lets one template serve many looks without a new template. |

### Avoid

| Trap | Evidence | v2 answer |
|---|---|---|
| One flat tier of templates | 46 and climbing, with `-v1`/`-demo` accretion | Three tiers (doc 03 §2) |
| Fat optional-sibling payloads | ~65 `Mixed` fields on one document | Discriminated union with typed payload |
| Unvalidated discriminator | `isString()` → blank task for a child | Closed enum + write-time validation + visible error surface |
| Hand-written forms per template | 18/46 covered, crossword commented out | Schema-generated forms |
| Hand-written docs | 12 types behind | Generated docs |
| Untyped submissions | `value: any` → TEXT column | Per-template response schema |
| No content versioning | `active` flag only | Immutable versions + pinning + pointer rollback |
| Two write paths into content | CMS direct + BE proxy | One write path, one validator |

The summary judgement: **Adhyayan proves the discriminator-plus-payload model scales to
dozens of interaction types in production — and proves that without a schema registry
binding template → validation → form → docs → test, the model rots from the edges in.**
ClassLab's opportunity is to take the model and add the binding.
