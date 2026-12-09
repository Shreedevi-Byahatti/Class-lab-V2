# The one message to start a lesson

Paste the message below into a new Claude Code session: the Claude desktop app, the **Code** tab, environment
**Local**, the `class-lab` folder, Worktree off. For the next lesson, change only the lesson number on its first line.

```text
Lesson number: 02. (For the next lesson I change only this number.)

Set me up and make this lesson of AI02 "Teach the Machine". Below, NN means the lesson number above: the branch is agent/studio-ai02-nNN and the lesson is AI02-NNN. Work through the parts in order and explain each step in plain words. Never type a password or sign in for me: when a sign-in is needed, open the page and ask me to do it. If something fails and you cannot fix it, stop and write me a short report I can send to Suneet.

PART 1: Check this session
1. You must be Claude Code running on my own computer, in my class-lab checkout (on my laptop: C:\Users\user\codebrains\class-lab, not the OneDrive or E:\ copies). If you are not (another folder, the Chat tab, Cowork, a cloud machine), change nothing and tell me these clicks: in the Claude desktop app click the </> (Code) icon, start a New session, choose Local, choose that folder, leave Worktree off, approve lesson-studio if asked, then paste this message again.
2. Run git fetch origin. If the branch is not agent/studio-ai02-nNN: commit and push any unsaved work on the current branch, then switch to it. Never push claude/relaxed-galileo-vspgn, main or staging.
3. You must have the lesson-studio tools (studio_start_here). If not, tell me to start a new session in this folder, approve lesson-studio, and paste this message again.

PART 2: Check my connections
4. GitHub: gh api user --jq .login must print my GitHub account, and gh api repos/loadingpeacefully/class-lab --jq .permissions.push must print true. If gh is signed out, ask me to run gh auth login.
5. Git identity: git config user.email must match the email on my earlier commits here: gh api "repos/loadingpeacefully/class-lab/commits?author=<my GitHub account>&per_page=1" --jq ".[0].commit.author.email". If they differ, tell me before changing anything.
6. Vercel: with your browser tools (the desktop app's browser, or Claude in Chrome), open vercel.com, then Account Settings, then Authentication. Under Login Connections, GitHub must show my GitHub account as connected. If it does not, click Connect next to GitHub and let me finish the GitHub sign-in, then check again. Without this, Vercel blocks every staging build. If you have no browser tools, tell me these clicks and wait until I say done.
7. Lesson 1: open https://class-lab-staging-git-agent-9e7560-loadingpeacefullys-projects.vercel.app/projects/ai02-n01-guessing-machine?bypass=on and confirm the lesson opens, not a sign-in page. Let me play it: it is the standard for every lesson.
8. Tell me in one short list what is ready and what is not, then stop and wait. I review lesson 1 now, and say "start the lesson" when I am ready.

PART 3: Make the lesson
9. Use the lesson-studio skill. Read docs/studio/HANDOVER-LESSONS.md and docs/LESSON-RULES.md, then make lesson AI02-NNN from the approved module plan, to the same standard as lesson 1. Start with studio_start_here.
10. Slides first. When they are done, build the lesson in the app the way N01 is built and show it to me on my computer. If it will not open on my computer, run all the checks and push to staging instead.
11. When I say I am happy: push it to staging and give me the teacher's link exactly as the Studio gives it (it ends in ?bypass=on).
12. When I paste the teacher's feedback: fix it, show me, and push to staging again.
13. When the teacher is happy: save my work, and tell me to start a new session and paste this message again with the next lesson number. This message is in docs/studio/LESSON-PROMPT.md.

Rules: never merge, never mark a pull request ready, never push claude/relaxed-galileo-vspgn, main or staging. Only send the class-lab-staging link, never the classlab-brightchamps one. Questions for Suneet go as a comment on the lesson's draft pull request.
```
