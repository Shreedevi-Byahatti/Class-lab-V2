# AI02 module, G1 (module learning plan), critique 13, lens: builder

- **Reviewer:** Round 5c final recheck (c): builder, engine and app (probe plus tsx engine runs)
- **Date:** 2026-12-05
- **Verdict:** fix and recheck
- **Resolves:** G1.8.1, G1.9.1, G1.9.2, G1.10.1

All file:line claims hold (DoodleBench.tsx:545, :558, :473, :399, :498, :575; types.ts:134-141, :175-176; WorldStage.tsx:401; engine.ts:167, :98-128; booth.ts:13). Build items h, n, o true and sized honestly; file buildable (engine 10 KB, raster 3 KB, strokes 3 KB). Pinned N09 drawings check out (0.076, 0.066). Point-down 16/16 clean, 0/16 after N05; sideways 17/32 (2 clean) before, 10/32 (1 clean) after; tilt 3-6/16, none clean. All four open P1s fixed. New P1: squashed thin turns 3 of 20 circles into 'triangle' (1 clean, vis-circle-1 on doodle-l1-teacher, 0.058; confirmed by the Studio).

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.13.1 | P1 | F8 | N04 (truth rule 4) | Rule 4 says squashing never turns a right answer wrong; vis-circle-1 squashed thin on doodle-l1-teacher says triangle, gap 0.058 (clean); 2 more near ties; 3 of 20 thin circles. N04's wrong-idea correction 'squashed and wobbly do not' can be contradicted live. | Rule 4: wobbling and mirroring did not; squashing thin rarely does (3 of 20, 1 clean). N04 wrong idea: most messy drawings do not fool it; test to see. |
| G1.13.2 | P2 | other | section 8, Q1 | The merged reader serves S14 (curriculum.mjs:68-70); section 8 and Q1 say it cannot. | Drop the bullet; narrow Q1 to the lesson-row column. |
| G1.13.3 | P2 | other | build item (m) | Probe source accepts teach and pen (server.mjs:125); the running server needs a restart. | Mark (m) built in the tools, pending restart. |
| G1.13.4 | P2 | F8 | N09 | Each pinned drawing is clean only on its own AI. | Choose one AI (Sam's set on doodle-l1-teacher) and say the other is not used. |
| G1.13.5 | P2 | other | N04-N08 | S14 'the example the app shows' (G1.9.3). | Using the matched example when the app shows one. |
