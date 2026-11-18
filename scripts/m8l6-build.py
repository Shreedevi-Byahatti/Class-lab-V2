"""Builds client/src/data/projects/doodle-l6-wrong-name.json: Teach the Machine Lesson 6,
"Can an Example Mislead It?".

Contract: docs/ai-studio/g1-2/ttm-l6-build.md (supersedes the 16 Nov plan where they differ).
Source of truth for the teaching: the learning deck lesson-06 (slides + teacher notes) and its DECK-UPDATE rounds 2-8.
Three ideas:
  1. Wobbly is OK. A wrong name is not. Check the name, not the neatness.
  2. It can't spot a wrong name. I can. Find it. Fix the name. Teach again.
  3. A wrong name fools only SOME drawings: the ones whose most alike example is the wrong one.
Every child does the same acts on ONE prepared pack (the practice picture AI plus one triangle named Circle, and three
new triangles), so every answer is the real engine and is pinned by lib/doodle/m8l6Activities.test.ts.
The code steps extend the child's L3 program by ONE block (yard_tally); right and wrong are a ✓ / ✗ on each card, no scoreboard.
Built like Lessons 1 to 5 (scripts/m8l1..m8l5-build.py).
Run: python3 scripts/m8l6-build.py
"""
import json, os

ART = "/tiny/doodle/m8l6"
ID = "doodle-l6-wrong-name"
REV = "doodle-l6-wrong-name-2026-11"


def puzzle(interaction):
    """A hands-on turn in ActivityFrame (components/concepts/DoodleM8L6Activities)."""
    return {"type": "example", "activityLayout": True, "interaction": interaction}


def studio(interaction):
    """A step that is ALL board plays it in Studio (the Lab); its LabConcepts beats are only the story before it, and
    "Let's try!" opens the board (lib/blockly/stages/DoodleStudioActivity)."""
    return {"stageType": "doodle", "stageConfig": {"mode": "activity", "activity": interaction, "activityLayout": True,
            "classes": [{"id": "circle", "label": "Circle", "emoji": "⭕"}, {"id": "triangle", "label": "Triangle", "emoji": "🔺"}]}}


def story(image, caption, say, desc, kind="story"):
    return {"type": kind, "image": f"{ART}/{image}", "caption": caption, "say": say, "activityLayout": True, "imageFit": "cover", "imageDescription": desc}


def slide(term, text, say, desc, diagram=None, reveal=None):
    ex = {"term": term, "text": text, "layout": "stack"}
    if diagram:
        ex["diagram"] = diagram
    if reveal:
        ex["reveal"] = reveal
    return {"type": "concept", "say": say, "explainer": ex, "imageDescription": desc}


def question(concept, level, caption, reveal, options, say="Take your time. Think it through."):
    return {"type": "question", "concept": concept, "level": level, "caption": caption, "say": say, "reveal": reveal,
            # the live quiz: a tap answers it (no Check button, no read-aloud buttons), like every published lesson
            "options": [dict(label=l, feedback=f, **({"correct": True} if i == 0 else {})) for i, (l, f) in enumerate(options)]}


def task(id, title, stepType, minutes, concepts, instructions, teaches, note, beats, **extra):
    t = {"id": id, "title": title, "stepType": stepType, "stageType": "teach", "track": "core", "estimatedMinutes": minutes,
         "conceptIds": concepts, "instructions": instructions}
    if teaches:
        t["teacherKey"] = {"teaches": teaches}
    t["teacherNote"] = note
    t.update(extra)
    t["theory"] = {"title": title, "body": "", "beats": beats}
    t["revision"] = REV
    return t


def block(type, **kw):
    return {"type": type, **kw}


def chain(types):
    """blocks stacked one under the next: the first is the top"""
    out = None
    for t in reversed(types):
        out = block(t, **({"next": {"block": out}} if out else {}))
    return out


# The Sorting Yard program (docs/ai-studio/g1-2/ttm-l6-build.md): the child's Lesson 3 program plus ONE block.
#   when flag: repeat 3 { 🤖 ask, 🧺 put, 📊 tally it ✓ or ✗ }
# The tally marks the drawing that was just put with ✓ (the answer is its true name) or ✗. No scoreboard.
def yard_flag(inner, times=3):
    return block("event_when_flag_clicked", x=40, y=40, next={"block": block(
        "controls_repeat_ext",
        inputs={"TIMES": {"shadow": block("math_number", fields={"NUM": times})},
                "DO": {"block": chain(inner)}})})


