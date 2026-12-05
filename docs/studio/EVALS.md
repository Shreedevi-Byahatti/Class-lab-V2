# Evals for the Lesson Studio (plan, 2026-12-05)

**Sources (Suneet's Drive):**
- Hamel Husain and Shreya Shankar, "Advanced evals: How to find (and fix) hidden AI failures in your product" (Lenny's
  Newsletter, 22 Sep 2026). Our copy stops at "Step 3".
- "AI Evals.pdf": a chat transcript of a 10-question eval audit of a news summarizer.

## What they teach, applied to us

1. **Find the failures by looking, before writing metrics.**
   - "Error discovery" comes before any score. Metrics written too early measure "the wrong thing, or the right thing
     poorly".
   - Proof here: every check we had was written in advance, and none caught version 1's main failure (the learning sat
     in the notes). Suneet found it by looking at the slides.
2. **The human looks first.**
   - Suneet reviews the rendered slides with the notes beside them, not the critic's summary. That guards against
     "automation bias".
   - His notes say what is wrong for the teacher or the child (not why the pipeline did it), and must be actionable.
3. **Then the AI proposes and the human accepts or rejects.**
   - The critic's findings are proposals. Every disagreement with Suneet becomes a correction to the critic's brief.
4. **Cluster and count.**
   - Every review note goes into the failure log below, grouped into failure modes and counted. A repeated failure
     becomes a test case.
5. **Check what the grader actually measures ("code vs intent").**
   - Our critic judged against a brief that said the opposite of what Suneet wanted ("the teacher talks, the slide
     shows"), so it passed version 1.
6. **Move what the AI keeps getting wrong into code.**
   - Done for learning-in-the-notes (`studio_write_slides` refuses it) and for engine claims (pins).
7. **Golden set and baseline.**
   - Decks with known verdicts. Today's results are the score to beat. Every new failure is added as a case.

## The failure log (count each review note here)

| # | Failure mode | Found by | Seen in | Now caught by |
| --- | --- | --- | --- | --- |
| F1 | Learning in the teacher notes, thin slides | Suneet, PR 186 | AI02-N01 v1 (632 slide words / 3,756 note words) | Code: `data-kind` rules, no SAY, notes at most 700 characters |
| F2 | Too much teacher talk for the 60 minutes | Suneet (v1), builder review (v2: about 35 of 60) | N01 v1, v2 | Not yet: E3 |
| F3 | Vague lines that teach nothing ("It keeps lots and lots of things") | Builder review | N01 v2 | Not yet: E4 |
| F4 | Empty space and small text on slides | Critic (as P2), builder review | N01 v2 | Not yet: E2 (rendered area) |
| F5 | A curriculum term required by mastery evidence is not taught ("patterns", S12) | Critic, builder review | N01 v1, v2 | Not yet: E5 |
| F6 | Names colored like the fits / does-not-fit signs (gives answers away) | Benchmark examples critique | N01 v1, v2 | EXAMPLES-BRIEF rule 4; a code check is planned |
| F7 | UK spelling ("practise") | Builder review | N01 v2 notes, module plan | Code: UK spellings on slides and in notes (warning) |

## Evals to build, in order of value

| # | What it checks | How | Labeled data | How we know it is trustworthy |
| --- | --- | --- | --- | --- |
| E1 | **Does the critic agree with Suneet?** | Run the critic on decks with known verdicts; count misses and false flags separately | v1 (must fail F1), v2, the benchmark decks and their critiques, every PR comment | Run it before every brief change; read every disagreement |
| E2 | Slide vs notes balance, and empty area on the rendered slide | Code (words now; measured area next) | v1 must fail; approved decks set the baseline | Fails v1, passes approved decks |
| E3 | Teacher-talk minutes against the 60-minute plan | Code: the MINUTES lines summed against a budget Suneet sets | v2's 35 minutes (judged too high) | Compared with timings from real classes |
| E4 | Vague lines | LLM judge, pass/fail per line, one failure mode only | Lines Suneet called vague and lines he kept | Hold out part of the labels; measure agreement |
| E5 | A required curriculum term is taught, not just mentioned | Code (the term is on a slide) and an LLM judge given the curriculum text | Suneet's decision on "patterns" | As E4 |
| E6 | Golden set and regression run | All of the above, on every toolbox change | The cases above | The baseline holds or improves |

Keep the engine re-run of every picture-AI claim (pins): it is the kind of check that code does perfectly.

## What we must not do (the articles' warnings)

- Read the critic's findings instead of the decks.
- Trust a critic that mostly praises.
- Judge without context: the critic needs the curriculum row and the 60-minute plan.
- Judge text only, when the problem is what the child sees.
- Treat word counts as quality: they can pass a vague deck.
- Keep a small golden set with no baseline.
