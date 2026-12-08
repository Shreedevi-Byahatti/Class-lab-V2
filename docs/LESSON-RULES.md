# Lesson rules

The rule book for anyone who builds or changes a Codebr{AI}ns lesson: people and Claude
sessions alike. Read it before you start. When Suneet gives a new lesson rule, add it here.
Suneet makes the final call on every rule in this file.

## Read this first

1. A live teacher leads every class over a video call. Learning slides are the teacher's time to explain. Never cut them to make a lesson "faster".
2. Teach first, then let the child apply it. A concept is taught before any puzzle needs it. Story is flavour, never a stand-in for teaching.
3. Every lesson has six anchors: introduction, unplugged, debug, a 3-question quiz, a 5-question quiz, and a summary. At most 5 beats per step.
4. One step per screen. Only things the child can tap may look tappable. Open every picture and check it against the words that use it.
5. Green checks prove a lesson works, not that it teaches. Play it as the child and as the teacher, at real screen sizes, before you call it done.

---

## 1. Who we teach and the class format

- Children from Grade 1 upward, in grade bands (for example K-2, 3-5, 6-8). The youngest are 6 years old.
- Classes are remote. The teacher and each child are on a video call, each child on their own device at home. Never write copy or UI that assumes one physical room ("hand out", "every child at a desk").
- Sessions are 60 minutes, twice a week. Children use laptops, and iPads for younger children where needed. There is no hardware: sensors are simulated.
- Plan and time every lesson for 60 minutes. Some older lessons are still timed for 45; re-time them when you work on them.
- Lessons are US-focused: American characters and settings, "Grade 7" (not "Class 7"), dollars, US spelling, US school framing.
- The teacher running the class may speak English as a second language. Teacher-facing words stay simple and plain.
- Concy is the help chat (LabChat), used when a child is stuck and no teacher is free. Concy is never the teacher, narrator or story host.
- Grades 1-2 meet AI and Concy for the first time in the AI Studio modules. Before that there is no AI and no Concy in their lessons. Never write "the child already knows Concy" before AI Studio.
- Demo and paid lessons differ. A demo is one self-contained, story-driven first project. A paid lesson sits in a module of 10-15 classes that builds toward one capstone. Do not apply the paid shape blindly to a demo.

## 2. Lesson shape

**The six anchors (every paid lesson, maths included).** There is no fixed step count and no fixed order beyond these:
1. Introduction: the lesson's own story, painted pictures, and today's question. Never a module map.
2. Unplugged: an off-screen activity with a real reason to be off-screen. Put it early where it fits.
3. Debug: the child must see the fault to pass. Diagnose, fix, check. Not "pick the right definition".
4. Quiz of 3 questions, around the middle.
5. Quiz of 5 questions, just before the summary.
6. Summary: painted closure, then "what you made" or "the big ideas" built from the child's real saved work, then a painted "Next time".

**Who decides the rest (Suneet, 2026-12-05).** Only three things are hard requirements: the lesson's learning is
fully covered, these six anchors are kept, and everything said is true and safe. Everything else is decided for each
lesson by the people it serves: the lesson planner, the teacher running the class and the child. That covers the
number of steps (14 or 15 is fine), the number of checks and the minutes. Make lessons as hands-on and engaging as
possible: the child learns by doing. The numbers below are guides, never checks.

**Everything else is flexible.**
- Around the anchors, a paid lesson has roughly 6-7 Learn or Puzzle sections and at least 4-5 meaningful puzzles.
- A Learn step may hold 4-5 teaching beats and should end in a puzzle that applies the idea, where possible.
- No step has more than 5 beats. One idea per beat. Need more? Make another step.
- Do not add standalone puzzles that do not teach or apply anything.
- Never put two quizzes next to each other.
- Quizzes are native LabConcepts quizzes. The start card says "Quiz time", the number of questions, and "Start". Nothing else.
- Every lesson has one central question, one new capability and one thing the child can show at the end.

