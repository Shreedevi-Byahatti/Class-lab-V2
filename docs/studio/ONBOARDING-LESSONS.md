# Onboarding: making AI02 lessons with the Lesson Studio

**How to use this file:** add it to your Claude Code chat in the `class-lab` folder and say "Read this file and set me
up." Claude does the setup, then asks you to start one new session. After that you make lessons by talking to Claude.

## What you are making

- **AI02 "Teach the Machine":** 11 lessons for ages 6 to 8. Suneet approved the plan:
  `docs/curriculum-v2/modules/AI02/MODULE-PLAN.md`, section 5, one block per lesson.
- **You make lessons 2 to 10, in order.** Lesson 11 (the portfolio project) is Suneet's.
- **Lesson 1 is the standard.** Play it before you start:
  https://class-lab-staging-git-agent-9e7560-loadingpeacefullys-projects.vercel.app/projects/ai02-n01-guessing-machine?bypass=on
- **Each lesson goes:** slides, then the lesson built in the app and shown on your computer, then pushed to staging,
  where the teacher reviews it on a link. You fix what the teacher says. When the teacher is happy, you stop: Suneet
  merges when he is back.

## You, once

- Accept the Vercel invite email and sign in to Vercel **with GitHub** (your GitHub account). Without this, Vercel
  blocks the staging build and there is no link for the teacher.

## Claude: set this person up, in order

1. Run `git status`. If there are unsaved changes, commit them on the current branch and push that branch. Never push
   `claude/relaxed-galileo-vspgn`, `main` or `staging`.
2. Run `git fetch origin`, then `git checkout agent/studio-ai02-n02`. The Studio tools exist only on the lesson
   branches (`agent/studio-ai02-n02` to `agent/studio-ai02-n10`), not on production.
3. If `.git/hooks/pre-push` does not exist, run `sh scripts/install-git-hooks.sh`.
4. Check `node --version` (22 or newer), `pnpm --version` (if missing: `npm install -g pnpm`) and
   `gh api user --jq .login` (if it fails, ask the person to run `gh auth login`). Then run `pnpm install`.
5. Tell the person: "Setup is done. Close this session and start a new Claude Code session in the class-lab folder.
   When it asks, approve `lesson-studio`. Then type the first line under 'Making a lesson'." The Studio tools load
   only when a session starts.

## Making a lesson: what you type, in order

1. "Use the lesson-studio skill. Read docs/studio/HANDOVER-LESSONS.md, then make lesson AI02-N02 from the approved
   module plan, to the same standard as lesson 1. Start with studio_start_here."
2. When the slides are done: "Now build AI02-N02 in the app, the way N01 is built, and show it to me on my computer."
   Play every step, get answers wrong on purpose, and tell Claude what to change.
3. "Push it to staging and give me the teacher's link." Send that link to the teacher.
4. Paste the teacher's feedback into the session. Claude fixes it, you look, then "Push it to staging again." The
   teacher reloads the same link.
5. When the teacher is happy: "Save my work." Then the next lesson: ask Claude to switch to
   `agent/studio-ai02-n03`, start a new session, and type the same lines with N03.

To check the Studio is connected, type `/mcp`: it shows `lesson-studio` as connected.

## Rules

- Never merge, never mark a draft pull request ready, and never push `claude/relaxed-galileo-vspgn`, `main` or
  `staging`.
- Only send the **class-lab-staging** link. The `classlab-brightchamps` link uses the live classroom database: never
  open or send it.
- One lesson per session, on its own branch.
- Nobody approves slides. The teacher reviews the lesson. Suneet approves module plans and merges.
- A question for Suneet: write it as a comment on that lesson's draft pull request, and carry on.

## If something goes wrong

- **No `studio_` tools:** you are not on a lesson branch, or you did not start a new session after switching. Type
  `/mcp` to check.
- **"Vercel blocked the build":** the Vercel invite is not accepted yet, or you signed in to Vercel without GitHub.
- **A check fails on push:** Claude shows which one and why. Fix it, look again, push again.
- More help: "If something goes wrong" in `docs/studio/START-HERE-LESSONS.md`.
