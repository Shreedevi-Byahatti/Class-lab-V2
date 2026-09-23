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

## Review of the five fixes themselves

Before gating anything, the fixes deserve the same scepticism. Three hold, one
was papering over a platform limit, and one was shipped without being looked at.

**Fix 1 · CTA labels → `Open <task.id>.py`. Holds, but it is a workaround.**
For Python lessons the editor filename is **hardcoded** as `${task.id}.py`
(`ProjectWorkspacePage.tsx:531-536`); a lesson cannot name its own file. So
renaming 15 labels to match was the only option that did not touch a 2,200-line
component. The cost is that **task ids are now child-visible filenames** —
`asked-back.py`, `write-spec.py` — and they were chosen as ids, not as names a
twelve-year-old reads. Adding a `filename` field is a B-class change to a heavy
file for a cosmetic gain, so the honest resolution is an **authoring rule**:
*a task id is a filename; name it like one.* Not worth re-freezing ids now.

**Fix 2 · L1 gated on `ANSWER:` instead of `sandwich`. Holds, with a caveat
worth stating.** The step now checks a marker the child's own code prints, so it
survives re-recording. It is also **weaker forcing** — `require_call:ask` plus a
printed literal would pass. That is acceptable *only because this is a declared
run-as-is step where the starter is the solution and there is nothing to force*.
The same trade on a real code step would be wrong.

**Fix 3 · run-as-is assertion. Holds, and is the load-bearing one** (see G-B).

**Fix 4 · cassette keyed on `activeTab.id`. Correct, but it treats the symptom.**
Three call sites independently answer "which task is this run about?" and one of
them disagreed. Copying the right selector into the third site leaves three
copies that can drift again. G-D is the actual fix.

**Fix 5 · Agent Card as PDF. Right call, shipped with a defect I did not look
at.** The first version drew `value[:70]`, truncating by character count on a
1000px page, so the child's own Job sentence was clipped mid-word — *"whether
the garde"* — on the document they hand to a real person. Found only by
rendering the page and looking at it, which is the "view before claim" rule I
had skipped. **Now fixed:** the lesson is given a `draw_block` helper that wraps
with `textwrap`, the page is taller, and the rendered card shows all eight
sections complete with nothing cut. Re-verified by rendering it again.

*The alternative considered and rejected:* adding `text/plain` to the output
allowlist. It is arguably safe (unlike the `text/html` and `image/svg+xml` the
comment warns about, plain text is not active content), but it is a C-class API
change that widens what any play-token holder can store in a public-read bucket,
to rescue a worse artifact. A printable PDF is the better handover anyway.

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

## G-B · ~~A re-recording may not silently break a validator~~ — CUT

**This gate was wrong and the experiment killed it.** Recorded here because the
reasoning is the useful part.

The plan proposed a recorder pre-flight: before overwriting a recording, check
every `stdout_contains_all` string the affected steps depend on, and refuse the
re-record if the new response no longer contains one.

Then I tested the assumption it rests on — that nothing else catches this. I
corrupted a real recording (removed "Job done" from `agent-l6-chain`, the exact
L1 failure mode on a step that is not run-as-is) and ran the existing harness:

```
✗ agent-l6-chaining · build-chain
14/15 lesson forcing pairs proven
```

**`eval-agent` already catches it, and catches it better.** It runs the real
solution through the real grader, so it sees `require_except`, `pdf_valid`,
`files_exist` and every AST op. A string-containment pre-flight sees none of
those and would have been a second, weaker copy of a check we already have.

**So defect 2 was never a missing gate. It was caused entirely by defect 3.**
L1's broken validator was invisible only because `eval-agent` skipped
run-as-is steps. Close that hole and the same harness that just caught the
corrupted chain would have caught L1 on the day it broke.

**What replaces G-B: one line in the ladder.** `eval:agent` runs after any
re-record, before the recording is committed. No new gate, no new heuristic,
no second source of truth about what a lesson expects.

**The coupling manifest is still worth printing.** Five validators depend on
recorded model text, and every one is load-bearing — expecting the parsed value
is what proves the child parsed it rather than printing a marker:

| Step | Expects | Why the coupling IS the forcing |
|---|---|---|
| `handle-it` | `Vacuum the living room` | proves they parsed the reply |
| `vague-vs-sharp` | `Morning` | proves the sharp prompt constrained the answer |
| `register-tool` | `Delhi` | proves the model's argument reached their function |
| `build-chain` | `Job done` | proves the third chain step ran |
| `the-gap` | `rain` | proves output happened at all |

`check:cassettes` should print that list so an author re-recording knows what
they are touching. Informational, not a gate — the gate is `eval:agent`.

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

## G-D · ~~One question, one answer~~ — DOWNGRADED  *(defect 4)*

The plan claimed "three call sites answer the same question and one disagreed",
and proposed extracting `taskForRun()`. I then counted them.

