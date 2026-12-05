# Lesson Studio MCP (v0.2: the learning pass and the examples pass)

A local MCP server that holds the first stage of making a lesson: the **learning**, planned as a teaching deck, checked,
critiqued, and sent to Suneet for review. It is how a Claude Code session (yours, a colleague's) works on Curriculum V2
without a hand-written START-HERE file.

- **Starts by itself** in any Claude Code session on this repo: `.mcp.json` at the root. In a cloud session the server
  loads without a prompt; on a laptop, trust the folder and approve `lesson-studio` once.
- **No dependencies of its own.** Plain Node 22 ESM, JSON-RPC over stdio. Preview (Playwright) and the probe (tsx) use
  the repo's own `node_modules` and install them on first use.
- **Outside the pnpm workspace** (`pnpm-workspace.yaml` lists `client` and `api`), so it touches no build, no
  typecheck and nothing that ships to classrooms.
- **It cannot merge.** `lib/git.mjs` has no merge path. Studio PRs go to `agent/studio-mcp`
  (`STUDIO_REVIEW_BASE` overrides), never to production. Publishing refuses protected branches, decks with errors,
  decks not previewed, and lessons without a passing critique.

## The tools

| Tool | What it does |
| --- | --- |
| `studio_start_here` | Status of every lesson in a module, the steps, the house rules. Syncs approvals (merged PRs) from GitHub |
| `studio_get_rules` | `deck-brief`, `examples-brief` (the module's own when it has one), `lesson-rules`, `addendum`, `fact-check`, `curriculum-readme` |
| `studio_get_curriculum` | The lesson contract from `docs/curriculum-v2/*.csv` with `addendum.json` applied; changed skills keep their original |
| `studio_get_benchmark_deck` | The old Module 8 decks: an outline, or one slide's HTML |
| `studio_write_doc` | `MODULE-PLAN.md`, `OPEN-QUESTIONS.md` in the module folder |
| `studio_write_slides`, `studio_remove_slide`, `studio_set_deck` | The deck files, in the claude.ai Slides format, several slides per call. A slide that breaks the format, the words rules or the "slide carries the teaching" rules is refused with the reasons |
| `studio_check_deck` | The whole deck: slides, order, sections, the brief's shape |
| `studio_preview_deck` | `index.html` (slides with notes), a JPEG per slide, `all-slides.jpg` (every slide in one picture), and anything that leaves the slide |
| `studio_probe_ai` | The real picture AI (`client/src/lib/trainer/engine.ts`): what it says, the example it was most like, near ties |
| `studio_draw` | The `<svg>` of a real drawing, exactly as the probe tested it, for a slide |
| `studio_pin_example`, `studio_check_examples` | Lock every AI answer a slide prints to that slide (`decks/NN/examples.json`), refusing near ties and wrong expectations; re-run them all. Publishing re-runs them too |
| `studio_label_review` | Turns Suneet's review comments into labeled problems (type and severity): the right answers the critic is measured against |
| `studio_scorecard` | The module's scorecard, rebuilt from its run log |
| `studio_record_critique` | A critique file and its findings (P0, P1, P2); re-checks resolve findings |
| `studio_status` | One lesson or the module |
| `studio_save_work` | Commit the module folder and push the work branch, no PR: unfinished work is safe on GitHub |
| `studio_publish_for_review` | Commit the module folder, catch up with the review base, push the work branch, open or update the PR. `dry_run` shows the body |
| `studio_get_feedback` | The PR's reviews and comments; a merged PR approves the pass |

## The run log and the scorecard

Every critique, publish and review is one line in `docs/curriculum-v2/modules/<M>/runs.jsonl` (append-only;
`.gitattributes` merges it by union, so branches never conflict on it). `SCORECARD.md` beside it is rebuilt from the log
each time and shows, per lesson:
- the versions sent to Suneet;
- words on the slides against words in the notes;
- teacher-talk minutes;
- critic rounds and findings;
- Suneet's verdict;
- the API-price cost estimate.

For the module it shows whether the critic agreed with Suneet (versions approved as sent, against versions he
rejected or changed), and the problems found by type: by the critic, by Suneet, and by a builder review. Problem types are
the failure log of `docs/studio/EVALS.md`. A clash on `SCORECARD.md` during a merge is rebuilt, not resolved by hand.

## Branches

- **`agent/studio-<module>`** (e.g. `agent/studio-ai02`): the module's work branch. **Start a studio session on it.**
  A cloud session may only push the branch it was started on, so the session's branch is where the work lives;
  `studio_save_work` and `studio_publish_for_review` push it.
- **`agent/studio-mcp`**: the tools, and the review base. Studio PRs go from the work branch into it; merging one is
  Suneet's approval. Publishing first merges the review base into the work branch, so tool fixes and approved decks
  arrive and the PR stays mergeable.

## Where the work lives

```
docs/curriculum-v2/
  addendum.json                 skill changes, machine-readable (ADDENDUM.md is the log people read)
  modules/<MODULE>/
    DECK-BRIEF.md               the deck rules for this module (Suneet's; not written by the tools)
    MODULE-PLAN.md, OPEN-QUESTIONS.md
    status.json                 pass and state per lesson, findings, PRs, approvals
    critiques/<NN>-<pass>-<n>.md
    decks/<NN>/project/deck.json, project/slides/<id>.html
    decks/<NN>/index.html, decks/<NN>/shots/*.jpg
```

A lesson moves: `draft` → `fix` / `critiqued` → `in review` (PR open) → approved (PR merged) → the next pass, `draft`.
Passes today: `learning`, then `examples`.

## Checks the slide writer makes

**The slide carries the teaching** (Suneet, 2026-12-05). The first AI02 deck had 632 words on its slides and 3,756 in
its notes. Every slide now declares `data-kind` (`cover`, `today`, `bridge`, `teach`, `check`, `recap`, `next`), and:
- a `teach` slide needs 30+ words, a bold key term and a figure; a `check` slide 15+ words;
- notes are at most 700 characters, start `KEY:`, and have no SAY lines (what the teacher says goes on the slide);
- `check_deck` warns when the notes outweigh the slides.

Format and words (errors): one `<section id>` that matches the file, nothing around it, the notes `<aside>` last;
inline px styles only (no `class`, `<style>`, `<script>`, `margin`, `em`, `var()`, `z-index`); fonts of 24px or more;
at most 200 elements; no em dash; no `<text>` in an `<svg>`; known `x-icon` names; pictures only from `/_blob/`; the
banned words (Grades 1-2: learner, model, train, data, label, classifier, confidence, algorithm, matched, evidence,
version, "the AI thinks / knows ..."; every band: ClassLab).

Warnings: UK spelling, sentences over 14 words, more than 90 words, a KEY line over 20 words, no visual.

## Tests

```bash
node --test tools/studio-mcp/test.mjs
```
16 tests: lesson ids in both numbering styles, path guards, the AI02 and PY01 contracts, the addendum applied once and
logged in `ADDENDUM.md`, the slide checks (a slide that carries its teaching passes; the benchmark's thin style and a bad slide are refused with every reason; band-aware words; batch writes),
the deck files, the review gate, the server over stdio, the probe against the pinned trick-card results, renamed answers and real-drawing SVGs, pins (near ties and wrong expectations refused; a changed engine answer caught), and the run log and scorecard. They
write only into a temp folder.

## Not in v0.1

- A deck brief for any module but AI02. `studio_get_rules deck-brief` says so, and what to do, for the others.
- Every stage after the decks: story, boards, lesson JSON, art. Those are the next stages of `docs/studio/MCP-FLOW.md`.
- Evals of the AI author and critic themselves (are the critic's verdicts the ones Suneet would give?). Planned.
- A hosted server. This one runs inside the session that uses it.
