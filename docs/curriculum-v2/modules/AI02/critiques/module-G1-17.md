# AI02 module, G1 (module learning plan), critique 17

- **Reviewer:** Recheck critic (fresh sub-agent, read-only): critique 16's fixes (32c2bb45, b5df5d1d)
- **Date:** 2026-12-07
- **Verdict:** fix and recheck
- **Resolves:** G1.16.2, G1.16.3, G1.16.4, G1.16.5, G1.16.6, G1.16.7, G1.16.9, G1.16.10, G1.16.11, G1.16.12, G1.16.13

11 of 14 critique-16 findings fixed (evidence per id in the reply); G1.16.1 partly (N02 block and DECK-BRIEF honest, section 10 row (j) still says built); G1.16.8 and G1.16.14 partly (P2). problems [] and tests pass. N01 buildable once the swap-content rule is added; N02 needs row (j) and the two N02 P2s.

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.17.1 | P1 | F8 | N02 | Section 10 row (j) still says the grid is built and needs no stand-in, contradicting N02's own gap (G1.16.1 left half-fixed). | Today: the test pad shows the real 32 by 32 grid after 'Drawing ready' (170 px) but marks no squares; cards are 48-72 px. Stand-in: the teacher zooms the test pad on the shared screen. |
| G1.17.2 | P2 | F9 | N04 | 'The first five cards in the child's tray, counted from the left' has no single reading: each layout has two trays, one per name, each a 2-column grid (G1.16.8 partly). | A card in the tray of the name they guessed, counted row by row from the top left. |
| G1.17.3 | P2 | F7 | all | 'Practised' still in the plan's lesson labels; DECK-BRIEF has 'practised' and 'labelled' (G1.16.14 partly). | 'Practiced', 'practiced', 'labeled'. |
| G1.17.4 | P2 | F3 | N02 | Two teacher lines for one demonstration: 'this is how my AI sees it' and 'this is what my AI keeps'. | 'this is what my AI keeps' everywhere (the AI crops and stretches the grid). |
| G1.17.5 | P2 | F9 | N02 | The plan does not say when the grid demonstration happens; with no AI taught, the bench shows Concy ('No AI yet'). | In the test step, after the teacher has pressed Teach on her own examples, before the children's first test. |
| G1.17.6 | P2 | F8 | N01 | No content rule for the swap drawings: point-down triangles would preview N05's fix; a wrongly named card would preview S07. 'Swaps it in' does not say whether a card is taken out. | The test drawing and both swap drawings are rightly named and never point-down triangles; the chosen drawing is added to the tray, nothing is taken out. |
| G1.17.7 | P2 | F8 | all | Truth rule 5 says the size floor refuses tiny drawings; build item (e) is not built. | 'will refuse them (not built yet); until then no tiny drawing is a trick on a slide or in a demonstration'. |
