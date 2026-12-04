# AI02 deck brief: the learning pass for Teach the Machine (Curriculum V2)

You build ONE lesson's teaching deck for a **live teacher** to present to **Grades 1-2 (ages 6-8)**. This is pass 1 of
the design order (`docs/LESSON-RULES.md`): the learning, before examples, story or activities. Suneet reviews every
pass before the next one starts. Read this whole file before the first slide.

This brief adapts the benchmark's (`docs/ai-studio/g1-2/teach-the-machine-decks/BRIEF.md`, 10 Nov 2026). Every rule
kept from it exists because breaking it got a lesson rejected. What changed for AI02 is marked **(AI02)**.

## The contract (AI02)
- **Your lesson's row is the contract:** `studio_get_curriculum` with the lesson. It gives the lesson goal, the skills
  taught and practised (with the addendum applied: a changed skill says `changedBy`), the project piece, and the
  lessons before and after. Read the rows before and after yours too.
- **AI02 is authored from scratch.** The benchmark decks (`studio_get_benchmark_deck`) are the old Module 8. Use them
  for format, tone, pacing and engine-checked examples, never as AI02's content. `docs/studio/AI02-FACT-CHECK.md` says,
  lesson by lesson, how close each benchmark lesson is.
- **Where the child is:** module 3 of Grades 1-2, after `SAFE01` (online safety, their own character) and `CT01`
  (a grid maze, moves and turns). Build on `CT01`; do not re-teach "a program is steps" (fact check F4).
- **60 minutes per lesson.** The deck is the teaching part only; activities are designed in a later pass. Say in the
  notes about how many minutes each section takes, so the later pass knows what is left.
- **If the contract is wrong or unteachable, say so.** Do not silently change it. A skill change goes in
  `docs/curriculum-v2/ADDENDUM.md` and `addendum.json` with evidence, and Suneet reviews it with your deck.

## What a deck is (and is not)
- **Teaching only:** explanation, teacher moves, and quick checks of understanding. No activities, boards, games, story
  or characters. Those come in later passes.
- **Learning before examples.** Where a slide needs a real drawing or a real AI answer, put a clearly labelled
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
- **Checking:** fits / does not fit / not sure (thumbs up / thumbs down / the not-sure hand).
- **Banned on slides** (the notes may use them; `studio_write_slide` refuses them): learner, model, train, data, label,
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
- **What fools it (AI02)**
  - It crops every drawing to its ink and stretches it to fill its box (`engine.ts:98-101`), so **bigger, moved,
    squashed and wobbly do not fool it.** Tested on 20 held-out drawings each (`AI02-S05.v2`, addendum entry 1).
  - **Turning can.** Only turned drawings are S05's tricks.
  - **Tiny** is unproven for AI02. Probe it before any slide or note claims it.
  - A wrong name only fools drawings like that example.
- **Near ties (AI02):** `studio_probe_ai` marks `nearTie` when the most alike example under each of the two top names
  is within 0.02 (cosine). Never build a slide on a near-tie answer: a tiny change flips it. Known (probe,
  2026-12-04): the benchmark's **pointing-left** triangle is a near tie on both prepared AIs (gaps 0.004 and 0.006),
  and a small wobble flips it back to Triangle. The **upside-down** triangle is a clear Circle (gaps 0.145 and 0.238).
- **Change and improvement:** never "more examples always make it better", never "lots of examples". "Changed" is not
  "better": a drawing can stay wrong or get worse. Never ask a child to guess **which exact example** it used; predict
  the **name** only.
- **Checks:** never "Yes, use it" without a check (fits / does not fit / not sure).

