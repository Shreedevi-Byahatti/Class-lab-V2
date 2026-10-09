# Proposed updates to the canonical authoring guide (v2)

2026-10-10.
- **Where the guide is:** the canonical `docs/ai-studio/higher-grade-transfer.md` is **committed in `a24b2b04`** (on `agent/ttm-l1-9-release` and `agent/ttm-redesign`). The earlier note calling it "uncommitted" was wrong.
- **The patch:** a focused one-file commit, **`daf44d3b`**, on my own branch **`agent/qm-guide-g6-8`** (parent `a24b2b04`). It was created with git plumbing, so no checkout was touched; Codex's checkout is unmodified. The same change is exported as `0001-transfer-guide-g6-8.patch`. It adds the confirmed **Grades 6–8 beat-format decision** and the tiered evidence rules.
- **Two rules narrowed** after the 2026-10-10 feedback:
  1. A recording can't validate inputs or configuration that differ from its captured inputs. It may be a historical record of the learner's own earlier run, but it isn't a fresh request or an independent repeat.
  2. Pre-generated paired outcomes are the design chosen for M7 L7, not the only valid simulation design.
- Not pushed and not merged.

## 1. How well supported each update is

| Tier | Meaning |
|---|---|
| **Observed** | Seen in a played product, a runtime probe or an authoring run |
| **Design-review** | A defect found in a written design by an independent review. Not yet seen with learners |
| **Hypothesis** | Plausible, but untested. **Not** proposed as a rule; listed so it gets tested |

| # | Proposed rule | Tier | Basis |
|---|---|---|---|
| 1 | Label every AI reply's mode. A recording can test code handling or show a prepared case. It can never show the effect of a prompt, setting or attempt the learner wrote. Those need live AI, or are saved as "pending live". | **Observed** | G6–8 played audit 2026-10-08: 17 kid prompts, 0 changed replies. Codex review 08 |
| 2 | Probe the real runtime before freezing teaching copy or quiz keys that depend on its behaviour. Python and JS async differ. | **Observed** | Probes P2 / J1 (Python never sends; JS starts the request). P8 (follow-up API missing) |
| 3 | Treat length and position lint as a warning. Every question also needs a human misconception review: plausible distractors, one defensible key, scenario constraints stated, feedback that teaches the distinction. | **Observed** | 42/154 length giveaways before rebalancing; joke distractors survived the lint (Codex review 16). Position is already shuffled by the player (`ConceptBeats.tsx:1628-1645`) |
| 4 | A code check enforces exact constraints (counts, schema, permitted tools, literal text). For semantic goals (no answer leak, factual truth, kindness), state what it catches, what it misses and what a person reviews. | Design-review | Codex review 01 |
| 5 | A "not covered by this source" judgment has its own evidence route: name the missing information, and confirm the bounded source was read. Never require a supporting sentence that may not exist. Not covered ≠ false. | Design-review | Codex review 06 |
| 6 | Tests or fresh sets used to guide a fix become regression tests. Keep the first independent result tied to its product version. Never present a post-fix rerun as independent. | Design-review | Codex review 04 |
| 7 | Every valid learner path completes truthfully: identical replies, all-correct, no issue observed. Debugging uses the learner's own defect, or a labelled planted fault in a practice copy. Recaps say which. | Design-review | Codex review 10 |
| 8 | Caches and async replies need complete identity. A cache key is a fingerprint of every input that can change the reply, with separate namespaces per mode. A late reply is used only if its request id is current and the view is unchanged and not hidden, and is offered rather than replacing what the learner is reading. | Design-review | Codex reviews 12, 13 |
| 9 | Repeated-run ranges describe what was observed, not a guarantee or proof of improvement. Compare versions on the same cases and runs, per case, including regressions and severity. Don't key decisions to a min/max overlap rule. | Design-review | Codex review 03 |
| 10 | A learner's marks become a reference only after rubric- and source-based review (with "uncertain" allowed and disagreements settled). Call comparisons "agreement" until then. | Design-review | Codex review 05 |
| 11 | Evaluations show planned / run / unavailable, with reasons. Unavailable cases are neither passed nor failed. | Design-review | Codex review 11 |
| 12 | Recap accomplishments and parent lines are composed from saved evidence. Only capability statements are static. | Design-review | Codex review 18 |
| 13 | Simulations used for comparison share pre-generated outcomes (paired trials), show expected values separately from sampled ones, include costs, and never gate on "the new one is higher". | Design-review | Codex review 02 |
| 14 | Keep three completion levels apart: prepared practice, the learner's own experiment, and curriculum-outcome evidence. Keep user types apart: product user, player, classroom substitute. Record an unmet real-world outcome as pending; never as complete. | Design-review | Codex reviews 09, 20 |
| 15 | Teacher-judged work is "submitted" until a teacher marks it "reviewed" against a short rubric, in a teacher-only view. Software never certifies reasoning quality. | Design-review | Codex review 14 |
| 16 | Check language-specific prerequisites against the band curriculum before assuming them (for example, Python `await` when async was taught in JS). | Design-review (documentary) | Curriculum reading: M5 async; no Python async listed |

