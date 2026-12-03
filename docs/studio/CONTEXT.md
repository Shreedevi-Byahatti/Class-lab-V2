# ClassLab, the complete map for the Studio builder

Read this before designing anything. It describes production (`claude/relaxed-galileo-vspgn` at `516774de`,
2026-11-25) as found in the code on 2026-12-03, with file paths. Read the files it points to; do not trust this page
over the code.

## 1. How content is organized

**The chain:** course > curriculum > module > lesson. Authors edit `client/src/data/catalog/{courses,curricula,modules}.json`;
`scripts/gen-catalog.mjs` writes `client/src/data/catalog.generated.json`; only `client/src/lib/catalog.ts` reads it
(ADR-002, `docs/platform-foundations/adr/ADR-002-catalog-architecture.md`).

| File | Holds | Count |
| --- | --- | --- |
| `courses.json` | `id, title, curriculumIds[]` | 2 (`coding`, `math`) |
| `curricula.json` | `id, course, gradeBand, audience ("demo" or "paid"), title, moduleIds[]` | 17 (14 demo, 3 paid) |
| `modules.json` | `id, curriculum, title, lessonIds[]`, optional `status: "unpublished"` | 20 |
| `projects/index.json` | every live lesson id, in order | 68 |

- A lesson id is its file name: `client/src/data/projects/<id>.json`.
- **Demo or paid is set by the curriculum's `audience`**, not by the lesson (`isPaidOnly()`, `isPaidContent()` in
  `lib/catalog.ts`).
- **Two status levels:** a module can be `unpublished` (hidden everywhere; today only `coding-fundamentals`); a lesson
  has `status: published | teacher-preview | draft` (missing = published, `schema.ts:2390`). Students see only
  `published`. This is enforced on the client only; the server does not check it.
