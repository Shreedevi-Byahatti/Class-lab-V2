# G6-8 critique: Teach the Machine story outline (story pass, draft 1)

10 November 2026 · review only, nothing edited · no Supabase, no network, no AI calls

## What I read and opened

- **The outline under review:** `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/STORY-OUTLINE.md` (cited as SO:line).
- **Background:** `.../scratchpad/deck-review/REVIEW-BRIEF.md` (engine truth, rulings R1-R8) and `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/TEACH-THE-MACHINE-MODULE-OUTLINE.md` (draft 2).
- **All ten decks:** slide text of every slide in `lesson-01..10/project/slides/` (dumped with `decktext.py`), plus the notes of the slides the story touches (L1 `it-answers`, `check-2`, `can-be-wrong`; L4 `remember`, `turning`, `most-alike-why`; L6 `wrong-name`, `reach`, `check-2`; L7 `last-time`, `predict`, `why-a-name`, `no-dont-know`; L9 `predict`, `check-predict`, `test`, `one-test`).
- **Manuscript 19, line 141:** "The plot does not require the model to fail, improve or surprise on cue."
- **Where the old beat pictures came from:** `client/src/data/projects/doodle-l3-l6-slides.ts`, `doodle-l7-make-it-do.json:837`, `doodle-l9-ready-for-guests.json:607,879`, `doodle-l4-which-way-up.json:52`.
- **Images:** I opened all 27 distinct files the art plan names, full size: 21 REUSE files (including the alternates `l9-1` and `l1-5`) and 6 EDIT files. The per-image table is at the end.
- **What I could not check:** how a child's OWN picture AI answers a turned triangle or a star. That depends on the drawings each child gives it, which is the whole problem with P0-2.

## Verdict: FAIL as drafted, but cheap to clear

The spine is right. There is one Expo goal and the questions climb lesson by lesson. Concy is gone from every caption, there are no named kids, the school fair is simple, and every caption is 10 words or fewer.

But three openings **narrate the lesson's answer before the deck teaches it**: L1 "It said Circle", L4 "turned… It said Circle!", and L7 "never taught stars… It still said a name". Each one spoils a real check, and two of them need the model to fail on cue.

The art plan also misreads its own pictures:
- 5 REUSE pictures have a grown-up in them.
- 6 have a face or figure in the box's screen.
- One shows an upright triangle answered "Circle".
- The two L8 EDIT pictures were painted for a different idea (a booth guide, and a gold-star award).

Every fix below is a copy swap or an art swap, and the swaps actually shrink the art ask.

## P0 (must fix before any slide is built)

**P0-1 · L1 opening · "It said Circle. Is that right?" + `beats/l3-confusion-card.jpg` (SO:41, SO:55, SO:79)**
- **Problem:** the story shows the upside-down triangle answered "Circle" before "Today we will learn". That is exactly the answer of L1 `check-2`, the child's first-ever check: "Another drawing. It didn't say 'maybe'. Does it fit?" → Circle.
- It also breaks the deck's deliberate order. `it-answers` shows a RIGHT answer first, and its notes say "The NEXT slide shows an answer that doesn't fit." The story makes the child's first AI answer a wrong one, already framed as suspicious.
- The old Doodle lesson had a rule against this: "Never narrate a wrong AI answer before it actually happens" (`doodle-l4-which-way-up.json:52`).
- SO:55 calls this matching "a feature". It is the spoiler.
- **Fix:**
  - Captions: "The Doodle Expo is coming!" · "The Expo sent us a picture AI!" (7) · "What will it say? Let's find out!" (7).
  - Art: `l1-1` and `l2-1` (after the reflection fix, see P1-6), plus any box with a blank screen. Drop `l3-confusion-card` from L1.

