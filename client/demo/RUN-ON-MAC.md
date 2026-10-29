# Run the ClassLab demo on a Mac

One page for running the local demo for the team. Every command here is
copy-paste. Nothing on this page touches your existing `~/class-lab`
checkout: the demo lives in its own folder, `~/classlab-demo`.

## 1. What this is

- The real ClassLab app, running on your Mac, with **pretend data**: one
  teacher (Ms. Rao), seeded rooms and children, and a fake server inside the
  demo process.
- **Nothing touches real classrooms, AI or money.** No Supabase, no OpenAI or
  fal.ai, no billing. AI pictures and replies are labelled placeholders ("Demo
  picture, no AI was used").
- **No `.env` file is needed or read.** The demo reads only the committed dummy
  settings in `client/demo/env/`, refuses to start if anything points at a real
  service, and only listens on your own Mac (127.0.0.1). The production `.env`
  files are never read; `pnpm dev` would read them, so never use `pnpm dev` for
  the demo.

## 2. One-time setup

**Check Node and pnpm** (in Terminal):

```bash
node -v    # want v22.x   (CI uses Node 22; the cold-boot test used v22.22.0)
pnpm -v    # want 9.x     (the repo names pnpm@9.0.0 in package.json)
```

The repo has no `.nvmrc` and no `engines` field; Node 22 is what CI runs.

- **No pnpm?** Node 22 ships with Corepack. Run `corepack enable`, then run
  `pnpm -v` again inside `~/classlab-demo` (Corepack picks pnpm 9.0.0 from
  `package.json`). If that fails: `npm install -g pnpm@9`.
- **Wrong Node?** If you use nvm: `nvm install 22 && nvm use 22`. With
  Homebrew: `brew install node@22` (follow its note to put it on your PATH).

**Make the demo folder** (once). If git asks you to log in, use the same GitHub
account as your other checkout.

```bash
git clone --branch agent/student-home-portfolio --single-branch https://github.com/loadingpeacefully/class-lab.git ~/classlab-demo
cd ~/classlab-demo && pnpm install --frozen-lockfile
```

Check: `ls ~/classlab-demo/client/demo/RUN-ON-MAC.md` must print the file. If
it is missing, the branch on GitHub does not have this page yet: stop and ask
for it to be pushed.

**Updating later** (only when told there is a new version). Run the two
checks first and **stop** if either fails:

```bash
git -C ~/classlab-demo status --porcelain        # must print NOTHING
git -C ~/classlab-demo branch --show-current     # must print agent/student-home-portfolio
```

If both are right:

```bash
git -C ~/classlab-demo pull --ff-only
cd ~/classlab-demo && pnpm install --frozen-lockfile
```

If `status` printed anything, or `pull --ff-only` refuses, do not try to fix
it: ask. (This page never uses stash, reset, clean or checkout.)

## 3. Start it

```bash
cd ~/classlab-demo && pnpm demo
```

Leave that Terminal window open. Then open the launcher:
**http://localhost:5174/demo.html**

The first time each page opens after an install it can take up to a minute
(Vite prepares that part of the app once); after that it is quick. Open the
pages you will show once before the team arrives. Stop the demo with **Ctrl-C** in that Terminal.

## 4. Who is who

**Teacher (Ms. Rao):** http://localhost:5174/rooms. It opens on the "Demo
Room" tab; the paid rooms are under "Classrooms". The launcher's "Open this
room as the teacher" links go straight to one room.

**Children** (each link logs that browser address in as that child):

| Room | Child | Link |
|---|---|---|
| Grade 1 · Coding Fundamentals | Diya | http://127.0.0.1:5174/play/demo-g1-diya-play-link |
| | Kabir | http://127.0.0.1:5174/play/demo-g1-kabir-play-link |
| | Mia | http://127.0.0.1:5174/play/demo-g1-mia-play-link |
| | Sam | http://127.0.0.1:5174/play/demo-g1-sam-play-link |
| Grade 4 · How AI Works | Anika | http://127.0.0.1:5174/play/demo-g4-anika-play-link |
| | Rohan | http://127.0.0.1:5174/play/demo-g4-rohan-play-link |
| | Zara | http://127.0.0.1:5174/play/demo-g4-zara-play-link |
| | Vivaan | http://127.0.0.1:5174/play/demo-g4-vivaan-play-link |
| Grade 7 · Build an AI Agent | Kiran | http://127.0.0.1:5174/play/demo-g7-kiran-play-link |
| | Tara | http://127.0.0.1:5174/play/demo-g7-tara-play-link |
| Mixed 1:1s | Nisha | http://127.0.0.1:5174/play/demo-mix-nisha-play-link |
| | Dev | http://127.0.0.1:5174/play/demo-mix-dev-play-link |
| Grade 7 · Agent Card ready (DEMO FIXTURE) | Meera | http://127.0.0.1:5174/play/demo-g7card-meera-play-link |
| Saturday Demo · Robo | Aanya | http://127.0.0.1:5174/play/demo-demo-aanya-play-link |

The launcher shows the same links as buttons. The showcase rooms (section 5)
add four more children; their links are printed by the script.

**Parent and public links** are made in the app, not fixed:
- **Parent link:** the teacher's room → **Portfolio** tab → **Walls** → "Make
  parent link". It is shown once; copy it then.
- **Public link:** appears after a grown-up says yes to a piece. The child sees
  "See it as others will" on `/portfolio`.

**Why the teacher is on `localhost` and children on `127.0.0.1`:** a browser
keeps one login per address. Both addresses reach the same demo, so a teacher
tab and a child tab can sit side by side. Opening a child link on `localhost`
would turn the teacher's browser into that child. Opening a second child on
`127.0.0.1` switches that browser to the new child; for two children at once,
use a private window or a second browser.

**Safari:** the same trick works in principle (Safari also keeps `localhost` and
`127.0.0.1` apart), but the demo was only tested in Chromium. If a tab shows
the wrong person, open that link in a private window (File → New Private
Window). Open parent links in a private window anyway, so they look like a
parent's phone.

## 5. Reset and showcase prep

**Reset** puts every room, child, piece of progress, credit and file back to
the start: the launcher's **Reset demo data** button, or open
http://localhost:5174/api/__demo/reset

**Before the team arrives** (with `pnpm demo` running, in a second Terminal):

```bash
cd ~/classlab-demo
curl -s http://localhost:5174/api/__demo/reset      # or the launcher button
node scripts/portfolio-demo-showcase.mjs
```

The script adds four rooms marked "(DEMO FIXTURE)" and prints a teacher,
child, parent and public link for each (the child and parent links are new
on every run). **Copy its output into a note now**:
the parent links are shown only once. Running it twice adds a second copy of
each room, so reset before running it again.

**Do not, during the demo:**
- run the check scripts (`portfolio-demo-flow`, `portfolio-demo-ui`,
  `portfolio-demo-webapp`, `demo-reset-check`). **They reset the data.** Run
  them before the prep above, if at all;
- edit or save any file inside `~/classlab-demo`: the app reloads every open
  tab, children's tabs included.

## 6. A 10-minute team demo

Open the launcher, a teacher tab, and one child tab side by side.

**A. The child's paid path (3 min).**
1. Teacher: on the launcher, Grade 4 · How AI Works → "Open this room as
   the teacher". Top right, the lesson button ("Lesson 5 · Break and Repair
   ▾") → Lesson 6 "Who Is Missing?" → "Unlock & make live".
2. Child: Anika's link → her home. (It still leads with Lesson 5, which she
   is part way through: open question QA3-05 below.)
