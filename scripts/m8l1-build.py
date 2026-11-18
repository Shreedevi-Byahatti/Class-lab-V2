"""Builds client/src/data/projects/doodle-l1-meet-ai.json: Teach the Machine Lesson 1, "What Is AI?".

Source of truth for the teaching: docs/ai-studio/g1-2/teach-the-machine-decks/lesson-01 (the
learning-only deck, critiqued and final). Story: STORY-OUTLINE.md draft 2 (captions set the scene
and the goal; they never state an AI result). Activities (unplugged, debug, checkpoints) are a
FIRST DRAFT for Suneet's review; the activities pass has not been agreed yet.

Every picture-AI answer on screen is computed live from the real prepared model
(lib/doodle/liveMatch, doodle-l1-teacher, k = 1); no answer is typed into this file.
Run: python3 scripts/m8l1-build.py
"""
import json, os

ART = "/tiny/doodle/m8l1"
ID = "doodle-l1-meet-ai"
REV = "doodle-l1-meet-ai-2026-11"

# Real drawings (packs.ts). Answers asserted by deckExamplesL3/L4 tests and scripts/m8l1-find-wrong.mts.
UPSIDE_DOWN = "doodle-l4-tricks/trick-upside-down"          # → Circle (does not fit, gap 0.145)
# The boards' drawings and their real answers live in lib/doodle/m8l1Activities.ts (pinned by its test).


def puzzle(interaction):
    """A hands-on turn in ActivityFrame (components/concepts/DoodleM8L1Activities). The frame
    carries the task, so the beat has no `say` bubble competing with it."""
    return {"type": "example", "activityLayout": True, "interaction": interaction}


def studio(interaction):
    """A step that is ALL puzzle plays its board in Studio (Suneet 2026-11-12); its LabConcepts beats are only
    the story before it, and "Let's try!" opens the board (lib/blockly/stages/DoodleStudioActivity)."""
    return {"stageType": "doodle", "stageConfig": {"mode": "activity", "activity": interaction, "activityLayout": True,
            "classes": [{"id": "circle", "label": "Circle", "emoji": "⭕"}, {"id": "triangle", "label": "Triangle", "emoji": "🔺"}]}}


def story(image, caption, say, desc):
    # "cover": the art is drawn with a safe margin, so it fills the board with no blurred side bands
    return {"type": "story", "image": f"{ART}/{image}", "caption": caption, "say": say, "activityLayout": True, "imageFit": "cover", "imageDescription": desc}


def slide(term, text, say, desc, image=None, diagram=None, reveal=None):
    ex = {"term": term, "text": text, "layout": "stack"}
    if image:
        ex["image"] = image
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


# The Sorting Yard program (Release B, docs/ai-studio/g1-2/ttm-coding-yard.md): the child's FIRST BlockLab, sequence only.
# Under the flag: ask, put, ask, put, ask, put (no repeat block in the palette). The teaching slide shows ONE ask + put
# with the real blocks; the teacher key shows all six.
def yard_program(pairs):
    top = block("event_when_flag_clicked", x=40, y=40, next={"block": chain(["yard_ask", "yard_put"] * pairs)})
    return {"blocks": {"languageVersion": 0, "blocks": [top]}}


YARD_CONFIG = {"kind": "yard", "lesson": 1, "source": "l1-three", "parts": []}