**P0-2 · L4 opening · "A visitor turned the triangle around…" · "It said Circle!" (SO:44, SO:87-88)**
- **It gives away the lesson's reason and a check.** "Turned" is L4's teaching ("Turning it can fool it", slide `turning`). It is also the answer of `check-1` ("Draw it upside down: Might fool it"). And it removes the help L4 takes away: "The child designs the hard drawing; no choices are offered" (module outline L4 row).
- **It needs a failure on cue.** SO:44 says "**Our** picture AI says Circle!" The deck's real case runs on the prepared AI. The `remember` notes say: "Same drawing and same prepared picture AI as Lesson 1's check-2 slide. Pack doodle-l1-teacher". A child's own picture AI may answer Triangle, which would break manuscript 19:141.
- **It puts a visitor in early.** The visitor arrives in L4, but the cast is "visitors (L9–L10)" (SO:30).
- **Fix:**
  - Captions: "Today's job: trick the picture AI!" (6) · "Which drawing will fool it?" (5).
  - Art: a child drawing at the box, for example `l5-4` (upright triangle, no answer shown).
  - Drop both L4 EDITs.

**P0-3 · L6 close / L7 opening · "A star? It was never taught stars!" · "It still said a name." + the NEW picture (SO:47, SO:95-97)**
- **It gives away the lesson's question.** "Was it taught this name?" is L7's question (`the-question`), and the caption hands over its answer.
- **It gives away the predict slide.** "It still said a name" is the answer to `predict` ("What will it say? 2 Triangle / 3 'I don't know'"). The `predict` notes say: "Children predict BEFORE they see it."
- **It names the wrong picture AI.** "Our picture AI" is wrong too: the deck runs the star on "the picture AI from Lesson 1" (`predict` SAY; pinned `doodle-l1-teacher`, star → Triangle 0.628).
- The NEW picture of the box answering a star would spoil the same predict.
- **Fix:**
  - L6 close: "Look! Someone drew a star!" (5).
  - L7 opening: "A star! What will it say?" (6). Its second picture, if any: "Make your guess first!" (4).
  - **Drop the NEW picture.** The deck's own `predict` slide does the reveal. The `predict` notes even say "Remember the guesses from the start of class?", so the story opening can be that guess.

## P1

- **P1-1 · L3 · "That one's too easy. It's seen it!" (SO:43, SO:85).**
  - It states L3's reason before the deck does (`real-test`: "It finds the same one. We already know its answer"). It also gives away the `check-2` sort ("Taught with, or new to try?").
  - "Seen it" makes the AI a person with memory; the deck says "It finds itself" (`taught-drawing`).
  - **Fix:** "Which drawing is a fair test?" (6). The story asks; the deck answers.

- **P1-2 · L5 close and L6 opening · "card" (SO:45-46).** The module word is "example". "Example" replaces "teaching card" in every module (module outline :16, :100).
  - **Fix:** L5 close "Wait… is every name right?" (5). L6 "One example has the wrong name!" (6).

- **P1-3 · "our picture AI" vs "my picture AI" (SO:42, SO:80, SO:107).** The premise says "We'll **each** bring our own picture AI". Rule 3 says each child makes "my picture AI". The decks agree: L2 `press-teach` "Teach makes my picture AI", L9 cover "my picture AI".
  - The problems: "Our own picture AI. It's empty!" reads as ONE class AI, and "empty" contradicts "Teach makes my picture AI". "We did it: our first AI!" lands no portfolio.
  - **Fix:**
    - L1 close: "We'll each make our own picture AI!" (7).
    - L2: "Time to make my own picture AI!" (7).
    - L10 close: "My picture AI and my Tricky List!" (7). This also names the portfolio project.

- **P1-4 · Visitors break the cast.** SO:30 limits visitors to L9-L10, but they appear in L4 (SO:44), at the L6 close and in L7 (SO:47). As a result "Visitors are here!" in L9 is not a first.
  - **Fix:** apply the P0-2 and P0-3 copy ("Someone drew a star"). Keep "visitor" for L9-L10 only.

- **P1-5 · Grown-ups in REUSE art; SO:31 says "no adults in the story".**
  - `l1-5` (L10 "It's Expo day!"): a woman in a cardigan leans over the booth and fills half the frame. She reads as a host or teacher, which is the narrator-teacher this story must not bring back.
  - `l9-1` (L9 option): "the visitor" is adult-sized, and there are adults behind.
  - `l10-5` (L10 close): an adult hand with a ring rests on the child's shoulder.
  - `l1-4` (L3): an adult stands at the booth. Also see P1-7.
  - `l2-4` (L2 close): an adult arm at the left edge. Crop it, or use another picture.
  - **Fix:** use `l6-2` for L9. For L10, use `l2-4` (adult cropped out) for "It's Expo day!" and keep `l8-3`.

