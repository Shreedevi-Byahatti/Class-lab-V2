# Source — BrightChamps "Coding Fundamentals" G1–2 (current lessons)

The **original, as-shipped** BrightChamps Coding Fundamentals curriculum — the source
material we're transforming into ClassLab's new 10-project storyline module
(see [`../coding-fundamentals-10project-module.md`](../coding-fundamentals-10project-module.md)).

This is the *reference* / ground truth. We read **from** here; we do not edit these.

## ⚠️ These files are local-only (gitignored)
The PDFs + CSV (~31 MB, proprietary BrightChamps decks) are **not committed** — the local
`.gitignore` excludes `*.pdf` / `*.csv`. Only this README is tracked. To repopulate on
another machine, drop the files from the BrightChamps source back into this folder.

## Contents
| File | What it is |
|---|---|
| `New Demo Conversion - Coding Fundamentals.csv` | The 10-session module map: per-session title, Code.org lab, concept, and the teaching-package links (Preface / Lesson Plan / Session Notes / Assignment / Parent-Comms). The skeleton/index for everything below. |
| `LC_CodingFundamentals_SessionPlan#1–10 (US).pdf` | The full per-session teacher decks (warm-up → problem story → teacher activity → pace-differentiated student activities → assessments/checkpoints → project build → wrap-up). |

## The 10 sessions (the concept ladder)
Sessions 1–5 confirmed from the decks; 6–10 from the CSV (decks present, not yet deep-read).

| # | Session | Code.org lab | Core concept(s) |
|---|---|---|---|
| 1 | Geometric Shapes | Artist Lab | Commands / "what is code" / block-based coding |
| 2 | Hungry Robot | Play Lab | Sequence & algorithm |
| 3 | Customized Photo Frame | Artist Lab | Bug & debugging |
| 4 | Steve & Alex Friendship | Play Lab | Events + story creation |
| 5 | Birthday Dance Party | Dance Lab | Events + loops |
| 6 | Flappy Bird | Flappy | Events + variables + sound |
| 7 | Car Game | Sprite Lab | Conditionals + events + variables + IPO |
| 8 | Wizard Game | Sprite Lab | All primitives (apply/synthesize) |
| 9 | Wonders of the World | Sprite Lab | Sprites + events + nested loops |
| 10 | Sunrise & Sunset | Game Lab | Draw loop + conditionals |

## Per-session deck anatomy (carried into our authoring)
Each deck follows a fixed shape worth preserving as we transform:
- **Warm-up** (revise last session) → **Problem Statement** (a story hook) → **Solution** (the artifact preview)
- **Teacher's Activity** (concept taught off-platform first) → **Student Activity** (Code.org login + guided build)
- **Pace differentiation everywhere**: every activity/project has Slow / Medium / Fast variants
- **Assessment + Checkpoint** after each block (score 0–3 / 4–5 / 6–8 → re-teach / continue)
- **Project build** (the session's shareable artifact) → **Fun Activity** (break) → **Wrap-up** (name the concepts)

> Note: the source is built on Code.org's creative labs (Artist / Play Lab / Dance / Flappy /
> Sprite Lab / Game Lab). ClassLab's engine is maze-centric today — the transformation work
> (re-skin into ClassLab idiom vs. grow new creative canvases) is the open fork tracked in
> the module doc.
