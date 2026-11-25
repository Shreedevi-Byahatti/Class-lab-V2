# Hello Python, Lessons 1 and 2: outline

Module: **Hello Python**, the Python module for Grades 3-5 (`"ageBand": "3-5"`, see
question 1 below). Each lesson: 60 minutes, live teacher on a video call.
Status: draft outline for Suneet's review. Nothing is built yet.

**Module aim (from the author):** children at this age already have a fair idea of what a
programming language is and why we use one. The module does not re-teach that. It
starts them writing real Python straight away and builds each basic step by step until
they can use it with confidence. Activities stay close to the first draft, re-pitched for
ages 8 to 11.

Design order (docs/LESSON-RULES.md section 2): core learning first, then examples, then
story, steps and screens. This file is filled in that order.

---

## Pass 1: Core learning

### Lesson 1: print() and how Python reads code

**Central question:** How do I make Python show exactly what I want?

**Big idea:** Python runs your code line by line, top to bottom, exactly as written.
`print()` shows values on the screen, and Python treats text and numbers differently.

**Key understandings**
1. **Python runs code in order, exactly as written.** One line at a time, top to bottom.
   It never guesses what you meant. Change the order, change the result.
2. **`print()` shows values, and quotes decide what a value is.**
   - Text inside quotes is a **string**: `print("3 + 4")` shows `3 + 4`.
   - A number has no quotes, and Python does the math first: `print(3 + 4)` shows `7`.
   - A comma shows several values on one line, with a space between them:
     `print("Score:", 10)` shows `Score: 10`.
   - A line starting with `#` is a **comment**: a note for people. Python skips it.
3. **Errors are clues.** A slip in the rules (the **syntax**) is a **bug**. The error
   message says which line and what kind of problem:
   - **SyntaxError**: Python cannot read the line (a quote or bracket is missing).
   - **NameError**: Python does not know a word (`Print` with a capital, or text with no
     quotes, like `print(Hello)`).
   Read the message, fix the line, run again.

**At the end, the child can explain:**
- What a short program of `print()` lines will show, in order.
- Why `print(3 + 4)` and `print("3 + 4")` show different things.
- What a SyntaxError or NameError message is telling them, and how to fix the line.
- Why you run a suggested fix yourself before trusting it.

**New capability:** write a program that prints several lines of text and numbers, in order.
**Thing to show at the end:** their own multi-line screen for a made-up character (the
challenge).

**Mistakes to expect** (each one is used for a wrong quiz answer or a debug line)
- `Print("Hi")`: capital P (NameError).
- `print("Hi)`: a quote is missing (SyntaxError).
- `print("Hi"`: a bracket is missing (SyntaxError).
- `print(Hi)`: no quotes, so Python looks for a name called Hi (NameError).
- Expecting `print("3 + 4")` to show `7`.
- Thinking the order of lines does not matter.
- Thinking a `# comment` line will show on the screen.
- Trusting a suggested fix without running it (`PRINT("Go!")`).

**Key words:** `print()`, output, string, comment, syntax, bug, error message
(SyntaxError, NameError).

**Ends on the question Lesson 2 answers:** "Our program shows everything once, then
forgets it. How can a program remember things?"

### Lesson 2: variables

**Central question:** How can a program remember things?

**Big idea:** A **variable** is a name that stores a value. A program can store values,
use them, and change them as it runs.

**Key understandings**
1. **`=` stores a value under a name.** `pet = "cat"` stores "cat" in a variable named
   `pet`. The name goes on the left. Python works out the right side first, then stores
   it: `total = 3 + 4` stores `7`. Here `=` means "store", not "is the same as" like in
   math.
2. **A variable holds one value: the newest.** Storing a new value replaces the old one.
   A variable can be updated from its own value: `score = score + 1`. Python reads top to
   bottom, so a variable must be stored before it is used.
3. **Using variables well.** `print(pet)` shows the value; `print("pet")` shows the word.
   Mix text and variables with commas: `print("Hello,", name)`. `age = 10` is a number;
   `age = "10"` is a string. Names follow rules: letters, numbers and `_` only, no
   spaces, no number at the start, and capitals matter (`pet` and `Pet` are different).
   Good names say what they hold (`high_score`, not `x`).

**At the end, the child can explain:**
- What a line like `pet = "cat"` or `total = 3 + 4` does.
- What a short program that changes a variable will print (tracing it line by line).
- The difference between `print(pet)` and `print("pet")`.
- Why a program that uses a variable before storing it fails.

**New capability:** store, update and print variables to build output from them.
**Thing to show at the end:** an ID card for a made-up character, printed from variables,
with one value updated (the challenge).

