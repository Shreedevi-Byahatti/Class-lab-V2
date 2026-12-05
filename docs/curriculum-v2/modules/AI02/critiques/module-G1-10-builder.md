# AI02 module, G1 (module learning plan), critique 10, lens: builder

- **Reviewer:** Round 5b recheck (c): builder, engine and app (probe plus tsx engine runs)
- **Date:** 2026-12-05
- **Verdict:** fix and recheck
- **Resolves:** G1.6.1, G1.6.2, G1.6.3, G1.6.4, G1.6.5, G1.6.6, G1.6.7, G1.7.1, G1.7.2, G1.7.3, G1.7.4, G1.7.5

All file:line claims in sections 2, 5, 10 check out; lessonContract(AI02,9) serves section 8. Probe: point-down 16/16 clean; sideways 16/32 (2 clean); 25-degree tilt 5/16, all near ties; squashed/wobbly/mirrored 0/40; turned circle 0/6. AI taught the N05 way: point-down 16/16 before, 0/16 after; sideways 17/32 before, 10/32 after (1 clean); sam-sideways only a near tie (0.038). Take-home file buildable (~16 KB engine). One P1: rule 9's sideways premise is near-tie quality only.

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.10.1 | P1 | F8 | N09 | Rule 9 and entry 10 say sideways 'still fools' an AI taught the N05 way; the one proof (sam-sideways) is a near tie (gap 0.038); sideways on practice+l5 wrong about 1 in 3, 1 clean. | Restate rule 9; run the demonstration on a prepared AI from before N05 with a probe-pinned clean set (vis-triangle-1 on doodle-practice, gap 0.076); keep S10 'whichever way the counts come out'. |
| G1.10.2 | P2 | F8 | N04 | Tilt 'one clean' did not reproduce (5/16 probe, 3/16 and 6/16 tsx, 0 clean); sideways direction differs by AI. | Tilt flips it only as a near tie: never on a slide; note direction differs. |
| G1.10.3 | P2 | other | N03 | lessonContract(AI02,3) does not serve S13's skill object. | Say the N03 planner takes S13.v2 from N01/N02's contract or this plan; fold into question 1. |
| G1.10.4 | P2 | F5 | N04-N11 | Page 3 'why' is not saved: TrickyEvent add = {cardId, said, status} (types.ts:175-176). | Reason tag in (h), or show the child's scribed words. |
| G1.10.5 | P2 | other | N09 | S10.v2 definition still says 'why it does worse'. | 'why it can do worse'. |
