# Portfolio piece contract: which lessons can go on the wall, and how they say so

Status: **PROPOSED, 2026-10-29**, by the portfolio session. Waiting for Suneet's
answers (SYNC.md). It replaces SPEC §8.2's module-manifest `finalPiece` (CT-5)
and the "last lesson in the catalog" rule in `finalLessonOfManifest` (SPEC §9.1)
once acked.

## 1. Two kinds of wall piece

| Role | Which lessons | How many | Why it exists |
|---|---|---|---|
| `capstone` | One lesson per **paid** module, usually its last | Exactly one per paid module | What the child shipped at the end of the module (P-17) |
| `demo` | Every **coding** demo lesson (`coding-*-demo` curricula). Never maths | One per demo lesson | The first thing a new family sees the child built, at the end of the trial class |

Only a lesson that carries the `portfolio` block below can go on the wall.
Nothing is inferred from a lesson's position.

## 2. The marker, in the lesson file (`client/src/data/projects/<id>.json`)

```json
"portfolio": {
  "role": "capstone",
  "piece": "sheet",
  "title": "My Agent Card",
  "summary": "An AI helper I built for a real person, with the rules it follows.",
  "fixStep": "finish-card",
  "source": { "output": "agent_card_final.json" }
}
```

| Field | Rule |
|---|---|
| `role` | `"capstone"` or `"demo"` |
| `piece` | One of the kinds in §3. It decides what is frozen and how the wall draws it |
| `title` | The piece's name on the wall, in the child's voice ("My Exhibit"). At most 32 characters, no emoji |
| `summary` | One plain line a parent understands without the lesson. At most 120 characters, no emoji, no jargon, no "class N" |
| `fixStep` | A task id in this lesson. "Open it and fix it" reopens the child here |
| `source` | Kind-specific (§3): which output file or which steps hold the piece |

**Checks in `pnpm validate:lessons`** (portfolio session adds them to
`schema.ts` and `scripts/lesson-consistency-check.mjs`):
- `capstone`: the lesson is in a paid curriculum's module. At most one capstone
  per module (error). Not the module's last lesson: a warning, not an error.
- `demo`: the lesson is in a `coding-*-demo` curriculum. A maths lesson with a
  `portfolio` block is an error.
- `fixStep` is a task id in the lesson. `piece` is a known kind. `title` and
  `summary` meet the length and no-emoji rules.

## 3. Piece kinds: what is frozen, and what the wall shows

The wall never runs the child's code. Every piece is drawn from frozen data:
fields, text, counts, images the child made, or a recorded run.

| `piece` | Lessons (today) | Frozen at "Send to my teacher" | The wall shows |
|---|---|---|---|
| `hatch-exhibit` | How AI Works capstone: **L10, to be written** (Suneet: L9 Drop Day is not the final) | the exhibit or report fields of the Hatch ledger the L10 lesson finishes (SPEC §4.3) | the child's AI and its "where it gets confused" report as a card |
| `sheet` | `agent-l10-handover`, `m8-l10-ship-day` (published; need the marker and CT-4 only) | `source.output` (`*_final.json`, labelled fields) | a card built from the fields; `For` hidden by rule (D19) |
| `maze-run` | `robo-big-day-out`, `robo-junior`, `tiny-l1-signal` | each solved level's final program, as the **recorded route** (moves), plus block counts | an animated replay of the route on a drawn grid, "18 blocks · 2 loops" |
| `game-run` | `world-cup-penalties`, `archery-game` | the final round's result and the program's block counts | the result ("5 of 5 goals"), blocks used |
| `python-output` | `times-table-machine` | the final program text (capped) and the printed output | the code, read-only, and its output |
| `comic` | `hero-comic-studio` | the finished page image(s) the child made and the hero's name | the comic page |
| `web-app` | `planner-blocks` | the app's three files (`index.html`, `style.css`, `script.js`) as the server saved them, copied at send | a still of the app; **Try it** runs it in a locked frame. Never a screenshot (P-25) |
| `doodle-exhibit` | Teach the Machine capstone `doodle-l10-expo` (teacher-preview, held back "until the portfolio project", `49ce031e`) | the child's own model summary and expo card, no classmates' drawings | the expo card |

