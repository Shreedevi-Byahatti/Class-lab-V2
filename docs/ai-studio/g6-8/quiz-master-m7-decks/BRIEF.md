# Brief: building a Quiz Master (Module 7) learning deck, Lessons 2-10

You build a lesson's **learning-only teaching deck** for a **live teacher** presenting to **Grades 6-8 (ages 11-13)**
over a video call (classes are mostly 1:1). **Lesson 1 is done and is the model:** read
`lesson-01/build.mjs` in full and look at `lesson-01/shots/*.png`. Copy its look, its pacing, its note style and
its markup patterns. Every rule here exists because breaking it got a lesson rejected.

## Read first (paths relative to `docs/ai-studio/g6-8/`)
1. `QUIZ-MASTER-M7-CORE-LEARNING.md`, **your lesson's section is the contract**: big idea, key understandings,
   "the student can explain afterwards", the wrong-ideas table and the one new word. Also read the lessons before
   and after yours, "The words, in one place" and "Truth this learning depends on".
2. `QUIZ-MASTER-M7-MODULE-OUTLINE.md`: your lesson's row ("shows it by", "help we take away", "builds on → sets
   up"), "The path to the build", "Live or recorded today", "Who is who", and the "Words" table.
3. `quiz-master-m7-decks/lesson-01/build.mjs` and `lib.mjs`.

## What a deck is (and is not)
- **Teaching only.** It teaches the lesson's key understandings: explanation, teacher moves, and quick checks of
  understanding. **No activities, boards, story, characters or screens.** Those are designed later.
- **Learning before examples.** Real AI replies, real chapter facts, real tools' outputs, real break attempts and
  real numbers are chosen in a later "examples pass". Where a slide needs one, use `placeholder()` (the one allowed
  dashed frame) and `footer()` (needs `pad: "112px 128px 160px"` on that slide).
  - **Never print an AI result as fact** on a slide. "Truth this learning depends on" lists what is proven.
    Unproven behaviour (a wrong fact, wrapped JSON, a broken prompt rule, a tool request, success rates) is a
    placeholder, or a clearly labelled teaching picture in the notes ("TEACHER-ONLY: teaching picture, not a real
    AI result").
  - Code that shows **the concept** is fine (e.g. `json.loads(reply)`, an `if` that holds an action). Use the real
    names from `client/src/lib/agent/pythonShim.ts`: `await ai.ask(prompt)`, `await ai.ask_json(prompt)`,
    `await ai.step(prompt)`, `@ai.tool`, `ai.run_tool(name, args)`, `ai.trace()`. Read that file before writing any
    code on a slide. Keep code short (≤ 6 lines a slide).
- **About 14-18 slides.** Shape (as Lesson 1):
  - `cover`: eyebrow `Module 7 · Build an AI Agent · Lesson N of 10`, the lesson question as the title, the line
    "Today Quiz Master gains …" (from the path-to-the-build table), and `pathStrip(N)` at the bottom;
  - `today`: the key understandings in student words (3-4 numbered lines);
  - a **bridge** from the lesson before: what the students carry in (one slide);
  - then, per key understanding: teaching slides, then **a check that is an act**, not a giveaway vote;
  - `learned`: the three "can explain afterwards" lines, as 💬 quotes;
  - `next`: the next lesson's question and what Quiz Master gains next, with `pathStrip(N + 1)` (Lesson 10's `next`
    points to Module 8 instead, with `pathStrip(10)`).
- **Make the arc visible:** the cover says what Quiz Master gains today; the bridge says what is carried in; `next`
  says what comes next. That's the module's path to the build, lesson by lesson.

## Layout rules (Suneet rejected every one of these; check every slide)
1. **A box means "tap me".** A teacher deck has nothing to tap, so **nothing gets a border, a white card, a raised
   shadow, a tinted panel or a filled pill**. Things to look at sit bare on the slide. That includes code (bare
   monospace, no panel), quotes (plain text with 💬), labels and status words (coloured text, ✓/✗), and numbers
   (plain bold, never a filled disc). **The one exception:** the dashed placeholder frame.
2. **No lavender or purple tint** on anything. A state (right, wrong, now) is coloured text, ✓/✗ or a thin bar under
   the item, never a ring.
3. **One idea per slide.** Don't put three things in a row when they're separate ideas.
4. **Words a student can say back.** Use the core-learning wording. Never teach a word not in the words table.
5. Title on top, content below. Fill the slide (about 70% of the height); no empty bottom half (use `flex:1`
   spacers).
