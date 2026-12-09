# Onboarding: making AI02 lessons with the Lesson Studio

## Start here (in the Claude desktop app)

1. Open the Claude desktop app and go to the **Code** tab. Not Chat, and not Cowork: those run on a separate machine
   that cannot use your computer's GitHub sign-in.
2. Start a new session with the environment set to **Local** (this computer), not a cloud environment. As the project
   folder, pick your `class-lab` folder. No `class-lab` folder on this computer?
   Pick any folder (for example Documents): Claude downloads it for you.
3. Leave **Worktree off**. With it on, the Studio does not load.
4. Attach this file (the **+** button, or drag it in) and type: **"Read this file and set me up."**

Claude does the setup, then asks you to start one more new session. After that you make lessons by talking to Claude.

## What you are making

- **AI02 "Teach the Machine":** 11 lessons for ages 6 to 8. Suneet approved the plan:
  `docs/curriculum-v2/modules/AI02/MODULE-PLAN.md`, section 5, one block per lesson.
- **You make lessons 2 to 10, in order.** Lesson 11 (the portfolio project) is Suneet's.
- **Lesson 1 is the standard.** Play it before you start (the link must end in `?bypass=on`):
  https://class-lab-staging-git-agent-9e7560-loadingpeacefullys-projects.vercel.app/projects/ai02-n01-guessing-machine?bypass=on
- **Each lesson goes:** slides, then the lesson built in the app and shown on your computer, then pushed to staging,
  where the teacher reviews it on a link. You fix what the teacher says. When the teacher is happy, you stop: Suneet
  merges on return.

## You, once

- Accept the Vercel invite email. Then in Vercel, **Account Settings, Authentication**, connect your **GitHub**
  account. Without that connection Vercel still blocks the staging build, even after you joined, and there is no link
  for the teacher.

## Claude: set this person up, in order

0. You must run on the person's own computer. If your shell is another machine (a Linux shell while the folder is on
   Windows, a cloud machine, Cowork), change nothing: tell the person to start a new session in the Code tab with the
   environment set to Local and this folder, and to attach this file again.
1. If this session already has the `lesson-studio` tools (`studio_start_here` and the rest) and the folder is on a
   lesson branch, setup is done: go to "Making a lesson".
2. If the session's folder is not a `class-lab` checkout, run `gh repo clone loadingpeacefully/class-lab` (or
   `git clone https://github.com/loadingpeacefully/class-lab.git`) inside it, and work in the new `class-lab` folder.
3. Run `git status`. If there are unsaved changes, commit them on the current branch and push that branch. Never push
   `claude/relaxed-galileo-vspgn`, `main` or `staging`.
4. Run `git fetch origin`, then switch to the branch of the lesson the person is making:
   `git checkout agent/studio-ai02-nNN` (lesson 2 is `agent/studio-ai02-n02`; use lesson 2 if they did not say).
   The Studio tools exist only on these lesson branches, not on production.
5. If `.git/hooks/pre-push` does not exist, run `sh scripts/install-git-hooks.sh`.
6. Check `node --version` (22 or newer), `pnpm --version` (if missing: `npm install -g pnpm`) and
   `gh api user --jq .login` (if it fails, ask the person to run `gh auth login`). Then run `pnpm install`.
7. Tell the person, with the folder's full path filled in: "Setup is done. In the Code tab, start a new session, pick
   the folder <full path of class-lab>, and leave Worktree off. If it asks, trust the folder and approve
   `lesson-studio`. Then type the first line under 'Making a lesson'." The Studio tools load only when a session
   starts in that folder on a lesson branch.

## Making a lesson: what you type, in order

1. "Use the lesson-studio skill. Read docs/studio/HANDOVER-LESSONS.md, then make lesson AI02-N02 from the approved
   module plan, to the same standard as lesson 1. Start with studio_start_here."
2. When the slides are done: "Now build AI02-N02 in the app, the way N01 is built, and show it to me on my computer."
   Play every step, get answers wrong on purpose, and tell Claude what to change.
3. "Push it to staging and give me the teacher's link." Send that link to the teacher exactly as given: it ends in
   `?bypass=on`.
4. Paste the teacher's feedback into the session. Claude fixes it, you look, then "Push it to staging again." The
   teacher reloads the same link.
5. When the teacher is happy: "Save my work. Then switch to agent/studio-ai02-n03." Start a new session in the same
   folder (Worktree off) and type the same lines with N03.

**Is the Studio connected?** The first line answers it: if Claude says it has no `studio_start_here` tool, it is not.

## Rules

- Never merge, never mark a draft pull request ready, and never push `claude/relaxed-galileo-vspgn`, `main` or
  `staging`.
- Only send the **class-lab-staging** link. The `classlab-brightchamps` link uses the live classroom database: never
  open or send it.
- One lesson per session, on its own branch.
- Nobody approves slides. The teacher reviews the lesson. Suneet approves module plans and merges.
- A question for Suneet: write it as a comment on that lesson's draft pull request, and carry on.

## If something goes wrong

- **No `studio_` tools:** the session's folder is not on a lesson branch, Worktree was on, or you did not start a new
  session after switching. Start a new session in the `class-lab` folder with Worktree off.
- **"Vercel blocked the build":** the Vercel invite is not accepted yet, or your Vercel account is not connected to
  GitHub (Account Settings, Authentication).
- **A staging link shows a sign-in page:** it lost its `?bypass=on` ending. The app removes that ending from the address
  bar once the lesson opens, so never copy the link from the address bar: send it as the Studio gives it.
- **A check fails on push:** Claude shows which one and why. Fix it, look again, push again.
- More help: "If something goes wrong" in `docs/studio/START-HERE-LESSONS.md`.
