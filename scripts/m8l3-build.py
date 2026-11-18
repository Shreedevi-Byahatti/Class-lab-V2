"""Builds client/src/data/projects/doodle-l3-how-it-answers.json: Teach the Machine Lesson 3,
"How Does It Answer?".

Source of truth for the teaching: docs/ai-studio/g1-2/teach-the-machine-decks/lesson-03 (the
learning-only deck, critiqued and final). One chain, three links, plus one habit:
  1. It finds the most alike example and says its name.
  2. So a taught drawing gives back the name we gave it (right or wrong).
  3. So a fair test is a new drawing. Testing does not teach it; only Teach does.
  Habit: I thought (before) · it said · I checked.
Built like Lessons 1 and 2 (scripts/m8l1-build.py, m8l2-build.py): the same story, slide and
ActivityFrame patterns, the Tiny 3-slide ending.

The child's OWN picture AI comes from the Lesson 2 ledger (lib/doodle/m8l3Activities
myPictureAI); with none on this device, the practice picture AI, said on screen. Every answer
shown is the real model (pinned by m8l3Activities.test.ts). Nothing here shows a drawing it gets
wrong because it is turned, moved or bigger: finding those is Lesson 4.
Run: python3 scripts/m8l3-build.py
"""
import json, os

ART = "/tiny/doodle/m8l3"
ID = "doodle-l3-how-it-answers"
REV = "doodle-l3-how-it-answers-2026-11"


def puzzle(interaction):
    """A hands-on turn in ActivityFrame (components/concepts/DoodleM8L3Activities)."""
    return {"type": "example", "activityLayout": True, "interaction": interaction}


def studio(interaction):
    """A step that is ALL puzzle plays its board in Studio (Suneet 2026-11-12); its LabConcepts beats are only
    the story before it, and "Let's try!" opens the board (lib/blockly/stages/DoodleStudioActivity)."""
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


# the Sorting Yard program (Release B, docs/ai-studio/g1-2/ttm-coding-yard.md): flag, then repeat 3 { ask, put }.
# The teaching slide and the teacher key use these REAL blocks (blocks-yard.ts + the standard flag and loop).
def yard_program(times):
    return {"blocks": {"languageVersion": 0, "blocks": [block("event_when_flag_clicked", x=40, y=40, next={"block": block(
        "controls_repeat_ext",
        inputs={"TIMES": {"shadow": block("math_number", fields={"NUM": times})},
                "DO": {"block": block("yard_ask", next={"block": block("yard_put")})}})})]}}


YARD_CONFIG = {"kind": "yard", "lesson": 3, "source": "l3-my-tests", "parts": ["laps"], "requireBlockType": ["controls_repeat_ext"]}

