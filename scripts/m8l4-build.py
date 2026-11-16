"""Builds client/src/data/projects/doodle-l4-find-where.json: Teach the Machine Lesson 4,
"Can I Find Where It Goes Wrong?".

Source of truth for the teaching: docs/ai-studio/g1-2/teach-the-machine-decks/lesson-04 (the
learning-only deck, critiqued and final). Three ideas:
  1. It only learned the kinds it was shown. Bigger or moved looks the same in its box.
  2. Some changes can fool it, some can't. Turning can: the box never turns it back.
  3. Fooled is not broken. "It never saw one drawn this way."
Built like Lessons 1 to 3 (scripts/m8l1..m8l3-build.py): the same story, slide and ActivityFrame
patterns, the Tiny 3-slide ending.

The picture box on screen is the engine's own crop and stretch (lib/doodle/m8l4Activities
boxPixels, pinned equal to what it compares). Every answer is the real model (m8l4Activities.test.ts).
The child DESIGNS the tricky drawing (no menu of tricks). A drawing that fools THEIR picture AI is
saved for Lesson 5; the practice picture AI's never is. Keep k = 1 (G6-8 L4 contract).
Run: python3 scripts/m8l4-build.py
"""
import json, os

ART = "/tiny/doodle/m8l4"
ID = "doodle-l4-find-where"
REV = "doodle-l4-find-where-2026-11"


def puzzle(interaction):
    """A hands-on turn in ActivityFrame (components/concepts/DoodleM8L4Activities)."""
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


def chain(types):
    """blocks stacked one under the next: the first is the top"""
    out = None
    for t in reversed(types):
        out = block(t, **({"next": {"block": out}} if out else {}))
    return out


# The Sorting Yard program (Release B, docs/ai-studio/g1-2/ttm-coding-yard.md): the Lesson 3 program plus an EVENT.
#   flag: repeat 3 { ask, put }       when it's fooled: { keep }
# `😮 when it's fooled` runs right after an ask whose answer is not the child's own name for the drawing; keep moves the
# drawing in the TV into the ! pocket instead of a row. The child starts from the repeat program (Lesson 3) and adds the event.
def yard_flag(times=3):
    return block("event_when_flag_clicked", x=40, y=40, next={"block": block(
        "controls_repeat_ext",
        inputs={"TIMES": {"shadow": block("math_number", fields={"NUM": times})},
                "DO": {"block": chain(["yard_ask", "yard_put"])}})})


def yard_fooled():
    return block("yard_when_fooled", x=40, y=230, inputs={"DO": {"block": block("yard_keep")}})


def yard_program(with_event):
    return {"blocks": {"languageVersion": 0, "blocks": [yard_flag()] + ([yard_fooled()] if with_event else [])}}


YARD_CONFIG = {"kind": "yard", "lesson": 4, "source": "l4-my-tricks", "parts": ["laps", "pocket"], "requireBlockType": ["controls_repeat_ext"]}

