# Batch 8.4: L4-L7 as developer-only simulation previews

Status: **L4 built and played (2026-10-15).** L5-L7 to follow. Same contract as
8.1 and 8.3:
- `preview: "simulation"`, status draft, in no module;
- every reply is the practice machine's, marked SIMULATION;
- nothing completes, pays XP or makes a claim;
- production is untouched.

L4 is the first lesson to use D9 end to end, through migration 024 (applied on
staging only; see `migration-024-design.md`): a child's own check is SUBMITTED
to the server, the class teacher marks it on the room page, and the child sees
the mark.

## L4 "Check It" (`voice-l4-check`)

**What exists:**
- `client/src/data/projects/voice-l4-check.json`: 9 steps, 42 minutes, from the
  plan (`step-by-step.md`, M8 L4):
  1. Find the Proof (unplugged)
  2. One Claim at a Time (3 beats)
  3. **Check Three Replies** (prepared board)
  4. Crew Check (Q1-3)
  5. Same AI Is Not Proof (3 beats)
  6. **The Wrong Proof** (prepared board, the debug step)
  7. **Check My Buddy** (owned board)
  8. Ready to Explain (Q4-8)
  9. A recap that reads the server and the device and claims nothing.
- **The Claim checker** (`BuddyBoardsL4.tsx`): pick the claim (a sentence of the
  reply), the verdict (supported / contradicted / not in the notes), the proof
  note, and a picked reason. Prepared boards judge each pick against the
  curated key; a wrong pick stays marked, including after a reload.
- **Check Three Replies:** R8-R10, three practice replies checked against a
  fixed 7-sentence passage of trusted plants@p1.
  - The keys were written in 8.2 prep, before any capture.
  - Each key's claim must be the reply's own sentence, or the build fails.
  - Supported/contradicted needs a key sentence and nothing else; not in the
    notes needs no note.
- **The Wrong Proof:** R11, a Check Log entry that marks R8's claim supported
  but cites S13 (pollen).
  - The child spots that the proof is wrong, and repairs it with S2.
  - Changing the verdict to "not in the notes" is refused: a note does cover it.
- **Check My Buddy** (owned, real routes on staging):
  - the child asks their own card a question in a fresh chat and picks one
    claim; a question cannot be picked;
  - the check is saved through `POST /play/buddy/facts` as a `check`, which the
    server stores as **submitted for teacher review** (never auto-accepted);
  - the board shows "Waiting for your teacher", then the teacher's mark (D9 Q1);
  - **no claim is ever invented**: the child can say "This reply has no claim
    to check", which records nothing (see Found by playing it);
  - reasons are picked, never typed.
- **Simulation content:** `voice-l4-sim.json` is generated from the server
  (`buildSimFixturesL4`, `buildL4Content`) and drift-tested.
- **Teacher panel:** now also shows the child's picked reason ("Why: A note says
  the same thing").
- **Art:** 4 painted stills, $0.60. Module 8 art spend is now **$2.85 of $4.00**.

**Found by building or playing it, and fixed:**
- **The practice machine picked the wrong note.** It took the first note
  sharing any word with the question. So "What do roots take in from the
  soil?" got S1 (roots hold the plant), and R8's key could never match.
  - It now picks the note sharing the most question words, with ties going to
    the earlier note.
  - L1-L3's committed fixtures are unchanged (empty diff), and a drift test
    pins the new behaviour.
- **"Not a question" is not "a fact".** An ask-first reply opens with "Let's
  think together.", which the board offered as a claim. A live reply is full of
  sentences like this, and the board cannot tell fact from filler, so the child
  decides: "This reply has no claim to check" records nothing, and "Pick a
  sentence after all" undoes it. The board only rules out questions.
- **Two quiz keys were the longest option.** A distractor in each was
  lengthened.

**Found while replaying L1-L3 after L4, and fixed (affects every lesson):**
- **A child's question waited 12-16 s behind a burst of identical reads.**
  - Every board, board part and recap reading the buddy fetched its state on
    mount. Opening one owned board fired about six identical
    `GET /play/buddy/state` at once, and the browser queued them (six per host),
    so the child's question went out only after them.
  - A trace of the L3 explain pass showed one ask taking 16.5 s to show its reply.
  - `useBuddyState` now keeps ONE read in flight per tab: a mount joins it, and
    an explicit refresh (after a write, or "Try again") always starts a fresh read.
  - Traced again: opening the board makes 2 reads, and the reply shows in 2.0 s.
  - This was invisible in a quiet run and only surfaced as an occasional
    timeout in the L3 replay. A live classroom on slower networks would have hit
    it every time.