- **A second module source:** manifests in `client/src/data/modules/*.json` (read by `lib/moduleManifests.ts`) hold
  each module's lesson list for the module page: `n, title, concept, summary, objectives, status (open | placeholder),
  projectId`. The module page counts from these, not from `modules.json`. The Studio must keep both in step.

## 2. Every Grades 1-5 lesson today

**Scope (Suneet, 2026-12-03): coding only.** The maths rows below are listed so you know they exist; ignore them, and
every other maths lesson or module (including the Grades 7-8 ones). New Curriculum V2 modules are authored from
scratch; the lessons below are context and, for Teach the Machine Lessons 1-5, the quality benchmark.

| Module | Title | Grades | Demo / paid | Lessons (status) |
| --- | --- | --- | --- | --- |
| `robo-adventures` | Robo Adventures | K-2 | demo | `robo-junior`, `robo-big-day-out` (published) |
| `coding-taster` | Coding Taster | 1-2 | demo | `tiny-l1-signal` (**draft**) |
| `coding-fundamentals` | Coding Fundamentals (Tiny) | 1-2 | paid, **unpublished** | `tiny-l1-signal` .. `tiny-l9-synthesis` (all draft; manifest lists a 10th, `tiny-l10-capstone`, with no file) |
| `teach-the-machine` | Teach the Machine | 1-2 | paid | 15 files, see below |
| `game-makers` | Game Makers | 3-5 | demo | `world-cup-penalties` (published) |
| `how-ai-works` | How AI Actually Works ("Blip" / "My Hatch") | 3-5 | paid | `blip-l1-hatch` .. `blip-l9-drop-day` (9, published) |
| `number-bonds` | Number Bonds | 1 (math) | demo | `candy-shop-combos` |
| `place-value` | Place Value | 2 (math) | demo | `maya-tower-crew` |
| `fractions` | Fractions | 3 (math) | demo | `pizza-fractions` |
| `fraction-operations` | Grade 4 Fractions | 4 (math) | demo | `bridge-builder` |
| `coordinate-plane` | The Coordinate Plane | 5 (math) | demo | `coord-city-g5` |

Next band up (demo, published): `hero-arcade` (`archery-game`), `python-lab` (`times-table-machine`).

**Teach the Machine: the benchmark.** The live module lists 15 lessons: the current Lessons 1-5 (`doodle-l1-meet-ai`,
`doodle-l2-make-examples`, `doodle-l3-how-it-answers`, `doodle-l4-find-where`, `doodle-l5-make-better`; shipped
2026-11-16 with the rail teacher notes) and an older storyline set (`doodle-l1-two-jobs` .. `doodle-l10-expo`). Its
manifest (`client/src/data/modules/teach-the-machine.json`) shows Lessons 1-5 `open` and 6-10 `placeholder`.
**The current Lessons 1-5 are Suneet's quality benchmark for every new lesson;** study them first. The curriculum's
AI02 module will be written new, not mapped onto these files.

**Demo lessons** (first class, any curriculum with `audience: "demo"`), coding only: `robo-junior`, `robo-big-day-out`,
`tiny-l1-signal` (draft), `world-cup-penalties`. `docs/LESSON-RULES.md` section 1 defines a demo as one
self-contained, story-driven first project.

## 3. What a lesson file is (`client/src/data/projects/schema.ts`)

Top-level fields are lenient (unknown keys stripped); every `stageConfig` is strict.

- **Project** (`ProjectSchema`, line 2332): `id, title, subtitle, ageBand, estimatedMinutes, status, sidebarMode,
  thumbnail, badge, mentor`; behavior flags (`focusMode, strictOrder, celebrations, quizLook, slideLayout,
  immersiveBeats, authoring, quickCheck`); rail flags (`railCollapsible, railStartsCollapsed, railTeacherBrief`); code
  runtime (`toolbox, runtime, files, outputInRail, pyMachine, seedAssets, carryFiles`); `outputs, outcomes, crew,
  postClass`; and `tasks[]`.
- **Task / step** (`Task`, line 2033): `id, title, instructions, whatYoullLearn, conceptIds`; `stepType` (intro, story,
  teach, unplugged, guided, practice, debug, create, reflect, checkpoint, celebrate); `success, intendedSolution,
  solutionBlocks, starterBlocks, commonError, hints, toolbox`; teacher fields `teacherNote` (never shown to a child),
  `teacherPoints` (at most 2 lines, used by the rail brief), `teacherKey: {teaches}`; `stageType` + `stageConfig`;
  `interaction`; `theory`; code fields (`starterCode, language, validator, quiz, cassette, pySheet`); `cta`.
- **Theory** (line 1911): `title, body` plus either paged `beats[]` or a learning page, never both.
- **Beat** (line 1636): `type` (story, concept, example, unplugged, demo, question, recap, celebrate, cliffhanger);
  `image, imageDescription, caption, say`; questions (`options[]` with exactly one `correct`, `commit` predictions,
  `reveal`); `interaction, activityLayout`; `explainer` (term, text, points, diagram); `teacherNote`.
- **Onboarding** (the 4-5 story slides before a lesson): `client/src/data/projects/<id>-slides.ts` exports the slides
  and concept chips; registered by hand in `client/src/data/projects/onboarding.ts` (`getOnboarding()`, line 417).
  No lesson field links to it.

Short real examples: a Grades 1-2 code step at `doodle-l1-meet-ai.json:578` (yard stage, `solutionBlocks`,
`teacherKey.teaches`, two `teacherPoints`); a Grades 3-5 debug step at `blip-l1-hatch.json:417` (trainer stage).

**Stage types** (`STAGE_TYPES`, `schema.ts:61`; registry `client/src/lib/blockly/stages/registry.tsx:18`): sprite
(legacy), maze (Robo, Tiny), workshop (Robo kit), teach (beats only), sink (Tiny events), pizza, candy, tower, bridge,
coord (maths), shootout (World Cup), archery, probability (Grade 7), linear (Grade 8), trainer (Blip / Hatch, real
in-browser ML), doodle (Teach the Machine drawing bench), world (TTM drawings drive a world), yard (TTM coding steps,
the Sorting Yard).

**The content gate** (`pnpm validate:lessons`, root `package.json`): a self-test of the gates; concept index and catalog
up to date (ids, no dangling references, published ids never removed); teacher key (one correct answer, solutions load,
`teaches` lines); lesson tiles; TTM art files exist; vocabulary explained before use; assessment (3+ options, a reveal
on each); one teaching format per lesson; agent-lesson visuals; code-step proofs; step titles at most 23 characters;
hands-on pacing; cassettes real; CTA and outputs consistent; the Zod schema on every lesson.

**Authoring docs to read:** `docs/LESSON-RULES.md` (the rule book), `docs/ai-studio/g1-2/` (Teach the Machine:
`authoring-guide.md`, `PLAY-DESIGN-RULES.md`, `bug-bash-lenses.md`, `teach-the-machine-redesign.md`,
`ttm-coding-yard.md`, outlines and reviews), `docs/ai-studio/DESIGN.md` and `docs/ai-studio/module-7-lessons.md`
(Blip / Hatch, Grades 3-5), `docs/paid-experience/tiny-authoring-playbook.md` and `content-architecture.md`,
`docs/teacher-preview/PLAN.md`, and the skills in `.claude/skills/` (`teacher-key`, `maze-generator`, `pib-art`,
`classlab-ai-lessons`).

## 4. Where things live in the app (production `516774de`)

**The Studio question in one paragraph.** Lessons are not in the database: each is a JSON file in
`client/src/data/projects/`, loaded at runtime with a dynamic import (`client/src/pages/ProjectWorkspacePage.tsx:474,536`)
and checked at build time (`pnpm validate:lessons`). The catalog (`client/src/data/catalog/*.json`) is turned into
`catalog.generated.json` by `scripts/gen-catalog.mjs` and read only through `client/src/lib/catalog.ts`, which calls
itself a "frozen seam" that can go "async / DB-overlay later" (lines 1-4). No API route reads or writes lesson or
catalog content today, and lesson publication status is enforced only on the client (`lib/catalog.ts:108-117`). There
is no `/admin` area: admin is an email allowlist (`ADMIN_EMAILS`, `isAdminEmail()` in `api/_utils/auth.ts:20-29`),
checked inline per handler.

### Routes (`client/src/App.tsx`)

| Path | Page | Who |
| --- | --- | --- |
| `/projects` | `LandingPage` (Projects home) | everyone |
| `/modules/:moduleId` | `ModulePage` | everyone; teachers also see "teacher-preview" lessons (`ModulePage.tsx:168`) |
| `/projects/:projectId` | `ProjectWorkspacePage` (the lesson workspace) | everyone |
| `/rooms`, `/rooms/:roomId` | `RoomsListPage`, `RoomDetailPage` (live classes, roster, peek) | teachers |
| `/library`, `/concepts`, `/portfolio` | `LibraryPage`, `ConceptsPage`, `PortfolioPage` | everyone |
| `/whats-new` | `WhatsNewPage` (posts hard-coded in the page) | teachers |
| `/settings/invites` | `InvitesPage` | teachers with `canManageInvites`; the only `/settings/*` route |
| `/play/:token` | `PlayPage` (student play link) | students |
| `/u/:handle/a/:slug` | `AppPlayerPage` (public share player) | public |

Settings is a modal, not a page: `client/src/components/settings/SettingsModal.tsx`, opened from `TopNav.tsx:215`; its
Invites link shows only when `GET /api/auth/whoami` reports `canManageInvites`.

### The lesson workspace (`ProjectWorkspacePage.tsx`)

- **Left:** `FilesPanel`, only for lessons that use files or assets.
- **Center:** `EditorTabs` with LabChat (`ChatPanel`), LabBoard (`WhiteboardPanel`), LabConcepts (`LabConceptsPanel`:
  learning slides, beats, quizzes, boards) and the build tab, then file tabs. On code steps the build tab is **BlockLab** (`AppLabPanel` / `WebBlockLab` /
  `PyBlockLab`). On `doodle` steps the same slot hosts the bench and Lab boards and reads **"🎨 Doodle Lab"** (tab text
  "Lab") on `railTeacherBrief` lessons, "🎨 Doodle Studio" elsewhere (`ProjectWorkspacePage.tsx:3118-3134`; Suneet
  chose "Lab" on 2026-11-16). The Lab tab is not BlockLab.
- **Right rail,** chosen by `lesson.sidebarMode`: `codeLab` -> `CodeLabSidebar`; `shell` -> `ShellSidebar`;
  `stepFocus` -> `SproutSidebar` (boards embedded in the rail); otherwise `LessonSidebar`.
- **Teacher vs child in the rail.** A teacher is confirmed with `apiWhoami()`; a `/play` session never is. Teachers see
  the **teacher brief** on step cards (minutes, `teacherKey.teaches`, `teacherPoints`) when `lesson.railTeacherBrief`
  is on (`components/workspace/railTeacher.tsx`, `railParts.tsx`, `SproutSidebar.tsx`). The **🗝️ teacher key**
  (`TeacherKeyCard.tsx`; quiz answers derived by `lib/teacherKey.ts`): on `railTeacherBrief` lessons the floating key
  is off (`ProjectWorkspacePage.tsx:2657-2661`); quiz steps keep a key in LabConcepts and code steps keep the BlockLab
  key. Today both still print the `teaches` line (see gap 5). Children see the step list, instructions, the
  Learn button and the embedded stage, never the key or brief.
- **Live output in the rail:** an activity can take over the rail through `client/src/lib/railLive.ts`
  (`useRailClaim`); today the picture-AI TV (`components/concepts/RailTv.tsx`).

### Boards and activities

- `task.stageType` + `task.stageConfig` pick an engine board; 18 stage types (`STAGE_TYPES`, `schema.ts:61`), each
  with a strict config schema (`STAGE_CONFIG_SCHEMAS`, `schema.ts:515`). Engines: `client/src/lib/blockly/stages/`.
- `task.theory.beats[]` are played by `ConceptBeatsPlayer` (`components/concepts/ConceptBeats.tsx`) in LabConcepts:
  picture and story beats, multiple-choice questions, predictions, explainers, figures.
- `beat.interaction` / `task.interaction` pick a hands-on board by id from `ALL_INTERACTIONS` (`ConceptBeats.tsx:80`),
  which merges the per-lesson registries (`LessonInteractions.tsx`, `DoodleInteractions.tsx`,
  `DoodleM8L1`..`M8L5` activities, and others).
- **The template library is code, not data:** `client/src/components/templates/`: `ChoiceTiles` (multiple choice,
  single / check / multi), `MatchLinks` (tap-to-link pairs, drag variant), `RevealTiles` (tap to reveal), `RoundChoice`
  (one item a round, sorted into boxes), `RunStage` + `Says` (an input goes into a machine). (`templates/Celebrate.tsx` is the confetti effect used by
  `CelebrateWatcher.tsx`, not a board, and `index.tsx` does not export it.) Option data
  follows Adhyayan's shape `{id, contents:[{type, value}], isCorrect, feedback}` (`types.ts`). A lesson does not name a
  template; a per-lesson activity component builds one in TSX (for example `DoodleM8L1Activities.tsx` registers
  `m8l1-make-examples` as a MatchLinks board). **For the Studio this is the biggest design question:** a board studio
  needs boards that are data. **Real use is narrow:** `ChoiceTiles` and `RevealTiles` are in no lesson; Teach the
  Machine L1-L3 use `MatchLinks`, `RoundChoice`, `RunStage` + `Says`; L4-L5 are hand-built on `ActivityFrame`
  (`CONTEXT-CHECK.md` section (b), PR #182).
- Other board kits in `client/src/components/concepts/`: `ActivityFrame`, `PlayBoard`, `LearnBoard`, `StackSlide`,
  `DragMatch` and the diagram registries.
- "Studio" already names an in-lesson mode: a step with `stageType: "doodle"` and no beats plays as a Studio step
  (`ProjectWorkspacePage.tsx:1860`). Call our tool "Lesson Studio".

### Teacher surfaces

Rooms (`RoomsListPage`, `NewRoomDialog`), room detail and **Peek** at one child live (`components/rooms/PeekPanel.tsx`,
`DoodlePeek.tsx`, `HatchPeek.tsx`), the avatar strip, Concy safety alerts (`TeacherAlerts.tsx`), the module page,
teacher preview (catalog status `teacher-preview`, plan in `docs/teacher-preview/PLAN.md`), What's New with a
read-check quiz, the bug reporter. No analytics page.

### Design system

- Tailwind (`client/tailwind.config.ts`: Catppuccin `ctp.*`, `snap.*`, Inter) and CSS variables in
  `client/src/index.css`: themes `--ctp-*`, the LabConcepts "Aurora" `--lc-*` tokens and the `--play-*` aliases boards
  use. Fonts self-hosted. No component library: custom components (`client/src/components/shared/`), custom icons
  (`components/icons.tsx`) and emoji.
- Design rules: `docs/ai-studio/g1-2/PLAY-DESIGN-RULES.md`, `docs/LESSON-RULES.md`, `docs/ai-studio/g1-2/authoring-guide.md`.

### Internal tooling to build on

- **Preview harness pages:** 54 `client/preview-*.html` with `client/src/preview-*.tsx`, no auth or database, dev
  server only (not in the production build). Key ones: `preview-learn` (every learning slide), `preview-templates`
  (every template state), `preview-quiz`, `preview-board`, `preview-key` (the real teacher key from lesson JSON),
  `preview-teacher-rail`. These are the seed of the Studio's live preview.
- **Admin precedents:** the invites console (`InvitesPage.tsx`, admin-only grants section) and the invite-managers grant
  list (`api/_utils/inviteManagers.ts`, migration 020); platform flags (`api/_utils/platformFlags.ts`, changed only by
  `scripts/flip.mjs` with an audit row).
- **Playwright scripts** that walk previews and lessons: `scripts/stg-template-states.mjs`, `stg-quiz-states.mjs`,
  `doodle-playtest.mjs`, `trainer-playtest.mjs`, `screenwalk*.mjs`.

### API and auth

One Express function (`api/index.ts:49-59`): `/api/auth`, `/api/play`, `/api/rooms`, `/api/tools`, `/api/ai`,
`/api/state`, `/api/library`, `/api/settings`, `/api/applab`, `/api/report`, `/api/whats-new`, `/api/health`. Teachers:
Supabase JWT, invite-only (`requireAuth`, `api/_utils/auth.ts`). Admin: `isAdminEmail()` inline. Students:
`X-Student-Token` (`api/_utils/playAuth.ts`). The service-role key bypasses row-level security, so every query must
filter by owner.

## 5. Known gaps the design must account for

Found while mapping production on 2026-12-03. Note each in the design; fix none of them without a brief.

1. **Boards are code, not data.** A lesson cannot name a template; per-lesson TSX builds each board. A board studio
   needs board data the Studio can edit (the biggest technical question behind the design).
2. **Lesson status is enforced only in the browser.** Nothing on the server checks `published`.
3. **Two module lists** (`catalog/modules.json` and `data/modules/*.json` manifests) must agree. When Build publishes
   a new module it must write both.
4. **Preview pages are dev-server only** (not in the production build), so a hosted Studio needs its own preview route.
5. **The teacher key (decided by Suneet, 2026-12-03):** the key shows answers only; teaching guidance lives in the
   teacher notes (`teacherNote`, `teacherPoints`, the rail teacher brief). `docs/LESSON-RULES.md` section 8 is right.
   The code still has the old pattern (`teacherKey.teaches`, checked by `scripts/teacher-key-check.mjs`, rendered
   by `TeacherKeyCard.tsx` and the quiz key, and read by the rail brief in `railTeacher.tsx:44,57`). Where the
   one-line teaching guidance goes instead, and the code change that moves it, are in `ANSWERS-CONTEXT-CHECK.md` A3.
6. **Timing:** new lessons are planned for 50-60 minutes of a 60-minute class; existing lessons are not re-timed.