tasks = [
    task("something-new", "Something new", "intro", 4, ["learning-from-examples"],
         "Look, listen and say your idea.", None,
         "Four minutes. Before class: every child needs paper and a crayon (step 6). Start from what they know: a computer does what you tell it. You give it each step (click the "
         "pencil, click red, draw a circle) and it does exactly that, one step at a time, nothing more. Act it out: a "
         "child is the computer and follows your three steps exactly. Then name the new thing. Children say “AI” with "
         "you. Nothing is graded.",
         [
             story("carpet-wonder.jpg", "The Expo’s new machine is in our class!", "What could it be?",
                   "Classmates sit on a rug in a half circle, looking with curiosity at the wooden picture AI box with its blank screen"),
             slide("A computer does what you tell it", "You tell it each step. It does exactly that.", "Read the steps with me.",
                   "Left: three steps in order, 1 Click the pencil, 2 Click red, 3 Draw a circle. Right: a computer with a drawing app, pencil chosen (1), red chosen (2) and a red circle drawn (3)",
                   diagram="m8l1-steps"),
             slide("Something new", "Some computers can also learn from examples.", "Guess the name first!",
                   "Three dog examples with an arrow into a computer box with a question mark; after the press, the box says AI",
                   diagram="m8l1-ai-learns-q",
                   reveal={"label": "What is it called?", "text": "We call them AI.", }),
         ]),
    task("learns-from-examples", "AI learns from examples", "teach", 6, ["teaching-example", "learning-from-examples"],
         "Look, listen and answer out loud.",
         "People gave the AI examples, a picture plus its right name, and it learned from them.",
         "Six minutes. Slide 1: ask first, then show the reveal. Slide 2: “example” is the most important word in AI Studio; "
         "children say it, then pair two drawings with their names. Slide 4: nobody wrote every step; it learned from "
         "examples. The sort puts their coding (steps) next to AI (pictures with names). Then: each AI learns its own job; "
         "Concy (step 8) is a talking AI. Last slide: ask who has seen one of these at home; take two or three answers. "
         "Keep it to what the card says (a phone finding photos, a speaker answering): no brand names.",
         [
             slide("How did you learn what a dog is?", "Think! How did you know?", "Tell me your idea.",
                   "At the park, a grown-up points at three different dogs walking past; after Show me, arrows say a dog, a dog, a dog and she says dog", diagram="m8l1-scene-dogs",
                   reveal={"label": "Show me", "text": "Someone showed you dogs and said “dog”."}),
             slide("That is an example", "A picture + its right name = an example.", "Say it with me: example!",
                   "Two classmates hold up named drawings; arrows point to a picture, its right name, and the whole thing: an example", diagram="m8l1-scene-example"),
             puzzle("m8l1-make-examples"),
             puzzle("m8l1-steps-or-examples"),
             slide("Different AIs learn different jobs", "A picture AI names pictures. A talking AI answers with words.", "Which one names pictures?",
                   "Two panels: a picture AI box showing a circle and the name Circle; a talking AI with two chat bubbles",
                   diagram="m8l1-ai-jobs"),
             # the link to AI they already know, so AI is not only a lesson thing
             slide("Where have you seen AI?", "Some phones, speakers, TVs and cars have AI. Each one learned from examples.",
                   "Have you seen one? Hold up fingers: how many?",
                   "Four cards: a phone that finds your dog photos; a speaker that answers; a TV that picks a show; a car that sees the road",
                   diagram="m8l1-ai-around-us"),
         ]),
    task("checkpoint-1", "Checkpoint 1", "checkpoint", 3, ["teaching-example", "learning-from-examples"],
         "Answer 3 questions.", "An AI learned from examples people gave it; an example is a picture plus its right name.",
         "Three minutes. Read each question aloud; a tap answers it. On question 1, “A person wrote every step” is the real "
         "mix-up (“it’s just like my coding”): if a child picks it, go back to “Nobody wrote every step.”",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "3 Questions"}},
             question("learning-from-examples", "recognize", "How did the AI learn?", "People gave it examples. Nobody wrote every step.",
                      [("People gave it examples", "Yes! It learned from examples people gave it."),
                       ("A person wrote every step", "That was your coding. An AI learned from examples."),
                       ("It just knew", "An AI only knows what its examples showed it.")]),
             question("teaching-example", "recognize", "What is an example?", "An example is a picture and its right name.",
                      [("A picture and its right name", "Yes! Picture plus name."),
                       ("A picture with no name", "It needs its name too."),
                       ("A name with no picture", "It needs the picture too.")]),
             # apply, not recall: "Which AI names pictures?" held its own answer
             question("teaching-example", "apply", "You want an AI to learn what a cat is. What do you give it?",
                      "Cat pictures, each with the name cat. Those are examples.",
                      [("Cat pictures named “cat”", "Yes! Pictures with their right name are examples."),
                       ("Steps to follow", "Steps are for your coding. An AI learns from examples."),
                       ("Nothing. It just knows", "An AI only knows what its examples showed it.")]),
         ]),
    task("meet-a-picture-ai", "Meet a picture AI", "practice", 5, ["teaching-example", "guess-then-check"],
         "Look at its examples. Show it new drawings, then check each answer.",
         "A picture AI names drawings from the examples people gave it; a person checks every answer.",
         "Five minutes. Slide 1: count the Circle and the Triangle examples together. Slide 2: take guesses for the new drawing, then press Let’s check; it teaches the three hand signs before they are used. In the activity the child drags two new "
         "drawings into the picture AI, one at a time, and checks each real answer with fits, does not fit or not sure. Before anyone "
         "presses, the whole class shows thumbs. Both fit; step 5 shows a wrong one. Do not explain how it picks: that is "
         "Lesson 3.",
         [
             # one picture, shown once: the drawings-with-names scene is step 2's "That is an example", so its line moves here
             slide("Meet a picture AI", "Someone gave it these drawings and their names. They are its examples.", "Count the Circle examples.",
                   "The picture AI's six examples with their names: three Circle and three Triangle", diagram="m8l1-its-examples"),
             # taught BEFORE the board that uses the three checks (staging play 2026-11-11: they were used first, taught after).
             # The story beat and the check are ONE slide (the same picture twice in a row read as a repeat): guess first,
             # then the reveal puts its answer on its screen and teaches how to check it.
             slide("How to check an answer", "Let’s try a new drawing. What will it say?", "Guess first! Then show me each sign with your hands.",
                   "A girl shows a new drawing to the picture AI, its screen says Circle; arrows: 1 look at it, 2 its answer, 3 does it fit; under it the three hand signs: fits, does not fit, not sure",
                   diagram="m8l1-scene-check",
                   reveal={"label": "Let’s check", "text": "Look at the drawing. Does its answer fit?", "replacesText": True}),
             puzzle("m8l1-ask"),
         ], quietWin=True),
    task("it-can-be-wrong", "AI can be wrong", "teach", 4, ["guess-then-check"],
         "Look closely. Check the answer with your hands. Then listen.",
         "An AI can be wrong, even when it sounds sure, because it only has the examples people gave it.",
         "Four minutes, four short pages. Page 1: every child shows a hand sign BEFORE the reveal; don't explain why yet. Page 2: "
         "it sounded sure, and the drawing is a triangle: sure is not the same as right. Page 3: read the three reasons; say “it only has its examples”, never "
         "“it is silly” or “it got confused”. Don't explain why THIS drawing tricked it (Lessons 3 to 8). Page 4: so a "
         "person checks every answer. Every mistake on screen today is a triangle called Circle, only because that is "
         "the mistake this picture AI happens to make. Say it out loud: it could be wrong about ANY drawing, a circle too.",
         [
             slide("Look closely", "The picture AI says Circle. Is it a circle?", "Show me with your hands: fits, does not fit, or not sure?",
                   "An upside-down triangle drawing and the picture AI's real answer, Circle", diagram="m8l1-look-closely",
                   reveal={"label": "Let’s check", "text": "No! It is a triangle, upside down. The answer does not fit."}),
             slide("Sure is not the same as right", "Right or wrong, it looks the same. It never says “maybe”.", "Can you tell which one is wrong without looking at the drawing?",
                   "Two cards. A right answer: a triangle, and the picture AI says Triangle. A wrong answer: an upside-down triangle, and it says Circle. Both look the same, with no maybe",
                   diagram="m8l1-sounds-sure"),
             slide("Why can an AI be wrong?", "Three reasons.", "Read them with me.",
                   "Three numbered reasons: it only has the examples people gave it; a new drawing can look different; it does not think or know like you",
                   diagram="m8l1-why-wrong"),
             # the promise the step ends on; the signs were taught in step 4 and are only a reminder here
             slide("A person checks the answer", "Look at the drawing. Then show one hand sign.", "Say it with me: AI can be wrong. I check.",
                   "Big words: AI can be wrong. I check. Under them, small, the three hand signs: fits, does not fit, not sure",
                   diagram="m8l1-i-check"),
         ]),
    task("be-the-checker", "Be the checker", "unplugged", 6, ["guess-then-check"],
         "Draw on paper. Your teacher names it. You check with your hands. Then switch.",
         "A person checks every answer: fits, does not fit, or not sure.",
         "Six minutes on the call, paper only. Round 1: the student draws a circle or a triangle and holds it up. You give it a "
         "name, sometimes the wrong one on purpose. The student checks with a hand sign and says why. Round 2, switch: you "
         "draw, the student names, you check. Nothing here is saved by the app.",
         [
             slide("Paper game: be the checker", "Here is how to play.", "Get paper and something to draw with!",
                   "Four numbered steps: draw a circle or a triangle; hold it up; your teacher gives it a name; you check with your hands",
                   diagram="m8l1-play-steps"),
             slide("Show your check", "Let’s practice one. Look at the drawing and its name.", "Show me your sign!",
                   "A paper triangle; the teacher says Circle; which sign? After the reveal: thumbs down, does not fit, it is a triangle",
                   diagram="m8l1-show-check",
                   reveal={"label": "Let’s check", "text": "Thumbs down! The name does not fit. It is a triangle."}),
             slide("Now switch jobs", "Round 2: your teacher draws, and you give the name.", "Now you name it!",
                   "Round 1: you draw, your teacher names it, you check. Round 2: your teacher draws, you name it, your teacher checks",
                   diagram="m8l1-switch-jobs"),
         ],
         handsOnOffScreen={"leaves": "two paper drawings, each named by one player and checked by the other with a hand signal"}),
    task("find-the-wrong-answer", "Find the wrong answer", "debug", 4, ["guess-then-check"],
         "Check all three answers. Find the one that does not fit.",
         "Check every answer, even when most are right.",
         "Four minutes. Two answers are right and one is wrong: a sideways triangle it calls Circle, a new drawing they have "
         "not seen. Before each press, the class shows a hand sign. After “Does not fit” the child DECIDES the right name: that is a person deciding, not fixing the AI (nothing it learned changes; that is Lesson 2). If they spot it fast, ask: “Did you check the other "
         "two as well?”",
         [
             # no slide first: a slide showing the three answers gave the wrong one away before the child looked
         ], **studio("m8l1-check-answers")),
    task("code-first-program", "My first program", "practice", 5, [],
         "Build the program: ask, put, three times. Then press ▶.",
         "A program is steps in order. The blocks run from the top down.",
         "Five minutes. This is their FIRST BlockLab: the canvas opens with only the green flag. Slide: say the new words "
         "together, program and green flag. Then each child drags 🤖 ask and 🧺 put under the flag, three times, and "
         "presses ▶. The tray holds the three drawings they just checked, and the practice picture AI answers each one. "
         "The sideways triangle lands in the Circle row: that is the answer they already found wrong, so ask them. "
         "A program only sorts; a person checks it. A 👀 marks a drawing in the wrong row. Nothing is saved to the picture AI; your panel shows what their program did.",
         [
             {"type": "concept", "say": "A program is steps in order. Click the green flag and the blocks run from the top.",
              "imageDescription": "The real blocks: when green flag clicked, then ask the picture AI, then put it in its row",
              "explainer": {"term": "A program is steps in order",
                            "text": "Click the green flag and the blocks run, top to bottom.\nThe same steps work for every drawing.",
                            "blocks": yard_program(1)}},
         ], stageType="yard", stageConfig=YARD_CONFIG, toolbox="yard-l1",
         starterBlocks={"blocks": {"languageVersion": 0, "blocks": [block("event_when_flag_clicked", x=40, y=40)]}},
         solutionBlocks=yard_program(3),
         intendedSolution="Under the flag: 🤖 ask the picture AI, 🧺 put it in its row, three times. Six blocks.",
         success="All 3 drawings sorted into their rows, in order.",
         hints=["From 🧺 Yard, drag 🤖 ask the picture AI under the green flag.",
                "Drag 🧺 put it in its row under 🤖 ask. Then do both again, two more times.",
                "Six blocks under the flag, ask then put each time. Press the green ▶."]),
    task("people-in-charge", "People are in charge", "teach", 6, ["guess-then-check"],
         "Look, listen and find LabChat on your screen.",
         "People give the examples, check the answers and decide; Concy is an AI helper and can be wrong too.",
         "Six minutes. Slide 2 needs the Concy update (Concy saying it is an AI that can be wrong); until it ships, show it on "
         "your own screen. Concy is not a person or a friend with feelings: say “AI helper”. Slide 5: practice the rules, "
         "don't lecture.",
         [
             slide("People are in charge", "People give the examples, check the answers and decide.", "Point to each one.",
                   "Three panels: Give examples, Check answers, Decide", diagram="m8l1-in-charge"),
             slide("Meet Concy, your AI helper", "Concy is a talking AI. Ask Concy when you are stuck and no teacher is there.", "Wave hello to Concy!",
                   "Concy, a round coral helper, waving", image=f"{ART}/concy-wave.png"),
             slide("Find Concy here", "Concy is in the LabChat tab, at the top left.", "Point to LabChat on your screen.",
                   "The lesson tabs: LabChat, LabBoard, LabConcepts, Lab. LabChat is first, on the left, with an arrow: Concy is here",
                   diagram="m8l1-find-labchat"),
             story("ask-concy-at-home.jpg", "Stuck at home? Ask Concy.", "Concy lives in LabChat.",
                   "At home in the evening, a boy at the kitchen table looks at a tablet; Concy appears only inside the chat on the tablet screen"),
             slide("Rules for Concy", "Four rules. Thumbs up when you know them.", "Read them with me.",
                   "Four rule cards: ask Concy when you are stuck and no teacher is there; Concy can be wrong, check and ask a grown-up; "
                   "never type private things (your full name, where you live, your phone number, your school, your password); "
                   "if something feels wrong, tell a grown-up", diagram="m8l1-concy-rules"),
         ]),
    task("final-check", "Checkpoint 2", "checkpoint", 4, ["guess-then-check", "learning-from-examples"],
         "Answer 5 questions.", "AI can be wrong, people check and decide, and private things are never typed to Concy.",
         "Four minutes. Read each question aloud. Question 2 is a safety rule and question 3 is “decide”: a wrong first answer is worth a short "
         "re-teach before the summary.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "5 Questions"}},
             question("safety-filters", "apply", "My blocks don’t work and no teacher is there. Can I ask Concy?",
                      "Yes. Concy is for when you’re stuck and no teacher is there.",
                      [("Yes, I can ask Concy", "Yes! That is what Concy is for."),
                       ("No, never", "You can ask Concy when you’re stuck."),
                       ("Only if I type my full name", "Never type your full name. Just ask your question.")]),
             question("safety-filters", "recognize", "Can I type my phone number to Concy?",
                      "Never. Your phone number stays private.",
                      [("Never", "Right. Never type your phone number."),
                       ("Yes, it’s fine", "No. Your phone number stays private."),
                       ("Only half of it", "Not even part of it. It stays private.")]),
             question("guess-then-check", "apply", "The picture AI says Circle. The drawing is a triangle. What do you do?",
                      "You are in charge: say the right name. The drawing is a triangle.",
                      [("Say the right name: Triangle", "Yes! A person checks and decides."),
                       ("Keep Circle", "The AI was wrong. You decide the right name."),
                       ("Throw the drawing away", "The drawing is fine. Say the right name.")]),
             question("guess-then-check", "apply", "Concy gives me an answer. What do I do?",
                      "Check it, and ask a grown-up. Concy is an AI, so it can be wrong.",
                      [("Check it and ask a grown-up", "Yes! Any AI can be wrong."),
                       ("Believe it", "Concy can be wrong. Check it first."),
                       ("Stop the lesson", "Just check it, and ask a grown-up.")]),
             # the other way round from every screen today: it can be wrong about any drawing
             question("learning-from-examples", "reason", "A picture AI says Triangle for a circle. What happened?",
                      "It was wrong. It can be wrong about any drawing.",
                      [("The AI was wrong", "Yes. It can be wrong about any drawing, even when it sounds sure."),
                       ("The circle is wrong", "The drawing is a circle. The AI's answer was wrong."),
                       ("AI is never wrong", "Any AI can be wrong. That is why a person checks.")]),
         ]),
    # the Tiny ending in one step: the painted closure, the big ideas, then the painted hook to Lesson 2
    # (tiny-l*: "You did it!" story → recap "The big ideas ⭐" → cliffhanger)
    task("you-did-it", "You did it!", "celebrate", 3, ["learning-from-examples", "guess-then-check"],
         "You met AI today!", None,
         "Three minutes. Cheer first. Then read each big idea and the class says it back. The last picture opens "
         "Lesson 2: next time they make the examples for their own picture AI.",
         [
             {"type": "celebrate", "image": f"{ART}/you-did-it.jpg", "caption": "You are a checker now! 🎉",
              "say": "You met AI today. You checked its answers, and you know who is in charge: people! You can check the Expo’s picture AI now.",
              "activityLayout": True, "imageFit": "cover",
              "imageDescription": "The four classmates cheer and give a thumbs up around the picture AI"},
             {"type": "recap", "say": "Say them with me!", "imageDescription": "The three big ideas of Lesson 1",
              "explainer": {"term": "The big ideas ⭐", "text": "Everything you learned today:", "layout": "stack", "diagram": "m8l1-big-ideas"}},
             {"type": "cliffhanger", "image": f"{ART}/we-each-make.jpg", "caption": "Next: make your own picture AI! ✏️",
              "say": "At the Expo, each of us will show a picture AI we made. Next time, you draw the examples. What will you teach it?",
              "activityLayout": True, "imageFit": "cover",
              "imageDescription": "Classmates at their desks each drawing circles with crayons, excited to make their own"},
         ]),
]


