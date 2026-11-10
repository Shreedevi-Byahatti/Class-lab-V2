# Brief: building a Teach the Machine lesson deck (Lessons 2–10)

You build ONE lesson's teaching slide deck for a **live teacher** to present to **Grades 1–2 (ages 6–8)**.
Lesson 1 is done and is the model: `lesson-01/` (open `lesson-01/index.html`, read `lesson-01/project/`).
Everything here was agreed with Suneet (the product owner) on 10 Nov 2026, and every rule exists
because breaking it got a lesson rejected. Read this whole file first.

## Read first (all paths under `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/`)
1. `TEACH-THE-MACHINE-MODULE-OUTLINE.md`: **your lesson's row is the contract**. That covers what the child learns, how they show it (G1 act / G2 sentence), the help we take away, and builds on → sets up. Also read the rows before and after yours, the "Who is who" table, the Concy rules, the "ideas that carry on" table and the Words table.
2. `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md`, the section **"How the picture AI really works"**: the engine facts. Every sentence you write about the picture AI must agree with them.
3. `teach-the-machine-decks/lesson-01/project/` (`deck.json` + `slides/*.html`): copy its look, markup patterns, note style and pacing.
4. `~/Documents/ChatGPT/CogAT/artifacts/classlab-module-redesign-2026-11-04/G68-L1-DECK-CRITIQUE-2026-11-10.md`: the review of Lesson 1's deck. Do not repeat what it caught.

## What a deck is (and is not)
- **Teaching only.** It teaches the lesson's learning objectives: explanation, teacher moves, and quick checks of understanding. **No activities, boards, games, story or characters**. Those are designed later, in a separate pass.
- **Learning before examples.** The specific drawings, shapes and AI results are chosen in a later "examples pass". Where a slide needs a real drawing or a real AI answer, put a clearly labelled **placeholder**: a dashed box ("a new drawing", "drawing", "name", "___") and the pinned footer line `Placeholder: … chosen in the examples pass.` (24px, `#8A7F6C`, `bottom:64px`, and the section gets `padding:128px 128px 160px`).
  - **Never print an AI result as fact on a slide** unless the objectives doc says it's proven. If a proven case exists (e.g. a turned triangle called Circle; one added upside-down card fixes the upside-down drawing while pointing-left stays wrong; one wrongly named card fools the drawings near it), name it in the **notes** as "candidate for the examples pass", not on the slide.
  - **Teaching diagrams that aren't AI results are fine**, if they are simple and true: e.g. a drawing going into a "picture box" that stretches it to fill the box but doesn't turn it; the dog analogy.