**Step tags must match what the child does.** The rail labels come from `STEP_META` in `client/src/components/workspace/railParts.tsx`.
- "Learn" means teaching. "Puzzle" means a real reasoning or application task.
- A teaching step that ends in a puzzle is Learn. A step where the child learns by solving is Puzzle.
- Unplugged and Debug are their own tags. They are not counted as puzzles.
- Steps that are only puzzles, with no teaching, go in Studio. Mixed teach-and-try steps stay in LabConcepts as Learn. Quizzes always stay in LabConcepts.

**The module.**
- Design the whole module story first. Every lesson adds one real piece the child carries forward to the capstone. No lesson stands alone.
- The last class produces a portfolio project the child owns.
- A capstone is ONE connected artifact built step by step. Build the thing that connects the steps first. Never ship a capstone as a string of separate boards.
- Each lesson is a bit harder than the last. Same skill, new context; never the same exercise repeated.

**Variety (check across the whole module).**
- Before building, fill a variety table, one row per lesson: hook, centrepiece, thinking type, who with, off-screen moment, surprise, choice, new look, payoff. Fix the gaps first.
- Use "same frame, one new thing": a steady routine plus one fresh element per lesson.
- Keep one visible thread that grows across the module.
- Partner, class and unplugged moments go only where they teach better. Never add one to every lesson by rule.
- Fix boredom by making the hands-on parts varied and rewarding, never by removing learning.

**How a module gets made, then its lessons (Suneet, 2026-12-05).** No lesson is made until its module is approved.
- **Claude designs the module; Suneet approves it.** The Lesson Studio works out the whole module. Three gates, each a pull request that Suneet merges:
  1. **Module learning (G1):** the module's purpose and its lessons. For each lesson: its skills, how the child shows each one, what carries from the lesson before, and what the child makes. The skills are spread sensibly across the lessons, with a teacher-talk budget. It is built from Curriculum V2 and its addendum.
  2. **Module story and portfolio project (G2):** one premise, places and cast. One story moment per lesson, which asks that lesson's question (the slides answer it). The one connected project the child builds, the piece each lesson adds, and who sees it at the end. The variety table.
  3. **Stress test (G3):** separate critics (a teacher running the class, a 6-year-old, and someone building it in the app) check the story and the project against every lesson's objectives before Suneet sees them. His merge opens the module for lessons.
- **Simplified on 2026-12-08 (Suneet): approving the learning plan (G1) opens the module for lessons.** Suneet designs
  the portfolio project himself, so the story (G2) and stress test (G3) gates are off for now (`STUDIO_FULL_GATES=1`
  turns them back on).
- **One branch per lesson** (for example `agent/studio-ai02-n03`), started from `agent/studio-mcp`: one lesson, one
  session, one pull request. Two people can make different lessons at the same time without clashing.