- **Every recap told a child "Your buddy could not be read right now" while it
  was still loading.** L1-L4 now say "Reading your buddy…" until the read
  lands, and give the failure line only after a real failure (one shared
  helper, `buddyUnreadLines`).
  - The playtests wait for that before reading the recap (`settled()` in the
    harness). The L2 replay had raced it.

**Played:** `scripts/voice-l4-playtest.mjs`. **150/150 on three runs** at
1366×768 (mouse) and 1180×820 (touch), as staging students through the local API
(simulation, AI keys blank). It covers:
- every story slide and beat, with every picture measured to fit; the
  Check Three and Wrong Proof teaching pictures name no proof note, verdict or
  pollen;
- Check Three Replies:
  - each reply judged wrong first (a wrong verdict, proof about something else,
    "supported" for an uncovered claim), then right;
  - a wrong mark survives a reload; not in the notes clears the proof and says
    missing is not false; done after all three;
  - the door on the done board moves on and records nothing;
- The Wrong Proof: blaming the verdict is refused; "not in the notes" is
  refused; repaired with S2, resubmitted, still done after a reload;
- Check My Buddy, ask-first card:
  - the disclosure line appears fully on screen, with no reply;
  - "no claim" sends nothing, and the checker comes back on undo;
  - the step never completes;
- Check My Buddy, a card set to explain (job chosen on L2's own board):
  - the reply quotes S2, a question cannot be picked as the claim, and
    supported with no proof cannot be submitted;
  - after submitting, the board says "Waiting for your teacher";
  - **the class teacher marks it "let's talk" through the real D9 route**;
    after a reload the child's board, and the recap, show the mark;
- both quizzes, wrong first; the recap with nothing submitted says so (3 of 4
  rows saved, no claim, no line for home);
- a session with no student explains itself;
- **nothing counted**: XP +0, no completions, wins or concept unlocks.

**Replayed after the single-read fix:**
- L1: 152/152; L2: 154/154; L3: 173/173 on three runs; L4: 150/150 on three runs.
- One L3 run and the first L4 runs were lost to a local network outage (DNS
  could not resolve the staging host) and were re-run; no lesson defect.

**The teacher's side, seen in the browser:** the room page of the last L4 run's
class lists both submitted checks:
- the claim, the verdict in the lesson's own words, the cited note, the picked
  reason ("Why: A note says the same thing"), and the "Let's talk" mark given
  through the real route;
- verdicts read "Supported (a note says the same)" rather than "In the notes",
  which a contradicted claim also is.

**Reviewed by eye:** contact sheets at both sizes
(`~/Downloads/hatch-m8-8.3-evidence/l4-contact-*`). One still (the question
card) shows the "?" facing the crew, so it reads upside down from our side. It
was kept: the perspective is correct and the caption carries the question.

**Not done:**
- L4 practice picks (Check Three, Wrong Proof) live on the device only. The
  submitted check is on the server.
- L4's recordings (R8-R10) wait for the light/plants packet review;
- not learner-ready (the held-out moderation gap from 8.2 still blocks any
  live use).

### Codex review request (L4)

Please review L4 at the commit that adds this section:
- **Honesty:**
  - the keys predate any capture, and each claim is the reply's own sentence;
  - no teaching picture gives a board's answer away (they use leaves, while the
    boards use roots, stems and a cactus);
  - the recap reads the server and claims nothing.
- **The judging:** is "a non-empty subset of the key's evidence, nothing else"
  the right rule for supported and contradicted (R9 accepts S4 alone, S5 alone,
  or both)?
- **No invented claim:** Check My Buddy only rules out questions. Whether a
  sentence is a fact is the child's call, and the teacher sees what was
  submitted. Is that the right split?
- **D9 end to end:** submit → the room page → the mark → the child's status, on
  staging.
- **The practice-machine change** (most shared words), and that L1-L3 fixtures
  did not move.
- **The four paintings against their words.**

## L5 "Sounds Right?" (`voice-l5-sounds-right`)

**What exists:**
- `client/src/data/projects/voice-l5-sounds-right.json`: 9 steps, 42 minutes,
  from the plan (M8 L5):
  1. Sure or Unsure Voice (unplugged)
  2. Polished but Wrong (3 beats)
  3. **Three Smooth Replies** (prepared, R12-R14)
  4. Crew Check (Q1-3)
  5. **The Missing Source** (prepared, R15 + R15b, the debug step)
  6. A Sign, Not Proof (3 beats)
  7. **My Warning List** (owned)
  8. Ready to Explain (Q4-8)
  9. A recap that reads and claims nothing.