- **P1-6 · A face or figure in the box's screen, though SO:69 and SO:115 say to avoid these.**
  - `l8-5` has two children's faces clearly in the screen, not "faint" as SO:103 says.
  - `l5-3`, `l8-1`, `l4-4`, `l9-5` and `l2-1` each have a child figure in the screen.
  - Every fix is a swap, or a retouch that counts as an EDIT and needs Suneet's yes.

- **P1-7 · `l1-4` (L3 "Will it work at the Expo?") is described wrongly and contradicts the engine.**
  - SO:84 says "an adult holds a triangle drawing". In fact the CHILD holds an UPRIGHT triangle and points at a screen showing a glowing CIRCLE.
  - That shows a wrong answer for an upright triangle. The prepared AI answers Triangle there (L1 `it-answers` notes: Triangle 0.976 vs Circle 0.473), so the picture teaches "it answers at random".
  - **Fix:** use `l3-2` or `l6-5` (blank screen) instead.

- **P1-8 · The L8 EDIT pictures were painted for other ideas.**
  - `l7-booth-guide-up` is the old L7 booth guide (`doodle-l7-make-it-do.json:837`, "Your booth guide is up"): a circle and a triangle with ticks, then a cloud and a star with speech bubbles. It is not a Tricky List, whose four parts are drawing, it said, we checked and why (L8 `tricky-list`). Its ticks read as a score.
  - `l9-star-one-for-the-expo` was made for "Pick the best one to show the guests!" (`doodle-l3-l6-slides.ts:123-124`). The gold star is an award. That contradicts L8 `hard-try` ("The list is not a score"), and it muddles L7's star drawing.
  - **Fix:**
    - "Let's make our Tricky List!" (5) on `l9-3` (a corkboard of drawings and notes; it currently closes L7).
    - "What tricked it, and why?" on a plain worktable picture with no star, for example `l5-2`.
    - Or one NEW picture of a four-part list card, with Suneet's yes.

- **P1-9 · L10 close `l10-5`.** It shows a prize ribbon and an adult. The Expo is not a contest. Manuscript 19:137 names the misconception "Expo means all drawings are solved".
  - **Fix:** `l8-3` with "My picture AI and my Tricky List!" (7).

## P2

- **L9 "Tomorrow is Expo day!":** classes are not daily. Use "Next time is Expo day!" (5).
- **L9 "They draw in new ways.":** this pre-states the first teaching slide, `draw-differently`. Use "Will it work for their drawings?" (6).
- **L2 "We draw. We give each one its name.":** use "We draw. We give each its right name." (8), the deck's word.
- **L5 "Let's teach it something new.":** "something new" can mean a new NAME (R1). Use "Let's teach it the missing kind!" (6), the deck's own phrase (`missing-kind`).
- **Low energy:** "Our Tricky List for the Expo." has no verb. The P1-8 replacement fixes it.
- **Captions that don't match their pictures:**
  - `l3-3` for "Wait… one card looks wrong": every card in it looks right.
  - `l9-5` for "Find it. Fix it.": it shows sorting into boxes, and no wrong name is visible.
  - `l5-2` for "something new": all the triangles in it are upright.
