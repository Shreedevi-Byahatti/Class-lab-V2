# Handover: making AI02 lessons (from 9 December 2026)

Read this first. It says where things stand, how to set up, and how to make a lesson from start to staging without
waiting for anyone. The step-by-step guide is [`START-HERE-LESSONS.md`](START-HERE-LESSONS.md). Starting fresh? Hand Claude [`ONBOARDING-LESSONS.md`](ONBOARDING-LESSONS.md) first. To start each lesson: the one message in [`LESSON-PROMPT.md`](LESSON-PROMPT.md).

**You can hand this file to Claude.** Claude: if this session does not list the `lesson-studio` tools (`studio_...`),
do "Set up once" steps 1 to 3 below, then ask the person to start a new Claude Code session in the `class-lab` folder
and continue there. The tools load only when a session starts, and only on a lesson branch.

## Where things stand

- **The module:** AI02 "Teach the Machine", 11 lessons for ages 6 to 8. Suneet approved its plan (PR 188): what each
  lesson teaches, the skills, and the portfolio project "My Picture AI". The plan is
  `docs/curriculum-v2/modules/AI02/MODULE-PLAN.md`; section 5 has one block per lesson.
- **Lesson 1 is finished and is the standard.** Its slides were approved (PR 189), it is built in the app, and it is
  on staging:
  https://class-lab-staging-git-agent-9e7560-loadingpeacefullys-projects.vercel.app/projects/ai02-n01-guessing-machine?bypass=on
  Its draft pull request (PR 190) waits for Suneet. Play it before you start: every new lesson should look and work
  like it, and like the live Teach the Machine lessons 1 to 5 (use what they use).
- **What lessons 1 to 5 do, and what N01 should still improve:** `decks/01/lesson/LAYOUT-NOTES.md` on the branch
  `agent/studio-ai02-n01`. In short: one drawing and one decision per screen, the AI machine in the right rail, and
  teacher notes whose "teaches" line names the idea, not the answer. Its open N01 items can be done by anyone.
- **Lessons 2 to 10 are ready to start.** Each has its own branch (`agent/studio-ai02-n02` … `agent/studio-ai02-n10`)
  with the latest tools. Do them in order: each lesson builds on the one before.
- **Lesson 11** ships the portfolio project, which Suneet builds. Leave it.
- **Where the lessons live in the app:** their own module, `ai02` ("Teach the Machine"), which is **unpublished**: it is
  on no list, and a student cannot open its lessons. The old Teach the Machine (`teach-the-machine`, lessons 1 to 10)
  stays exactly as it is until launch. Each lesson is `"status": "teacher-preview"` until then; a teacher (and the
  staging link) can open it.

## Set up once

**First, Suneet (once, before handing over):** add the person's GitHub account to the Vercel team (Vercel, Team
Settings, Members). Without it Vercel blocks every staging build from their pushes, so there is no link for the teacher.
This happened on 25 November.

1. Install git, Node 22, pnpm (`npm install -g pnpm`) and the GitHub command line, then run `gh auth login`. Already
   set up from `ONBOARDING.md`? Skip to step 3.
2. Clone `loadingpeacefully/class-lab`.
3. In that folder: `git fetch origin`, then `git checkout agent/studio-ai02-n02`. **The Studio tools are only on the
   lesson branches, not on production**, so do this before opening Claude Code.
4. Open that folder in Claude Code on your computer (the Claude desktop app, or `claude` in a terminal). In the desktop
   app: the Code tab, with Worktree off. Trust the folder and approve `lesson-studio` once. If Claude Code was already
   open, start a new session.
5. In the session, ask: "Run studio_start_here for AI02". Its `setup` part says `ready: true`, or tells you exactly what
   to install.

(Claude Code on the web also works and needs no installing, but cannot show the lesson on your computer: you go straight
to staging.)

## Make a lesson

Open a session on the lesson's branch (for lesson 2: `git checkout agent/studio-ai02-n02`) and type:

