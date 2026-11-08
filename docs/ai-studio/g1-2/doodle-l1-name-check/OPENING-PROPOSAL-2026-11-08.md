# Doodle Lesson 1: opening correction (proposal for review, 8 November 2026)

Suneet rejected the integrated local Lesson 1 after its first two slides. He said there is no distinction between Studio and Learn, there is still no learning, and the art is not full bleed with captions at the bottom like the production lesson. This proposal replaces my "ready for review" claim of 7 November. The green 12-step walk proved that the lesson runs. It did not prove that the lesson teaches.

No JSON, art, or code has changed for this proposal. Nothing is pushed or deployed, and no saved progress was touched.

---

## 1. Root cause in this candidate

**RC1. The opening teaches nothing new.**
- Step 1 has five slides (`scripts/doodle-l1-name-check-build.mjs:39-45`):
  - Slides 1–3 set up the story.
  - Slide 4 asks the child to guess the AI's answer before they know how it decides, so the guess is random, not a prediction.
  - Slide 5 is a promise ("Today you learn how the AI chose").
- Step 2 opens by re-teaching circle and triangle (`:52-55`, "Trace the line", "Find the corners"). Grade 1 children already name these shapes.
- The one new idea, that the picture AI has no rule and copies the name of the most alike named card, is one sentence (`:57`) plus a two-card paper example (`:58`).
- The child never watches the AI compare a drawing with its cards, step by step. They are told the idea once and never shown it.

**RC2. The first Studio practises old knowledge, not the new idea.**
- Step 4, "Be the namer", is on the Studio tab, but it has no picture AI. Its teacher note says "No AI in this step" (`:68`).
- Its screen is a three-option choice plus "Use this name" (screen `1440x900-020`). That is quiz grammar.
- The child first runs the picture AI in Studio at Step 6. So Learn teaches the new idea, and Studio then practises Grade 1 shape naming.

**RC3. Learn and Studio look and act the same.**
- Both use the same white grid board, a centred heading, one picture, buttons, and the same footer (screens `1440x900-003` and `1440x900-020`).
- Learn hosts the engine action ("Run the picture AI", Intro slide 4).
- Studio hosts a choice question.
- So nothing on screen tells the child "now you watch" versus "now you work the AI".

**RC4. Story art is boxed, not full bleed.**
- The candidate draws story pictures with `scene()`, an explainer stack (`:25-27`): a 28px sentence on top and the art in an inset box on the grid.
- Production uses a `type: "story"` beat with `activityLayout` and `caption` (prod `doodle-l1-two-jobs.json`, Step 1, beat 1). The art fills the board and a dark caption band sits at the bottom (`ConceptBeats.tsx` `ImageSlide`, then `StoryCaption`).
- Why it happened:
  - I chose the stack on purpose, from the relayed rule "no text over art".
  - G6-8 also moved every stack slide's sentence above its visual, for every lesson (`StackSlide.tsx` working-tree diff).
- Evidence: `/private/tmp/classlab-doodle-l1-walk-2026-11-08-opening/compare-slide1-prod-vs-candidate.png`.

**RC5. Process.**
- I treated passing gates plus a full walk as acceptance.
- Gates prove that it works, not that it teaches. Every later fix was a mechanics fix on an opening with no teaching in it.

---

## 2. Teaching objective (Grade 1–2)

> **I can tell how the picture AI names a drawing. It finds the named card that looks the most like it, then copies that card's name. A person uses a rule instead, so a person can check the AI's name.**

By the end of the opening (Steps 1–4), the child can:
1. point to the card the picture AI would pick for a new drawing;
2. say the name the AI would copy;
3. say one way a person names differently ("I count the corners");
4. find, on her drawing, a case where the person and the AI disagree. Step 5 then explains why.

## 3. Worked explanation (what the teacher models; every result is from the real model)

These results come from the real prepared model (`runPrepared`, k = 1, `doodle-l1-teacher`), probed on 8 November:

| Drawing | Picture AI | Card |
|---|---|---|
| `l1n-guest-triangle` | Triangle | card 5 |
| `l1n-intro-circle` | Circle | card 2 |
| `l1n-namer-circle` | Circle | card 2 |
| `l1n-namer-triangle` | Triangle | card 5 |
| `l1n-her-drawing` | Circle | card 2 |

**The person's way:** look for corners → count them → use the rule (three pointy corners means Triangle; round all over means Circle).

**The picture AI's way:** it has no rule. It has six cards that people named.
1. Put the new drawing next to every card.
2. Find the card that looks the most like it.
3. Copy that card's name.

It can only say a name from its cards. It cannot say "not sure" (k = 1 always returns a taught name).

**Worked example (the guest triangle):**
- The person counts three corners and says Triangle.
- The picture AI finds card 5 the most alike. Card 5 is named Triangle, so it says Triangle.
- Same name, different ways.

**Where they split (her drawing, found by the child in Step 4):**
- The person sees no pointy corners, but flat sides, and says "Not sure".
- The picture AI finds card 2 the most alike and says Circle.
- Step 5 explains why: the AI must pick one of its names, so a person checks.

## 4. Screen roles

