# Lesson 1 — "First Steps Out" — ALL STEPS (full detail)

*Authoring-ready detail for every step of Lesson 1 (Tiny & the Giant World). Project: get Tiny
across the Rug Meadow to the door, using Commands (+ Sequence + Debugging). 7 on-screen steps +
1 unplugged teacher activity. Tiny's look = placeholder 🐭 (TBD). Grid 6×4, footprint trail on.*

**Lesson header (project JSON):** id `tiny-l1-first-steps-out` · title "Level 1 · First Steps
Out" · ageBand 1-2 · stage maze · sidebarMode stepFocus · toolbox `common` · introduces
`commands` · outcomes: Commands (+ Sequence, Debugging applied).

---

## Step 1 — `the-empty-nest`  ·  TEACH (story)  ·  ~2 min
*Plays in the cabinet (beat-in-stage). The hook: Pib is gone.*
- **instructions:** "Tap through — meet Tiny, and find out what happened to Pib."
- **beats:**
  | scene id | caption | say |
  |---|---|---|
  | `tiny-empty-nest` | Tiny wakes — **Pib is gone!** | "Pib's little bed is empty. A scrap of paper says Pib floated away on a paper boat — right out the door!" |
  | `tiny-resolve` | *"I'm coming, Pib!"* | "Tiny is tiny and the house is HUGE… but Tiny is brave. Time to set out." |
  | `tiny-meadow` | The **Rug Meadow** — door far away | "To Tiny, the rug is a giant field. The door is way across it. But Tiny only moves when YOU tell it." |

## Step 2 — `what-is-a-command`  ·  TEACH (concept, introduces `commands`)  ·  ~3 min
*The tools, framed as the way across.*
- **instructions:** "Learn how to tell Tiny what to do — then go get it moving!"
- **beats:**
  | scene id | caption | say |
  |---|---|---|
  | `tiny-cmd-one` | One block = **one command** | "A command is one exact instruction. Tell Tiny 'step' and it takes exactly one step — no more, no less." |
  | `tiny-cmd-order` | Commands run **in order** | "Stack commands and Tiny follows them top to bottom. Put them in the wrong order and Tiny walks the wrong way!" |
  | `tiny-cmd-fix` | Wrong step? **Find it and fix it** | "If Tiny walks into the puddle, look for the bad step, fix it, and try again. That's how coders do it." |
  | `tiny-your-turn` | **Your turn** — get Tiny moving! | "Drag a step command under ▶ Go and watch Tiny take its very first step." |

## Unplugged (teacher script — NOT a JSON step)  ·  woven into Step 2's Show, ~4 min
**"Tiny Says."** The teacher is Tiny; kids call out ONE instruction at a time ("step forward!",
"turn!"). The teacher obeys *exactly and literally* — "step" → one step; "walk" → walks into a
wall — until the class feels: **a command is one exact instruction, and the computer does only
and exactly what you say.** (Doubles as the stand-up movement break.)

---

## Step 3 — `out-of-the-wall`  ·  BUILD A (Commands)  ·  ~6 min
*Win: Tiny steps onto the meadow.*
- **instructions:** "Give Tiny step commands to walk out of the wall onto the meadow — reach the ✿. Then press ▶ Go!"
- **hints:** ["Drag two ➡️ Move-right blocks under ▶ Go.", "Press Go and watch Tiny step onto the meadow — see its footprints!"]
- **stageConfig:** `{ gridSize:{cols:6,rows:4}, startPos:{x:0,y:2}, targetPos:{x:2,y:2}, obstacles:[], robotEmoji:"🐭", targetEmoji:"✿", trail:true }`  → solution: ➡️➡️
- **checkpoint:** Tiny reaches ✿ from step commands. *(stuck → ghost-place one block, run it together.)*
- **pace:** support = ghost blocks, just press Go · stretch = also take one extra step past ✿.

## Step 4 — `round-the-puddle`  ·  BUILD B (Sequence)  ·  ~8 min
*Win: Tiny skirts the puddle in the right order.*
- **instructions:** "A puddle 💧 blocks the path! Plan the route AROUND it — go right, UP over the grass, across, then DOWN to the dry patch ✿."
- **hints:** ["Don't step in the blue puddle — go AROUND it.", "Try: right, up, right, right, right, down."]
- **stageConfig:** `{ gridSize:{cols:6,rows:4}, startPos:{x:0,y:2}, targetPos:{x:4,y:2}, obstacles:[{x:2,y:2},{x:3,y:2}], robotEmoji:"🐭", targetEmoji:"✿", wallEmoji:"💧", trail:true }`  → solution: ➡️⬆️➡️➡️➡️⬇️
- **checkpoint:** Tiny reaches ✿ around the puddle (ordered route). *(stuck → trace the route with a finger first.)*
- **pace:** support = puddle 1 tile wide · stretch = puddle 3 tiles wide.

