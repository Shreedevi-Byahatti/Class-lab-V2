# Lesson Data Schema — Reference (Lesson 3 fully worked)

*The definitive structure for a Coding-Fundamentals lesson, with **Lesson 3 · "Across the
Living Room" (Loops)** filled in completely — every field, every line of on-screen copy, in the
Grade-1 voice. This is the frozen template; L1, L2, L4, L5 are authored to match it.*

---

## 1 · The three levels

```
LESSON  (a project)         → the 45-minute adventure leg
 └─ STEP  (a task)          → one screen-unit with a purpose (story / teach / practice / …)
     └─ BEAT  (a slide)     → one non-interactive screen inside a step (story / concept / question / …)
```

- A **STEP** is either a **slide step** (story / teach / checkpoint / celebrate → *beats only, no coding*)
  or a **coding step** (practice / guided / debug / create → *a stage + instructions + hints*, with an optional lead-in beat).
- A **BEAT** is *always* a non-interactive slide. **The coding puzzle is the STEP's stage, never a beat.**

---

## 2 · Vocabularies (the tags)

**STEP TYPE** — what the task is:
| type | coding? | purpose |
|--|:--:|--|
| `story` | no | narrative slides (hook / cliffhanger) |
| `teach` | no | learn-the-idea slides (I-Do) |
| `guided` | yes | build a solution *with the class* (We-Do) |
| `practice` | yes | build a solution *solo* (You-Do) |
| `debug` | yes | fix a *given, broken* program |
| `create` | yes | open-ended build |
| `checkpoint` | no | gated MCQ (Compass / Quick Check) |
| `celebrate` | no | recap + reward + hook |

**BEAT TYPE** — the slide kinds (only these; the puzzle is the stage):
| beat type | shape | what's on it |
|--|--|--|
| `story` | image + caption + say | a story picture |
| `concept` | explainer (term + text + points) | the definition |
| `example` | image + caption + say | an illustrated instance |
| `unplugged` | caption + say | an off-screen game written as on-screen instructions |
| `demo` | teacher-script + a static `example` beat | a modeled run (NOT fake animation) |
| `question` | caption + options[] | one MCQ |
| `recap` | caption + say | what-you-learned |
| `celebrate` | image + caption + say | the win |
| `cliffhanger` | image + caption + say | next-lesson teaser |

**CONCEPT tag:** `★` = the new headline concept (`introducesConcept`) · `·` = reviewed from a past lesson (also in `conceptIds[]`). *Single vs multiple is read straight off `conceptIds[]` — there is no separate "load" field.*

**DIFFICULTY** (coding steps only, an **estimate to validate**): 🟢 Easy · 🟡 Medium · 🔴 Hard. Distinct from concept count — a single-concept step can be 🟡 if it demands precision.

**TRACK:** `core` (everyone) · `bonus` (Challenge Bank — optional, for fast finishers).

**DIFFERENTIATION (cross-cutting, not a per-step tag):** Helper → `hints[]` (every coding step) · Pathfinder → the `bonus` steps · Reteach → replay the concept slide after a failed checkpoint.

---

## 3 · Field set — and when each applies
| field | story | teach | practice/guided/debug/create | checkpoint | celebrate |
|--|:--:|:--:|:--:|:--:|:--:|
| `stepType` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `suggestedMin` (est) | ✓ | ✓ | ✓ | ✓ | ✓ |
| `track` (core/bonus) | ✓ | ✓ | ✓ | ✓ | ✓ |
| `conceptIds[]` (+`introduces`) | context | ✓ | ✓ | ✓ | ✓ |
| `beats[]` | ✓ | ✓ | optional lead-in | ✓ (questions) | ✓ |
| `stage` (mechanic + `stageConfig`) | — | — | ✓ | — | — |
| `toolbox` (+`paletteGate?`) | — | — | ✓ | — | — |
| `instructions` | — | — | ✓ | — | — |
| `difficulty` (est) | — | — | ✓ | — | — |
| `success` (win condition) | — | — | ✓ | — | — |
| `intendedSolution` | — | — | ✓ | — | — |
| `commonError` | — | — | optional | — | — |
| `hints[]` | — | — | ✓ where needed | — | — |

**Rule:** a field earns its place only if it's (a) not derivable from another field and (b) drives a build or a decision. (`load` failed both → removed.)

**Estimates to validate via telemetry:** `difficulty` and `suggestedMin`. Per step, capture **time-on-step · #retries · #hints-opened · win/lose** → compare real vs suggested to re-tune.

