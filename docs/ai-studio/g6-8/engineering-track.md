# AI Studio · Grades 6-8 — engineering track

Companion to [`DESIGN.md`](./DESIGN.md) and
[`module-7-lessons.md`](./module-7-lessons.md). Blast-radius classes per
CLAUDE.md §2; every `api/` touch runs the release-verification protocol; every
C item gets the adversarial critic pass + a written rollback; every AI item
gets quality + child-safety + cost evals.

**Current focus: Phase 0 only.** Phases 1 and 2 are recorded so the sequence
is designed, not started.

**The ordering law for this track, learned from the module next door:**
> The stage ships **before** the lessons. Grades 3-5 authored four lesson
> specs against a `stageConfig` surface that was never built; `TrainerConfig`
> is `.strict()`, so those specs are not "slightly off" — they are
> unauthorable, and that module has been stuck at 5 of 9 lessons since
> (`../STATE-2026-09-22.md` §1). No `oracle-l*.json` is written until the knob
> it needs exists in the schema.

---

## Phase 0 — Module 7 (no generative infrastructure, no new gate)

Module 7 has **no model API, no child text leaving the device, no camera, and
no spend**. It does not trip NORTH-STAR H5 and can start immediately.

| # | Item | Class | Notes |
|---|---|---|---|
| **G1** | **`client/src/lib/oracle/engine.ts`** — n-gram next-word predictor, pure TS, zero dependency. `tokenize · build · nextDistribution · sample · generate · evaluate` per `module-7-lessons.md` §2.1 | B | **Deterministic given (drum, n, wobble, seed)** and **exact provenance** are the two non-negotiables. Same file runs in the browser and in the node harness — the property the Grades 3-5 engine won on, and the reason CI can assert pedagogy at all |
| **G2** | **`scripts/eval-oracle.ts`** (`pnpm eval:oracle`) — the proof harness. Runs the real engine over every authored drum and asserts the teaching outcome | tooling | **Written and passing BEFORE the lesson JSON it proves.** Per-lesson proofs listed in `module-7-lessons.md` §2.4. This is the single biggest reason this module will be cheaper than the last one was |
| **G3** | **`stages/OracleStage.tsx`** + `registry.tsx` + `STAGE_TYPES` + `.strict()` `OracleConfig` in `schema.ts` + `AppLabPanel` switch | B | Screen anatomy in §2.2: Drum · Cabinet · Dials · **Next-Word Panel** · Ledger · Honesty Card drawer. Stage type 18 |
| **G3a** | **Modes + gates**, all four modes and the full gate vocabulary (§2.3) landed together | B | `tune · trace · test · stand`. **`stand` is the inspection finale** — the child judges the machine; every queue carries a confident wrong answer; blind agreement fails. Asserted in G2 |
| **G3b** | **Provenance UI** — tap an output word, the drum highlights every source line | B | L5's entire lesson. Not a nicety: it is what turns "it made this up" from a claim into something the child verifies |
| **G4** | **The Honesty Card** — accreting artifact + print CSS | B | **On screen from Lesson 2**, deliberately, because the Grades 3-5 Ghost Map was scheduled last and never shipped |
| **G5** | **Persistence on the `lib/doodle` append-only ledger** (`fold.ts`), extended for drums / dial settings / card lines | B | Chosen over `blipCarry`: newer, evidence-shaped, already survives a change of device, and it is the cleanest expression of NORTH-STAR commitment 2 in the repo. Verify no new API route is needed before committing to this — if one is, release-verification applies |
| **G6** | **Authored drum packs** — starter, three voice drums, the bias pair, the held-out splits | A | Author-time designed, headlessly proven (G2). Copyright-clean original or public-domain text only |
| **G7** | **Validators extended to this module**: `check:doodlevocab`, `check:doodleassess`, `check:doodlepacing`, `check:doodletitles` | tooling | All four are engine-agnostic and all four exist because of a shipped defect. **Adopted on day one rather than earned the hard way.** Each currently hardcodes the `doodle-l*` list — extend the scope, do not fork the script |
| **G8** | **`validate:lessons` rules for this module**: one-name (ORACLE), the `say` word cap, dangling diagram keys, bare beats | tooling | Same rules the `blip-*` module has; parameterise rather than copy |
| **G9** | **`scripts/module-7-g68-playthrough.mjs`** (`pnpm playtest:module7g68`) — opens EVERY oracle step in a real browser and finishes it | tooling | Non-negotiable. Four Grades 3-5 steps once shipped that **no input could complete**, through typecheck, validate and eval all green |
| **G10** | **Teacher layer renders on `oracle` steps** — verify before lesson two is authored | B | Grades 3-5 authored 51 `teacherKey` lines of which 36 were unreachable, because `lesson.stage === "trainer"` sits inside `isMathStage` (`ProjectWorkspacePage.tsx:2097`). Check the new stage's classification **once, at the start**, not after nine lessons of invisible work |
| **G11** | **Catalog wiring** — curriculum `coding-g6-8-paid` + module `how-machines-talk` + **the `courses.json` listing** + gen-catalog + entitlements | **C** | Third paid program. **Ids freeze at first publish (ADR-001).** The missing-`courses.json` orphan bug already bit math-g5/g6 — do not repeat it |
| **G12** | **`ai_studio_*` student_events for this module** + include the authored `misconception` in the `quiz_answer` payload | **C** | API contract change; release-verification protocol. The misconception field is one line of very high leverage and is still outstanding from the Grades 3-5 track (E7) |

