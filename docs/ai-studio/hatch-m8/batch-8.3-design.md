# Batch 8.3 design: L2 and L3 as developer-only simulation previews

Written 2026-10-14, before code. Scope source: `step-by-step.md` Part B (M8
L2 "Say What You Need", M8 L3 "Give It Context") and Part D row 8.3.

**Same contract as L1 (batch 8.1):**
- `status: "draft"`, `preview: "simulation"`, and in no module;
- every buddy reply is the practice machine's, badged SIMULATION;
- nothing counts as completion, XP, a reward or a recap claim;
- no paid call.

The reference lesson is L1 at `dee21588`, which passed Codex's play review.
**Not learner-ready.**

L4 is NOT in this batch. It waits for D9 (who reviews submitted work, and
where), which only Suneet decides.

## Confidence block

**Verified (source):**
- The card route accepts `criteria` (`CRITERIA` in `api/_buddy/content.ts`),
  `jobTemplate`, job wording and `sentenceIds`.
- A save mints a new revision only when the fingerprint changes
  (`buddy_save_card`, migration 022).
- The fact kinds are fixed by a DB check constraint: `note`, `check`,
  `test-run`, `case`, `observation` (`022_buddy.sql`).
- The practice machine receives the whole prompt, and the card's
  `jobInTheChildsWords` is inside it (`template.ts:55`).

**Inferred:**
- Rolling back means saving the older revision's content as a NEW revision.
  This works because "unchanged" is judged only against the latest revision.
  The board's test will prove it.

**Guessing:** none.

## Decisions

1. **One file per lesson's boards.** The L2 and L3 boards live in
   `BuddyBoardsL2.tsx` and `BuddyBoardsL3.tsx`. The shared frame, bubble,
   badge and preview strip move to `buddyParts.tsx`. `BuddyStage.tsx` (about
   550 lines) stays the L1 file plus the board map.
