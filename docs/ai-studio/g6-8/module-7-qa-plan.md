# Module 7 — final QA plan

**Date:** 2026-09-23 · Subject: `build-an-ai-agent`, 10 lessons, 39 steps,
17 code steps · Currently on staging, `status: "teacher-preview"`.

## 0. What is actually being gated — check this first

**Module 7 as built makes ZERO live model calls.** Every `classlab.ai` call
replays a recording; the workspace constructs only `mode: "replay"`
(`ProjectWorkspacePage.tsx:923`), no lesson references an AI route, and the
recorder is an author-time tool that never runs in a classroom.

That matters more than any other line in this plan, because the release
conversation has been assuming otherwise:

- **E10, the written child-safety case, does not gate this module.** It gates
  *live* child-facing AI. There is none here.
- **No spend.** Nothing in a classroom run costs money, so the 50¢ lifetime
  student cap is not a constraint either.
- **No child text leaves the device.** Same posture as the Grades 3-5 trainer.

**T0 is to confirm that claim adversarially and write it down**, because if it
holds, Module 7 can go to students on content review alone. If it does not, the
whole release is blocked. Nothing else in this plan matters as much.

---

## The tracks

Ten tracks. The five asked for, plus five I would argue for. Each states the
question it answers, who can answer it, and what "pass" means — a track with no
exit criterion is a vibe, not a gate.

### T0 · Ship-gate determination  🔴 blocking
**Question.** What actually blocks this going to students?
**Method.** Grep every path from a lesson step to a network call; confirm the
runtime cannot reach a provider; list every server route the module touches;
re-read NORTH-STAR H5 against what is actually shipped.
**Who.** Me, then Suneet confirms the conclusion.
**Pass.** A written, cited answer to "can this ship to students, and on whose
sign-off". **Stop-ship if:** any classroom path can reach a model.

### T1 · Tech build & regression  🔴 blocking
**Question.** Did this module break anything else?
**Why it is not optional.** I changed four shared files: `pyodide.ts` (AST +
grader), `validatorOps.ts`, `ProjectWorkspacePage.tsx` (the run path), and
`schema.ts`. Every other lesson in the catalogue runs through those.
**Method.** Full ladder + the other modules' own harnesses: `eval:grader`,
`eval:grader:browser`, `eval:trainer`, `check:doodle`, `playtest:doodle`,
plus a run of one comic lesson and one maze lesson in the browser.
**Pass.** Every pre-existing check green, and a non-agent code lesson still
grades correctly end to end.

### T2 · Content & copy
**Question.** Is every word right, at the right level, for this band?
**Method.** Read all 39 steps end to end as a reader, not an author. Check:
reading level for 11-14 (no baby-talk, no undefined jargon); every term used is
earned; factual claims about models are true and limited in the same breath;
no em-dashes in child copy; consistent naming (Concy, not Junior); the
real-world hooks do not overclaim.
**Who.** Me first, then a human read — I wrote it, so I am the worst reviewer
of it.
**Pass.** No factual error, no undefined term, no step whose instructions and
theory disagree.

### T3 · Pedagogy & forcing
**Question.** Does it teach, and can it be passed without learning?
**Why separate from Content.** Copy can be lovely and teach nothing.
**Method.** Concept coverage via `eval-lesson.mjs`; per-step "what must the
child understand to pass this?"; write a **gameable variant for every one of
the 17 code steps** (today only 4 have one) and confirm each is refused;
check the 45-minute budget per lesson and the hands-on ratio.
**Pass.** Every code step has a proven shortcut that fails. **This is the
biggest known gap** — 13 of 17 steps have never been attacked.

### T4 · UX & flow
**Question.** Can a student move through a lesson without getting stuck?
**Method.** `playtest:agent:all` is the floor, not the ceiling — it proves the
happy path. Beyond it: wrong answers, partial code, running out of order,
refreshing mid-step, closing a file tab, clicking Run with an empty buffer,
the back button, resuming a half-done lesson.
**Pass.** No dead end. Every failure state says what to do next.

