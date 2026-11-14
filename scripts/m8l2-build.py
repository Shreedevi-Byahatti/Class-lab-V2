"""Builds client/src/data/projects/doodle-l2-make-examples.json: Teach the Machine Lesson 2,
"What Do Examples Teach It?".

Source of truth for the teaching: docs/ai-studio/g1-2/teach-the-machine-decks/lesson-02 (the
learning-only deck, critiqued and final). Story: STORY-OUTLINE.md draft 2 (captions set the scene
and the goal; they never state an AI result). Built like Lesson 1 (scripts/m8l1-build.py): the
same slide, story and ActivityFrame patterns. Activities are a FIRST DRAFT for Suneet's review.

The child's examples are real: the maker board (m8l2-make-examples) and Teach (m8l2-teach) write
the child's ledger, so Lesson 3 tests the picture AI made here. The child's own picture AI is never
asked in this lesson (testing it is Lesson 3); the wrong-name board (m8l2-wrong-name) asks Lesson 1's
prepared picture AI, and every answer it shows is the real model. Every drawing on a slide is a real pack drawing, named by a
person; lib/doodle/m8l2Activities.test.ts pins which names are wrong.
Run: python3 scripts/m8l2-build.py
"""
import json, os

ART = "/tiny/doodle/m8l2"
L1ART = "/tiny/doodle/m8l1"
ID = "doodle-l2-make-examples"
REV = "doodle-l2-make-examples-2026-11"


def puzzle(interaction):
    """A hands-on turn in ActivityFrame (components/concepts/DoodleM8L2Activities)."""
    return {"type": "example", "activityLayout": True, "interaction": interaction}


def studio(interaction):
    """A step that is ALL puzzle plays its board in Studio (Suneet 2026-11-12); its LabConcepts beats are only
    the story before it, and "Let's try!" opens the board (lib/blockly/stages/DoodleStudioActivity)."""
    return {"stageType": "doodle", "stageConfig": {"mode": "activity", "activity": interaction, "activityLayout": True,
            "classes": [{"id": "circle", "label": "Circle", "emoji": "⭕"}, {"id": "triangle", "label": "Triangle", "emoji": "🔺"}]}}


def story(image, caption, say, desc):
    return {"type": "story", "image": f"{ART}/{image}", "caption": caption, "say": say, "activityLayout": True, "imageFit": "cover", "imageDescription": desc}


def slide(term, text, say, desc, image=None, diagram=None, reveal=None, points=None):
    ex = {"term": term, "text": text, "layout": "stack"}
    if image:
        ex["image"] = image
    if diagram:
        ex["diagram"] = diagram
    if reveal:
        ex["reveal"] = reveal
    if points:
        ex["points"] = points
        del ex["layout"]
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