## Step 5 — `reach-the-door`  ·  BUILD C (Sequence + Debugging)  ·  ~8 min
*Win: Tiny reaches the giant door — the project done.*
- **instructions:** "Now reach the giant door 🚪! Plan the whole path around the puddle and up. If Tiny goes the wrong way, find the bad step, fix it, and try again — that's **debugging**!"
- **hints:** ["Plan it: around the puddle, then up to the door.", "If Tiny bumps or veers off, look at your blocks, find the wrong one, and fix just that step."]
- **stageConfig:** `{ gridSize:{cols:6,rows:4}, startPos:{x:0,y:2}, targetPos:{x:5,y:1}, obstacles:[{x:2,y:2},{x:3,y:2}], robotEmoji:"🐭", targetEmoji:"🚪", wallEmoji:"💧", trail:true }`  → solution e.g. ➡️⬆️➡️➡️➡️➡️ (then it's already at row1 → reach (5,1))
- **checkpoint:** Tiny reaches the door. The build-run-FIX loop = debugging, in context. *(stuck → run, watch where it goes wrong, fix that one block.)*
- **pace:** support = a near door (4,1) · stretch = a longer winding path + the bank.

## Step 6 — `your-own-way`  ·  STRETCH (free / create)  ·  ~5 min
*Open creativity, same powers.*
- **instructions:** "You did it! Now make Tiny DRAW its own path across the meadow — add ANY commands and watch the footprint-trail. Reach the ladybug 🐞 if you can!"
- **hints:** ["There's no wrong answer — add as many commands as you like.", "Watch the trail you draw across the meadow."]
- **stageConfig:** `{ gridSize:{cols:6,rows:4}, startPos:{x:2,y:2}, targetPos:{x:5,y:2}, obstacles:[], robotEmoji:"🐭", targetEmoji:"🐞", trail:true }`
- **bank (fast finishers):** reach 🐞 in the FEWEST commands · make the trail spell an L · two-stop (✿ then 🐞).

## Step 7 — `at-the-door`  ·  TEACH (celebrate)  ·  ~3 min
*The accomplishment + the hook to L2.*
- **instructions:** "You got Tiny across the meadow! Tap Continue."
- **beats:**
  | scene id | caption | say |
  |---|---|---|
  | `tiny-at-door` | You got Tiny **across the meadow**! 🎉 | "Look at the footprint trail — you guided Tiny ALL the way to the door with your commands, in order, fixing the wrong steps!" |
  | `tiny-next-kitchen` | Next: the **Kitchen** — a giant maze! | "Through the door is a maze of dropped giant things. Crossing it will take a real plan. Onward — to find Pib!" |

---

## New beat scenes needed (clean emoji/CSS — NOT pixel)

7 Tiny-world scenes to build (each a simple emoji + CSS picture, like the existing scene
files):
1. `tiny-empty-nest` — a cozy wall-nook; an empty little bed; a fluttering paper scrap.
2. `tiny-resolve` — 🐭 standing tall, a determined sparkle; "I'm coming!".
3. `tiny-meadow` — 🐭 at the edge of a vast green rug-field; a tiny far-off 🚪; a 💧 puddle.
4. `tiny-cmd-one` — one block ➡️ → 🐭 takes one hop.
5. `tiny-cmd-order` — a stack of blocks; swap two → 🐭 veers into 💧 (order matters).
6. `tiny-cmd-fix` — a 🔍 on a wrong block → fixed → 🐭 back on track.
7. `tiny-your-turn` — 🐭 ready, a 👆 pointing to ▶ Go.
8. `tiny-at-door` — 🐭 at the giant 🚪 with a footprint trail behind it; 🎉.
9. `tiny-next-kitchen` — the 🚪 opens to a glimpse of giant kitchen clutter (🍴🥄) = next maze.

*(9 scenes — beats 1+2 share the lesson; build is fine on the clean MazeStage + the existing
`trail` flag + the `common` toolbox. Tiny's emoji 🐭 is a placeholder pending the final look.)*

---

## Summary of steps

| # | id | type | concept focus | win |
|---|---|---|---|---|
| 1 | the-empty-nest | teach·story | — | tap through |
| 2 | what-is-a-command | teach·concept | Commands (intro) | tap through |
| 3 | out-of-the-wall | build | Commands | reach ✿ |
| 4 | round-the-puddle | build | Sequence | round 💧 to ✿ |
| 5 | reach-the-door | build | Sequence + Debug | reach 🚪 |
| 6 | your-own-way | build·free | (create) | reach 🐞 |
| 7 | at-the-door | teach·celebrate | — | continue → L2 |
