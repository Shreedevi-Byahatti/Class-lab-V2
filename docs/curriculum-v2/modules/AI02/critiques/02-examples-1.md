# AI02 lesson 02: examples pass, critique 1

- **Reviewer:** fresh sub-agent (general-purpose), examples pass
- **Date:** 2026-12-09
- **Verdict:** pass

Rules 1-10 hold: real pack drawings only, no printed AI answers, neutral name tags, upright test drawing never taught. P2s fixed after the review: squares grid captioned 'like this', example-and-name model labelled 'our example drawing', add-two one owner, tapped chip clearer. Button label 'Try the same drawings again' is real (DoodleBenchMore.tsx:225). Press-teach tray drawings kept at 160px to fit the row.

| Id | Severity | Type | Slide | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| 02e1.1 | P2 | F8 | squares | Hand-made grid reads as that card's real result. | Caption 'like this' (done). |
| 02e1.2 | P2 | other | press-teach | Tray cards 160px. | Kept: six cards plus Teach and the AI must fit one row. |
| 02e1.3 | P2 | other | example-and-name | Model labelled 'my drawing'. | 'our example drawing' (done). |
| 02e1.4 | P2 | other | add-two | Two owners named. | 'Our 6 examples' (done). |
| 02e1.5 | P2 | other | look-say-tap | Tapped chip faint. | Thicker blue border and 'tapped' (done). |
| 02e1.6 | P2 | F8 | did-it-change | Button label unproven. | Verified at DoodleBenchMore.tsx:225; app pass must show it. |
