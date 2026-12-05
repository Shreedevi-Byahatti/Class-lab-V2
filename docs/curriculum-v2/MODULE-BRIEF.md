# Module brief: how the Studio designs a module (gates G1-G3)

**Who does what (Suneet, 2026-12-05).** The Studio (Claude, with the `studio_*` tools) designs the whole module. Suneet
approves each gate by merging its pull request; only merges by his account count. No lesson is made until G3 is
approved (`docs/LESSON-RULES.md`, "How a module gets made, then its lessons").

**The evidence for every gate:**
- **The curriculum contract**, with the addendum applied: `studio_get_curriculum` for the module, then each lesson.
- **What the child already knows:** the modules before it (the module row's "Prerequisites").
- **The rule book:** `docs/LESSON-RULES.md`, sections 1, 2 and 7.
- **For AI modules:** the engine's truth rules (the module's `DECK-BRIEF.md`) and `docs/studio/AI02-FACT-CHECK.md`.
- **What the app can do today:** `docs/studio/STUDY.md`, the capability map. Never mark a module down for a missing
  capability: name it, and name a stand-in.

Write plain US English, with no em dashes. Never name a grade in anything a teacher reads. Mark every proposal as a
proposal, and give your recommendation first.

## Skills are not examples (Suneet, 2026-12-05)

A skill is what the child can do afterwards, with any AI or any program. Examples are how one lesson teaches it. Keep
them apart, at every gate:

| | Is | Is not |
| --- | --- | --- |
| **Skill name** | A competence in plain teacher words, 3-7 words: "Tricky examples that fool an AI" | A scenario or an engine fact: "a point-down triangle fools it" |
| **Observable definition** | What the child does, in general: "make a drawing that may fool the AI, test it, and say how it differs from its examples" | A list of the drawings that work ("turned, squashed, wobbly") |
| **Mastery evidence** | An act the child can do on a video call **whatever the AI answers**: "predicts, tests, and says how it differs" | Evidence that needs the AI to behave a certain way ("makes a drawing that fools it") |
| **Child words** | One line a child could say | The skill name |
| **Examples and scenarios** | Chosen per lesson in the examples pass, probed and pinned (which drawings, which turns, which friend) | Part of the curriculum |

Facts about this engine (what fools it, what does not) go in the plan's **truth rules**, never in a skill.

## G1: the module learning plan (`MODULE-PLAN.md`)

What the module teaches, lesson by lesson, before any story. Sections:

