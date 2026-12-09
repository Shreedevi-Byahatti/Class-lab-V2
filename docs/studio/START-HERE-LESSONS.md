# Start here: making a lesson with the Lesson Studio

New to AI02? Read [`HANDOVER-LESSONS.md`](HANDOVER-LESSONS.md) first: where things stand and what to do first.

For anyone making a Curriculum V2 lesson. The lessons Suneet has approved are the standard: make each new lesson the
same way. One lesson at a time, one session per lesson.

## What a lesson is

1. **The teaching deck:** the slides, checked by the Studio, with every AI answer tested on the real picture AI and a
   critic's review. Nobody approves the slides: the checks and the critic are their review.
2. **The lesson in the app:** what children actually play. You see it on your computer first, then send it to
   **staging** (a copy of the app with its own practice database), where a teacher tries it from a link.
3. **Suneet's review:** when the teacher is happy, you stop. Suneet opens the same staging link, and only Suneet's merge puts
   the lesson in front of real classrooms.

## Before you start (once)

- Access to the GitHub repository `loadingpeacefully/class-lab` (Suneet adds people).
- **Best: Claude Code on your own computer** (the Claude desktop app, Code tab), with the repository cloned. Then "see it
  on my computer" opens in your own browser. Install once: git, Node 22, pnpm, and the GitHub command line (`gh`),
  signed in with `gh auth login`. The Studio uses `gh` to open the draft pull request and read the staging link.
- **Also fine: Claude Code on the web** (claude.ai/code). Your browser cannot open a cloud session's computer, so you
  skip the local look and go straight to staging, which is just as safe.
- Use a **plain Claude Code session**, not a thread inside a Claude project: a project thread starts without the
  Studio's tools. Never copy a `.env` file anywhere: nothing here needs one.

## Each lesson, step by step

1. **Open a new session** on the lesson's own branch, `agent/studio-ai02-nNN` (for lesson 3: `agent/studio-ai02-n03`).
   Lessons 2 to 10 each have one. On your computer: `git checkout agent/studio-ai02-n03`, then start Claude Code in that
   folder. On the web: pick that branch when you start the session.
2. **Type this** (change the lesson number):

   > Use the lesson-studio skill. Make lesson AI02-N03 from the approved module plan, in the same way and to the same
   > standard as the lessons Suneet has approved. Start with studio_start_here.

3. **Let it work.** It reads the plan, the rules and Suneet's finished lessons, writes the slides, checks them, has a
   critic review them, tests every AI answer it shows, and fixes what the critic finds. It may ask you questions:
   answer them, or say "your call".
4. **When the slides are done**, keep going. Type:

   > Now build AI02-N03 in the app, the way N01 is built, and show it to me on my computer.

   It makes a folder for the lesson (`studio_app_start`), builds it, and opens it **offline** on your computer
   (`studio_preview_local`): no database, nothing saved, no AI. Play every step, and get some answers wrong on purpose.
   Tell it what to change.
5. **When you like it**, type:

   > Push it to staging and give me the teacher's link.

   It runs every check first (the lesson's words, the code, the lesson rules, the tests, the build) and refuses if one
   fails. Then it pushes the lesson's branch (`agent/ai02-n03-app`), opens one **draft** pull request that says "do not
   merge", and gives you the **staging link** (`studio_staging_link`). Send that link to the teacher.
6. **Teacher feedback:** paste it into the session ("The teacher says: ..."). It fixes it, shows you on your computer,
   and pushes again. The teacher reloads the same link. Repeat until the teacher is happy.
7. **Then stop.** Tell Suneet the lesson is ready on staging (the draft pull request has the link). Suneet reviews and merges.

## Who approves what

- **Suneet approves the module:** its plan, the lessons, the skills taught, and its portfolio project. Suneet builds the
  portfolio project himself.
- **Nobody approves the slides.** The Studio's checks and a critic review them.
- **A teacher reviews the lesson** on staging, from the link.
- **Suneet merges** the lesson's draft pull request when it is ready. That merge is the only way a lesson reaches real
  classrooms.
- **The portfolio project:** a lesson saves the child's work that its plan names (the table in `MODULE-PLAN.md`
  section 2, "How it builds across the module"). The portfolio pages that show that work are Suneet's.

## If something goes wrong

- **The teacher sees a Vercel login page** instead of the lesson: the staging app's login wall is on. Only the owner
  of the Vercel account can switch it off (Vercel, project `class-lab-staging`, Settings, Deployment Protection).
- **`studio_staging_link` says it is not ready:** Vercel needs about two minutes after a push. Ask again.
- **It says Vercel blocked the build** (or there is still no build after 10 minutes): the GitHub account that pushed is
  not on Suneet's Vercel team. Only Suneet can add it. Keep working; note it in the draft PR.
- **A check fails on push:** the session shows which one and why. Fix it, look again on your computer, push again.
- **The session has no `studio_` tools:** see the rules below.

## Rules

- **One lesson per branch, one branch per session.** Never work on two lessons in one session.
- **Only Suneet merges.** Never merge a pull request, never mark the draft "ready", and never touch
  `claude/relaxed-galileo-vspgn`, `main` or `staging`. The Studio installs a guard on your computer that refuses those
  pushes.
- **Only ever send the class-lab-staging link.** The Vercel comment on the pull request also lists a
  `classlab-brightchamps` link: that one uses the **live classroom database**. Never open it or send it.
- **Before you stop**, ask the session to "save the work" (`studio_save_work`), so nothing lives only in the session.
- **If the session has no `studio_` tools**, you opened a project thread: close it and open a plain session (step 1).
- **Cost:** sessions use your Claude plan's usage limits; there is no separate bill.

## Where things are

- The module plan (what each lesson teaches): `docs/curriculum-v2/modules/AI02/MODULE-PLAN.md`.
- How a deck is made: `docs/curriculum-v2/modules/AI02/DECK-BRIEF.md`. The rule book: `docs/LESSON-RULES.md`.
- The tools: `tools/studio-mcp/README.md`.