**Hypotheses** (to test, not rules):
- **H1:** a story-turn beat inside each lesson improves engagement and purpose.
- **H2:** 55–65% hands-on time is enough at Grades 6–8.
- **H3:** teacher-as-partner unplugged steps work in 1:1 online classes.
- **H4:** capstones may drop the middle quiz (needs your decision).
- **H5:** a "Review the example" link reduces re-reading load.

## 2. Ready-to-paste block for `higher-grade-transfer.md`

```markdown
## Evidence, recordings and state (2026-10-09)

Tier tags: [Observed] seen in product, runtime or authoring; [Design-review] found by independent design review, not yet observed with learners. Untested ideas are not rules here.

- [Observed] Label every AI reply's mode (live, recorded, simulated, deterministic, constructed). A recording can test code handling or show a prepared case; it never shows the effect of a prompt, setting or attempt the learner wrote. Those need live AI, or are saved as "pending live". Gate recorded prompt exercises with a canonical-prompt check scoped to that exercise; never gate live work on fixture text.
- [Observed] Probe the real runtime before freezing teaching copy or quiz keys that depend on runtime behaviour. Python and JavaScript async differ.
- [Observed] Length and position lint is a warning. Every quiz question also needs a human misconception review: plausible distractors, one defensible key, stated scenario constraints, and feedback that teaches the distinction.
- [Design-review] Code checks enforce exact constraints. For semantic goals, state what a check catches, misses and leaves to a person.
- [Design-review] "Not covered by this source" has its own evidence route (missing information plus bounded source read). Not covered is not false.
- [Design-review] Sets used to guide a fix become regression tests. Keep the first independent result with its product version.
- [Design-review] Every valid path completes truthfully. Debug uses the learner's own defect or a labelled planted practice fault. Recaps say which.
- [Design-review] Cache keys fingerprint every reply-changing input, with per-mode namespaces. Late replies need a current request id and an unchanged, unhidden view, and are offered rather than replacing content.
- [Design-review] Repeated-run ranges are observations. Compare per case, including regressions and severity. Never key decisions to range overlap.
- [Design-review] A learner's marks become a reference only after rubric and source review. Until then, call it agreement.
- [Design-review] Show planned, run and unavailable counts. Unavailable is neither pass nor fail.
- [Design-review] Compose recap accomplishments and parent lines from saved evidence.
- [Design-review] Comparative simulations use paired, pre-generated outcomes, show expected and sampled values separately, and include costs.
- [Design-review] Separate prepared practice, the learner's own experiment and curriculum-outcome evidence. Separate product users, players and classroom substitutes. Record unmet real-world outcomes as pending.
- [Design-review] Teacher-judged work is "submitted" until reviewed against a rubric in a teacher-only view.
- [Design-review] Check language-specific prerequisites against the band curriculum.
```