Every piece also carries, from real data only:
- **Concepts used:** the `conceptIds` of the steps the child completed, shown
  with registry names (at most 4).
- **Steps:** "10 of 10 steps".
- **Made in {Mon YYYY}.**

No grade, real name, teacher name or room name ever appears on the wall
(SPEC §6 row 5).

**Capstone status per paid module (2026-10-29):**

| Module | Capstone | State |
|---|---|---|
| how-ai-works | L10, new lesson | **to write** |
| teach-the-machine | L10 `doodle-l10-expo` | **to finish**: exists, teacher-preview, 11 steps |
| coding-fundamentals | L10 `tiny-l10-capstone` | **to write**: placeholder, no file (not AI Studio) |
| build-an-ai-agent | L10 `agent-l10-handover` | published: add the marker (and CT-4) |
| ai-inside-your-product | L10 `m8-l10-ship-day` | published: add the marker (and CT-4) |

**Demo pieces built (2026-10-29):** maze-run (`robo-big-day-out`, `robo-junior`,
`tiny-l1-signal`), game-run (`world-cup-penalties`, `archery-game`),
python-output (`times-table-machine`), comic (`hero-comic-studio`), web-app
(`planner-blocks`). Every coding demo kind is built.

The comic piece is the comic **page**, never the cover (the cover carries a
byline). At send, the page image is copied into frozen storage keyed by its
sha256. The public, the parent, the teacher and the child each reach it only
through their own permission-checked route. The hero's name is dropped when it
matches the child's own name.

The planner piece is the child's own code, frozen by the server (P-25):
- **At send** it is refused when it is too big, when it shows the child's own
  name, or when it has a way out: a link or picture from another site,
  `location`, `fetch`, `window.open` and similar (`offWallReasons`). Every
  solution the real blocks generate passes (`webAppSolutions.test.ts`).
- **At review** a classmate's name in the code asks the teacher to confirm, as
  in a caption (`frozenText`).
- **On the wall** it is a still (`sandbox=""`, no script). **Try it** runs it with
  `allow-scripts allow-forms` only. A CSP that comes first blocks every request.
  Storage is in memory, so a visitor's typing is gone on Stop. If the frame tries
  to load another page, the app is stopped (`webWall.ts`, `PieceView` `WebApp`).
- **Residual:** an app stuck in an endless loop can freeze the tab while it runs.
  The teacher and the parent both ran it before approving, and it runs only on
  a tap.

**Every card has a picture and a moving moment (P-28).** A lesson whose piece
needs the lesson's own art (game-run, python-output) names it in its marker:

```json
"art": { "image": "/tiny/football/the-decider.webp", "moment": "/tiny/football/gold-trophy.webp", "motion": "goal" }
```

`image` and `moment` are paths under `client/public`. `motion` is `goal` or
`arrow`, for game-run only. `portfolio-piece-check.mjs` checks the keys, and
checks that each file exists.

## 4. What a lesson must have to be a good portfolio piece

For a new capstone or a demo, the content author makes sure:
1. **The child makes one concrete thing of their own**, and the lesson saves it
   to the server, not only in the browser. A codeLab lesson writes
   `source.output` as labelled fields (`json.dump(dict(...))`, with a
   `files_exist` validator), as CT-4 does for agent-l10 and m8-l10. A blocks or
   maze lesson needs nothing extra: the per-step programs are already saved
   (`blocksTaskId`, #168).
2. **It can be shown without running code**: fields, text, counts, images or a
   route. If it can't, say so in the PR. Don't invent a picture of it.
3. **No real people.** Prompts ask for a first name or a role ("my gran"), never
   a full name, school, address or face photo (SPEC CT-6).
4. **There is a clear step to come back to** (`fixStep`), where improving the
   piece makes sense.
5. **Paid capstone:** the last step ends normally. The completion card offers
   "Send to my teacher" (SPEC §3.4). Do not add a `visit-portfolio` button.
6. **The summary is honest**: it describes what this child's piece is, not the
   course.
