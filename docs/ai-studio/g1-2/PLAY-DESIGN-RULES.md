# Play design rules: Grades 1-2 quizzes and boards

The rules for everything a young child taps in a lesson: quiz answers, board buttons, the Studio frame.
They come from Suneet's review on 2026-11-12. Follow them for every new lesson and every change.
Each rule says how to check it.

## 1. One design system: ClassLab's, not a new one

- **The source.** Colours, corners, borders and shadows come from the LabConcepts "Aurora" tokens
  (`--lc-*` in `client/src/index.css`) and the fixed green and red verdict pair.
- **How components use it.** They read the `--play-*` tokens, which are aliases of those values.
  Never put a hex colour or a radius straight into a component.
  To change the look, edit the `--play-*` block in `index.css` and nothing else.
- **The drawing guide** is the LabConcepts template sheet (Sheet 02):
  - **T4:** a quick check, drawn as hairline tiles with the letter in a small round chip;
  - **T5:** graded wrong. The child's tile goes red with a ✕ chip, the right one gets a dashed green
    outline, and untouched tiles fade;
  - **T6:** while selected, a purple tint.
- **No second palette.** No rainbow badges, no 3D "pressed" shadows, no gradients on tiles.
  The pink-to-yellow gradient is only for the main action button (Next, Start).
- **Boards and quizzes share it.** `ActivityFrame`'s `Choice` buttons and the quiz tiles use the same
  tokens and the same `.quizplay-tile` hover and press rules.

## 2. Type: standard sizes only, as they reach the screen

- **The allowed on-screen sizes** are **12 · 14 · 16 · 18 · 20 · 24 · 30 · 36 px**.
  On-screen size means the CSS size times every scale applied above it.
- **The fixed roles:**

The quiz question and answers step with the PANEL's width, not the screen's (a CSS container query on
`.quizplay-panel`, `index.css`). The two laptops' panels are 814-850px wide, so they get the smaller pair.
The 1920 × 907 screen's panel is 1227px wide, so it gets the bigger pair. A screen breakpoint gave every
laptop the big sizes, which looked too big (Suneet 2026-11-12).

| What | Size (panel under 1000px / 1000px and wider) |
|---|---|
| Quiz question | 18 / 20 |
| Quiz answer | 14 / 16 |
| Answer letter chip | 14 |
| Picture-answer label | 14 / 16 |
| Board instruction (ActivityFrame) | 20 |
| Board button (`Choice`) | 18 |
| Check button (Check mode): the band's main-button pill, like Next | 14 |
| Feedback strip | 14 |
| "tap an answer" hint | 12 |
| A label drawn inside a figure or picture (SVG text) | at least 12 on screen, after the drawing's own scale |
| Story caption | 16 / 18 (compact 14 / 16), its second line 12 / 14 |
| "Quiz time" card | 36, its count 24 |

- **Never scale text.** Play-look questions and activity boards render at 1×: the fit box is switched
  off for them (`ConceptBeats.tsx`, `contentScale`). A layout that does not fit must reflow by
  wrapping or changing layout, never by shrinking or enlarging the text.
- **No fluid sizes.** Never use `clamp()` for type, and never use an in-between size such as 15, 17,
  19, 22 or 28.
- **Emoji are icons, not text**, so they may be larger.
- **Check it:**
  - `node scripts/stg-quiz-all-text-audit.mjs` checks EVERY text in every quiz state on the preview, including
    the strip, the hint, the Check button and the labels drawn inside figures;
  - `node scripts/stg-quiz-font-audit.mjs` checks the quiz question, answer and chip in the real lessons;
  - `node scripts/stg-fit-scale-audit.mjs` checks the Learn slides.

  Both must report every size standard at 1920×907, 1470×695 and 1194×834.

## 2b. The stage: space is fluid, type is fixed

Suneet, 2026-11-12: "slides can scale, but font sizes?" The player used to multiply a whole slide, text included,
by panel height ÷ 420. On a 1470×695 window a slide's 24/18/14 showed as 27/21/16, and bigger on a large screen.

- **One number, `k`** (`components/concepts/stage.ts`):
  - It comes from the panel's width AND height, measured against the tightest real panel (850 × 478).
  - It is held between 0.8 and 1.5.
  - Real screens get: 1470×695 → 1, 1194×834 → 1.29, 1920×907 → 1.44.
  - It is set as `--k` by the board frame (`ActivityFrame`, LabConcepts and Studio) and by the slide stage
    (`ConceptBeats`, play look only).
- **What grows with `k`:**
  - pictures, tiles and boxes (`px(n)` / `sized(n)` = `calc(n px × var(--k))`);
  - the building blocks: `Drawing`, `Ink`, `SavedDrawing`, `AiBox`, `Shape`, `Sign`, `Dog`, `TemplateTile`,
    `Bucket`, and the slide `FitBox` width.