> Use the lesson-studio skill. Make lesson AI02-N02 from the approved module plan, to the same standard as lesson 1.
> Start with studio_start_here.

Then, in order:

1. **Slides.** It writes, checks and critiques them, and tests every AI answer. Nobody approves slides.
2. **"Now build AI02-N02 in the app, the way N01 is built, and show it to me on my computer."** It opens offline: no
   database, nothing saved. Play every step, and get answers wrong on purpose. Tell it what to change.
3. **"Push it to staging and give me the teacher's link."** It runs every check first, then gives you the link.
4. **Send the link to the teacher.** The link opens the lesson straight away, with no login.
5. **Paste the teacher's feedback into the session.** It fixes, you look, it pushes again. The teacher reloads.
6. **When the teacher is happy, stop** and start the next lesson. Suneet reviews and merges on return.

## The module, merging and launch

- **Each new lesson starts from the previous lesson's branch** while that one is not merged (`studio_app_start` does
  this), so it has the module and the earlier lessons' parts. So **Suneet merges the lessons in order**: N01 (PR 190),
  then N02, and so on. Merging changes nothing a classroom sees, because the module is unpublished.
- **The push to staging checks the placement:** the lesson is in the `ai02` module only, open on its module page
  (`client/src/data/modules/ai02.json`), and teacher-only while the module is not live.
- **Launch (Suneet, once the module is approved):** one small change: `ai02` published and its lessons `"published"`;
  `teach-the-machine` unpublished and its lessons `"draft"`. Nothing is deleted (ids are permanent). On 8 December no
  classroom on production had ever used the old Teach the Machine; check again on launch day.

## Who approves what

| What | Who |
| --- | --- |
| A module's plan (lessons, skills, portfolio project) | Suneet |
| Slides | Nobody: the Studio's checks and a critic |
| The lesson | The teacher, on the staging link |
| Going live to classrooms | Suneet, by merging the draft pull request |

## Rules

- **Never merge, never mark a draft pull request ready**, and never push `claude/relaxed-galileo-vspgn`, `main` or
  `staging`. Only Suneet's merge puts a lesson in front of children.
- **Send the teacher's link exactly as the Studio gives it,** ending in `?bypass=on`. The app removes that ending from
  the address bar once the lesson opens; a link copied from there shows a sign-in page instead.
- **Only send the class-lab-staging link.** The Vercel comment on each pull request also shows a
  `classlab-brightchamps` link: it uses the **live classroom database**. Never open or send it.
- **One lesson per session, on its own branch.** The tools refuse anything else.
- **Never copy a `.env` file** into the project. Nothing here needs one.
- **Lesson rules:** `docs/LESSON-RULES.md`. For example: no em dashes, no he or she, no other module named on screen.

## Things to know

- **Saving.** From lesson 2, lessons save the child's work (the plan's "Project piece" for each lesson), and the
  portfolio project reads it. Save it the way the live Teach the Machine lessons do; do not invent a new way. The
  staging link has no login, so the teacher cannot test saving or carrying work to the next lesson there. Note what
  needs checking in the lesson's draft pull request for Suneet.
- **The teacher's view of answers.** In a classroom the teacher sees each child's answers per step. Quizzes report by
  themselves; every board must report what the child did (`boardNote`), as all lesson 1-5 boards do. The push to
  staging refuses a board that does not. The teacher cannot see this view from the staging link (it needs a classroom
  with students), so a new board's report is checked by its test and by Suneet.
- **Pictures.** Reuse existing pictures where they fit. New paintings wait for Suneet's budget: describe what is needed
  in the lesson's draft pull request instead.
- **If something needs Suneet** while Suneet is away, write it as a comment on that lesson's draft pull request and carry
  on with the next lesson.
- **If something goes wrong:** see "If something goes wrong" in [`START-HERE-LESSONS.md`](START-HERE-LESSONS.md), and the
  tools' guide in `tools/studio-mcp/README.md`.
