# The Foundation Module — What It Is and How It's Designed

*A short orientation for content writers and content strategists. No coding background needed.*

---

## 1. The product in one paragraph

ClassLab is a browser-based creator studio where school kids build real things in live, paid classes. It looks and feels like the tools professionals use — a code editor, an AI image maker, a mini design canvas — but every class is wrapped in a guided, step-by-step lesson with a timer, hints, and a friendly AI mascot (Concy). The **Foundation Module** is our first paid module: a short series of 30–40 minute project lessons where a student starts with a blank screen and ends with something real they made — a playable game with a share link, or a downloadable PDF comic book starring themselves.

The promise we make to parents is one sentence: **"In every single class, your kid ships something real."**

---

## 2. What "Foundation" actually means

The Foundation Module is *not* a syntax syllabus ("Week 1: variables. Week 2: loops."). It teaches the **foundational ideas** of building with computers and AI — the ideas that stay true no matter which tool or language a kid grows into later:

- **Programs react to events** — "when the green flag is clicked, do this."
- **Programs make decisions** — "IF the score reaches 5, THEN show the prize."
- **AI is a tool you direct** — your job is the idea; AI's job is the making.
- **A good prompt is built in layers** — subject + style + shot + light + mood.
- **Repetition is a smell** — loops and functions exist so you never copy-paste.
- **Shipping beats perfect** — finishing and sharing is the whole point.

Every one of those ideas is taught *inside a project*, at the exact moment the student needs it to get to the next step — never as a lecture up front.

### Two age bands, two flagship lessons

The module runs on the same platform for two very different audiences, and the two lessons that exist today are the templates for everything that follows:

| | **My Magic Pet that Talks Math** | **Make Your Own Superhero Comic** |
|---|---|---|
| **Ages** | Grades 1–3 | Grades 9–12 |
| **Length** | 30 min, 7 steps | 40 min, 13 steps |
| **How they build** | Drag-and-drop blocks (BlockLab) — no typing | AI image generation + real Python code |
| **What they ship** | A math game where their pet asks questions *out loud* — playable by anyone with the link | A real PDF comic book — AI draws it, their code assembles it |
| **Foundations covered** | Events, if/then decisions, AI-as-a-tool, shipping | Prompt craft, files, loops, functions, cost-smart AI use, shipping |

Same skeleton, completely different voice — which is exactly why we're hiring writers.

---

## 3. The design principles (why every lesson looks the way it does)

These six principles are the module's DNA. Every step of every lesson should be checkable against them.

**1. Ship something real, every class.**
Each lesson defines one concrete output up front (a PDF, an app link) and every step visibly moves toward it. Finished projects land in the student's **Portfolio** with a public share URL — the "receipt" a kid shows their parents, and the reason a parent renews.

**2. One step, one action.**
A step is 2–6 minutes and has exactly **one button** — watch the video, make the image, open the editor, take the quiz. There is never a moment where a student wonders "what am I supposed to click?" A live per-step timer keeps a whole classroom moving together.

**3. Theory arrives exactly when it's needed.**
Each step carries an optional "Learn the concept" popup: a 30-second read explaining *why* the thing they just did works, always tied to the real world ("a thermostat is an if/then"; "movie posters leave empty space for the title on purpose"). Kids read it because it's about the thing they're literally in the middle of doing.

**4. Nobody gets stuck — the hint ladder.**
Steps where kids can get stuck carry three progressive hints: a nudge → a specific pointer → a full copy-paste answer. Reaching the last hint isn't failure; the hints are written to teach the vocabulary on the way down. This is the floor that makes a live class of mixed abilities work.

**5. Progress you can collect.**
Behind the lessons sits a library of **203 concepts** across four tracks — Python 🐍, Generative AI ✨, Design 🎨, Engineering 🔧 — each with a level (basic → advanced). Every lesson step is tagged with the concepts it introduces; completing the step unlocks them as collectible stickers. Meet a concept in a second project and it becomes "practiced," in a third, "mastered" — so the module naturally *spirals*: the same foundations reappear in new costumes. Layered on top: XP for every completed step and project, levels, badges ("First Vision" for your first AI image, "Shipper" for your first finished project), and short in-lesson quizzes with bonus XP.

**6. AI is a tool the kid wields — and we're honest about it.**
AI does the drawing; the student does the ideas and the code. We even teach the economics straight: an AI image costs about $0.04, so asking for one 2×2 grid instead of four separate images is 75% cheaper — and there's a quiz on it. Kids leave understanding AI as something they *direct*, not magic, and not a cheat.

One more thread runs through everything: **the kid is the main character.** Their face on the superhero, their pet asking the questions, their name on the cover. Personalization is the difference between an exercise and *my project*.

---

## 4. How the module is put together

Three layers, cleanly separated — and the separation is the whole reason content people can work independently of engineers:

**Layer 1 — The platform (engineers own this).**
The ClassLab workspace: the code editor, BlockLab, the AI image/video tools, the mini design canvas, the console, the chat mascot, portfolios, XP. It's built once and shared by every lesson.

