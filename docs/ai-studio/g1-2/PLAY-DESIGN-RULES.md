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

| What | Size (small screen / md and up) |
|---|---|
| Quiz question | 18 / 20 |
| Quiz answer | 14 / 16 |
| Answer letter chip | 14 |
| Picture-answer label | 14 / 16 |
| Board instruction (ActivityFrame) | 20 |
| Board button (`Choice`) | 18 |
| Story caption | 16 / 18 (compact 14 / 16), its second line 12 / 14 |
| "Quiz time" card | 36, its count 24 |

- **Never scale text.** Play-look questions and activity boards render at 1×: the fit box is switched
  off for them (`ConceptBeats.tsx`, `contentScale`). A layout that does not fit must reflow by
  wrapping or changing layout, never by shrinking or enlarging the text.
- **No fluid sizes.** Never use `clamp()` for type, and never use an in-between size such as 15, 17,
  19, 22 or 28.
- **Emoji are icons, not text**, so they may be larger.
- **Check it:**
  - `node scripts/stg-quiz-font-audit.mjs` checks the quiz question, answer and chip;
  - `node scripts/stg-fit-scale-audit.mjs` checks the Learn slides.

  Both must report every size standard at 1920×907, 1470×695 and 1194×834.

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

**Check it:** `node scripts/stg-quiz-states.mjs <outDir>` runs 10 formats through every state at two
panel sizes. Each screen must show no cut-off text, no tile outside the panel, no scrollbar and no
page error. The page `/preview-quiz.html` shows every case; add `?look=classic` to see the same cases
in the classic rows.

## 5. Frame and placement

- **The part counter** ("1 of 2") sits right after the step title, in the same pill, in LabConcepts
  and in Studio alike. It never goes in the right-hand status slot.
- **One group.** Instruction, display and answers form one centred group with one gap. The
  instruction is never pinned to the top, and the answers are never pinned to the bottom.
- **Feedback** shows in the player's strip just above the band. A board never adds a second Next.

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