tasks = [
    task("my-picture-ai", "My picture AI", "intro", 4, ["learning-from-examples"],
         "Look, listen and say your idea.", None,
         "Four minutes. Before class: every child needs paper and a crayon (step 7), and each child opens this lesson on "
         "the device where they made their picture AI in Lesson 2. The second slide then shows their OWN four examples. If "
         "it says practice picture AI, that child tests the practice one today: say so out loud (“Today you test a "
         "practice picture AI, not yours”). Ask: what did Teach do? (It made my picture AI from my examples.) Today’s "
         "question: what does it DO with a new drawing? Read the three links; say the “so” loudly. Nothing is graded.",
         [
             story("my-examples.jpg", "My picture AI learned from my examples.", "What did we press to make it?",
                   "A girl at her desk points proudly at her four crayon examples, two circles and two triangles, each with a tag, beside her own picture AI"),
             slide("Last time", "Each example: a drawing and its right name.", "Point to your examples.",
                   "The child's own four examples from Lesson 2, then Teach, then my picture AI (or the practice picture AI's six examples, if this device has none)",
                   diagram="m8l3-last-time"),
             slide("Today we will learn", "One idea, one link at a time.", "Say the “so” with me!",
                   "Three linked cards: it finds the most alike example and says its name; so a taught drawing gives back the name we gave it; so a fair test is a new drawing. And the new habit: I thought, it said, I checked",
                   diagram="m8l3-today"),
         ]),
    task("how-it-answers", "How it answers", "teach", 4, ["learning-from-examples"],
         "Watch it compare. Then say how it answers.",
         "A picture AI compares a new drawing with every example and says the name of the most alike one.",
         "Four minutes. Slide 1: point to the new drawing, then sweep your finger across EVERY example: “This one? This "
         "one?” It does not skip any. The board: "
         "each example lights up in turn, then the most alike one gets a star and it says that name. Chorus twice: “It "
         "finds the most alike example. It says its name.” Most alike TO THE AI: sometimes not the one you would pick "
         "(told today, shown in Lesson 4). Don't ask “which one would you pick?”: two can be almost equally alike.",
         [
             slide("It compares with every example", "How alike is the new drawing to each one?", "Does it skip any examples?",
                   "A new drawing, an arrow, and the practice picture AI's six examples, each asking alike?", diagram="m8l3-compares"),
             puzzle("m8l3-compare"),
             slide("It says the name of the most alike one", "Most alike to the AI. Maybe not the one you would pick.", "Say it with me: it finds the most alike example. It says its name.",
                   "The new drawing, the six examples with the most alike one starred, and the picture AI saying that example's name", diagram="m8l3-most-alike"),
         ]),
    task("it-finds-itself", "It finds itself", "teach", 4, ["learning-from-examples", "teaching-example"],
         "Test one of the examples. What comes back?",
         "A drawing it was taught finds itself, so it gives back the name it was taught, right or wrong; testing does not teach it.",
         "Four minutes. The board: each child drags one of THEIR OWN examples into their own picture AI. It finds the very same "
         "drawing (“Same one!”): nothing is more alike than the same drawing, so it says the name they gave it. Then count "
         "its examples: still four. Testing does not teach it, only Teach does. Slide 2: what if the name was WRONG when we "
         "taught it? It comes back wrong. That's why we checked every name in Lesson 2. NEVER redraw one of their examples "
         "to show this: a redrawn copy is a new drawing.",
         [
             puzzle("m8l3-finds-itself"),
             slide("Right name or wrong name", "We taught a triangle the name Circle. Then we test that same drawing.", "What will come back?",
                   "A triangle taught with the wrong name Circle; the same drawing tested; the picture AI says Circle",
                   diagram="m8l3-wrong-comes-back",
                   reveal={"label": "What comes back?", "text": "Circle. It gives back the name we gave it, even a wrong one."}),
         ]),
    task("checkpoint-1", "Checkpoint 1", "checkpoint", 3, ["learning-from-examples"],
         "Answer 3 questions.", "It finds the most alike example and says its name; a taught drawing gives back the name we gave it.",
         "Three minutes. Read each question aloud; a tap answers it. Question 1’s trap is the real mix-up “it sees what "
         "the drawing really is”.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "3 Questions"}},
             question("learning-from-examples", "apply", "A new drawing comes in. How does the picture AI pick a name?",
                      "It finds the most alike example and says its name.",
                      [("It finds the most alike example", "Yes! Then it says that example's name."),
                       ("It sees what the drawing really is", "It only compares with its examples."),
                       ("It picks a name it likes", "It says the name of the most alike example.")]),
             question("learning-from-examples", "apply", "Its examples are named Circle and Triangle. Could it ever say Star?",
                      "Never. Its answer is always the name of one of its examples.",
                      [("Never", "Right. It only has its examples' names."),
                       ("Yes, if the drawing is a star", "It has no example named Star. It can't say it."),
                       ("Yes, if it tries hard", "Its answer is always one of its examples' names.")]),
             question("teaching-example", "reason", "We taught a drawing the WRONG name. We test that same drawing. What comes back?",
                      "The wrong name. It finds itself and gives back the name we gave it.",
                      [("The wrong name", "Yes. It gives back the name we gave it."),
                       ("The right name", "It doesn't know the right name. It finds the same drawing."),
                       ("No name", "It always says a name: the one we gave that drawing.")]),
         ]),
    task("a-fair-test", "A fair test", "teach", 4, ["guess-then-check"],
         "Sort the drawings. Which ones make a fair test?",
         "Testing a drawing it was taught tells us nothing new; a fair test is a new drawing.",
         "Four minutes. Slide 1: children point to a side BEFORE you reveal. A taught drawing is like a test where I show you the answer first. The sort: each drawing goes into Taught with or New to try. A and D are its own examples (taught). B and C are new drawings, so they are the fair tests. Chant: “A fair test is a new drawing.” Ask why, and listen for: “It finds the most alike example and says its name, so I test with a new drawing.”",
         [
             slide("Which one is a fair test?", "Point to the fair test!", "Point first. Then we check.",
                   "Two cards: a taught drawing (it finds the same one, not fair) and a new drawing (no example is the same, fair)",
                   diagram="m8l3-fair-or-not", reveal={"label": "Let’s check", "text": "The new drawing! With a taught drawing, we already know its answer."}),
             puzzle("m8l3-fair-sort"),
             slide("A fair test is a new drawing", "Say it with me, twice!", "A fair test is a new drawing.",
                   "Two cards: a fair test is a new drawing, not one of its examples; testing does not teach it, only Teach does",
                   diagram="m8l3-fair-chant"),
         ]),
    task("our-habit", "Our testing habit", "practice", 5, ["guess-then-check"],
         "Think first. Then ask it. Then check.",
         "Every test keeps three things apart: what I thought (before), what it said, and what I checked.",
         "Five minutes. Slide 1: the three boxes. Ask why we say our thought BEFORE it answers: so the answer doesn't change our mind. Then the board, twice, together: the class shows their thought with hand shapes before anyone taps (3, 2, 1, show!), then you ask it, then everyone checks the drawing. Round 2 is a triangle with soft corners: many will think Circle, and it says Triangle. Keep the thought; the drawing decides (count the corners). End on the board's last screen: say it together, I thought, it said, I checked.",
         [
             slide("Our testing habit, from now on", "Three things. Keep them apart.", "Why do we say our thought BEFORE it answers?",
                   "Three numbered boxes: what I thought (before it answers), what it said, what I checked (does its answer fit?)",
                   diagram="m8l3-habit"),
             puzzle("m8l3-habit"),
         ], quietWin=True),
    task("paper-picture-ai", "Paper picture AI", "unplugged", 5, ["learning-from-examples", "guess-then-check"],
         "Play with a partner. One of you is the picture AI.",
         "A person can do what the picture AI does: find the most alike example and say its name.",
         "Five minutes, paper only. You are the picture AI: before class, draw four paper examples (two circles, two triangles) with their names, and hold them where the camera sees them. Each child draws a NEW drawing on paper and shows their thought with a hand shape (arms round for Circle, a finger triangle for Triangle, a flat hand for not sure). You point to your MOST ALIKE example and say its name, nothing else. The child checks with a hand sign. Run it with 2 or 3 children's drawings while the class watches. Nothing is saved by the app.",
         [
             slide("Paper game: your teacher is the picture AI", "Here is how to play.", "Get paper and something to draw with!",
                   "Four numbered steps: you are the picture AI, lay out your examples; your partner draws a new drawing and shows their thought; find your most alike example and say its name; your partner checks",
                   diagram="m8l3-paper-ai"),
         ],
         handsOnOffScreen={"leaves": "four paper examples per pair, one new drawing per round, the most alike example pointed to and named, then checked with a hand sign"}),
    task("is-it-perfect", "Is it really perfect?", "debug", 4, ["guess-then-check"],
         "Look at each test. Was it fair?",
         "Testing its own examples is no test; count only the fair tests, the new drawings.",
         "Four minutes. A friend says “My picture AI is perfect! 3 right!” Two of the three tests were its own examples "
         "(it found itself), so only ONE was a fair test. The board shows the three tests in a row first. Then one test at a time beside its examples: is it one of them? The row comes back marked, and the child counts the fair ones. Ask: "
         "“What would you do to really know?” (Test with more new drawings.)",
         [
             story("perfect.jpg", "“My picture AI is perfect!”", "Is it? Let’s look at the tests.",
                   "A boy grins with his arms crossed beside his picture AI and three tagged drawings; a girl beside him raises one eyebrow, not convinced"),
         ], **studio("m8l3-friend")),
    task("test-my-ai", "Test my picture AI", "practice", 6, ["guess-then-check"],
         "Draw a new drawing. Think. Ask. Check. Do it twice.",
         "A fair test of my own picture AI: a new drawing, my thought first, its answer, then my check.",
         "Six minutes. Each child tests THEIR OWN picture AI twice, with new drawings, using the habit. Their thought "
         "comes first and stays. Their checks are saved for Lesson 4. If it says something that does not fit: they "
         "decide the right name, and that does NOT change the picture AI (only new examples and Teach do). Don't explain "
         "why it got one wrong (Lesson 4). With the practice picture AI, nothing is saved.",
         [
             story("fresh-drawing.jpg", "My turn: a brand-new drawing!", "Is it a fair test?",
                   "A boy in a beanie draws a new circle with a crayon at his desk, beside his own picture AI"),
         ], **studio("m8l3-test-mine")),
    task("code-repeat", "Code: repeat", "practice", 5, [],
         "Make it sort all 3 drawings. Then press ▶.",
         "Repeat does the same blocks again. The number says how many times.",
         "Five minutes. Slide: point at the blocks inside 🔁 repeat 3 and say them. Then BlockLab: each child builds the "
         "program and presses ▶. The tray holds their own test drawings; their picture AI answers each one and the "
         "drawing drops into that row. A wrong row is its real answer, not a bug. The block starts at repeat 2: the "
         "pill says to change it to 3. Don't tell them the number first. Nothing is saved to the picture AI; your panel shows what their program did.",
         [
             {"type": "concept", "say": "Do we build ask and put three times? No! One repeat does it 3 times.",
              "imageDescription": "The real blocks: when green flag clicked, then repeat 3 times holding ask the picture AI and put it in its row",
              "explainer": {"term": "Repeat: do it again",
                            "text": "One 🔁 repeat holds the blocks and does them 3 times.\nRound 1: 🤖 🧺   Round 2: 🤖 🧺   Round 3: 🤖 🧺",
                            "blocks": yard_program(3)}},
         ], stageType="yard", stageConfig=YARD_CONFIG, toolbox="yard-l3",
         starterBlocks={"blocks": {"languageVersion": 0, "blocks": [block("event_when_flag_clicked", x=40, y=40)]}},
         solutionBlocks=yard_program(3),
         intendedSolution="Under the flag: 🔁 repeat 3, and inside it 🤖 ask the picture AI, then 🧺 put it in its row.",
         success="All 3 drawings sorted into their rows, with one repeat.",
         hints=["Snap 🔁 repeat under the flag. Set it to 3.",
                "Inside repeat: 🤖 ask the picture AI, then 🧺 put it in its row.",
                "Count the drawings in the tray. Then press ▶."]),
    task("final-check", "Checkpoint 2", "checkpoint", 4, ["learning-from-examples", "guess-then-check"],
         "Answer 5 questions.", "It answers with the most alike example's name, a fair test is a new drawing, and testing does not teach it.",
         "Four minutes. Read each question aloud; a tap answers it. Question 4 is the real mix-up (“it learns every time I "
         "test it”): a wrong first answer is worth a quick re-look at the it-finds-itself step.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "5 Questions"}},
             question("guess-then-check", "apply", "I want to find out how it does on drawings it never saw. What do I test?",
                      "A new drawing. That is a fair test.",
                      [("A new drawing", "Yes! A fair test is a new drawing."),
                       ("One of its examples", "It finds itself. That tells us nothing new."),
                       ("The drawings it learned from", "Those are its examples. It finds itself, so we learn nothing new.")]),
             question("guess-then-check", "apply", "This drawing looks a lot like one of its examples, but it is new. Fair test?",
                      "Yes. It is a new drawing, so it is a fair test.",
                      [("Yes, it is new", "Right. New is new, even if it looks alike."),
                       ("No, it looks the same", "Look closely. It is a different drawing, so it is a fair test."),
                       ("No, a fair test must look different", "A new drawing is a fair test, even if it looks alike.")]),
             question("guess-then-check", "apply", "When do I say what I think it will say?",
                      "Before it answers. So its answer can't change my mind.",
                      [("Before it answers", "Yes! Your thought comes first."),
                       ("After it answers", "Then its answer could change your mind. Think first."),
                       ("Never", "Saying your thought first is the habit.")]),
             question("learning-from-examples", "reason", "I test my picture AI ten times. How many examples does it have now?",
                      "The same. Testing does not teach it. Only Teach does.",
                      [("The same as before", "Right. Testing is asking, not teaching."),
                       ("Ten more", "Testing doesn't add examples. Only Teach changes it."),
                       ("None", "It keeps all its examples. Testing doesn't change them.")]),
             question("teaching-example", "reason", "It says Circle for my triangle. I say “It's a triangle!” Does that teach it?",
                      "No. Saying the right name does not change it. Only new examples and Teach do.",
                      [("No, it does not change", "Right. You decided, but it learned nothing new."),
                       ("Yes, now it knows", "Saying it doesn't teach it. Only examples and Teach do."),
                       ("Yes, if I say it loudly", "Saying it doesn't teach it, however loud!")]),
         ]),
    task("you-did-it", "You did it!", "celebrate", 3, ["learning-from-examples", "guess-then-check"],
         "You tested your picture AI fairly!", None,
         "Three minutes. Cheer first. Then read each big idea and the class says it back. Check each child: they sort one drawing as taught with or new to try, and show the habit for one new drawing. Then ask why a new drawing, and listen for: “It finds the most alike example and says its name, so I test with a new drawing.” The last picture opens Lesson 4: hunting for a new drawing that tricks it. Don't hint at what tricks it.",
         [
             story("fair-testers.jpg", "We are fair testers! 🎉", "You found out how it answers, and you tested it fairly.",
                   "The four classmates each hold up a new crayon circle drawing beside their own picture AI and give a thumbs up", kind="celebrate"),
             {"type": "recap", "say": "Say them with me!", "imageDescription": "The big ideas of Lesson 3",
              "explainer": {"term": "The big ideas ⭐", "text": "Everything you learned today:", "layout": "stack", "diagram": "m8l3-big-ideas"}},
             story("trick-it.jpg", "Next: can a new drawing trick it? 🕵️", "Before the Expo, we hunt for its mistakes. What new drawing could trick it?",
                   "A girl at her desk taps a crayon on her chin with a sly smile, a blank sheet of paper in front of her, her picture AI beside her",
                   kind="cliffhanger"),
         ]),
]


