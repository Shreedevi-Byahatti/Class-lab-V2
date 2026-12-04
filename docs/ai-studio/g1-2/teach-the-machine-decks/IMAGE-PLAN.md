# Teach the Machine: image plan (before any new art)

> **Needs rework (10 Nov, after G6-8's story critique).** Its source choices are not reliable yet. When the
> critique opened the images at full size, many REUSE picks failed the rules:
> - a face or a figure in the box's screen (`l2-1`, `l5-3`, `l8-1`, `l8-5`, `l4-4`, `l9-5`);
> - grown-ups (`l1-4`, `l1-5`, `l9-1`, `l10-5`, and `l2-4` unless cropped);
> - `l1-4` shows an upright triangle answered Circle;
> - the box looks different from picture to picture;
> - fair-booth settings in lessons that take place in the classroom;
> - a prize ribbon (`l10-5`).
>
> The captions in this file are also replaced by STORY-OUTLINE draft 2. The slots and embedding (section 1) and the rules
> (section 2) still stand. Sources are re-chosen once Suneet decides between patching the old art and making one
> consistent new set.

**Grades 1–2 · AI Studio Module 8 · 10 lessons** · draft 1, 10 November 2026 · G1-5 session

This is the plan for **every story picture** in the module:
- where it appears;
- what it shows;
- its caption;
- whether we reuse, edit or make it.

**No new or edited picture is made until Suneet approves this plan.** The source is the survey of all 116 existing Doodle pictures. Decisions it follows: Concy **lives in the screen**; no named kids (just "our class"); the Expo sent the practice picture AI; the Expo is a simple school fair.

---

## 1. Where pictures appear, and how they are embedded

Each lesson uses the same pictures in two places: the child's **app lesson** and the teacher's **slide deck**. One picture per story moment, used everywhere that moment appears.

| Where | What it is in the product | How the picture is embedded | Count per lesson |
|---|---|---|---|
| **A. Opening story** (app) | The onboarding storyboard that opens the lesson the first time. Defined in `client/src/data/projects/<id>-slides.ts` and registered in `onboarding.ts`. | Each slide is a `RoboSlide`: `{ image, caption, sub, narration }`. The full picture fills the slide, with the caption plus one story sub-line under it, read aloud. | **4** |
| **B. In-lesson story moments** (app) | `type: "story"` beats with `activityLayout: true` inside the lesson steps: full-bleed picture, a blurred band, and a **one-line caption at the bottom** (production treatment). | One picture per beat, a one-line caption (≤ 10 words), plus `say` for read-aloud. Exactly where each one sits is set in the activities pass. | **3** |
| **C. Closing moment** (app) | The first of the end step's 3 slides: **painted moment** → "what you made" (the child's real saved work, not a picture) → "Next time". | The painted moment is a story beat, as in B. | **1** |
| **D. Teacher's deck** | The 10 learning decks already built. | The **same pictures** become story slides: the opening uses **A1–A3** full-bleed with the caption in a bottom band, before "Today we will learn"; the closing uses **C** on the "Next time" slide. No new deck-only pictures. | (reuses A and C) |

This makes **8 pictures per lesson**:
- 4 opening + 3 in-lesson + 1 closing, the minimum the lesson-QA standard allows (4–5 intro plus 4–5 in-lesson, where the closing picture counts);
- about **80 pictures** for the module.

## 2. Rules every picture follows

1. **16:9**, 1280×720. The meaning sits inside about 8% margins, and the **bottom strip is kept clear** for the caption band.
2. **No text** in any picture: no signs, no labels, no letters, no Expo name. Shapes and simple icons only.
3. **The picture AI** is the upright birch-wood box with a **blank screen** and no face. It gives its answer on an **answer card**, never as a picture on its screen.
4. **Whole children** with cartoon faces. No cut-off hands or floating hats as the subject. The same recurring classmates as today's art, never named.
5. **Concy lives in the screen.** She appears **only inside a tablet or laptop screen**, in the LabChat window, as the same coral sprite (`scripts/art-refs/concy.jpg`).
   - Only when a child works **alone and is stuck**.
   - Never in class with the teacher, at the Expo, or next to the picture AI.
   - Never shown with feelings.
   - **At most 2 moments in the module:** L1 and L7.
