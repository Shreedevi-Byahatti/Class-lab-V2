# Robo Workspace — Layout Teardown (the real K-2 structure)

*Ground-truth map of how the shipped Robo project is presented to a student, so any new
lesson is modeled on what actually exists — not on a guessed layout. Source: code read of
`ProjectWorkspacePage.tsx`, `SproutSidebar.tsx`, `AppLabPanel.tsx`, `EditorTabs.tsx`,
`TopNav.tsx`, `robo-big-day-out.json`.*

## The project data
`robo-big-day-out.json`: `ageBand:"1-2"`, `stage:"maze"`, **`sidebarMode:"stepFocus"`**,
`crew:[Whiskers, Beep, Sparky, Glimmer]`, **12 tasks**. A **task** =
`{ id, title, instructions, whatYoullLearn, conceptIds, introducesConcept, hints[],
stageType, stageConfig, theory, cta, rescuesFriend }` — one focused step on a stage, with its
own instructions, progressive hints, theory, and concept tags.

## Two layouts — Robo uses the K-2 one
`ProjectWorkspacePage` branches on `lesson.sidebarMode`:
- **`stepFocus` → `SproutSidebar`** (Sprout-tier, K-2): **one task at a time, stage embedded
  inside the sidebar.** ← Robo.
- **default → `LessonSidebar`** (Grade 3+): scrollable task list + stage as its own resizable
  pane.

Our Coding Fundamentals module is the same age band → **we build on the Sprout layout.**

## The real Robo K-2 screen
```
┌────────────────────────────────────────────────────────────────────────────┐
│ TopNav (h-14): ◈ logo · "Robo's Big Day Out"  🎬 Replay  ✨ Concepts 3/12  💎 ⭐Lvl 👤│
├──────────────────────────────────────────────────┬─────────────────────────┤
│ EditorTabs: 💬 LabChat  🎨 LabBoard  📚 LabConcepts  [🧩 BlockLab*]  (file tabs)        │
├──────────────────────────────────────────────────┼─────────────────────────┤
│  BLOCKLAB (AppLabPanel) — CENTER                   │ SproutSidebar (~320-380) │
│  ┌ category rail + palette ─┬ Blockly workspace ─┐ │ ┌─────────────────────┐ │
│  │ Movement / Loops / …     │  when run          │ │ │ header: title + ●●●○○ progress dots
│  │ (merged toolbox)         │   move ⬆ / ➡ …      │ │ ├─────────────────────┤ │
│  └──────────────────────────┴────────────────────┘ │ │ Step 1 of 12        │ │
│                       [▶️ Play] [↺ Reset] ← floating │ │ "Wake Up"  [📚 Learn]│ │ theory btn
│                        (top-right overlay)          │ │ instructions (3-line)│ │
│                                                     │ │ Need help? (1/2) ▾  │ │ progressive hints
│                                                     │ ├─────────────────────┤ │
│                                                     │ │ 🐱 🐶 🐉 🦄 CrewPanel│ │ rescue strip
│                                                     │ ├─────────────────────┤ │
│                                                     │ │   MazeStage 🤖        │ │ STAGE EMBEDDED HERE
│                                                     │ ├─────────────────────┤ │
│                                                     │ │ [←]  I did it! [→]   │ │ CTA gated on stage win
│                                                     │ └─────────────────────┘ │
├──────────────────────────────────────────────────┤                         │
│ 📝 Notes  💻 Console  (bottom rail — HIDDEN on BlockLab tab)                  │
└──────────────────────────────────────────────────┴─────────────────────────┘
  *K-2 lands on BlockLab on first open; tabs are mostly a Grade-3+ affordance.
```

## JSON field → UI surface
| Task field | Renders at |
|---|---|
| `title` + `instructions` | SproutSidebar step chrome (title 18px, instructions 3-line clamp) |
| `theory` | opened via **📚 Learn** button → **LabConcepts** panel (not a popup in the new flow) |
| `hints[]` | **"Need help? (n/N)"** progressive disclosure in the sidebar |
| `stageType` + `stageConfig` | the **embedded stage** (maze/scavenge/workshop/cockpit) |
| `conceptIds` / `introducesConcept` | concept unlock on win + **✨ Concepts x/y** TopNav counter + NEW pip |
| `crew` + `rescuesFriend` | **CrewPanel** strip + the LevelCompleteSplash voice line |
| `cta` | the bottom CTA button (e.g. "Visit Portfolio") |
| `whatYoullLearn` | present in JSON but **unused** in the Robo render |

## Overlays / splashes
- **RoboOnboardingOverlay** — first open (intro) or 🎬 Replay.
- **LevelCompleteSplash** — per-task win (stage emits 'win').
- **ChapterCompleteSplash** — checkpoints (Robo: cave → flashlight).
- **QuizModal** — `cta.action==="quiz"` (legacy).
- **TheoryPopup** — superseded by the LabConcepts tab in the current flow.

## What EXISTS vs what's NET-NEW (for Sky School)
**Exists, reuse:** the **K-2 focused lesson player** (SproutSidebar: step + embedded stage +
progressive hints + win-gated CTA), the **BlockLab** (real Blockly), the **stage contract**
(maze/scavenge/workshop/cockpit), the **CrewPanel** pattern, concept unlock + XP + splashes,
the onboarding overlay.

**Net-new (don't exist in the product today):**
1. **Course Map + Wing Board** (navigation between lessons + the collection) — *the phone "map"
   mock was net-new, not a real screen.*
2. **Story-arc framing** across lessons (the SproutSidebar is single-lesson today).
3. **Post-class / Tonight's Mission**.
4. **Spark avatar** (the CrewPanel today is a rescue strip, not a growing companion).
5. The **new engines** (Artist/draw canvas, variables counter, etc.).
6. **Typed steps** (story/concept/unplugged/checkpoint/celebrate) — today everything is a
   "task" with theory attached; our typed-step idea must reconcile with this task model.

## Reconciliation notes for building Sky School
- **Model a lesson as Robo does:** a sequence of **tasks** (focused stage steps) each carrying
  instructions + theory (Learn) + hints + concept tags — the SproutSidebar renders them.
- **The "story/concept" steps** map to **theory attached to a task** + the onboarding overlay,
  not separate full-screen steps (that's how Robo already does narrative).
- **The "celebrate/Wing"** maps to the **LevelCompleteSplash** + (net-new) the Wing Board.
- **The CrewPanel slot** becomes **Spark's wings** (the collection), reskinned.
- Keep the **win-gated "I did it!"** — it's the right K-2 pattern (can't advance until the
  stage is actually solved).