- **Roughly 14–19 slides.** Shape:
  - cover;
  - "Today we will learn" (the objectives in a child's words);
  - a bridge from the last lesson (recall, one slide);
  - then, per objective: teaching slides, then **a check that is an act, not a giveaway vote**;
  - "What we learned";
  - "Next time" (bridge to the next lesson, from the outline).

## The people (never change these)
- **The teacher** teaches every class live. The deck is for the teacher.
- **Concy** is LabChat: the AI help chat for when **no teacher is there** and the child is stuck.
  - Concy is NOT a narrator, mentor, host or teacher, and is not used in the live class.
  - Mention Concy only where the outline needs it (e.g. "even Concy can be wrong", "ask Concy when you're stuck at home").
  - Never "Concy feels / likes / thinks".
- **The picture AI**: the AI this module is about.
  - Lesson 1 shows a prepared one.
  - From Lesson 2 the child has **"my picture AI"**.
  - The prepared one belongs to no character ("a picture AI someone else taught").
  - It is drawn as the faceless box with a screen used in Lesson 1 (copy that SVG). **No face, no character.**

## Words (one name per thing; use exactly these)
- **AI**; **picture AI** / **my picture AI**.
- **example**:
  - in general, "something people show an AI so it can learn";
  - for a picture AI, "a drawing + its right name".
  - Never "teaching card", "training data", "label" or "model".
- **Teach** (the moment it learns from your examples), **test** (trying a new drawing), **the Tricky List**.
- **Checking:** *fits / does not fit / not sure* (hand signs: thumbs up / thumbs down / wobbly hand).
- **Banned on slides:** learner, model, train, data, label, classifier, confidence, algorithm, matched, evidence, version (say "before / after"), "the AI thinks / knows / understands / wants".
- **"Most alike" means most alike *to the AI*.** Never claim it's what a person would pick.

## Truth rules (from the engine and the reviews)
- **Learning and answering**
  - An AI **also** learned from examples. Never say "AI has no steps" or "not from steps".
  - **Only Teach changes it.** Testing or asking never teaches it.
  - The picture AI answers with the name of the **one most alike example** (k = 1).
    - So a drawing it was taught comes back with **the name you gave it** (right or wrong).
    - It **always** answers with one of its names. This picture AI cannot say "I don't know" or "maybe".
    - Some other AIs, like Concy, can say they're not sure, and can still be wrong.
- **What fools it**
  - It stretches every drawing to fill its box, so **bigger and moved don't fool it**.
  - **Turning can.** A very tiny drawing can too (it loses detail), but tiny is taught only as a **Grade 2 extension in L8/L9** with a prepared drawing (Suneet's decision 3), never in L4. The L2–L10 pad does not refuse tiny ink, so a child's own tiny drawing is a real result.
  - **Ruling R1:** "kind" = a way of drawing a taught name. Something never taught is an untaught **name**: ask "Was it taught this name?"
  - **Ruling R8:** never "Yes → use it" without a check (fits / does not fit / not sure).
  - The not-sure sign is **"the not-sure hand"**, never "wobbly hand" ("wobbly" is only for drawings).
  - A wobbly drawing with the right name is fine. A wrong name only fools drawings like that example.
- **Claims about change and improvement**
  - Never "more examples always make it better", and never "lots of examples" for the picture AI.
  - "Changed" is not "better": a drawing can stay wrong or get worse.
  - Never ask a child to guess **which exact example** it used; predict the **name** only.

## Slides for 6–7 year olds
- Few words. A title plus about one short line per idea; sentences ≤ 10 words where possible.
- No reading-heavy slides. The teacher talks; the slide shows.
- One idea per slide. Big visuals.
- **Checks must not give the answer away.**
  - The right option must not repeat the slide's chant.
  - The wrong option must be the **real misconception**, not a straw man.
  - Prefer **acts**: hand signs, point, sort aloud, thumbs up / stop.
- Every lesson shows **"The child shows it by…"** from the outline: G1 act, G2 sentence. Put these in the notes of the check and recap slides.
- Respect **"Help we take away"** for your lesson. Later lessons give less help than Lesson 1. Say in the notes what the teacher no longer does for them.

## Speaker notes (`<aside>`, plain text, ≤ 4000 characters)
- **First line: `KEY: …`**, the one thing to land, readable in about 8 seconds.
- Then short labelled lines: SAY / ASK (with expected answers) / DO / WATCH FOR (a misconception plus the exact words to correct it) / GRADE 2 / PLACEHOLDER / TEACHER-ONLY.
- No em dashes. US English. Plain words.

## Format (the Slides artifact subset; break it and the slide won't render)
- **Files:** `lesson-NN/project/deck.json` plus one `lesson-NN/project/slides/<id>.html` per slide.
  - Each file holds exactly **one** `<section id="<id>" …>`, with nothing before or after it, and the notes `<aside>` as its LAST child.
  - Ids are `[a-z0-9-]`.
- **deck.json**: copy `lesson-01/project/deck.json` exactly (same `faces`, same `createdOnFiles` shape and `"lists":"css"`). Change only `title`, `order` and `sections`.
  - Every section: `{"description": "<one sentence>", "start": "<slide id>"}`. The first section starts at the cover.
- **Canvas and styles**
  - The canvas is 1920×1080. Every style is inline: px lengths, hex colours.
  - **No** `margin`, classes, `<style>`, `em`, `var()` or `z-index`.
  - Text elements: `<h1> <h2> <h3> <p> <ul>/<ol>` of plain `<li>`, `<b> <i> <span style="color">`. Font sizes ≥ 24px.
  - Containers are `<div>` flex/grid; `position:absolute` pins to the slide.
  - `<svg>` (no `<text>` in it; labels are `<p>` outside), `<img>` (only `/_blob/c2c1a47548e50470938e4c045223c231` = Concy's picture, and only if Concy belongs on that slide).
  - `<x-shape kind="arrow-right" style="width;height;background">`.
  - `<x-icon name="…" style="color;width;height">`, where the name is one of Activity Book Chart Chat Check CheckCircle Clock Cloud Code Database Globe GraduationCap Home Key Lightbulb Lightning Link Lock PaperPlane Play Search Settings Star ThumbsUp Tool Trust Users Verified Warning Wrench.
  - Reveals: `data-build-in="pop 1"` on **pinned** (absolute) children only.
  - At most 200 elements per slide.
- **Look:** copy Lesson 1.
  - **Fonts:** headings `'Fredoka', Verdana, sans-serif`; text `'Nunito', Verdana, sans-serif`.
  - **Backgrounds** alternate `#FFF8EC` / `#E6F1FA`; at most one accent statement slide, `#2563C9` with `#FFF8EC` text.
  - **Text colours:** ink `#1E2A44`, body `#3D4A63`, eyebrow `#C2410C`.
  - **Pills:** blue `#DCE8FB`/`#1D4FA3`, peach `#FFE2C7`/`#8F3E07`, lilac `#EFE7F8`/`#5B3BA8`, highlight `#F6C744`.
  - **Cards:** `#FFFDF8` with `3px solid #D8CCB6`, radius 28–40.
  - **Sizes:** h2 80px at the top; body 40–56px.
- **Fill the slide:** about 70% of the height. No big empty bottom half (use `flex:1` rows or `justify-content`).

## Build, look, fix
```bash
cd /Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks
node build-viewer.mjs lesson-NN     # lesson-NN/index.html
node shoot.mjs lesson-NN            # lesson-NN/shots/*.png and an overflow report
```
- **Open every screenshot** (Read the PNG) and fix what you see: overflow, cut-off text, crowded or empty slides, unreadable placeholders.
- Repeat until the report says `no element leaves the slide` and every slide looks right.
- **Do not touch** `lesson-01/`, other lessons' folders, the outline, the objectives doc, `build-viewer.mjs` or `shoot.mjs`.
- Don't commit or push anything.

## When you finish, report back (this is your final message)
1. The slide list in order: `id`, title, the objective it serves.
2. How each outline item is covered: what the child learns, how the child shows it (G1/G2), help taken away.
3. Every claim about the picture AI, and the engine fact or proven case it rests on.
4. Every placeholder, and what the examples pass must supply.
5. Anything in the outline you think is wrong or unteachable. **Say so; don't silently change it.**