lesson = {
    "id": ID,
    "thumbnail": f"{ART}/how-does-it-choose.jpg",
    "title": "Lesson 3 · How Does It Answer?",
    "subtitle": "Find out how your picture AI picks a name, and how to test it fairly.",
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
    "status": "published",
    "badge": "Tester",
    "outcomes": {
        "skills": ["Test with a new drawing", "Say my thought before it answers", "Check its answer"],
        "concepts": ["It finds the most alike example and says its name", "A taught drawing gives back the name we gave it", "A fair test is a new drawing"],
        "tools": ["My picture AI"],
    },
    "tasks": tasks,
}







# The rail's teacher brief (railTeacherBrief), from a slide-by-slide teacher review (2026-11-13): the lesson's
# "before class" line; per step a short teaches line (~10 words) and two points (do · watch); per slide one
# line, at most 70 characters, for what the teacher does with THAT slide (never a repeat of its "say").
TEACHER_BRIEF = {
    "steps": {
        "my-picture-ai": {
            "points": [
                "Slide 2 shows each child’s own examples. Ask: what did Teach do?",
                "Shows “practice”? Say: “Today you test a practice one.” That’s fine."
            ],
            "slides": [
                "Ask: what did Teach do? It made my AI from my examples.",
                "Their OWN four examples, or the practice AI’s. Say which.",
                "Read each card. Stress the word “so” between them."
            ]
        },
        "how-it-answers": {
            "points": [
                "Sweep your finger over every example: “This one? This one?”",
                "Don’t ask “which would you pick?”: two can be close."
            ],
            "slides": [
                "Sweep your finger across EVERY example: “This one? This one?”",
                "Point along as each example lights up. Then read its answer.",
                "Most alike TO THE AI. Say it twice together."
            ],
            "teaches": "It compares with every example and says the most alike one’s name."
        },
        "it-finds-itself": {
            "points": [
                "After the test, count its examples: the same. Testing didn’t teach.",
                "Never redraw their example: a copy is a new drawing."
            ],
            "slides": [
                "Each child taps one of their examples. Count: same number as before.",
                "Guesses first. A wrong taught name comes back wrong."
            ],
            "teaches": "A taught drawing finds itself and gives back its taught name."
        },
        "checkpoint-1": {
            "points": [
                "Read each question aloud.",
                "Question 1: it doesn’t “see” the drawing. It finds the most alike."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "It finds the most alike example. It doesn’t “see” the drawing.",
                "Never: it can only say the names it was given.",
                "The wrong name: it gives back what we taught it."
            ],
            "teaches": "It says the most alike example’s name, even a wrong one."
        },
        "a-fair-test": {
            "points": [
                "Everyone points to a side before you reveal.",
                "A and D are its own examples. B and C are new drawings: fair tests."
            ],
            "slides": [
                "Everyone points to a side BEFORE you reveal.",
                "A and D are its own examples. B and C are new: fair tests.",
                "Chant it twice with the class."
            ],
            "teaches": "A fair test is a new drawing, not one it was taught."
        },
        "our-habit": {
            "points": [
                "Arms round = Circle, finger triangle = Triangle, flat hand = not sure.",
                "Thought first: 3, 2, 1, show! It may say another. Keep the thought."
            ],
            "slides": [
                "Take two answers. Then: so the answer doesn't change our mind.",
                "Round 2: soft corners. Count them. End: say it together."
            ],
            "teaches": "Every test: I thought, it said, I checked. Kept apart."
        },
        "paper-picture-ai": {
            "points": [
                "Show your 4 examples. Each child draws a NEW one and shows a thought.",
                "You are the AI: point to the most alike, say its name. 2-3 children."
            ],
            "slides": [
                "You are the picture AI. Run it with 2 or 3 children's drawings."
            ],
            "teaches": "On paper too, it finds the most alike example."
        },
        "is-it-perfect": {
            "points": [
                "Only 1 of 3 tests is fair: two were its own examples.",
                "Don’t tell. Ask: “What would you do to really know?”"
            ],
            "slides": [
                "Ask: is it perfect? Don’t tell yet. (Only 1 of 3 tests is fair.)"
            ],
            "teaches": "Only new drawings are fair tests. Count only those."
        },
        "test-my-ai": {
            "points": [
                "Two new drawings each. Their thought comes first and stays.",
                "Don’t explain why it got one wrong (Lesson 4)."
            ],
            "slides": [
                "Two new drawings each. Thought first, and it stays."
            ],
            "teaches": "Test my AI fairly: thought first, then its answer, then check."
        },
        "code-repeat": {
            "points": [
                "The slide shows the blocks. Say them: flag, repeat 3, ask, put.",
                "Starts at repeat 2. Let them find the 3. The pill helps."
            ],
            "slides": [
                "Point at the blocks inside repeat. Say: it runs 3 times."
            ],
            "teaches": "Repeat does the same blocks again. The number is how many."
        },
        "final-check": {
            "points": [
                "Read each question aloud.",
                "Wrong on question 4? Go back to step 3, It finds itself."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "A new drawing: one it never saw.",
                "Yes: it is new, even if it looks alike.",
                "Before it answers, so its answer can’t change your mind.",
                "The same: testing does not teach it.",
                "No: only new examples and Teach change it."
            ],
            "teaches": "It says the most alike name. Testing does not teach it."
        },
        "you-did-it": {
            "points": [
                "Check each child: taught or new? Then: I thought, it said, I checked.",
                "Ask why a new drawing. Listen for: “It finds the most alike.”"
            ],
            "slides": [
                "Cheer first. They are fair testers now.",
                "Read each big idea. The class says it back.",
                "Next: tricking it. Don’t hint at what tricks it."
            ]
        }
    }
}
for t in lesson["tasks"]:
    s = TEACHER_BRIEF["steps"][t["id"]]
    beats = (t.get("theory") or {}).get("beats", [])
    assert len(beats) == len(s["slides"]), (t["id"], "one note per slide")
    for b, note in zip(beats, s["slides"]):
        b["teacherNote"] = note
    t["teacherPoints"] = s["points"]
    if s.get("teaches"):
        t["teacherKey"]["teaches"] = s["teaches"]

out = os.path.join(os.path.dirname(__file__), "..", "client", "src", "data", "projects", f"{ID}.json")
# the checkpoint pictures (one source for Lessons 1-5): scripts/ttm_quiz_pictures.py
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ttm_quiz_pictures import apply as quiz_pictures
quiz_pictures(lesson)
with open(out, "w") as f:
    json.dump(lesson, f, indent=1, ensure_ascii=False)
    f.write("\n")
print("wrote", out, len(tasks), "steps", lesson["estimatedMinutes"], "min")