- **Approval is a merge by Suneet's GitHub account** (`loadingpeacefully`). Nothing else counts, whoever made the pull request.
- **Only open modules get lessons, and only the lessons in their approved plan.** If the curriculum changes a module after its approval, the module goes back to review.
- **The pilot lesson** (the module's first) goes through every pass with Suneet's review of each one: learning deck, examples, outline, build. It is the vertical slice. His comments become checks and critic rules.
- **Every other lesson moves between passes without him.** A pass is done when its checks are green and the critic passes it (`studio_advance`). At its last pass the lesson goes to Suneet once, finished, in one pull request (`studio_publish_for_review`). A lesson he sends back returns to the pass where the problem started.
- **If the critic keeps missing what Suneet finds** (the scorecard's "did the critic agree with Suneet" falls), that module goes back to pass-by-pass review until it recovers.
- **Pictures run within a per-lesson budget that Suneet sets.** Until he sets one, ask before spending (section 11).

**Never name a lesson or project from another module (Suneet, 2026-12-08).** A child may not have taken it: they
joined later, or took the modules in another order. On every slide, screen and caption, say the idea in general words a
child knows anyway: not "in your maze, you wrote every step" but "a computer does exactly what it is told: you click,
it does that". Lessons in the same module may refer to each other. Plans may name earlier modules for the planner (what
a child has likely seen); the child-facing words never do.

**How to design a lesson, in order.** Get each pass agreed before the next.
1. The core learning only: big idea, key understandings, what the child can explain, wrong ideas to expect, key words. No activities, examples or story yet.
   This pass ends in a teaching deck for each lesson: the slides and speaker notes a live teacher would teach from. The model is `docs/ai-studio/g1-2/teach-the-machine-decks/`. Without the learning, a lesson has no meaning. (Suneet, 2026-12-04)
   Who agrees each pass: Suneet for the pilot lesson; the checks and the critic for the others (above, 2026-12-05).
2. The examples that carry that learning.
3. The story, activities and screens.

Then write the full outline (every step, beat, quiz question and picture), pressure-test it three times, and build one lesson as a vertical slice before the rest.

**Free navigation is allowed.** Children may skip ahead using the step dots. Do not treat that as a bug. But recap and celebration copy must never claim work the child may have skipped.

**Maths lessons** have the six anchors like every paid lesson, with no fixed step count. Inside them, maths uses its own grammar:
- The boards ARE the learning. Concepts are taught on the board with a small deck alongside.
- A lesson is built from arcs: short story or teach glue, then a run of 1-4 board steps, then a quiz. The anchor quizzes close the arcs: the 3-question quiz in the middle, the 5-question quiz before the summary.
- Boards are 45-60% of steps. No more than 2 deck-only steps in a row.
- Boards are simulations: the child grabs the object directly, and each drag updates the other views live. No steppers or pill choices as the core.
- Write the step-flow line first (story / board / quiz / summary, with minutes).

## 3. Learning slides

- Keep the learning slides. The teacher pauses on them to explain with different examples. If an idea is thin, add a slide.
- They must also be clear enough for a child working alone.
- Design each learning slide on its own: its one idea, what a 6-year-old must see, and the layout that shows exactly that. No mass template.
- The title sits at the top and the content flows under it. Card groups sit in an even grid, never a ragged wrap.
- The panel already has a title bar. Do not add a coloured banner or a second title that repeats it.
- Every teaching slide carries a figure. A text-only teaching slide is not done.
- Use a text-forward explainer card: the term, a short definition, one concrete example, and a modest coded diagram. The diagram supports the text; it does not fill the slide.
- Coded diagrams live in `client/src/components/concepts/LessonDiagrams.tsx` (`LESSON_DIAGRAMS`).
- Wrap every key term and value in **bold** in explainer text. Never write flat prose with no highlights.
- Use real lesson objects (the real drawings, the real AI answers), not invented stand-ins.
- Learning slides never use bordered option tiles. A bordered tile means "tap me".
- No gimmick animation, no confetti, no different coloured backgrounds.
- Fix empty space by composition (a taller layout, a 2x2 grid), never by scaling things up or using bigger fonts.
- Do not use `explainer.layout: "wide"` for a wide figure: it squeezes the figure into a narrow column. "Wide" is only for tall or square figures.
- Slide text must not repeat the figure's caption. The figure makes the claim; the text says why it matters.
- Painted scenes go only where a moment in the story IS the idea. A scene is special because it is rare. Other slides use a diagram, a big word, real drawings or a still from the app.
- A beat's visual must match its role. Painted image beats are story only. Teaching uses a coded scene or an explainer card. Never send a diagram through the story-image path.
- On the stage, show the idea first, then the story, then what to do.

## 4. Activities, boards and puzzles

**One step per screen.** If a board can be split into steps, it must be: one question on screen, earlier answers folded into a small summary, a visible step track, big friendly answer buttons. More than one decision visible at once means redesign.

**A choice must change what happens next (Suneet, 2026-12-08).** If a child picks between options, the pick must lead somewhere different: one option works and one does not, and the board shows what each really does. Two options that both work are not a choice; make it a prediction (a guess, not marked) or drop it. *(AI02 N01 offered two sideways triangles that both fixed the AI; now one stands up and does not help, so the child sees that the right example matters.)*

**Compare machines fairly (Suneet, 2026-12-08).** When a lesson puts two machines side by side, every screen shows everything each machine is given. If a person helps one of them (tells it the name, picks for it), show that person. *(AI02 N01's rule machine silently "knew" a sideways drawing was a triangle, so the lesson taught "rules are always right, AI is wrong". Now a person tells it the name on every screen, and with nobody to tell it, it cannot answer.)*

**Three kinds of action, one home each.**
- Answer (pick, tap, choose): inside the board.
- Do the activity (Run, Send, Check my drawing): ONE main button in the board, next to the work.
- Move on inside the board: the board's own bottom band. Never the rail. The rail's Next completes the lesson step.
- Only one "Next" may show on screen at a time.

**The six layers of an activity board, top to bottom.**
1. Title: the activity's name, the same for the whole activity.
2. Instruction: one short line that changes with each part.
3. Display: the thing to look at, and the places things are dropped.
4. Options: everything the child drags, picks or presses, in a bottom bar.
5. Feedback strip: the player's own strip.
6. Bottom navigation.

The standard board frame is `client/src/components/workspace/LabBoardChrome.tsx`.

**What looks tappable.**
- A box (border or white card) means "tap me". Use boxes for tappable things only.
- Things to look at are flat: a soft tint fill, no border, no white card.
- Answer choices never sit on the same row as the picture, or glued under it. Either the picture itself is the tap target, or the answers have their own area.
- Drag items are single-item boxes, never one card holding three things.
- Displays size to the screen height.

**Puzzles look like puzzles.**
- A puzzle should read as a game at a glance, with a mechanic you can see: pieces that fit, matching, sorting, a hunt. Not a white page with buttons.
- Do not stamp one look on every board.
- Storyboard each new board first (what it teaches, why it might confuse, three frames). Get Suneet's OK, then build. Show him one reference board before converting the rest.

**Templates and the design system.**
- A new board is data fed to a template in `client/src/components/templates/`. A new kind of board is a new template, with every state shown in `client/preview-templates.html`.
- Use ClassLab's own design tokens and the standard type sizes only. Never scale text up to fill space.
- The layout follows the answers: row, list, grid or pictures.
- "Check" is the main button in the bottom band, never a bigger button inside the stage.
- How to answer ("tap an answer", "drag...") goes in the small chip above the question, not in the question's words.
- The question slot is 3 lines at most. If a question is longer, shorten the words.
- Messages such as "Not finished yet" go in the feedback strip, like a wrong quiz answer.
- No stars, points or rewards that the product does not have.
- The full rules and their checks are in [PLAY-DESIGN-RULES.md](ai-studio/g1-2/PLAY-DESIGN-RULES.md). Any change to shared quiz code must leave other lessons unchanged.

**Quizzes.**
- Ask only about ideas already taught before that point.
- Options must be balanced in length and tone. Neither an emoji nor answer length may give away the right answer.
- Use plausible wrong answers that match real misconceptions, and feedback that explains the specific mistake.
- Question options render as plain text: no markdown, no backticks.
- A question must not show its answer at the same time.
- Grades 6-8: the 5-question quiz includes exactly one transfer question.

**Honest results.**
- A celebration never claims an action that did not happen.
- A gate checks the real thing and cannot be beaten by tapping again.
- Feedback from the previous card never stays on screen.
- A finished board does not ask for more tries.
- Every missing-work path has a way to recover.
- Do not add steps or UI that the agreed outline does not have.

## 5. Code steps

- A code step is the real BlockLab experience of the demo lessons: a LabConcepts slide teaches the blocks, then "Let's try", then the BlockLab tab with the stage in the right rail. Never put an inline block canvas inside a board, and never fork BlockLab.
- The block-canvas tab is always called "BlockLab".
- Use the standard blocks (the green-flag hat, the standard repeat block), not custom copies.
- The toolbox gates the lesson. Add the minimum new block category, only when the child needs it.
- Practice steps start from the hat block. A debug step pre-loads real broken code (`starterBlocks`), and the stage and the code must match exactly where the story says it goes wrong.
- If a puzzle only passes with a specific block, the instruction must name that block ("Use ONE loop"). If any approach passes, state the goal, not a block.
- A puzzle must force its concept. Prove it by simulation (see the `maze-generator` skill).
- Never leave the solution in the code as a comment the child can just remove.
- Concepts must be real, transferable ideas registered in `client/src/data/concepts/registry.json`. Game commands (Jump, Call) are not concepts. The onboarding concept chips must match the lesson's tracked concepts exactly.
- A step that introduces a concept ends with a guided "now you try" demo, then the child's own attempt.
- The left Files panel shows only for lessons that use files or assets. The one switch is `lessonUsesFiles` in `client/src/pages/ProjectWorkspacePage.tsx`. Never add a second switch.

## 6. Art and pictures

**How many.** At least 4 painted onboarding pictures, plus 4-5 painted story pictures inside the lesson (story, closure and next-time scenes), and 9-10 in total. More is fine. Never cut a picture to fit. Avatars, icons, thumbnails and repeats do not count. The same minimums apply to demo lessons.

**Every picture must match its words.** Open each picture and judge it against the exact words of every slide that uses it: who is in it, what they hold, every count and shape. A file check only proves the file loads. Re-check every repaint; repaints bring new faults.

**When you rewrite a lesson, the pictures are part of the rewrite.** Keep an old picture only if it shows that exact moment.

**Ask first.** Ask Suneet before generating or regenerating any art (it costs money), unless he has already approved art for that lesson. Look at existing art first and only paint real gaps.

**Which model (Suneet, 2026-12-04).**
- Default: fal's Nano Banana 2 (`fal-ai/nano-banana-2/edit`) at 1K. Lessons show pictures at about 1280x720, so 1K is enough.
- Pass the style master and the cast sheet as references every time.
- Use Nano Banana Pro (`fal-ai/nano-banana-pro/edit`) only for hard shots: exact shapes, many characters, or repainting an existing picture.

**Style and consistency.** Suneet judges consistency first.
- Make a character sheet and a style master first. Generate every scene with both as references, and name each character by their description on the sheet.
- Children look like real, whole children with friendly cartoon faces. Never cut-off hands, floating hats or only the back of a head. Cartoon faces are fine.
- People and settings are American.
- No text inside pictures. Never put a place or event name in a prompt; it gets painted onto signs.
- Describe shapes by their geometry ("flat edge on top, corner at the bottom"), not "pointing".
- For hard shots, paint 2-3 options and pick by eye.

**Framing.**
- Story art is 16:9 (1280x720) with the important content inside about 8% margins and the bottom strip clear for the caption.
- Keep heads in the middle area and calm background at the edges and top, so the crop is safe.
- Check each picture cropped exactly as the player shows it, at every screen size you test.

**Diagrams.**
- Coded SVG, crisp and live. No titles baked into a diagram; the card's term line carries the title.
- Diagram text must have strong contrast: white text on colour needs a dark outline.
- Never use font characters for tick and cross marks; draw them.
- A reused diagram must agree with this beat's exact claim: names, counts, labels and result.
- No two adjacent beats may show the same image.

## 7. Words on screen

- No em dashes anywhere. Use commas, colons or full stops.
- Grade 1 reading level for the youngest: short sentences, common words. Avoid words like navigate, towering, sequence, route, massive, obstacle.
- Story captions form one connected, exciting storyline. A caption on a story picture stays on one line.
- Story never replaces plain language. Step titles and instructions state the real action or concept in ordinary words. A teacher should be able to read the curriculum from the step list alone.
- Step titles are 23 characters at most.
- House voice for beats: warm and spoken. Open a do-beat with "Your turn!" and a check-beat with "Quick check,". No ad-copy fragments, no "=" equations.
- In story and do beats, bold one key concept word only. In explainer cards, bold every key term (see section 3).
- On interaction beats use the read-aloud line only, never a caption over the navigation; it steals space from the board. Text the child must see goes inside the board.
- Teacher-facing copy names the coding concepts plainly with a short gloss ("variables (a score)"), says each thing once, and avoids codenames.
- Ask for "something to draw with", not "a crayon".
- Public copy uses the product name **Codebr{AI}ns**, not "ClassLab". The app and repo still say ClassLab; do not rename them without asking.
- Parents pay for credits, never children. Never write copy that says or implies a child pays.
- When teaching about AI, be honest: AI can be wrong, check with a grown-up. Never say the AI "is tired", "knows everything" or "is alive".
- Never "he", "she", "his" or "her" for the teacher, a child or a parent: say "your teacher", "your teacher's picture AI". *(AI02 N01 once said "Does it fool her picture AI?")*
- When an answer is wrong, say which one: "The learned machine says Circle. It is wrong", never a bare "That is wrong!" after two answers.

## 8. The teacher's side

**Curriculum V2 modules live in their own module (Suneet, 2026-12-08).** AI02 is the module `ai02` ("Teach the Machine"), unpublished until Suneet launches it; its lessons are `teacher-preview` until then. The old `teach-the-machine` stays untouched; at launch it is unpublished and its lessons set to `draft`, never deleted (`catalog-ids.lock.json`, ADR-001). `studio_push_to_staging` checks the placement.

**The teacher sees every child's answers (Suneet, 2026-12-08).** In a classroom the teacher's view shows, per step, what each child did. Quiz answers get there by themselves. A board gets there only if it calls `boardNote` with short plain facts (what the child picked, wrong tries, the result), which are saved as the step's board record and shown on the teacher's "work" tab (`lib/doodle/noteBoardPart.ts`, `components/rooms/PeekPanel.tsx`). `studio_push_to_staging` refuses a lesson that uses a board without it.

- **The answer key (the 🗝️ Key)** must be present on every step that has a right answer, including board and quiz answers. It shows the answers only: the solution blocks or code, or the quiz and board answers. No "teaches" line, no notes, no other prose. Answers are derived from the lesson data, never retyped. Keys appear only for verified teachers, never for a student. See the `teacher-key` skill for how keys are built. (Pending code change: the Key still shows the `teaches` line today, and the skill still describes it. Both should follow this rule.)
- **Teacher notes in paid lessons** show in the rail teacher brief, the way Teach the Machine Lessons 1-5 do it (see below). Every paid lesson gets one.
- **Teacher notes in other lessons** (demos) stay in the lesson data and never render. Teachers usually share their screen in class, so visible notes are a menace. Check on screen that a note does not show.
- Outside the rail teacher brief, no teacher tips, pacing plans or extra teacher prose on screen.
- Never name a grade in a teacher note ("Grade 1 exit", "older ones"). Write one action for every child and the reason to listen for.
- **The rail** shows the step list. Instructions show in the rail only when the rail itself hosts something live (a console, a phone preview, a game). Otherwise the instruction is the board's headline. The rail is for what is new right now, never prep lists or material lists.
- **The rail teacher brief** (paid lessons). Copy Teach the Machine Lessons 1-5 (`client/src/data/projects/doodle-l1-meet-ai.json` to `doodle-l5-make-better.json`):
  - Set `"railTeacherBrief": true` on the lesson. Only verified teachers see the brief; a child never does.
  - Each step card shows its time in minutes. The step the class is on (or the one the teacher hovers) opens to what the step teaches (12 words or fewer) and its `teacherPoints`.
  - `teacherPoints`: at most two short lines (8-70 characters each), taken from that step's own `teacherNote`: what to do now, and what to watch for.
  - Write the notes slide by slide, as the teacher standing in front of the class. Never repeat the slide's read-aloud line. Never name a grade.
- **Teacher moments.** Every Learn step needs a point where the teacher can pause, show the idea on the visual, ask for a prediction, and resume. A long activity-only stretch with no such point is a real finding.
- **Teacher preview.** Whatever a child is doing in a coding lab, the teacher who opens their view must see it, never a blank box. A new lab format must show there. Maths boards are simulations: never change their state for the preview.

## 9. AI and child safety

- In AI Studio lessons, Concy and every AI helper stay on, exactly as in other lessons. If something cannot run locally, verify it on staging; never switch the feature off in the lesson.
- AI Studio uses live AI: the child's words reach the model. Recordings are only for automatic checks and a clearly labelled fallback, and never for experiments the child writes.
- Before a lesson sends a child's own words to live AI, the safety work must be in place: a distress or disclosure check that shows a trusted-adult line and alerts the teacher, a private-details screen, limited retention, a teacher view, and an on/off switch.
- **Monitor, never block.** Never block a child for what they type. Run every check, record each flag (category only), let the message through, and alert the teacher. If a check cannot run, the chat still works and "unchecked" is recorded. Only a model reply that moderation flags is withheld, because those are the model's words. A child in distress sees the trusted-adult line first, then the normal answer.
- **Safety before redaction.** Check the child's raw words for distress, disclosure and harm first. Only then remove private details for storage and the model. Redaction replaces only the private value itself, never the rest of the sentence. Test mixed cases (a private detail plus a disclosure).
- AI prompts written for older audiences must be re-tuned for the band they now serve. Any prompt or model change goes through the AI gate in `CLAUDE.md`.

## 10. Checking your lesson (QA)

**Gates.** `pnpm typecheck`, `pnpm build` and `pnpm validate:lessons` must pass. Report results only for the lessons you worked on ("Lessons 1 and 2 pass"), never the validator's repo-wide count.

**Gates are not enough.** They ask whether a lesson works, not whether it teaches.
- Count beats and diagrams against a shipped lesson in the same band: roughly one beat per step and a figure for every structural idea. Zero is never right.
- Count pictures (section 6).

**See it running.** Suneet must see any visual change running before it counts as done. A component preview page (for example `client/preview-beats.html`, `client/preview-quiz.html`, `client/preview-key.html`) checks a component, not the product. Also play the real lesson page, locally with no production data or on staging.

**Play it as the child.** At each beat ask:
- What am I trying to do?
- Do I understand the words and the picture?
- Why does my action matter, and what changed?
- If I am wrong, does the lesson help me recover?
- What can I now make or explain?

Answer boards wrong first. Check the normal, wrong, help, result, retry and revisit states. The eight review lenses are in [bug-bash-lenses.md](ai-studio/g1-2/bug-bash-lenses.md).

**Play it as the teacher**, with the notes and key open on every step. Log any note that does not match its screen, missing notes, and notes a teacher cannot act on in about 8 seconds.

**Layout is a defect.**
- Screenshot every slide and board state. Test desktop first (a short, wide laptop window around 1470x695, a large desktop around 1920x907), then iPad landscape (about 1194x834). No mobile.
- A screen that scrolls while it has empty space it could use, a cut-off title, ragged boxes, overflow, or a toast covering the Next button: fix it in the same pass.
- Prefer tightening gaps to shrinking text.

**Report findings well.**
- Each finding gives: lesson and step, visible evidence, the child's concern, impact, and a proposed fix. Technical details go in a separate appendix.
- Keep bugs, design ideas and code-only guesses apart.
- Before you report a finding, reproduce it with the real element and read the code to check the behaviour is not intended. A false finding costs Suneet a round trip.
- Never claim a screen you did not visit. Simulated adult play is not a study of real children; say so.
- End every play with a "Found this run" list: new, concrete improvements from the child's and teacher's side, each with where it is and a proposed fix. Fix the small in-scope ones in the same run.
- Do not grandfather old shapes. Existing lessons are implementation, not proof of good design; never defend a legacy shape because it shipped.

## 11. How work flows

- Follow `CLAUDE.md`: the release gate (blast radius), `agent/*` branches, pull requests, and only Suneet merges. Merging ships to real classrooms.
- **Who approves what (Suneet, 2026-12-08).** Suneet approves a module's plan: its lessons, skills, structure and portfolio project, and he builds the portfolio project. He does not approve slides or lessons pass by pass: a lesson's slides pass on the Studio's checks and a critic, and the lesson itself on a teacher's review on staging. His one step per lesson is merging it to production.
- When Suneet says he wants to "see", "try" or "review" a lesson, put it on staging and stop. Open a production pull request only when he says to ship.
- Ask before anything that spends money, regenerates assets, or changes a page outside your task. "Fix all you found" means the listed, agreed items. Keep a pull request to its stated scope.
- Never add a UI element, field or banner nobody asked for.
- Challenge before you build. State your plan and its strongest alternative, try to break both (child safety, privacy, deploy order, rollback), then pick one and say why, including where you disagree with Suneet. Offer options only for real owner decisions, with your recommendation.
- Ground truth only. Memory notes, plans and old chat summaries are leads, not facts. Check the code, git, the data or a real run before you state something. If you cannot check it, say "not verified".
- Only a P0 blocks a lesson from reaching students: something that harms a child or breaks the lesson. If it is already live without harm, it is not a blocker. List everything else as follow-ups.
- For work that is not live, set a review limit up front. After the last round only a P0 blocks.
- When judging a curriculum, never mark a module down because the platform cannot do something yet. List missing capabilities as a build roadmap.
- New onboarding: add `client/src/data/projects/<id>-slides.ts` (copy an existing `*-slides.ts`) and wire it in `getOnboarding()` in `client/src/data/projects/onboarding.ts`.

## Where else to look

- [`CLAUDE.md`](../CLAUDE.md): the operating rules for this repo (truth contract, release gate, branches, gotchas).
- [`ai-studio/g1-2/authoring-guide.md`](ai-studio/g1-2/authoring-guide.md): the detailed lesson contract for AI lessons, including evidence and state rules.
- [`ai-studio/g1-2/PLAY-DESIGN-RULES.md`](ai-studio/g1-2/PLAY-DESIGN-RULES.md): how quizzes and boards look, with checks.
- [`ai-studio/g1-2/bug-bash-lenses.md`](ai-studio/g1-2/bug-bash-lenses.md): the eight review perspectives.
- [`ai-studio/g1-2/codex-review-2026-10-08.md`](ai-studio/g1-2/codex-review-2026-10-08.md): the critique that set today's bar; model your reviews on it.
- [`ai-studio/higher-grade-transfer.md`](ai-studio/higher-grade-transfer.md): applying the approach to older grades.
- [`paid-experience/tiny-authoring-playbook.md`](paid-experience/tiny-authoring-playbook.md): the Tiny module's block-lesson playbook.
- Skills in `.claude/skills/`: `teacher-key` (the 🗝️ Key), `maze-generator` (maze puzzles), `pib-art` (pixel-art sprites), `classlab-ai-lessons` (AI lesson authoring), `release-verification` (anything deploy-affecting).
- `client/src/data/projects/schema.ts`: the lesson JSON contract. `client/src/lib/blockly/stages/registry.tsx`: the existing stages; reuse one before building a new one.

## Open questions for Suneet

1. **Live-AI safety switch.** One rule says the room and global AI switch default to off and "fail closed". The newer monitor rule says that if a check cannot run, the chat still works. Does "fail closed" still apply to the switch itself?