| Role | Where | What it looks like | What the child does |
|---|---|---|---|
| **Story** | Intro (and the recap close) | Full-bleed art, one-line caption in the bottom band, Concy bubble (production treatment) | Listens; says an idea aloud |
| **Learn** | LabConcepts tab | Coded diagrams on the board; one idea per slide; the teacher reveals | Predicts by pointing or saying. Never runs the AI. Not scored |
| **Studio** | Doodle Studio tab | G6-8 to give it its own look (booth or workbench, not the Learn grid) | Works the real picture AI. Every result is computed by the engine. No fixed right-or-wrong choice as the main action |
| **Quiz** | Checkpoints | Purple assessment intro; Check button | Answers; scored |

## 5. The exact opening proposal

### Step 1 · Intro "The Picture Booth" (Story) · 3 min · 3 beats (was 5)
Beat format: `{ type: "story", activityLayout: true, image, caption, say }`. Only approved art is used. Continuity:
- Concy, the wooden picture-AI box with its screen, and the girl with the lavender bow.
- Her drawing is the wide rounded box.
- The six cards on the mat are 3 circles and 3 triangles.

| # | Art | Caption (bottom band, one line) | Concy says |
|---|---|---|---|
| 1 | `l1-the-invitation.jpg` | Concy's booth has a picture AI. | It gives drawings a name! |
| 2 | `l1-guest-arrives.jpg` | A girl wants a name sign for her drawing. | What did she bring? |
| 3 | `l1-guest-beside-cards.jpg` | What would you call her drawing? | Say your idea out loud! |

- **Removed:**
  - the uninformed "guess the AI" reveal (the old slide 4);
  - the promise slide (the old slide 5).
- **One change to an earlier decision:** the first real AI answer moves from Intro to Learn slide 3 (about minute 4), where the child can predict it from the method. That way the child discovers her drawing's AI answer themselves in Step 4 instead of being told it in minute 2.
- **Teacher note:** let the child name her drawing; every idea is fine; don't settle it.

### Step 2 · Learn "How the picture AI picks a name" · 6 min · 5 beats (replaces the circle and triangle re-teach)

| # | Heading / line above the visual | Visual | Reveal | Child |
|---|---|---|---|---|
| 1 | **You use a rule.** Pointy corners: Triangle. Round all over: Circle. | `l1n-person-rule.svg` (exists) | — | Says the rule with the teacher |
| 2 | **The picture AI has no rule.** It has six cards. People named them. | live `doodle-l1-cards:names` | — | Counts 3 Circle cards and 3 Triangle cards |
| 3 | **Watch the picture AI.** A new drawing comes in. Which card looks the most like it? | live `doodle-l1-match:l1n-guest-triangle` | "Card 5 looks the most like it. Card 5 is named Triangle. So the picture AI says Triangle." | Points to a card first (I do, with a prediction) |
| 4 | **Two ways, same name.** You count corners. The picture AI copies a card's name. | live `doodle-l1-two-ways` | — | Says which way is whose |
| 5 | **Your turn.** Which card looks the most like this drawing? Point first. | live `doodle-l1-match:l1n-intro-circle` | "Card 2. Its name is Circle. So the picture AI says Circle." | Predicts card and name, then checks (we do) |

The paper example (two cards) leaves Learn. Unplugged Step 3 already does it by hand.

### Step 3 · Unplugged "Play both jobs"
No change. It now follows a Learn step that taught the method, so the teacher playing the picture AI ("point to the more alike card, say its name") applies something the child has just seen.

### Step 4 · first Studio "You and the picture AI" (id `be-the-namer` kept) · needs G6-8
For each of three drawings:
1. **You name it.** Circle, Triangle or Not sure, plus a clue mark (the existing board).
2. **Run the picture AI.** The engine sets the drawing beside the six cards, marks the most alike card, and shows its name.
3. **Side by side:** "You: Not sure (flat side) · Picture AI: Circle (card 2)". The child taps Same or Different. This is an observation of real results, not a quiz.

Drawings and real results:
- the circle: Circle, card 2;
- the triangle: Triangle, card 5;
- her drawing: Circle, card 2. A child who says "Not sure" finds the split themselves.

This applies both halves of Learn, and every result is computed by the engine.

### Knock-on effects (after this is accepted, not now)
- **Step 5 ("Why a person checks")** drops its "find the card it used" walk, which the child did in Step 4. It becomes the explanation: the AI must pick one of its names, and her drawing has flat sides.
- **Step 6 ("inspect")** overlaps the new Step 4's run-and-compare. Review it then.
- **Truth gate:** new `CLAIMS` for "Card 5 … Triangle" and "Card 2 … Circle" (`picture-name-clue`). The `l1PaidFixtures.test.ts` shape and copy tests change to match.

## 6. Full bleed and captions: why this keeps "no text over art"
- Production's story beat with `activityLayout` keeps the art whole (contained, never cropped). A blurred copy fills the spare space, and the caption sits in that bottom band.
- **Inferred from board sizes in the screenshots, to be measured on render:**
  - At 1440×900 the board is about 1050×683. The art fits at 1050×590, leaving about 46px below.
  - A one-line caption (about 48px) covers about 1px of art.
  - At 1194×834 it covers none.
  - A two-line caption would cover about 30px at 1440, so captions stay to one line (8 words or fewer).