6. **Shapes are described by geometry, not "pointing"** (for example "flat edge on top, corner at the bottom"). Image models turn "pointing" into arrows.
7. **Art must match words.** Before use, every picture is opened full size next to every caption and slide that uses it.
8. **No two adjacent slides use the same picture.** Callbacks across lessons are fine and intended (L1 → L4, L6 → L7).
9. **No adults in focus.** An adult may appear as our teacher in the background, never as a story character who teaches.

**Source key:**
- **REUSE**: an existing picture, unchanged (`client/public/tiny/doodle/…`).
- **EDIT**: an existing beat picture with Concy painted out. Same scene and kids.
- **NEW**: no existing picture fits. This needs Suneet's yes.

---

## 3. The plan, lesson by lesson

### Lesson 1 · What is AI?
| Slot | What the picture shows | Caption | Source |
|---|---|---|---|
| A1 | Our school hall set up as a fair: booths, bunting, a box on a table | "The Doodle Expo is coming to our school!" | REUSE `l1-1.jpg` |
| A2 | The picture AI box on our classroom table beside a crayon tin; classmates gather | "The Expo sent our class a picture AI." | REUSE `l2-1.jpg` |
| A3 | A classmate holds up an upside-down triangle; the box's answer card shows a circle | "It said Circle. Is that right?" | EDIT `beats/l3-confusion-card.jpg` |
| A4 | A classmate points at the box while our teacher holds up a drawing | "What is an AI? Let's find out!" | REUSE `l1-4.jpg` |
| B1 (before "AI learned from examples") | Two classmates lay drawings in rows, each with a shape tag | "Someone gave it drawings with their names." | REUSE `l1-3.jpg` |
| B2 (before "Watch it answer") | A new drawing on a stand, facing the box | "Let's try a new drawing!" | REUSE `l6-5.jpg` |
| B3 (before "Meet Concy") | **At home:** a classmate at a tablet; **Concy is inside the tablet screen**, in a chat window | "Stuck at home? Ask Concy." | **NEW** (Concy-in-screen #1) |
| C | Circle drawings laid in front of the box | "Next time: we make our own picture AI!" | REUSE `l2-2.jpg` |

### Lesson 2 · What do examples teach it?
| Slot | What the picture shows | Caption | Source |
|---|---|---|---|
| A1 | An empty card tray in front of the box; a classmate peeks in | "Our own picture AI. It's empty!" | REUSE `l5-3.jpg` |
| A2 | Two classmates drawing circles and triangles at the table | "We draw circles and triangles." | REUSE `l8-1.jpg` |
| A3 | A classmate places a drawing on a card next to a matching shape tag | "Each drawing gets its right name." | EDIT `beats/l2-draw-two-and-two.jpg` |
| A4 | Two trays: one of circles, one with a card that doesn't belong | "Is every name right?" | REUSE `l4-2.jpg` |
| B1 (before "a wrong name teaches it wrong") | A close-up hand taking a card out of a tray | "Oops. That one has the wrong name." | REUSE `l4-4.jpg` |
| B2 (before "Teach") | Classmates slide checked cards into the box's tray | "All checked. Time to Teach!" | EDIT `beats/l2-four-and-four-teach.jpg` |
| B3 (after Teach) | The box with full trays; classmates smile at it | "Now it's our picture AI." | EDIT `beats/l2-first-model.jpg` |
| C | A booth with an awning; classmates looking on | "Next time: is it ready for visitors?" | REUSE `l2-4.jpg` |

### Lesson 3 · How does it answer, and how do I test it fairly?
| Slot | What the picture shows | Caption | Source |
|---|---|---|---|
| A1 | A classmate points at the box; our teacher holds a drawing up | "Will it work at the Expo?" | **NEW**: a classmate holds a fresh drawing up to the box |
| A2 | A hand reaches for a drawing that is already one of the examples | "That one's too easy. It's seen it!" | REUSE `l3-2.jpg` |
| A3 | A classmate draws a brand-new drawing while another waits | "A new drawing is a fair test." | EDIT `beats/l3-hand-it-over.jpg` |
| A4 | A classmate with a notebook beside the box | "Let's find out how it answers." | EDIT `beats/l3-four-fair-tries.jpg` |
| B1 (before "it compares with every example") | Drawings spread out in front of the box | "It looks at all its examples." | REUSE `l5-2.jpg` |
| B2 (before "I thought / it said / I checked") | A classmate's notebook showing check and cross icons | "We write what really happened." | EDIT `beats/l3-notebook-truth.jpg` |
| B3 (before "your turn") | A classmate holds a triangle up to the box | "Your turn to test it!" | REUSE `l5-4.jpg` |
| C | A drawing on a stand facing the box, a visitor behind | "Next time: where does it go wrong?" | REUSE `l8-3.jpg` (a classmate waves at the box) |

### Lesson 4 · Can I find where it goes wrong?
| Slot | What the picture shows | Caption | Source |
|---|---|---|---|
| A1 | A classmate holds an upside-down triangle; another looks surprised | "A visitor turned the triangle around…" | EDIT `beats/l4-the-guest-draws-differently.jpg` |
| A2 | The same moment as L1 A3: the answer card shows a circle | "It said Circle!" | EDIT `beats/l3-confusion-card.jpg` (callback to L1) |
| A3 | A classmate looks closely into the trays, surprised | "None of its triangles are upside down!" | EDIT `beats/l5-inspect-before-repair.jpg` |
| A4 | Two classmates at the stand, ready to test | "Where else does it go wrong?" | EDIT `beats/l4-before-test.jpg` |
| B1 (before "bigger or moved looks the same") | A classmate draws while another watches | "Bigger? Moved? Let's see." | EDIT `beats/l4-compare.jpg` |
| B2 (before "turning can fool it") | A classmate holds a triangle, tipped over | "What if we turn it?" | **NEW**: a classmate rotating a triangle drawing card |
| B3 (before "fooled is not broken") | A classmate laughing with a triangle; the answer card shows a circle | "Fooled! But it's not broken." | EDIT `beats/l6-silly-guesses.jpg` |
| C | A hand taking a card out of a tray | "Next time: can we make it better?" | **NEW**: a classmate adds an upside-down triangle card to the tray |

### Lesson 5 · Can I make it better?
| Slot | What the picture shows | Caption | Source |
|---|---|---|---|
| A1 | Trays full of drawings; classmates sorting | "Let's teach it something new." | EDIT `beats/l4-add-with-a-purpose.jpg` (a classmate adds a triangle card) |
| A2 | A classmate lays triangle cards out in a row | "A new kind of triangle." | EDIT `beats/l4-changed-for-a-reason.jpg` |
| A3 | A classmate holds a triangle up to the box | "Same drawings. Did it change?" | REUSE `l5-5.jpg` (a classmate holds cards up) |
| A4 | Our teacher helps a classmate at the table | "Let's test it before and after." | REUSE `l10-3.jpg` |
| B1 (before "same drawings, before and after") | The empty tray, then a full one | "Before Teach… and after." | **NEW** (one picture, two trays side by side) |
| B2 (before "changed isn't always better") | A classmate frowns at one answer card, smiles at another | "Some got better. One didn't." | **NEW** |
| B3 (before "we haven't tried every drawing") | A pile of drawings not yet tried | "We haven't tried every drawing." | **NEW** |
| C | A classmate slides a card into a row; one card looks wrong | "Next time: one card looks wrong…" | REUSE `l3-3.jpg` |

### Lesson 6 · Can an example mislead it?
| Slot | What the picture shows | Caption | Source |
|---|---|---|---|
| A1 | A magnifier over a triangle card sitting in the circle tray | "One card has the wrong name!" | EDIT `beats/l6-find-the-sneaky-card.jpg` |
| A2 | A classmate checks a circle card from a tray | "Wobbly is fine. Wrong name isn't." | EDIT `beats/l5-audit-my-tray.jpg` |
| A3 | A classmate holds up a wobbly triangle | "This wobbly one is still a triangle." | EDIT `beats/l6-wobbly-is-ok.jpg` |
| A4 | A classmate sorts cards into the right boxes | "Find it. Fix it." | REUSE `l9-5.jpg` |
| B1 (before "it tricks only drawings like it") | Two answer cards: one wrong, one right | "It only tricked some drawings." | **NEW** |
| B2 (before "your picture AI can't spot it") | A classmate (back view) raises a hand at the box | "A person has to spot it." | EDIT `beats/l6-person-in-charge.jpg` |
| B3 (before "check your own examples") | A classmate checks their own trays alone | "Now check your own examples." | **NEW** |
| C | Classmates point at a star drawing on an easel | "Next time: a visitor drew a star!" | EDIT `beats/l9-expo-next.jpg` |

### Lesson 7 · What about things it was never taught?
| Slot | What the picture shows | Caption | Source |
|---|---|---|---|
| A1 | The same star scene as L6's closing (callback) | "A star? It was never taught stars!" | EDIT `beats/l9-expo-next.jpg` |
| A2 | The box's answer card shows a triangle next to a star drawing | "It still said a name." | **NEW** |
| A3 | A cloud drawing and two trays: circle and triangle | "It only has two names." | EDIT `beats/l6-only-two-names.jpg` |
| A4 | Our teacher listens while a classmate decides | "Who decides? A person." | REUSE `l1-5.jpg` |
| B1 (before "some AIs can say not sure") | **At home:** a classmate at a laptop; **Concy in the chat window** with a "not sure" gesture (open hands, no feelings) | "Even Concy can be not sure." | **NEW** (Concy-in-screen #2; shown only once Concy's update ships) |
| B2 (before "a person decides") | The classmate turns to a grown-up at home | "Not sure? Ask a grown-up." | **NEW** |
| B3 (before "only a checked answer makes something happen") | A classmate's raised hand stops the box (nothing happens yet) | "Check first. Then use it." | **NEW** |
| C | A corkboard with drawings pinned up | "Next time: let's list what tricks it." | REUSE `l9-3.jpg` |

### Lesson 8 · What confuses it, and why?
| Slot | What the picture shows | Caption | Source |
|---|---|---|---|
| A1 | A poster-board of circle, triangle, cloud and star drawings | "Our Tricky List for the Expo." | EDIT `beats/l7-booth-guide-up.jpg` |
| A2 | A gold star pinned on a board of drawings | "What tricked it, and why?" | EDIT `beats/l9-star-one-for-the-expo.jpg` |
| A3 | A crate of mixed drawings: circle, triangle, cloud, star, heart | "So many tricky drawings!" | EDIT `beats/l7-mixed-delivery.jpg` |
| A4 | Two classmates with backpacks, thinking, cards in hand | "Let's find each reason." | EDIT `beats/l1-expo-recap.jpg` |
| B1 (before the three reasons) | Three cards laid out: turned, wrong name, never taught | "Three reasons. Three fixes." | **NEW** |
| B2 (before "not sure yet") | A classmate shrugs at a drawing (an honest "not sure") | "Not sure yet? That's honest." | **NEW** |
| B3 (before "make your Tricky List") | A classmate pins their own entry on the corkboard | "Now make your Tricky List." | **NEW** |
| C | A crowd of kids around our booth | "Next time: visitors try it!" | REUSE `l6-2.jpg` |

### Lesson 9 · Does it work for other people?
| Slot | What the picture shows | Caption | Source |
|---|---|---|---|
| A1 | A visitor (back view) at our booth | "Visitors are here!" | REUSE `l9-1.jpg` |
| A2 | A visitor draws at our stand while a classmate watches | "They draw in new ways." | EDIT `beats/l8-let-another-person-try.jpg` |
| A3 | A classmate reads the Tricky List before the visitor's turn | "Our list says what might trick it." | **NEW** |
| A4 | A visitor's hands drawing at the stand | "Let's predict, then test." | EDIT `beats/l9-watch-a-guest.jpg` |
| B1 (before "predict from your list") | A classmate thinks, pointing at one drawing | "Which one will trick it?" | REUSE `l10-4.jpg` (check the faint figure on its screen first) |
| B2 (before "update the list") | A classmate adds a new card to the corkboard | "We update our list." | **NEW** |
| B3 (before "one test shows only that drawing") | Many visitors' drawings, only one tested | "One test. One drawing." | **NEW** |
| C | Our booth, ready, with bunting | "Next time: Expo day!" | REUSE `l10-1.jpg` (classmates clap at our stand) |

### Lesson 10 · Ship day: can I explain my AI?
| Slot | What the picture shows | Caption | Source |
|---|---|---|---|
| A1 | The busy fair hall, full of booths and visitors | "It's Expo day!" | EDIT `beats/l10-your-stand.jpg` (visitors approach our stand) |
| A2 | A classmate shows the box to a visitor | "Here's how my picture AI learned." | REUSE `l8-5.jpg` (check the faint reflection first) |
| A3 | Our Tricky List on display at our booth | "And here's what still tricks it." | **NEW** |
| A4 | Classmates gathered at our booth | "Let's explain it honestly." | EDIT `beats/l10-first-ai-exhibit.jpg` |
| B1 (before "how it answers") | A classmate points from a drawing to the box | "It finds the most alike example." | **NEW** |
| B2 (before "one real result") | A visitor holds up a drawing; a classmate checks the answer card | "One real result. We checked it." | **NEW** |
| B3 (before "your turn") | A classmate stands proudly at their booth | "Your turn to explain." | **NEW** |
| C | The box on a riser with a blue ribbon | "We did it: our first AI!" | REUSE `l10-5.jpg` |

---

## 4. Totals

| | Count | Notes |
|---|---|---|
| REUSE | **27** | Unchanged existing pictures. A few are used twice as deliberate callbacks. |
| EDIT (Concy painted out) | **30** | Same scene, same kids, Concy removed. Cheapest way to keep the cast consistent. |
| NEW | **23** | Including the **2 Concy-in-screen** pictures (L1, L7). |
| **Total story pictures** | **80** | 8 per lesson. |

**Cost:**
- **EDIT:** one image-edit call each. Every edit must then be viewed: paint-outs often leave a glow or a stray hand.
- **NEW:** made with the reference pictures for the cast, the box and Concy (`scripts/art-refs/`), so every new picture matches the existing ones.
- **Price:** an estimate will be given before any spend.

## 5. Order of work once approved

1. **Pilot one lesson (L1):**
   - 1 edit and 1 new picture (B3, Concy in the screen);
   - check them against every caption;
   - Suneet looks.
2. **Then the rest**, lesson by lesson. Every picture is viewed full size against its caption before it is used.
3. **Embed:**
   - **app onboarding** (`<id>-slides.ts` + `onboarding.ts`);
   - **in-lesson story beats** (in the activities pass);
   - **the deck's opening and closing story slides.**

## 6. Decisions for Suneet

1. Is **8 pictures per lesson** (4 opening + 3 in-lesson + 1 closing) right? Or 5 + 4?
2. **Editing old pictures** (30 paint-outs) to keep the existing kids, versus making all of those new.
3. Is the **pilot on Lesson 1 first** OK before the other 72?