**Layer 2 — The concept library (writers own the words).**
One registry of 203 concept cards. Each card is a title, an icon, a one-line summary, and optionally a longer "body" — a mini-essay in our voice. These cards appear as popups during lessons and as a browsable, collectible gallery. Writing and improving these cards is a core content job.

**Layer 3 — The lessons (writers + strategist own these).**
Here's the important part: **a lesson is a document, not a program.** Each lesson is a single structured file — think of it as a screenplay the platform performs. It lists the lesson's title, promise, age band, target time, the artifact it ships, and then the sequence of steps. Drop a new lesson file in and it appears in the product automatically; no engineering work required. The content team can ship a new lesson end-to-end.

### Anatomy of one step (the writing surface)

Every step a writer authors has the same small set of fields:

| Field | What it is | Example (real, from Superhero Comic) |
|---|---|---|
| **Title** | Short, energetic, emoji welcome | "Make 4 comic panels at once 🎨" |
| **What you'll learn** | One plain-language line | "A cool trick to get 4 pictures for the price of 1" |
| **Instructions** | 2–3 sentences: exactly what to do | "Ask the AI for ONE big picture that has 4 mini-pictures inside it…" |
| **The one button** | The step's single action | "Make the 4-panel picture" |
| **Timebox** | 2–6 minutes | 2 min |
| **Hints (×3)** | Nudge → pointer → copy-paste answer | "The magic words: '2x2 grid layout on one image'…" |
| **Theory popup** | The 30-second "why," real-world hook | "1 picture = 4 panels = saving money 💰" |
| **Concept tags** | Which library cards this unlocks | `batch-vs-single-call` |
| **Extras** | Starter code, or a 2-question quiz | Quiz: "how much cheaper is the grid trick?" |

That table is, honestly, the job description in miniature: the craft of the module lives in how well those little fields are written.

---

## 5. What the roles own

**The content writer** owns the words kids and parents actually experience: lesson steps (titles, instructions, the hint ladders), theory popups, quiz questions and their explanations, concept cards in the library, and the lesson's celebratory wrap-up ("Look at all of this. You: picked your own character ✨ … That's not playing pretend. That's REAL coding."). The voice today is warm, direct, second-person, a little playful, and never talks down — hype without fluff. Two registers of the same voice: grades 1–3 ("Tap, listen, build.") and grades 9–12 ("You just changed ONE word in your code — and the whole game got harder!").

**The content strategist** owns the map: which lessons the Foundation Module contains and in what order, which concepts each lesson introduces and which it deliberately *revisits* (the spiral that turns "introduced" into "mastered"), how the two age bands ladder up, what each lesson's shippable artifact and parent-visible outcome is, and where the module goes next — the lesson pipeline after the first two flagships.

Both roles work in plain structured text, review changes together, and can see their work live in the product the same day.

---
---

# One page: What a lesson looks like

*The high-level flow every Foundation Module lesson follows — shown with real timings from "Make Your Own Superhero Comic" (40 min, grades 9–12).*

## The four acts

**ACT 1 — HOOK (≈3 min, 1 step).**
A 30-second video shows the finished thing: *"In 40 minutes you'll ship a real PDF comic starring a superhero version of YOU."* The student sees the destination before the journey. One button: ▶ Watch.

**ACT 2 — MAKE WITH AI (≈8 min, 3–4 steps).**
The student generates their raw material with AI, one asset per step: their hero portrait → a 4-panel action strip → a cover. Each step quietly teaches one prompt-craft idea (describe in layers; batch four panels into one image; leave empty space for the title). A 2-minute quiz checkpoint locks in the big idea with bonus XP.

**ACT 3 — BUILD WITH CODE (≈25 min, 5–6 steps).**
Now the student transforms their assets into the final artifact, one small win at a time: peek at the images with code → slice the strip into 4 panels → add borders with a loop → paint the title on the cover → tidy repeated code into a function → assemble everything into a PDF. Every step starts from working starter code and teaches exactly one concept. (In the grades 1–3 version, this act is drag-and-drop blocks: play your game → make the math harder by changing one word → add the if/then prize block.)

**ACT 4 — SHIP + CELEBRATE (≈5 min, 1–2 steps).**
The artifact is exported and lands in the Portfolio with a share link — send it to mom, dad, a friend. The final screen recaps everything they did in their own trophies: steps done, concepts unlocked, XP earned. *"You shipped today. The next one will be even better."*

## The rhythm inside every single step

```
 READ IT          DO IT              STUCK?               GET IT              DONE ✓
 2–3 sentences →  press the ONE  →   hint 1 → 2 → 3   →   30-sec "why"    →   Mark step done:
 + live timer     button             (last one is the     popup, tied to      +25 XP, concept
                                     full answer)         the real world      stickers unlock
```

## Why this flow works

- **The demo comes first** — motivation before instruction, always.
- **Make before build** — creating with AI is an instant win that earns the patience for code.
- **Every step ends in a visible change** — something on screen is different every few minutes.
- **The end is a beginning** — the shipped artifact is the ad for the next lesson.

*Writing one of these lessons = writing ~10–13 steps in the voice, with hints and theory popups, against this flow. That's the job.*