3. Open the module page: every lesson, the steps done, and Lesson 6 as the
   amber "Up next" row → **Start**.

**B. Aanya's piece goes live (4 min).** Aanya's room: Saturday Demo · Robo.
1. Child: Aanya plays Robo's Rocket to the end. Solve each level with the
   right blocks and do not change a level after solving it (see limitations).
   Then "Send to my teacher".
2. Teacher: the room shows "1 to check" → **Portfolio** tab → Work to check →
   tick the check, add a note, "Approve · goes to the parent".
3. Teacher: **Walls** → "Make parent link" → copy → open it in a private
   window → "Yes, put it on the wall".
4. Child: `/portfolio` → "See it as others will": the public wall.
5. Child: hide the piece → reload the public page: it is empty at once. Show
   it again → it is back.
6. Child: change the program and "Send a new version": the old version stays
   live until the teacher and the parent both say yes again.

**C. The showcase rooms (3 min)**, using the links the script printed:
- **Robo (Leo):** the public link → his live wall → **Watch** a level: the
  robot replays his own program.
- **Planner (Ira):** the teacher link shows "1 to check" → open the piece →
  **Try it** runs her app in a locked frame → **Stop**.
- **Comic (Zoya):** the parent link → "Yes, put it on the wall".
- **World Cup (Arjun):** the child link → `/portfolio` → pick a wall name →
  "Send to my teacher". Then approve it in the teacher link, as in B.