6. Text that doesn't fit steps down in size; it never overflows.
7. **One accent statement slide at most** (`bg: C.accent`, text `#FBF8F2`). Backgrounds alternate `C.bgB` / `C.bgA`.

## Words and truth (non-negotiable)
- **One new word per lesson**, exactly the core-learning word. "The AI" (never "the model", "LLM", or a model
  name). "The needs file" (never "rules"; in this module a rule is only ever a **prompt rule**). "A check in code".
  "A person's OK" (plain words). Banned on slides: non-deterministic, dependency, schema, latency, guardrail, blast
  radius, allow-list, handover, stakeholder, spec, scope, diff, "the AI thinks / knows / understands / wants".
- **Sentences on a slide ≤ 15 words.** US English. **No em dashes** anywhere (slides or notes).
- **Live or recorded:** follow the outline's table. A lesson whose AI behaviour is "Recorded" today must never
  imply the student will see it live; say "a run" or "this run", and note the live/recorded status in the notes.
- **The person** Quiz Master is for is a **real person the student chose in Lesson 2** (a parent, a sibling or a
  school teacher who sets quizzes). The class teacher stands in only when that person can't attend. No names: the
  story pass names people.
- **No Concy** on these slides (it is the help chat, not part of the live class) and **no mascot**.

## Checks
- Options are plain numbered lines (`1`, `2`, `3` in accent bold). The answer reveals with a pinned
  `data-build-in="pop 1"` line in `C.good` (✓) or `C.bad` (✗). Pinned reveals must sit on their own row or
  position; compute `top` so they line up (see Lesson 1's `check-log`).
- **No giveaways:** the right option must not repeat the slide's chant word for word; the wrong options are **the
  real wrong ideas** from the core-learning table.
- Prefer acts: fingers 1/2/3, say it aloud, write a prediction first. A prediction is never marked.

## Speaker notes (the last argument of `add`)
- **First line `KEY: …`**, the one thing to land, readable in about 8 seconds.
- Then short labelled lines: SAY / ASK (with expected answers) / DO / ANSWER / WATCH FOR (the wrong idea plus the
  exact words to correct it) / STRETCH / SHOWS IT BY (outline) / HELP TAKEN AWAY / PLACEHOLDER / TEACHER-ONLY.
- Plain English for ESL teachers. No em dashes.

## Build, look, fix
```bash
cd docs/ai-studio/g6-8/quiz-master-m7-decks
node lesson-NN/build.mjs && node build-viewer.mjs lesson-NN && node shoot.mjs lesson-NN
```
- **Open every screenshot** (Read the PNG) and fix what you see: overflow, cut-off text, crowded or empty slides,
  reveals not lining up with their rows, anything boxed that isn't the dashed placeholder.
- Repeat until `no element leaves the slide` and every slide looks right.
- **Only write inside your own `lesson-NN/` folders.** Don't touch `lesson-01/`, `lib.mjs`, `build-viewer.mjs`,
  `shoot.mjs`, other lessons or any doc. Don't commit or push.
- Grep your build file for `—` (em dash) and for the banned words before finishing.

## Report back (your final message), per lesson
1. The slide list in order: `id`, title, the key understanding it serves.
2. How each core-learning item is covered: every key understanding, every "can explain" line, every wrong idea.
3. Every claim about the AI's behaviour, and the truth line or placeholder it rests on.
4. Every placeholder, and what the examples pass must supply.
5. Anything in the core learning or outline you think is wrong or unteachable. **Say so; don't silently change it.**

## ★ The visual system (Suneet, 14 Nov): this section wins over anything older in this file
"Make them kids learning slides, beautify, remove emojis… right now they look like business slides." And: "visual
first, not too kiddish, the students will be in Grade 6-8. Take more slides if required. The idea should be clear."
- **Build with `kids.mjs`, not the old `lib.mjs` look.** Lesson 1 (`lesson-01/build.mjs`) is the model again.
  `before-after.png` shows the change.
- **Visual first:** every slide is carried by a picture made from the drawn `ICON` set (laptop = your code, chip =
  the AI, plane = a prompt going out, bubble = a reply, book = a real source, notebook = the Mistake Log, bells =
  error / no error, megaphone = sounds sure, person, magnifier, server, data page). The picture should explain the
  idea before anyone reads. Add a new icon to `kids.mjs` in the same style (5px navy outline, flat fills from `K`)
  if you need one; never an emoji.
- **No emoji anywhere** on slides. ✓ and ✗ as text glyphs in reveals are fine.
- **Grades 6-8, not little kids:** clean, confident, warm. No faces, no mascots, no cartoon expressions.
- **Code looks like the student's own editor** (`editor()`, One Dark, as in the platform). It is the only dark panel.
- **One idea per slide. Add slides when an idea needs room** (Lesson 1 went 17 → 19). Fewer words, bigger pictures.
- **The path to the build is puzzle pieces** (`puzzlePath(N)`): done pieces teal, today coral, later dashed.
- Backgrounds rotate `K.cream`, `K.sky`, `K.sand`. No full-colour accent slide (it reads as a button on the platform).

### ★ Icon dictionary: one icon, one meaning, across all ten lessons (G1-5 critique, 14 Nov)
| Drawing | Means ONLY | Never use it for |
|---|---|---|
| `laptop` | your code | "me", the AI acting, the person |
| `chip` | the AI | |
| `plane` | something sent to the AI | the prompt itself (that's the recipe card) |
| `recipe` icon / `recipeCard()` | the prompt and its prompt rules | |
| `bubble` | a reply from the AI | |
| `sure` | sounds sure | |
| `data` page | a response (what an API or a tool returns) | training data, a description, the about, the needs file |
| `stack` | what the AI learned before | (draw it BEHIND the chip, never flying into it) |
| `tag` | a tool's description | |
| `filePage({name:"needs.json"})` | the needs file: the needs AND the "won't do" lines, one drawing everywhere | |
| `filePage({name:"about"})` | the about (L10) | |
| `file` icon (small `filePage`) | a named file shown small: the needs file, the safe list, the about | a response (that's the data page) |
| `thought` | a guess or an idea | |
| `notebook` / `notebookPage()` | the Mistake Log ONLY | a guess, a prompt, the needs file, the about |
| `quiz` sheet | the quiz | the person, "their need" |
| `book` | the chapter / a real source / the notes a tool returns | |
| `wrench` | a tool | |
| `shield` | a check in code (THE icon for it; never the lock) | |
| `lock` | held until a person's OK | a check in code |
| `okStamp` | a person's OK (a hand-signed coral "OK" with an underline: never a box, never a tick) | |
| `envelope` | sent to people | |
| `magnifier` | look / review | a check in code |
| `bellLoud` / `bellQuiet` | an error / no error | |
| `noEntry` | refused | |
| `trace`, `chain`, `braces`, `hammer`, `folder`, `eye` | the trace, a chain, a shape, a break attempt, the portfolio, watching | |
| `pause` (now an hourglass) | they paused | |

**Checks never give the answer away in the picture:** use a neutral picture or none. Each wrong option is a DIFFERENT
real wrong idea from the core-learning table. **Reveal colours:** ✓ green for right, ✗ red for wrong; categories use
teal / coral words without ✓/✗; never blue (reads as a link).

### Suneet's three fixes on the Lesson 1 restyle (14 Nov, approved direction)
1. **Pictures big:** the drawing fills about half the slide and is the first thing the eye lands on. Scale drawings
   up; don't add more of them. Icons inside a flow are at least ~200px; supporting icons at least ~120px.
2. **Every icon says its idea:** could a student name the idea from the picture alone? `bellQuiet` is now a silenced
   (crossed-out) alarm = "no error went off"; `sure` (a reply bubble with a bold "!") = "sounds sure"; the megaphone is
   retired. Check every icon you use the same way, and add a better one to `kids.mjs` if none fits.
3. **Draw the object itself** for anything the student writes or keeps: the Mistake Log is `notebookPage()`, a ruled
   notebook page with the entry handwritten on it. The same goes for the needs file (a drawn page or file the student
   writes), the safe list, the "about" in L10. Never form fields next to an icon.
- **No people or scenes yet** (the quiz-setter, the student at a laptop): those belong to the storyline pass. Don't
  use `ICON.person`; show the thing, not who holds it.

## Added after the Lesson 1 critique (G1-5, 14 Nov)
- **Prediction options are neutral:** `A` / `B` (or `=` / `≠`), never 👍 / 👎 or ✓ / ✗ before the answer. Markers that
  judge an option teach the wrong idea.
- **"The AI" is the plain bold `AI` mark** (`aiMark` in Lesson 1), never ✨, 🤖, 🧠 or a face. It is a program, not
  magic or a character.
- **A teaching picture says so on the slide** in small muted text ("a teaching picture, not real numbers"), not only
  in the notes.
- **Teaching examples must not mix "different" with "wrong":** when a picture shows alternatives, all of them are right.
- **For step 6 (platform slides, later):** the full-colour accent slide must not read as a button there.