- **One recurring child, not the class:** the beanie boy (with the girl with puffs) is the hero of every EDIT and of `l1-4`, `l3-3` and `l9-3`. He is unnamed, so this is allowed, but the story turns into one child's story, not "our class". Prefer wider shots of the class.
- **Box design drifts:** the box changes from picture to picture (lilac retro TV `l3-2`, drawers `l6-2`, curved `l1-5`, radio `l9-1`, camera on top `l2-1`). A child cannot tell the practice picture AI from "my picture AI". Pick one look for each.
- **Setting drifts:** L2-L5 pictures are set at fair booths (`l8-1`, `l5-4`, `l6-5`, `l2-4`), but SO:35 places those lessons in the classroom until L10.
- **SO:16 wording:** "In the story Concy appears only as the helper…" conflicts with the binding "no Concy in any story picture". Reword it to "Concy never appears in the story."
- **Wrong art totals (SO:109):** the EDIT rows are 8 uses of 6 pictures (`l3-confusion-card` and `l9-expo-next` are each used twice), not "7 across 5". After the fixes above, EDIT drops to 2 pictures (`l6-find-the-sneaky-card` and `l9-expo-next`) and NEW drops to 0.
- **`l6-find-the-sneaky-card` is a hard EDIT.** Concy is the focal point, dead centre behind the magnifier, and her feet overlap the lens rim. Painting her out means rebuilding the middle of the picture, not a touch-up.
- **The closing hook needs a slide.** The rule "uses the Next time slide" needs an L10 exception, because L10 ends on `take-with-you`.
- **R6 dependency:** the L10 story promises a saved project, but the portfolio is unbuilt (class C). Say so in the deck notes.
- **`l2-2` has a very tiny circle in it.** Tiny drawings are a Grade 2 extension only (R2). It is incidental, but swap it if easy.

## Question by question

1. **Serves without carrying:** no for L1, L3, L4 and L7 (P0-1 to P0-3, P1-1). Yes for L2, L5, L6 (after the word fix), L8, L9 and L10. The L6 story matches the deck's own L5 `next` slide ("What if an example has the wrong name?"), and its practice booth matches L6 `wrong-name` ("a practice booth, never a child's own picture AI").
2. **Captions that give a check away:** L1 "It said Circle. Is that right?" (`check-2`). L4 "turned… It said Circle!" (`check-1` and `design`). L7 "never taught stars" and "It still said a name" (`predict`, `the-question`). L3 "too easy. It's seen it" (`check-2` sort).
3. **Word counts (none over 10):**
   - L1: 5, 7, 6, 6.
   - L2: 6, 8, 5.
   - L3: 6, 7, 7.
   - L4: 6, 3, 5.
   - L5: 5, 5, 5.
   - L6: 6, 4, 5.
   - L7: 7, 5, 5.
   - L8: 6, 5, 6.
   - L9: 3, 5, 4.
   - L10: 3, 6, 6.
   - Every replacement above is 10 words or fewer.
4. **Art matches the words:** fails in about 12 places (see the table).
5. **Continuity:** one Expo goal, yes. "Practice picture AI" fits the decks ("a picture AI someone else taught", "the picture AI from Lesson 1"), but the story credits that AI's results to "our picture AI" in L4 and L7. The Tricky List carries from the L7 close to L10. The portfolio is never named until the P1-3 fix.
6. **Concy-as-host or a narrator teacher:** none in the copy. But `l1-5` (the woman at the booth), `l10-5` and `l1-4` bring a grown-up into the picture who reads as a host or teacher.

## Per-image table (all 27 opened)