tasks = [
    task("my-own-picture-ai", "My own picture AI", "intro", 3, ["teaching-example", "learning-from-examples"],
         "Look, listen and say your idea.", None,
         "Three minutes. Before class: every child needs paper and a crayon (step 6). Bridge from Lesson 1: ask how "
         "the picture AI learned (people gave it examples) and who gave them (somebody else, not us). Then the turn: "
         "today YOU make the examples. Read the four goals; children repeat them. Nothing is graded.",
         [
             {"type": "story", "image": f"{L1ART}/we-each-make.jpg", "caption": "Last time we said: we’ll each make one!",
              "say": "Today is the day. Each of us makes a picture AI for the Expo.", "activityLayout": True, "imageFit": "cover",
              "imageDescription": "Classmates at their desks each drawing circles with crayons, excited to make their own"},
             slide("Today we will learn", "Four big ideas.", "Say each one after me.",
                   "Four idea cards: an example is a drawing and its right name; drawings can look different and share a name; "
                   "I check every name before Teach; Teach makes my picture AI", diagram="m8l2-today"),
         ]),
    task("what-is-an-example", "What is an example?", "teach", 4, ["teaching-example"],
         "Look, listen and answer out loud.",
         "For a picture AI, an example is a drawing plus its right name, and it learns only from its examples.",
         "Four minutes. Slide 1: point to the drawing, the name, then the example; ask what it learns from a drawing with "
         "no name (no name to learn). Chorus “a drawing and its right name” twice; say “right name”, the word “right” is "
         "today’s point. Slide 2: it learns only from the examples we give it, so it can only say Circle or Triangle. "
         "Don’t explain how it picks a name (Lesson 3). The sort: “fish” and “house” are the traps.",
         [
             slide("For a picture AI, an example is…", "a drawing + its right name", "Point to the drawing. Point to the name.",
                   "A circle drawing, plus the name Circle, equals one example card", diagram="m8l2-example-parts",
                   reveal={"label": "What does it need?", "text": "It needs both parts."}),
             slide("It learns only from its examples", "It does not learn by looking around. Only from its examples.", "Where did it get its names?",
                   "The six examples with an arrow into the picture AI, then the names it can say: Circle and Triangle",
                   diagram="m8l2-only-examples", reveal={"label": "Which names can it say?", "text": "Only the names it was given: Circle and Triangle."}),
             puzzle("m8l2-could-it-say"),
         ]),
    task("same-name-right-name", "Same name, right name", "teach", 4, ["teaching-example"],
         "Look, listen and answer out loud.",
         "Drawings for one name can look different; a wrong name teaches it the wrong name.",
         "Four minutes. Slide 1: the dogs look different and are all “dog”; the triangles are real examples, all named "
         "Triangle. Never say “more different drawings make it better”. Slide 2: a dog named “cat” is a wrong name; it "
         "learns the name we give it. The board then SHOWS it, for real: a picture AI that learned from two cards (its "
         "TV is in the rail) says Triangle for a new triangle; the child taps the triangle card’s sticker to Circle and "
         "it says Circle; the child taps it back and it says Triangle again. Before each ask, the class guesses out loud. Don’t explain why that one example changed the "
         "answer (Lesson 3).",
         [
             slide("Different drawings, same name", "They look different. They all have the same right name.", "Do they all have to look the same?",
                   "Three different dogs named dog; three real triangle drawings of different sizes, each named Triangle",
                   diagram="m8l2-look-different"),
             slide("A wrong name teaches it wrong", "The drawing is a dog. The name says “cat”.", "Is that the right name?",
                   "A dog drawing with a wrong name tag, cat, goes into the picture AI, and it learns cat",
                   diagram="m8l2-wrong-name",
                   reveal={"label": "What does it learn?", "text": "It learns the name I give it. So later it could say the wrong name."}),
             puzzle("m8l2-wrong-name"),
         ]),
    task("checkpoint-1", "Checkpoint 1", "checkpoint", 3, ["teaching-example"],
         "Answer 3 questions.", "An example is a drawing and its right name; it learns only from its examples, right or wrong.",
         "Three minutes. Read each question aloud; a tap answers it. Question 2’s traps are the real mix-up “if I draw "
         "it, it will say it”.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "3 Questions"}},
             question("teaching-example", "apply", "Which one teaches it the right name?", "A circle drawing named Circle: a drawing and its right name.",
                      [("A circle named “Circle”", "Yes! A drawing and its right name."),
                       ("A circle named “Triangle”", "That name is wrong. It would learn the wrong name."),
                       ("A circle with no name", "It needs its name too.")]),
             question("teaching-example", "apply", "I want it to say “Star”. What do I give it?",
                      "Star drawings, each named Star. It only says names from its examples.",
                      [("Star drawings named “Star”", "Yes! It only says names from its examples."),
                       ("Nothing. It will just know", "It only knows names from its examples."),
                       ("I tell it the word “star”", "Saying a word doesn't teach it. Examples do.")]),
             question("teaching-example", "reason", "A triangle drawing has the name “Circle”. What does it learn?",
                      "It learns the name we gave it: Circle. A wrong name teaches it wrong.",
                      [("That it is a Circle", "Yes. It learns the name we give it, even a wrong one."),
                       ("That it is a Triangle", "It only has the name we gave it, and that was Circle."),
                       ("Nothing at all", "It learns from every example, so it learns Circle.")]),
         ]),
    task("check-every-name", "Check every name", "practice", 4, ["teaching-example", "guess-then-check"],
         "Point to the drawing, point to the name, then say if it fits.",
         "Checking an example: point to the drawing, point to the name, say if the name fits; if not, fix the name.",
         "Four minutes. Show the checking move ONCE, slowly, on slide 2. After that each child points and says it; you "
         "check WITH them, not FOR them. In the activity card 2 looks different but fits; cards 3 and 4 are the same "
         "drawing, and only the name changes. If a child says “nice drawing”, ask: “Now point to the name. Does the NAME fit?”",
         [
             slide("Our rule", "Before Teach, a person checks every name.", "Say it with me: I check every name before Teach.",
                   "The rule card, I check every name before Teach, with the three hand signs: thumbs up fits, thumbs down does not fit, wobble not sure",
                   diagram="m8l2-rule"),
             slide("How to check an example", "Point to the drawing. Point to the name. Does the name fit?", "Watch me check this one.",
                   "A triangle example named Triangle, with the three checking steps and the two outcomes: fits, keep it; does not fit, fix the name",
                   diagram="m8l2-how-to-check"),
             puzzle("m8l2-check-agree"),
         ], quietWin=True),
    task("paper-examples", "Paper examples", "unplugged", 5, ["teaching-example", "guess-then-check"],
         "Draw on paper with a partner. Name, swap, check.",
         "A person checks every name: the drawing stays, a wrong name is fixed.",
         "Five minutes, paper only. Each child draws a circle and a triangle. The partner writes a name under each "
         "(sometimes the wrong one on purpose). Swap: each child checks every name with the three hand signals and fixes "
         "a wrong one by crossing out the name, never the drawing. On the call, you are the partner. Nothing is saved by the app.",
         [
             slide("Paper time!", "Here is how to play.", "Get paper and something to draw with!",
                   "Four numbered steps: draw a circle and a triangle; your partner writes a name under each; swap papers; check every name and fix a wrong one",
                   diagram="m8l2-paper-steps"),
             slide("Swap and check", "Let’s practice one. Your partner wrote a name. Does it fit?", "Show me your sign!",
                   "A paper triangle with the name Circle written under it; which sign? After the reveal: thumbs down, the name Circle crossed out and Triangle written, keep the drawing",
                   diagram="m8l2-swap-check",
                   reveal={"label": "Let’s check", "text": "Thumbs down! Cross out the name. Write Triangle. Keep the drawing."}),
         ],
         handsOnOffScreen={"leaves": "two paper examples per child, each name checked by the partner with a hand signal, a wrong name crossed out and fixed"}),
    task("make-my-examples", "Make my examples", "practice", 7, ["teaching-example"],
         "Draw one. Tap its name. Check it. Make two circles and two triangles.",
         "Each child makes four examples, checks every name and saves each one.",
         "Seven minutes. One example at a time: draw it, tap its name, then the child points to the drawing and "
         "the name and checks it with you. Only a checked example is saved. Two for each name is today’s routine, "
         "NOT a rule of how AI works: never say “it needs 2 to learn”. Drawings may look different; the name must fit. "
         "The board will not save a name that clearly contradicts the drawing. Saved after each example.",
         [
             story("my-examples-time.jpg", "Now I make my own examples!", "For the Expo, each of us makes four: two circles and two triangles.",
                   "Three classmates at their desks drawing circles and triangles with crayons, each beside their own picture AI with a blank screen; one holds up an orange triangle"),
         ], **studio("m8l2-make-examples")),
    task("ready-for-teach", "Ready for Teach?", "debug", 4, ["guess-then-check"],
         "Check every name. Find the wrong one and fix it.",
         "Check every example before Teach, not just the first ones; fix a wrong name, keep the drawing.",
         "Four minutes. Slide 1 is the real mistake: checking the first two and stopping; after the reveal, number 4 "
         "has a wrong name. In the activity there are three cards; the wrong name is the last one, Example 3, on a drawing they have not seen. If a child finds it fast, ask: “Did you "
         "check the others as well?”",
         [
             slide("Ready to press Teach?", "A friend says: “I checked the first two. The rest look fine.”", "Thumbs up or stop?",
                   "Four examples in a row: the first two checked, the last two not checked yet; after the reveal, number 4, a triangle named Circle, is marked wrong",
                   diagram="m8l2-first-two",
                   reveal={"label": "Ready?", "text": "Stop! One has the wrong name. “Looks fine” is not checked. Check every one."}),
             puzzle("m8l2-ready-check"),
         ]),
    task("press-teach", "Teach my picture AI", "practice", 4, ["teaching-example"],
         "Ask it. Teach it. Ask it again.",
         "Teach is when it learns from my checked examples; after Teach it is my picture AI.",
         "Four minutes. Each child asks their picture AI about a new triangle first: it can't answer, it hasn't learned anything. Then they press Teach, and ask again: now it answers from their four examples. "
         "Teach makes their picture AI from those examples. Say “it learned from my examples”, never “it knows” or “it "
         "understands”. If it says the wrong name, that is real: it only knows their four. Don’t promise it will get things right: testing it fairly is Lesson 3. "
         "Their picture AI is saved with their work; Lesson 3 tests it.",
         [
             story("time-to-teach.jpg", "Every name is checked. Time to press Teach!", "What will Teach do?",
                   "Two classmates at a desk: four checked drawings in a row, two circles and two triangles, each with its tag; one girl's finger is about to press the glowing Teach button on her picture AI"),
             slide("Teach makes my picture AI", "Teach is when it learns from my examples.", "What do we do before Teach?",
                   "Four checked examples, then Teach, then my picture AI", diagram="m8l2-press-teach"),
             puzzle("m8l2-teach"),
         ]),
    task("final-check", "Checkpoint 2", "checkpoint", 4, ["teaching-example", "guess-then-check"],
         "Answer 5 questions.", "Examples need right names, every name is checked before Teach, and Teach makes my picture AI.",
         "Four minutes. Read each question aloud; a tap answers it. Question 4 is the real mistake (checking only some): "
         "any wrong first answer is worth a quick re-check of the ready-for-Teach slide.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "5 Questions"}},
             question("teaching-example", "apply", "I made four examples but did not press Teach. Has it learned them?",
                      "Not yet. Teach is when it learns.",
                      [("Not yet", "Right. Teach is when it learns."),
                       ("Yes, it saw me draw", "Drawing makes an example. It learns when I press Teach."),
                       ("Yes, they are saved", "Saved is not learned. Teach is when it learns.")]),
             question("teaching-example", "apply", "My two circles look different. Is that OK?", "Yes. Drawings can look different and share a name.",
                      [("Yes, if each name fits", "Right. Drawings can look different. The name must fit."),
                       ("No, they must look the same", "They can look different. Each one needs its right name."),
                       ("No, give one a new name", "Both are circles, so both are named Circle.")]),
             question("guess-then-check", "apply", "A circle is named Triangle. What do I fix?", "The name. Keep the drawing; fix the name.",
                      [("Its name", "Yes! Keep the drawing. Fix the name."),
                       ("The drawing", "The drawing is fine. The name is wrong."),
                       ("Nothing", "A wrong name teaches it wrong. Fix it.")]),
             question("guess-then-check", "apply", "Only example 1 is checked. Can I press Teach?", "Not yet. Check all four first.",
                      [("Not yet: check all four", "Right. Every name, every time."),
                       ("Yes, one is enough", "One is not all. Check every name."),
                       ("Yes, they look fine", "“Looks fine” is not checked. Check every one.")]),
             question("learning-from-examples", "reason", "Why do I check every name before Teach?", "A wrong name teaches it wrong.",
                      [("A wrong name teaches it wrong", "Yes! It learns the names I give it."),
                       ("To make the drawings pretty", "The drawing can look any way. The NAME must fit."),
                       ("Teach checks them for me", "Teach does not check. A person checks.")]),
         ]),
    # the Tiny ending in one step (like Lesson 1): the painted closure, the big ideas, then the hook to Lesson 3
    task("you-did-it", "You did it!", "celebrate", 3, ["teaching-example", "guess-then-check"],
         "You made your own picture AI!", None,
         "Three minutes. Cheer first. Then read each big idea and the class says it back. Check each child: they point to one of their examples, the drawing then the name, and sign if it fits. Then ask why, and listen for: “It learns the name I give it. If the name is wrong, it learns the wrong name.” The last picture opens Lesson 3: trying it with new drawings. Don’t promise it will be right.",
         [
             {"type": "celebrate", "image": f"{ART}/you-made-it.jpg", "caption": "You made your own picture AI! 🎉",
              "say": "You drew your examples, checked every name and pressed Teach. It learned from your examples.",
              "activityLayout": True, "imageFit": "cover",
              "imageDescription": "The four classmates, each with their own picture AI switched on, every screen showing that child's own two circles and two triangles, thumbs up"},
             {"type": "recap", "say": "Say them with me!", "imageDescription": "The four big ideas of Lesson 2",
              "explainer": {"term": "The big ideas ⭐", "text": "Everything you learned today:", "layout": "stack", "diagram": "m8l2-big-ideas"}},
             {"type": "cliffhanger", "image": f"{ART}/try-it-next.jpg", "caption": "Next: try it with new drawings! 🔍",
              "say": "At the Expo, visitors will draw for it. Next time, we try it. What will it say?",
              "activityLayout": True, "imageFit": "cover",
              "imageDescription": "At the Expo, a visitor holds up a new purple triangle drawing to two classmates' picture AI; its screen is still blank"},
         ]),
]


