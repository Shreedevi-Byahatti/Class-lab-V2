# Turning the five playthrough defects into gates

**Date:** 2026-09-23 · Status: plan · Scope: Module 7 (Build an AI Agent), with
three of the five gates repo-wide.

Playing all ten lessons in the real workspace found five defects. Every one of
them passed `typecheck`, `build`, `validate:lessons`, `check:teacher-key`,
`test:client`, `eval:grader` and `eval:agent`. That is the finding worth acting
on — not the five bugs, which are fixed.

## The pattern

**Every gate tested the artifact. None tested the experience.**

| # | Defect | What every gate saw | What a child would have hit |
|---|---|---|---|
| 1 | 15 of 17 CTAs named a file that does not exist | a valid string | "Open ask_json.py" opens `naive-parse.py` |
| 2 | L1 step 2 uncompletable after re-recording | a valid validator, a valid cassette | no way past step 2 |
| 3 | `eval-agent` skipped run-as-is steps | 15/15 green | see #2 — it was invisible |
| 4 | cassette keyed on `currentTaskId`, graded on `activeTab.id` | typecheck green | correct code fails on an import they never wrote |
| 5 | `outputs.primary` was a `.txt` the route cannot store | a valid field | Output panel reads 0; no portfolio artifact |

Three of the five are **cross-field consistency** bugs: two things that must agree
were never compared (label↔file, validator↔recording, declared output↔what the
API accepts). One is a **coverage hole** in the harness. One is **two call sites
disagreeing** about the same question.

So the gates below are mostly cheap static comparisons. The expensive one —
actually playing — already exists and is the reason we know.

---

## G-A · CTA labels must name a file that exists  *(defect 1)*

**Rule.** If a code task's `cta.label` names a file, that file must be the one
the step opens (`<task.id>.py`, or the declared `cta.openFile` for web steps).

**Where.** `scripts/lesson-consistency-check.mjs`, wired into `validate:lessons`.

**Blast radius: none.** Measured across the whole catalogue: **28 labels name a
file, 0 mismatch today.** The gate locks in an invariant the repo already holds
and would have caught all 15 of mine.

**Cost.** ~20 lines, static, milliseconds.

---

## G-B · A re-recording may not silently break a validator  *(defect 2)*

This is the subtle one and the naive version is wrong.

**The naive rule** — "a validator must not expect text that came from the model"
— is wrong, because that coupling is often exactly what forces the concept.
Measured on today's lessons, **5 validators are coupled**, and each is
load-bearing:

| Step | Expects | Why the coupling is the point |
|---|---|---|
| `handle-it` | `Vacuum the living room` | proves they PARSED the reply, not just printed a marker |
| `vague-vs-sharp` | `Morning` | proves the sharp prompt actually constrained the answer |
| `register-tool` | `Delhi` | proves the model's argument reached their function |
| `build-chain` | `Job done` | proves the third chain step ran |
| `the-gap` | `rain` | proves output happened at all |

Banning that would make the steps weaker. **The real defect is not coupling —
it is coupling that nobody is told about when the recording changes.**

**Rule.** `record-cassettes.mjs` gains a pre-flight: before overwriting a
recording, collect every `stdout_contains_all` string in every step that uses
that cassette, and **refuse the re-record if the new response no longer contains
one of them**, naming the step. The author then fixes the lesson or re-provokes
the turn — the same "change the lesson, never hand-write the turn" rule the
recorder already enforces, extended to the lesson's own expectations.

**Plus** `check:cassettes` emits the coupling manifest, so the list is visible
rather than discovered.

**Cost.** ~40 lines in the recorder. Catches exactly the L1 failure at the
moment it is created, instead of a fortnight later in a classroom.

---

## G-C · No code step may be silently uncovered  *(defect 3)*

**Rule.** `eval-agent` asserts a closed set:

```
code steps with a validator  ==  forcing pairs  +  declared run-as-is steps
```

A step that falls out of both is a hard failure, not a quiet `continue`.
Declaring `starter === solution` exempts a step from the *forcing pair* and from
nothing else — its starter must still pass its own validator.

**Status.** The run-as-is assertion is **already built and passing 2/2**; the
closed-set count is the remaining line.

**Cost.** ~10 lines. This is the gate that would have surfaced defect 2 on its
own.

---

## G-D · One question, one answer  *(defect 4)*

The run path asked "which task is this?" **three times** and one of them
disagreed: the code that runs is `codeBuffers[activeTab.id]`, the code that
grades is `activeTab`'s task, and the cassette was resolved from
`project.currentTaskId`.

**Rule — the fix is structural, not a test.** Extract

```ts
export function taskForRun(lesson, activeTabId, currentTaskId): Task | undefined
```

into a small pure module, use it at all three sites, and unit-test it in
`test:client`. A test on the 2,200-line component would be brittle; a pure
function cannot drift.

**Cost.** ~30 lines plus tests. Removes the class of bug rather than the
instance — *enable, don't script*.

---

## G-E · A declared output must be storable  *(defect 5)*

**Rule.** If a lesson declares `outputs.primary`, its extension must map to a
mime type the output route actually accepts. The allowlist is
`play.routes.ts:577` — `image/png · image/jpeg · image/webp · image/gif ·
application/pdf`. **`text/plain` is excluded deliberately** (public-read bucket,
no client-chosen active-content URLs), which is why `agent_card.txt` could never
have persisted.

**Where.** Same consistency check as G-A, reading the enum **out of the API
source** rather than restating it, so the two cannot drift.

**Cost.** ~25 lines. Repo-wide; only `comic-origin`, `hero-comic-studio` and
`agent-l10-handover` declare outputs today, and all three are PDFs.

---

## G-F · Playing is part of done, not a special occasion

`pnpm playtest:agent` exists and plays all ten lessons. It is the only gate that
found any of this, and it needs three things to stay useful:

1. **It runs before any lesson is called done** — added to the module's gate
   ladder in `engineering-track.md`.
2. **It needs the API up against staging.** `.env.staging` + no AI keys loaded.
   Worth a `pnpm playtest:agent:setup` that starts both servers correctly, since
   the three failed attempts at the start were all environment, not lessons.
3. **Its assertions read the store, not the screen.** These lessons render no
   console drawer, so `"Step complete"` never appears in the DOM. Anyone writing
   a new playtest will hit this; it is written down in the script's header.

---

## Sequencing

| Order | Item | Why first |
|---|---|---|
| 1 | **G-C** (closed set) | 10 lines, and it is the meta-gate: it makes the harness admit what it is not checking |
| 2 | **G-A + G-E** (one consistency script) | both are cross-field comparisons, both repo-wide, both zero blast radius today |
| 3 | **G-B** (recorder pre-flight) | the highest-value one, and the only one that needs real design |
| 4 | **G-D** (`taskForRun`) | touches a heavy shared file, so it goes last and alone, with the playtest as its proof |
| — | **G-F** | documentation + a setup script, no code risk |

Estimated: G-A/C/E in one sitting, G-B in one more, G-D on its own branch.

## What is deliberately NOT gated

- **Whether a lesson TEACHES anything.** No gate can check that a child
  understood; the forcing pair and the gameable variants are as close as
  mechanism gets, and a human reading the lesson is still required.
- **Whether the output actually persists.** Confirmed locally only as far as
  "a valid PDF is produced". The save needs an authenticated session, so the
  Output panel is unverifiable under dev bypass. That one is a **manual check on
  staging**, named in the handover rather than pretended away.
- **The eight browser playtests that fail on clean prod.** They fail identically
  with none of our code and are an environment limitation; fixing them is its
  own task, not this one.