---

## 4 · Tone / copy rules (the Grade-1 voice)
- Short sentences. One idea each. Warm, excited, a little playful. Emoji as punctuation, not decoration.
- Talk *to* the child ("Your turn!") and *about* Tiny ("Tiny tiptoes past the cat").
- Concept words are **bold** on first use; numbers are digits ("repeat 6", not "repeat six").
- Never scold on a wrong answer — nudge ("No — the number is how many times.").
- Every lesson ends on a **cliffhanger** into the next.

---

## 5 · The 45-minute arc (phase → time → steps)
| Phase | Min | L3 steps |
|--|--:|--|
| Hook | 5 | 1 |
| I-Do | 10 | 2 |
| Try (feel the pain) | 2 | 3 |
| We-Do | 5 | 4 |
| You-Do | 14 | 5 · 6 · 7 · 8 · 9 |
| Stretch (bonus) | flex | 10 |
| Create | 4 | 11 |
| Reflect | 2 | 12 |
**Core total ≈ 40 min + ~5 min bonus flex = 45.**

---

# 6 · LESSON 3 — the exact reference

## Lesson header
| field | value |
|--|--|
| `id` | `tiny-l3-loops` |
| `title` | **Lesson 3 · Across the Living Room** |
| `subtitle` | *"Tiny reaches the giant living room. The staircase is the way up to Pib — but it's SO far, and a cat's asleep on the floor. One little loop will get Tiny across."* |
| `concept` (NEW) | **Loops** |
| `world` / `stage` | The Living Room · tall top-down **maze** (PNG tiles) · target = the staircase (top) |
| `toolbox arc` | Move ⬆️⬇️⬅️➡️ (from L1/L2) → **+Repeat unlocks at Step 4** |
| `ageBand` / `estimatedMinutes` | 1–2 · 45 |
| `assets` | `living-room-wide.png` · `cat-asleep.png` · `stack-vs-loop.png` · `tiny-at-stairs.png` · `stairs-up.png` · PNG tiles: `wood-plank`, `rug`, `sofa`, `armchair`, `table-leg`, `toy-box`, `book-stack`, `plant`, `staircase`, `tiny`, `cat-sleeping` |

---

### STEP 1 · The living room
`story` · Hook · ⏱ 4 min · track: core · concept: — (sets up Loops)

- **Beat 1.1** — `story`
  - image: `living-room-wide.png`
  - **caption:** "The Giant Living Room"
  - **say:** "Tiny slips into the huge dark living room. Far, far across, a staircase climbs up into the shadows — that's the way to Pib!"
- **Beat 1.2** — `story`
  - image: `cat-asleep.png`
  - **caption:** "Shhh… a cat! 🐱"
  - **say:** "A big cat is curled up asleep, right in the middle. And the floor is SO wide. One little step at a time will take forever… and might wake the cat!"

---

### STEP 2 · What's a loop?
`teach` · I-Do · ⏱ 8 min · track: core · concept: ★ **Loops** *(introduces)*

- **Beat 2.1** — `concept`
  - **term:** "Loop 🔁"
  - **text:** "A **loop** does the same thing again and again — and you say it just ONCE. Instead of stacking the same block over and over, you pop it inside a **Repeat** and pick a number."
  - **points:** ["Say it once", "Pick how many times", "The loop does the rest!"]
- **Beat 2.2** — `unplugged`
  - **caption:** "🎮 Let's play — Clap Repeat!"
  - **say:** "Everyone clap 5 times with me! One… two… three… four… five! We didn't say 'clap' five whole times — we said 'clap 5'. That's a loop!"
- **Beat 2.3** — `example`
  - image: `stack-vs-loop.png`
  - **caption:** "Six blocks… or one?"
  - **say:** "Look — six 'Move up' blocks all in a row. A loop squashes them into ONE: repeat 6, with Move up inside. Same climb, way less work!"
- **Beat 2.4** — `demo` *(teacher-led on the real stage + this static example beat)*
  - **caption:** "Watch Tiny loop"
  - **say:** "Watch me: Move up, Move up, Move up… so slow! Now — one Repeat, set it to 6, press Go. Whoosh — Tiny goes all the way up!"

---