tasks = [
    task("detectives", "AI detectives", "intro", 4, ["learning-from-examples"],
         "Look, listen and say your idea.", None,
         "Four minutes. Before class: paper and a crayon for every child (step 5), and each child opens this lesson on the "
         "device where they made their picture AI. Ask: has a picture ever tricked YOU? (Two answers. Any answer is fine.) "
         "If a child says tricking it is mean or will break it: it's a computer, and tricking it is how people find where "
         "it goes wrong. Slide 2: children say what it said BEFORE you reveal (Circle), then: did that fit? (No.) Today we "
         "find out why. Read the three ideas; children say each one back. Nothing is graded.",
         [
             story("detectives.jpg", "Today we try to trick our picture AI.", "Has a picture ever tricked you?",
                   "Four classmates lean in with toy magnifying glasses, each looking closely at their own picture AI machine"),
             slide("Remember this one?", "Lesson 1's drawing. What did it say?", "Say it before we look!",
                   "Lesson 1's triangle pointing down, an arrow, and the practice picture AI with its answer hidden",
                   diagram="m8l4-remember", reveal={"label": "What did it say?", "text": "Circle. That does not fit. Today we find out why."}),
             slide("Today we will learn", "Three ideas.", "Say each one with me!",
                   "Three numbered cards: it only learned the kinds it was shown; some changes can fool it, some can't; fooled is not broken, we can see why",
                   diagram="m8l4-today"),
         ]),
    task("the-kinds", "The kinds it was shown", "teach", 3, ["useful-variation", "learning-from-examples"],
         "Look at its examples. Which way do its triangles point?",
         "It only learned the kinds of drawing its examples showed it.",
         "Three minutes. The practice picture AI's six examples: it learned from these, and only these. Ask: which way do its "
         "triangles point? (Up.) Do any point down? (No.) The drawing on the right is a triangle, but a KIND it never saw. "
         "“Kind” means a way of drawing a name it already has, not a new name. If a child says “it knows what a triangle "
         "is”: it doesn't know triangles like you do; it only has the examples people gave it.",
         [
             slide("It only learned the kinds it was shown", "None of its triangles point down.", "Can it look up a drawing it never had?",
                   "The practice picture AI's six examples, every triangle pointing up; beside them, Lesson 1's triangle pointing down, a kind it never saw",
                   diagram="m8l4-only-kinds"),
         ]),
    task("picture-box", "Its picture box", "practice", 7, ["useful-variation"],
         "Will it look alike in its box? Show me, then see.",
         "It stretches every drawing to fill its box: big or moved looks alike, turned does not.",
         "Seven minutes. Slide 1: draw a small triangle in a corner of the board, then a big square box, then the same "
         "triangle stretched to fill it. It cuts away the empty paper and stretches what's left. The board shows its REAL "
         "picture box. Before each one, children predict: 1 finger = same in its box, 2 fingers = different (3, 2, 1, "
         "show!). Small, big, moved: alike (a small one's line gets fatter in the box, look). Turned: it fills the box but still points down. Moving SLIDES it, turning SPINS "
         "it: the box fixes sliding and size, never spinning. Then tall and thin: on paper it looks different, in its box it "
         "is like any triangle, so it says Triangle. Then say “can”, not “will”. Last slide: we count 3 "
         "corners; it finds the most alike picture, so a turned one fools it and not us.",
         [
             slide("It stretches every drawing to fill its box", "Small or big. Here or there. It fills the box.", "Where is it on the paper? Where is it in the box?",
                   "A small triangle up in the corner of the paper, an arrow, and the same triangle stretched to fill a blue picture box",
                   diagram="m8l4-picture-box"),
             puzzle("m8l4-box"),
             slide("Turning it can fool it", "In its box, it still points down. No example does. A turned drawing is new, so it is a fair test.", "Which example is drawn this way?",
                   "The practice picture AI's three triangle examples, all pointing up, beside our turned triangle in its picture box, still pointing down",
                   diagram="m8l4-turning"),
             slide("My clue, its way", "A turned triangle still has 3 corners. To the AI it looks different.", "Why does it fool the AI, and not you?",
                   "Left: our turned triangle; a person counts 3 corners and says Triangle. Right: its most alike example, a circle, and the practice picture AI saying Circle",
                   diagram="m8l4-clue-way"),
         ]),
    task("checkpoint-1", "Checkpoint 1", "checkpoint", 3, ["useful-variation"],
         "Answer 3 questions.", "Bigger, moved or tall and thin looks the same in its box; turning might fool it.",
         "Three minutes. Read each question aloud; a tap answers it. The real mix-ups: “any change fools it”, and “moving is "
         "the same as turning”. If many children miss these, redraw the picture box on the board.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "3 Questions"}},
             question("useful-variation", "apply", "I draw my triangle really big. Could that fool it?",
                      "No. In its box, a big triangle looks the same.",
                      [("No, it looks the same in its box", "Right. The box stretches it to fit."),
                       ("Yes, big is a new kind", "Big or small, it fills the box the same way."),
                       ("Yes, it's too big for the box", "The box stretches every drawing to fit.")]),
             question("useful-variation", "apply", "I draw my triangle on its side. Could that fool it?",
                      "It might. The box never turns it back.",
                      [("It might", "Yes. The box never turns it back, and no example is drawn on its side."),
                       ("No, the box turns it back", "The box stretches it. It never turns it."),
                       ("No, it's still a triangle", "To us, yes. But none of its examples is drawn on its side.")]),
             question("useful-variation", "reason", "I draw it tall and thin. Could that fool it?",
                      "No. The box stretches it wide and tall, like any triangle.",
                      [("No, the box stretches it", "Right. In its box it's like any triangle."),
                       ("Yes, it looks different on paper", "On paper, yes. In its box, it's like any triangle."),
                       ("Yes, thin drawings break it", "Nothing breaks it. In its box it's like any triangle.")]),
         ]),
    task("be-the-box", "Be the picture box", "unplugged", 5, ["useful-variation"],
         "Play with a partner. One of you is the picture box.",
         "A person can fill the box like it does: stretch the drawing, never turn it.",
         "Five minutes, paper only. Partner A draws a small triangle in a corner. Partner B draws a big square box on new "
         "paper and draws the triangle again, stretched to fill it (cut away the empty paper, stretch what's left). Then A "
         "turns their paper upside down; B fills a new box. Ask: which way does it point now? (Down. The box never turns it "
         "back.) Swap. On the call, you are partner B. Nothing is saved by the app.",
         [
             story("turn-the-paper.jpg", "Paper game: be the picture box!", "Get paper and something to draw with!",
                   "A boy in a striped sweater holds up a blank sheet of paper, turning it, beside his picture AI"),
             slide("How to play", "Fill the box. Then turn the paper.", "Which way does it point now?",
                   "Four steps: A draws a small triangle in a corner; B draws a big square box; B draws it again stretched to fill the box; A turns the paper and B fills a box again",
                   diagram="m8l4-paper-box"),
         ],
         handsOnOffScreen={"leaves": "per pair, a small corner triangle, a box drawing stretched to fill it, and a turned one that still points down"}),
    task("why-circle", "Why did it say Circle?", "teach", 4, ["learning-from-examples", "useful-variation"],
         "Run Lesson 1's drawing again. Find out why.",
         "It said its most alike example's name, and none of its examples is drawn this way.",
         "Four minutes. Before running it: will it say the same as in Lesson 1, or something new? (1 finger = same, 2 = new; "
         "3, 2, 1, show!) Same: testing didn't teach it. Does it fit? (Hand signs: does not fit.) Why? The starred example "
         "was its most alike one, TO THE AI, and its name is Circle. Ask: does that circle look like our drawing to you? "
         "(No! But it had no triangle pointing down.) Chant twice: “It never saw one drawn this way.” If a child says “it "
         "can't see”: it doesn't see like you, it only has its examples.",
         [
             puzzle("m8l4-why"),
             slide("Say it with me", "When it gets fooled, this is what we say.", "Say it twice, together!",
                   "Two cards: say it, “It never saw one drawn this way.”; none of its examples is drawn this way, so the most alike one had the wrong name",
                   diagram="m8l4-never-saw"),
         ]),
    task("fool-it", "Fool my picture AI", "practice", 8, ["guess-then-check", "useful-variation"],
         "Design a drawing to fool your picture AI. Think. Ask. Check.",
         "The child designs a drawing it never saw, thinks first, then checks: fooled or honestly not.",
         "Eight minutes. The child designs the hard drawing: no list of tricks, no choices. Don't suggest a trick beyond "
         "today's slides, and don't choose for them. Using an idea from today's slides is fine, as long as they chose it. If a child is stuck, ask only: “How "
         "were its examples drawn? What way did it never see?” Their thought comes first and stays. Fooled: they say “It "
         "never saw one drawn this way” and point to the starred most alike example; that drawing is saved for Lesson 5. "
         "Not fooled: “Great test! It wasn't fooled this time. That's an honest result.” Don't explain why, and never "
         "pretend it was fooled. Then: try another way, or the practice picture AI (nothing saved there). Three honest “not fooled” results is a "
         "real finding too: a circle is hard to fool (turning a circle changes nothing). A very small circle CAN fool it: "
         "in its box its line gets fat, like a blob. That's a real find. Turned or on its side CAN fool it, not always. Run "
         "3 or 4 children's drawings in front of the class.",
         [
             story("my-trick.jpg", "My turn: a drawing to fool it!", "How were its examples drawn?",
                   "A boy in a beanie grins with his tongue out, drawing carefully with a crayon beside his own picture AI"),
         ], **studio("m8l4-fool-it")),
    task("code-when-fooled", "Code: when it's fooled", "practice", 5, [],
         "Catch the drawings that fool it. Then press ▶.",
         "A when block waits. Its blocks run only when its thing happens.",
         "Five minutes. Their repeat program from Lesson 3 is already on the canvas; they add 😮 when it's fooled and put "
         "❗ inside it. The tray holds their own tricky drawing and drawings it gets right, and 😮 runs only when its answer "
         "is not what they drew: that card goes in the ! pocket and the others in their rows. Fooled is not broken: we found "
         "where it goes wrong. If a right one lands in the pocket, the ❗ is under the flag, not under 😮. Nothing is saved to the picture AI; your panel shows what their program did.",
         [
             {"type": "concept", "say": "Some blocks wait. This one waits for the picture AI to be fooled.",
              "imageDescription": "The real blocks: the repeat program, and a separate 'when it's fooled' block holding 'put it in the ! pocket'",
              "explainer": {"term": "A block that waits",
                            "text": "😮 when it's fooled waits. Nothing runs yet.\nWhen it is fooled, the blocks inside run.",
                            "blocks": yard_program(True)}},
         ], stageType="yard", stageConfig=YARD_CONFIG, toolbox="yard-l4",
         starterBlocks=yard_program(False),
         solutionBlocks=yard_program(True),
         intendedSolution="Add 😮 when it's fooled, and put ❗ put it in the ! pocket inside it. Keep the repeat program under the flag.",
         success="The fooled drawing is in the ! pocket, and the right ones are in their rows.",
         hints=["From ⚡ Start, drag 😮 when it's fooled onto the canvas, next to your program.",
                "Snap ❗ put it in the ! pocket inside 😮 when it's fooled.",
                "Press ▶. Only the drawing it got wrong goes in the pocket."]),
    task("is-it-broken", "Is it broken?", "debug", 5, ["learning-from-examples", "honest-record"],
         "Run the drawings again. Is it broken?",
         "Fooled is not broken: the same drawings get the same answers, since testing never changes it.",
         "Five minutes. A classmate thinks the picture AI is broken. Before running: will it say the same as before, or "
         "something new? (Fingers.) It runs THEIR earlier tests and today's tricky drawing (or, with the practice picture "
         "AI, Lesson 1's and Lesson 3's drawings) again: the same answers. It did what it always does. If a child says “it's "
         "a bad AI” or “it's dumb”: it isn't, it only has its examples. If “now it will get everything wrong”: the drawings "
         "it got right, it still gets right.",
         [
             story("is-it-broken.jpg", "“Oh no! Did we break it?”", "What do you think?",
                   "A boy in a beanie throws up his hands, worried, beside a picture AI; a girl with a black bob rests a calm hand on it and smiles"),
             puzzle("m8l4-same"),
             slide("Fooled is not broken", "We found where it goes wrong.", "Is it broken? No!",
                   "Four cards: it is the same as before, testing did not change it; we found where it goes wrong, a kind it never saw; finding it is a person's job; the drawings it got right, it still gets right",
                   diagram="m8l4-not-broken"),
             slide("Real AI gets fooled too", "A phone finds your dog photos. It learned from examples. It can pick a wrong one.", "Has a phone ever picked the wrong photo?",
                   "A phone searching for dog: three dog photos it found, and one cat photo it picked by mistake, ringed",
                   diagram="m8l4-photo-search"),
         ]),
    task("final-check", "Checkpoint 2", "checkpoint", 4, ["learning-from-examples", "teaching-example"],
         "Answer 5 questions.", "Fooled means it never saw one drawn this way. It is not broken. It finds the most alike picture; it doesn't count corners.",
         "Four minutes. Read each question aloud; a tap answers it. Question 4 is the new idea (a person counts corners, "
         "it finds the most alike picture): if many miss it, show the “My clue, its way” slide again.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "5 Questions"}},
             question("learning-from-examples", "reason", "My turned triangle got the name Circle. Why?",
                      "It never saw one drawn this way.",
                      [("It never saw one drawn this way", "Yes! None of its examples is drawn this way."),
                       ("It can't see triangles", "It has triangle examples. Just none drawn this way."),
                       ("It picked a name it likes", "It said the name of its most alike example.")]),
             question("learning-from-examples", "apply", "My drawing fooled it. Is my picture AI broken?",
                      "No. It did what it always does. Fooled is not broken.",
                      [("No, fooled is not broken", "Right. It said the name of its most alike example, like always."),
                       ("Yes, it's broken now", "It's the same as before. Testing didn't change it."),
                       ("Yes, it's a bad AI", "It isn't bad. It only has its examples.")]),
             question("guess-then-check", "apply", "I run the same tricky drawing again. What will it say?",
                      "The same name as before. Testing didn't change it.",
                      [("The same name as before", "Yes. Same drawing, same answer."),
                       ("A new name", "Nothing changed it, so it says the same."),
                       ("The right name now", "It didn't learn. Only Teach changes it.")]),
             question("learning-from-examples", "reason", "My turned triangle still has 3 corners. Why does it fool the AI and not me?",
                      "I count corners. It finds the most alike picture.",
                      [("I count corners. It finds the most alike picture", "Right. It doesn't count corners. It looks for the most alike example."),
                       ("It can't see corners", "It sees the whole drawing. It finds the most alike example."),
                       ("It wasn't trying", "It always tries. It says the name of its most alike example.")]),
             question("learning-from-examples", "apply", "It was fooled once. Will it get every drawing wrong now?",
                      "No. The drawings it got right, it still gets right.",
                      [("No, it still gets those right", "Right. It's the same as before."),
                       ("Yes, every one", "Only one kind fooled it. The rest are the same as before."),
                       ("Yes, it gave up", "It never gives up. It's the same as before.")]),
         ]),
    task("you-did-it", "You did it!", "celebrate", 3, ["learning-from-examples", "useful-variation"],
         "You found where it goes wrong!", None,
         "Three minutes. Cheer first. Then read each big idea and the class says it back. Check each child: they point to the drawing that fooled it and say “It never saw one drawn this way.” If theirs didn't fool it: “It said the right name this time.” That's an honest result too. Then ask what fools it, and listen for: “Making it big, moved or tall and thin won't fool it. Turning it might.” Keep one tricky drawing per child: Lesson 5 tests the same drawings again. Don't promise Lesson 5 will fix it.",
         [
             story("we-found-it.jpg", "We found where it goes wrong! 🎉", "You were real AI detectives today.",
                   "The four classmates hold up their toy magnifying glasses and give a thumbs up behind their picture AI machines", kind="celebrate"),
             {"type": "recap", "say": "Say them with me!", "imageDescription": "The big ideas of Lesson 4",
              "explainer": {"term": "The big ideas ⭐", "text": "Everything you learned today:", "layout": "stack", "diagram": "m8l4-big-ideas"}},
             story("make-it-better.jpg", "Next: can we make it better? 🛠️", "Next time we teach it the kind it never saw. Then we test the same drawings again.",
                   "A girl with a ponytail feeds a blank paper into a picture AI with a glowing button on top while a boy in a striped sweater points, excited",
                   kind="cliffhanger"),
         ]),
]


