# Doodle Lesson 1 opening: interface diagnosis and screen proposal (G6-8, 8 November 2026)

This is the interface side of the opening rejection, written to sit beside G1-5's `OPENING-PROPOSAL-2026-11-08.md`. G1-5 owns the teaching sequence; this file says how each screen should look and behave. No code, JSON or art has changed for it. Nothing is pushed or deployed, and no saved progress was touched.

My 7 November report (107 screens, green gates) proved that the lesson runs. It did not prove that the opening teaches or looks right, and I should not have presented it as readiness.

Evidence, all from the safe offline server (:5187, every `/api` and outside request aborted):
- Production compared with the candidate, four panels: `/private/tmp/claude-501/-Users-suneetjagdev-class-lab--claude-worktrees-ai-studio-grade-6-8-f0910a/a810541d-1662-4851-a4d5-78c63f3fd105/scratchpad/l1walk/opening-diagnosis-compare.png`
- Production opening (storyboard, Step 1 beats, Studio), at 1440×900 and 1194×834: `.../scratchpad/l1walk/opening2/`

---

## 1. Root cause: the components that made these screens

**C1. The story art goes through the wrong component.**
- The candidate's Intro beats use `explainer.layout: "stack"` (`doodle-l1-name-check.json`, Step 1). That renders `StackSlide`:
  - the sentence on top;
  - the picture as a contained `<img>` inside a flex box on the grid;
  - padding on all sides (`StackSlide.tsx`: `px-6 pt-4 pb-3`; the visual is `maxWidth/maxHeight 100%` with `objectFit: contain`).
- Production uses `type: "story"` with `activityLayout: true` (prod `doodle-l1-two-jobs.json`, Step 1, beat 0). That renders `ImageSlide` with `preserveScene`, then `StoryCaption` (`ConceptBeats.tsx` `ImageSlide`):
  - the art fills the whole board, kept whole with `contain`;
  - a blurred copy fills the spare bands;
  - the caption is a gradient band pinned to the bottom (`StoryCaption.tsx`, ceiling at 30% of the board).
- Measured at 1440×900:
  - Production: the story frame is the whole board, 1051×683 at y 153.
  - Candidate: the board is the same size, but the sentence takes y 179–227 and the art is inset under it.
- So the candidate's "boxed art, text on top" is not a rendering bug. It is the stack component used for a story job.

**C2. Learn and Studio share one screen grammar, so the tabs carry no meaning.**
- Panels 3 and 4 of the comparison image show Intro slide 4 (Learn) and Step 6 part 3 (Studio). They are the same screen:
  - a centred purple heading;
  - one white rounded drawing card on the faint grid;
  - a caption under the card;
  - a purple "Run the picture AI" button bottom right.
- The causes in code:
  - Learn's live diagram `doodle-l1-intro-guess` puts an engine action into a LabConcepts slide. The stack reveal's label becomes the footer action button ("Run the picture AI ✨").
  - Studio's `.l1p` boards sit on the same `--lc-stage` grid ground with the same card style (`DoodleL1Puzzles.css`), inside the same `LabBoardTitleBar` and strip.
  - The only on-screen difference is which tab is highlighted.

**C3. One button style means three different things.**
- In the footer CTA slot, the same purple ✨ gradient button means "reveal the answer" in Learn ("Show the clue ✨", "Count the corners ✨"). It means "operate the AI" in Learn as well ("Run the picture AI ✨").
- In Studio the button is solid purple and means "operate the AI".
- "Next" is orange in most slides but green on Intro slide 5 (walk screen `1440x900-007`).
- From the screenshots, the CTA's right edge moves by about 12px between LabConcepts (about 1035) and Studio (about 1023). This still needs measuring.
- The upshot: a Learn reveal looks like a task, so Learn feels like Studio, and Studio's real engine action looks like a Learn reveal.

