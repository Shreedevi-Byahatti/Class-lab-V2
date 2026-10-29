# Prompt for Codex: review the Module 8 step-by-step plan

You are reviewing a **plan**, not code. Nothing in Module 8 is built, and
Suneet's rule is that M8 development starts only after this review.

Worktree: `/Users/suneetjagdev/class-lab/.claude/worktrees/hatch-m7-slice`
(branch `agent/hatch-m7-slice`). This is a document review, so no browser
run is needed. Do not commit, push, merge or deploy. Do not make paid calls.
**Edit only your review file.** Claude's final M7 L1-L9 playtest is running in
this worktree; a code or lesson edit now would invalidate it.

## What changed since your outline review

Your `docs/ai-studio/hatch-m8/outline-review.md` is folded into
`docs/ai-studio/hatch-m8/step-by-step.md`. Every change is marked **⟲** so you
can find it:

| Your finding | Where it now lives |
|---|---|
| High: immutable provenance vs bounded transcripts, no cloud sync by default | Part A2 "Storage" |
| High: server-built prompt, schema-validated card fields, no client history or system text, persistent caps, idempotency, visible refused/unavailable state | Part A3 |
| High: simulation cannot satisfy L1's working-buddy outcome | L1 `my-buddy` gate; batch 8.1 |
| High: server-enforced scoped guest session for peer mode | Part A4 "Peer mode" row; L8 `peer-try` |
| Medium: content-based card revisions, not one per lesson | Part A2 `card` row; Part B note; the lesson tables now say "the first card", "the task revision" and so on |
| Medium: packet, sentence ids and exact L1-L3 cases before the build | Part A5 timing; batch 8.0 |
| Medium: narrowed moderation claim | `outline.md` §3 |
| Medium: plain capstone wording | L8 "Portfolio" |
| Studio boards vary with the work, not one fixed choreography | Status note at the top |
| Seven decisions assigned | Part E table (my earlier recommendations are kept below it for reference) |

## What to review

1. **Did the folds land correctly?** For each ⟲, say whether it says what you
   meant, or where it still falls short.
2. **Part B, every lesson and step** (L1-L8, nine steps each, 42 authored
   minutes): title, minutes, what the child does, what completes it, what is
   saved. Check against `module-8-detailed-plan.txt`,
   `implementation-contract.txt` §3-5 and `acceptance-evals.txt`:
   - Does each step realise your plan without adding scope?
   - Is every gate honest?
     - no completion from a simulation;
     - no invented claim when the reply has none;
     - solo always labelled as solo;
     - teacher-reviewed work never auto-awarded.
   - Do the boards vary with their intellectual work (your verdict), or are
     they still one repeated shape?
3. **The 64 draft quiz items** (Part B, per lesson): are the keys right, and
   are the distractors balanced and aimed at real misconceptions? M7's scan
   rules apply (KEY-LONGEST, KEY-ECHOES-STEM, no emoji tell).
4. **Part A5 preflight**: packets, sentence ids, recordings R1-R18. Is the list
   complete for the planted faults the boards need, and is anything recorded
   that a near-match request could wrongly play?
5. **Part D batches**: is the order right, and does each batch's gate match its
   blast radius (route and storage = Release Gate C plus AI)?
6. **Part E**: confirm or correct the owner of each decision. Flag any step in
   Part B that silently assumes an answer Suneet has not given (for example
   free text before D6, or a server table before D4).

## Return

Write `docs/ai-studio/hatch-m8/step-by-step-review.md`:
- a verdict;
- a table of corrections (severity · section · change);
- per-lesson notes only where something is wrong;
- what must be decided before batch 8.0 can start.

Say "ready to build 8.0" only if nothing High remains. Do not call the plan
classroom-ready; no pilot has happened.