1. **The module in one paragraph:**
   - why it exists (the row's "Why This Module Exists");
   - what the child can do at the end ("Independent Mastery / Exit Evidence");
   - the flagship build, and who sees it.
2. **Where the child is.**
   - What the modules before it taught: build on that, do not re-teach it.
   - What comes after.
3. **The skill map.** One row per skill, one column per lesson: T (taught), P (practised), A (assessed), from the
   curriculum. Check, and fix through the addendum where it fails:
   - every skill is taught before it is practised, and practised before it is assessed;
   - no lesson brings more than 2 new skills (Suneet, 2026-12-05);
   - the exit evidence is covered;
   - difficulty rises across the lessons.
4. **One block per lesson:**
   - the title, and **one central question** in a child's words;
   - **new skills** in a child's words, and **practised skills** with how they are used;
   - **how the child shows each new skill:** the curriculum's mastery evidence as an act or a sentence, with no grade
     names;
   - the **wrong ideas** to expect;
   - **what carries** from the lesson before;
   - **the project piece** the child makes (from the curriculum);
   - **what the app cannot do yet**, with the stand-in.
5. **The truth rules** that hold in every lesson (for the picture AI: k = 1; only Teach changes it; turned drawings
   fool it, squashed and wobbly ones do not; "not sure" is the child's answer, never the AI's).
6. **Hands-on first.** Say for each lesson what the children *do*: drawing, teaching, testing, fixing, building.
   The live lessons have too little of it. Teacher talk is a guide for the planner (about 20 minutes, in short
   chunks), not a limit. Step counts and checks are the lesson planner's call (`LESSON-RULES.md` section 2, "Who
   decides the rest").
7. **Curriculum changes:**
   - every skill change or wording change, with evidence;
   - each one also written to `docs/curriculum-v2/ADDENDUM.md` and `addendum.json` in the same pull request.
8. **Questions for Suneet:** only real owner decisions, each with your recommendation.

**The G1 critic checks:**
- every skill follows "Skills are not examples" above: a competence name, a general definition, mastery the child can
  show whatever the AI answers;
- every curriculum skill and project piece appears;
- the skill-map rules above hold;
- the child-words lines are true to the curriculum and to the engine;
- nothing contradicts the addendum;
- the gaps are named.

## G2: the module story and the portfolio project (`MODULE-STORY.md`)

Written only after G1 is approved, from the approved plan. The story wraps the learning; it never carries it.

**Rules** (from `LESSON-RULES.md` section 2 and the old module's story rules, `docs/ai-studio/g1-2/teach-the-machine-decks/STORY-OUTLINE.md`):
1. **A live teacher teaches.**
   - No story character teaches, and there is no grown-up hero.
   - **No Concy in AI02's lessons**: the teacher introduces Concy in class.
2. **The story asks the lesson's question; the slides answer it.**
3. **US setting, Grade 1 words.** A caption is one line of 10 words or fewer, with energy and surprise.
4. **One connected goal: the portfolio project.**
   - It is ONE artifact the child owns, built step by step.
   - Each lesson adds the curriculum's project piece for that lesson.
   - The last lesson ships it to the people the curriculum names ("Shown to").
   - Build the thing that connects the pieces first; never a string of separate boards.
5. **The child's own work stays the child's.** Nothing in the story fills a slot with invented child work.
6. **The thread across modules:** the child's own drawn character from earlier modules (`SAFE01`, `CT01`) where the
   curriculum uses it. Name the stand-in while the app cannot carry it across modules.

**Sections:**
- **The premise in one sentence.** Give 2-3 options with your recommendation, then write up the chosen one.
- **Cast and places.**
- **The visible thread** that grows across the module.
- **The portfolio project:**
  - what it is;
  - the piece each lesson adds;
  - where the app saves it and shows it, or the gap;
  - who sees it at the end;
  - what the child takes home.
- **One block per lesson:**
  - the 4 opening picture captions and the question card;
  - the closing beat and "next time";
  - the piece added to the project.
- **The variety table**, one row per lesson: hook, centerpiece, thinking type, who with, off-screen moment, surprise,
  choice, new look, payoff. Use "same frame, one new thing", and fix every gap.
- **The picture list:** about 4 opening pictures and 4-5 inside, per lesson. Each picture matches its words exactly.
  No pictures are generated at this gate.
- **What the app cannot do yet** for this story, with the stand-ins.

**The shape the story check reads.** `studio_check_story` (also run on every `studio_write_doc` of the story) reads
the document in this shape; `studio_check_story` with `skeleton: true` gives an empty one with the module's lessons:
- `## ` headings for: Premise, Cast and places, The visible thread, The portfolio project, Lessons, Variety table,
  Picture list, What the app cannot do yet.
- Under "The portfolio project": the lines `- **What it is:**`, `- **Where the app saves and shows it:**`,
  `- **Who sees it at the end:**`, `- **What the child takes home:**`.
- Under "Lessons", one `### N01: <title>` block per lesson in the approved plan, in order, each with the lines
  `- **Question card:**`, `- **Captions:**` (a numbered list under it), `- **Closing beat:**`, `- **Next time:**`,
  `- **Adds to the project:**`.
- Under "Variety table", a table with the columns Lesson, Hook, Centerpiece, Thinking type, Who with, Off-screen
  moment, Surprise, Choice, New look, Payoff, and one row per lesson.

**What the check refuses** (errors block `studio_publish_module` at G2 and G3, whatever a critic says):
- a missing section, lesson block, line, variety-table column or row, or an empty one;
- a question card that is not a question;
- a caption over 10 words;
- a lesson that adds nothing to the project, or the same piece as another lesson;
- Concy in an AI02 lesson block;
- a grade name anywhere;
- a banned word in a child-facing line (captions, question card, closing beat, next time), by the module's band;
- an em dash.

**What it only warns about**, for the critics to judge: not 4 opening captions, a caption that gives a reason
("because"), two lessons in a row with the same hook or centerpiece, UK spelling.

**The G2 critic checks** the rules and sections above against the approved G1 plan, lesson by lesson.

## G3: the stress test

Three fresh critic sub-agents, run separately. Each is given only paths: this brief, the approved `MODULE-PLAN.md`,
`MODULE-STORY.md`, the curriculum rows and `LESSON-RULES.md` section 2. Each one is recorded with
`studio_record_module_critique` and its lens.

| Lens | It asks |
| --- | --- |
| **teacher** | Can the teacher run every story moment on a live video call, in the minutes the plan gives? Does the story ever teach, or contradict the slides? Is anything hard to read or to prepare? |
| **child** (6-7) | Would they care, from the first lesson? Is every word theirs? Is anything scary or confusing? Does every lesson leave them with something they made, and is the project truly theirs? |
| **builder** | Can the app do each moment (stages, boards, the picture AI, the world map, saving and carrying work)? Where it cannot, is a stand-in named, and how big is the gap? How many pictures, at what cost? |

All three also check:
1. every lesson's story moment asks its question;
2. every lesson adds a real piece to the project, and no lesson stands alone;
3. difficulty rises;
4. the variety table has no gaps;
5. the house rules hold.

G3 passes when all three critics pass with no P0 or P1 open. Then `studio_publish_module`: Suneet's merge opens the
module for lessons, starting with the pilot lesson.