- In `l1-guest-beside-cards` her drawing ends at about 95% of the picture's height, so a one-line caption clears it.
- No renderer change is needed: `type: "story"` with a bottom caption is already in the schema (`captionPlacement: "bottom" | "top"`). The candidate's `ImageSlide` default path is unchanged; only an unused `"above"` branch was added.

## 7. Asks to G6-8 (screen roles)
1. **Step 4 board:** add the "Run the picture AI → side by side → Same or Different" phase after each name and clue (§5). Three fixtures, all real results.
2. **Studio look:** give the Studio its own look (booth or workbench) so it can't be mistaken for the Learn board.
3. **`StackSlide.tsx`:** the sentence moved above the visual for every lesson in the working tree. Was that meant for all lessons or only Lesson 1?
4. **Full bleed:** confirm nothing in the candidate changed the default `ImageSlide`/`StoryCaption` path, and that the Intro beats stay in the step (no onboarding overlay, so no `onboarding.ts` change).

## 8. Confidence
- **Verified:**
  - the root-cause file:line citations above;
  - real model results from a `runPrepared` probe on 8 November;
  - production's treatment from the prod JSON, `ConceptBeats.tsx` `ImageSlide`, and a screenshot on the offline server;
  - the candidate has no story onboarding entry (`onboarding.ts:482` maps only `doodle-l1-two-jobs`);
  - the schema allows story beats with bottom captions (`schema.ts:1618,1841`).
- **Inferred:** how far the caption overlaps the art at each size (from board sizes in screenshots, not measured).
- **Guessing (needs Suneet):**
  - whether moving the first AI answer from Intro to Learn keeps the opening "exciting" enough;
  - the open question of no on-screen drawing.

## 9. Evidence
- Production opening (offline :5187, all `/api` and outside requests blocked): `/private/tmp/classlab-doodle-l1-walk-2026-11-08-opening/doodle-l1-two-jobs-0*.png`
- Side by side: `compare-slide1-prod-vs-candidate.png` in the same folder.
- Candidate screens: `/private/tmp/classlab-doodle-l1-walk-2026-11-07/1440x900-002…020`

## 10. G6-8's reply (8 November) and my decisions

G6-8's diagnosis is in `INTERFACE-OPENING-G68-2026-11-08.md`. Their answers:
- **Step 4 run phase:** feasible, about 60–80 lines, and old records still read.
- **Studio look:** a booth workbench ground, plus a machine bar showing the picture AI box and the 6 named cards, where the matched card lights up after each run.
- **Learn has no Run button:** "Run the picture AI" appears only in Studio. A Learn reveal becomes a quiet "Show me" pill.
- **StackSlide sentence on top:** already in the baseline, and only Lesson 1 uses `layout: "stack"`. It stays.
- **Full bleed:** confirmed unchanged. The dead `"above"` branch in `ImageSlide` gets deleted before any commit.
- **Caption measure:** they will measure the caption after my JSON lands. Pass means 8px of art or less is covered at 1440 and 1194, and her drawing stays clear.

My decisions on their two conditions:
- **(b) Taps: ACCEPT their cut.**
  - On the circle and the triangle, the row shows Same as worked out by the engine. The child taps nothing for that.
  - The child taps Same or Different only on her drawing, where the split is.
  - Step 4 actions: name, clue and run on each drawing (9 actions), plus 1 observation tap.
- **(a) Step 6 ("Check one guess", `inspect-one-guess`): CUT, recommended.**
  - Once Step 4 runs the AI, Step 6's predict → run → fits loop repeats it.
  - Its 4 minutes go to Step 4, which grows to about 7 minutes.
  - The lesson goes from 12 steps to 11.
  - Steps 5 and 7 are untouched apart from the trims in §5.
  - This needs Suneet's yes. Removing a step changes what the staging test learners see in their step list. It writes no progress.
- **Learn reveal labels:**
  - 2.3 says "Show the card".
  - 2.5 says "Show the card".
  - Never "Run".

**What cutting Step 6 involves (G6-8 checked the code, 8 November):**
- **Where the id appears:** `inspect-one-guess` is only in the lesson JSON, the builder, the truth script, the generated concept index, and two tests (`l1PaidFixtures.test.ts:165` and `:327`).
- **Old records:**
  - The Inspect component and the `inspect` record kind stay, so any staging record still shows in the teacher view.
  - The recap already prefers the sign.
  - No server change is needed; old completed-step ids are ignored.
- **My side, when the JSON lands:**
  - drop the id from the order test;
  - remove the inspect copy test;
  - remove its truth claim;
  - regenerate the catalog and the concept index.
- **G6-8's build order after acceptance:**
  1. the Step 4 run phase;
  2. the Studio booth and machine bar;
  3. the "Show the card" button on Learn slides;
  4. delete the dead `"above"` branch;
  5. gates, then the walk at 3 screen sizes with the two new screen-role probes;
  6. the caption measure.
