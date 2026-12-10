# AI02-N02 "Teach your own AI": comparison brief

2026-12-10 · Shreedevi Byahatti · Full report: `02-compare-ttm-l2.md`

## Bottom line

- **Our AI02 version is the base.** It scored 81/100 against 72/100 for Suneet's Lesson 2 (Teach the Machine), on the same 10-point rubric.
- **After four improvement passes it scores 91/100,** with every criterion at 4.5/5 or higher. The target was 90/100.
- **It is on staging for review** and nothing is merged. It has not yet been tried by a teacher or a class.

## Scores (1 to 5)

| Criterion | Suneet | Ours, before | Ours, now |
| --- | --- | --- | --- |
| Accuracy and depth | 4 | 4 | 4.5 |
| Logical flow | 4 | 4 | 4.5 |
| Clarity | 3 | 4.5 | 5 |
| Examples | 4 | 4 | 4.5 |
| Engagement | 4 | 4 | 4.5 |
| Exercises | 3.5 | 3.5 | 4.5 |
| Consistency | 3 | 4 | 4.5 |
| Covers the AI02 plan | 2.5 | 4 | 4.5 |
| Practical in class | 3.5 | 4.5 | 5 |
| Polish | 4.5 | 4 | 4.5 |
| **Total /100** | **72** | **81** | **91** |

Suneet's lesson was written before the AI02 plan, so its low plan-coverage score reflects fit, not quality.

## Why ours is the base

- **Covers the whole AI02 plan,** including "add two examples, teach again", which Suneet's lesson does not have.
- **One routine for children:** look, say it, tap its name. Suneet's uses five names for one thing (card, tray, collection, booth, example).
- **Feedback on every quiz option** says why it is right or wrong. Suneet's shows the same line for every option.
- **Easier to run live:** minutes and two short teacher points on every step.
- **Suneet's would need a near-rewrite** to fit AI02: remove Concy, move the wrong-name repair to N06, add teach-again and the squares idea.

## What changed (81 to 91)

1. **Tests and quizzes:** children test two new drawings, a circle and a triangle (from Suneet). A repeated quiz question became a check on what the AI keeps: little squares. Two recall questions now ask children to apply the idea.
2. **Teacher notes:** the plan's full squares line is now in the notes. An out-of-date note is fixed.
3. **Real-world link and pairing:** the teacher says real picture AIs learn from many named pictures. The paper task has a partner option and a solo option (from Suneet).
4. **Board wording:** AI02 boards now use the slides' words ("examples", "look, say it, tap its name"). Teach the Machine boards are unchanged.

**Checked:** all build and lesson checks pass, and all 14 steps were played end to end in the browser. The lesson still runs 54 minutes.

## Open questions and risks

- **Project page missing (question for Suneet):** the plan gives this lesson a "How I taught it" page in the child's AI portfolio. That page is not built yet, so the lesson does not promise it.
- **The child's AI stays on one device:** it reaches Lesson 3 only on the same device until saving to the server is built.
- **No check step before Teach:** children look over their examples instead, because the AI02 Teach board loses its Teach button in check mode.
- **Lesson 1 is affected:** the new board wording also shows in Lesson 1.
- **Not yet tested with users:** the 91 is a desk review plus one offline play, not a teacher or a class.

## Links

- Staging: https://class-lab-staging-git-agent-01475d-loadingpeacefullys-projects.vercel.app/projects/ai02-n02-teach-your-own-ai?bypass=on
- Draft pull request: https://github.com/loadingpeacefully/class-lab/pull/192
