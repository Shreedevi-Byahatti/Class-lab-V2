# AI02 module, G1 (module learning plan), critique 18

- **Reviewer:** Narrow recheck critic (fresh sub-agent, read-only): critique 17's fixes
- **Date:** 2026-12-07
- **Verdict:** fix and recheck
- **Resolves:** G1.16.1, G1.16.8, G1.16.14, G1.17.1, G1.17.2, G1.17.3, G1.17.4, G1.17.5, G1.17.6, G1.17.7

All 10 listed findings fixed (G1.17.1-7, G1.16.1, G1.16.8, G1.16.14), each with file:line; problems []. One new P1 from the fix: the N02 demonstration is on the test pad, which holds a test drawing the AI does not keep (modelExamples reads only the taught cardIds, DoodleBenchKit.tsx:38-46), so 'this is what my AI keeps' is false and teaches the lesson's own wrong idea.

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.18.1 | P1 | F8 | N02 | 'this is what my AI keeps' is said over the test pad's drawing, a test drawing the AI never keeps (only Teach adds to the examples); it teaches 'it learns while I test it'. | 'my AI turns every drawing into squares like these; it keeps only the ones I teach it' (plan N02 demonstration, N02 gap, row j); page 2 keeps its line (taught examples). |
| G1.18.2 | P2 | F3 | N01 | 'swap' still used for the learned machine's tray (N01 shows-it, gap, row i) although a drawing is added and nothing is taken out. | 'add' / 'adds'. |
