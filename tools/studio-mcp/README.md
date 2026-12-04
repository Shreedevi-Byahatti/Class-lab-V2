# Lesson Studio MCP (v0.1, the deck stage)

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
| `studio_get_rules` | `deck-brief`, `lesson-rules`, `examples-brief`, `addendum`, `fact-check`, `curriculum-readme` |
| `studio_get_curriculum` | The lesson contract from `docs/curriculum-v2/*.csv` with `addendum.json` applied; changed skills keep their original |
| `studio_get_benchmark_deck` | The old Module 8 decks: an outline, or one slide's HTML |
| `studio_write_doc` | `MODULE-PLAN.md`, `OPEN-QUESTIONS.md` in the module folder |
| `studio_write_slide`, `studio_remove_slide`, `studio_set_deck` | The deck files, in the claude.ai Slides format. A slide that breaks the format or the words rules is refused with the reasons |
| `studio_check_deck` | The whole deck: slides, order, sections, the brief's shape |
| `studio_preview_deck` | `index.html` (slides with notes) and a JPEG per slide, plus anything that leaves the slide |
| `studio_probe_ai` | The real picture AI (`client/src/lib/trainer/engine.ts`): what it says, the example it was most like, near ties |
| `studio_record_critique` | A critique file and its findings (P0, P1, P2); re-checks resolve findings |
| `studio_status` | One lesson or the module |
| `studio_save_work` | Commit the module folder and push the work branch, no PR: unfinished work is safe on GitHub |
| `studio_publish_for_review` | Commit the module folder, catch up with the review base, push the work branch, open or update the PR. `dry_run` shows the body |
| `studio_get_feedback` | The PR's reviews and comments; a merged PR approves the pass |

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

Errors (the slide is not written):
- one `<section id>` that matches the file, nothing around it, the notes `<aside>` last, starting `KEY:`, at most
  4000 characters;
- inline px styles only: no `class`, `<style>`, `<script>`, `margin`, `em`, `var()`, `z-index`; fonts of 24px or more;
  at most 200 elements;
- no em dash; no `<text>` in an `<svg>`; known `x-icon` names; pictures only from `/_blob/`;
- the banned words (Grades 1-2: learner, model, train, data, label, classifier, confidence, algorithm, matched,
  evidence, version, "the AI thinks / knows ..."; every band: ClassLab).

Warnings: UK spelling, sentences over 14 words, more than 60 words, no visual. Run over the 169 benchmark slides, the
checks raise one error (lesson 8's `g2-tiny` has no `KEY:` line) and 17 warnings.

## Tests

```bash
node --test tools/studio-mcp/test.mjs
```
11 tests: lesson ids in both numbering styles, path guards, the AI02 and PY01 contracts, the addendum applied once and
logged in `ADDENDUM.md`, the slide checks (a benchmark slide passes, a bad slide gets every reason, band-aware words),
the deck files, the review gate, the server over stdio, and the probe against the pinned trick-card results. They
write only into a temp folder.

## Not in v0.1

- A deck brief for any module but AI02. `studio_get_rules deck-brief` says so, and what to do, for the others.
- The examples pass's own checks (beyond the probe), and every stage after the decks: story, boards, lesson JSON,
  art. Those are the next stages of `docs/studio/MCP-FLOW.md`.
- A hosted server. This one runs inside the session that uses it.
