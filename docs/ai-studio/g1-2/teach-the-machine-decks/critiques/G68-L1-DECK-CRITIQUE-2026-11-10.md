# G6-8 critique: Lesson 1 teaching deck "What Is AI?" (19 slides)

10 November 2026. This is a review only: no edits to the deck, no code, no staging.

**Read:** the deck on disk at `…/98f24270…/scratchpad/l1deck/project/` (`deck.json` plus 19 `slides/*.html`, speaker notes included), against outline draft 2 (`TEACH-THE-MACHINE-MODULE-OUTLINE.md`, L1 row line 56) and my four earlier critiques today.

**Rendered:** every slide at 1920×1080 in my own wrapper (`scratchpad/probe/deck-fit.mjs`). Limits of that render:
- the Slides player's `x-shape` arrows, `x-icon` icons and the `/_blob/` Concy image do not draw in it;
- `data-build-in` reveals show at once.

So layout findings are limited to text fit and density.

## Verdict: PASS with fixes

The deck teaches the three L1 objectives in a sound order:
1. steps;
2. dog;
3. "something + its right name";
4. AI learned from examples;
5. see it answer and check;
6. can be wrong;
7. people in charge;
8. Concy and its rules.

The teacher notes are honest and well guarded. They say:
- "also", never "AI has no steps";
- never "learns just like you";
- never "Concy feels";
- never "secret";
- "you won't be in trouble".

The outline's Grade 1 act (fits / does not fit / not sure hand signs, `it-answers`), its Grade 2 sentence and its "help we take away: none" are all present.

No slide overflows 1920×1080.

**Blocking:** no P0. Six P1s:
- the three quick checks give their answers away;
- "can be wrong" is told, not seen;
- the one "why" the deck offers contradicts its own dog analogy;
- the definition of "example" doesn't fit the talking AI on the very next slide;
- "lots of examples" is back;
- Concy's side isn't ready for what the deck promises.

## P1

**P1-1 · All three quick checks are recall of the slide just shown, with a straw-man distractor (`check-1`, `check-2`, `check-3`).**

| Slide | Right option | Wrong option | Problem |
|---|---|---|---|
| `check-1` | "People gave it examples" | "It already knew everything" | The right answer repeats the slide titles verbatim. |
| `check-2` | "Not always. A person checks." | "Yes, always" | It comes straight after a slide titled "An AI can be wrong, even when it sounds sure". |
| `check-3` | "Check it, and ask a grown-up" | "Believe it. It's an AI." | The right answer is the chant from two slides earlier. |

- A child can pick right by matching words, without understanding.
- **Fix:** each check should test the misconception the lesson targets, or be an act.
  - **`check-1`:** "How did the picture AI learn to name drawings?" A: "A person wrote every step for it." B: "People gave it examples." The wrong option is now the real misconception (steps vs examples), and it is the bridge from `steps`.
  - **`check-2`:** make it an act. Show a second engine-checked answer that does **not** fit (P1-2) and ask "It said ___. It didn't say maybe. Does it fit?", using the hand signs.
  - **`check-3`:** promote the quick-fire in the notes (thumbs up / stop sign). It is already an act check, and a better one than the A/B.

**P1-2 · Objective 2 is told, not seen.**
- `it-answers` shows **one** answer. If it fits (the likely choice for a first meeting), no child ever *sees* an AI be wrong. `can-be-wrong` then asserts it over a blank "It's a ___!".
- The outline's L1 row says the child **sees** an answer and checks it.
- **Fix (for the examples pass, decided now):** two answers, both from the real engine.
  1. One that fits.
  2. One that doesn't. The engine has one ready: an upside-down triangle → **Circle** on both prepared packs (`trickCards.test.ts`; my probe today: `doodle-l1-teacher`, via `l1teach-circle-2`, 0.471).
- Show it, sign "does not fit", and **don't explain why** (L3/L4 own that, as the `can-be-wrong` note already says).
- Any answer printed on a slide must come from a pinned engine fixture, labelled as prepared, never typed in by hand.

**P1-3 · `can-be-wrong`'s "WHY? It only learned from its examples" contradicts the dog slides.**
- Ten minutes earlier the children were told *they* learned "dog" from examples. A 6-year-old can reason: "I learned from examples too, so am I wrong?"
- Learning from examples is not what makes it wrong. Having **only those** examples, and not thinking like a person, is.
- **Fix:** "WHY? It only has the examples people gave it. A drawing that isn't like them can trick it. And it doesn't think or know like you."
- That stays general (no mechanism). It is true for the picture AI and for Concy. It plants L4 without teaching it.

**P1-4 · The definition of "example" (`example`, `learned`) doesn't fit the talking AI on `ai-jobs`.**
- `example` makes "Something + its right name = an example" *the* definition, "the most important new word of the whole module".
- Two slides later, "A talking AI … learned from lots of words people wrote." Words people wrote are not "something + its right name".
- Suneet decided "example" carries across all four modules, and M9's examples are words.
- **Fix:**
  - General definition: "An example is something people show an AI so it can learn."
  - For naming: "For a picture AI, an example is a picture + its right name."
  - Keep the dog as the naming case.
  - `learned` card 1 subtitle: "An example: something people show it to learn from."

**P1-5 · "Lots of examples" is back in the script (`ai-learns` note: "They give it lots of examples").**
- Two slides later, `meet-picture-ai` shows six.
- "Lots" also plants L5's misconception ("more always makes it better").
- I raised this as P1-1 on the core, and the core was fixed, but the deck's speaker note reintroduces it.
- **Fix:** "They give it examples: something, plus its right name." Keep "lots and lots of words" only for the talking AI, where it's true.