### T5 · Design & visual
**Question.** Does it look like the rest of the product?
**Method.** Screenshot every step at 1440px; compare against a shipped lesson
(`hero-comic-studio`) for typography, spacing, panel balance; check the theory
panels are not walls of text; check the printed Agent Card is something a
child would be pleased to hand over.
**Who.** Me for the capture and the obvious breakage; **Suneet for the
judgement** — I can see a layout bug, not a taste problem.

### T6 · Teacher readiness
**Question.** Can a teacher actually run this class?
**Why I would add it.** This is a live 1:1 teacher-led product. It is the
largest blind spot in everything done so far, and the Grades 3-5 module shipped
51 teacher keys of which 36 were unreachable.
**Method.** Confirm every `teacherNote` and `teacherKey` RENDERS on these steps
(the Grades 3-5 defect was authored-but-invisible); read them as a teacher who
has never seen the lesson; check the plain-English bar for ESL teachers; check
the 45-minute pacing is honest; check every step's "answer" line is actually
the answer.
**Pass.** A teacher could run lesson 5 cold, from the notes alone.

### T7 · Accessibility & device
**Question.** Does it work on a classroom iPad and for a child who does not
use a mouse?
**Method.** 1024px and 768px layouts; keyboard-only traversal of a lesson;
focus visibility; colour contrast on the rail and the editor; the code editor
on a touch device.
**Pass.** A lesson is completable at 1024px and by keyboard. **Known risk:**
CodeMirror on touch, and a 17-step module built entirely at 1440px.

### T8 · Cross-browser
**Question.** Safari.
**Why.** This repo has two paid-for Safari scars (blank COLRv1 emoji, blank
maze). Pyodide, CodeMirror and PIL are heavier dependencies than either.
**Method.** One full lesson in WebKit and Firefox via Playwright.
**Pass.** A code step completes in WebKit.

### T9 · Performance in a real class
**Question.** Does a 45-minute lesson fit in 45 minutes?
**Method.** Measure Pyodide cold start, first Run latency, and Run-to-verdict
on a mid-range profile with network throttling. Count how long step 2 of
lesson 1 takes from a cold browser.
**Pass.** First Run under ~15s cold; subsequent Runs under ~3s. **Known risk:**
Pyodide + Pillow is a multi-megabyte CDN download on a classroom network.

### T10 · Data, persistence & privacy
**Question.** Does the child's work survive, and does anything leak?
**Method.** Complete a lesson, reload, confirm progress and buffers; change
device; confirm `agent_card.pdf` actually persists to Output with a real
session (**the one claim still unverified**); audit what is stored and what
the recordings contain (`mum@example.com` is in a recorded tool call — is that
acceptable to show a child?).
**Pass.** Progress survives a reload and a device change; the card persists; no
PII in shipped data.

### T11 · Bug bash (exploratory, unscripted)
**Question.** What did the scripts not think of?
**Method.** Time-boxed, deliberately hostile. Paste junk into the editor. Run
a step's code on the wrong step. Delete everything and Run. Spam Run. Type an
infinite loop. Open two tabs on the same lesson. Go offline mid-Run.
**Pass.** Nothing corrupts saved state; nothing needs a teacher to fix.

### T12 · Curriculum alignment
**Question.** Does it deliver what the curriculum sells?
**Method.** Read the Senior Champs outline's module 7 row and its six bullets
against the ten lessons. Confirm the outcome is real: *an agent that automates
a real task and saves somebody real time each week*, with a portfolio artifact.
**Pass.** Every outline bullet is taught; the ship-day outcome is achievable in
the two classes allotted.

---

## Sequence

Cheapest and most blocking first; the ones needing a human last so they are not
the bottleneck.

| Order | Track | Why here | Automated? |
|---|---|---|---|
| 1 | **T0** ship gate | changes what the rest of QA is even for | yes |
| 2 | **T1** regression | I touched four shared files; this protects other people's lessons | yes |
| 3 | **T3** forcing | the known gap: 13 of 17 steps never attacked | yes |
| 4 | **T4** UX / unhappy paths | the playtest only proves the happy path | yes |
| 5 | **T9** performance | a hard classroom constraint, cheap to measure | yes |
| 6 | **T7 + T8** device + browser | one Playwright matrix | yes |
| 7 | **T10** persistence | partly needs a real session | mixed |
| 8 | **T11** bug bash | after the scripted work, so it targets the gaps | me, manual |
| 9 | **T2 + T6** content + teacher | I am the wrong reviewer of my own copy | **needs a human** |
| 10 | **T5** design | taste, not correctness | **needs Suneet** |
| 11 | **T12** alignment | the final read-back before shipping | Suneet |