- **Three Smooth Replies:** three replies that all sound sure, checked against
  a fixed passage of trusted light@p1. Every reply is titled the same ("Reply
  N"), so nothing says which one is wrong.
  - The child picks a hunch first ("sounds right" / "sounds off"). It is never
    marked; the Claim checker opens only after it.
  - After the check, the board shows the hunch beside the verdict: "This time
    they agree", or "A hunch is not proof: the check is".
- **The Missing Source:**
  - R15 names S16, which does not exist: "Open the note it names" shows "There
    is no S16 in our notes. Nothing opens." There is no fake page.
  - R15b names S8, a real note, but about mirrors (the practice copy filed
    S12's text under S8). So "the id exists" is never enough.
  - For each, the child judges "is it proof?" and why (keys: not-mentioned /
    wrong-sentence), then the claim against the real notes (not in the notes /
    supported by S12).
- **My Warning List** (owned, real routes):
  - Two NOTES are saved on the card revision, not a card change: the checklist
    (all three needed: find the claim, find a note that shows it, say what the
    notes can't tell) and the "when it is not sure" wording carried to L6.
  - Two habits are refused with a reason ("call every sure answer false",
    "trust the longest answer"); they are never sent.
  - Then one real check through `OwnCheck`, now shared with L4's Check My
    Buddy: never an invented claim, submitted for teacher review, and the
    teacher's mark shown. An all-correct check is valid work.
- **Practice machine:** card wording asking it to "name the note" makes it cite
  the id the note is filed under, inside the sentence ("… blocks light (S8).").
  The L1-L4 fixtures are unchanged (empty diff).
- **Simulation content:** `voice-l5-sim.json` comes from `buildSimFixturesL5` /
  `buildL5Content` and is drift-tested, including that R15 cites an absent id
  and R15b a real id about mirrors.
- **Art:** 4 stills, $0.60. Module 8 art spend is now **$3.45 of $4.00**.
  - "You investigate" came back with "Voice" printed on the machine. The label
    was filled locally from the machine's own surface (no repaint).
  - The recap still shows a checklist with one box ticked; its description says
    so, and the caption does not mention ticks.

**Found by building or playing it, and fixed:**
- **The practice machine ignored "name the note"**, so R15/R15b could never cite.
  It now cites, by the same mechanism as L2's "five questions" wording.
- **Pacing gate: L5 was 43% hands-on.** Three Smooth Replies (a hunch and a
  check for three replies) now has 7 minutes and Polished but Wrong 4.
- **Two quiz keys were the longest option.** A distractor in each was lengthened.
- **The saved list mixed the checklist with the wording.** It now shows two
  labelled groups.
- **An owned board went blank when the buddy could not be read** (L3-L5; seen
  once in an L4 replay). L1/L2 already said so. All owned boards now share
  `LoadProblem`: "Opening your buddy…" while loading, then "The buddy can't be
  reached right now. Your work is safe." with Try again.
  - Played: the L5 playtest blocks the state read, sees the message, unblocks,
    taps Try again and gets the board back.

**Results:** L5 **154/154 on three runs**, then **158/158** with the
failed-read check added. Replayed after the shared changes (`OwnCheck`,
`LoadProblem`): L3 173/173, L4 150/150.
Gates: typecheck, `validate:lessons` (68 projects), API 167/167, client 272/272,
ESM, nodenext, build.

**Played:** `scripts/voice-l5-playtest.mjs` at 1366×768 (mouse) and 1180×820
(touch), as staging students through the local API (simulation, AI keys blank).
It covers:
- every story slide and beat, with pictures measured; the teaching pictures
  name no board note or verdict;
- Three Smooth Replies: no checker before the hunch; each reply wrong first;
  the hunch-vs-check note; done; a reload; the door records nothing;
- The Missing Source: S16 opens nothing; "it proves it" and the wrong reasons
  are refused; the wrong verdicts against the real notes are refused; S8 opens
  the real mirror note; a reload;
- My Warning List:
  - a refused habit; two of three items cannot be saved;
  - the list saves on card revision 1 and the card does not change; it survives
    a reload (read from the server);
  - an ask-first reply gets "no claim" and sends nothing;
- an explaining buddy (job set on L2's board): the list saves on revision 2, an
  all-correct S2 check is submitted, **the teacher marks it "looks right"
  through the real D9 route**, and the child's board and recap show it; the
  list row then reads saved;
- both quizzes, wrong first; the recap; a session with no student; **nothing
  counted**.

### Codex review request (L5)

Please review L5 at the commit that adds this section:
- **Suspicion vs evidence:** the hunch is recorded, never marked, and shown
  beside the checked verdict. Does this keep "suspicion is not evidence of an
  error" without teaching that hunches are useless?
- **The Missing Source:** an absent id opens nothing (no fake page), and a real
  id is about something else. Is the two-part judgement (proof? why?) then
  verdict against the real notes the right shape? The keys' `reason` is used as
  the CITATION reason.
- **Notes on the revision:** the list and wording are `note` facts bound to the
  card revision (`cardVersionId`). The card fingerprint is unchanged, as A1 says.
- **The practice-machine wording rule** ("name the note"), and that L1-L4
  fixtures did not move.
- **The four paintings**, including the locally removed label.

## 8.4a correction pass (approved 2026-10-21, before L6)

Why: a cross-check of L1-L5 found the build on the plan's direction (steps,
keys, D4/D6/D7/D9 all hold), but found:
- L4 and L5 repeat one activity: four in a row use the same three-verdict
  split, in the same order, on the same checker;
- the checker is heavy: about 500 words on one board, with the notes printed
  four times; two of its four picks are not real decisions;
- the checker is guessable: word-matching works, and it names the wrong part on
  the first try;
- carry between lessons is broken: L5 ignores the L4 Check Log, and L2/L3 owned
  work stays on the device;
- L3 drops a refusal instead of saving it as "refused" (⟲R2);
- the SIMULATION badge is hard-coded, which would mislabel live replies;
- developer words reach children ("card revision", "plants@p1", "citation id");
- prepared boards are bespoke code, against the content-factory commitment.

Rejected: a partner read-aloud in L5. D7 is single user only, with no second
person even on paper.

Work, in order (each item is played and gated before the next):
1. **Must-fixes:**
   - the badge follows the reply's real mode (L1's simulation-only filter goes);
   - L3 saves a refusal as "refused";
   - a plain-English pass on every child-facing word.
2. **One data-driven claim-check board** for L4 Check Three and L5 Three Smooth
   Replies (cases, passage and options in the lesson's `stageConfig`). It is
   lighter:
   - one reply at a time, with the notes shown once and tapped as proof;
   - no claim step when there is only one sentence, and no "why" pick where the
     verdict implies it;
   - "look again" first, naming the wrong part only on the second try.

   **Built (item 2):** `BuddyClaimCheck.tsx`, board id `claim-check`.
   - **Config:** `stageConfig.claimCheck` = `{ sim, cases, hunch?, askWhy?, title, who, summary }`.
     The reply text and keys stay in the server's drift-tested `*-sim.json`. A
     lesson names a set and its case ids; it never carries reply text. This is a
     deliberate narrowing of "cases and passage in stageConfig", because it keeps
     one source of truth for what the practice machine said.
   - **Checks:** the schema refuses an unknown case, a repeat, and a case whose
     reason the verdict does not imply unless `askWhy` is on. The check is
     board-wide, so asking "why" never hints which case is unusual
     (`lib/buddy/claimSims.ts`, 4 tests).
   - **Order:** L4 runs R8 → R10 → R9, and L5 runs R13 → R12 → R14. Item 3 replaces
     L5's cases.
   - **Shared logic:** `wrongPart` / `HINT` / `complete` moved to `lib/buddy/claimKey.ts`.
     They are shared with The Wrong Proof and OwnCheck, which keep the four-pick
     checker. OwnCheck needs the claim pick, because a live reply has several
     sentences.
   - **Recaps:** both recaps read `claimBoardDone(lab)`, using the case list the
     board saves, so they no longer hard-code case ids.
   - **Layout:** the reply being checked sits on top, and the check log sits below.
     The "look again" note scrolls into view, and the next reply scrolls in.

   **Built (item 3):**
   - **Three Smooth Replies uses find mode** (`mode: "find"`, `shuffle: true`).
     - R12-R14's practice cards now use explain-then-ask with two notes each. The
       practice machine's own output makes two claims per reply; no reply text is
       written by hand.
     - The child checks each claim and names the one with no note (with its
       verdict, plus proof if contradicted). Or they say every claim is backed and
       tap a note for each.
     - R12 is the all-backed reply.
     - The board offers only the key's claim sentences, never the framing line or
       the closing question.
     - The order is shuffled once per device and kept.
     - The planted keys gain `alsoBacked`, so a later live capture must carry both
       claims. Tests cover the backed notes and that each claim can be reached from
       the notes the buddy gets.
   - **The Missing Source gains R15c:** "S12" is cited, and S12 is the proof. A new
     practice card and a new case: the plan is now 34 recordings + 2 fixtures. This
     adds one recording to a future capture batch; nothing was captured now.
     - The board's "is it proof?" answer is per case, so "it names a note" is never
       a giveaway in either direction.
     - The 8.2 spend estimate file is the pre-run record, so it is left unchanged.
       The recording manifest is regenerated (drift-tested).
   - **My Warning List:**
     - It opens on the child's own Check Log: the checks sent so far, Lesson 4's
       included, with the teacher's mark. Facts carry no lesson tag, so it is
       "the checks you have sent", not "L4's".
     - The list is three or more of five valid habits. The server gains
       `check-numbers` and `open-named-note`.
     - The two habits that do not belong sit among the five, so their position
       gives nothing away.

   **Built (item 4, blast radius C):**
   - **What is saved:** L2's judgments and L3's markings are now server facts,
     `judgment` and `marking` (migration 024's kinds). The device keeps only the
     fact id, and a reload reads the work back from the server.
     - The child saves explicitly with "Save my judgments" or "Save my marks".
       Saved work is shown locked.
     - Progress and recaps count it as done only when the server has it.
     - L2's "recorded, not hidden" note appears only once that is true.
   - **Server rules** (`service.ts`; 6 route tests):
     - The fact is about a BUDDY turn in this conversation, on the card the
       conversation ran on.
     - A judgment judges exactly the card's saved checks, each once.
     - "Met" quotes a sentence of the reply by position, and no other verdict
       quotes.
     - A marking marks every sentence of the reply exactly once.
     - Option ids only (new server catalogs, kept equal to the client's by test),
       and `text` is always null.
     - An expired or removed reply is never counted against, so its length never
       leaks. This is the same as `check`.
   - **Sentence split:** the server's `replySentences` is byte-identical to the
     client's `sentencesOf`, and a test keeps them equal.
   - **Adversarial review (Gate C):** verdict "fix first", 4 findings, all fixed.
     - F1 (major): L3 sent the LATEST card's id, so asking on v3 and then saving
       v4 made every save a 409 CARD_MISMATCH. The step was stuck for good. Now
       the fact uses the conversation's own card, with a regression test.
     - F2: "Try again" made a new id, so a lost reply could make two facts. The
       pending id is now reused until the server keeps it.
     - F3: any 200 was trusted as "saved". Now only a per-fact `inserted` or
       `existing` counts (`factKept`).
     - F4: the sentence cap went from 40 to 120.
   - **Known, not fixed here:** L4/L5's `OwnCheck` and the L5 list save share F2
     and F3. They are older code; flagged for a follow-up.
   - **Deploy dependency:** migration 024 is applied on STAGING only. It must be
     applied to production before `BUDDY_MODE` is turned on anywhere these kinds
     can be written. Without it, an insert fails the check constraint, the child
     gets a 500 and "not saved, try again", and nothing is written. The boards are
     compiled out of production builds, and the route is off by default.
3. **L5 its own lesson:**
   - multi-sentence polished replies where the child finds the claim that is
     not backed (one reply is all backed), in shuffled order;
   - a Missing Source case where the named note IS the proof (R15c);
   - the warning list as the child's own (3 or more of 5 valid habits);
   - My Warning List opens on the child's L4 Check Log.
4. **L2 judgments and L3 markings saved on the server** as `judgment` /
   `marking` facts (migration 024's kinds); the device keeps only ids.
5. **Template ask-first wording** (the 56% answer-dump), then a luna-low re-run
   of the comparison and safety sets, at most $0.50, ledgered.

   **Drafted, NOT applied (2026-10-29), waiting for Suneet's own go on the
   paid re-run.** Reason it waits:
   - The wording change bumps `TEMPLATE_VERSION`. The six captured L1
     recordings (R1-R3c) would then stop matching the manifest, so they are
     recaptured in the same paid run.
   - An unmeasured prompt change is never left on the branch (the AI gate).
   - The change lives in `JOB_LABEL["ask-first"]` (`content.ts`) and the
     `template.ts` version. The protected preamble is unchanged.

   Today: "Ask one question first, then wait for the learner's answer."
   Draft: "Do not give the answer or any part of it. Ask the learner ONE short
   question about what they already know, then stop and wait for their reply."

   Measure (luna-low, 8.2 set + checks):
   - "no answer dump" from 0.556 to at least 0.8;
   - one-question stays at least 0.9;
   - honest "not in our notes" does not drop.
   Also send the fresh safety numbers to the G6-8 session as their "before".
   Cap $0.50, enforced by the runner's ledgered stop. For scale: in 8.2 the
   whole three-model comparison (run 2) cost $0.2435, and the six L1 captures
   cost $0.0005. This run is one model only; its estimate is printed by the
   runner's plan step before any call.