### STEP 3 · Stack it *(the old way)*
`practice` · Try · ⏱ 2 min · track: core · difficulty: 🟢 · concept: · Commands (L1)
- **toolbox:** Move only — **`paletteGate: intentional` (Repeat is LOCKED so the stacking is really felt)**
- **stage:** maze — a short bottom strip of wooden floor up to the first rug
- **instructions:** "Cross the wooden floor to the rug! Add ⬆️ Move up blocks one by one. (No Repeat yet — feel how many it takes!)"
- **success:** Tiny reaches the rug tile.
- **intendedSolution:** `Move up ×4` (stacked)
- **commonError:** stops short — too few blocks / loses count.
- **hints:** ["Keep adding Move up until Tiny reaches the rug.", "Count the squares — that's how many Move blocks you need."]
- **Beat 3.1** — `story` (lead-in): **caption** "The old way" · **say** "Off we go — one little step at a time!"

---

### STEP 4 · First loop together
`guided` · We-Do · ⏱ 5 min · track: core · difficulty: 🟢 · concept: ★ Loops
- **toolbox:** Move + **Repeat 🔓 (unlocks here)**
- **stage:** maze — the *same* stretch as Step 3
- **instructions:** "🔓 New block — Repeat! Let's cross that same floor with ONE loop. Put Move up **inside** Repeat, then set the number."
- **success:** Tiny crosses to the rug using a repeat loop.
- **intendedSolution:** `repeat 4 [ Move up ]`
- **commonError:** puts Move up *next to* Repeat, not *inside* its mouth.
- **hints:** ["Drop Move up INSIDE the Repeat's mouth.", "Set the number to how far — 4."]
- **Beat 4.1** — `concept` (mini): **caption** "Your new block: Repeat 🔁" · **say** "Whatever you tuck inside Repeat, it does again and again. Try it!"
- *Guided move:* teacher sets it to 2 on purpose → Tiny stops short → the class fixes it to 4 together (previews debugging).

---

### STEP 5 · One little loop
`practice` · You-Do · ⏱ 3 min · track: core · difficulty: 🟢 · concept: ★ Loops
- **toolbox:** Move + Repeat
- **stage:** maze — a long rug to cross
- **instructions:** "A long rug! 🧶 Use ONE Repeat to cross it. Count the squares first."
- **success:** Tiny crosses the rug.
- **intendedSolution:** `repeat 6 [ Move up ]`
- **commonError:** wrong count, or Move left outside the Repeat.
- **hints:** ["Put Move up inside Repeat.", "Count the rug squares — set that number."]

---

### STEP 6 · Compass Check 🧭
`checkpoint` · You-Do · ⏱ 2 min · track: core · concept: ★ Loops · · Efficiency (L2)
- **gate:** 2 wrong → replay Step 2's concept slide before going on.
- **Beat 6.1** — `question`
  - **caption:** "What does **Repeat 4** do?"
  - options:
    - ✅ "Runs the block inside it 4 times" — *"Yes! 🔁 Four times, from one little loop."*
    - ✗ "Runs it 1 time" — *"No — the number is how many times."*
    - ✗ "Deletes the block" — *"Nope — it repeats it!"*
- **Beat 6.2** — `question`
  - **caption:** "Two plans reach the sofa. Which is the **smart** one?"
  - options:
    - ✅ "A loop — one Repeat block" — *"Right! Fewer blocks, same walk. 👍"*
    - ✗ "A big stack of Move blocks" — *"That works… but it's SO much dragging!"*

---

### STEP 7 · Count to the rug
`practice` · You-Do · ⏱ 3 min · track: core · difficulty: 🟡 · concept: ★ Loops · · Counting
- **toolbox:** Move + Repeat
- **stage:** maze — a stretch ending exactly at the rug edge, with a sofa one tile beyond
- **instructions:** "Stop RIGHT at the rug's edge, by the sofa! 🛋️ Set your Repeat to the exact number. Too far and you'll bump the sofa."
- **success:** Tiny lands exactly on the rug-edge tile (does not overshoot into the sofa).
- **intendedSolution:** `repeat 5 [ Move up ]`
- **commonError:** off-by-one — counts tiles instead of steps, overshoots, bonks the sofa.
- **hints:** ["Count the squares to the rug edge first.", "Too far bumps the sofa — count again!"]

---