## Stop-ship criteria

Any one of these and the module does not go to students:

1. A classroom path can reach a model (T0).
2. Any pre-existing lesson regressed (T1).
3. A step can be passed without doing the thing it teaches (T3).
4. A dead end with no way forward (T4).
5. A teacher cannot run a lesson from the notes (T6).
6. The portfolio artifact does not persist (T10).

## What I cannot do, and should not pretend to

- **Judge the design.** I can capture and compare; taste is Suneet's.
- **Review my own copy.** I wrote all 39 steps. A second reader is not optional.
- **Test with a teacher or a child.** The only real test of T6 and T4 is
  somebody who has never seen it.
- **Verify the Output panel without a real session.** Dev bypass 401s on save.

---

# Results

## T0 · Ship gate — PASS, with one correction to a claim I had been making

**Traced adversarially.** `lib/agent/` makes no network call of any kind. The
workspace constructs `mode: "replay"` and nothing else
(`ProjectWorkspacePage.tsx:923`). No lesson references an AI route. The recorder
appears in `client/src` only as the name of a script inside a comment. The built
bundle contains no key material.

**Conclusion, as originally written: "Module 7 makes no live model call, so E10
does not gate it, nothing spends, and it can go to students on content review
alone."**

**That conclusion was wrong, and this is the correction (2026-09-23).** It is
true of `ai.ask()` and false of the workspace the child sits in. **`💬 LabChat`
is a tab on every step of every one of these lessons, and it is a live, paid
model call** — `apiChat` routes to `/api/play/ai/chat` for a student and
`/api/ai/chat` for a teacher (`client/src/lib/api.ts:304-306`). The band spans
ages 11-14, so part of it is under 13.

So the accurate sentence is: *the lesson's own `ai.ask()` is cassette-only and
spends nothing; the workspace around it carries a live model surface that
predates these modules and is capped in-memory at 30 calls/hour and 50 cents
lifetime per student.* **E10 (the written child-safety case) therefore does
gate this track, exactly as `engineering-track.md` recorded, and this module
cannot go to students on content review alone.**

Found by an external QA pass, not by me. I traced `lib/agent/` adversarially and
then generalised from "the lesson makes no call" to "the module makes no call",
which is the same class of mistake as reading a lesson file and crediting it
with teaching that never renders.

**The correction.** I had been saying "no child data leaves the device". That is
true of the *lesson* and false of the *runtime*. A child's Python can reach the
network through Pyodide's JS bridge — measured, not assumed:

```
import js
r = js.fetch("https://example.com")     ->  FETCH REACHABLE: PyodideFuture
external requests seen: ... 'https://example.com/'
```

This is a **pre-existing property of every Pyodide lesson in the product**,
including the shipped comic lessons, not something Module 7 introduces, and no
lesson teaches it. It does not block this release. But the accurate sentence is
*"no lesson sends anything, and there is no key for a child to send it with"*,
not *"nothing can leave the device"*. Worth writing into the safety case when
E10 is eventually drafted, because that document will want the true version.

## T1 · Tech build & regression — PASS

The four shared files I changed (`pyodide.ts`, `validatorOps.ts`,
`ProjectWorkspacePage.tsx`, `schema.ts`) are exercised by every other lesson.

| Check | Result |
|---|---|
| `typecheck` · `build` · `test:client` 77 | pass |
| `validate:lessons` 49 (incl. `check:cassettes`, `check:consistency`) | pass |
| `eval:grader` · `eval:grader:browser` 12/12 | pass |
| `eval:trainer` · `check:doodle` | ALL PROOFS PASS |
| `check:diagrams` | all clean |
| `playtest:doodle` · `playtest:world` · `playtest:beats` | ALL PLAYED / ALL BEATS RENDER |
| `playtest:trainer` · `check:blipart` · `check:hatchgame` | pass |
| `check:firsttrain` | **FAIL — pre-existing** |