The run path is now **internally consistent**: every site that asks which file
is being run or graded reads `activeTab.id` — `:780` (the code), `:904` (the
cassette, after the fix), `:1011` (the grade), `:1030-1041` (complete, unlock,
advance), `:1069`. The other `currentTaskId` references answer a **different
question** — which step the student is NAVIGATED to, for timers, restore and the
step rail. Those two questions are both legitimate and they are not duplicates.

So the original diagnosis was imprecise. The bug was not three copies drifting;
it was **one site answering a run-time question with the navigation answer**.
That single site is fixed, and the run path now has exactly one answer.

**Extracting a helper would be refactoring a 2,200-line component to prevent a
hypothetical regression.** The guard that already exists is better: the playtest
caught this bug once, and it would catch it again for the same reason — the
wrong cassette means the import fails, the step does not complete, and the run
goes red. Cheap, real, already running.

**Downgraded to:** the comment at `:898` explaining WHY the keying is
`activeTab`, which is committed, plus `playtest:agent` as the regression guard.
Revisit only if a fourth consumer appears.

## G-E · A declared output must be storable  *(defect 5)*

**Rule.** If a lesson declares `outputs.primary`, its extension must map to a
mime type the output route actually accepts. The allowlist is
`play.routes.ts:577` — `image/png · image/jpeg · image/webp · image/gif ·
application/pdf`. **`text/plain` is excluded deliberately** (public-read bucket,
no client-chosen active-content URLs), which is why `agent_card.txt` could never
have persisted.

**Where.** Same consistency check as G-A.

**How, revised after testing it.** The first idea was to regex the enum out of
`play.routes.ts`. That parses, but there are **two** `mimeType: z.enum([...])`
in the file — the image route and the code-output route — and a gate that picks
"the second one" breaks silently the day someone adds a third. So: **export a
named `CODE_OUTPUT_MIME_TYPES` from the API, build the zod enum from it, and
import it in the gate.** One source of truth, no parsing, and the failure mode
is a compile error rather than a gate quietly reading the wrong list.

**Cost.** ~25 lines plus a one-line API export. Repo-wide; only `comic-origin`,
`hero-comic-studio` and `agent-l10-handover` declare outputs today, all PDFs.

---

## G-F · Playing is part of done, not a special occasion  — BUILT

**Done.** `pnpm playtest:agent:all` (`scripts/agent-playtest-all.mjs`) brings up
vite and the API, plays, and tears both down. The ladder is written into
`engineering-track.md`.

The setup script exists because **a playtest that is hard to start correctly is
a playtest nobody runs**, and the first three attempts here failed for
environment reasons and none for lesson reasons: the client env was in
`client/.env.local` when vite's `envDir` is the repo root, and the API was down,
which leaves Run a silent no-op because these lessons render no console drawer.

**Its most important behaviour is refusing to run.** CLAUDE.md section 4: `.env`,
`api/.env` and `client/.env` all still point at PRODUCTION Supabase, so an API
started by accident with those would let a playtest write to real classroom
data. The script therefore:

- reads staging credentials **only** from `.env.staging` (`STAGING_*`), never
  falling back to `api/.env`;
- compares the resolved URL against every Supabase URL in the production env
  files and **aborts on a match**;
- passes **no** AI provider key to the API, so nothing can spend.

Both abort paths are tested and exit 2:

```
ABORT: the staging Supabase URL is identical to one configured in a production env file.
Refusing to start an API that would write to real classroom data.
```

---

## Sequencing

| Order | Item | Why |
|---|---|---|
| 1 | **G-C** (closed set) | ~10 lines, and it is the meta-gate. The G-B experiment proves it alone prevents BOTH defect 2 and defect 3 |
| 2 | **G-A + G-E** (one consistency script + one API export) | cross-field comparisons, repo-wide, both measured at zero blast radius |
| — | **G-F** | a ladder line and a setup script, no code risk |
| ~~—~~ | ~~G-B~~ | **cut.** `eval:agent` already does it, and sees the ops a string check cannot |
| ~~—~~ | ~~G-D~~ | **downgraded.** The run path is already internally consistent; `playtest:agent` is the guard |

**Two gates and a doc line, down from six.** Every cut came from measuring the
premise instead of trusting it: one from corrupting a recording, one from
counting the call sites, one from parsing the enum and finding two of them.

## A defect this review introduced, and caught

Making L10 print a PDF left L8 writing `agent_card.txt` while telling the child
it was *"the document you hand over in lesson 10"* — two different files,
presented as one. Fixed by naming L8's output what it is: **a draft**, which
lesson 10 finishes and prints. Worth recording because it is the ordinary cost
of a late change to an artifact that accretes across lessons, and nothing
automated would have caught it: both files exist, both steps pass, and only the
copy was lying.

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