def yard_program(inner):
    return {"blocks": {"languageVersion": 0, "blocks": [yard_flag(inner)]}}


L3_PROGRAM = ["yard_ask", "yard_put"]
TALLY_PROGRAM = ["yard_ask", "yard_put", "yard_tally"]
REQUIRE = ["controls_repeat_ext", "yard_tally"]
COUNT_IT_CONFIG = {"kind": "yard", "lesson": 6, "source": "l6-wrong-name", "parts": ["laps"], "requireBlockType": REQUIRE}
COUNT_AGAIN_CONFIG = {"kind": "yard", "lesson": 6, "source": "l6-wrong-name", "parts": ["laps"], "again": True, "carry": "count-it", "requireBlockType": REQUIRE}

tasks = [
    task("mislead", "Can one mislead it?", "intro", 4, ["learning-from-examples"],
         "Look, listen and say your idea.", None,
         "Four minutes. Today every child does the same acts on a practice picture AI that has one wrong name in it, so it works "
         "on any device. Ask: what is an example? (A drawing and its right name.) “Mislead” means lead the wrong way, like a "
         "trick. Slide 2 is a one-minute recall of Lesson 5, not a re-teach: did every drawing get better? (No.) Read the three "
         "ideas and children say each one back. “Wobbly” and “tally” are the only new words. Nothing is graded.",
         [
             story("find-out.jpg", "Today we find out if one example can mislead it.", "What if an example has the wrong name?",
                   "The four classmates hold up triangle drawings and look at the picture AI's TV, ready to find out"),
             slide("Remember Lesson 5", "We taught it the missing kind.", "Did every drawing get better?",
                   "Before: the same drawings as empty places; then Teach with the missing kind; then After: the same drawings again",
                   diagram="m8l6-last-time"),
             slide("Today we will learn", "Three ideas.", "Say each one with me!",
                   "Three numbered cards: wobbly is OK, a wrong name is not; it can't spot a wrong name, I can; a wrong name fools only some drawings",
                   diagram="m8l6-today"),
         ]),
    task("wobbly-or-wrong", "Wobbly or wrong?", "teach", 4, ["teaching-example", "useful-variation"],
         "Which example teaches it wrong? Point first.",
         "Check the name, not the neatness.",
         "Four minutes. Slide 1 is Lesson 2 in one line: a wrong name teaches it wrong. Slide 2: “wobbly” means a shaky, bumpy line, and it is "
         "only for drawings. All three circles are circles, so Circle fits each one. The board: A is wobbly and named Circle, B is neat "
         "and named Circle. Children point to the one that teaches it wrong first (B). If a child points to A because it is messy: is "
         "it a circle? Does it say Circle? Then the name fits. Wobbly is how the line looks. Wrong is about the name.",
         [
             slide("Remember Lesson 2", "A wrong name teaches it wrong.", "What would it learn from this example?",
                   "A dog photo with the name tag cat; the drawing is a dog, the name says cat",
                   diagram="m8l6-wrong-name"),
             slide("New word: wobbly", "Wobbly: a shaky, bumpy line.", "Are all three circles?",
                   "Three circles, a neat one, a wobbly one and a very wobbly one, each named Circle; drawings can look different and share one name",
                   diagram="m8l6-wobbly"),
             puzzle("m8l6-which-wrong"),
         ]),
    task("cant-spot", "Spot the wrong name", "teach", 3, ["teaching-example", "honest-record"],
         "One example has a wrong name. Find it.",
         "A person finds a wrong name. The AI never does.",
         "Three minutes. Ask: does the picture AI ever say “that name looks wrong”? (No!) It just uses the names it was given. You can "
         "look at a drawing and its name and see they don't agree: it can't. The board shows the practice picture AI's seven examples; "
         "children point to the drawing, then the name, and tap the one that doesn't agree. If a child says “the app told me Look "
         "again in Lesson 2”: that was the app helping while they made examples; the picture AI never checks its names. Testing "
         "never teaches it. It isn't silly and it isn't lying: it only has the names people gave it.",
         [
             slide("It can’t spot a wrong name. I can.", "It never says “that name looks wrong”. It just uses it.", "Does the picture AI ever say “that name looks wrong”?",
                   "A triangle named Circle, the picture AI's TV using the name Circle, and a thumbs down: I can see it does not fit",
                   diagram="m8l6-cant-spot"),
             puzzle("m8l6-find-it"),
         ]),
    task("which-flip", "Which will flip?", "practice", 6, ["predict-then-run", "guess-then-check"],
         "Guess first. Which new triangles will it flip to Circle?",
         "A wrong name flips some drawings, not all.",
         "Six minutes. Predict BEFORE anything runs. Each child shows which of the three new triangles they think will say Circle, or a fist "
         "for none; “none” is a real guess. Ask one or two: why that one? Take any real reason and do not hint at “most alike” yet. Then "
         "the board runs all three on the practice picture AI with the wrong name still in it. “Flip” is a plain word for “it says the "
         "wrong name now”. Only some flip. If a child says “they all look like it”: to us they do; it compares in its own way, so we test "
         "instead of guess. If a prediction was wrong: a guess is something we check.",
         [
             slide("Remember Lesson 3", "It says the name of the most alike example.", "Whose name does it say?",
                   "A new drawing, the picture AI's examples with the most alike one lit, and it says that example's name",
                   diagram="m8l6-most-alike"),
         ], **studio("m8l6-predict-flip")),
    task("be-the-ai", "Paper: be the AI", "unplugged", 4, ["learning-from-examples", "predict-then-run"],
         "Play on the call. Point to the most alike card. Say its name.",
         "It flips when the wrong example is most alike.",
         "Four minutes, paper only, on the call. You hold up three example cards, one of them a triangle named Circle, and show a new "
         "drawing. Children point to the card most alike to it and say that card's name. Run it with two or three new drawings, one "
         "of them most alike to the Circle card. After the run, say once: it flips when the wrong example is its most alike one. "
         "Do not chant it. Ask: does one wrong name break the whole picture AI? (No. It only reaches some drawings.) Nothing is saved by the app.",
         [
             slide("How to play", "Point to the most alike card. Say its name.", "Which card is most alike?",
                   "Four steps: hold up three example cards, one a triangle named Circle; show a new drawing; point to the most alike card; say its name",
                   diagram="m8l6-paper-game"),
             slide("Why did only some flip?", "It flips when the wrong example is its most alike one.", "Which drawing flipped? Which did not?",
                   "Two real runs: the new triangle whose most alike example is the wrong one says Circle; another new triangle, most alike to a right example, says Triangle",
                   diagram="m8l6-reach"),
         ],
         handsOnOffScreen={"leaves": "per class, three paper example cards, one a triangle named Circle, and a new drawing whose most alike card the children point to and name"}),
    task("checkpoint-1", "Checkpoint 1", "checkpoint", 3, ["teaching-example", "honest-record"],
         "Answer 3 questions.", "Wobbly is fine; a person finds the wrong name.",
         "Three minutes. Read each question aloud; a tap answers it. Question 1: wobbly is how the line looks; the name is what it "
         "learns. Question 2: it never notices, and testing never teaches it. Question 3: not every drawing, only drawings most alike to the wrong example.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "3 Questions"}},
             question("teaching-example", "apply", "A wobbly circle is named Circle. Is it a good example?",
                      "Yes. Wobbly is how the line looks. The name fits.",
                      [("Yes, the name fits", "Right. Wobbly is how the line looks; the name is what it learns."),
                       ("No, it is too wobbly", "Wobbly is how the line looks. Is it a circle? Then Circle fits."),
                       ("Only if I draw it neater", "Neater is not needed. The name fits.")]),
             question("honest-record", "reason", "One example has a wrong name. Will the picture AI notice?",
                      "No. A person finds it.",
                      [("No, a person finds it", "Right. It never notices. We do."),
                       ("Yes, it will tell me", "It never says “that name looks wrong”. It just uses it."),
                       ("Yes, if I test it a lot", "Testing never teaches it. Only a person fixes the name.")]),
             question("useful-variation", "apply", "A triangle example is named Circle. Will every new triangle get Circle?",
                      "No. Only drawings most alike to it.",
                      [("No, not every one", "Right. Only the ones most alike to that example."),
                       ("Yes, every triangle", "Not every one. Some are most alike to a right example."),
                       ("Yes, every drawing", "Not every drawing. Only the ones most alike to it.")]),
         ]),
    task("count-it", "Code: count it", "practice", 5, [],
         "Add a tally to your program. Then press ▶.",
         "A tally counts right and wrong for us.",
         "Five minutes. Their repeat program from Lesson 3 is on the canvas: ask, then put, three times. They add 📊 tally it ✓ or ✗ "
         "inside the repeat, under 🧺 put, so there is a drawing to mark. The tally is new today. It does not fix anything: it only counts. "
         "Each card gets a ✓ (its answer is its true name) or a ✗. Before the fix: 2 right, 1 wrong. If the 📊 is below the repeat, only the last "
         "drawing is marked. If it is above 🧺 put, there is no card to mark yet. A tally is not a score to win. Nothing is saved to the picture AI; your panel shows what their program did.",
         [
             {"type": "concept", "say": "A program can count for us.",
              "imageDescription": "The real blocks: when green flag clicked, repeat 3 times with ask the picture AI, put it in its row, and tally it inside",
              "explainer": {"term": "A tally",
                            "text": "A tally counts.\nIt marks each drawing ✓ or ✗.",
                            "blocks": yard_program(TALLY_PROGRAM)}},
         ], stageType="yard", stageConfig=COUNT_IT_CONFIG, toolbox="yard-l6",
         starterBlocks=yard_program(L3_PROGRAM),
         solutionBlocks=yard_program(TALLY_PROGRAM),
         intendedSolution="Inside 🔁 repeat 3, under 🧺 put it in its row, add 📊 tally it ✓ or ✗.",
         success="Every drawing has a ✓ or a ✗: 2 right, 1 wrong.",
         hints=["From 📊 Tally, drag 📊 tally it ✓ or ✗ into your repeat.",
                "Put it under 🧺 put it in its row, so there is a drawing to mark.",
                "Press ▶. Count the ✗."]),
    task("fix-it", "Find it. Fix it.", "practice", 6, ["teaching-example", "guess-then-check"],
         "Fix the name. Then press Teach again.",
         "Fix the name, keep the drawing, Teach again.",
         "Six minutes. Three moves, in this order. One: fix the NAME. The drawing was fine, only the name was wrong (Lesson 2: cross out "
         "the name, write the right one, keep the drawing). Two: press Teach again; it is not fixed for the picture AI until you do "
         "(Lesson 3). Three: the board runs the same three drawings again (Lesson 5). Watch the one that flipped. Only after they "
         "have done it, say the chant: find it, fix the name, teach again. If a child says “I'll rub out the drawing and draw it again”: "
         "the drawing was fine; fix the name. If a child says fixed means every answer is right now: changed is not always better, we check each one.",
         [
             story("fix-name.jpg", "Now we fix it, on screen.", "Which part do we fix?",
                   "A girl holds her triangle card with a red triangle sticker she just put on; the old circle sticker lies peeled off on the table beside the picture AI's TV"),
         ], **studio("m8l6-fix-name")),
    task("count-again", "Code: count it again", "practice", 4, [],
         "Same program. Run it again. Press ▶.",
         "Same drawings, same program: now 3 of 3.",
         "Four minutes. They fixed the name and pressed Teach in the Lab; now the same program, with their own blocks, runs on the same "
         "three drawings. It should be 3 right. Ask: what changed between the two tallies? (We fixed the name and pressed Teach.) Did "
         "the tally fix it? (No. A person fixed the name. The tally only counts.) 3 of 3 is on THESE three drawings: we have not tried "
         "every drawing. If the card says Not fixed yet, the name is not fixed and taught in the Lab. Nothing is saved to the picture AI; your panel shows what their program did.",
         [
             slide("Find it. Fix the name. Teach again.", "Now we say it, after doing it.", "Which part did we fix?",
                   "Three steps: fix the name and keep the drawing; Teach again, then it changes; test the same drawings",
                   diagram="m8l6-find-fix"),
             {"type": "concept", "say": "Same drawings. Same program.",
              "imageDescription": "The same real blocks as before: ask, put and tally inside repeat 3",
              "explainer": {"term": "Same program",
                            "text": "Same program. Run it again.\nSame drawings, only its examples changed.",
                            "blocks": yard_program(TALLY_PROGRAM)}},
         ], stageType="yard", stageConfig=COUNT_AGAIN_CONFIG, toolbox="yard-l6",
         starterBlocks=yard_program(TALLY_PROGRAM),
         solutionBlocks=yard_program(TALLY_PROGRAM),
         intendedSolution="Keep the same program: 🔁 repeat 3 with 🤖 ask, 🧺 put and 📊 tally inside. Press ▶ after the fix.",
         success="3 right! Before the fix: 2.",
         hints=["Did you fix the name and press 📚 Teach in 🔧 Lab?",
                "Keep your program the same: ask, put, tally inside repeat 3.",
                "Press ▶. Count the ✗. There should be none."]),
    task("still-flips", "It still says Circle", "debug", 4, ["honest-record", "teaching-example"],
         "A classmate tried to fix it. What is still wrong?",
         "Neat drawing, same wrong name: still fooled.",
         "Four minutes. A classmate fixed it by redrawing the triangle neater, but the name is still Circle, and they taught again. It still "
         "says Circle for the same new triangle. Children point to the part that is still wrong, then tap it: the name. A neater drawing is "
         "a different drawing with the same wrong name, so it still fools the drawings most alike to it. If a child says “Teach is "
         "wrong”: they did press Teach; Teach only uses the names it is given. Listen for: “Fix the name, then Teach again.”",
         [
             story("still-circle.jpg", "Oh no! It still says Circle!", "What do you think happened?",
                   "A worried boy in a striped sweater holds up a neat blue triangle drawing; the picture AI's TV beside him shows a red circle"),
             puzzle("m8l6-what-went-wrong"),
         ]),
    task("final-check", "Checkpoint 2", "checkpoint", 4, ["honest-record", "teaching-example"],
         "Answer 5 questions.", "One wrong name reaches only drawings most alike to it.",
         "Four minutes. Read each question aloud; a tap answers it. Question 2 is the real mix-up: the name is Circle but the drawing is a "
         "triangle, so it reaches triangles like it, not circles. Question 3: point to the part that changes, the name. Question 5 is an act: "
         "read the tally, count the crosses, not the ticks.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "5 Questions"}},
             question("teaching-example", "apply", "Which example teaches it wrong?",
                      "The neat triangle named Circle.",
                      [("Neat triangle, named Circle", "Right. The name does not fit the drawing."),
                       ("Wobbly circle, named Circle", "Wobbly is fine. The name fits."),
                       ("Wobbly triangle, named Triangle", "Wobbly is fine. The name fits.")]),
             question("useful-variation", "reason", "A triangle is named Circle. Which drawings could it fool?",
                      "Triangles like it.",
                      [("Triangles like it", "Right. Drawings most alike to it can get the wrong name."),
                       ("Every drawing", "Not every drawing. Only the ones most alike to it."),
                       ("Only circles", "A circle would get Circle anyway, which fits. It fools triangles like it.")]),
             question("teaching-example", "apply", "A triangle is named Circle. Point to the part I fix.",
                      "The name.",
                      [("The name", "Right. The drawing was fine. Only the name was wrong."),
                       ("The drawing", "The drawing was fine. Is it a triangle? Yes. The name was wrong."),
                       ("Both", "The drawing was fine. Only the name was wrong.")]),
             question("guess-then-check", "apply", "After Teach, what do I run to see what changed?",
                      "The drawings I tried before.",
                      [("The drawings I tried before", "Yes! The same drawings, before and after, show what changed."),
                       ("Brand-new drawings", "They never ran before, so we can't see what changed."),
                       ("Nothing: fixed means right", "We don't know until we test the same drawings.")]),
             question("honest-record", "apply", "Look at the tally. How many are wrong?",
                      "1 wrong: one ✗.",
                      [("1 wrong", "Right. One ✗, so one drawing is still wrong."),
                       ("2 wrong", "Count the ✗, not the ✓."),
                       ("3 wrong", "That is the total, not the wrong ones.")]),
         ]),
    task("you-did-it", "You did it!", "celebrate", 3, ["honest-record", "teaching-example"],
         "You found the wrong name, fixed it, and checked!", None,
         "Three minutes. Cheer first. Before the fix: 2 right. After the fix: 3 right. Then read each big idea and the class says it back. "
         "Check each child: they point to the example whose drawing and name do not agree, and say which drawings it flipped and why: the "
         "drawings most alike to it. Note any child who waited for you to say it. If many still say wobbly is bad, start Lesson 7 with "
         "A and B from the wobbly slide again. The last picture opens Lesson 7: what about things it was never taught? Take guesses. Don't answer it today.",
         [
             story("we-fixed-it.jpg", "Before the fix: 2 right. After the fix: 3 right! 🎉", "You found the wrong name, fixed it, and checked.",
                   "The four classmates cheer with their arms up around the picture AI's TV, which shows a red triangle", kind="celebrate"),
             {"type": "recap", "say": "Say them with me!", "imageDescription": "The big ideas of Lesson 6",
              "explainer": {"term": "The big ideas ⭐", "text": "Everything you learned today:", "layout": "stack", "diagram": "m8l6-big-ideas"}},
             story("next-star.jpg", "Next: what about things it was never taught? ⭐", "What will it say for a drawing of a star?",
                   "A girl with a ponytail holds up a card with a yellow star on it in front of the picture AI's TV, which shows a question mark; the three classmates look puzzled", kind="cliffhanger"),
         ]),
]