**C4. The Learn reveal turns teaching into tap-to-answer.**
- A stack reveal asks a question in the line ("Do you find a pointy corner?") and answers it in a band after a footer tap.
- On circle and triangle, which Grade 1 children already know, that is a quiz with the answer attached, not teaching. This is G1-5's content call; the interface made it the default shape.

**C5. Process.** My walk probes checked placement (clipped, off-screen, transparent, overlapping). They had no check on screen role or teaching. That gap is why "0 layout issues" was reported while the opening failed.

Not caused by this pass:
- **The `StackSlide` working-tree change** (the sentence moved above the visual) was already in the uncommitted baseline before my 7 November pass. It is in `scratchpad/candidate-uncommitted-baseline.patch`, and I never edited this checkout's `StackSlide.tsx`. Only `doodle-l1-name-check` uses `layout: "stack"` (grep of `client/src/data/projects/*.json`), so in practice it affects Lesson 1 only. Keep it: it is the required top-down order.
- **The `ImageSlide` `placement === "above"` branch** is also from the baseline. The default path and `StoryCaption.tsx` are unchanged (`git diff`), and the schema only allows `"bottom" | "top"` (`schema.ts:1618`), so nothing can reach that branch. Delete it before any commit.

---

## 2. One visual system for four screen roles

| Role | Surface | Heading | Visual | Main action (footer, right, same place every time) |
|---|---|---|---|---|
| **Story** | Full-bleed art, no grid, no card | None on the board (the step title stays in the title bar) | `ImageSlide` + bottom `StoryCaption`: one line, 8 words or fewer | **Next** (orange). Concy's `say` sits in the footer bubble |
| **Learn** | LabConcepts grid, no machine | 24px heading + one 18px line, top | ONE coded diagram that fills the rest | **Next** only. A reveal is a quiet in-board "Show me" pill under the diagram, held by the teacher. Next waits for it |
| **Studio** | Booth: a warm workbench ground (not the grid), plus a machine bar along the top that shows the picture AI's box and its six named cards | "Part N of M" + heading | The child's drawing, and after a run the AI's result **beside it in a row** | **▶ Run the picture AI** (solid purple, used only in Studio) or **Save** (green). Feedback strip above the footer |
| **Quiz** | Existing purple `AssessmentIntro`, then native questions | — | — | Check |

The rules that hold the system together:
- **Purple ▶ means only "the engine runs now", and only in Studio.** Learn never has a Run button. When the AI's answer appears in Learn, it comes from the teacher's "Show me", already computed, so the child is watching.
- **Studio always shows the AI's six cards.** After a run, the matched card lights up in the machine bar. That makes Studio "the machine" at a glance, and every run shows the method Learn taught: most alike card → copy its name.
- **A comparison is a row, never a page split.** It goes child | AI, with the same card sizes.
- **One Next colour.** Green is only for save or finish.
- **One footer.** The CTA's right edge and height are identical in LabConcepts and Studio, so switching tabs never moves the button.

---

## 3. Screen by screen, following G1-5's sequence