**Mistakes to expect**
- `"cat" = pet`: name and value swapped.
- `print("pet")` when they meant the variable (prints the word).
- `print(pet)` on the line before `pet = "dog"` (NameError: not stored yet).
- `name = "Ava"` then `print(Name)`: capitals.
- `my name = "Ava"`: a space in the name.
- `1st_place = "Ava"`: starts with a number (Concy's wrong suggestion).
- `food = pizza`: text with no quotes (NameError).
- `score + 1` on its own line, expecting `score` to change.
- Thinking the variable keeps both the old and new value.
- Reading `=` as math "equals".

**Key words:** variable, value, store (`=`), update, string, number, NameError.

**Ends on the question Lesson 3 answers:** "Can a program ask the user for a value?"
(`input()`)

### Questions for Suneet (Pass 1)

1. **Grade band.** The author sees this module for Grades 4-6. Your feedback said
   Grades 3-5 and `"ageBand": "3-5"`. This outline keeps 3-5 until you decide.
2. **Level.** Because children at this age already know what a programming language is,
   Lesson 1 skips "what is Python" and adds numbers vs strings, commas in `print()`,
   comments, and reading error types. Lesson 2 adds `score = score + 1` and
   `total = 3 + 4`. Is this the right level?

---

## Pass 2: Examples

Every example below was run in Python 3.13 and the output pasted (2026-11-25). The product
runs Python 3.12 (Pyodide 0.26.4, `client/src/lib/pyodide.ts:17`); recheck error wording
there when building. Names in examples are made-up characters; they will be re-themed to
the module story in Pass 3.

Each idea has three kinds of example:
- **Show**: the clean example a learning slide teaches with.
- **Predict**: the child says the output before running it (a teacher moment).
- **Mistake**: a real slip, used in the debug step, a quiz option or a puzzle.

### Lesson 1 examples

**Idea 1: Python runs code in order, exactly as written**

| Kind | Code | Output |
|---|---|---|
| Show | `print("Ready")` `print("Set")` `print("Go!")` (3 lines) | `Ready` / `Set` / `Go!` |
| Predict | The same 3 lines, with `print("Go!")` moved to the top | `Go!` / `Ready` / `Set` |
| Mistake | `print("Helo, Maya!")` (a typo inside the quotes) | `Helo, Maya!`: Python prints it exactly, typo and all. It never fixes your spelling. |

**Idea 2: print() shows values, and quotes decide what a value is**

| Kind | Code | Output |
|---|---|---|
| Show | `print(3 + 4)` | `7` |
| Show | `print("3 + 4")` | `3 + 4` |
| Predict | `print("Score:", 10)` | `Score: 10` (the comma adds a space) |
| Predict | `print("Maya", "is", 9)` | `Maya is 9` |
| Show | `# This line is a note for people` then `print("Hi")` | `Hi` (the comment does not show) |
| Show | `print("Top")`, `print()`, `print("Bottom")` | `Top`, a blank line, `Bottom` |
| Mistake | Expecting `print("3 + 4")` to show `7` | It shows `3 + 4`: in quotes, it is just text. |

**Idea 3: Errors are clues**

| Kind | Code | What Python says |
|---|---|---|
| Mistake | `print("Hi)` | `SyntaxError: unterminated string literal` (a quote is missing) |
| Mistake | `print("Hi"` | `SyntaxError: '(' was never closed` |
| Mistake | `Print("Hi")` | `NameError: name 'Print' is not defined` |
| Mistake | `print(Hi)` | `NameError: name 'Hi' is not defined` |
| Mistake (Concy's wrong fix) | `PRINT("Go!")` | `NameError: name 'PRINT' is not defined` |

Teaching line for idea 3: **SyntaxError** means "I can't read this line". **NameError** means
"I don't know this word". Both tell you the line number.

### Lesson 2 examples

**Idea 1: `=` stores a value under a name**

| Kind | Code | Output |
|---|---|---|
| Show | `pet = "cat"` then `print(pet)` | `cat` |
| Show | `total = 3 + 4` then `print(total)` | `7` (the right side is worked out first) |
| Mistake | `"cat" = pet` | `SyntaxError: cannot assign to literal here` (name and value swapped) |

**Idea 2: A variable holds one value, the newest**

| Kind | Code | Output |
|---|---|---|
| Predict | `snack = "apple"`, `snack = "mango"`, `print(snack)` | `mango` |
| Predict | `score = 5`, `score = score + 1`, `print(score)` | `6` |
| Predict | `a = "hi"`, `b = a`, `print(b)` | `hi` (b gets a copy of what a holds) |
| Mistake | `score = 5`, `score + 1`, `print(score)` | `5`: the sum was worked out but never stored. |
| Mistake | `print(pet)` then `pet = "dog"` | `NameError: name 'pet' is not defined` (used before it was stored) |

**Idea 3: Using variables well**

| Kind | Code | Output |
|---|---|---|
| Show | `name = "Maya"`, `print(name)` | `Maya` |
| Show | `print("name")` | `name` (the word, not the variable) |
| Show | `print("Hello,", name)` | `Hello, Maya` |
| Show | `age = 10`, `print(age + 1)` | `11` |
| Show (teacher demo only, not tested) | `age = "10"`, `print(age + 1)` | `TypeError: can only concatenate str (not "int") to str`: "10" in quotes is text, so Python cannot add 1 to it. |
| Mistake | `name = "Ava"`, `print(Name)` | `NameError: name 'Name' is not defined` (capitals matter) |
| Mistake | `my name = "Ava"` | `SyntaxError: invalid syntax` (no spaces in names) |
| Mistake (Concy's wrong suggestion) | `1st_place = "Ava"` | `SyntaxError: invalid decimal literal` (a name cannot start with a number) |
| Mistake | `food = pizza` | `NameError: name 'pizza' is not defined` (text needs quotes) |
| Show (good names) | `high_score = 10` vs `x = 10` | Both work; `high_score` tells the reader what it holds. |

### Questions for Suneet (Pass 2)

3. The `TypeError` example (`age = "10"`, then `age + 1`) shows why numbers and strings
   differ. It is marked teacher demo only, not tested. Keep, drop, or test it?

## Pass 3: Module story, steps and screens

### The module world: the Maple Street Code Club

**Setting.** A small American town. Three friends meet after school in the back room of
the Maple Street Library for their code club. They have one shared laptop, a whiteboard
and a big idea: **make their own text adventure game, "The Lost Map"**, so other kids
can play it at the library's game night.

**Characters** (all made up, all aged 8 to 11; story is told by them, never by Concy):

| Character | Age | Who they are | Role in the story |
|---|---|---|---|
| **Steffy** | 10 | Bubbly storyteller; ideas pop out faster than she can type | Writes the game's story and words. Tells the story in captions. |
| **John** | 9 | Joker who loves coins, scores and big numbers; types first, thinks later | Makes the funny first bugs everyone learns from. |
| **Arya** | 11 | Cool-headed tester; grins at a red error like it's a puzzle | Reads every error message. "Run it again!" is her catchphrase. |

No grown-up hero: the kids solve every problem. Concy appears only as the help chat on
the laptop (and once per lesson in the debug step, suggesting a fix the child must test).

**The thread across the module.** Every lesson adds one real piece to the game. The game
grows on the whiteboard as a checklist the children see at the start and end of each
lesson. The last lesson ships the whole game, which each child owns.

| Lesson | Question | Python | Piece added to "The Lost Map" |
|---|---|---|---|
| 1 | How do I make Python show exactly what I want? | `print()`, strings vs numbers, errors | The title screen |
| 2 | How can a program remember things? | variables | The hero's card (name, coins, health) |
| 3 | Can a program ask the player? | `input()` | The game asks the player's name |
| 4 | Can a program do the math? | numbers and operators | Coins and health go up and down |
| 5 | Can a program make choices? | `if` / `else` | Left path or right path |
| 6 | What if there are many choices? | `elif`, comparisons | Three doors |
| 7 | Can a program repeat? | `for` loops | Walking several steps |
| 8 | Can it keep going until...? | `while` loops | Play until the treasure is found |
| 9 | Can a program keep a list? | lists | The backpack (inventory) |
| 10 | Ship day | everything | The finished game, played by a friend |

Lessons 3-10 are a plan only, to show where Lessons 1-2 lead. They are not part of this
review.

**Why a text game:** at 8 to 11, children want to make something others can play. A
text game needs only `print()` and plain Python, so every lesson's skill shows up in it
right away. (The first draft planned a chatbot for Lesson 10; a chatbot overlaps the AI
modules, so this outline uses a game instead. Suneet to confirm.)

All code below was run in Python 3.13 on 2026-11-25; outputs are pasted, not guessed.
Lesson settings for both: `"ageBand": "3-5"`, `"status": "teacher-preview"`,
`"sidebarMode": "codeLab"`, `"railTeacherBrief": true`, `"estimatedMinutes": 60`.
Every step gets a `teacherNote` and the `teacherPoints` shown.

---

### Lesson 1: "Make Python Talk" (60 minutes)

The club writes the game's **title screen**.

| # | Title (max 23) | Type | Min | Anchor |
|---|---|---|---|---|
| 1 | Meet the Code Club | Story | 5 | Introduction |
| 2 | Python reads in order | Learn | 5 | |
| 3 | Text or number? | Learn | 6 | |
| 4 | Be the Python | Unplugged | 7 | Unplugged |
| 5 | Your first print | Code | 6 | |
| 6 | Quick check | Quiz (3) | 4 | 3-question quiz |
| 7 | Read the error | Learn | 5 | |
| 8 | Fix the title screen | Debug | 7 | Debug |
| 9 | Make a title screen | Code (challenge) | 7 | |
| 10 | Final quiz | Quiz (5) | 5 | 5-question quiz |
| 11 | Title screen done! | Summary | 3 | Summary |
| | | | **60** | |

#### Step 1: Meet the Code Club (Story, 5 min)
Four painted story pictures, one caption each (one line each):
1. **[P1-1]** "Meet the Maple Street Code Club: Steffy, John and Arya!"
2. **[P1-2]** "Steffy's big idea: let's make our own game, The Lost Map!"
3. **[P1-3]** "John types the title first. The screen turns red!"
4. **[P1-4]** "Arya grins: 'Run it again. But first, read the clue.'"

Then today's question card: **"How do I make Python show exactly what I want?"**
- teacherPoints: "Ask: who has made a game, or wanted to? Take two answers." / "Point to today's question: we answer it by the end."

#### Step 2: Python reads in order (Learn, 5 min)
Beats:
1. Explainer: **Code runs in order.** Python runs one line at a time, **top to bottom**.
   Example: `print("Ready")`, `print("Set")`, `print("Go!")` → `Ready` / `Set` / `Go!`.
   Diagram: three code lines with a down arrow, each line pointing to its output line.
2. Explainer: **Exactly as written.** `print("Helo, Maya!")` shows `Helo, Maya!`.
   Python never fixes your spelling. Diagram: the code line and the output, the typo
   circled in both.
3. Puzzle (predict): the same 3 lines with `print("Go!")` moved to the top. "Quick check,
   what shows first?" Options: `Go!` / `Ready` / `Set`. Answer: `Go!`.
- teacherPoints: "Before the puzzle, ask for a prediction. Then reveal." / "Watch for children who think Python reorders lines to make sense."

#### Step 3: Text or number? (Learn, 6 min)
Beats:
1. Explainer: **Numbers: Python does the math.** `print(3 + 4)` → `7`.
2. Explainer: **Strings: text in quotes.** `print("3 + 4")` → `3 + 4`. Diagram: the two
   lines side by side, quotes highlighted, outputs `7` and `3 + 4`.
3. Explainer: **Commas join values.** `print("Score:", 10)` → `Score: 10`. A comma adds a
   space. `print()` with nothing inside prints a blank line.
4. Explainer: **Comments.** A line starting with `#` is a note for people. Python skips it.
   `# my title screen` then `print("Hi")` → only `Hi`.
5. Puzzle (sort): four lines into two bins, "Shows 7" and "Shows 3 + 4":
   `print(3 + 4)`, `print("3 + 4")`, `print(7)`, `print("3", "+", 4)`.
   Answers: Shows 7: `print(3 + 4)`, `print(7)`. Shows 3 + 4: `print("3 + 4")`,
   `print("3", "+", 4)`.
- teacherPoints: "Ask: what's different about the two lines? Wait for 'the quotes'." / "Watch for children who expect quotes to appear in the output."

#### Step 4: Be the Python (Unplugged, 7 min)
**Off screen.** Each child needs paper and something to write with.
1. The teacher shares this program on screen and reads it aloud, one line at a time:
   ```python
   # The Lost Map
   print("THE LOST MAP")
   print()
   print("Coins:", 2 + 3)
   print("2 + 3")
   ```
2. Each child **is Python**: they write on paper exactly what the screen would show,
   line by line. Then they hold their paper up to the camera.
3. The teacher runs it. Children check their paper against the real output:
   `THE LOST MAP` / (blank line) / `Coins: 5` / `2 + 3`.

Why off screen: doing the computer's job by hand, line by line, makes children notice
the order, the comment, the blank line and the quotes. Typing would skip that thinking.
(Replaces the first draft's sandwich robot, which taught order but not Python.)
- teacherPoints: "Read one line, pause, let them write. Don't show the output yet." / "Common slips: writing the # line, or writing 5 for the last line."

#### Step 5: Your first print (Code, 6 min)
Instruction: "Your turn! Make the start of the title screen. Print these 4 lines."
Checklist shown to the child: the title `THE LOST MAP`, a blank line, `Level 1` using a
comma and the number 1, `Press Start`.
- Starter code:
  ```python
  # The Lost Map: title screen
  # Your turn! Add your print lines below.
  ```
- Correct when: output contains `THE LOST MAP`, then a blank line, and contains
  `Level 1` and `Press Start`.
  Validator: `stdout_regex:THE LOST MAP\n\n && stdout_contains_all:Level 1,Press Start`
- Solution:
  ```python
  print("THE LOST MAP")
  print()
  print("Level", 1)
  print("Press Start")
  ```
  Output: `THE LOST MAP` / (blank) / `Level 1` / `Press Start`.
- teacherPoints: "Remind: one print() for each line, and print() alone for a blank." / "Watch for typing the output without print()."

#### Step 6: Quick check (Quiz, 3 questions, 4 min)
Only ideas taught so far (order, text vs number, commas).
1. This code runs: `print("Go!")` then `print("Ready")`. What shows?
   - **Go! then Ready** ✅ ("Python runs top to bottom.")
   - Ready then Go! ("Python never reorders lines; it runs them as written.")
   - Go! Ready on one line ("Each print() starts a new line.")
   - Only the word Go! ("Both lines run, one after the other.")
2. What does `print("5 + 5")` show?
   - 10 ("The quotes make it text, so Python does not do the math.")
   - **5 + 5** ✅
   - 55 ("Inside quotes, Python shows the text exactly, spaces and all.")
   - "5 + 5" ("The quotes tell Python it is text; they do not show.")
3. Which line shows `Score: 10`?
   - **print("Score:", 10)** ✅
   - print("Score:" 10) ("Without the comma, Python can't read the line.")
   - print(Score:, 10) ("Text needs quotes around it.")
   - print("Score:", "1", "0") ("That shows Score: 1 0, with a space.")
- teacherPoints: "Read each question aloud; give 20 seconds before answers." / "Wrong on Q2? Go back to step 3's two lines side by side."

#### Step 7: Read the error (Learn, 5 min)
Beats:
1. Explainer: **A bug is a mistake in code. The error message is a clue.** It names the
   **line** and the **kind** of problem.
2. Explainer: **SyntaxError: "I can't read this line."** `print("Hi)` →
   `SyntaxError: unterminated string literal` (a quote is missing).
   `print("Hi"` → `SyntaxError: '(' was never closed`.
3. Explainer: **NameError: "I don't know this word."** `Print("Hi")` →
   `NameError: name 'Print' is not defined` (capitals matter). `print(Hi)` →
   `NameError: name 'Hi' is not defined` (text needs quotes).
4. Puzzle (match): drag each broken line to "SyntaxError" or "NameError":
   `print("Map)` → SyntaxError; `Print("Map")` → NameError; `print(Map)` → NameError;
   `print("Map"` → SyntaxError.
- teacherPoints: "Say it together: Syntax = can't read it. Name = don't know it." / "Point at the line number in each message before the puzzle."

#### Step 8: Fix the title screen (Debug, 7 min)
Story beat: "John's title screen has 4 bugs. Arya: 'Run it, read the clue, fix one line.'"
- Starter code (pre-loaded, broken):
  ```python
  # Title screen: 4 bugs!
  print("*** THE LOST MAP ***)
  Print("A game by the Code Club")
  print("Level", 1
  print(Start)
  ```
- What the child sees on each run (verified, one fix at a time):
  1. `SyntaxError: unterminated string literal` on line 2 → close the quote.
  2. `SyntaxError: '(' was never closed` on line 4 → add `)`.
  3. `NameError: name 'Print' is not defined` on line 3.
     **Concy moment:** a beat shows "We asked Concy. Concy suggests: `PRINT("A game by
     the Code Club")`". The child runs it: `NameError: name 'PRINT' is not defined`.
     "Concy was wrong. Helpers can be wrong, so you test every fix." Fix: lowercase
     `print`.
  4. `NameError: name 'Start' is not defined` on line 5 → add quotes: `print("Start")`.
- Correct when: output is all four lines.
  Validator: `stdout_contains_all:*** THE LOST MAP ***,A game by the Code Club,Level 1,Start`
- Solution:
  ```python
  # Title screen: 4 bugs!
  print("*** THE LOST MAP ***")
  print("A game by the Code Club")
  print("Level", 1)
  print("Start")
  ```
- teacherPoints: "One bug per run: read the line number aloud, then fix." / "At Concy's fix, ask: will this work? Then run it to find out."

#### Step 9: Make a title screen (Code, challenge, 7 min)
Instruction: "Your turn! Make a full title screen for a new hero: **Max, age 10**."
Checklist:
- At least 6 lines of output
- A border line, like `==========` or `**********`
- The game's name, The Lost Map
- The hero's name and age, using a comma: `print("Hero: Max, age", 10)`
- A number Python works out: `print("Coins:", 5 + 5)`
- At least one `#` comment
- Starter code:
  ```python
  # Title screen for a new hero: Max, age 10
  print("==========")
  ```
- Correct when: 6 or more output lines, a border, the title, and Max.
  Validator: `stdout_regex:(.*\n){6,} && stdout_regex:(={3,}|\*{3,}) && stdout_regex:(LOST MAP|Lost Map) && stdout_contains_all:Max`
  Not checkable today: that the number was worked out by Python, and that a comment
  exists (no validator op for these). The checklist asks for them; the teacher checks.
- Solution:
  ```python
  # Title screen for The Lost Map
  print("==========")
  print("THE LOST MAP")
  print("==========")
  print()
  print("Hero: Max, age", 10)
  print("Coins:", 5 + 5)
  print("Press Start")
  ```
  Output: `==========` / `THE LOST MAP` / `==========` / (blank) / `Hero: Max, age 10` /
  `Coins: 10` / `Press Start`.
- teacherPoints: "Fast finishers: draw a small picture with symbols, one line each." / "Check the comment and the 5 + 5 line; the checker can't."

#### Step 10: Final quiz (Quiz, 5 questions, 5 min)
1. This code runs: `print("Map")`, `print("Key")`, `print("Door")`. What shows last?
   - **Door** ✅ ("Top to bottom: Door is the last line.")
   - Map ("Map is first; Python runs top to bottom.")
   - Key ("Key is in the middle.")
   - Map Key Door ("Each print() shows its own line.")
2. What does `print(2 + 3)` show?
   - **5** ✅
   - 2 + 3 ("No quotes, so Python does the math.")
   - 23 ("These are numbers, so + adds them.")
   - "5" ("Quotes never show in the output.")
3. A line starts with `#`. What does Python do with it?
   - **Skips it** ✅
   - Shows it ("A # line is a comment, a note for people.")
   - Stops the code ("Python just skips comments and carries on.")
   - Shows it in gray ("Comments never appear in the output.")
4. `print("Hi)` gives an error. Which one, and why?
   - **SyntaxError: a quote is missing** ✅
   - NameError: Python doesn't know Hi ("Hi is in quotes; the line is unreadable.")
   - SyntaxError: a bracket is missing ("Both brackets are there; look at the quotes.")
   - No error: it shows Hi ("A missing quote always stops Python.")
5. Your code says `Print("Go!")`. Concy suggests `PRINT("Go!")`. What do you do?
   - **Run it and check** ✅ ("Helpers can be wrong. Testing shows the truth.")
   - Trust it and move on ("Helpers can be wrong. Run it first.")
   - Delete the line ("The line is fine once print is lowercase.")
   - Change it back to Print ("Python only knows print in lowercase.")
- teacherPoints: "Let each child answer alone first; no hints during the quiz." / "Q4 wrong? Re-show step 7: Syntax = can't read, Name = don't know."

#### Step 11: Title screen done! (Summary, 3 min)
1. **[P1-5]** closure picture. Caption: "The title screen works! John cheers, Arya nods."
2. Big ideas (from the lesson, not claiming skipped work):
   - Python runs code **in order**, **exactly as written**.
   - Text in **quotes** is a **string**; numbers without quotes get worked out.
   - **Commas** join values; `#` **comments** are for people.
   - **SyntaxError** = can't read it. **NameError** = doesn't know it.
3. **[P1-6]** next-time picture. Caption: "John: 'The game forgot our hero. Can it remember?'"
- teacherPoints: "Ask one child to read their title screen aloud." / "Tease next time: how can a program remember things?"

#### Lesson 1 pictures (6 painted + diagrams)
| ID | Where | Shows | Exact words it sits with |
|---|---|---|---|
| P1-1 | Step 1 | Library back room: Steffy, John, Arya around one laptop, a whiteboard behind them | "Meet the Maple Street Code Club: Steffy, John and Arya!" |
| P1-2 | Step 1 | Steffy at the whiteboard, pointing at a hand-drawn treasure map (X marks a spot, dotted path); John and Arya excited | "Steffy's big idea: let's make our own game, The Lost Map!" |
| P1-3 | Step 1 | John at the laptop, eyes wide; the screen glows red (no readable text) | "John types the title first. The screen turns red!" |
| P1-4 | Step 1 | Arya leaning in beside John, grinning, pointing at one spot on the screen | "Arya grins: 'Run it again. But first, read the clue.'" |
| P1-5 | Step 11 | All three cheering at the laptop; the screen glows bright (no readable text) | "The title screen works! John cheers, Arya nods." |
| P1-6 | Step 11 | John scratching his head at the laptop, a sticky note with a coin drawing in his hand | "John: 'The game forgot our hero. Can it remember?'" |

Painted count: 6 (4 opening + 2 inside). The rule book asks for 9-10. Candidates for 3-4
more, if Suneet wants them: Step 4 (a child at home writing on paper, holding it up to a
webcam), Step 8 (John groaning at 4 red errors, Arya laughing), Step 9 (Steffy sketching a
title screen border on the whiteboard with stars). With those three: **9 pictures**.
Coded diagrams (not painted): order arrow (step 2), typo circled (step 2), quotes side by
side (step 3), comma join (step 3), comment skipped (step 3), error types (step 7).

---

### Lesson 2: "Make Python Remember" (60 minutes)

The club builds the **hero's card**: name, coins and health.

| # | Title (max 23) | Type | Min | Anchor |
|---|---|---|---|---|
| 1 | The game forgets | Story | 5 | Introduction |
| 2 | Store it with = | Learn | 6 | |
| 3 | Change a variable | Learn | 6 | |
| 4 | Paper boxes | Unplugged | 6 | Unplugged |
| 5 | Quick check | Quiz (3) | 4 | 3-question quiz |
| 6 | Print a variable | Learn | 5 | |
| 7 | Make the hero card | Code | 6 | |
| 8 | Fix the hero card | Debug | 7 | Debug |
| 9 | Hero ID card | Code (challenge) | 7 | |
| 10 | Final quiz | Quiz (5) | 5 | 5-question quiz |
| 11 | The hero remembers | Summary | 3 | Summary |
| | | | **60** | |

#### Step 1: The game forgets (Story, 5 min)
1. **[P2-1]** "Next day, the title screen works. Now the game needs a hero!"
2. **[P2-2]** "John sticks notes on the screen: hero, coins, health."
3. **[P2-3]** "Arya laughs: 'Python can't read sticky notes, John!'"
4. **[P2-4]** "Steffy draws three boxes: 'We need boxes inside the code!'"

Question card: **"How can a program remember things?"**
- teacherPoints: "Ask: where does a game keep your score while you play?" / "Point to the three boxes: that is today's idea."

#### Step 2: Store it with = (Learn, 6 min)
Beats:
1. Explainer: **A variable is a name that stores a value.** `pet = "cat"` stores "cat" in
   a variable named `pet`. Diagram: a box labeled `pet` holding "cat", an arrow from the
   right side of `=` into the box.
2. Explainer: **Name on the left, value on the right.** `=` means **store**, not "is the
   same as" like in math.
3. Explainer: **The right side is worked out first.** `total = 3 + 4` stores `7`.
4. Puzzle (sort): "Stores a value" or "Doesn't": `pet = "cat"` (stores), `"cat" = pet`
   (doesn't: `SyntaxError: cannot assign to literal here`), `pet "cat"` (doesn't: no `=`),
   `coins = 10` (stores).
- teacherPoints: "Read = aloud as 'store'. Ask: what is in the box now?" / "Watch for '\"cat\" = pet': name always goes on the left."

#### Step 3: Change a variable (Learn, 6 min)
Beats:
1. Explainer: **One value: the newest.** `snack = "apple"`, then `snack = "mango"`,
   `print(snack)` → `mango`. Diagram: "apple" crossed out, "mango" in the box.
2. Explainer: **Update from itself.** `score = 5`, `score = score + 1` → `6`. Python
   opens the box (5), adds 1, stores 6 back.
3. Explainer: **Store it, or it's lost.** `score + 1` on its own line works out 6 but
   stores nothing. `print(score)` still shows `5`.
4. Puzzle (trace, 3 rounds; code lines light up one by one, boxes fill as they run;
   the child picks the output first):
   - `snack = "apple"`, `snack = "mango"`, `print(snack)` → **mango** (apple / mango / apple mango)
   - `score = 5`, `score = score + 1`, `print(score)` → **6** (5 / 6 / score + 1)
   - `a = "hi"`, `b = a`, `print(b)` → **hi** (a / b / hi)
- teacherPoints: "Pause before each run: ask for a prediction with fingers 1, 2, 3." / "Watch for 'apple mango': a box holds one value only."

#### Step 4: Paper boxes (Unplugged, 6 min)
**Off screen.** Each child draws three boxes on paper and labels them `coins`, `health`,
`hero`.
1. The teacher reads this program aloud, one line at a time, pausing after each:
   ```python
   hero = "Max"
   coins = 10
   health = 3
   coins = coins + 5
   health = health - 1
   hero = "Rosa"
   ```
2. Children write each value in its box. When a value changes, they **cross out** the old
   one and write the new one.
3. Hold the boxes up to the camera. Answer: `hero` = Rosa, `coins` = 15, `health` = 2.
Why off screen: crossing out by hand shows that the old value is gone and only the
newest stays.
- teacherPoints: "One line at a time; wait until every child has written." / "Check boxes on camera: coins 15, health 2, hero Rosa."

#### Step 5: Quick check (Quiz, 3 questions, 4 min)
1. What does `pet = "cat"` do?
   - **Stores cat in pet** ✅
   - Checks if pet is cat ("= stores a value; it doesn't check.")
   - Prints the word cat ("Nothing prints without print().")
   - Stores pet in cat ("The name is on the left; the value goes in it.")
2. `snack = "apple"`, `snack = "mango"`, `print(snack)`. What shows?
   - apple ("The newest value replaced apple.")
   - **mango** ✅
   - apple mango ("A variable holds one value only.")
   - snack ("No quotes around snack, so Python shows its value.")
3. `score = 5`, `score + 1`, `print(score)`. What shows?
   - **5** ✅ ("score + 1 was never stored.")
   - 6 ("To change it, write score = score + 1.")
   - score ("No quotes, so Python shows the value.")
   - An error ("The code runs; it just doesn't store the 6.")
- teacherPoints: "Q3 is the tricky one: ask a child to explain why it's 5." / "Wrong on Q2? Re-show the crossed-out paper box."

#### Step 6: Print a variable (Learn, 5 min)
Beats:
1. Explainer: **No quotes: the value. Quotes: the word.** `name = "Maya"`:
   `print(name)` → `Maya`; `print("name")` → `name`. Diagram: two lines side by side.
2. Explainer: **Mix text and variables with commas.** `print("Hello,", name)` →
   `Hello, Maya`.
3. Explainer: **Numbers vs strings.** `age = 10`, `print(age + 1)` → `11`. `age = "10"`
   is a string. (Teacher demo only: `age = "10"` then `print(age + 1)` →
   `TypeError: can only concatenate str (not "int") to str`.)
4. Explainer: **Names that work.** Letters, numbers and `_` only. No spaces, no number at
   the start, capitals matter. Good names say what they hold. `high_score` works;
   `high score`, `2high` and `high-score` give errors.
- teacherPoints: "Ask: what will print(\"name\") show? Most will say Maya." / "Show the TypeError only if the class is ready; it is not tested."

#### Step 7: Make the hero card (Code, 6 min)
Instruction: "Your turn! Store the hero's name, coins and health in variables, then
print the card."
- Starter code:
  ```python
  # Hero card
  hero = "Max"
  # Store coins (10) and health (3) below, then print all three.
  ```
- Correct when output contains `Hero: Max`, `Coins: 10`, `Health: 3`.
  Validator: `stdout_contains_all:Hero: Max,Coins: 10,Health: 3`
  Not checkable today: that the values come from variables (typing
  `print("Coins: 10")` also passes). The teacher checks; question 4 below.
- Solution:
  ```python
  hero = "Max"
  coins = 10
  health = 3
  print("Hero:", hero)
  print("Coins:", coins)
  print("Health:", health)
  ```
  Output: `Hero: Max` / `Coins: 10` / `Health: 3`.
- teacherPoints: "Remind: print(\"Coins:\", coins), with no quotes on coins." / "Typed print(\"Coins: 10\")? Ask them to print the variable."

#### Step 8: Fix the hero card (Debug, 7 min)
Story beat: "John wrote a new hero card. Nothing works! Arya: 'Run it again.'"
- Starter code (pre-loaded, broken):
  ```python
  hero name = "Max"
  weapon = sword
  print(Hero_name)
  print("Weapon:", weapon)
  print("Coins:", coins)
  coins = 10
  ```
- What the child sees on each run (verified, one fix at a time):
  1. Line 1: `SyntaxError: invalid syntax` (space in the name).
     **Concy moment:** "We asked Concy. Concy suggests the name `1st_hero`." The child
     tries `1st_hero = "Max"`: `SyntaxError: invalid decimal literal`. "Concy was wrong:
     a name can't start with a number." Fix: `hero_name`.
  2. Line 2: `NameError: name 'sword' is not defined` → add quotes: `"sword"`.
  3. Line 3: `NameError: name 'Hero_name' is not defined` → lowercase `hero_name`.
  4. Line 5: `NameError: name 'coins' is not defined` → move `coins = 10` above the
     prints.
- Correct when output contains `Max`, `Weapon: sword`, `Coins: 10`.
  Validator: `stdout_contains_all:Max,Weapon: sword,Coins: 10`
- Solution:
  ```python
  hero_name = "Max"
  weapon = "sword"
  coins = 10
  print(hero_name)
  print("Weapon:", weapon)
  print("Coins:", coins)
  ```
- teacherPoints: "Each run: read the error type and line aloud before fixing." / "At Concy's name, ask: will 1st_hero work? Then test it."

#### Step 9: Hero ID card (Code, challenge, 7 min)
Instruction: "Your turn! Make an ID card for a new hero: **Rosa, age 9, from Pine Hill**."
Checklist:
- At least 3 variables, and one of them is a number
- A title line with a border, like `==== HERO CARD ====`
- At least 4 lines that print text and a variable together, using commas
- Change one variable (like `coins = coins + 5`) and print it again
- Starter code:
  ```python
  # Hero ID card for Rosa, age 9, from Pine Hill
  hero = "Rosa"
  ```
- Correct when: output contains `Rosa`, `9` and `Pine Hill`, has a border, and has 5 or
  more lines.
  Validator: `stdout_contains_all:Rosa,9,Pine Hill && stdout_regex:(={3,}|\*{3,}) && stdout_regex:(.*\n){5,}`
  Not checkable today: the variables and the update. The teacher checks.
- Solution:
  ```python
  # Hero ID card
  hero = "Rosa"
  age = 9
  home = "Pine Hill"
  coins = 10
  print("==== HERO CARD ====")
  print("Name:", hero)
  print("Age:", age)
  print("Home:", home)
  print("Coins:", coins)
  coins = coins + 5
  print("Found a chest! Coins:", coins)
  ```
  Output: `==== HERO CARD ====` / `Name: Rosa` / `Age: 9` / `Home: Pine Hill` /
  `Coins: 10` / `Found a chest! Coins: 15`.
- teacherPoints: "Fast finishers: add health, then lose 1 and print it again." / "Check the update line yourself; the checker only sees output."

#### Step 10: Final quiz (Quiz, 5 questions, 5 min)
1. `name = "Zoe"`, then `print("name")`. What shows?
   - Zoe ("With quotes, it's the word, not the variable.")
   - **name** ✅
   - "Zoe" ("Quotes never show in the output.")
   - An error ("It runs fine; it shows the word name.")
2. Which variable name works?
   - **high_score** ✅
   - high score ("No spaces in names.")
   - 2high ("Names can't start with a number.")
   - high-score ("Python reads - as minus.")
3. `print(coins)` runs, then `coins = 5`. What happens?
   - **A NameError** ✅ ("coins isn't stored yet when print runs.")
   - It shows 5 ("Python reads top to bottom; 5 comes later.")
   - It shows coins ("No quotes, so Python looks for the variable.")
   - It shows 0 ("Python never makes up a value.")
4. `coins = 10`, `coins = coins + 5`, `print("Coins:", coins)`. What shows?
   - **Coins: 15** ✅
   - Coins: 10 ("The second line stored 15.")
   - Coins: coins ("No quotes on coins, so its value shows.")
   - Coins: 105 ("These are numbers, so + adds them.")
5. `total = 3 + 4`, then `print(total)`. What shows?
   - **7** ✅
   - 3 + 4 ("The right side is worked out before it's stored.")
   - total ("No quotes, so the value shows.")
   - 34 ("Numbers are added, not stuck together.")
- teacherPoints: "Let each child answer alone first; no hints during the quiz." / "Q3 wrong? Re-show the order rule: store before you use."

#### Step 11: The hero remembers (Summary, 3 min)
1. **[P2-5]** closure. Caption: "The hero card works! The game remembers Max."
2. Big ideas:
   - A **variable** stores a value: name on the left, value on the right of `=`.
   - A variable holds its **newest** value. Store it before you use it.
   - `print(name)` shows the **value**; `print("name")` shows the **word**.
   - Names: no spaces, no number at the start, **capitals matter**.
3. **[P2-6]** next time. Caption: "Arya: 'What if the game could ask the player's name?'"
- teacherPoints: "Ask one child to read their hero card aloud." / "Tease next time: a program that asks the player questions."

#### Lesson 2 pictures (6 painted + diagrams)
| ID | Where | Shows | Exact words it sits with |
|---|---|---|---|
| P2-1 | Step 1 | Club room, next day; the three arrive, the laptop open and glowing (no readable text) | "Next day, the title screen works. Now the game needs a hero!" |
| P2-2 | Step 1 | John sticking three sticky notes on the laptop screen (a face, a coin, a heart drawn on them) | "John sticks notes on the screen: hero, coins, health." |
| P2-3 | Step 1 | Arya laughing, one sticky note falling off the screen; John grinning sheepishly | "Arya laughs: 'Python can't read sticky notes, John!'" |
| P2-4 | Step 1 | Steffy at the whiteboard, drawing three boxes with a face, a coin and a heart in them | "Steffy draws three boxes: 'We need boxes inside the code!'" |
| P2-5 | Step 11 | All three high-fiving beside the laptop | "The hero card works! The game remembers Max." |
| P2-6 | Step 11 | Arya pointing at the laptop with a curious look, Steffy and John leaning in | "Arya: 'What if the game could ask the player's name?'" |

Painted count: 6. Candidates for 3 more (to reach 9): Step 4 (a child at home holding up
paper with three labeled boxes to a webcam), Step 8 (John's hero card covered in red,
Steffy and Arya laughing), Step 9 (Steffy drawing a girl explorer with a backpack on the
whiteboard).
Coded diagrams: variable box (step 2), crossed-out value (step 3), trace boxes (step 3),
quotes side by side (step 6), name rules (step 6).

---

### Feedback check (Suneet's list, item by item)

| # | Feedback | Done? | Where |
|---|---|---|---|
| 1 | Build as lesson files | Planned | Build phase, after this outline is approved |
| 2 | Lessons 1-2 of Hello Python, Grades 3-5, `"ageBand": "3-5"` | Yes | Top of file (question 1 asks about 4-6) |
| 3 | Own world, kids 8-11, no Expo/Machine, not "Talk to the Machine" | Yes | Maple Street Code Club |
| 4 | Six anchors; challenge before the 5-question quiz | Yes | Both step tables (step 9 then 10) |
| 5 | Unplugged is off screen | Yes | Be the Python; Paper boxes |
| 6 | 60 minutes each | Yes | Both tables add to 60 |
| 7 | Concy only as help chat (wrong-fix debug moment allowed) | Yes | Story told by the kids; Concy only in step 8 |
| 8 | Slides show the idea; no flip cards or tap-to-reveal | Yes | Explainer cards with diagrams only |
| 9 | No gems, badges, journal, outside websites | Yes | None used; Programiz removed |
| 10 | Pictures match words; about 9-10 per lesson | Partly | 6 listed per lesson + 3 candidates each to reach 9 (Suneet decides) |
| 11 | Quiz options balanced, right not longest, real mistakes | Yes | Checked per question |
| 12 | US spelling, no long dashes | Yes | |
| 13 | Step titles 23 characters max | Yes | Longest: "Python reads in order" (21) |
| 14 | teacherNote + up to 2 teacherPoints (8-70 chars), no grade named | Yes | Every step |
| 15 | Made-up names in challenges | Yes | Max, age 10; Rosa, age 9 |

### Questions for Suneet (Pass 3)

4. The module's last lesson: a finished **game** (this outline) instead of the first
   draft's **chatbot**, which overlaps the AI modules. OK?
5. The code checker can test printed output but not "uses a variable" or "has a
   comment". Steps 7 and 9 of Lesson 2 can be passed by typing the values straight into
   `print()`. Accept that (teacher checks), or is a new validator op wanted?
6. Pictures: 6 painted per lesson are listed, plus 3 candidates each to reach 9. Which
   ones do you want?
7. Puzzles use a predict board, a sort board, a match board and a step-by-step trace
   board. Which existing templates should these use?
