# Teach the Machine (Grades 1–2) — findings and fix plan

Written 2026-09-16, after **playing all ten lessons end to end in the real
workspace** as a child would: drawing with a pointer, training on my own eight
drawings, judging each guess, and carrying state from Lesson 1 through to
Lesson 10. Four static audits (learning design, skill progression, content,
pacing) ran first; everything below is either confirmed by play or found by it.

Playing changed the picture. Three things the audits ranked as serious turned
out to be fine in practice, and three blockers only appeared once a real child's
hands were on it.

---

## What is genuinely good, and must not be broken by any fix

Verified by playing, not by reading:

- **The classifier is real and the lessons tell the truth about it.** Trained on
  eight drawings I made with a mouse, it read a point-down triangle as **Circle**
  (Lesson 4's entire premise), a cloud as **Circle** and a zigzag as **Triangle**
  (Lesson 6's entire premise). Nothing is faked or scripted.
- **State carries correctly across ten lessons.** The plan I built in Lesson 7
  appeared in Lesson 10's brief; the evidence card I wrote in Lesson 3 appeared
  on Lesson 9's exhibit page. The append-only ledger and fold work.
- **"No changes were needed. That is real work too."** Lesson 5 genuinely
  accepts a clean audit as a correct outcome.
- **The human check is the authority.** Nothing reaches a world without a person
  confirming it, exactly as the curriculum requires.

---

## P0 — blocks a child from finishing the module

### P0.1 Lesson 7's build step cannot be completed as laid out
**Found by playing.** The BlockLab column is 536px wide with the step rail open.
The `when a checked drawing is ⭕ Circle` block is **388px wide on its own**, and
the tap tray occupies that same column. A dragged block lands at x=532 — at the
edge of a 536px canvas. I could not assemble three connected blocks.

Collapsing the step rail widens the column to **859px** and makes it workable.
Nothing tells the child or the teacher to do that.

Because Lessons 8, 9 and 10 all run the program built here, **the whole back half
of the module is gated on a step that does not fit on screen.**

**FIXED, and my first attempt was wrong.** I began by collapsing the step rail
by default, which Suneet correctly called another layer. The shipped answer was
already there: **World Cup Shootout and Hawkeye put the STAGE in the right rail**
and let BlockLab own the whole centre, with the step list in the dots dropdown.
Those lessons carry no `focusMode`, no `stageInPanel`, no `railCollapsible` —
just `sidebarMode: "stepFocus"` — and `SproutSidebar` has an explicit branch that
renders their stage in the rail.

The doodle world lessons had opted out of all of it. The fix was to join the
pattern: add a `world` branch to `SproutSidebar` alongside `archery` and
`shootout`, and drop the three flags from L7–L10. Two things made this look
harder than it was — `WorldStage` demanded a `running` prop (it only labels one
pill and clears listening, which `reset()` already does, so it is now optional),
and `LessonSidebar` keeps a hand-maintained copy of the stage union that had
never had `"world"` added to it.

| viewport | BlockLab before | after |
|---|---|---|
| 1280 × 800 | 536px | **900px** |
| 1024 × 768 | 443px | 554px |

### P0.2 Lesson 2 marks the attentive child wrong
**Found by the audit, confirmed by playing.** The sequence is:

1. Widget: *"Is the learner taught yet? 💤 Not taught. Knows nothing yet."* with a
   **⚡ Teach** button the child must press to continue.
2. Child presses it. Widget changes to *"🧠 Taught. Ready to guess."*
3. Next beat asks *"Did we teach it yet?"*
4. Child answers **"Yes, it is trained"** — what they just did and just read.
5. ❌ Wrong. The entire explanation is **"👆 The answer is highlighted above 👆"**.

**FIXED.** Re-stemmed to *"Before you pressed Teach, was the learner taught?"*,
options rewritten to name what each claims, and given the `reveal` it never had.
A wrong answer now reads: *"Saving a card and teaching the learner are two
different actions. The cards sat in the trays doing nothing until you pressed
Teach."* Verified in the browser.

### P0.3 The locked step button names a blocker that does not exist
**Found by playing.** On Lesson 1's prediction demo, Lesson 3's evidence card and
Lesson 4's probe step, the disabled continue button reads **"🔒 Finish the
drawing first"** when there is no drawing to make. In Lesson 4 the real blocker
was *"you have run 1 of 2 tests"*.

**FIXED.** The message is derived from the stage MODE rather than one string per
stageType. All 21 doodle/world stage tasks are covered, so nothing falls through
to the generic wording.

---

### P0.4 The copy narrates who is in the room — FIXED
**Raised by Suneet.** These are live 1:3 classes with the teacher present, so
on-screen text that assigns roles to people is redundant at best and wrong at
worst: the guest may be another child, a parent at home, or a visitor.

Removed from child-facing copy: *"Your teacher is the guest today"*, *"Your
teacher will review it"*, *"Teacher's example"* (the demo tray's own badge),
*"people made this before our class"* ×3, and *"Private draft → teacher review →
approved"*. The text now names the WORK — "a guest tried your idea", "a grown-up
checks it first", "made before you started" — and leaves the room to the room.
Teacher notes still say "teacher"; those are addressed to the teacher.

One grammar bug fell out of the same sweep: *"These drawings show it our two
groups"* in Lesson 1.

## P1 — the assessment — REBUILT

### P1.1 The assessment instrument is not one
44 of 45 questions are two-option, and a wrong tap immediately reveals the answer
and unlocks the next question. A random tapper passes a three-question exit check
**one time in eight**. All 45 sit at `recognize` level; none ask the child to
apply or reason, while the module's stated skills are all doing-skills.

**DONE.** Every one of the 45 questions now offers 3 options, so the retry path
exists; 14 are `apply` level where there were none.

### P1.2 No exit question explains itself
**0 of 30** checkpoint items carry a `reveal`. The schema's own comment calls the
fallback *"a POINTER, not a reason, at the one moment the child has proved they
need the reason."* I saw exactly that in Lesson 2.

**DONE.** All 45 questions carry a written reason, including all 30 exit items.

### P1.3 Five concepts are never assessed, six items are mis-tagged
`predict-then-run`, `human-approval-gate`, `approved-before-shared`,
`finish-what-matters` and `behaviour-not-person` have no question anywhere. Six
existing items do test them but are attributed to other concepts, so mastery
reporting credits the wrong thing.

**DONE.** 18 of 18 concepts are assessed. The four dead slots paid for it.

### P1.4 Six questions are answered verbatim by the slide before them
**DONE.** Seven questions got a new scenario, not new wording.

---

## P2 — the child is asked to use what they were never told

Confirmed on screen while playing:

| Thing | First required | First explained |
|---|---|---|
| **🚫 Neither group** button | Lesson 2 | Lesson 6 |
| **"Closest memory"** panel, the one element that explains every answer | Lesson 2 | never |
| **"checked signal"**, the title concept of L7/L8/L10 | Lesson 6 | never |
| **"limit"** (L9's exit check asks the child to name one) | Lesson 6 | never |
| **"supported"**, **"version"**, **"audit"** | L4–L6 | never |

**PARTLY FIXED.** Lesson 2 now names the **closest-memory card** (at k=1 that card
IS the reason for the answer, and it was unnamed in all ten lessons and all three
decks) and all **three judgment buttons**, each with a diagram. Lesson 6 still
owns the outside-group case, which is genuinely new there.

**NOW FIXED TOO.** Six terms are explained in the lesson where the child first
meets them: **exhibit** (L1), **version** (L4), **audit** (L5), **limit** and
**checked signal** (L6), **trace** (L8). Two adult words are gone from child copy
entirely — *"supported"* became "your two shapes", and L9's *"portfolio page"*
became "exhibit page", which is what every other beat already called it.

*"signal"* had been used for two different things with neither defined — the two
SHAPES in Lesson 2 and a human-confirmed guess from Lesson 6. Lesson 2 now says
"shapes", so the word has one meaning, defined where it starts.

`pnpm check:doodlevocab` gates all of it and runs inside `validate:lessons`.

---

## P3 — pacing and the live classroom — MOSTLY DONE

- **Six of ten lessons** fall below the 45–60% hands-on bar. **Lesson 1 is at 20%
  and has no `practice` step at all** — its one board task is a teacher-seeded
  demo, so on day one the child never makes anything of their own.
- **Six tasks, 44 minutes of module time**, need the teacher to serve one child
  while the other two wait. Two of them have no `teacherNote` saying who the
  guest is.
- **Lesson 10 is 26 of 45 minutes hint-free**, including a 10-minute step whose
  instruction says *"No hints today"* to the child rather than to the teacher.
- Every lesson ends with two passive beats; three lessons spend five minutes on
  them, at minute 42, with six-year-olds.

*Fix:* convert Lesson 1's `maker-brief` to a real `doodle` stage; split Lesson
5's 12-minute audit and Lesson 10's `maker-microphone`; move "No hints today"
into the teacher note; write the child-to-child rotation into all six guest steps.

---

## P4 — the capstone does not assess the module

Lesson 10 exercises Lessons 7–9 thoroughly and Lessons 2–5 not at all. **No
drawing, labelling or training happens in it.** The module is called Teach the
Machine and its assessment never asks the child to teach the machine.

*Fix (needs your decision):* replace one of Lesson 10's two block-editing steps
with a six-minute *"teach it one more example and retest"* step. That exercises
`teaching-example`, `saving-vs-teaching` and `new-test` in one move and gives the
capstone a real before/after. This changes what the capstone is, so I have not
done it.

---

## P5 — smaller, confirmed while playing

**FIXED in this pass:** the five controls named "Next" (each now has a distinct
accessible name); Lesson 6's instruction asking for three drawings at once when
the board asks for one; Lesson 9's exhibit count, which read as the child's whole
record but counts one model version; and a Lesson 5 gate bug found by playing —
the audit step's gate counted the raw ledger including retests while its own
counter counted the folded model excluding them, so the step could pass while the
screen still said "0 of 2".


- **Five different controls named "Next"** are on screen at once. This is also
  why my first automated walker kept clicking the wrong one.
- The story deck **auto-advances and has a Next button**; taps race the timer.
- **Lesson 9's exhibit says "Matched 3 of 3 in this set"** — it counts only the
  current model version, so it hides Lessons 2–4's testing, which is most of the
  child's work.
- **Lesson 6 asks for three drawings in one sentence** and the prompt never
  changes between them.
- Finished doodle lessons still show **"Completed 0"** on the Projects page.
- **Guest attribution is modelled but never written.** The teacher's drawings in
  L8–L10 are recorded as the child's own and inflate their exhibit count.

---

## Order of work

1. **P0.1** BlockLab width — unblocks the back half of the module.
2. **P0.2, P0.3** the two wrong-answer/wrong-message defects.
3. **P2** vocabulary and use-before-teach — cheapest real learning gain.
4. **P1** the assessment rebuild.
5. **P3** pacing and the live-class rotation.
6. **P4** the capstone, on your call.

Already fixed and verified by playing: the Lesson 10 brief now records the plan
the child chooses (the repair step read back my new plan, not Lesson 7's stale
one); the fabricated-plan fallback is gone; the code check now compares the
traced mapping against the plan; Lesson 9 passes `eval-lesson` again.


---

## Where it stands (2026-09-16, after the fix passes)

**Done:** the art and its delivery · 95 coded diagrams with a layout gate ·
teacher keys 10/10 and the gate that was blind to them · 5 missing concepts ·
the difficulty curve · the capstone plan bugs · the stage-in-rail integration ·
classroom narration in the copy · the Lesson 2 contradiction · the lock message ·
the five controls called "Next" · the vocabulary (6 terms defined, 2 adult words
removed) · **the assessment rebuild** · Lesson 1's first hands-on step ·
Lesson 9's board time and peak · the story deck that looped for ever · guest
attribution · child-to-child guest rotations · hints on the long open steps.

**Five gates now guard it:** `check:diagrams`, `check:doodleart`,
`check:doodlevocab`, `check:doodleassess`, and the teacher-key and tile checks,
all inside `validate:lessons`.

**Still open, and why:**

1. **Six lessons sit below the 45% hands-on bar** (L1 36%, L3 38%, L5 27%,
   L6 33%, L9 33%, L10 40%). Each remaining gap is a deliberate shape rather
   than an oversight: L5 runs learn → practise on a spare → rule → audit your
   own, which is the right order and costs teach minutes; L10 is a presentation
   lesson. Moving these further means changing what the lessons ARE.
2. **The capstone still skips the first half of the module.** Lesson 10 never
   asks the child to teach the machine. Fixing it means replacing one of its two
   block-editing steps with a short teach-and-retest. That changes what the
   capstone is, so it is Suneet's call.
3. **Lessons 1 and 2 have no `hard` step.** Deliberate: they are first contact.

---

## The screen pass (2026-09-16) — measured against the Grades 3–5 module

Suneet: *"the lab/studio in grade 3-5 AI studio module … is more cleaner then
the work you've done in studio."* So the next pass compared Teach the Machine
against `blip-l1…l5` by **picture**, one per step, with a new tool
(`scripts/screenwalk.mjs`, `pnpm playtest:screens`). It saves the teaching
screen and the work screen for every step and asserts that no visible text is
cut off by its own box.

That assertion is the point. `validate:lessons` proves the contract,
`doodle-beatwalk` proves a figure mounted, `diagram-layout-check` measures the
boxes inside a figure — and all three were green while half the right rail was
unreadable. Nothing that reads the DOM can see a screen.

**What the comparison actually showed, with numbers:**

| | Grades 3–5 (blip) | Teach the Machine, before |
|---|---|---|
| step titles | avg 12.5 chars, max 23 | avg 25, max 42 — **41 of 84 truncated** |
| step named twice (rail vs panel heading) | 0 of 59 | **66 of 84** |
| the work surface | one composed card, fills the panel | pad + button + a grey count, ~60% empty |

**Fixed, each verified on the rendered screen:**

- **41 truncated step titles** → all 84 ≤ 23 chars. `doodle-title-check.mjs`.
- **66 steps with two names** → `theory.title` = `task.title` everywhere; the
  same gate fails on a heading that disagrees with its step. The vocabulary
  gate could not see `theory.title` at all, which is how "Make your portfolio
  page" survived the vocabulary pass as Lesson 9's heading; it reads it now.
- **The child's own first block did not fit the workspace.** `when a checked
  drawing is [Circle]` rendered 388px wide on one row; a Teach the Machine step
  leaves BlockLab a 900px column, of which the always-open palette takes 527.
  Two rows: block 270, palette 305, workspace 491. The step-open view reset also
  never ran on a tab switch, and placed the block under the floating toolbar.
- **The test bench** (L1, L3 ×6, L4, L6 — the most repeated surface in the
  module) now shows its tries as places that fill in, and what the learner
  remembers, instead of a grey "Tests so far: 0 of 4". Pad 190 → 240.
- **L5's way out** was under the Tips strip; pinned.
- **L7–L10's rail** went blank below the check card; it shows the plan the child
  wrote in Lesson 7 — which `getResult` already marks the code check against.
- The 📖 detached from headings that wrapped; the L8 trace drew two pointers;
  refusals named no way back; the bench said "Supported:" after the vocabulary
  pass removed that word from every lesson.

**Found and NOT fixed, deliberately:** 69 task titles across the rest of the
catalogue also truncate (superhero-comic 11, bridge-builder 9, hero-comic-studio
7, comic-origin 6, coord-city-g6 6, world-cup-penalties 5 …). Re-titling other
people's shipped lessons is a separate decision, so `doodle-title-check.mjs` is
scoped to this module.

---

## The guest, resolved (2026-09-16)

`docs/teach-the-machine-fix-plan.md` flagged this as P2 at the start: *"Paid
classes are live, 1 teacher : ~3 kids on separate devices. A peer cannot draw on
the maker's pad."* The module was then authored with a guest in it anyway — four
practice steps, 36 minutes, all requiring a second body at the child's device,
and teacher notes instructing "child to child over shared screen", which the
platform cannot do (there is no cross-student drawing transfer).

**Resolved by splitting the guest steps by what they actually need:**

| Need | Answer |
|---|---|
| a guest **draws** (L8 ×2, L9, L10) | the `doodle-visitor` pack — drawings genuinely made by someone else |
| a guest **listens** (L1 `show-a-guest`, L6 `explain-the-limit`) | the teacher and the other children, over the call. Real audience, works today |

The rejected option was "the teacher dictates and the child draws". It is still
the child's hand, which is the exact thing those steps exist to get away from.

**The pack is honest difficulty, proved on the real engine before any UI:**

```
vis-circle-1     drawn as circle    → learner says circle    matched
vis-triangle-1   drawn as triangle  → learner says circle    MISSED
vis-cloud-1      drawn as neither   → learner says triangle  (a person must judge)
(control) the child's own upright triangle → triangle
```

One works, one fails (embed() normalises size and position away but NOT
rotation), one has no right answer. `WorldConfig.visitorPack` turns the sheet on;
picking a card records the trial as the guest's, not the child's.

**Still open:** platform-wide teacher-driven navigation — see
`docs/teacher-driven-navigation-brief.md`. The room has no slide sync at all
today, which is a bigger lever on "can a teacher deliver this" than anything in
this file.

---

## Known gaps left open, deliberately (2026-09-16)

**Five concepts have no `concept-facets.json` entry** — `approved-before-shared`,
`behaviour-not-person`, `finish-what-matters`, `human-approval-gate`,
`predict-then-run`. Nothing breaks: facets feed only `eval-lesson`'s optional
coverage/variety report and the concept panel body, never `validate:lessons` or
the client. The effect is that those five are invisible to that report.

Not filled in at the end of this branch on purpose. `eval-lesson.mjs:213` FAILS
when a `core: true` facet of a lesson's headline concept is not taught, and
these concepts appear across several lessons with different facets —
`predict-then-run` in L1, L4 and L10; `human-approval-gate` in L6 and L7;
`approved-before-shared` in L9 and L10. A core facet added for one lesson has to
be satisfied in all of them, so a guess here reddens CI on lessons nobody was
editing. Worth doing as its own pass, with `eval-lesson` run per lesson after
each entry.

**The workspace chunk grew 48 KB gzipped (+8.9%).** Measured, not estimated:
prod `ad535f78` builds `ProjectWorkspacePage` at 2,182,164 B (gzip 612.63 kB);
this branch at 2,376,859 B (gzip 660.62 kB). Cause: `ConceptBeats.tsx` statically
imports the doodle diagrams and interactions, and `ProjectWorkspacePage` the
doodle stage, so every child downloads them when entering ANY lesson. The
per-lesson chunks are correctly lazy (11-17 KB each). Making the diagram registry
lazy means changing the lookup for every lesson in a 3.4k-line shared file; not
worth doing at the end of a content branch for 8%, but it is the obvious next
performance win and now has a real number attached.

**`validate:lessons` went from 3 steps to 9**, so every future PR — including
ones that never touch this module — must satisfy the doodle vocabulary, title,
pacing and assessment gates. That is deliberate (they catch real defects) but it
is a velocity cost on other people's work, and it is the reason to keep those
gates fast and scoped.
