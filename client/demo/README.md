# ClassLab local demo (`pnpm demo`)

The real ClassLab app running on your computer with pretend data. A teacher
and children can use it side by side, and what one does shows up for the
other. Nothing touches production: no real Supabase, no AI provider, no money.

**Running it on a Mac for the team?** Use [`RUN-ON-MAC.md`](./RUN-ON-MAC.md):
a separate clone, every role's link, reset and prep, a 10-minute demo script,
troubleshooting and known limitations.

## Run it

```bash
pnpm install          # once
pnpm demo             # from the repo root
```

Then open the launcher: **http://localhost:5174/demo.html**

Stop it with Ctrl-C. Do not use `pnpm dev` for this: `pnpm dev` reads the
repo-root `.env`, which points at production (CLAUDE.md §4).

## The two-address trick

| Who | Address | Why |
|---|---|---|
| Teacher (Ms. Rao) | `http://localhost:5174` | |
| Children | `http://127.0.0.1:5174/play/<token>` | a different address, so the browser keeps a separate login |

A browser keeps one session per address. Opening a child's play link on
`localhost` would turn the teacher's browser into that child. Using
`127.0.0.1` for children lets a teacher tab and a child tab sit side by side
in the same browser. Opening another child's link on `127.0.0.1` switches that
browser to the new child. For two children at once, use a second browser
profile or a private window.

## Personas (the seed)

