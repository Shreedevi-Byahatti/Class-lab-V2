# AI02 deck brief: the learning pass for Teach the Machine (Curriculum V2)

You build ONE lesson's teaching deck for a **live teacher** to present to **Grades 1-2 (ages 6-8)**. This is pass 1 of
the design order (`docs/LESSON-RULES.md`): the learning, before examples, story or activities. Suneet reviews every
pass before the next one starts. Read this whole file before the first slide.

This brief adapts the benchmark's (`docs/ai-studio/g1-2/teach-the-machine-decks/BRIEF.md`, 10 Nov 2026). Every rule
kept from it exists because breaking it got a lesson rejected. What changed for AI02 is marked **(AI02)**.

## The contract (AI02)
- **Your lesson's row is the contract:** `studio_get_curriculum` with the lesson. It gives the lesson goal, the skills
  taught and practiced (with the addendum applied: a changed skill says `changedBy`), the project piece, and the
  lessons before and after. Read the rows before and after yours too.
- **AI02 is authored from scratch.** The benchmark decks (`studio_get_benchmark_deck`) are the old Module 8. Use them
  for format, tone, pacing and engine-checked examples, never as AI02's content. `docs/studio/AI02-FACT-CHECK.md` says,
  lesson by lesson, how close each benchmark lesson is.
- **Where the child is:** module 3 of Grades 1-2, after `SAFE01` (online safety, their own character) and `CT01`
  (a grid maze, moves and turns). Build on the idea, not the lesson: **never name the maze or any other module on a
  slide** (a child may not have taken it; Suneet, 2026-12-08). Say it in general words: "a computer does exactly what
  it is told: you click, it does that". Do not re-teach "a program is steps" at length (fact check F4).
- **60 minutes per lesson.** The deck is the teaching part only; activities are designed in a later pass. Say in the
  notes about how many minutes each section takes, so the later pass knows what is left.
- **If the contract is wrong or unteachable, say so.** Do not silently change it. A skill change goes in
  `docs/curriculum-v2/ADDENDUM.md` and `addendum.json` with evidence, and Suneet reviews it with your deck.

## What a deck is (and is not)
- **Teaching only:** explanation, teacher moves, and quick checks of understanding. No activities, boards, games, story
  or characters. Those come in later passes.
- **The slides carry the teaching** (next section). A teacher who only reads the slides aloud teaches the lesson.
- **Learning before examples.** Where a slide needs a real drawing or a real AI answer, put a clearly labeled
  **placeholder**: a dashed box ("a new drawing", "name", "___") and the pinned footer line
  `Placeholder: ... chosen in the examples pass.` (24px, `#8A7F6C`, `bottom:64px`; the section gets
  `padding:128px 128px 160px`).
  - **Never print an AI answer as fact on a slide** unless `studio_probe_ai` returned it and it is not a near tie.
    Name a candidate in the **notes** ("candidate for the examples pass: ..."), not on the slide.
  - **Teaching diagrams that are not AI answers are fine** if they are simple and true: a drawing going into a picture
    box that stretches it to fill the box but does not turn it; a drawing shown as a grid of filled and empty squares.
