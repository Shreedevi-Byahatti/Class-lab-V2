# Lesson Studio: the study before the MCP (2026-12-04)

**Status: findings, for Suneet. Corrected 2026-12-04 after his answers** (`QUESTIONS.md`, top). The next module is
Curriculum V2's `AI02`, authored from scratch (`AI02-FACT-CHECK.md`). It is not Lessons 6-10 of the live module.

I played every lesson in three sets:
- the 8 coding demos;
- the 9 tiny lessons;
- the 5 Teach the Machine lessons.

I also traced how Teach the Machine was made, starting from its slide decks, and mapped what the platform can do.

The questions this raises are in `QUESTIONS.md`. Facts cite `file:line` or a command I ran today. Tags: [Certain] I
checked it; [Likely] strong inference; [Guessing] no basis.

---

## 0. What I found, hardest first

1. **A Teach the Machine lesson is not a JSON file.** [Certain]
   - Each lesson is made of:
     - a Python builder (`scripts/m8l1-build.py` to `m8l5-build.py`, 443 to 517 lines each);
     - lesson-specific React boards and diagrams (`client/src/components/concepts/DoodleM8L*.tsx`);
     - lesson-specific activity and notes modules with their own tests (`client/src/lib/doodle/m8l*Activities.ts`, `m8l*Notes.ts`);
     - its own pictures.
   - The JSON is the builder's output. Rerunning the five builders today reproduced the committed JSON byte for byte.
   - Every one of the 67 production commits that changed these five files also changed their builder.
   - No demo lesson and no tiny lesson has a builder; for those 16, the JSON and its code are the source.
   - So an MCP that only writes JSON can make a tiny-style lesson. It cannot make a Teach the Machine lesson without
     writing code.
2. **The source those builders cite is not in the live repo.** [Certain]
   - `m8l1-build.py:3` names the teaching deck as "Source of truth for the teaching".
   - These exist only on the backup tag `backup/2026-11-25/branch/agent/teach-the-machine-decks`:
     - the decks;
     - the module outline and the objectives;
     - the story outline and the image plan;
     - 28 critiques;
     - the tests that pin every AI answer printed on a slide.
3. **The old module's decks cover all ten lessons, but they are not AI02.** [Certain]
   - All ten are written and critiqued. They are now in `docs/ai-studio/g1-2/teach-the-machine-decks/`.
   - AI02 shares their spine: the child's own picture AI, the Tricky List, the Expo.
   - It differs in lessons and skills (`AI02-FACT-CHECK.md`), so it is authored from scratch.
   - The decks are the model of a learning pass, and a source of engine-checked examples.
4. **Every lesson I could play offline plays end to end in the real app.** [Certain; section 1]
   - 103 of 105 code steps passed. The app recorded each one as done.
   - The other two are an AI painting step, refused offline by design, and a timed duel. My player shot the duel
     blind; the repo's own simulation wins it 98% of the time.
   - Every step opened at the three standard sizes.
   - I found six step titles cut off in the step list at iPad size, and one step counter cut off at every size.
     Small things, listed in section 1.
5. **The browser tests did not "stop running". CI never ran them.** [Certain]
   - CI runs the static gates and three headless simulations, and it is green (`.github/workflows/ci.yml:55-59`).
   - The browser walks were run by hand in earlier sessions, where Playwright found its own browser. Here they fail, and
     the fix is small (section 5).
6. **Where Teach the Machine lives, almost nothing is reused.** [Certain]
   - 34 slide interactions are in use, and each belongs to exactly one lesson.
   - The 7 Studio boards in Teach the Machine L1-L5 belong to one lesson each.
   - A board template library exists (`client/src/components/templates/`), but no lesson file can name a template.
   - Tiny lessons are the opposite. One maze stage and 36 named toolboxes, with every level written as data. That is the
     part of "tiny lessons are the good ones" that matters for the MCP.

## 1. What I played, and how

**How.** Everything ran in the real app, with no database and no outside network.
- **Setup:** only the client runs (`npx vite --port 5243`), with a dummy Supabase address
  (`VITE_SUPABASE_URL=http://127.0.0.1:9`). The browser blocks `/api` and every other origin, and this container has no
  `.env` files.