- **Text never grows with `k`.**
  - No text ever sits inside a scaling transform.
  - Text steps with the panel (two fixed sizes, section 2).
- **Exempt, scaled whole as a picture of a screen:** the canvas games (one fixed design space, our games rule),
  the teacher's peek, and previews.
- **Window-based sizes (`vh`, `vw`) are not allowed inside a board or slide.** Use a number; `k` does the rest.
- **Text drawn inside a drawing** scales with the drawing. Keep labels as normal text over the drawing. A
  glyph-like badge (a step number) is part of the picture.
- **Check it:**
  - `node scripts/stg-stage-audit.mjs` checks every slide and board at the three screens: the `k` each one
    got, 0 text inside a scale, every on-screen size on the type scale, no board that scrolls.
    2026-11-12: 138 screens × 3, all clean.
  - The test plan is `STAGE-ENGINE-TEST-PLAN.md`.

## 3. Quiz versions: the layout follows the answers

A lesson turns on the play look with `"quizLook": "play"`. Every other lesson keeps the classic rows,
unchanged. The layout is chosen from the answers (`quizLook.ts` `playLayoutFor`). A question can force
one with `"layout"`.

| Layout | Used for | Picked automatically when |
|---|---|---|
| `row` | 2-3 short answers, side by side | no picture, 2-3 answers, none over 28 characters |
| `list` | sentence answers, one per row, full width, chip on the left | any answer over 28 characters |
| `grid` | 2 per row | 4 answers |
| `pictures` | big picture tiles, name under each | any answer has an `image` |

Further rules:

- **Letters A, B, C, D** on every answer, in the platform chip. They never carry a colour of their own.
- **Pictures.** A question that names a drawing must show it, as a `figure` or `image`
  (authoring-guide rule 7). Use `pictures` when the answers are pictures.
- **Not built yet.** Pick-all (multi-select) and yes/no are separate question types, because they
  change how a question works and not only how it looks. Add them as new types, not as a layout.

## 4. States: one colour per meaning