### Sequencing within Phase 0
```
G1 ─► G2 ─► (proof for L1 passes) ─► G3/G3a/G3b ─► G10 check ─► L1 authored
                                            └─► G4, G6, G7, G8, G9 land alongside
G11 + G12 land before the first lesson is published, not before it is authored
```

---

## Phase 1 — HARD GATE before any Module 8 lesson

Module 8 puts a **real LLM in front of an eleven-year-old**. Nothing in it is
authorable until this phase closes.

| # | Item | Class |
|---|---|---|
| **G20** | **The WRITTEN child-safety case + evals** — the same E10 that already gates the Grades 3-5 M8, still unwritten, and it also regularises the already-live student Concy chat + image routes (`api/_routes/ai.routes.ts:39,67,85,120`). Plus the NORTH-STAR H5 amendment, per H5's own amendment rule | **doc gate for G21-G24** |
| G21 | Input/output moderation + blocklist + `policy.ai_*` events via policySink | **C + AI** |
| G22 | Age-band parameterisation of the aiAssist personas — they currently hardcode **grades 9-12** | **AI** |
| G23 | Rule-card composer: the child's rules compiled **server-side** into the system prompt, so child text is never raw injection; plus a response-shape verifier | **C + AI** |
| G24 | **Per-student eval-set runner** — M8's signature feature: the child's own ten questions with known-good answers, run against their bot after every rule change, scored and logged | B + AI |
| G25 | **Spend caps re-sized.** The 50¢ **lifetime** per-student cap is in-instance memory (`api/_utils/limits.ts:30-33`) — a bounded leak on multi-instance serverless and nowhere near an eight-lesson chat module. Needs a per-module allowance, a teacher top-up, and durable accounting | **C (money)** |

**G20 and G25 are the two that will actually delay Module 8**, and both are
knowable now. Starting G20 during Phase 0 is the cheapest thing on this page:
Module 7 buys the time to write the safety case properly instead of writing it
under content pressure.

---

## Phase 2 — with Module 9

| # | Item | Class |
|---|---|---|
| G30 | Tool-calling sandbox — a fixed, audited tool set; no arbitrary execution; every call logged | **C + AI** |
| G31 | The approval gate as a first-class product surface (the child designs when their assistant must ask) | B |
| G32 | Audit trail + the incident-report artifact (Module 3's bug report, grown up) | B |
| G33 | Per-student action budgets, separate from token budgets | **C (money)** |

---

## Verification expectations (Phase 0)

- **Engine + stage:** typecheck/build green; drive all four modes in a browser
  locally with screenshots; the never-fake doctrine holds — **no authored
  runtime numbers anywhere**, every probability and every score printed from
  the model.
- **Content:** `validate:lessons`, `eval:oracle`, `eval-lesson.mjs`, all four
  doodle-family checks, and `playtest:module7g68` green on every lesson.
- **G11/G12:** release-verification protocol against the Vercel preview before
  any merge; schema-diff empty; written rollback.
- **Workflow:** local → Suneet review on local port → staging → production, in
  that order, each gate explicit. *(Memory: "see it" means staging, not a prod
  PR.)*

## Open questions for Suneet

1. **The Grades 6-8 programme outline does not exist in this repo**
   (`DESIGN.md` §A0). The calibration pass runs on a stated assumption until
   it does. This is the highest-value input to unblock.
2. **Module numbering** — 7/8/9 assumed from the Grades 3-5 convention.
3. **Grades 3-5 M7 is still 5 of 9** with its promised Ghost Map unbuilt. This
   plan neither fixes nor depends on it, but the two tracks compete for the
   same weeks.
4. **Drum text sourcing** — original authored text, or public-domain? Affects
   G6's cost and the voice of the whole module.
