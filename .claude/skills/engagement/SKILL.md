---
name: engagement
description: Design and review ClassLab for 6-8yo motivation and retention — the reward loop, progress feedback, celebration moments, and classroom social dynamics — without letting engagement mechanics undermine real learning. Use when shaping XP/mastery/streaks, celebration UX, the teacher live-view, or "make this more fun/sticky".
---

# engagement — the motivation lens

The learner is 6–8. Motivation must be immediate, visible, and earned by real progress — never
a dark pattern, never at the cost of the concept actually being learned.

## Principles
1. **Reward the learning, not the clicking.** XP/stars attach to genuine wins (a task truly
   solved → 3★ mastery for using the concept, 2★ for brute-force). Never reward faking completion.
2. **Immediate, legible feedback.** A 6-yo needs to SEE progress now — the robot moving IS the
   lesson (never freeze educational animation; no blanket reduced-motion reset — CLAUDE.md §7).
   Completion should land somewhere that feels like forward motion (e.g. onto the next concept).
3. **Celebrate real milestones**, sparingly. Level-complete splash, rescued-friend banner,
   shipped creation — tied to actual accomplishment, not every tap.
4. **Ownership → stickiness.** The "Create" step (draw/build their own) is the strongest
   retention lever — kids come back for what they made.
5. **Classroom social layer.** Presence (who else is here), the teacher's live peek + live quiz
   answers, per-lesson progress the teacher can see — belonging drives a cohort.
6. **Progression the child can feel:** unlock states, a curriculum they move through lesson by
   lesson, a growing portfolio/character. (See `feat/ux-improvements` + `feat/character-gamification`
   in memory `deleted-branch-recovery` — real prototypes worth reviving.)

## Guardrails (engagement must not fight learning or safety)
- No streaks/pressure that punish a kid who misses class.
- AI/creative features are behind spend caps + child-safety review (CLAUDE.md AI gate).
- Don't let a shiny mechanic bypass the concept forcing — if it makes the puzzle winnable
  without the concept, it's a regression, not engagement. (Invoke `coding-content` to check.)

## Reviewing an engagement change
Does it reward real progress? Is the feedback immediate + legible for a 6-yo? Does it respect
the animation/motion + safety rules? Does it leave the concept still forced? Would it make a
kid want to come back — for the right reason?