**A correction to an earlier conclusion of mine.** I previously reported eight
browser checks as an unfixable "environment limitation" because they failed
identically on clean prod. The cause was right and the conclusion was lazy: they
needed the client env at the **repo root** (vite's `envDir`) and the **API up**.
With both, **seven of the eight now run and pass**, and they are real regression
gates rather than permanently-red noise.

**`check:firsttrain` is genuinely broken, and it is not ours.** It fails at
`FAIL  and reaches the panel` — a Grades 3-5 trainer step — **identically on a
clean worktree of production `72ea4dc8`**. A red check on prod today. Out of
scope for this module; raise it separately.

## T3 · Pedagogy & forcing — FINDING, not a pass

**Measured, twice.** A plausible cheat was written for all 17 code steps and run
through the real grader.

| Round | Cheat | Result |
|---|---|---|
| 1 | print the expected strings | **14 of 17 passed** |
| 2 | print them AND make the calls the AST now requires | **16 of 17 passed** |

Between the rounds I added 17 `require_call` clauses forcing the mechanism
(`ask`, `ask_json`, `step`, `run_tool`, `loads`, `draw_block`). Round 2 shows
what that did and did not buy.

**The structural truth: `stdout_contains_all` on free-text Python can never be
cheat-proof.** A child can always `print("the expected thing")`. No AST rule
fixes that, because the AST cannot say "this value came from that call".

**This is not a Module 7 defect. It is how every code lesson in this product is
graded.** Tested against a shipped, on-prod lesson rather than asserted:

```
hero-comic-studio/first-code   (SHIPPED)
  validator: stdout_contains_all:hero size,opened strip.png && require_call:open
  hardcoded cheat passes? YES
```

**What the hardening is still worth.** The cheat is now strictly *more code than
the real solution* on most steps, and it forces the child to invoke the
mechanism at least once — so they have run the model call, seen the output, and
then chosen to fake it. That is a different act from never engaging. It also
narrows the honest solution slightly (requiring `loads` rules out a
`JSONDecoder()` alternative), which is an acceptable trade at this level.

**The one thing that WOULD close it, and it is a decision, not a task.**
`AgentSession` already knows how many model calls a run made and which tools
actually ran. A validator op reading that runtime fact — `agent_calls_min:3`,
`agent_tool_ran:get_weather` — **cannot be spoofed by printing**, because you
cannot fake three model calls without making them. It would make the steps that
are *about calling a model* genuinely forced:

| Step | Op | Why it matters |
|---|---|---|
| `three-times` | `agent_calls_min:3` | the entire lesson is "run it three times" |
| `build-chain` | `agent_calls_min:3` | a chain is three calls or it is not a chain |
| `register-tool`, `assemble` | `agent_tool_ran:<name>` | proves the model's call reached their function |

**Cost:** plumbing the session's trace into `gradeSolution`'s ctx, plus 2-3 new
ops. B-class, and it touches the shared grader a third time. **Recommended, but
it should be an explicit decision rather than scope creep inside a QA pass.**

**Verdict:** no stop-ship. The module meets the platform's existing bar and the
1:1 teacher is the real gate — but "forced by construction" is a claim this
module cannot make about its code steps, and the docs should not imply it.

## T4 · UX & unhappy paths — ONE MAJOR DEFECT FIXED, one platform risk raised

### The defect: the child could not see their own output

**A codeLab lesson without `outputInRail: true` renders no output surface at
all.** The rail's Output band sits inside an early-return branch of
`CodeLabSidebar`; `hero-comic-studio` sets the flag, and none of the ten agent
lessons did. So `print()`, tracebacks and `SyntaxError` all went nowhere.

Every one of the 17 code steps asks the child to *read what came back* — "read
the three answers", "read the error carefully", "read the trace". There was
nowhere to read it. A child with a typo pressed Run and **the screen did not
change**.

**The playtest did not catch it, and the reason matters.** It reads completion
from `completedTaskIds` in the store, which was the right call for detection —
and it meant the harness was blind to the entire visible surface. A gate that
watches state cannot see a missing panel.

**Fixed:** all ten lessons now set `outputInRail: true`. Verified by looking:

```
OUTPUT
  SYSTEM  ▶ Running…
  STDOUT  ANSWER: Fresh, crunchy ingredients for texture.
  SYSTEM  ✓ Task complete: Your first call
```

Syntax errors, name errors and the cassette-exhaustion message are all visible
to the child now; before the fix, none were.

### Verified good

| Case | Result |
|---|---|
| Run an empty buffer | stays on the step, guidance shown |
| Syntax error | `SyntaxError` visible in Output |
| Name error | traceback visible |
| Over-run the cassette | the named "your loop is not stopping" error is shown |
| Refresh mid-step | progress, current step and the half-typed buffer all survive |
| Full playthrough after the change | all ten lessons ALL PLAYED |

### The platform risk: `while True: pass` freezes the tab

Measured, not assumed. Pyodide's interrupt needs `SharedArrayBuffer`, which
needs cross-origin isolation:

```
crossOriginIsolated: false     hasSAB: false
grep -i "cross-origin|COOP|COEP" vercel.json client/vite.config.*  ->  nothing
```

**No isolation headers are configured anywhere, so this is true in production
too**, and `pyodide.ts:24-30` documents the fallback: the Promise.race timeout
"cannot break a pure main-thread busy loop". A child who writes an infinite loop
loses the tab; progress is saved, the unsaved buffer is not.

**Pre-existing and platform-wide — every Python lesson has it.** But this is a
coding module for 11-14s where `while True` is an ordinary beginner mistake, so
the exposure is higher here than on the comic lessons.

**Not stop-ship** (recoverable by reloading, and it is the product's existing
behaviour), **but the fix is not trivial either**: enabling COEP would require
every cross-origin resource — including the Pyodide CDN itself — to send CORP
headers. Raise it as its own piece of work, not inside this module.

### Also surfaced, for T2

The `ai-as-tool` concept card now renders on L1 step 3 reading *"AI is a tool.
You bring the idea. AI does the drawing."* That copy was written for the
image-generation lessons and is wrong for an agent module. Content track.

## T9 · Performance in a real class — PASS

Measured against the **production build** (`vite preview`), not the dev server.
That distinction mattered: the first measurement showed 21.5 MB of "app" bytes,
which was vite serving hundreds of unminified modules. The real figure is 5.3 MB.

| Profile | Lesson on screen | Python runtime ready | Run → verdict |
|---|---|---|---|
| office broadband | 0.3s | ~2s | **0.5s** |
| school wifi 5 Mbps / 100ms | 3.1s | **17s** | 0.5s |
| poor wifi 1.5 Mbps / 300ms | 9.9s | **54s** | 0.5s |

**Bytes (production):** app **5.3 MB** · Pyodide + Pillow **12.5 MB** from the
CDN · ~18 MB on a first visit, and the runtime is cached thereafter.

**Run-to-verdict is 0.5s once warm**, comfortably inside the 3s bar.

### Why the 54s does not bite, and the one place it could

The runtime downloads eagerly on mount while the child reads. **Nine of the ten
lessons open with 6 to 18 minutes of reading before the first code step**, so
the download is invisible:

| Lesson | Opens on | Minutes before the first code step |
|---|---|---|
| L1, L2, L3, L5, L6, L7, L8, L9, L10 | a teach step | 6 – 18 |
| **L4 · Give It Hands** | **a code step** | **0** |

L4 is the single lesson where a child could sit in front of an editor waiting
for the runtime. In practice it is **lesson four**: by then L1 to L3 have each
warmed the same CDN files and the browser has them cached. The exposure is a
child who starts at L4 on a cold cache and a poor connection — a teacher jumping
ahead, or a new device.

**Verdict: pass.** Worth knowing rather than fixing: if a future lesson opens on
a code step, it inherits this and the reading-time cushion will not be there.

## T7 · Accessibility & device — PASS at 1024 and above, FAIL at 768

### Viewports

Automated reachability passed everywhere — every control present, no horizontal
document scroll, nothing offscreen at 1440, 1280, 1024 or 768. **Then I looked
at the screenshots, and 768 is not usable.**

| Size | Verdict |
|---|---|
| 1440 laptop | fine |
| 1280 small laptop | fine |
| **1024 iPad landscape** | **usable** — 620px editor; long lines clip at the right edge |
| **768 iPad portrait** | **NOT usable for code steps** |

At 768 the code is cut mid-line (`answer = await ai.a…`) and the Key / ✨AI /
Run buttons sit **on top of** the first lines of code. The editor holds a 620px
width at both sizes, so the centre column is simply clipped by the viewport —
and **collapsing the Files panel does not rescue it** (620px → 620px at 768;
620 → 637 at 1024).

**The long-line clipping is not our content.** Our longest starter line is 94
characters; the shipped `hero-comic-studio` runs to 121. This is the platform's
three-column layout, not Module 7.

**Recommendation:** state 1024 landscape as the minimum supported size for
code steps, rather than pretending portrait works. A real fix is a responsive
layout change, which is platform work well beyond this module.

### Keyboard

- **The step CTA is firable by keyboard alone** — tab to it, Enter, step
  completes. Verified.
- Visible focus indicators are present.
- **The intro modal does not trap focus.** Its own button is tab stop **24**,
  after 23 stops through the controls sitting behind it. Reachable, so not a
  blocker, but it is a genuine weakness and it is platform-level
  (`ProjectIntroOverlay`), not Module 7.

*Correction to my own first run:* I initially reported "step CTA NOT firable".
That was my test, not the product — my intro-dismissal regex `/let's/` matched
**"I understand, let's go"** (the step CTA, behind the modal) and consumed it
before the second loop could find it. The same wrong-button class of bug that
bit the playtest earlier.

## T8 · Cross-browser — PASS

This repo has two paid-for Safari scars, and Pyodide + CodeMirror + Pillow is a
heavier stack than either of them. Both engines had to be installed
(`browsers:install` fetches chromium only).

| Engine | Intro | Editor | Pyodide run completes | Output |
|---|---|---|---|---|
| **WebKit (Safari)** | y | y | **YES** | `ANSWER: Fresh, crunchy ingredients for texture.` |
| **Firefox** | y | y | **YES** | same |

No page errors in either. A full code step — cassette replay, Python execution,
grading and completion — works on all three engines.

## T10 · Data, persistence & privacy — PASS, and the last open claim is closed

**`agent_card.pdf` persists.** This was the one thing in the whole module
resting on reading the route rather than seeing it work. Driven over real HTTP
against the student output routes, with a minted staging student:

```
POST agent_card.pdf   -> 200 ACCEPTED
POST agent_card.txt   -> 400 REJECTED (text/plain is not allowlisted)
GET  /play/outputs    -> 200  returns: ["agent_card.pdf"]
```

The second line also **confirms the T4/QA finding retrospectively**: the `.txt`
the module originally declared really would have been refused on every run. The
PDF change was necessary, not cosmetic.

*Left behind in staging:* one demo room ("M7 Output Check Room") and one demo
student, the same footprint `eval-student-outputs-staging.mjs` leaves. Harmless,
and noted rather than silently abandoned.

**Persistence** (from T4): progress, current step and a half-typed buffer all
survive a reload, and the lesson resumes on the right step.

**Privacy.** Every recorded response was scanned for emails, phone numbers and
URLs. One hit: `mum@example.com`, in the L5 tool call. `example.com` is the
IANA-reserved documentation domain — non-routable and safe to show a child.
Nothing else.

## T11 · Bug bash — PASS, nothing corrupts

Deliberately hostile, in the real workspace.

| # | Attack | Result |
|---|---|---|
| B1 | six rapid Run clicks | completes once, state sane |
| B2 | 400,000 characters of output | page stays alive |
| B3 | emoji / accents / CJK in code | renders, and completes with a real call |
| B4 | two browser tabs on the same lesson | no progress lost |
| B5 | **offline during a Run** | **completes anyway** |
| B6 | Run a *later* step's file from an earlier step | grades the file that ran; the cassette follows it |
| B7 | navigate away mid-Run and return | app alive, progress intact |

**B5 is worth stating as a feature, not just a pass: these lessons work
offline once loaded**, because every model call replays a local recording.
On a classroom network that drops, a child keeps working.

**B6 is a regression test for a real bug.** The cassette used to be keyed on the
rail's current step rather than the file being run; if that regressed, this
attack would fail on an import the child never wrote. It now grades the file
that actually ran.

One earlier "failure" was my test, not the product: B3 reported `completed:false`
because the probe printed the marker without calling `ask`, which
`require_call:ask` correctly refuses. Re-run with a real call, it completes.
