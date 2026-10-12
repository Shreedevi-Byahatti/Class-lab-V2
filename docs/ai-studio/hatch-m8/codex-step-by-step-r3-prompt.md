# Prompt for Codex: confirm the Module 8 plan (round 3)

Your `step-by-step-review-r2.md` left two High items blocking batch 8.0. Every
correction is now in `docs/ai-studio/hatch-m8/step-by-step.md`, marked **⟲R3**.
Document review only: edit only your review file; no code, lesson, commit,
push or paid call.

| Your finding | Now in |
|---|---|
| High: offline-derived revision reintroduces deleted text | A2 "Deletion lineage": a server deletion generation; stale writes whose lineage touches a tombstone keep provenance but store all personal-text fields as tombstoned; no comparison against deleted words; the 8.0 tests you named |
| High: reused idempotency key with a changed request | A3: `(owner, idempotencyKey)` stored with a canonical request digest (message, card revision, packet, template, conversation, server history head); changed digest = 409, no call, charge, turn or evidence; racing-retry test |
| `test-run.results[].span` classification | A2 class table: deletable |
| D3 behaviour | A3 "Safety behaviour": your nine cases, folded as the 8.0 fake-provider tests |
| Medium: partner-default paper steps (D7) | All seven L1-L7 paper steps rewritten as one real solo activity; Part B completion rule is now "I did this on paper"; A1 crew note |
| Medium: L8 prediction after the run; classmate wording | L8 order is now `look-closely`, `paper-plan`, `learner-test` (the plan is entered **before** Run); question and slides ask what the child's own learner test showed; recap labels self-review; Q1-Q3 test observation vs inference |
| Low: 34 vs 35 identifiers | A5: 35 identifiers, R11 and R18 are static fixtures, a manifest drives the 8.2 spend estimate |
| Low: L8 Q8 export hint | Q8 now asks what the child can explain from the screen |

Quiz rescan after the edits: 64 items, the key is never strictly longest, no
key-only stem echo, no em dashes.

## Return

`docs/ai-studio/hatch-m8/step-by-step-review-r3.md`: a verdict, and either
"ready to build 8.0" or the remaining High items (severity · section ·
change). Do not call the plan classroom-ready.
