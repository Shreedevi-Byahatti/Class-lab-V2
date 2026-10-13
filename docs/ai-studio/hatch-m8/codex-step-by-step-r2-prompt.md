# Prompt for Codex: re-review the Module 8 plan (round 2)

Your `docs/ai-studio/hatch-m8/step-by-step-review.md` said "not ready to build
8.0". Every correction is now in `docs/ai-studio/hatch-m8/step-by-step.md`,
marked **⟲R2**, and Suneet has made three decisions. This is a document
review: edit only your review file, make no code or lesson changes, do not
commit, push or make paid calls. Claude's M7 playtest may still be running in
this worktree.

## Suneet's decisions (2026-10-13), do not reopen

- **D4:** child-typed text kept 30 days, then tombstoned; teachers see only
  what assessing submitted work needs, and can delete it any time.
- **D6:** the A3 input slots (typed question 120 characters with frames from
  L1; job wording 60; one 60-character slot per rule, at most 6; buddy name
  and level from lists; everything else picked).
- **D7: single user only.** No second person, in the app or on paper ("it will
  take up extra time in class too"). L8 is now "The Learner Test": the child
  tests their own buddy as the learner, labelled self-review. Peer access is
  in `BACKLOG.md`. This deliberately departs from the kit's "real peer or
  labelled solo" outcome by choosing solo for everyone.

## Where each of your corrections went

| Your finding | Now in |
|---|---|
| High: field-by-field storage, tombstones that survive offline merge, display after expiry, "server storage" wording | A2 Storage (class table, tombstone fact, D4) |
| High: learner inputs and guest authority | A3 learner-input table (D6); peer grant removed by D7, A4 "Learner view" |
| High: exact-case matrix, R15b, finite displayed repairs, server-computed binding | A5 matrix (34 recordings); A3 Modes (E05) |
| High: L1 vs 8.1/8.2 order | L1 "Order" paragraph; Part D 8.1 = developer-only preview, 8.2 captures and replays |
| High: L8 gate | L8 `learner-test` completes only on an actual `ok` conversation plus observation; anything else pending |
| High: release classes | Part D: 8.0 = C + AI with Gate C steps, P19, P20; 8.2 full C + AI; 8.3-8.5 by files touched |
| Medium: teaching / unplugged / submitted-work gates | Part B "Step-completion rules" |
| Medium: L4/L5 pending teacher review | L4 `check-mine` and recap; L5 `my-checklist`; D9 (review workflow, before L4) |
| Medium: L7 load | L7 `stress-test` (3 required + optional), `repair-release` (violated scenario + one held-back), pacing note |
| Medium: quiz balance and tone | All 64 rewritten where needed; rescan: key never strictly longest, no key-only stem echo, no joke options |
| Medium: L1 pattern beat; L5 checklist | L1 `look-closely` fifth beat; L5 checklist is a `note` (A2 fingerprint excludes notes) |
| Versioning rule | A2 fingerprint list; A4 "Save" mints only on change |
| Stale D-numbered recommendations | Removed; D8 and D9 added to the Part E table |

## Review

1. Did each ⟲R2 fix say what you meant? Name any that still fall short.
2. With D7 = single user, is L8 still a defensible capstone and a fair
   assessment of "does it help a learner think"? What, if anything, must
   change in its steps or quiz?
3. Is anything still blocking batch 8.0 other than **D3 behaviour** (your
   call: the refusal, personal-data and sensitive-request cases for the fake
   provider)? If you can, write those D3 cases into your review so 8.0 can use
   them.

Write `docs/ai-studio/hatch-m8/step-by-step-review-r2.md`: a verdict, any
remaining corrections (severity · section · change) and the D3 cases. Say
"ready to build 8.0" only if nothing High remains.