lesson = {
    "id": ID,
    "thumbnail": f"{ART}/time-to-make.jpg",
    "title": "Lesson 2 · What Do Examples Teach It?",
    "subtitle": "Make examples for your own picture AI, check every name, and press Teach.",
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
    # no `mentor`: a live teacher leads the class (Suneet, 2026-11-10). Concy stays in LabChat.
    "status": "teacher-preview",
    "badge": "Teacher",
    "outcomes": {
        "skills": ["Make an example: a drawing and its right name", "Check every name before Teach", "Press Teach to make my picture AI"],
        "concepts": ["An example is a drawing and its right name", "A wrong name teaches it wrong", "Teach makes my picture AI"],
        "tools": ["My picture AI"],
    },
    "tasks": tasks,
}








# The rail's teacher brief (railTeacherBrief), from a slide-by-slide teacher review (2026-11-13): the lesson's
# "before class" line; per step a short teaches line (~10 words) and two points (do · watch); per slide one
# line, at most 70 characters, for what the teacher does with THAT slide (never a repeat of its "say").
TEACHER_BRIEF = {
    "steps": {
        "my-own-picture-ai": {
            "points": [
                "Ask: who gave the last picture AI its examples? Today, you do.",
                "Read the four ideas; the class repeats each. Nothing is graded."
            ],
            "slides": [
                "Ask: who gave the last picture AI its examples? (Not us.)",
                "Read the four ideas. The class repeats each one."
            ]
        },
        "what-is-an-example": {
            "points": [
                "Say together twice: “a drawing and its right name”.",
                "Board: fish and house go in Never. It says only its names."
            ],
            "slides": [
                "Ask: what does it learn from a drawing with no name?",
                "Stress “only”: it can say just Circle or Triangle.",
                "Fish and house: Never. Only Circle could. It says only its names."
            ],
            "teaches": "It learns only from examples: a drawing plus its right name."
        },
        "same-name-right-name": {
            "points": [
                "Before each ask on the board, the class guesses out loud.",
                "Board: the Circle sticker makes it say Circle. Don’t say why."
            ],
            "slides": [
                "The triangles are real examples, all named Triangle.",
                "Point at “cat”: it learns the name we give it.",
                "Guesses out loud before each ask. Don’t explain why yet (Lesson 3)."
            ],
            "teaches": "Drawings can look different. A wrong name teaches it wrong."
        },
        "checkpoint-1": {
            "points": [
                "Read each question aloud.",
                "Question 2: saying a word doesn’t teach it. Examples do."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "A circle named “Circle”: the name must fit the drawing.",
                "Star drawings named “Star”. It can’t just know.",
                "It learns Circle: it learns the name we give it."
            ],
            "teaches": "It learns only its examples, and the names we gave them."
        },
        "check-every-name": {
            "points": [
                "Show the move once, slowly: point to drawing, name, then fits?",
                "Card 3 is wrong (circle named Triangle). Card 2 looks odd but fits."
            ],
            "slides": [
                "The class says the rule with you, twice.",
                "Show the move once, slowly: drawing, name, fits?",
                "Card 3 is wrong (circle named Triangle). Card 2 looks odd but fits."
            ],
            "teaches": "Point to the drawing, point to the name: does it fit?"
        },
        "paper-examples": {
            "points": [
                "On the call you’re the partner: say a name, the child writes it.",
                "Everyone signs first. Cross out the name, never the drawing."
            ],
            "slides": [
                "On the call you’re the partner: say a name, the child writes it.",
                "Everyone signs first. Reveal. Cross out the name, never the drawing."
            ],
            "teaches": "A person checks every name. Fix the name, keep the drawing."
        },
        "make-my-examples": {
            "points": [
                "One at a time: draw, name, check. Never say “it needs 2 to learn”.",
                "“Look again”? They tapped the wrong check. Point: drawing, then name."
            ],
            "slides": [
                "One at a time: draw it, name it, check it together."
            ],
            "teaches": "Four examples, every name checked before they are saved."
        },
        "ready-for-teach": {
            "points": [
                "Slide 1: thumbs up = ready, down = stop. Reveal: number 4 is wrong.",
                "Board: the last one, Example 3, is wrong. Each child finds it alone."
            ],
            "slides": [
                "Thumbs up or stop first. Then reveal: number 4 is wrong.",
                "The wrong one is the last, Example 3 of 3. Let them find it."
            ],
            "teaches": "Check every example before Teach, not just the first ones."
        },
        "press-teach": {
            "points": [
                "Ask first: it can’t answer yet. Then Teach, then ask again.",
                "Say “it learned from my examples”, never “it knows”."
            ],
            "slides": [
                "Ask what Teach will do. Take two answers.",
                "Ask first: it can’t answer yet. Then Teach, then ask again.",
                "A wrong answer is real. Don’t promise it will be right."
            ],
            "teaches": "Teach makes my picture AI from my checked examples."
        },
        "final-check": {
            "points": [
                "Read each question aloud.",
                "Wrong on question 4? Go back to step 8, Ready for Teach?"
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "Not yet: only Teach makes it learn.",
                "Yes: drawings can look different if each name fits.",
                "Fix the name, never the drawing.",
                "The real mistake: check all four, not just one.",
                "A wrong name teaches it wrong."
            ],
            "teaches": "Check every name, then Teach makes my picture AI."
        },
        "you-did-it": {
            "points": [
                "Check each child: point to a drawing, then its name. Does it fit?",
                "Ask why. Listen for: “A wrong name teaches it the wrong name.”"
            ],
            "slides": [
                "Cheer first. They made their own picture AI.",
                "Read each big idea. The class says it back.",
                "Next time we try it. Don’t promise it will be right."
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
