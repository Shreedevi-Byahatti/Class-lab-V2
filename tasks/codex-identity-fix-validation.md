# Identity fix validation — 2026-09-15

Candidate `18e9b812`; Claude reports staging merge `f22e120d`. Tested on the deployed staging app in the existing signed-in Codex in-app browser, deliberately leaving the teacher room and opening the teacher sandbox.

## Decision

The previously reproduced defect is closed: generating a new candidate no longer replaces the kept image, and keeping the original survives sandbox reload. No new application defect was confirmed in this pass. The final accepted-new-picture readback was interrupted by browser-tool failure, so full acceptance is not claimed.

## Live evidence

- Generated A and clicked **Looks right**. A's object ends `1789448150457-7456d041-hero.png`.
- Python opened `hero.png`, converted to RGB, printed dimensions and SHA-256 of decoded pixels, and saved a visible `identity-check.png`:

```text
10:26:06 IDENTITY (1024, 1024) 661de4e5c443a93dd01e9ccaeb0f8a734a2d8e9e819cd037ed5bcbff01edf616
```

- Generated B. It received separate object `1789448204798-05aac6b6-hero.png`. The card appeared: **New hero.png**, **Use this one**, **Keep mine**. Files labelled A **chosen**, B **new**.
- Before deciding, reran the same Python program:

```text
10:27:08 IDENTITY (1024, 1024) 661de4e5c443a93dd01e9ccaeb0f8a734a2d8e9e819cd037ed5bcbff01edf616
```

- Opened step 3's remix wizard. Screenshot showed A's thumbnail checked and B unchecked; their DOM image URLs matched the separate objects above. Cancelled without generating a strip.
- Reloaded before deciding. B's review card returned and A stayed **chosen**.
- Clicked **Keep mine**, reloaded again. No review card; A **chosen**, B **not used**. Reran Python:

```text
10:27:45 IDENTITY (1024, 1024) 661de4e5c443a93dd01e9ccaeb0f8a734a2d8e9e819cd037ed5bcbff01edf616
```

- Generated C after setting B aside. C received separate object `1789448310769-196a619e-hero.png` and a fresh review card. Clicked **Use this one**; card disappeared. Started the Python readback.
- The subsequent browser-control call timed out after 300 seconds; one recovery call also timed out after 300 seconds. No completion/readback was observed for C. Do not infer its result from the click or the passing helper tests.

The readback program intentionally did not satisfy step 4's lesson stdout validator, which reported missing `hero size, opened strip.png`; that is expected for this diagnostic program and is not a lesson defect. The meaningful evidence is its successful image decode and equal pixel fingerprints.

## Independently rerun checks

```text
RELEASE OK (10/10), including unauthenticated POST /api/tools/image -> 401
ALL ART-REVIEW CASES PASS (16/16)
ALL HANDLER-FAULT CHECKS PASS (25/25)
ALL OUTPUT-FRESHNESS CASES PASS (current rules fail 0)
typecheck: api Done; client Done
build: built in 6.31s
api ESM imports: every relative specifier has an explicit .js/.json extension
```

Handler tests use real handlers and local HTTP with mocked dependencies; they are not real-storage or deployed-browser evidence. The worktree remained clean. No code, production merge or deployment performed by this review.

## Remaining boundary

One identity acceptance leg remains unobserved: after explicitly accepting C, verify the Files choice, step-3 selected source, and Python fingerprint switch to C, then survive reload. This requires recovering browser control, not another implementation review. A reject-with-no-prior-acceptance variant was not separately exercised; setting B aside then generating C did produce a fresh review.

Earlier staging failure/retry/sample checks remain outside this pass and unverified by Codex; Claude's local evidence is not relabelled as staging evidence. Previous confirmed grading, quiz and cover-spacing results stand in `tasks/codex-lesson-fixes-review-2026-09-15.md`. Do not describe the entire original teacher-feedback document as implemented: this is the bounded reliability/lesson-fix package.
