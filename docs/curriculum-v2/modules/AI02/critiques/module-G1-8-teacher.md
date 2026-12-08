# AI02 module, G1 (module learning plan), critique 8, lens: teacher

- **Reviewer:** Round 5b recheck (b): Grade 1-2 teacher running it live on a video call
- **Date:** 2026-12-05
- **Verdict:** fix and recheck
- **Resolves:** G1.4.3, G1.4.7, G1.4.9, G1.5.1, G1.5.2, G1.5.3, G1.5.4, G1.6.1, G1.6.2, G1.6.3, G1.6.4, G1.6.5, G1.6.6, G1.6.7, G1.7.1, G1.7.2, G1.7.3, G1.7.4, G1.7.5

All 14 skills pass 'Skills are not examples'; mastery is showable whatever the AI answers; at most 2 new per lesson; earlier P0s gone. Bench does show the picked card (DoodleBench.tsx:473, :558), so G1.7.3 was wrong about the bench. One P1 left: S14's predict-a-card tap has no screen and no visible stand-in.

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.8.1 | P1 | other | N04,N08 | S14 mastery needs a tap predicting which example a drawing is most like; the bench only predicts a class name (PredictRow, PictureChoices). N04 says no gap; section 10 has no row. | Build item: predict the most alike card, shown in the teacher's live view; stand-in: numbered tray cards, 1-5 fingers by the face. |
| G1.8.2 | P2 | F8 | N09 | Children who taught the sideways kind in N05 will see the sideways set scored well. | Probe the gate on an AI taught sideways too; the prepared one-person AI carries the 'does worse' moment. |
| G1.8.3 | P2 | F9 | N07 | A sun is a circle and a house roof a triangle: muddies 'neither'. | Cat, fish, tree. |
| G1.8.4 | P2 | F8 | N08 | 'Tricky List gives drawings the check should stop' contradicts rule 6; S14 check on the bench has no 'where the character went'. | Neither-kind drawing is the one stopped; word the S14 check 'explain the answer'. |
| G1.8.5 | P2 | F8 | section 2 | 'For anything else, it says ...is it neither?' reads as if the AI spots unknown kinds. | 'After every answer: thumbs up, thumbs down, or neither, and a person decides.' |
| G1.8.6 | P2 | other | N02,N06 | S01's N06 check nearly equals S07's act. | S01 check: name six new examples before Teach; keep the wrong-card hunt for S07. |
| G1.8.7 | P2 | other | N03,N11 | N03 sort mode and N11 drawing pad screens are not named. | Name the stage or mode for each. |
