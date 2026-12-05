# AI02 examples brief: pass 2, real drawings and real answers

The learning pass is approved (Suneet merged its PR). This pass replaces each deck's
**"Placeholder: ... chosen in the examples pass"** items with **real drawings and real picture-AI answers**.
`DECK-BRIEF.md` still applies in full: the slide carries the teaching, the notes carry only the teacher's moves.

Adapted from the benchmark's examples brief (`docs/ai-studio/g1-2/teach-the-machine-decks/EXAMPLES-BRIEF.md`); every
rule there was a critique finding. The scripts it names are replaced by these tools:
- `studio_probe_ai`: what the AI says, and the example it was most like;
- `studio_draw`: the `<svg>` of a real drawing;
- `studio_pin_example` / `studio_check_examples`: lock an answer to its slide, and check it again.

## Rules

1. **Real drawings only.** Every drawing shown as an example, a test drawing or a visitor drawing is a real pack card,
   drawn with `studio_draw` (it carries `data-drawing="pack/card"`). `studio_probe_ai {list: true}` lists the packs.
   Never hand-draw an SVG that stands for a drawing the AI was tested on.
2. **Every AI answer printed on a slide is a real run, and it is pinned.** For each one, call `studio_pin_example`
   with the slide id, the drawing, the AI (and `rename` for the Go/Stop machine), and `expect` = the answer the slide
   prints. It refuses a wrong expectation and a near tie, and returns a short `TEACHER-ONLY:` line: put it in that
   slide's notes. Publishing re-runs every pin.
3. **No near ties.** A pin needs a gap of at least 0.05 between the two names. Never use an in-between drawing as a
   predict item. Known: the pointing-left triangle is a near tie on both prepared AIs; the upside-down one is not.
4. **Answer chips are neutral.** Every AI answer and example name uses ONE plain style: `color:#1E2A44;
   background:#FFFDF8` (answers, with `border:4px solid #3B4A6B`) or `#F6E7D2` (example name tags). **Never color a
   name** blue or peach: the fits / does-not-fit signs use those colors, and matching them gives the answer away.
   The N01 learning deck colors Go blue and Stop peach: fix that here.
5. **Readable drawings.** At least about 180px (`studio_draw` size 180 or more), stroke about 5px on screen. A small
   thumbnail is fine only beside a big copy.
6. **The child's own work stays the child's.** Slots for a child's drawings, examples, Tricky List entries or results
   are never filled with invented work. Label them ("your drawing", "your entry"). A model for the teacher is a real
   prepared example marked "our example". Remove the placeholder footer once nothing on the slide is a placeholder.
7. **Teaching pictures stay teaching pictures.** Diagrams that are not AI results (the rule card, arrows, the picture
   box) may stay; the notes say they are teaching pictures.
8. **Visitors are never named on slides** ("a visitor", "a classmate"). Pack ids appear only in TEACHER-ONLY lines.
9. **Which AI.** Default `doodle-l1-teacher`: 3 circles and 3 triangles, the AI N01 shows. N01's Go/Stop machine is
   that AI with `rename: {"circle": "Go", "triangle": "Stop"}`; after the swap, `{"circle": "Stop", "triangle": "Go"}`.
   From N02 the AI is the child's own, so its answers are the child's results (rule 6), not pins.
10. **A taught drawing is not a test.** `studio_pin_example` marks `taughtDrawing` when the AI was taught that exact
    drawing: it just repeats the name it was given. Use one only to teach exactly that (N03), never as "a new drawing".

## Process

1. `studio_start_here`, then read this brief and `DECK-BRIEF.md`. Read Suneet's comments on the learning-pass PR
   (`studio_get_feedback`) and the open P2 findings in the last critique: fix them in this pass too.
2. List every placeholder in the deck. For each, choose the real drawing that best teaches the slide's idea:
   `studio_probe_ai`, then `studio_pin_example`, then `studio_draw` into the slide (`studio_write_slides`).
3. `studio_check_deck`, `studio_check_examples`, `studio_preview_deck` (read `all-slides.jpg`).
4. A fresh critic checks rules 1-10 slide by slide, and that every printed answer has a pin. Record it; fix until it
   passes.
5. `studio_publish_for_review`. In the notes: a table of slide | what is shown | drawing | answer | via example | gap;
   the placeholders you kept and why (child's own work, or no truthful example exists); anything you think is wrong.
