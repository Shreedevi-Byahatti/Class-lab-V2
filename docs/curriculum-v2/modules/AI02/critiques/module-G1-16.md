# AI02 module, G1 (module learning plan), critique 16

- **Reviewer:** Final recheck critic (fresh sub-agent, read-only): every change since round 5 (S01 narrowing, triage fixes, DECK-BRIEF)
- **Date:** 2026-12-07
- **Verdict:** fix and recheck

S01 narrowing consistent everywhere it is served (plan, served N02/N06 rows, entry 3, ADDENDUM.md); N06 keeps S01 and S07 apart; S01 can still fail (a child's own drawing in the wrong tray is not refused, DoodleBench.tsx:186-196); served N05/N07/N08/N11 rows and entries 10, 12 match the plan; no em dashes or grade names. Two P1s from the diff (N02 grid, N01 swap) and one older P1 (N02 examples gate).

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.16.1 | P1 | F8 | N02 | 'Gap: none' for the grid overclaims: the 170 px real grid is only on the activity-layout test pad after 'Drawing ready' (DoodleBench.tsx:476-483), marks no squares, and is the saved grid before crop and stretch; teaching cards are 48-72 px. DECK-BRIEF 'use the real grid' cannot be done on a slide (no img but /_blob/, 200-element cap). | Gap: the test pad shows the real 32 by 32 grid but marks no squares; the teacher zooms the shared screen; say 'this is what my AI keeps'. (j) stand-in: zoom the test pad. DECK-BRIEF: a slide may show a simple filled-squares diagram labeled 'like this'. |
| G1.16.2 | P1 | F8 | N01 | The class chooses which of two drawings goes into the learned machine's tray, but only 'one answer changes' is promised: a choice that changes nothing leaves S12's act with nothing to show. | Both drawings offered for the swap are probe-checked to change the learned machine's answer on the test drawing; the rule machine's answer never changes. |
| G1.16.3 | P1 | F9 | N02 | The examples-pass gate ('starting drawings chosen by probe') cannot be built: children draw their own examples; the plan never says which drawings are prepared, and preparing point-down triangles would spoil N05. | Drop the gate (S03 asks whether an answer changed, so either outcome teaches); prepared drawings are never N05's missing kind. |
| G1.16.4 | P2 | F7 | all | DECK-BRIEF signs say 'fits / does not fit / neither' from N01; the plan keeps 'not sure' (the child's doubt) and 'neither' only from N07. | DECK-BRIEF: thumbs for fits / does not fit; 'not sure' is the child's doubt; 'neither' only from N07, as the plan's section 7. |
| G1.16.5 | P2 | F8 | N04 | DECK-BRIEF says the size floor refuses tiny drawings; build item (e) is not built. | 'the size floor (build item e, not built yet) will refuse them; until then no tiny drawing is a trick'. |
| G1.16.6 | P2 | F9 | N01 | Three 1-or-2 finger choices in N01 with no fixed meaning. | Section 7: the slide shows the number on each option (1 = circle, 2 = triangle; 1 = the rule machine, 2 = the learned machine). |
| G1.16.7 | P2 | F5 | N02 | S13 practised but 'Children do' has no prediction step. | 'guess with 1 or 2 fingers what it will say, then test their own AI'. |
| G1.16.8 | P2 | F9 | N04 | 'Number at most five cards' does not say which five. | Say which five are numbered; the bench shows the real most alike example. |
| G1.16.9 | P2 | other | addendum | Entry 11's PARTIAL alignment and standards flag are in addendum.json only; both copies say 'AI04-S09 builds on it'. | Copy to ADDENDUM.md and plan section 8; 'could build on it'. |
| G1.16.10 | P2 | other | addendum | Entry 3's approval line does not credit Suneet's 2026-12-08 narrowing. | Append '; narrowed by Suneet, 2026-12-08'. |
| G1.16.11 | P2 | other | sources | G1-REVISION.md:26 still has the old S01 and is listed as a source. | Add a note: S01 narrowed 2026-12-08 (entry 3). |
| G1.16.12 | P2 | F8 | section 3 | 'AI04 to AI09' includes AI07, which has no skill building on AI02. | 'AI04, AI05, AI06, AI08, AI09 and PROD07'. |
| G1.16.13 | P2 | F8 | N01 | Served N01 project piece describes two on-screen machines; the plan plays the rule machine off-screen. | 'a rule machine (a child with a rule card) compared with a learned machine on the teacher's shared screen'. |
| G1.16.14 | P2 | F7 | all | UK spellings 'practised' and 'practises' in the plan and ADDENDUM.md. | 'practiced', 'practices'. |
