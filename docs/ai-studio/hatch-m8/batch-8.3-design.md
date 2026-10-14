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