lesson = {
    "id": ID,
    "thumbnail": f"{ART}/expo-poster.jpg",
    "title": "Lesson 1 · What Is AI?",
    "subtitle": "Meet AI for the first time: it learned from examples, it can be wrong, and people are in charge.",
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
    # no `mentor`: a live teacher leads the class, so no Concy speech bubble under the slides
    # (Suneet, 2026-11-10). Concy stays in LabChat; each beat's `say` is the teacher's prompt.
    "status": "published",
    "badge": "Checker",
    "outcomes": {
        "skills": ["Say how an AI learned", "Check an AI's answer with a hand signal", "Use Concy safely"],
        "concepts": ["AI learned from examples people gave it", "AI can be wrong", "People are in charge"],
        "tools": ["A picture AI", "Concy in LabChat"],
    },
    "tasks": tasks,
}







# The rail's teacher brief (railTeacherBrief), from a slide-by-slide teacher review (2026-11-13): the lesson's
# "before class" line; per step a short teaches line (~10 words) and two points (do · watch); per slide one
# line, at most 70 characters, for what the teacher does with THAT slide (never a repeat of its "say").
TEACHER_BRIEF = {
    "steps": {
        "something-new": {
            "points": [
                "Slide 2: one child is the computer. Say 3 steps; they act out each.",
                "Take guesses before each reveal. Nothing is graded."
            ],
            "slides": [
                "Take two or three guesses. Don’t name it yet.",
                "Pick a child. Say the 3 steps; they mime each one exactly.",
                "Guesses first, then the reveal. The class says “AI” with you."
            ]
        },
        "learns-from-examples": {
            "points": [
                "Say “example” together: point to the picture, then the name.",
                "Last slide: where have they seen AI? Use plain words, no brand names."
            ],
            "slides": [
                "Take two answers, then show the reveal.",
                "Point: the picture, then the name. The class says “example!”",
                "Each child pairs a drawing with its name on their own.",
                "Steps tell a computer what to do. Examples teach an AI.",
                "Just name the two jobs. Concy, the talking AI, comes in step 8.",
                "Take two or three answers. Ask: how did it learn? From examples."
            ],
            "teaches": "It learned from examples: a picture plus its right name."
        },
        "checkpoint-1": {
            "points": [
                "Read each question aloud.",
                "Picked “a person wrote every step”? Say: it learned from examples."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "Picked “a person wrote every step”? Say: it learned from examples.",
                "Both parts: the picture AND its right name.",
                "Cat pictures named “cat”. Steps are for coding."
            ],
            "teaches": "An AI learns from examples: a picture plus its right name."
        },
        "meet-a-picture-ai": {
            "points": [
                "Signs: thumbs up = fits, thumbs down = doesn’t, flat hand = not sure.",
                "Each child taps a guess; it answers; all sign, then tap. Both fit."
            ],
            "slides": [
                "Count the Circle examples, then the Triangle ones, together.",
                "Take guesses first. Then Let’s check: all practice the 3 signs.",
                "Guess aloud first. After it answers, all sign, then a child taps."
            ],
            "teaches": "A picture AI names drawings from its examples. A person checks."
        },
        "it-can-be-wrong": {
            "points": [
                "Everyone signs before each reveal. Don’t explain why yet.",
                "Say “it only has its examples”. It can be wrong on a circle too."
            ],
            "slides": [
                "Every child shows a sign BEFORE the reveal. Don’t explain yet.",
                "Cover the drawings: can they tell which answer is wrong? No!",
                "Say “it only has its examples”, never “it is silly”.",
                "Say: it can be wrong about ANY drawing, a circle too."
            ],
            "teaches": "AI can be wrong, even when it sounds sure."
        },
        "be-the-checker": {
            "points": [
                "You give the names, sometimes wrong on purpose. They sign.",
                "After each sign, ask “why?” Then switch: you draw, they name."
            ],
            "slides": [
                "Paper only. Each child draws a circle or a triangle.",
                "Signs first, then reveal. Then Round 1: you name their drawings.",
                "Round 2: you draw, they name, you check."
            ],
            "teaches": "A person checks every answer: fits, does not fit, or not sure."
        },
        "find-the-wrong-answer": {
            "points": [
                "One of three is wrong: the sideways triangle it calls Circle.",
                "Naming it right is a person deciding. It doesn’t fix the AI."
            ],
            "slides": [],
            "teaches": "Check every answer, even when most are right."
        },
        "code-first-program": {
            "points": [
                "Say it together: program, green flag. Blocks run top to bottom.",
                "The program sorts; you check. Which one is in the wrong row?"
            ],
            "slides": [
                "Point at each block, top down. Say: the flag starts it."
            ],
            "teaches": "A program is steps in order, run from the top."
        },
        "people-in-charge": {
            "points": [
                "Say: Concy is an AI helper, not a person. It can be wrong.",
                "Everyone points to LabChat. Concy is for when no teacher is there."
            ],
            "slides": [
                "Point to each job: give examples, check, decide.",
                "Say: Concy is an AI helper, not a person. It can be wrong.",
                "Everyone points to LabChat. Check each child finds it.",
                "Concy is for when no teacher is there.",
                "Practice each rule with a quick example. Don’t lecture."
            ],
            "teaches": "People give examples, check and decide. Concy can be wrong too."
        },
        "final-check": {
            "points": [
                "Read each question aloud.",
                "Phone question: the answer is Never. Anyone misses it? Re-teach now."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "Yes: Concy is for when no teacher is there.",
                "A safety rule: never. Re-teach it now if anyone misses it.",
                "A person decides: say the right name, Triangle.",
                "Check it and ask a grown-up, every time.",
                "The AI was wrong, not the drawing."
            ],
            "teaches": "People check and decide. Private things are never typed to Concy."
        },
        "you-did-it": {
            "points": [
                "Cheer first, then the class says each big idea back.",
                "Ask each child: who checks the AI? Listen for: “People do. I do.”"
            ],
            "slides": [
                "Cheer first. They are checkers now.",
                "Read each big idea. The class says it back.",
                "Next lesson they draw examples: paper and crayons again."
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