**Step 1 · Intro, 3 Story screens** (G1-5's captions)
- **1a, 1b, 1c:** `type: "story"`, `activityLayout: true`, `captionPlacement: "bottom"`.
  - The art fills the board, whole, with a blurred backdrop band.
  - The caption is one line in the bottom gradient.
  - Concy's line is in the footer bubble; Next is bottom right.
- The board has no heading, no reveal and no AI.
- Geometry to measure after the JSON lands, at both sizes, inferred from production:
  - at 1440 the art is about 1051×591, with bands of about 46px top and bottom;
  - at 1194 it is about 814×458, with bands of about 80px.
- Pass criteria:
  - the caption covers 8px of art or less;
  - her drawing (`l1-guest-beside-cards`) stays fully above the band.
- Interface cost: none. The existing renderer, as in production.

**Step 2 · Learn, 5 screens** (G1-5's worked example)
- **2.1 You use a rule:** heading and line on top; `l1n-person-rule.svg` fills the board. Next.
- **2.2 The picture AI has no rule:** live `doodle-l1-cards:names`, the six cards as one even grid. Next.
- **2.3 Watch the picture AI:**
  - live `doodle-l1-match:l1n-guest-triangle` before the reveal: the new drawing beside the six cards, no highlight.
  - The "Show me" pill lights card 5 and shows the band "Card 5 … Triangle". Then Next unlocks.
  - The pill never says "Run".
- **2.4 Two ways, same name:** live `doodle-l1-two-ways` as a row (person | AI). Next.
- **2.5 Your turn:** the same layout as 2.3 with `l1n-intro-circle`. The child points first, then "Show me" lights card 2.
- Interface cost: move the stack reveal out of the footer CTA into an in-board pill, and keep Next locked until the reveal. That is about 30 lines in `ConceptBeats`/`StackSlide`, on the stack path only, so Lesson 1 only.

**Step 3 · Unplugged:** no interface change.

**Step 4 · Studio "You and the picture AI"** (id `be-the-namer` kept)
- The booth surface and machine bar appear for the first time. The tab change should be visible from across the room.
- For each drawing, as parts on the step track:
  1. **You name it:** Circle, Triangle or Not sure, plus a clue mark (the existing board). Save.
  2. **▶ Run the picture AI:** `runPrepared`. Card 2 or card 5 lights in the machine bar, and the AI's name appears.
  3. **A result row:** "You: Not sure (flat side)" | "Picture AI: Circle (card 2)".
- **My recommendation to cut repetition, which Suneet already flagged:**
  - On the circle and the triangle, the row shows Same or Different as computed state, with no tap.
  - Only on her drawing does the child say Same or Different. That is the split this lesson is about.
  - Three drawings × four taps would be 12 near-identical actions.
- All three results are real: namer-circle → Circle (card 2), namer-triangle → Triangle (card 5), her drawing → Circle (card 2). They come from G1-5's 8 November probe, and the truth tests will assert them again.

---

## 4. Costs and data safety of the Studio work
- **The Step 4 run phase** is feasible.
  - It reuses `runPrepared`, `Matched`/`Duo` and the existing feedback strip.
  - About 60–80 lines in `NamerOne`.
  - Optional `run?: L1Run` and `observed?: "same" | "different"` on `NamerEvidence`.
  - One `noteLine` line. `recordView` already lists `e.run`.
  - One new truth test, plus updates to the walk.
  - Backward-compatible: old namer records still read, and Step 10's `earlierName` is unaffected. Task ids are kept.
- **The booth surface and machine bar:**
  - CSS scoped to `.l1p-host`, so no other lesson changes;
  - a small machine-bar component built from the existing `doodle-l1-cards` renderer, with matched-card highlighting;
  - about 100 lines.
- **Knock-on effect for G1-5 to decide:** once Step 4 runs the AI, Step 6 ("Check one guess": predict → run → fits) repeats it. Recast Step 6 or cut it before I build, or the repetition just moves.
- **Gates when built:** typecheck, build, `validate:lessons`, client and API tests, and the offline walk at 3 sizes. The walk adds two new probes:
  - no `.l1p` board on the grid ground;
  - no Run button inside LabConcepts.
- I will screenshot every opening screen for Suneet before saying anything works.

## 5. Confidence
- **Verified:**
  - the component paths (`StackSlide.tsx`, `ConceptBeats.tsx` `ImageSlide`, `StoryCaption.tsx`);
  - the board geometry measured at 1440 and 1194;
  - production's rendering on the offline server;
  - that the baseline patch contains the StackSlide and "above" changes;
  - that only `doodle-l1-name-check` uses `layout: "stack"`;
  - the schema's caption enum.
- **Inferred:** the caption overlap per size (from production's geometry, not measured on the new JSON), and the line-count costs.
- **Guessing, needs Suneet:**
  - whether a booth-style Studio reads as "now I work the AI" to a Grade 1 child;
  - whether a Same/Different tap only on her drawing is enough.
