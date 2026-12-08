# AI02 module, G1 (module learning plan), critique 7, lens: builder

- **Reviewer:** Round 5a critic (c): builder, engine and app (probed with studio_probe_ai and a tsx engine run)
- **Date:** 2026-12-05
- **Verdict:** fix and recheck
- **Resolves:** G1.4.4, G1.4.8, G1.4.12, G1.4.14, G1.4.20

Probes: point-down 6/6 clean; side-turned 6/8 (1 clean); 25-degree tilt 1/6 but clean; turned circle 0/16; squashed/wobbly upright 0/32; neither-kind 12/12 answered a name; tiny circle 2/2. P0: after N05's point-down fix, a point-down friend is wrong 1/10 (9/10 before); friendCards.test.ts already uses a sideways friend that survives N05. Stages do not show the most-alike example. Take-home file is buildable with moderate work; blocks are not saved.

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.7.1 | P0 | F8 | N09 | With doodle-l5-kinds added to doodle-practice, flipped triangles are wrong 9/10 before the fix, 1/10 after; the survivor is sideways. Point-down friend fails S10 after N05. | Use the sideways habit proven by friendCards.test.ts:1-3 or probe the after-N05 AI; needs (m). |
| G1.7.2 | P1 | F8 | N04 | Truth rule 4 'slight tilt: never, none clean' is false: a 25-degree hand-drawn triangle on doodle-l1-teacher gave 'circle', gap 0.069. | Tilt is 'rarely', with the angle tested. |
| G1.7.3 | P1 | F5 | N04,N05,N06,N08 | DoodleBench.tsx and WorldStage.tsx never render verdict.nearestId; only old-module panels show most-alike (DoodleM8L3Better.tsx:127, DoodleM8L4Activities.tsx:261). N04 'no gap' is untrue. | Build item: most-alike shown in bench and world stage; stand-in the M8L3/M8L4 panels or teacher screen. |
| G1.7.4 | P1 | other | N04,N08 | S14 definition encodes k=1 'one most alike'; engine fact in a skill. | Generalize the definition; keep k=1 in truth rule 1. |
| G1.7.5 | P1 | other | N09 | S10.v2 mastery needs the AI to do worse. | Compare the counts and say why an AI taught by one person can do worse for others. |
| G1.7.6 | P2 | other | N01,N05 | S12 'which machine changed' and S06 'for a new mistake' assume behaviour. | Controlled by prepared trays; or reword. |
| G1.7.7 | P2 | F8 | N04 | 'Never: squashed, wobbly, mirrored' holds only for drawings already named right; a sideways triangle stays fooled when wobbly or mirrored. | 'Squashing, wobbling or mirroring does not turn a right answer wrong'. |
| G1.7.8 | P2 | other | N02 | (j) overstates: PixelThumb draws the grids; m8l4-box shows the real picture box. | Name them as the stand-in. |
| G1.7.9 | P2 | other | N11 | Blocks are not saved (ProgramRef has stack, taskId, checkedAt only); prepared cards have no b64; engine needs raster.ts, strokes.ts, packs. | Add to (h): save blocks, embed pack drawings, pen-size test. |
| G1.7.10 | P2 | other | N07-N11 | Four different 'neither' wordings: DoodleBench.tsx:498, :575, WorldStage.tsx:538, booth.ts:13. | (g): one word across all four. |