- **What the player does** (`docs/studio/play-kit/play.cjs`):
  - opens the story cover and every story slide;
  - selects each step;
  - pages every slide;
  - answers every quiz (the first question wrong, then right);
  - on a code step, loads a solution onto the real Blockly canvas, presses Play, and reads the app's own saved progress
    (`completedTaskIds`) to see whether the step counted as done.
- **Solutions:**
  - the lesson's own `solutionBlocks` where it has them;
  - for the 61 tiny and Robo levels that have only a written `intendedSolution`, block solutions I wrote from each map
    and toolbox (`play-kit/tiny-solutions.cjs`).
- **Times-table Machine:** the repo's own `scripts/pyblocks-browser-walk.mjs`, which swaps Pyodide for local `python3`.
- **The Teach the Machine boards** were played earlier in this session, by the repo's own `scripts/doodle-l1..l5-*-walk.mjs`.
- **Sizes:**
  - the full play at 1470x695;
  - the first screen of every step at 1194x834 and 1920x907 (`play-kit/sizes.cjs`). These are the sizes
    `LESSON-RULES.md:270` names.
- **Teacher view:** offline only. The key preview (`/preview-key.html`) for the 6 demo lessons it covers, and the rail
  brief (`/preview-teacher-rail.html`) for Teach the Machine L1-L3.

| Lesson | Set | Steps | Story slides | Code steps solved | Other sizes (1194 / 1920) | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `robo-junior` | demo | 7 | 5 | 5/5 | clean / clean |  |
| `robo-big-day-out` | demo | 12 | 6 | 10/10 | clean / clean | A "Part 1 complete" card mid-lesson |
| `tiny-l1-signal` | demo + tiny | 14 | 5 | 8/8 | clean / clean | Finish screen shows 🤖, not Tiny |
| `world-cup-penalties` | demo | 13 | 5 | 8/9 | 2 step titles cut off in the step list / clean | The 9th, "design your kit", paints with AI: refused offline, and the child sees "Failed to fetch" |
| `archery-game` | demo | 12 | 5 | 7/8 | 1 step title cut off in the step list / clean | The final duel lost to my blind tapping; the repo's simulation of a child who times shots wins it 98% |
| `times-table-machine` | demo | 9 | n/a | 7/7 (repo walk) | clean / clean | The repo's own walk; Pyodide swapped for local python3 |
| `hero-comic-studio` | demo | 10 | (a project card) | not runnable here | clean (only concept-card previews, cut short on purpose) / same | No step runnable offline: AI pictures, and Python on Pyodide |
| `planner-blocks` | demo | 13 | (a project card) | 6/6 | the step counter reads "Step …" / same, at every size | Web block steps, graded by Check. Start button 8px below the window at 1470x695 (the card scrolls) |
| `tiny-l2-kitchen` | tiny | 12 | 5 | 6/6 | clean / clean |  |
| `tiny-l3-loops` | tiny | 12 | 5 | 6/6 | clean / clean |  |
| `tiny-l4-events` | tiny | 12 | 4 | 6/6 | clean / clean |  |
| `tiny-l5-conditionals` | tiny | 12 | 4 | 6/6 | clean / clean |  |
| `tiny-l6-variables` | tiny | 12 | 5 | 6/6 | clean / clean |  |
| `tiny-l7-nested` | tiny | 12 | 5 | 6/6 | 1 step title cut off in the step list / clean | "Climb One Row, Then Again" (25 characters) |
| `tiny-l8-combine` | tiny | 12 | 5 | 6/6 | 2 step titles cut off in the step list / clean | "Stretch B: A Loop Inside a Loop", "Stretch C: Sneak and Move" |
| `tiny-l9-synthesis` | tiny | 12 | 5 | 6/6 | clean / clean |  |
| `doodle-l1-meet-ai` | Teach the Machine | 11 | 4 | 1/1 | clean / clean | Code step on the Sorting Yard; boards by the repo's walk |
| `doodle-l2-make-examples` | Teach the Machine | 11 | 4 | none | clean / clean | No code step; boards by the repo's walk |
| `doodle-l3-how-it-answers` | Teach the Machine | 12 | 4 | 1/1 | clean / clean | Code step on the Sorting Yard; boards by the repo's walk |
| `doodle-l4-find-where` | Teach the Machine | 11 | 4 | 1/1 | clean / clean | Code step on the Sorting Yard; boards by the repo's walk |
| `doodle-l5-make-better` | Teach the Machine | 12 | 4 | 1/1 | clean / clean | Code step on the Sorting Yard; boards by the repo's walk |