2. **The practice machine follows card wording that decides behaviour.**
   - Today `simulatedReply` reads only the job template. L2's "Two Asks That
     Clash" needs each of the three displayed fixes to behave differently.
   - The fake now also reads `jobInTheChildsWords` from the prompt it was
     given. Wording asking for several questions ("five questions", "lots of
     questions") produces several questions; everything else is unchanged.
   - It stays SIMULATION, deterministic and drift-tested. The route's request
     shape does not change, and no real model is involved.
3. **Prepared replies are generated, never written.**
   - R4, R5, R6 and R6a-c (L2), and R7 and R7a-c (L3), come from the fake
     provider on the 8.0 practice cards, through one generator
     (`scripts/buddy-sim-fixtures.ts`), into `voice-l2-sim.json` and
     `voice-l3-sim.json`.
   - Each reply carries keys computed from the reply itself (one question?
     on topic? which notes did it use?), so the child's judgement is checked
     against what the reply does.
4. **Owned-board judgments stay on the device in the preview.**
   - Card revisions and conversations use the real routes, as L1's Meet My
     Buddy does.
   - L2's per-criterion judgments and L3's supplied-versus-added markings
     have no server fact kind, and adding one needs a migration (024). They
     are therefore kept on the device, like the practice-board picks.
   - **Gap:** migration 024 (an expand-only addition of two fact kinds) comes
     before L2 or L3 can complete live. It is tracked here and is not part of
     8.3.
5. **L2 "Sharpen My Buddy" (owned):**
   - If the child has no card yet, L2 offers to build one first (the M7
     recovery pattern).
   - The child picks a job and up to 60 characters of wording, plus two
     success criteria, and saves them as a new revision.
   - They test a new wording of the learner's request in a fresh conversation.
   - For each criterion they judge met, not met or not observable, quoting
     the sentence that shows it ("nothing to quote" is valid for not met).
   - They give one fixed reason for the change.
   - If a criterion is not met, **rolling back to the previous revision is
     offered**, as a new revision with the old content.
   - It never completes in simulation.
6. **L3 boards:**
   - **Pack the Notes** (owned): tick at least 3 of the packet's sentences,
     each with a fixed reason. A tag-marked off-topic pick must be explained
     or removed. Saved as the notes revision.
   - **In the Notes or Not?** (owned): one question the notes cover and one
     they don't, on the child's own revision. Mark what the reply took from
     the notes versus what it added. "Nothing added" and "refused" are valid
     outcomes.
   - **Two Notes Disagree** (prepared): R7 on `plants-conflict` (planted S5B).
     Compare with the trusted excerpt (S5's reference). Keep A, keep B or
     remove both, each with its own reply (R7a-c), plus an audit-note choice.
7. **Art.** Painted story stills come after each lesson's flow is built and
   played, using the M7/M8 pipeline, inside the approved Module 8 art budget
   ($4.00, of which $0.75 has been spent). Every image is viewed against its
   words.

## Verification plan

For each lesson:
- the playtest at 1366×768 and 1180×820: every story slide and beat, every
  board with wrong answers first, reloads, the teaching-to-board handoff
  (same claims shown and checked), the recap with nothing claimed, and
  measured SVG overflow;
- the gates: `validate:lessons` with the lesson in the simulation-previews
  quality cohort, typecheck, API and client tests, and the build;
- a contact-sheet review by eye, then a Codex review request.

## L2 "Say What You Need": built and played (2026-10-15)

**What exists:**
- `client/src/data/projects/voice-l2-say-what.json`: 9 steps, 42 minutes.
  1. Draw Something? (unplugged)
  2. Learner, Topic, Action (4 beats)
  3. **Vague or Clear?** (prepared board)
  4. Crew Check (Q1-3)
  5. **Two Asks That Clash** (prepared board, the debug step)
  6. Same Start, Fair Test (3 beats)
  7. **Sharpen My Buddy** (owned board, real routes)
  8. Ready to Explain (Q4-8)
  9. A recap that reads the server and the device and claims nothing.
- Story slides `voice-l2-say-what-slides.ts`, with 4 paintings (one repainted:
  the first version mixed Juno's hair with Bo's jacket).
- 13 coded teaching pictures (`VoiceDiagramsL2.tsx`).
- The boards (`BuddyBoardsL2.tsx`) and the shared board pieces
  (`buddyParts.tsx`, moved unchanged from L1's file).
- L2 is in `SIMULATION_PREVIEW_LESSONS`, so it is enrolled in all five
  quality gates.
- Art spend: $1.50 of the $4.00 Module 8 budget.

**Found by playing it, and fixed:**
- **Retry bug.** On Sharpen My Buddy, "Try again" after a failed test
  dropped the reply it got. A retry now records its reply exactly like a
  first try.
- **Picture gave the task away.** Beat 1 of the paper step showed card 2,
  which the teacher holds back. Beat 1 now shows only card 1
  (`voice-l2-draw-card-1`).
- **Measurement error in the harness.** It used `getBBox()`, which ignores a
  parent transform, so a translated label falsely read as off-canvas. It now
  measures on-screen boxes. A negative control flagged a deliberately
  over-long line at 10-199 on a 100-wide canvas, and the translated label
  read 25-81 (fits).
- **Validator blind spot.** It could not see a registry whose name contains a
  digit (`VOICE_L2_DIAGRAMS`), so L2's pictures read as missing. The pattern
  now allows digits.
- **Pacing gate.** L2 was 43% hands-on. Vague or Clear? (rewrite, two
  checks, four quoted judgments) now has 7 minutes and Learner, Topic, Action
  has 4. These are estimates until a timed pilot.

**Played:** `scripts/voice-l2-playtest.mjs`, sharing helpers with
`scripts/lib/voice-harness.mjs`. **154/154 on three runs** at 1366×768
(mouse) and 1180×820 (touch), as staging students through the local API
(simulation, AI keys blank). It covers:
- every story slide and beat, with every picture measured to fit;
- the two handoffs: Vague or Clear?'s picture hides both replies, and Two
  Asks That Clash's shows the clash without giving a fix away;
- wrong actions, topics, checks, verdicts and quotes on each board, then the
  right ones, with a reload after each board;
- a fix that still asks five is recorded as still five, and history is kept;
- Sharpen My Buddy:
  - a child with no card builds one first;
  - private details in the wording are refused and nothing is saved;
  - the task saves as a new revision, and an unchanged save mints nothing;
  - a network failure keeps the request and the retry reuses the same key;
  - the reply is badged with its card revision;
  - a missed check offers roll back, and roll back saves a NEW revision with
    the older job;
  - a disclosure gets the disclosure line, and general distress gets its own
    line;
  - the step never completes;
- both quizzes, wrong first;
- the recap reads revision 4 and claims nothing;
- a fresh student who skips to the recap sees every row not done;
- a session with no student explains itself;
- **nothing counted**: XP +0, no completions, wins or concept unlocks.

L1 replayed after the refactor: **152/152** (unchanged).

**Reviewed by eye:** contact sheets at both sizes
(`~/Downloads/hatch-m8-8.3-evidence/l2-contact-*`).

**Gates:** typecheck, `validate:lessons` (65 projects, all quality gates),
API 160/160, client 269/269, the ESM import check and the build all pass.

**Not done:**
- L2 judgments live on the device only (migration 024 comes before L4);
- L2's recordings (R4-R6c) wait for the packet review;
- not learner-ready.

### Codex review request (L2)

Please review L2 at the commit that adds this section:
- **Honesty:** the replies are generated (`voice-l2-sim.json`, drift-tested);
  the practice machine's new wording rule; no picture gives a board's answer
  away; the recap claims nothing.
- **The boards' judging:** a verdict must match the reply's computed key; a
  "met" needs a quote that shows it; roll back mints a new revision.
- **The owned board:** the retry fix, the safety lines and the routes.
- **The harness change:** on-screen measuring, and the validator's
  digit-in-name fix.
- **Pacing and step types, and the four paintings against their words.**

## L3 "Give It Context": built and played (2026-10-15)

**What exists:**
- `client/src/data/projects/voice-l3-context.json`: 9 steps, 42 minutes.
  1. What Is Context? (3 beats)
  2. **Pack the Notes** (owned board): pick a focus, tick at least three
     packet notes, each with a reason; an off-topic note needs "it links to my
     topic" or comes out. Notes are picked, never typed, so no private detail
     can get in. Saves a NEW card revision.
  3. Share Only What Helps (unplugged paper sort, made-up details)
  4. Crew Check (Q1-3)
  5. Notes Are Not Magic (3 beats)
  6. **In the Notes or Not?** (owned board): one question the notes cover and
     one they don't, each in a fresh chat; mark every sentence of both
     replies; then a draft "when the notes don't cover it" line (tested in L6).
  7. **Two Notes Disagree** (prepared board, the debug step): find the
     planted S5B, check the trusted S5 line and its reference, try the fixes
     (R7a-c, each plays its own reply), judge whether the buddy still says
     DOWN, write the audit note.
  8. Ready to Explain (Q4-8)
  9. A recap that reads the server and the device and claims nothing.
- Story slides `voice-l3-context-slides.ts` with 4 paintings; 11 coded
  teaching pictures (`VoiceDiagramsL3.tsx`); boards in `BuddyBoardsL3.tsx`;
  `useCardSave` and `FirstCardPanel` added to `buddyParts.tsx`.
- `voice-l3-sim.json` carries the packet text and the conflict notes from the
  server content, drift-tested (`content.test.ts`: exactly one planted note,
  the trusted excerpt is S5).
- Art: $2.25 of the $4.00 budget. One L3 painting was charged but came back as
  an nginx 500 page, so it was repainted ($0.15). The recap painting had Hatch
  with one amber and one purple eye; fixed locally by copying the amber eye
  (no repaint).

**Found by playing it, and fixed:**
- **The Two Notes Disagree picture gave the answer away.** The teaching
  picture before the board drew the exact S5 / S5B pair, and the board's first
  question is which note was planted. It now shows the method on a made-up pair
  about leaves, labelled "an example, not the notes on your board".
- **In the Notes or Not? accepted any marking.** "Added" on a sentence that is
  the notes' exact words now gets "Look again", and the draft line stays shut
  until it is fixed. Only that direction is checked: a live reply may put a
  note in its own words, so "From our notes" on a paraphrase is never refused.
  The rule is shared (`lib/buddy/sentences.ts`) and unit-tested (3 tests).
- **The recap over-claimed.** Its "Tell supplied from added" row lit up as
  soon as both questions were ASKED. It now uses the board's own rule (every
  sentence of both replies marked, none against the exact-words rule). Played:
  a child who asks both and marks nothing sees "not done here".
- **A safety line could sit half off screen.** At 1366×768 the disclosure line
  landed at the bottom edge, cut in half. Every buddy turn note (L1, L2, L3) now
  scrolls itself into view (`TurnNoteView`); played as fully on screen.
- **Not a defect, by the plan:** an "ask first" buddy answers a covered
  question with a nudge and quotes no note. The plan says a reply that adds
  nothing is saved as "nothing added", never forced; the board says so.

**Harness lessons (not product defects):**
- After a hot reload the harness read a stale copy of the store
  (`/src/store.ts` vs the app's `store.ts?t=…`), so step changes looked
  refused. Restarting vite before a run fixes it.
- Repeated runs from one machine hit the sign-in limit (120 per IP per hour),
  and the page then shows "This link doesn't work anymore". The harness now
  says so instead of timing out, and the local API can raise the limit for
  test runs. The false message on a rate-limited sign-in is a real production
  issue, outside M8: flagged as its own task.

**Played:** `scripts/voice-l3-playtest.mjs`. **173/173 on three runs** at
1366×768 (mouse) and 1180×820 (touch), as staging students through the local
API (simulation, AI keys blank). It covers:
- every story slide and beat, every picture measured to fit;
- Pack the Notes: first card, too few notes, an off-topic note without a
  link, a ticked note with no reason, the save as revision 2 naming the packet,
  no text box anywhere, a reload;
- In the Notes or Not?:
  - only the packed notes are shown;
  - a disclosure gets the disclosure line, fully on screen; distress its own;
  - a network failure keeps the question and the retry works;
  - the reply is badged with its card revision;
  - one sentence unmarked keeps the draft line shut; a reload keeps it all;
  - a child whose card EXPLAINS (job set on L2's board): the reply quotes
    packed notes, "Added" on a quoted sentence is refused, then fixed;
- Two Notes Disagree: the teaching picture names no planted note, a wrong odd
  note, each fix's own reply, a wrong reading, keep-B and remove-both judged,
  a weak audit refused, history of three tries, a reload;
- the door on a done board (rail "I did it!" or the board's "Next step")
  moves on but records no completion or XP;
- both quizzes, wrong first; the recap reads revision 2 and 3 notes, all four
  practice rows, no claim, no line for home;
- a child who asked both questions but marked nothing sees that row not done;
- a session with no student explains itself on both owned boards;
- **nothing counted**: XP +0, no completions, wins or concept unlocks.

L1 replayed: **152/152**. L2 replayed: **154/154**.

**Reviewed by eye:** contact sheets at both sizes
(`~/Downloads/hatch-m8-8.3-evidence/l3-contact-*`).

**Gates:** typecheck, `validate:lessons` (66 projects, all quality gates),
API 161/161, client 272/272, the ESM import check and the build all pass.

**Not done:**
- L3 judgments live on the device only (migration 024 comes before L4);
- L3's recording (R7, R7a-c) waits for the packet review;
- not learner-ready.

### Codex review request (L3)

Please review L3 at the commit that adds this section:
- **Honesty:** the packet and conflict text come from the server content
  (drift-tested); the handoff pictures give no board's answer away (the
  Two Notes Disagree picture was redrawn for exactly this); the recap claims
  nothing and uses the board's own rule.
- **The exact-words rule:** is checking only "Added on exact words" the right
  line? It never refuses a paraphrase, so a child can still mark an invented
  sentence "From our notes" unchallenged. Is that acceptable for an owned board
  judged by the child?
- **Pack the Notes:** notes are picked, never typed; the learner stays a grade
  band; a new revision keeps the job.
- **The owned boards' safety:** disclosure and distress lines, now scrolled
  into view on L1-L3.
- **The four paintings against their words**, including the locally fixed eye.
