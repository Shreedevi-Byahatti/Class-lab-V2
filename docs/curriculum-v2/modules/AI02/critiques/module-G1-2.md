# AI02 module, G1 (module learning plan), critique 2

- **Reviewer:** fresh critic sub-agent (G1, round 2)
- **Date:** 2026-12-05
- **Verdict:** fix and recheck
- **Resolves:** G1.1.1, G1.1.2, G1.1.3, G1.1.4, G1.1.5, G1.1.6, G1.1.7, G1.1.8, G1.1.9

All nine round-1 P1s resolved; skill map, coverage and house rules hold. Three new P1s: S05.v2 line overclaims and N08's turned check is ungated after N05's fix; N07 gives 'neither' and 'not sure' two meanings against the curriculum; proposed S14 mastery asks the child to pick the most alike example, which the deck brief forbids.

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.2.1 | P1 | F8 | N04,N08 | S05.v2 child line says any turned drawing fools it; only upside-down and pointing-left triangles are pinned (trickCards.test.ts:14-20), pointing-left is a near tie; N08 assesses a new fooling turn after N05 taught the missing kind, ungated | Narrow the line; add N08 probe gate and fallback; say which turn N05 teaches |
| G1.2.2 | P1 | F9 | N07 | Project piece gives 'neither' and 'not sure' two meanings; curriculum S08 says choose 'not sure' for neither-kind | One act per curriculum; any separate 'neither' place only as a proposal |
| G1.2.3 | P1 | F8 | module | Proposed S14 mastery has the child point to the most alike example; DECK-BRIEF.md:83 forbids guessing which exact example; most alike is to the AI | Reword: the app shows the example that won; child points to it and says the AI gave that example's name |
| G1.2.4 | P2 | F8 | N07 | 'Neither shape button only' wrong: DoodleBench has Not sure (:664), booth.ts guide exists (legacy) | Correct the Today cell |
| G1.2.5 | P2 | other | N06,N09 | doodle-l6-mystery and doodle-l9 are legacy, not benchmark (BENCHMARK-BRIEF.md:19) | Call them legacy; data only |
| G1.2.6 | P2 | other | module | Skill map renames S05.v2 | Keep the curriculum name |
| G1.2.7 | P2 | other | module | Downstream list incomplete | Say 'for example' |
| G1.2.8 | P2 | F3 | N01 | Child should change the examples; stand-in has teacher act it out | Child tells the teacher which to swap |
| G1.2.9 | P2 | F8 | module | Citations imprecise: crop/stretch at engine.ts:104-128; DoodleBench k=1 at :399 | Fix citations |
| G1.2.10 | P2 | F8 | N08 | World stage pad is a shape pad, not a character pad; deck brief default is labeled stand-in | Redraw is a build item; recommend deck brief default |
| G1.2.11 | P2 | F5 | N11 | Visitor-says-what-to-draw leaves no visitor drawings for S10 | Use the prepared other-drawer set for S10 |
| G1.2.12 | P2 | F8 | N04 | 'Bigger does not fool it' not probed | Say derived from code |
| G1.2.13 | P2 | other | module | Entry 1 approval left open | Make it question 6 |
