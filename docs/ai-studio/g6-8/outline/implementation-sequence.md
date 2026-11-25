# Implementation sequence: M7 L1 first, with the M8 bridge proved early

2026-10-09. This is a plan; nothing in it has started. Every phase ends with a review point, and nothing scales to more lessons until the phase before it has passed.

**Ground rules:**
- **No commit, push, deploy or paid call** without your separate authorisation.
- **Work happens in a new git worktree** (`.claude/worktrees/qm-slice`, branch `agent/qm-slice` from `agent/quiz-master`), never in Codex's `blip-l6-l9`.
- **Before creating it,** I check that no other task is using the target directory.
- **Release path:** PRs go into the integration branch `agent/quiz-master`. Production only changes through the single swap PR you review ("Review at the swap").
- **Local runs** are offline (`?bypass=on`, no production env files).

## Phase 0 · Your decisions and reviews (they block the phases shown)

| Item | Blocks |
|---|---|
| Subject review of Science excerpt v0.1 (`m7-l1-authoring-spec.md` §3) | Recordings, keys (Phase 2) |
| Approval of recording batch 1: 9 calls (3 per card), limit 12, **explicit cap US$0.10** (the estimate is not a guarantee), provider and model confirmed (spec §4) | Real REC content. Until then, labelled development fixtures; offline implementation is **not** blocked |
| Approval of the 3-image **style sample** (O1, S, R) with an explicit spend cap and provider; then the remaining O2 plus thumbnail for the complete lesson | Phase 2 art. Until then, labelled placeholders, and L1 isn't "complete" |
| Owner decisions: class cadence; pilots. **Capstones keep both quizzes** (decided 2026-10-10) | Phase 7 only; they do **not** block offline implementation |

## Phase 1 · Prove the runtime contracts (small, early)

**1a · Python worker probes.** Already done for the shim (P1–P8). Still to do in the **real worker runtime** (offline harness):
- whether the console shows stderr (the RuntimeWarning);
- whether a request counter can read the bridge's call count;
- how an error step surfaces;
- what `ai.trace()` outputs.

**Exit:** the M7 L1 debug copy is frozen to the observed output.

**1b · Shim changes, designed:**
- the follow-up API (`tool_result`, Phase 1 PR 3);
- the "a error" → "an error" wording;
- the scoped pre-call canonical check (card contract, D2).

**Exit:** a short design note with the exact API.

**1c · M8 web AI bridge spike (D5).** A sandboxed page calls `ai.explain` → the parent → replay (REC; no live calls). It covers:
- request ids;
- persistence of results;
- the late-reply policy, tested on five cases: timeout→late, timeout→next question, Hide→late, changed answer→late, double tap.

**Exit:** the spike demo plus test output, and a go/no-go on JavaScript for M8.

## Phase 2 · Build M7 L1 (target: prototype clearance)

In the `qm-slice` worktree.

**Content:**
- The lesson JSON in codeLab mode with beats, on the TTM precedent.
- The onboarding registry entry.
- 7 coded diagrams (spec §9).
- Excerpt v0.1 (reviewed).
- 3 cards, with recordings captured after approval. Keys are written after capture and reviewed.

**Components:**
- the card contract plus the pre-call check (D2);
- the check panel with three evidence routes, attempts and first-try;
- the Check Log (D3);
- the prediction panel;
- the request counter;
- composed recaps;
- the `teacherNotesHidden` schema field.

**Teacher view:** the room view items listed in spec §8 (D11), or the specified shared-screen fallback, documented and tested.

**Art:** the 3-image style sample (O1, S, R), then O2 plus the thumbnail for the complete lesson (4 paintings), each inspected, with its rendered crops checked. Until approved, labelled placeholders.

**Gates:** typecheck, build, `validate:lessons`, tests, and the adapted contract check.

## Phase 3 · Verify M7 L1

**Play and automation:**
- Play in your **visible tab** when you want to watch; automation runs separately, and the two are reported separately.
- Paths: spec §11 (including 6b, 6c and the three live-provenance cases once live exists).
- Layouts: 1366×768, 1024×768, 1180×820, narrow and large desktop; sidebar open and closed.

**Teacher rehearsal:** a timed run-through with one teacher, before any child sees it.

**Exit: prototype clearance.** Every path is correct and every screenshot inspected. This is **not** classroom readiness.

## Phase 4 · M8 L2 vertical slice on the bridge

Built after Phase 1c says "go", and before any M8 evaluation lesson.
- A carried M7 quiz (with the ready-made fallback, recorded as provenance).
- The explain policy.
- Mode labels.
- Real input binding.
- The late-reply cases from 1c, now in the lesson.

**Exit:** the same verification approach as Phase 3.

## Phase 5 · Live AI (a parallel track; needed for "own experiment" and the curriculum outcomes)

1. Migration 022 on **staging**. This is waiting on you.
2. Phase 1 PR 1–2 merged into the integration branch.
3. PR 3: the client live caller, including the follow-up API.
4. PR 4: the two-run Run.
5. PR 5: validator ops.
6. Turn the flag on for staging.

**The live milestone for M7 L1:** a staging test student asks their own question. Evidence: `ownQuestion: done`, labelled LIVE, with moderation and the teacher view working.

**Live authoring stays a separate requirement.** No lesson switches modes silently.

## Phase 6 · Lessons in coherent batches

Each batch follows the same cycle:
1. **Approvals:** excerpts, recordings and art.
2. **Build.**
3. **Verify:** Phase 3 style.
4. **Your review.**

The batches:

| Batch | Lessons | Gated on |
|---|---|---|
| A | M7 L2–L4 | — |
| B | M7 L5–L7 | L6 step 6: the follow-up API |
| C | M7 L8–L10 | Adoption path: first check whether an existing supervised workspace, runnable export or handover path lets a teacher genuinely use the agent. Propose new teacher-run scope only if none does |
| D | M8 L1, L3–L5 | The results store (D6) |
| E | M8 L6–L8 | — |
| F | M8 L9–L10 | — |

## Phase 7 · Pilots and real outcomes (owner-led)

- **Pilots:** a teacher rehearsal first, then child pilots, arranged by you.
- **M7 adoption follow-up:** scheduled by you. It stays "pending" until it happens.
- **Readiness labels**, used exactly:
  - **Prototype clearance:** Phase 3 passed.
  - **Classroom-practice readiness:** REC practice plus the teacher view, rehearsed with a teacher and piloted.
  - **Full curriculum outcome:** live authoring, M7 adoption, and the M8 evaluation including the independent fresh result.