| State | Tile | Chip |
|---|---|---|
| Rest | white, lavender hairline, soft platform shadow | grey chip, grey letter |
| Under the pointer | the hairline darkens | unchanged |
| Selected (Check mode), locked prediction | purple tint, purple line | purple chip, white letter |
| Right (the child's pick) | green fill and line, a short pop | green ✓ chip |
| Wrong (the child's pick) | red fill and line, a short shake | red ✕ chip |
| Right answer shown (retry spent) | white, dashed green line, green text | green-outlined letter |
| Settled (the rest, once closed) | faded to 45% | faded |

**The feedback strip says the same thing as the tiles.** It uses the tile's own chip, not an emoji, and
one colour per meaning:

| Strip | When | Look |
|---|---|---|
| Right | a right pick, or Check on the right one | green fill, solid green line, green ✓ chip |
| Wrong | a wrong pick with a try left | red fill, solid red line, red ✕ chip |
| Answer shown | the tries are used up | white, DASHED green line, green-outlined ✓ chip: the same dashed green as the tile it points to |
| none | waiting, selected but not checked, a prediction (never graded; its "locked in" line shows under the answers) | |

- **The strip never covers an answer.** It overlays the foot of the stage, so every graded play question
  keeps 64px free at the bottom (Check mode: 72px, for the button).

**Check it:** `node scripts/stg-quiz-states.mjs <outDir>` runs 12 formats through every state they have,
on the three real lesson panels (1227 × 690, 850 × 478, 814 × 611): 141 screens. Each screen must show:

- no cut-off text, no tile outside the panel and no scrollbar;
- the right strip for the state, and no answer under the strip;
- a question of at most 3 lines, with the question slot in the same place;
- no page error.

**See it:** `/preview-quiz.html` plays every format into every state, side by side, with the real strip
and band, on the real 1470 × 695 panel. Its toolbar switches the screen, the format, waiting-only and
the classic look. A panel wider than the window is scaled down as a whole, so the proportions match what
a child sees.

## 5. Frame and placement

- **The part counter** ("1 of 2") sits right after the step title, in the same pill, in LabConcepts
  and in Studio alike. It never goes in the right-hand status slot.
- **The question has a fixed slot** (Suneet 2026-11-12, the six layers). The question on a quiz, or the
  instruction on a board, sits in a slot at the top that is always 3 lines tall, with the words
  centred in it. The eye finds it in the same place on every question, every board and every part.
  - The quiz question slot is 3 × 20px × 1.375 (83px), under the "tap an answer" hint.
  - The board instruction slot is 3 × 27px (81px).
- **How to answer goes in the chip, never in the words** (Suneet 2026-11-12). Every quiz and board has
  the same chip above its question: the quiz's "tap an answer", 12px, `--lc-nudge`, centred at the
  top of the stage, gone once it is done. A board passes `how` to `ActivityFrame`; each template has
  its own (`tap a box`, `drag it into a box`, `tap a picture, then its name`, `tap every right one,
  then Check`). The instruction says only WHAT: "Which name goes with each drawing?", never "Tap a
  drawing, then tap its name." The slot starts 28px down on a board, as on a quiz, so the chip has room.
  A classroom move ("Show me with your fingers", "Point to the name") is the task, so it stays in the
  words; the chip says the tap that follows ("show it, then tap your guess").
- **At most 3 lines.** A question or instruction longer than 3 lines on the laptop panel (780 × 520) is
  an authoring error: shorten the words, never the type. Today's longest play-look question is 84
  characters and takes 2 lines. About 170 characters is the most that fits.
- **One group under the slot.** The display and the answers form one group, centred in the space that
  is left, with one gap. The answers are never pinned to the bottom.
- **Feedback** shows in the player's strip just above the band. A board never adds a second Next.
- **One main button, one place.** A Check-mode question's Check is the band's main button. It is
  bottom right, with the same pill, gradient and 14px text as Next, faded until an answer is picked.
  Next then appears in that same spot, so the child presses one place to check and then to go on.
  Check is never a second, bigger button in the stage (it used to be a 48px purple box there).

## 5b. Boards are built from the template library, not by hand

Hand-built boards drifted (Suneet 2026-11-12, "very random and not good design"): 9 text sizes, ~150
colours, drag-and-drop for everything. A board is now one of the play templates in
`client/src/components/templates/`, fed with data:

| Template | Use it when the child… | Adhyayan / Figma source |
|---|---|---|
| `ChoiceTiles` single | picks the one right picture (instant, retry, then the answer shown) | mcq-tiles · "Single Choice - image" |
| `ChoiceTiles` check | picks one, then presses Check (the band's button) | mcq-tiles + Submit |
| `ChoiceTiles` multi | picks every right one, then Check; keeps going until all are found | mcq-tiles multiSelect + selectUntilCorrect · "Multiple Choice - image" |
| `MatchLinks` | joins each picture to its name (tap, tap; the line is checked at once) | linking · "Match the following" |
| `RevealTiles` | taps each picture to find out its secret (shows, does not test) | hover / card-flip · "Hovering on Image" |
| `RoundChoice` | sorts things one at a time into boxes that collect them | pick-items rounds + bucketing's boxes |
| `RoundChoice drag` / `MatchLinks drag` | the same boards, where moving the thing IS the idea (sorting, naming) | bucketing / labelling, rebuilt on `dragCore` |
| `RunStage` + `Says` | gives an input to a machine and watches what it says (input, arrow, machine, its examples beside it) | none: our run-demo layout |

- **Tap first; drag only as a variant.** Every template works by tap. `drag` adds dragging on top
  (`useDragCore`: a 6px start, one pointer, overlap hit-test) and a tap still works, so no child is
  stuck on a trackpad. Adhyayan's drag-only bucketing and labelling are not copied.
- **The data shape is Adhyayan's.** An option is `{ id, contents: [{ type, value }], isCorrect,
  feedback }`. Pictures are `drawing` (a pack card ref), `image` or `doodle`.
- **Instant feedback and a retry, not Submit-then-check.** It is the quiz's rule, so a child sees right
  or wrong at once.
- **One row of pictures when it fits.** Up to 3 at 96px, 4 at 72px, 5-6 at 56px, more in two even rows.
  Two rows of big pictures do not fit a 478px laptop panel.
- **Check it:**
  - `node scripts/stg-template-states.mjs <outDir>` plays every template into every state (126 screens on
    three real panels, drags included): no scroll, nothing under the strip, standard sizes only, no page error;
  - `/preview-templates.html` shows them all, played in the real player.
- **A new kind of board is a new template** (with its preview cases and states), never a one-off.

## 6. Do not add what the product does not have

- **Rewards.** No stars, points, streaks or score badges, and no other reward system the platform does
  not have. Suneet: "there's no star system."
- **The quiz start card** keeps only three things: "Quiz time", the number of questions, and Start.
- **Sounds.** Add none until the product has audio assets and a decision to use them.

## 7. Never break another lesson

- **Opt-in only.** Any change to the shared quiz code must leave classic lessons byte-identical.
- **Check it:** `node scripts/stg-quiz-regression.mjs <cases.json> <outDir>`. It compares one quiz per
  lesson between the old build (a clean copy on :5245) and the new one (:5244), on first view and after
  a wrong tap. Every lesson that does not set `quizLook` must come out SAME.
  - 2026-11-12: 50 of 50 classic lessons were SAME.