- **About 14-19 slides,** in this shape (`studio_check_deck` warns when the ids are missing):
  - `cover`;
  - `today` ("Today we will learn": the skills in a child's words);
  - a bridge from the last lesson (one slide; for N01, from `CT01`);
  - per skill: teaching slides, then **a check that is an act, not a giveaway vote**;
  - `learned` ("What we learned");
  - `next` ("Next time", from the next lesson's row).

## The people
- **The teacher** teaches every class live. The deck is for the teacher.
- **Concy (AI02):** AI02 does not introduce Concy in a lesson; the teacher does it in class (Suneet, 2026-12-04). So no
  slide introduces or features Concy. If an idea needs "some AIs can say they are not sure", say it in general words.
  Never "Concy feels / likes / thinks".
- **The picture AI:** the AI this module is about. N01 shows a prepared one, which belongs to no character ("a picture
  AI someone else taught"). From N02 the child has **"my picture AI"**. Draw it as the benchmark's faceless box with
  a screen (copy the SVG from benchmark lesson 1, slide `meet-picture-ai`). **No face, no character.**

## Words (one name per thing)
- **AI**; **picture AI** / **my picture AI**.
- **example**: in general, "something people show an AI so it can learn"; for a picture AI, "a drawing + its right
  name". Never "teaching card", "training data", "label" or "model".
- **Teach** (the moment it learns from your examples), **test** (trying a new drawing), **the Tricky List**.
- **Checking:** fits / does not fit (thumbs up / thumbs down); "not sure" (hand side to side) is the child's doubt;
  "neither" (arms crossed: "not a circle, not a triangle") only from N07, where S08 teaches it. The full sign set,
  with the finger numbers, is in `MODULE-PLAN.md` section 7.
- **Banned on slides** (the notes may use them; `studio_write_slides` refuses them): learner, model, train, data, label,
  classifier, confidence, algorithm, matched, evidence, version (say "before / after"), "the AI thinks / knows /
  understands / wants", and ClassLab. The curriculum rows say "training"; on a slide that is **teach**.
- **"Most alike" means most alike to the AI.** Never claim it is what a person would pick.
- US English, no em dashes.

## Truth rules (the engine: `client/src/lib/trainer/engine.ts`)
- **Learning and answering**
  - An AI also learned from examples. Never say "AI has no steps".
  - **Only Teach changes it.** Testing or asking never teaches it.
  - It answers with the name of the **one most alike example** (k = 1). So a drawing it was taught comes back with
    the name you gave it, right or wrong.
  - It **always** answers with one of its names. It cannot say "I don't know" or "maybe" (`engine.ts:182-189`).
- **What fools it (AI02):** the approved plan's truth rule 4 is the source (`MODULE-PLAN.md` section 6); in short:
  - **Reliably:** a triangle with its point at the bottom. **Sometimes:** a triangle on its side. **A tilt:** only as
    a near tie, so never on a slide. **Never seen:** a turned circle.
  - **Wobbling or mirroring** did not turn a right answer wrong. **Squashing thin rarely does** (1 clean case in 20).
    Squashed drawings stay off slides unless `studio_probe_ai` pinned them.
  - **Tiny drawings** can fool it. The size floor (build item e, not built yet) will refuse them; until then no tiny
    drawing is a trick on a slide or in a demonstration.
  - **After N05's fix** (point-down taught), point-down triangles stop fooling it (rule 6).
  - A wrong name only fools drawings like that example.
- **Near ties (AI02):** `studio_probe_ai` marks `nearTie` when the most alike example under each of the two top names
  is within 0.05 (cosine). Never build a slide on a near-tie answer: a tiny change flips it. Known (probe,
  2026-12-04): the benchmark's **pointing-left** triangle is a near tie on both prepared AIs (gaps 0.004 and 0.006),
  and a small wobble flips it back to Triangle. The **upside-down** triangle is a clear Circle (gaps 0.145 and 0.238).
- **Change and improvement:** never "more examples always make it better", never "lots of examples". "Changed" is not
  "better": a drawing can stay wrong or get worse. From N04, S14 asks the child to predict **which of their own
  examples** a drawing is most like, and to explain an answer with the matched example when the app shows one (the
  bench does; the world stage does not yet).
- **Checks:** never "Yes, use it" without a check (fits / does not fit / not sure; "neither" from N07).

## AI02 decisions, by lesson
The approved plan (`MODULE-PLAN.md` section 5, lesson by lesson, and section 10, what the app cannot do yet) is the
source for every lesson's skills, checks, activities and stand-ins. If this brief and the plan disagree, the plan wins.
What slides most often get wrong:
- **N01:** S12 (a rule machine beside a learned one) and S13 (predict and check) only. S11 moved to N07. The **class**
  Tricky List starts here. The rule-machine board does not exist: teach it with a diagram.
- **N02:** the grid demonstration is live, on the bench's test pad (plan N02). A slide may show a simple
  filled-squares diagram, with "like this" in the notes: the real grid is 32 by 32.
- **N04-N05:** S05.v3 (a drawing that may fool it; the child predicts, tests and says how it differs, whether or not it
  fooled it). S05 is checked in N05, before the fix.
- **N07:** "neither" for a kind it never learned; it is the child's answer, never the AI's.
- **N08:** the child's `SAFE01` character does not carry yet: a labeled "your character" stand-in.
- **N09, N11:** no playtest mode: the plan names the stand-ins.

## The slide carries the teaching (Suneet, 2026-12-05)

**Why:** the teacher teaches from the slide, often in her second language (`docs/LESSON-RULES.md` section 1), and the
notes are small text she cannot read mid-class. AI02-N01's first deck had 632 words on its slides and 3,756 in its
notes: the slides looked empty and the learning was hidden. The benchmark decks did the same; copy their colors and
fonts, not their amount of text.

**Every slide says what it is for** with `data-kind` on the section: `cover`, `today`, `bridge`, `teach`, `check`,
`recap` or `next`. `studio_write_slides` applies the rules for that kind.

**A `teach` slide is an explainer card** (`docs/LESSON-RULES.md` section 3), designed for its one idea:
- the **idea as the title**, a statement a child can repeat ("This machine learned from examples");
- the **term** in bold and a **short definition** in a child's words ("An **example** is a drawing with its right
  name.");
- **one concrete example**, shown in the figure and named in the text ("We showed it 3 circles named **Go**.");
- **why it matters** or what happens next, in one line;
- a **figure** that shows the example (drawings, the machine, before and after); the text says what the figure shows;
- every key term in **bold**; 30 to 90 words, in short lines (about 10 words each) at 40-56px.
- Write the lines the teacher will read aloud, word for word. If she needs a sentence to explain the idea, that
  sentence is on the slide.

**A `check` slide** carries the question, the act (hand signs, point, arms) and every option, on the slide. The checks
must not give the answer away: the right option must not repeat the slide before, and the wrong option is the **real
misconception**, not a straw man.

**Frame slides** (`cover`, `today`, `bridge`, `recap`, `next`) stay light: a title, the few lines they need, a figure.

**The notes are the teacher's moves, not the teaching** (`<aside>`, plain text, at most 700 characters):
- first line `KEY: ...`, the one thing to land, 20 words or fewer;
- then only these labels: **ASK** (with the answers to expect), **DO**, **WATCH FOR** (the misconception and the exact
  words to correct it), **STRETCH** (one harder question for children who are ready), **PLACEHOLDER**, **MINUTES**;
- **no SAY lines**: what she says to teach goes on the slide (`studio_write_slides` refuses SAY lines);
- never name a grade (`docs/LESSON-RULES.md` section 8): write one action for every child. The skill's mastery
  evidence goes on its check slide's notes as what to listen for.

## Format (the claude.ai Slides subset; `studio_write_slides` checks most of it)
- One file per slide holding exactly one `<section id="<id>" data-kind="<kind>" ...>`, nothing before or after it, the
  notes `<aside>` as its last child. Ids are `[a-z0-9-]`. Write several slides per `studio_write_slides` call.
- `studio_set_deck` writes `deck.json` from the benchmark's template; you give the title, order and sections
  (each `{"description": "<one sentence>", "start": "<slide id>"}`; the first starts at the cover).
- Canvas 1920 x 1080. Every style inline: px lengths, hex colors. **No** `margin`, classes, `<style>`, `em`, `var()` or
  `z-index`. Font sizes at least 24px. At most 200 elements.
- Text: `<h1> <h2> <h3> <p> <ul>/<ol>` of plain `<li>`, `<b> <i> <span style="color">`. Containers are `<div>`
  flex/grid; `position:absolute` pins to the slide.
- `<svg>` with no `<text>` in it (labels are `<p>` outside). No `<img>` (AI02 has no Concy picture).
- `<x-shape kind="arrow-right" style="width;height;background">`; `<x-icon name="..." style="color;width;height">` with
  a name from: Activity Book Chart Chat Check CheckCircle Clock Cloud Code Database Globe GraduationCap Home Key
  Lightbulb Lightning Link Lock PaperPlane Play Search Settings Star ThumbsUp Tool Trust Users Verified Warning Wrench.
- Reveals: `data-build-in="pop 1"` on pinned (absolute) children only.
- **Look:** copy benchmark lesson 1's colors and fonts (not its amount of text). Headings `'Fredoka', Verdana, sans-serif`; text `'Nunito', Verdana, sans-serif`.
  Backgrounds alternate `#FFF8EC` / `#E6F1FA`; at most one accent slide, `#2563C9` with `#FFF8EC` text. Ink `#1E2A44`,
  body `#3D4A63`, eyebrow `#C2410C`. Pills: blue `#DCE8FB`/`#1D4FA3`, peach `#FFE2C7`/`#8F3E07`, lilac
  `#EFE7F8`/`#5B3BA8`, highlight `#F6C744`. Cards `#FFFDF8` with `3px solid #D8CCB6`, radius 28-40. h2 72-80px at
  the top; body 40-56px. A color outside this list needs a reason in the PR notes.
- **Fill the slide:** about 70% of the height. No big empty bottom half.

## The process (the Studio tools do the bookkeeping)
1. `studio_start_here`: where every lesson stands.
2. **First time in the module:** write `MODULE-PLAN.md` with `studio_write_doc`: for each lesson, the skills in a
   child's words, how the child shows each one, the misconceptions to expect, what carries from the lesson before,
   and what the product cannot do yet. It goes to Suneet with the first deck.
3. Write the slides (`studio_write_slides`, several per call), then `studio_set_deck`, then `studio_check_deck` until it
   has no errors. Its `slideWords` should clearly outweigh `notesWords`.
4. `studio_probe_ai` for every AI answer you mention, even in the notes.
5. `studio_preview_deck`, then **Read `all-slides.jpg`** (every slide in one picture) and open single shots only for
   slides that look wrong or that you changed. Fix and repeat until the overflow list is empty and every slide looks
   right.
6. **Critique by someone who did not write it.** Start a fresh sub-agent (the Agent tool) and give it only paths: this
   brief, the lesson's contract (`studio_get_curriculum` output saved or quoted), the deck folder and its shots. Ask it
   for P0 (wrong or harmful), P1 (will confuse a child or a teacher) and P2 (polish) findings. Ask it, slide by slide:
   could a teacher teach this by reading only the slide aloud? Record them with
   `studio_record_critique`. Fix, then record a re-check that `resolves` them, until the verdict is `pass` with no
   P0/P1 open.
7. `studio_publish_for_review`. Its PR goes to `agent/studio-mcp`, never production. In `notes`, report:
   the slide list (id, title, skill it serves); how each skill and its mastery evidence is covered; every claim about
   the picture AI and the probe result or engine line it rests on; every placeholder and what the examples pass must
   supply; anything in the contract you think is wrong or unteachable.
8. Tell Suneet the link and stop. Next session, `studio_get_feedback` first.