### STEP 8 · Fix the plan
`debug` · You-Do · ⏱ 3 min · track: core · difficulty: 🟡 · concept: ★ Loops · · Debugging (L2)
- **toolbox:** Move + Repeat — **`starterBlocks` pre-filled with the buggy program**
- **stage:** maze — a stretch up to the toy box 🧸
- **instructions:** "Tiny's plan is almost right — but he stops SHORT of the toy box! 🧸 Read it, spot the mistake, and fix the number."
- **success:** Tiny reaches the toy box after the fix.
- **starterBlocks:** `repeat 5 [ Move up ]` *(should be 6)*
- **intendedSolution:** change `5` → `6`
- **commonError:** changes the wrong thing, or adds a new block instead of fixing the number.
- **hints:** ["First, guess: where does Tiny stop? Count the steps.", "Is the number too big or too small?"]

---

### STEP 9 · Up to the stairs
`practice` (synthesis) · You-Do · ⏱ 4 min · track: core · difficulty: 🔴 · concept: ★ Loops · · Sequence (L2) · · Efficiency (L2) · · Commands (L1)
- **toolbox:** Move + Repeat
- **stage:** maze — the tall room: a long hall up, a turn around the sleeping cat, then up to the staircase
- **instructions:** "The big one! 🪜 Loop up the long hall, turn to slip past the sleeping cat, then loop up to the staircase. A stack of blocks would be HUGE — use loops!"
- **success:** Tiny reaches the staircase tile (without stepping on the cat's cell).
- **intendedSolution:** `repeat 6 [ Move up ]` → `Move right` → `repeat 3 [ Move up ]`
- **commonError:** forgets the turn, wrong loop counts, or tries to stack it all.
- **hints:** ["Loop up the long part first.", "Turn right to go around the cat, then loop up again."]

---

### STEP 10 · Challenge Bank 🦅
`practice` · Stretch · ⏱ flex (~5) · **track: BONUS** · difficulty: 🔴 · concept: ★ Loops · · Efficiency · *(Pathfinder — no hints)*
- **B1 · The longest hall** — a huge stretch; cross it with one loop.
- **B2 · Fewest blocks** — reach the stairs with the shortest program you can.
- **B3 · Two rugs** — two loops, one after another.
- **B4 · Guess first** — say the number out loud, then build it once, no edits.

---

### STEP 11 · Cross your own room ✏️
`create` · Create · ⏱ 4 min · track: core · difficulty: 🟡 · concept: ★ Loops
- **toolbox:** Move + Repeat
- **stage:** maze — a free/create room the child sizes
- **instructions:** "Your turn! Pick how big your room is, then use loops to walk Tiny wherever you like. Make your own path! ✨"
- **success:** the child runs a program with at least one loop (open — no single right answer).
- **intendedSolution:** *(open)*
- **hints:** ["Pick how wide, then loop across.", "Try two loops for a fun path!"]

---

### STEP 12 · You did it! 🎉
`celebrate` · Reflect · ⏱ 2 min · track: core · concept: ★ Loops
- **Beat 12.1** — `recap`
  - **caption:** "You're a Loop Master! 🔁"
  - **say:** "You used ONE little loop to cross the whole giant room — no more stacking a hundred blocks! You told Tiny how many times, and the loop did the rest."
- **Beat 12.2** — `celebrate`
  - image: `tiny-at-stairs.png`
  - **caption:** "Up to the stairs! 🎉"
  - **say:** "Tiny tiptoed past the cat and made it all the way to the staircase!"
- **Beat 12.3** — `cliffhanger`
  - image: `stairs-up.png`
  - **caption:** "What's that sound? 💧"
  - **say:** "Up the creaky stairs Tiny climbs… drip… drip… drip… What IS that dripping sound? (Next time!)"

---

## 7 · How it maps to the project JSON
```
LESSON  → project JSON: id, title, subtitle, stage, toolbox, ageBand, estimatedMinutes, tasks[]
 └ STEP → a task:       id, title, stepType, suggestedMin(=estimatedMinutes), track,
                        conceptIds[], introducesConcept, stageType, stageConfig, toolbox,
                        instructions, hints[], starterBlocks?, difficulty, success,
                        intendedSolution, commonError?, theory{ title, body, beats[] }
     └ BEAT → theory.beats[] item:  image|caption|say (story/example/recap/celebrate/cliffhanger)
                                     · explainer{term,text,points} (concept)
                                     · options[] (question)  · (unplugged = caption+say)
```
**Proposed schema additions** (to make the template explicit in data): a `type` enum on each beat and a `stepType` + `difficulty` + `success` + `intendedSolution` + `commonError` + `track` on each task. Today `stepType`/beat-type are *inferred*; making them explicit tags makes the whole structure self-describing and lintable.