**Teach the Machine boards**, played earlier today by the repo's own walks at 1470x695:
- puzzles completed: L1 4, L2 6, L3 6, L4 3, L5 4;
- 0 page errors and 0 overflow in every lesson.

**What I could not play here, and why.**
- **Hero Comic Studio.** The picture steps call AI image generation, which spends money. The code steps need Pyodide from
  a CDN, which is blocked here. I played its screens only.
- **Concy (LabChat).** It needs the API and a model provider.
- **The teacher's room view.** It needs a signed-in teacher.
- **Carrying work between devices.** Each lesson started in a clean browser, so this was not exercised.

**Small things I saw while playing.**
- **Tiny's finish screen shows a robot (🤖)** in a mouse lesson. The finish modal picks its mascot from a per-stage switch
  in code (`client/src/pages/ProjectWorkspacePage.tsx:3667`). Tiny lessons have no entry there, so they get the default.
  The maze itself uses the lesson's own `robotEmoji: 🐭`. [Certain]
- **Blockly loads files from `blockly-demo.appspot.com`.** No `media` path is set anywhere in the app
  (`client/src/components/workspace/WebBlockLab.tsx:188` says so), so every child's browser asks a Google host. Behind a
  school firewall, Blockly's own controls go blank. [Certain that the request is made; the firewall effect is that file's own note.]
- **Six step titles are cut off in the step list at iPad size (1194x834).** They are in tiny L7 and L8, World Cup and
  Archery. Those modules are waived from the title check (`QUESTIONS.md` Q14). [Certain: screenshots]
- **The planner's step counter reads "Step …"** at every size. Its 13 progress dots leave no room for "Step 3 of 13".
  [Certain: screenshots at 1194x834 and 1920x907]
- **When World Cup's AI painting fails, the child sees the raw browser error** "AI couldn't paint that, Failed to fetch".
  Here it failed because the network was blocked. [Certain: screenshot]
- **All nine tiny lessons are drafts**, so no student can open one (`client/src/lib/catalog.ts:117-118`). This was your
  call on 15 Nov (`c8cb3d59`). It also closes the Grade 1-2 demo, whose only lesson is `tiny-l1-signal` (`QUESTIONS.md` Q15).

## 2. How Teach the Machine was made: the pipeline that came first

| When | What | Where it lives now |
| --- | --- | --- |
| 8 Oct | A played audit of production (136 findings), then a redesign: Concy hosts, "teaching cards", 45 minutes | `docs/ai-studio/g1-2/teach-the-machine-redesign.md` (on production; superseded in practice) |
| Oct | The October lessons, `doodle-l1-two-jobs` to `doodle-l10-expo` | Published, positions 6-15 in the module |
| Early Nov | "Manuscript 19", content first | In no branch or tag. The objectives doc cites it at a path on Suneet's laptop |
| 10 Nov | Learning content, then the objectives with five decisions from you, then the module outline (learning only) | Backup tag |
| 10 Nov | **Pass 1, learning:** ten teaching decks, 15-19 slides each, with placeholders where a real drawing or AI answer belongs | Backup tag |
| 10 Nov | **Pass 2, examples:** each placeholder replaced by a real pack drawing. Its real answer is probed on the engine (k = 1) and pinned in a test (`deckExamplesL3-L9`) | Backup tag |
| 10 Nov | **Pass 3, story:** the Doodle Expo story, captions that set the scene and never state an AI result | Backup tag |
| 10 Nov | The image plan | Backup tag, marked "needs rework" |
| 13-17 Nov | **Pass 4, activities, inside the app:** builders, boards, quizzes with coded pictures, teacher notes reviewed three times, code steps on the Sorting Yard | Production: Teach the Machine L1-L5 |
| 18 Nov | Lesson 6 of the old module, built the same way | Backup tags only; to be ignored (`BENCHMARK-BRIEF.md` section 1) |