All ids are real lesson and task ids from `client/src/data`; the server checks
this on every reseed and prints `SEED WARNING` for any that does not exist, and
for a lesson marked finished without every one of its steps done (add the
lesson's task ids to `TASKS` in `server/seed.ts`).

| Room | Type | Module | Open lessons | Children |
|---|---|---|---|---|
| Grade 1 · Coding Fundamentals | paid | coding-fundamentals | tiny L1-L3 (L3 current) | Diya (G1, finished L1-L2, mid L3), Kabir (G2, mid L2), Mia (Kindergarten), Sam (no grade set) |
| Grade 4 · How AI Works | paid | how-ai-works | blip L1-L5 (L5 current) | Anika (mid L5 right now), Rohan (finished L1-L3), Zara (finished L1), Vivaan (new) |
| Grade 7 · Build an AI Agent | paid | build-an-ai-agent | agent L1-L2 (L2 current) | Kiran (mid L2), Tara (finished L1) |
| Mixed 1:1s | paid | none (see below) | blip-l1-hatch, agent-l1-full-command | Nisha (G4), Dev (G7) |
| Grade 7 · Agent Card ready (DEMO FIXTURE) | paid | build-an-ai-agent | agent L1-L10 (L10 active) | Meera (G7): L1-L10 finished, every step of every lesson done (41 of 41), with a seeded `agent_card_final.json`. DEMO FIXTURE: the lesson does not write that file until CT-4. Kiran in the Grade 7 room stays locked (L1-L2) for the closed path |
| Saturday Demo · Robo | demo | none | robo-junior | Aanya |

Play tokens are fixed (`demo-g4-anika-play-link` and so on) so links survive a
reset. The launcher always shows the current links.

**Portfolio.** Each room on the launcher has a **Portfolio** link
(`/rooms/<id>?tab=check`): the room page's Portfolio tab, with Work to check and
Walls. The parent link is made by the teacher in **Walls** ("Make parent link");
the public link appears once a grown-up has said yes to a piece (the child sees
"See it as others will" on `/portfolio`).

**Defaults chosen**
- *Mixed 1:1s* has `module_id = null`: a real `classes` row holds one module,
  and a mixed room has none that fits both children.
- The teacher is not an admin (`isAdmin: false`, `canManageInvites: false`).

## Reset and clean starts

- **Reset demo data** (launcher button, or `GET /api/__demo/reset`) puts rooms,
  students, progress, credits and files back to the seed.
- Each browser address also keeps its own saved state in localStorage. The
  launcher has "Clear teacher browser data" and "Clear child browser data"
  links (`/demo.html?clear=1` on each address).
- `GET /api/__demo/state` dumps the whole demo database as JSON.
- `GET /api/__demo/log` lists the last 500 API requests (who, path, status).
- `GET /api/__demo/routes` lists every route the fake server answers.

State is saved to `client/demo/.state.json` (gitignored) about 400ms after a
change, and on shutdown. Uploaded files go to `client/demo/.files/`
(gitignored).

**Deleting `client/demo/.state.json` reseeds on the next boot**: stop the demo
(Ctrl-C), delete the file, run `pnpm demo` again; the terminal prints
`seeded fresh demo data`, and the reseed also empties `client/demo/.files/`
apart from the seeded Agent Card file. An old state file from an earlier seed
version is reseeded the same way (`state file is version N, expected M`).

**Every way to a clean start gives the same seed** (checked by
`scripts/demo-reset-check.mjs`, below): `GET /api/__demo/reset`, the
launcher's Reset button (it calls the same route), and a fresh boot with no
state file. Reset also clears the portfolio's state (`ext`), so walls,
versions, parent links and frozen files are gone.

## Safety guarantees (and how each is enforced)

1. **The production `.env` is never read.** `client/vite.demo.config.ts` does
   not import `vite.config.ts` (which calls `loadEnv` on the repo root). Its
   `envDir` is `client/demo/env/`, which holds only
   `.env.development`: committed dummies (`VITE_SUPABASE_URL=http://127.0.0.1:9`,
   `VITE_SUPABASE_ANON_KEY=demo-not-a-key`, `VITE_CLASSLAB_DEMO=1`).
2. **Shell variables cannot sneak in.** Any `VITE_*` exported in your shell is
   dropped before Vite loads env (the terminal says which).
3. **It refuses to start against a real service.** The config throws if any
   resolved `VITE_*` value contains `supabase.co`, `openai.com`, `fal.ai`/`fal.run`
   or `anthropic.com`, if the anon key looks like a real JWT, or if
   `VITE_CLASSLAB_DEMO` is not `1`. It checks twice: on the env file, and again
   on the env Vite actually resolved for the browser.
4. **No proxy.** `/api/*` is answered inside the Vite process by
   `client/demo/server/`; nothing is forwarded anywhere. AI and tools routes
   return labelled placeholders ("Demo picture, no AI was used").
5. **Bound to 127.0.0.1**, not your network.
6. **Never shipped.** The demo plugin is `apply: "serve"`; the config throws on
   `vite build`; `client/src` never imports `client/demo/`; `demo.html` and
   `src/demo/` are not build inputs (`vite.config.ts` builds `index.html` only).
7. **Own Vite cache** (`client/node_modules/.vite-demo`), so it can run next to
   another Vite without the duplicate-React "null useState" crash.
8. The old in-tab rooms mock (`client/src/lib/devRoomsMock.ts`) switches itself
   off when `VITE_CLASSLAB_DEMO === "1"`, so rooms come from the shared fake
   server, not from each tab's memory.

## What is faithful and what is not

Route paths, gates (`lesson_locked`, 401/404 shapes) and response shapes follow
`api/_routes/*.ts`. Known differences:

- `POST /api/rooms/:id/complete` exists only in the demo. The client calls it,
  but the real API has no such route (it 404s on prod). The demo logs a
  warning every time it is used.
- Room detail `completed` is always `[]` on the real API; the demo returns what
  `/complete` recorded.
- The per-step block snapshot (`blocks_by_task`) uses a simplified rule
  (stamp the canvas's own step, else the current step).
- No realtime: the teacher's live view updates by its own polling and reload.
- Credits follow the real rules (25 starter for demo children, 25 per open
  lesson for paid children, real prices), but nothing is ever billed.
- Anything not implemented answers **501** `{"error":"demo: not implemented"}`
  and prints a warning, so a missing route is visible instead of faked.

## Adding routes (other sessions)

1. Create `client/demo/server/routes/<area>.ts` exporting
   `register<Area>(r: Router)`.
2. Add one line to `ROUTE_MODULES` in `client/demo/server/index.ts`.
3. Inside, use `r.get/post/put/patch/delete(path, handler)`. Wrap play-token
   routes in `asStudent(ctx, (s) => ...)` and teacher routes in
   `asTeacher(ctx, (teacherId) => ...)` (both in `server/router.ts`). Return
   `json(body, status)` or `err(status, message)`.
4. Keep new tables under `ctx.db.ext.<area>` and call `ctx.store.dirty()` after
   a write.
5. Match the real route's path and response shape. If the real route does not
   exist yet, match the contract in the SPEC, not a demo-only shape.

`client/demo/server/routes/portfolio.ts` holds the portfolio routes (child,
teacher, parent and public); it belongs to the portfolio session. Wall pieces
are frozen at send and each has a picture and a moving moment (DECISIONS
P-28): a maze piece shows the level's real board and replays the child's own
saved program on it (Watch), by MazeStage's rules.

## Checks

```bash
# fake server round-trip tests (no Vite needed)
pnpm -F @class-lab/api exec node --import tsx --test ../client/demo/server/demo.test.ts
# typecheck the Node-side demo code
pnpm -F @class-lab/client exec tsc -p demo/tsconfig.json
# against a running `pnpm demo`: reset, mutate, reset; reset twice; the
# portfolio state is emptied. RESETS the demo data: never during a showcase.
node scripts/demo-reset-check.mjs
# after a fresh boot (state file deleted) or the launcher's Reset button:
node scripts/demo-reset-check.mjs --save /tmp/fp.json   # once, beforehand
node scripts/demo-reset-check.mjs --current /tmp/fp.json
```