lesson = {
    "id": ID,
    "thumbnail": f"{ART}/detective-look.jpg",
    "title": "Lesson 4 · Can I Find Where It Goes Wrong?",
    "subtitle": "Try to trick your picture AI, and find out why it was fooled.",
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
    "badge": "Detective",
    "outcomes": {
        "skills": ["Design a drawing to fool it", "Say why it was fooled", "Check if it is broken"],
        "concepts": ["It only learned the kinds it was shown", "Turning can fool it: the box never turns it back", "Fooled is not broken"],
        "tools": ["My picture AI"],
    },
    "tasks": tasks,
}






# The rail's teacher brief (railTeacherBrief), from a slide-by-slide teacher review (2026-11-13): the lesson's
# "before class" line; per step a short teaches line (~10 words) and two points (do · watch); per slide one
# line, at most 70 characters, for what the teacher does with THAT slide (never a repeat of its "say").
TEACHER_BRIEF = {
    "steps": {
        "detectives": {
            "points": [
                "“Tricking it is mean”? No: it shows where it goes wrong.",
                "Slide 2: they say “Circle” before the reveal. Did it fit? No."
            ],
            "slides": [
                "Two answers. “Tricking it is mean”? No: it shows where it goes wrong.",
                "They say “Circle” BEFORE the reveal. Did it fit? No.",
                "Read the three ideas. The class says each one back."
            ]
        },
        "the-kinds": {
            "points": [
                "Ask: which way do its triangles point? Kind = a way of drawing it.",
                "“It knows triangles”? No: it only has its examples."
            ],
            "slides": [
                "Ask: which way do its triangles point? “Kind” = a way of drawing."
            ],
            "teaches": "It only learned the kinds of drawing its examples showed it."
        },
        "picture-box": {
            "points": [
                "Predict first: 1 finger = alike in its box, 2 fingers = different.",
                "Answers: small, big, moved, tall and thin = alike. Turned = different."
            ],
            "slides": [
                "On a whiteboard or paper: small triangle, big box, stretched to fill.",
                "1 finger = alike in its box, 2 fingers = different. 3, 2, 1, show!",
                "Say “can fool it”, not “will fool it”.",
                "3 fingers: 3 corners. It doesn’t count them; it finds the most alike."
            ],
            "teaches": "Big or moved looks alike in its box. Turned does not."
        },
        "checkpoint-1": {
            "points": [
                "Read each question aloud.",
                "Question 2 (on its side): “It might”. The box never turns it back."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "No: big looks the same in its box.",
                "It might: the box never turns it back.",
                "No: the box stretches it. How it looks on paper doesn’t count."
            ],
            "teaches": "Its box fixes size and place, never turning."
        },
        "be-the-box": {
            "points": [
                "Paper only. On the call you are B: you draw the box and fill it.",
                "Ask: which way does it point now? Down. It never turns back."
            ],
            "slides": [
                "On the call you are B. Each child draws a small corner triangle.",
                "A turns the paper upside down. B fills a new box."
            ],
            "teaches": "Fill the box like it does: stretch it, never turn it."
        },
        "why-circle": {
            "points": [
                "Fingers first: 1 = same as Lesson 1, 2 = new. 3, 2, 1, show!",
                "Answer: same, Circle. Ask: does the starred circle look like ours?"
            ],
            "slides": [
                "Fingers first. After it runs: does the starred circle look like ours?",
                "Chant it twice. “It can’t see”? It only has its examples."
            ],
            "teaches": "It never saw one drawn this way, so it said Circle."
        },
        "fool-it": {
            "points": [
                "The child designs the drawing. Don’t suggest a trick.",
                "Not fooled is honest too. A tiny circle that fools it is a real find."
            ],
            "slides": [
                "A tiny circle CAN fool it (fat line): a real find. Show 3-4 to all."
            ],
            "teaches": "Design a drawing it never saw. Fooled or not, report it honestly."
        },
        "code-when-fooled": {
            "points": [
                "Their repeat program is ready. They add 😮 and put ❗ inside it.",
                "Fooled is not broken: we found where it goes wrong."
            ],
            "slides": [
                "Point at the waiting block. Nothing runs until it is fooled."
            ],
            "teaches": "A when block waits. Its blocks run only when its thing happens."
        },
        "is-it-broken": {
            "points": [
                "Fingers first: 1 = same answers as before, 2 = new.",
                "“It’s dumb”? It isn’t. It only has its examples."
            ],
            "slides": [
                "Ask what they think. Take two answers.",
                "Fingers first: same answers or new? Then it runs them again.",
                "“Now it gets everything wrong”? No: those are still right.",
                "Real AI learned from examples too. A wrong photo: fooled, not broken."
            ],
            "teaches": "Fooled is not broken: the same drawings get the same answers."
        },
        "final-check": {
            "points": [
                "Read each question aloud.",
                "Many miss question 4? Show the “My clue, its way” slide again."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "It never saw one drawn this way.",
                "No: fooled is not broken.",
                "The same name: testing never changes it.",
                "I count corners; it finds the most alike picture.",
                "No: the drawings it got right, it still gets right."
            ],
            "teaches": "Fooled is not broken. We count corners; it finds the most alike."
        },
        "you-did-it": {
            "points": [
                "Check each child: point to what fooled it. Not fooled? Honest too.",
                "Ask what fools it. Listen for: “Big or moved won’t. Turning might.”"
            ],
            "slides": [
                "Cheer first. They were real AI detectives.",
                "Read each big idea. The class says it back.",
                "Next time use the same device: their tricky drawing is saved there."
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