Spare minute: Meera (her Agent Card capstone, with "Leave off wall"), or
"Report a problem" on a public piece (the room pill reads "1 reported").

## 7. If something goes wrong

- **"Port 5174 is already in use"** when starting: something is still running
  there. Find it with `lsof -iTCP:5174 -sTCP:LISTEN`. If it is an old
  `pnpm demo`, go to that Terminal and press Ctrl-C (or `kill <PID>` with the
  number `lsof` printed).
- **Launcher says "Could not reach the demo server":** `pnpm demo` is not
  running, or it stopped. Look at its Terminal.
- **Data looks wrong or half-done:** Reset (section 5). If that does not help:
  stop the demo (Ctrl-C), delete `~/classlab-demo/client/demo/.state.json`,
  run `pnpm demo` again (it prints `seeded fresh demo data`).
- **The teacher tab turned into a child** (a child link was opened on
  `localhost`): the launcher's "Clear teacher browser data" link.
- **Blank or stuck page:** hard reload (Cmd-Shift-R). The first load after an
  install is slow; wait for it once. Still blank: check the `pnpm demo`
  Terminal for a red error.
- **The showcase script prints `fetch failed`:** the demo is not running.
- **Internet:** needed for `git clone` and `pnpm install` (the first install
  downloads a few hundred packages). While running, the demo serves
  everything from your Mac, fonts included, except **Python lessons**, which
  download Python (Pyodide) from cdn.jsdelivr.net when opened. The 10-minute
  script above uses no Python lesson; in the cold-boot test the launcher,
  teacher, child, parent and public pages made no request outside the
  computer.

## 8. Known limitations (say these out loud if asked)

**Fake on purpose**
- The server is a stand-in that keeps data in memory (and in
  `client/demo/.state.json`). Nothing is saved anywhere else.
- There is no real login: links log people in.
- AI is a placeholder: pictures and replies say no AI was used.
- Credits follow the real rules, but nothing is billed.

**Not built yet**
- The Hatch exhibit (How AI Works Lesson 10 has no content yet; its "Final
  project" slot is a placeholder).
- The doodle exhibit (`doodle-l10-expo`).
- The real server and database for portfolios (PR-6), the public pages
  deployed with rate limits (PR-7), and staging. Nothing here is on staging
  or production.
- Meera's Agent Card is a DEMO FIXTURE: the lesson does not save the card
  yet, so the room carries a sample.

**Known gaps**
- A maze card replays the program saved for that level. If a child changes a
  level's blocks after solving it, the card may not show the solving program
  (QA3-01; a fix is in progress).
- An endless loop in the planner's "Try it" can freeze the browser tab.
- World Cup and archery cards show the lesson art and the win moment, not a
  replay of the shots.
- A parent link is shown once and only its fingerprint is kept. A lost one is
  remade in Walls, and the old one stops working.
- The comic in the showcase room is a fixture image, not a child's drawing.
- On a phone-width screen (390px), the child's top bar is too wide, so home
  and the module page scroll sideways.

**Open product questions for Suneet** (SYNC "Open for Suneet later"; the demo
keeps today's behaviour until they are decided or built)
- QA3-05: home keeps "Continue Lesson 5" after the teacher opens Lesson 6.
- QA3-07: the Portfolio nav item shows only when a module has a ready final.
- QA3-10: XP and stars in the existing lesson screens.
- QA3-11: `/rooms` opens on the Demo Room tab.
- QA3-09: the light-theme nav pill contrast is 3.46:1.
- QA2-04: Build an AI Agent art and its Ships line.

More detail: `client/demo/README.md` (how the demo is built and kept safe).

**How this page was tested:** on 2026-10-29, from a clean clone of this branch
in a Linux container (Node 22.22.0, pnpm 9.0.0, Chromium): the exact commands
above, the launcher, the child links (checked against the demo's own list),
one teacher and one child page, the showcase script and every link it printed.
It has not been run on a Mac or in Safari yet; the first run on your Mac is
that check.
