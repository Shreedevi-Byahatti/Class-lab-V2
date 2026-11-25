# Welcome to Codebr{AI}ns (the ClassLab repo)

Codebr{AI}ns is a live coding product for children (Grade 1 and up). Teachers teach real
classes on it every week. In the code and this repo it is still called **ClassLab**.

This is your starter guide. Read it once, then hand it to your Claude. Suneet will give you
more context as you go.

---

## The 3 rules that matter most

1. **Never push to `claude/relaxed-galileo-vspgn` or `main`.** `claude/relaxed-galileo-vspgn`
   is production: whatever lands there reaches real children in about a minute. `main` is
   old and unused. Always work on your own branch.
2. **Only Suneet merges.** You push your branch and open a pull request (PR). Suneet
   reviews it and merges it.
3. **Push before you stop.** At the end of every work session, commit and push your branch,
   even if the work is unfinished. Nothing should live only on your laptop.

---

## 1. One-time setup

You need: a GitHub account (Suneet adds you to the repo), **git**, **Node 22**, **pnpm 9**
and **Claude Code**.

1. Accept the GitHub invite (check your email, or github.com/notifications).
2. Install the tools if you don't have them:
   ```bash
   npm install -g pnpm@9
   ```
   Node 22: https://nodejs.org. Claude Code: https://claude.com/claude-code.
3. Get the code. **Important:** GitHub opens on the old `main` branch, so switch to the
   production branch right after cloning:
   ```bash
   git clone https://github.com/loadingpeacefully/class-lab.git
   cd class-lab
   git switch claude/relaxed-galileo-vspgn
   pnpm install
   ```
4. Install the safety hook. It stops a push to production by accident:
   ```bash
   sh scripts/install-git-hooks.sh
   ```
5. Check that everything works. These need no passwords or keys:
   ```bash
   pnpm validate:lessons
   pnpm typecheck
   pnpm build
   ```

**Keys:** you don't need any keys to start. Do not ask for production keys. When you need to
run the app, Suneet will give you **staging** keys (a safe test copy). Until then, skip
`pnpm dev`.

---

## 2. How you work, every time

```bash
# 1. Start from the latest production code
git switch claude/relaxed-galileo-vspgn
git pull

# 2. Make your own branch: your name + a short topic
git switch -c yourname/short-topic        # example: priya/robot-lesson-1

# 3. Work, then save and upload
git status                                # check what changed. Never commit a .env file
git add <the files you changed>
git commit -m "What you did, in plain words"
git push -u origin yourname/short-topic
```

**4. Open a pull request** on GitHub: go to the repo, click "Compare & pull request", and
set **base** to `claude/relaxed-galileo-vspgn` (not `main`). Write what you changed and how
you checked it. Then tell Suneet.

Next day, keep working on the same branch and push again. Start a new branch for each new
piece of work.

### Your first practice run

Do steps 1-3 once with a branch called `yourname/hello`. Add one line about yourself to a
new file `docs/team/yourname.md`, commit, push. Don't open a PR. If the push works, your
access works. Tell Suneet.

---

## 3. Working with Claude

Open Claude Code inside the `class-lab` folder. Claude reads `CLAUDE.md` (the repo rules)
automatically. Start your first session with:

> Read ONBOARDING.md, CLAUDE.md and docs/LESSON-RULES.md. I am new to this project.
> Explain in simple words how a lesson is built here. Work only on my own branch, never
> push to claude/relaxed-galileo-vspgn or main, and remind me to push before I stop.

Good habits with Claude:
- Ask it to show you the change and run `pnpm validate:lessons` before you commit.
- If it wants to run something that writes to a database or calls an AI service, stop and
  ask Suneet first.
- If you are unsure, ask Suneet. A question is cheaper than a broken lesson for a child.

---

## 4. Where things are

| What | Where |
|---|---|
| Repo rules (read first) | `CLAUDE.md` |
| How to build a good lesson | `docs/LESSON-RULES.md` |
| Lessons (one JSON file each) | `client/src/data/projects/<lesson-id>.json` |
| List of all lessons | `client/src/data/projects/index.json` |
| Lesson format (what a lesson file may contain) | `client/src/data/projects/schema.ts` |
| What has shipped, what is in progress | `docs/platform-foundations/STATUS.md` |

Don't trust the root `README.md`: it describes an older version of the product.

---

## 5. Don't

- Don't push to `claude/relaxed-galileo-vspgn` or `main`. Don't merge your own PR.
- Don't commit any `.env` file, password or key.
- Don't use production keys, and don't run scripts that call AI services or change data
  without asking.
- Don't delete branches, files or data you didn't create without asking.
