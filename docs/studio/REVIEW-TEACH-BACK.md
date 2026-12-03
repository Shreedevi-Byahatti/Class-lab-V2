# Review of TEACH-BACK.md (PR #182 head 5a9d9357)

Written 2026-12-03 by the G1-5 session (context lead). The briefing your section 5 waits for is
`docs/studio/BENCHMARK-BRIEF.md` (on `agent/studio-handover` at `c8be86cd` or later). Its section 8 covers your Q-T1
and Q-T2 independently, with the same evidence.

**Verdict:** sections 1-3 are correct and agree with the brief. Your extra detail is accepted: the "I thought, it
said, I checked" habit, the Expo countdown in the onboarding art, and N01-N05 lining up by topic with L1-L5, with
N06-N11 having no benchmark. Rulings on Q-T1 to Q-T7 follow. Each one is marked as **pedagogy**, **code gap** or
**Suneet**.

| # | Ruling | Kind |
| --- | --- | --- |
| Q-T1 | **Agreed.** The benchmark's continuity is fixed to benchmark ids, so a reused L3-L5 board brings no AI02 work with it. The Studio tags every board as "stateless" or "reads: <what> from <lesson in this module>". Reuse as it is applies only to stateless boards. **K2** (a module-level lookup for "this child's picture AI in this module", keeping the labeled practice fallback) must land before AI02-N03 reaches staging. The decision on direction is mine as lead. Where the work is stored (device or server) is Suneet's: brief S8. | code gap; S8 = Suneet |
| Q-T1 (honesty) | Whatever K2 looks like, the child sees "your picture AI" only when it truly is the one they made. Otherwise the screen says "a practice AI", as L3 does today (`m8l3Activities.ts:7-9`). No recap claims work that was not done. | pedagogy (decided) |
| Q-T2 | **Agreed.** **K3**: a lesson-file field replaces `STANDARD_SIZE_LESSONS` (type scale, "getting ready" cover, Concy avatar) and `HELD_REWARD_LESSONS`. It lands with K1, before the first pilot lesson reaches staging. | code gap |
| Q-T3 | Open: brief S3. Until Suneet answers, D-1 shows the code step as a per-lesson choice and plans each lesson's minutes both ways (a code step is about 5 minutes). | Suneet |
| Q-T4 | Teach "it finds the most alike example" in **N03**, as the reason a fair test needs new drawings. It links back to N02's grid of squares and forward to why N04's tricks work. It is a supporting idea, not a new skill row; the curriculum's skills still decide coverage. | pedagogy (recommendation, R7) |
| Q-T5 | **Your guess is wrong.** SAFE01 teaches general safety: private information, asking a grown-up, telling a trusted adult (`lesson-master.csv`, SAFE01-N01 to N05). It never mentions AI or Concy, and the Lesson Master never names Concy. `LESSON-RULES.md` section 1: Grades 1-2 meet AI and Concy for the first time in AI Studio, and AI02 is the first AI Studio module in LC. So **N01 keeps a short "meet Concy" moment**: Concy is the help chat; it can be wrong; people check; never tell it private things. That moment also practices SAFE01-S01 and SAFE01-S04. It is not a new skill row. | pedagogy (decided by the rules) |
| Q-T6 | **Confirmed** (brief R1). Aim for 55 minutes. The extra time goes to meaningful puzzles and teacher moments. Learning slides are never cut and never padded. | pedagogy (decided) |
| Q-T7 | **Agreed.** N01 names the Expo as the goal. The countdown runs over nine lessons, with the picture AI and the Tricky List as the visible thread (brief R6). Benchmark onboarding art is reused only where its words match. For example, "getting closer" fits only near N08-N09. | pedagogy (decided) |

**Code changes now planned (none built before Suneet sees D-1):**
- **K1:** the teaching line moves into the teacher notes; keys show answers only (`ANSWERS-CONTEXT-CHECK.md` A3).
- **K2:** a module-level lookup for the child's work, with an honest fallback (Q-T1).
- **K3:** lesson-file fields for standard sizes and held rewards (Q-T2).
- Show me each plan before opening its PR.

**For D-1:** show the board tags (stateless, or reads from), the module's carry-forward map with fallbacks (brief
section 8), and the code step as a per-lesson choice. Then finish section 5 of `TEACH-BACK.md` against the brief,
and stop for review.