The L1 builder still calls its activities "a FIRST DRAFT for Suneet's review; the activities pass has not been agreed
yet" (`scripts/m8l1-build.py:5-6`). The lessons shipped with them anyway, so the fourth pass never had the same
review the first three had. [Certain that the line is there; whether you later agreed the activities, I don't know.]

**The rules each pass kept.** These come from `teach-the-machine-decks/BRIEF.md` and `EXAMPLES-BRIEF.md`.
- **The deck is for the live teacher. It teaches only:** no activities, story or characters.
- **Words:** one name per thing, plus a banned list (learner, model, train, data, label, version, "the AI thinks").
- **Truth rules:** every claim about the picture AI must agree with the engine facts in the objectives doc. Examples:
  - only Teach changes it;
  - it always answers with one of its names;
  - bigger or moved drawings don't fool it.
- **No AI answer printed on a slide unless it is a real run pinned in a test.**
- **No near ties:** the winning name must win by at least 0.05.
- **A check is an act,** never a vote that gives the answer away.

**Where the fact checker and the subject expert worked.** A separate Claude session ("G6-8") critiqued every pass before
the next started. Its job was:
- **The teaching:** read the lesson against its row of the outline, the brief, and the engine code at `file:line`.
  Rank the findings P0, P1 and P2, each with an exact fix and a verdict.
- **The truth:** run its own probe of the picture-AI engine and quote the output. Pin each result in a test before any
  slide shows it.
- **The story:** captions never state a result that a slide later asks the child to find.
- **The pictures:** open each one full size against the words that use it. This is how the image plan failed: faces in
  the screen, grown-ups, a box drawn differently each time.
- **The final re-check:** three reviewers read all ten decks after every fix round and ran the pinned tests: 29/29, 5/5,
  28/28 and 37/37.

**What the MCP takes from this.**
- **The fact checker belongs on the slides.** That means the deck pass and the examples pass, before any board exists.
  That is where a wrong idea is cheapest to fix.
- **"Truth" means a deterministic engine.** For an AI lesson, an AI result shown to a child must come from the real
  engine and be pinned by a test. For a coding lesson, the same role is played by the maze simulation in the
  `maze-generator` skill: a puzzle must be proved to force its concept.
- **The pass order is a gate.** No activities before the deck passes its critique. `QUESTIONS.md` Q3 asks you to confirm.

## 3. What the platform can do: the capability map

The MCP has to "suggest the right path on the basis of the capabilities". For anything a lesson wants, it needs to know
whether the lesson can be made as **data**, needs **small wiring**, or needs a **new capability**.

**3.1 By data only: a lesson file, no code.** [Certain, from `client/src/data/projects/schema.ts` and usage counts today]

| Capability | Today | Notes |
| --- | --- | --- |
| Steps | 11 step roles (`schema.ts:2051-2053`) | intro, story, teach, unplugged, guided, practice, debug, create, reflect, checkpoint, celebrate |
| Slides (beats) | Every lesson in the repo uses them | Types in use (beat counts): concept 542, question 396, story 231, scene 73, recap 66, unplugged 52, demo 52, example 30, celebrate 27, cliffhanger 17 |
| Quiz questions | `question` beats with options, `reveal` and optional `figure` | 15 figure kinds; `doodle` is the Teach the Machine one |
| Maze levels | `stageType: "maze"` and its config | 10 lessons. Themes, props, trail, `maxBlocks`, `requireBlockType`, `stealth` and the rest of the forcing switches |
| Other stages reused by config | `sink`, `shootout`, `archery`, `workshop`, `trainer`, `world`, `doodle` modes | Each is configurable within its own lesson family |
| Toolboxes | 36 named toolboxes (`client/src/lib/blockly/toolbox.ts`) | A lesson picks one by name |
| Teacher layer | `teacherKey`, `teacherNote` per slide, `teacherPoints` | The key's quiz answers are derived, never typed (`client/src/lib/teacherKey`) |
| Story pictures | `story` beats with an image path | The picture has to exist; making it costs money |

**3.2 Small wiring: a code PR, release class A or B.**

| Want | What it takes |
| --- | --- |
| An opening story | A `<id>-slides.ts` file and a line in `client/src/data/projects/onboarding.ts` (`LESSON-RULES.md` section 11) |
| A new toolbox | An entry in `toolbox.ts` |
| A coded diagram | A component plus an entry in `client/src/components/concepts/diagramRegistry.ts` |
| A tiny scene | An entry in `TINY_SCENES` (`client/src/components/concepts/scenes/tinyScenes.tsx:2367`, 145 entries) |
| A finish-screen mascot | Today a per-stage switch (`ProjectWorkspacePage.tsx:3667`). It belongs in lesson data |
| A new Teach the Machine code step | A new value in the yard's `source` list (`schema.ts:1382`, four values, one per lesson) |

**3.3 New capability: an engineering request with its own plan.**

| Want | Why it is code today |
| --- | --- |
| A new kind of board | The template library has 5 templates (`client/src/components/templates/`): ChoiceTiles, MatchLinks, RevealTiles, RoundChoice and RunStage. Only lesson-specific components use them. A lesson file cannot ask for one |
| A new slide interaction | 34 in use, each registered in code and each used by one lesson |
| A new stage | 18 stage types (`client/src/lib/blockly/stages/registry.tsx:18`). `CLAUDE.md` still says 13 |
| What AI02 needs | A rule machine beside a trained one (N01), the grid view of a drawing (N02), the child's character and worlds (N08), playtest mode (N09, N11), and cross-lesson carry. All listed in `AI02-FACT-CHECK.md` |

**3.4 How the MCP suggests the right path.**
1. **Read the want.** The lesson asks for something, for example "the child sorts drawings into taught and new".
2. **Match it against the capability list:**
   - **data:** write it;
   - **small wiring:** say so, and open a code PR beside the lesson, release class A or B;
   - **new capability:** stop. Write an engineering request: what, why, which lessons wait for it.
3. **Never quietly shrink a lesson to fit.** `LESSON-RULES.md` section 11 says to list missing capabilities as a build
   roadmap. It never says to mark a module down.
4. **Keep the list true.** Generate it from the code: the `StageType` union, the schema enums, the interaction maps,
   `TOOLBOXES_BY_NAME`, `ALL_DIAGRAMS` and `TINY_SCENES`. A short hand-written description sits beside it. A check fails
   when the code gains a capability that has no description.
   - This answers "how will I update the MCP": you don't. Adding the code updates the list, and the check makes someone
     describe it.

## 4. Platform work: to finish Teach the Machine, and to run the MCP

| # | Work | Why | Class |
| --- | --- | --- | --- |
| P1 | Decide what the source is for builder lessons (Q1), and add a builder-and-JSON sync check | The MCP must edit the real source | B (tooling) |
| P2 | Bring the decks, critiques and `deckExamples` tests into the repo (Q2) | The builders cite them; the critic and the reviewer need them | A (docs) + tests |
| P3 | ~~Bring Lesson 6 back from the backup tags~~. Withdrawn: AI02 is the next module (`QUESTIONS.md` Q5) | | |
| P4 | Add the new L1-L5 to the vocabulary check, with the decks' banned words (Q13) | Clean today, but unguarded | B (tooling) |
| P5 | One browser launcher, plus a CI job that runs the walks (Q18) | Browser tests have never run in CI | B (tooling) |
| P6 | The capability list and its check (section 3.4) | The MCP's map | B (tooling) |
| P7 | AI02's missing pieces (`AI02-FACT-CHECK.md`, last table) | N01, N02, N08, N09 and N11 need them | B |
| P8 | Cross-lesson carry for AI02 (`BENCHMARK-BRIEF.md` G1-G4, K2) | Each lesson builds on the child's earlier AI02 work | B |
| P9 | The Concy honesty change (Q16) | The live L1 introduces Concy, and so will AI02-N01 | AI |
| P10 | A `media` path for Blockly; the finish-screen mascot from lesson data | Small; found while playing | A |
| P11 | A staging teacher login for checks (Q20), and the staging decision (Q23) | To see the teacher view and the real staging app | Settings |

## 5. Automated tests

- **What runs.** On every PR, `ci.yml` runs:
  - the API import guard;
  - typecheck and build;
  - `validate:lessons`, a chain of 16 checks;
  - the client unit tests;
  - the teacher-key check;
  - the preview capability check;
  - three headless simulations: maze, shootout and archery.
  - The last 15 PR runs on this repo were green (`gh api .../actions/runs`).
- **What never ran in CI.** Anything with a browser.
  - The repo has 53 browser scripts: the lesson walks, the screen walks, and the `eval:browser` ones.
  - They were run by hand.
- **Why they fail here.** The repo pins Playwright 1.56.1, which looks for `chromium_headless_shell-1194`. This container
  has build 1243 at `/opt/pw-browsers/chromium`.
  - 35 of the 53 scripts call `chromium.launch()` with no override, so they stop at launch.
  - The other 18 use three different overrides: `CHROMIUM`, `PW_CHROMIUM`, and a hard-coded `/opt/pw-browsers/chromium`.
  - Today I ran them unchanged through a one-line preload (`play-kit/pw-shim.mjs`) that adds the path.
- **The fix (Q18).**
  - One shared launcher that every script imports.
  - One CI job that starts the client with no database and runs the lesson walks against it.
  - The offline player joins it as `playtest:any`.

## 6. Corrections to my own plan (`MCP-FLOW.md` section 8)

- **`write_lesson`.** For builder lessons it edits the builder and runs it, never the JSON (Q1). For JSON lessons it is
  unchanged.
- **`preview_lesson` needs no app change.** The section said to widen `client/src/preview-lessons.tsx`. Today's offline
  setup already plays the real app safely: client only, a dummy Supabase address, and the browser blocking `/api` and
  every other origin.
  - [Likely] Values set in the shell win over `.env` files in Vite, so this stays safe on a laptop whose `.env` files
    point at production. Check that on the laptop once before relying on it.
- **`new_lesson_id`** gives AI02 lessons new ids that never start with `doodle-` (`BENCHMARK-BRIEF.md` G1). It also refuses ids used on unmerged work.
- **`run_checks`** adds three things:
  - the builder sync check;
  - the vocabulary check for the new lessons;
  - for maze levels, the forcing simulation.
- **A new tool, `get_capabilities`.** It serves section 3 and answers "can this be data?" before anything is written.
- **The critic.** The MCP stores each pass's critique next to the lesson, and refuses the next pass until the critique
  has no open P0 or P1 (Q3, Q4).

## 7. Confidence

- **Verified:**
  - the builder output matches the JSON (a rerun in a worktree, empty diff);
  - the decks and the old module's Lesson 6 existed only on backup tags (`git merge-base --is-ancestor`, `git ls-tree`). The decks are now in the repo;
  - only the five benchmark lessons have builders (67 of 67 JSON commits changed their builder);
  - the play results (each lesson's `report.json` from the app's own saved progress);
  - the browser launch failure (the error quoted above);
  - the counts in section 3 (scripts run today);
  - the tiny draft status and its commit.
- **Inferred:**
  - that teachers teach from the app, not the decks;
  - that the Grade 1-2 demo has nothing a child can open;
  - that the Concy honesty change is not live (its commits are not on production, and its phrases are not in `api/`);
  - that shell values win over `.env` in Vite.
- **Not checked:**
  - Concy's live answers;
  - the teacher's room view;
  - the hero comic's AI and Python steps;
  - cross-device carry.