| Image | What is in it now | Matches caption? | Action |
|---|---|---|---|
| `l1-1` | Empty sunlit fair hall, box at a bunting stand, no people | Yes ("Expo is coming") | Reuse |
| `l2-1` | Box with a CAMERA on top, crayon tin, kids behind; child figure in the screen | Partly | Swap or retouch (reflection, camera) |
| `beats/l3-confusion-card` | Beanie boy holds a DOWN triangle; a circle card pops out of the box's top; Concy floats at right in open space; girl at a table | Yes, but it spoils `check-2` | Drop from L1 and L4. If kept elsewhere, Concy paints out cleanly |
| `l2-2` | Box with three circle cards (one very tiny); kids behind | Weak for "make our own" | Reuse is OK; swap if easy (tiny) |
| `l5-3` | Empty tray before an amber-screen box; a child's face in the screen; child peeks | Yes, but the face | Swap |
| `l8-1` | Two kids drawing triangles at a FAIR booth, crowd with adults; child figure in the screen | Drawing yes, naming no; wrong setting | Swap |
| `l2-4` | Booth with awning, kids, adult arm at left, adults behind | Yes | Crop the adult, or swap |
| `l1-4` | Beanie child holds an UPRIGHT triangle and points at a screen showing a CIRCLE; adult stands left | No (outline describes it wrongly; wrong answer on an upright triangle) | Do not use |
| `l3-2` | Child's hand by two circle cards; lilac retro TV (a different box) | Neutral | Reuse with the new caption |
| `l6-5` | One card with a circle and a triangle on a stand, blank screen; adults in the background | Yes for the L3 close | Reuse (or move to L3 in place of `l1-4`) |
| `beats/l4-the-guest-draws-differently` | Beanie boy and girl with puffs; she holds a DOWN triangle; Concy at top centre in open space; down triangles on the table | Spoils L4 | Drop (Concy would paint out cleanly) |
| `l4-4` | Hand pulls a card from a tray; lilac box; child figure in the screen | Weak | Swap |
| `l5-2` | Two trays: circle cards and UPRIGHT triangle cards; kids sorting | No "new kind" visible | Use for L8 instead, or swap |
| `l5-4` | Child holds an upright triangle up to the box, at the fair | Fine for the L4 replacement | Reuse in L4 |
| `l3-3` | Beanie child slides a triangle card into a row of 2 circles and 2 triangles | No: nothing looks wrong | Swap |
| `beats/l6-find-the-sneaky-card` | Magnifier on a triangle in a tray of circles; Concy dead centre, framed by the magnifier; beanie boy at right | Yes | EDIT is risky (central Concy); ask Suneet |
| `l9-5` | Kid files cards into tagged boxes; a child's face in the screen | Weak, plus the face | Swap |
| `beats/l9-expo-next` | Beanie boy points at a big star on an easel; Concy floats over the box in open space; two kids smile | Yes for "Someone drew a star!" | EDIT is feasible; keep the screen blank |
| `l9-3` | Beanie child pins flower and people drawings and lined notes on a corkboard; faint figure in the screen; adult-ish figure behind | Good for "Tricky List" (drawings and notes) | Move to the L8 opening |
| `beats/l7-booth-guide-up` | Beanie boy pins a poster: circle and triangle with ticks, cloud and star with speech bubbles; Concy on the left by the wall | No: an old booth guide, and ticks read as a score | Drop |
| `beats/l9-star-one-for-the-expo` | Beanie boy pins a GOLD STAR award on a circle in a board of shapes; Concy at right | No: an award contradicts "not a score" | Drop |
| `l6-2` | Crowd of kids at a booth with a drawer box, drawing | Yes ("Visitors…") | Reuse |
| `l9-1` | Adult-sized "visitor" bends over a lilac radio box; adults behind | No (adult) | Do not use |
| `l8-5` | Curly-haired kid draws at the box, small kid watches; TWO clear faces in the screen | Yes, but the faces | Swap or retouch |
| `l1-5` | Busy fair hall; a WOMAN leans over the booth (half the frame); child silhouette | No (host-like adult) | Do not use |
| `l8-3` | Boy in a striped top waves at the box, girl watches; faint glow and figure in the screen | Yes | Reuse (check the glow) |
| `l10-5` | Box on a riser with a prize rosette; boy; adult hand on his shoulder; figure in the screen | No (prize, adult) | Do not use |

## What clears it

1. Replace the L1, L3, L4 and L7 opening captions with the P0 and P1-1 lines, so that no story picture shows an answer the deck later asks for.
2. Never say "our picture AI" for a result that ran on the practice picture AI. Use "my picture AI" for each child's own.
3. Change "card" to "example". Keep "visitor" for L9-L10 only.
4. Swap every picture marked "Do not use" or "Swap" in the table: no grown-ups, no faces in the screen, no wrong answer on an upright triangle, no prize ribbon or gold star.
5. Drop the NEW picture and four of the six EDIT pictures. Ask Suneet about the remaining 2 EDITs (`l9-expo-next`, and the risky `l6-find-the-sneaky-card`), and fix the totals line.
6. Re-open every chosen picture next to its slide (SO:120), then send it back for one readback.
