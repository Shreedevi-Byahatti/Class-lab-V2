# AI02 lesson 01: learning pass, critique 1

- **Reviewer:** independent sub-agent (fresh context, given paths only)
- **Date:** 2026-12-04
- **Verdict:** fix and recheck

Every AI answer in the deck reproduces in the engine (critic re-ran them, k=1 and k=5); no near ties, no banned words, no Concy, no dashes. Six P1s: giveaway checks (check-1, check-3), weakened and mis-worded S12 'patterns' evidence, 'right names' contradiction, 'did not say maybe' wording, unexplained 'guessing machine'.

| Id | Severity | Slide | Finding | Fix |
| --- | --- | --- | --- | --- |
| 01l1.1 | P1 | check-1 | Gives the answer away: 'Same rule as before.' under the question; wrong option is a straw man; the drawing asked about is not on the slide. | Delete 'Same rule as before.'; show the same circle; make the act a prediction of the AI's new answer (Go or Stop) before 'which machine changed?'. |
| 01l1.2 | P1 | only-ai-changed | S12 mastery evidence ('decides from patterns in its examples') silently weakened for Grade 1; notes say 'circles are Stop now' and 'the pattern', describing a learned rule, which k=1 is not. | Grade 1: 'it answers from what its examples look like'; Grade 2: 'patterns in its examples'. Replace 'circles are Stop now' with 'its examples changed, so its answer changed'. Teach 'looks most like its Go examples' on same-drawing. Flag the split to Suneet. |
| 01l1.3 | P1 | picture-ai | 'now with their right names' implies Go/Stop were wrong names, contradicting check-1; same six drawings and same box across Go/Stop, Stop/Go, Circle/Triangle blur who taught it. | Say 'Its examples have shape names: Circle and Triangle'; drop 'same drawings' and 'right names'; colour the picture AI box differently. |
| 01l1.4 | P1 | can-be-wrong | 'It did not say maybe' implies it could have; the engine never can (engine.ts:182-189). | Slide: 'It never says maybe.' Notes: 'It always says one of its names, even when it is wrong.' Same in check-2 notes. |
| 01l1.5 | P1 | cover | 'Guessing machine' never explained to children; plain reading is that the machine guesses. | Add SAY on can-be-wrong linking the title; cover: 'Let's find out' if asked. |
| 01l1.6 | P1 | check-3 | Three of four cards repeat good-at / in-charge wording, so the check tests memory, not sorting; no card tests 'computers are better at everything'. | Keep 'Check if the AI's answer fits'; replace the other three with new examples, one with a real pull to argue. |
| 01l1.7 | P2 | check-1 | Only the names change, not the drawings; say so. | 'We swap the names on its examples.' |
| 01l1.8 | P2 | check-1 | Swap happens with no Teach step (truth rule: only Teach changes it). | Add 'and teach it again' to the SAY. |
| 01l1.9 | P2 | rule-machine | 'Everything it does, a person wrote' invites 'what is different about the AI then?'. | Add: a person wrote what a circle means for the rule machine; for the AI nobody wrote that, it has examples. |
| 01l1.10 | P2 | check-2 | Option pills have borders and look tappable, unlike guess-then-check. | Remove the borders. |
| 01l1.11 | P2 | learned | Card contents misaligned (centre with uneven text); in-charge too. | flex-start with fixed top padding. |
| 01l1.12 | P2 | good-at | KEY lines too long (good-at 33 words; several 25-26). | Trim to one clause. |
| 01l1.13 | P2 | can-be-wrong | Shows the candidate drawing with no placeholder footer. | Add the footer. |
| 01l1.14 | P2 | picture-ai | Colours outside the palette (#F6E7D2 pills, #6D4BC4 blocks on bridge). | Use the peach and lilac pills. |
| 01l1.15 | P2 | bridge | 'In your course' unclear to a 6-year-old. | 'In your maze lessons'. |
| 01l1.16 | P2 | same-drawing | Go/Stop answers rest on a scratch engine run, not studio_probe_ai (critic reproduced them); deck is 31.5 min of teacher talk. | List both in the PR notes for Suneet. |