## AI02 decisions and open questions, by lesson
| Lesson | Decided | Still open (say so in the notes; do not invent) |
| --- | --- | --- |
| N01 | Introduces AI only (no Concy). S12: a rule machine ("circle means go") beside a learned one. S11: what people and computers each do well (a sort). The Tricky List starts here. | The rule-machine board does not exist in the product yet: teach it with a diagram. |
| N02 | The teacher shows a drawing as a grid of filled and empty squares. | The real grid is 32 x 32; a coarser grid on a slide must say "like this" in the notes. |
| N03 | A fair test uses drawings it never learned from. | Proposal P2: teach "how it answers" (most alike example) here. Your deck may include it; flag it for Suneet. |
| N04 | `AI02-S05.v2`: turned only. | |
| N07 | "Not sure" is the child's choice, never the AI's (fact check F2). | |
| N08 | | The child's `SAFE01` character does not carry across modules yet. Default offered to Suneet: a labelled stand-in character. |
| N09, N11 | | Playtest mode (a friend uses the child's AI) is not built; the curriculum says the teacher plays it on a shared screen. |

## Slides for 6-7 year olds
- Few words: a title plus about one short line per idea; sentences of about 10 words or fewer. The teacher talks; the
  slide shows. One idea per slide. Big visuals.
- **Checks must not give the answer away.** The right option must not repeat the slide's chant. The wrong option is
  the **real misconception**, not a straw man. Prefer **acts**: hand signs, point, sort aloud.
- Every skill's **mastery evidence** (from the contract) shows up in the notes of its check slide: what a Grade 1 child
  does, what a Grade 2 child can say.

## Teacher notes (`<aside>`, plain text, at most 4000 characters)
- **First line: `KEY: ...`**, the one thing to land, readable in about 8 seconds.
- Then short labelled lines: SAY / ASK (with expected answers) / DO / WATCH FOR (a misconception and the exact words to
  correct it) / GRADE 2 / PLACEHOLDER / TEACHER-ONLY / MINUTES.

## Format (the claude.ai Slides subset; `studio_write_slide` checks most of it)
- One file per slide holding exactly one `<section id="<id>" ...>`, nothing before or after it, the notes `<aside>` as
  its last child. Ids are `[a-z0-9-]`.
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
- **Look:** copy benchmark lesson 1. Headings `'Fredoka', Verdana, sans-serif`; text `'Nunito', Verdana, sans-serif`.
  Backgrounds alternate `#FFF8EC` / `#E6F1FA`; at most one accent slide, `#2563C9` with `#FFF8EC` text. Ink `#1E2A44`,
  body `#3D4A63`, eyebrow `#C2410C`. Pills: blue `#DCE8FB`/`#1D4FA3`, peach `#FFE2C7`/`#8F3E07`, lilac
  `#EFE7F8`/`#5B3BA8`, highlight `#F6C744`. Cards `#FFFDF8` with `3px solid #D8CCB6`, radius 28-40. h2 80px at the
  top; body 40-56px.
- **Fill the slide:** about 70% of the height. No big empty bottom half.

## The process (the Studio tools do the bookkeeping)
1. `studio_start_here`: where every lesson stands.
2. **First time in the module:** write `MODULE-PLAN.md` with `studio_write_doc`: for each lesson, the skills in a
   child's words, how the child shows each one, the misconceptions to expect, what carries from the lesson before,
   and what the product cannot do yet. It goes to Suneet with the first deck.
3. Write the slides (`studio_write_slide`), then `studio_set_deck`, then `studio_check_deck` until it has no errors.
4. `studio_probe_ai` for every AI answer you mention, even in the notes.
5. `studio_preview_deck`, then **open every shot with the Read tool** and fix what you see. Repeat until the overflow
   list is empty and every slide looks right.
6. **Critique by someone who did not write it.** Start a fresh sub-agent (the Agent tool) and give it only paths: this
   brief, the lesson's contract (`studio_get_curriculum` output saved or quoted), the deck folder and its shots. Ask it
   for P0 (wrong or harmful), P1 (will confuse a child or a teacher) and P2 (polish) findings. Record them with
   `studio_record_critique`. Fix, then record a re-check that `resolves` them, until the verdict is `pass` with no
   P0/P1 open.
7. `studio_publish_for_review`. Its PR goes to `agent/studio-mcp`, never production. In `notes`, report:
   the slide list (id, title, skill it serves); how each skill and its mastery evidence is covered; every claim about
   the picture AI and the probe result or engine line it rests on; every placeholder and what the examples pass must
   supply; anything in the contract you think is wrong or unteachable.
8. Tell Suneet the link and stop. Next session, `studio_get_feedback` first.