lesson = {
    "id": ID,
    "thumbnail": f"{ART}/mislead.jpg",
    "title": "Lesson 6 · Can an Example Mislead It?",
    "subtitle": "Find the example with the wrong name, see which drawings it flips, fix the name, and Teach again.",
    "ageBand": "1-2",
    "estimatedMinutes": sum(t["estimatedMinutes"] for t in tasks),
    "stage": "doodle",
    "sidebarMode": "stepFocus",
    "focusMode": True,
    "railCollapsible": True,
    "railStartsCollapsed": True,
    "railTeacherBrief": True,
    "celebrations": True,
    "strictOrder": True,
    "quizLook": "play",
    # no `mentor`: a live teacher leads the class. Concy stays in LabChat.
    # Lessons 6-10 ship to production TOGETHER: until the L6-L10 release this lesson is teacher-preview only.
    "status": "teacher-preview",
    "badge": "Name Checker",
    "outcomes": {
        "skills": ["Check the name, not the neatness", "Find a wrong name", "Fix the name and Teach again"],
        "concepts": ["Wobbly is OK. A wrong name is not.", "It can't spot a wrong name. I can.", "A wrong name fools only some drawings"],
        "tools": ["My picture AI"],
    },
    "tasks": tasks,
}


# The rail's teacher brief (railTeacherBrief): the lesson's "before class" line; per step a short teaches line (~10 words) and
# two points (do · watch); per slide one line, at most 70 characters, for what the teacher does with THAT slide (never a repeat
# of its "say"). One check for every child, plus the reason: no grade-specific notes.
TEACHER_BRIEF = {
    "steps": {
        "mislead": {
            "points": [
                "Today every child does the same acts on a practice picture AI.",
                "“Wobbly” and “tally” are the only new words."
            ],
            "slides": [
                "Ask: what is an example? (A drawing and its right name.)",
                "One minute. Not every drawing got better.",
                "Read the ideas. Children say each one back."
            ]
        },
        "wobbly-or-wrong": {
            "points": [
                "Point first, then tap. A is wobbly. B has the wrong name.",
                "Pointing at A because it is messy? Is it a circle? Then Circle fits."
            ],
            "slides": [
                "One line from Lesson 2. Don't re-teach it.",
                "Say “wobbly” with the class. Is Circle right for all three?",
                "Everyone points first. Name, not neatness."
            ],
            "teaches": "Check the name, not the neatness."
        },
        "cant-spot": {
            "points": [
                "Ask: does it ever say “that name looks wrong”? (No!)",
                "The app helped in Lesson 2. The picture AI never checks."
            ],
            "slides": [
                "It never notices. You can. Testing never teaches it.",
                "Point to the drawing, then the name. Tap the one that clashes."
            ],
            "teaches": "A person finds a wrong name. The AI never does."
        },
        "which-flip": {
            "points": [
                "Guesses first, before the run. “None” is a real guess.",
                "Don't hint at “most alike” yet. Take any real reason."
            ],
            "slides": [
                "One line from Lesson 3. Whose name does it say?"
            ],
            "teaches": "A wrong name flips some drawings, not all."
        },
        "be-the-ai": {
            "points": [
                "You hold the cards, one a triangle named Circle. They point.",
                "After the run, say it once. Don't chant it."
            ],
            "slides": [
                "Show three cards and a new drawing. They point, then say its name.",
                "Say it once, after the run. Does one wrong name break it? No."
            ],
            "teaches": "It flips when the wrong example is most alike."
        },
        "checkpoint-1": {
            "points": [
                "Read each question aloud.",
                "Question 3: not every one. Ask which ones: the most alike."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "Wobbly is how the line looks. The name is what it learns.",
                "A person finds it. Testing never teaches it.",
                "Only drawings most alike to the wrong example."
            ],
            "teaches": "Wobbly is fine; a person finds the wrong name."
        },
        "count-it": {
            "points": [
                "Their L3 program is there. 📊 goes inside the repeat, under 🧺 put.",
                "The tally only counts. It does not fix anything."
            ],
            "slides": [
                "Read the blocks from the top. Before the fix: 2 right, 1 wrong."
            ],
            "teaches": "A tally counts right and wrong for us."
        },
        "fix-it": {
            "points": [
                "Name first, then Teach again. The drawing stays.",
                "Say the chant only AFTER they have done it."
            ],
            "slides": [
                "Ask which part we fix. Then they do it on the board."
            ],
            "teaches": "Fix the name, keep the drawing, Teach again."
        },
        "count-again": {
            "points": [
                "Same program, same drawings. It should say 3 right.",
                "3 of 3 is these drawings only. We haven't tried every drawing."
            ],
            "slides": [
                "Say the chant now, after doing it. Children say it with you.",
                "Same blocks. Ask: what changed between the two tallies?"
            ],
            "teaches": "Same drawings, same program: now 3 of 3."
        },
        "still-flips": {
            "points": [
                "Point to the part that is still wrong, then tap.",
                "A neater drawing with the same name is still fooled."
            ],
            "slides": [
                "Take guesses first. Then point to the name and the drawing.",
                "One case. Teach was pressed. The name is the problem."
            ],
            "teaches": "Neat drawing, same wrong name: still fooled."
        },
        "final-check": {
            "points": [
                "Read each question aloud.",
                "Question 5: count the crosses, not the ticks."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "The neat triangle named Circle: the name does not fit.",
                "Triangles like it. Not circles: Circle fits them anyway.",
                "The name. The drawing was fine.",
                "The drawings we tried before. Same drawings.",
                "One cross, so one is still wrong."
            ],
            "teaches": "One wrong name reaches only drawings most alike to it."
        },
        "you-did-it": {
            "points": [
                "Each child points to the clashing example and says what it flipped.",
                "Listen for: “drawings most alike to it”."
            ],
            "slides": [
                "Cheer first. Before 2 right, after 3 right.",
                "Read each big idea. The class says it back.",
                "Take guesses. Don't answer it: that is Lesson 7."
            ]
        }
    }
}
for t in lesson["tasks"]:
    s = TEACHER_BRIEF["steps"][t["id"]]
    beats = (t.get("theory") or {}).get("beats", [])
    assert len(beats) == len(s["slides"]), (t["id"], "one note per slide", len(beats), len(s["slides"]))
    for b, note in zip(beats, s["slides"]):
        assert len(note) <= 70, (t["id"], note, len(note))
        b["teacherNote"] = note
    t["teacherPoints"] = s["points"]
    if s.get("teaches"):
        assert len(s["teaches"].split()) <= 12, (t["id"], s["teaches"])
        t["teacherKey"]["teaches"] = s["teaches"]

out = os.path.join(os.path.dirname(__file__), "..", "client", "src", "data", "projects", f"{ID}.json")
# the checkpoint pictures (one source for Lessons 1-6): scripts/ttm_quiz_pictures.py
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ttm_quiz_pictures import apply as quiz_pictures
quiz_pictures(lesson)
with open(out, "w") as f:
    json.dump(lesson, f, indent=1, ensure_ascii=False)
    f.write("\n")
print("wrote", out, len(tasks), "steps", lesson["estimatedMinutes"], "min")
