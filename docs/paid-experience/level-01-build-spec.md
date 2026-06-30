# Level 1 — "Switch On Pip" — Build Spec (the task list)

*The authoring-ready task list for Lesson 1, mapping the 45-min plan (`curriculum-csv/Level_01.csv`)
into ClassLab `tasks[]`. This is the LIST first — exact JSON copy/scene-art is the next pass.*

---

## Decisions (locked)

- **Toolbox — ONE common toolbox for all lessons.** No per-project variation. L1's live blocks:
  **Move ▲ ▶ ▼ ◀** + **▶ Play**. Other concept blocks appear as "coming soon" in the same
  shared palette and unlock as the module advances. (Removes the `isRoboProject` hardcoding.)
- **Visual style — clean emoji/CSS, NOT pixel art.** Pip and everything else use ClassLab's
  existing bright, flat, rounded look (like today's `MazeStage` — emoji + CSS, Scratch-ish),
  never retro pixel sprites. (The PixelMazeStage spike is dropped.)
- **Stage — "Cabinet"** = the existing tile/`MazeStage` (clean emoji/CSS) lightly framed as a
  game screen: tile grid = the screen · **Pip** = the mover (an emoji/illustrated character) ·
  ✦ = target tile · a **score readout (shows 0)** + a "lights up" win flourish. `stageConfig`
  = the maze shape (`gridSize / startPos / targetPos`). Buildable on today's engine.

---

## Lesson-level (project JSON header)

| Field | Value |
|---|---|
| id | `game-maker-l1-switch-on-pip` |
| title | Level 1 · Switch On Pip |
| subtitle | Your arcade is dark — give Pip its first commands and switch it on. |
| ageBand | 1–2 |
| sidebarMode | stepFocus |
| toolbox | `common` (shared) |
| concepts (outcomes) | Commands |
| introduces | `commands` |

---

## The task list (7 tasks, in order)

Phase tags map to the 45-min plan. `teach` tasks render beats (the 📚 Learn slides); `cabinet`
tasks are the tile stage. The unplugged "Command Captain" + the teacher demo are **teacher
script (lesson plan), not JSON tasks.**

| # | Task id | Type | Phase | Title | Does |
|---|---|---|---|---|---|
| 1 | `welcome` | teach (story) | Spark | Welcome to your arcade | Dark arcade + frozen Pip; the hook |
| 2 | `what-is-a-command` | teach (concept) | Show | What is a command? | Names the concept; "one block = one move" |
| 3 | `wake-pip` | cabinet | Build · C1 | Wake Pip up | ONE command → Pip moves once |
| 4 | `three-steps` | cabinet | Build · C2 | Three steps | Stack 3 commands → 3 moves in order |
| 5 | `reach-the-spot` | cabinet | Build · C3 | Reach the ✦ | Exact commands to land on the target |
| 6 | `silly-dance` | cabinet (free) | Stretch | Pip's silly dance | Free play / Challenge Bank |
| 7 | `cabinet-lit` | teach (celebrate) | Share | Cabinet 1 glows! | Celebrate; name the "I can"; Cabinet 1 lit |

---

## Per-task detail

### 1 · `welcome` — teach (story)
- conceptIds: `[commands]`
- instructions: *"Tap through — meet Pip and your empty arcade."*
- beats:
  - `arcade-dark` — caption **"Welcome to your arcade!"** · say "Every cabinet is empty and dark. Let's make some games!"
  - `pip-frozen` — caption **"Meet Pip — but it's frozen."** · say "Pip can't move yet. Nobody told it what to do. That's YOUR job, coder!"

### 2 · `what-is-a-command` — teach (concept) · introduces `commands`
- conceptIds: `[commands]`, introducesConcept: `commands`
- instructions: *"Learn what a command is — then go switch Pip on!"*
- beats:
  - `cmd-one-block` — caption **"One block = one command."** · say "A command is one exact instruction. Pip does exactly that — one move."
  - `cmd-more` — caption **"More commands = more moves."** · say "Stack commands; Pip runs them top to bottom, in order."
  - `cmd-your-turn` — caption **"Your turn — switch Pip on!"** · say "Drag a command under Play and watch Pip wake up."

### 3 · `wake-pip` — cabinet · Build C1
- conceptIds: `[commands]`
- instructions: *"Add ONE ▲ move command under Play, then press ▶ — switch Pip on!"*
- hints: ["Drag one ▲ Move-up block under the green Play.", "Then press ▶ Play and watch Pip move!"]
- stageConfig: `{ gridSize:{cols:5,rows:5}, startPos:{x:2,y:4}, targetPos:{x:2,y:3}, robotEmoji:"🤖", targetEmoji:"✦", scoreReadout:0 }`  → 1× ▲ wins
- creative choice: pick Pip's colour (3) at the start of this task.

### 4 · `three-steps` — cabinet · Build C2
- conceptIds: `[commands]`
- instructions: *"Make Pip climb to the ✦ — stack THREE ▲ commands."*
- hints: ["Count the tiles up to ✦ — that's how many commands.", "Three ▲ blocks, stacked under Play."]
- stageConfig: `{ gridSize:{cols:5,rows:5}, startPos:{x:2,y:4}, targetPos:{x:2,y:1}, robotEmoji:"🤖", targetEmoji:"✦" }`  → 3× ▲ wins

### 5 · `reach-the-spot` — cabinet · Build C3
- conceptIds: `[commands]`
- instructions: *"Land Pip on the ✦ — give the EXACT commands (up and across)."*
- hints: ["Count UP, then count ACROSS.", "Too few or too many will miss it — try again."]
- stageConfig: `{ gridSize:{cols:5,rows:5}, startPos:{x:1,y:4}, targetPos:{x:3,y:2}, robotEmoji:"🤖", targetEmoji:"✦" }`  → e.g. ▲▲▶▶ (4 commands)
- pace: support → ✦ one tile away; stretch → farther + a turn.

### 6 · `silly-dance` — cabinet (free) · Stretch
- conceptIds: `[commands]`
- instructions: *"Add ANY commands and press ▶ — make Pip dance!"*
- stageConfig: `{ gridSize:{cols:5,rows:5}, startPos:{x:2,y:2}, free:true, robotEmoji:"🤖" }` (no target — any program "wins")
- fast finishers: the Challenge Bank (two targets / long walk / draw an L / fewest blocks).

### 7 · `cabinet-lit` — teach (celebrate)
- conceptIds: `[commands]`
- instructions: *"You did it — Cabinet 1 is glowing!"*
- beats:
  - `cabinet-lights-up` — caption **"You switched Pip on! 🎉"** · say "Cabinet 1 is glowing — you made Pip move with your commands."
  - `first-game-next` — caption **"Next: build Pip's first game."** · say "Keep going — soon you'll have a whole game to play!"
- cta: continue → Level 2.

---

## What this still needs before it's a running lesson

1. **Scene art (8 beats above).** The scene ids are new (Pip/arcade) — they need components in
   `ConceptBeats` SCENES (the old `commandsScenes.tsx` is dragon-themed, unusable). Stub with a
   simple Pip/cabinet scene + the FallbackScene to start; animate later.
2. **The "Cabinet" skin** on MazeStage — the score-readout overlay (shows 0) + the
   "lights up" win flourish + Pip as a clean emoji/CSS character (NOT a pixel sprite).
   Minimal; the maze logic underneath is unchanged.
3. **The shared toolbox file** — one `common` toolbox with Move + Play live, others "coming soon."
4. **JSON assembly + `pnpm validate:lessons`.**

*Next: confirm this list, then I author the lesson JSON from it (tasks 1–7) and stub the 8 beat
scenes + the cabinet skin.*
