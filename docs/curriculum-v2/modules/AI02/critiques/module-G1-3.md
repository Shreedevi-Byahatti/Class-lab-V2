# AI02 module, G1 (module learning plan), critique 3

- **Reviewer:** fresh critic sub-agent (G1, round 3)
- **Date:** 2026-12-05
- **Verdict:** pass
- **Resolves:** G1.2.1, G1.2.2, G1.2.3

All twelve earlier P1s fixed; skill map matches CSVs cell by cell and unproven engine claims are cited and gated. Nine P2 cleanups remain, the most useful being the world stage's Neither button versus the child's 'not sure' act.

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.3.1 | P2 | F7 | N06 | Broken leftover 'The benchmark lesson' before the legacy line | Delete it |
| G1.3.2 | P2 | F9 | N08,N10,N11 | World stage offers only 'Neither' (WorldStage.tsx:538) while the child's act is 'not sure' | Name in gaps; stand-in: say not sure, tap Neither; label is a build item |
| G1.3.3 | P2 | F8 | N04 | 'A turned circle is still a circle' under 'proven' without a cite | Move out of proven |
| G1.3.4 | P2 | other | module | DECK-BRIEF.md:73-74 says bigger/moved were probed; only squashed/wobbly were | Flag the deck brief wording |
| G1.3.5 | P2 | F5 | N06 | S01 check omits 'fixing any wrong name before training' | Add it |
| G1.3.6 | P2 | other | module | AI04 list omits S08 and S13 | Add them |
| G1.3.7 | P2 | F8 | N07 | 'Exist only in legacy doodle- lessons' imprecise | Say exist in DoodleBench, used only by doodle- lessons |
| G1.3.8 | P2 | F3 | N08 | S13 check only 'assessed here' | Spell out the act |
| G1.3.9 | P2 | F7 | module | Some lines past wrap width | Re-wrap (cosmetic) |