**P1-6 · The deck promises things about Concy that the product doesn't do yet (`meet-concy`, `concy-rules`, `check-3`).**
- **Concy's prompt.**
  - The deck teaches "Concy is an AI … can be wrong".
  - Today's prompt calls Concy a "coding buddy" who "actually likes this stuff" (`aiAssist.ts:188-191` on production).
  - It never tells Concy to say it's an AI or that it can be wrong.
  - The prompt change (D1 from my critique 2) is drafted as a plan but not started; I'm waiting for Suneet's direct go-ahead.
  - **The deck must not be taught live before it lands.**
- **Finding Concy.**
  - "Ask Concy when you're stuck" assumes a 6-year-old can find it.
  - The workspace's own comment says K-2 "kids can't discover the tab strip" (`ProjectWorkspacePage.tsx:553`).
  - **Fix:** in the examples pass, `meet-concy` shows a real screenshot of where the 💬 LabChat tab is.

## P2

| # | Slide | Problem | Fix |
|---|---|---|---|
| P2-1 | `it-answers`, `can-be-wrong` | The "It's a ___!" speech bubble gives the picture AI a voice it doesn't have. The real tool shows a name. | Show it the way the product shows it (a name label). For a picture AI, "sounds sure" means "**it never says maybe**", which the `can-be-wrong` note already says. |
| P2-2 | `check-1` reveal | "Nobody is born knowing" talks about a computer being born. | "It learned from examples people gave it." |
| P2-3 | `check-2` note | "Even grown-ups can say something very surely and be wrong", two slides before "ask a grown-up". | "Even a friend can say something very surely and be wrong." |
| P2-4 | `in-charge` note | "your teacher or your mom or dad" | "your teacher or a grown-up at home" (not every child has a mom or dad at home). |
| P2-5 | `check-3` quick-fire | "Can I ask Concy what a word means? (Thumbs up.)" Concy's prompt redirects off-topic questions (`aiAssist.ts:213`), so the deck teaches a use Concy may refuse. | "Can I ask Concy for help when my blocks don't work? (Thumbs up.)" That is its real job. |
| P2-6 | `can-be-wrong` | "It doesn't think or know like you" has no teacher move; it's a sentence only. | Optional teacher line: "You'd still know a dog if it was upside down. An AI can get mixed up." Say it; don't demo it (L4). |
| P2-7 | `in-charge` | Three large text-only boxes for children who can barely read (in my render; the player may add icons). | Give / check / decide icons on each box. |
| P2-8 | Whole deck | 19 slides of teacher talk, three finger votes and one hand-sign round is about 20-25 minutes of a 45-50 minute class. | The activities pass must add the doing, e.g. an unplugged "be the picture AI with these examples". The deck is not the class. |
| P2-9 | Notes | They are well structured (SAY / ASK / DO / NOTE), but 5-8 lines each, more than an 8-second glance. | Put the one line that matters first, e.g. `meet-concy`: "Concy = AI helper for when no teacher is there. It can be wrong." |
| P2-10 | `concy-rules` | Typing and reading Concy's replies is beyond most Grade 1 children (already raised as P2-1 in critique 2). | Not for this deck. The product question stays open. |

## Answers to the six questions

1. **Does each slide teach?**
   - Yes for most: each has an explanation plus a teacher move.
   - `today` and `learned` state the objectives, as they should.
   - `ai-jobs` is the thinnest (two pictures and a sentence each), which is fine for a teacher-only bridge.
   - **O1 is fully taught** (6 slides). **O2 is under-taught** because it is not seen (P1-2). **O3 is fully taught**; the rules are rightly routines.
   - First-time follow-ability is good, except for the "why" (P1-3) and the definition clash (P1-4).
2. **Truth.**
   - True:
     - "Some computers also learn from examples" (`something-new`);
     - "A person didn't write every step" (`ai-learns`);
     - "A talking AI … learned from lots of words people wrote".
   - The dog analogy is fine *with* its note.
   - "It only learned from its examples" as the reason it is wrong is misleading (P1-3).
   - Two notes are false or misleading: "lots of examples" (P1-5) and the grown-ups line (P2-3).
3. **Grade 1 language and load.**
   - **Words on screen:** 11-45 per slide. Densest are `concy-rules` (45), `learned` (42) and `meet-picture-ai` (40, mostly placeholders). All are read aloud by the teacher, so acceptable.
   - **Smallest live text:** 28-34px.
   - **The checks give the answer away** (P1-1).
4. **Teacher notes.**
   - Usable but long (P2-9).
   - Nothing contradicts "Concy = LabChat only".
   - `ai-jobs`' "Later you'll meet … Concy" means later *today*. Fine.
5. **Against the outline.**
   - The Grade 1 act (`it-answers` hand signs) is present.
   - The Grade 2 sentence (`it-answers`, `learned`) is present.
   - "Help we take away: none, the class checks together" is present.
   - **Missing:** seeing a wrong answer (P1-2).
6. **Visual and layout.**
   - No overflow on any of the 19 slides at 1920×1080.
   - The placeholders are clearly dashed and labelled.
   - Density: see Q3.
   - I couldn't judge the arrows, icons or the Concy image (player-only elements; see the note at the top).

## What clears it

- **Deck edits:**
  - P1-1, P1-3, P1-4, P1-5;
  - P2-2 to P2-5, P2-9.
- **Examples pass:** P1-2 (two engine-checked answers, one wrong), P1-6's LabChat screenshot, and P2-1.
- **Before the deck is taught live:** the Concy prompt change (P1-6). That is mine, and I'm waiting for Suneet's go-ahead.
