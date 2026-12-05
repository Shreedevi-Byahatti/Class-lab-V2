# AI02 module, G1 (module learning plan), critique 9

- **Reviewer:** Round 5b recheck (a): lesson planner, curriculum and standards
- **Date:** 2026-12-05
- **Verdict:** fix and recheck
- **Resolves:** G1.4.1, G1.4.2, G1.4.3, G1.4.4, G1.4.5, G1.4.6, G1.4.7, G1.4.8, G1.4.9, G1.4.10, G1.4.11, G1.4.12, G1.4.13, G1.5.1, G1.5.2, G1.5.3, G1.5.4

All earlier P0s fixed; all 14 skills pass 'Skills are not examples'; later prerequisites hold (CT02-S01, AI04-S03, AI04-S09 flagged). Two P1s: S05 is taught N04 and assessed N05 with no practice between; S14's prediction tap is not in the app or the build list.

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.9.1 | P1 | other | N04,N05 | S05.v3 taught N04, assessed N05 with no practice between; the plan says T-P-A holds for every skill. | Practise S05 in N05's opening trick round before the check, or move the check later; correct the claim. |
| G1.9.2 | P1 | F5 | N04,N08 | S14's prediction tap does not exist (PredictRow picks only the class, DoodleBench.tsx:545); N04 says no gap; (n) covers only the world stage. | Build item for tapping one of my cards as the prediction, with a stand-in that works on camera. |
| G1.9.3 | P2 | other | N04-N08 | S14 mastery 'uses the example the app shows' ties it to this app. | Explain from the AI's examples, using the matched example when the app shows one. |
| G1.9.4 | P2 | F6 | N09 (DATA01-N04) | DATA01-N04's S10 check still needs 'does worse', no count, no permission; not flagged. | Flag it in entry 10 and section 8. |
| G1.9.5 | P2 | other | N01 | standards.csv rates S12 DIRECT on E1-ALG-ML-02 'patterns in data' with the old mastery; not flagged. | Flag the re-rating in section 8. |
| G1.9.6 | P2 | F5 | N06 | S01 check is assessed where S07's wrong-card hunt is taught. | S01 check: a look before teaching at a provided tray, no test step. |
| G1.9.7 | P2 | other | all | Plan cites addendum entries 1-12; entry 13 exists. | Say 1-13. |
