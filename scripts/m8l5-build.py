"""Builds client/src/data/projects/doodle-l5-make-better.json: Teach the Machine Lesson 5,
"Can I Make It Better?".

Source of truth for the teaching: docs/ai-studio/g1-2/teach-the-machine-decks/lesson-05 (the
learning-only deck, critiqued and final). Three ideas:
  1. Teach it the kind it is missing: a NEW example like the drawing that fooled it, right name.
  2. Test the same drawings, before and after. Only its examples changed.
  3. Changed is not always better. We haven't tried every drawing.
Built like Lessons 1 to 4 (scripts/m8l1..m8l4-build.py).

G6-8 L5 contract (measured): teach a NEW drawing of the trick's kind (its shape, drawn that way),
never the saved trick; Teach makes a new model in THIS lesson's ledger, so "before" (Lesson 4's
trial under the old model) and "after" (the new model, same pixels) both stay; no trick on the
device = the practice picture AI and Lesson 1's turned drawing; re-run what it got right and be
honest if one flips; k = 1. Every answer is real (lib/doodle/m8l5Activities, its test).
Run: python3 scripts/m8l5-build.py
"""
import json, os

ART = "/tiny/doodle/m8l5"
ID = "doodle-l5-make-better"
REV = "doodle-l5-make-better-2026-11"


def puzzle(interaction):
    """A hands-on turn in ActivityFrame (components/concepts/DoodleM8L5Activities)."""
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


# The Sorting Yard program (Release B, docs/ai-studio/g1-2/ttm-coding-yard.md): test, Teach, test again. The SAME test
# block is used twice (the first run is the BEFORE row, the second the AFTER row), so the ORDER is the lesson.
def yard_program(order):
    top = block("event_when_flag_clicked", x=40, y=40, next={"block": chain(order)} if order else None)
    if not order:
        top.pop("next")
    return {"blocks": {"languageVersion": 0, "blocks": [top]}}


YARD_ORDER = ["yard_test_all", "yard_teach", "yard_test_all"]
YARD_CONFIG = {"kind": "yard", "lesson": 5, "source": "l5-before-after", "parts": ["laps", "pocket", "teach"]}

tasks = [
    task("make-it-better", "Can we make it better?", "intro", 4, ["learning-from-examples"],
         "Look, listen and say your idea.", None,
         "Four minutes. Each child opens this lesson on the device where they made their picture AI and found a tricky "
         "drawing in Lesson 4: the lesson uses that drawing. No tricky drawing on this device: the practice picture AI and "
         "Lesson 1's turned drawing, said on screen. Ask: how could we help it with a drawing that fooled it? (2 or 3 "
         "answers; every answer is fine for now. Listen for “give it more”: the A-or-B board comes back to it.) Two "
         "mix-ups to watch for today, don't correct them yet: “more examples always make it better” and “changed means "
         "fixed”. Say “before” and “after”, never “version” or “a new AI”: it is the same picture AI, after Teach.",
         [
             story("fixers.jpg", "Today we try to make our picture AI better.", "How could we help it?",
                   "The four classmates stand behind their picture AI machines, rolling up their sleeves, ready to work"),
             slide("Remember Lesson 4", "A turned drawing can fool it.", "Why did it give the wrong name?",
                   "A triangle drawn upside down, an arrow, and the practice picture AI saying Circle; it only learned the kinds it was shown",
                   diagram="m8l5-last-time"),
             slide("Today we will learn", "Three ideas.", "Say each one with me!",
                   "Three numbered cards: teach it the kind it is missing; test the same drawings, before and after; changed is not always better",
                   diagram="m8l5-today"),
         ]),
    task("missing-kind", "The missing kind", "teach", 4, ["useful-variation", "teaching-example"],
         "Which example will help it? Point first.",
         "To help it, add an example of the kind it never had: one like the drawing that fooled it, with its right name.",
         "Four minutes. Slide 1: it only learned from the kinds it was shown; a kind is missing. Step 2 matters: draw a NEW "
         "one like it, never teach the drawing that fooled it: it would just find itself (Lesson 3) and look fixed when it "
         "isn't. Step 3: a wrong name teaches it the wrong thing. The board: A is the real mix-up, “just add one more of "
         "what it already has”. The right kind helps most. Will B fix it? We don't know yet: we test. If a "
         "child says “now it can turn drawings”: it still doesn't turn drawings; now it has an example that looks like that.",
         [
             slide("Teach it the missing kind", "Its examples, and the kind they are missing.", "Which kind is missing?",
                   "The practice picture AI's six examples and a dashed question-mark tile; three steps: find a drawing that fooled it, draw a new one like it with its right name, check the name and don't press Teach yet",
                   diagram="m8l5-missing-kind"),
             puzzle("m8l5-which"),
         ]),
    task("same-drawings", "Before and after", "teach", 3, ["guess-then-check", "honest-record"],
         "Why test the same drawings?",
         "To see what Teach changed, run the very same drawings before and after; only its examples changed.",
         "Three minutes. One: test some drawings and remember what it said. Two: press Teach. Three: test the SAME drawings "
         "again. Ask: if we tried new drawings after, could we tell what Teach did? (No!) Chant: “Same drawings. Only its "
         "examples changed.” If a child wants to redraw it neater: that is a different drawing, even if it looks the same "
         "to you. Testing doesn't teach it: running the “before” drawings changes nothing. We never teach these drawings.",
         [
             slide("Test the same drawings, before and after", "Same drawings. Only its examples changed.", "Why the same drawings?",
                   "Four drawings tested before, then Teach, then the very same four drawings tested again after",
                   diagram="m8l5-same-drawings"),
             slide("Say it with me", "Twice, together!", "Same drawings. Only its examples changed.",
                   "Two cards: say it, same drawings, only its examples changed; drawn again neater is a different drawing, run the very same one",
                   diagram="m8l5-same-chant"),
         ]),
    task("checkpoint-1", "Checkpoint 1", "checkpoint", 3, ["guess-then-check", "honest-record"],
         "Answer 3 questions.", "Only the same drawings, before and after, show what Teach changed.",
         "Three minutes. Read each question aloud; a tap answers it. Question 2 is the real mix-up: to you a neater copy is "
         "the same shape; to the picture AI it is a different drawing.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "3 Questions"}},
             question("guess-then-check", "apply", "I want to see what Teach changed. After Teach, what do I run?",
                      "The same drawings as before.",
                      [("The same drawings again", "Yes! Same drawings, before and after."),
                       ("Different drawings", "They never ran before, so we can't see what changed."),
                       ("Nothing, it is fixed", "We don't know until we test the same drawings.")]),
             question("guess-then-check", "reason", "For “after”, I draw my drawing again, but neater. Will that show what Teach changed?",
                      "No. A neater drawing is a different drawing. Run the very same one.",
                      [("No, it's a different drawing", "Right. To the picture AI it is a new drawing."),
                       ("Yes, it's the same shape", "To you, yes. To the picture AI it is a different drawing."),
                       ("Yes, neater is better", "Neater is a different drawing. Run the very same one.")]),
             question("useful-variation", "apply", "A turned triangle fooled it. Which example do we add?",
                      "A new turned triangle, named Triangle.",
                      [("A new turned triangle, named Triangle", "Yes! The kind it never had, with its right name."),
                       ("One more triangle pointing up", "It already has those. The right kind helps most."),
                       ("The same drawing that fooled it", "It would find itself and look fixed when it isn't.")]),
         ]),
    task("paper-before-after", "Paper: before and after", "unplugged", 5, ["useful-variation", "guess-then-check"],
         "Play with a partner. Before, add one example, after.",
         "On paper too, one new example of the missing kind can change the most alike example, and so the name.",
         "Five minutes, paper only. You are the picture AI: four paper examples (two circles, two triangles pointing up) with their names, where the camera sees them. Each child draws a turned triangle. BEFORE: you point to the most alike example and say its name. Then the child draws ONE new example, a turned triangle named Triangle, and you add it to your examples. AFTER: the SAME turned drawing again: point and say the name. Did it change? Also run one circle before and after. Run it with 2 or 3 children's drawings while the class watches. Nothing is saved by the app.",
         [
             story("paper-cards.jpg", "Paper game: before and after!", "Get paper and something to draw with!",
                   "Two classmates at a table lay out four blank paper cards in a row; one points at a card"),
             slide("How to play", "Before. Add one. After.", "Did the name change?",
                   "Four steps: lay out four paper examples; partner draws a turned triangle and you say the most alike example's name; add one new turned triangle named Triangle; run the same drawing again",
                   diagram="m8l5-paper-game"),
         ],
         handsOnOffScreen={"leaves": "per pair, four paper examples plus one new turned triangle, and a before and after name for the same turned drawing and one circle"}),
    task("before", "Before: test them", "practice", 5, ["guess-then-check", "honest-record"],
         "Pick the drawings to run again. Test them before Teach.",
         "The child picks the drawings to watch, including one it got right, and records each answer before Teach.",
         "Five minutes. The CHILD picks the drawings to run again; you don't hand out the list. Ask first: which will you "
         "run again, and why? The one that fooled it is required. If a child doesn't pick the circle, the board asks “What "
         "else should you check?”: a circle it got right COULD change after Teach, so it's the one to watch. The tricky "
         "drawing gives the same answer it gave in Lesson 4: same drawing, same answer. For each drawing, children press "
         "Ask it under the TV, then mark the answer right or wrong. The row at the end is where the next step starts. "
         "With the practice picture AI, nothing is saved.",
         [
             story("really-better.jpg", "Before we teach, we test.", "Which drawings will you run again?",
                   "A girl peers through a magnifying glass at her picture AI while a boy crosses his fingers"),
         ], **studio("m8l5-before")),
    task("teach-missing", "Teach the missing kind", "practice", 5, ["teaching-example", "useful-variation"],
         "Draw a new one like the drawing that fooled it. Name it. Teach.",
         "One new example of the missing kind, with its right name, is taught; the drawing that fooled it is never taught.",
         "Five minutes. Each child draws a NEW drawing like the one that fooled it: the same shape, drawn the same way. Never "
         "the saved drawing itself. Then its right name, then they check the name (a wrong name teaches it the wrong thing), "
         "then Teach. Teach is the only thing that changes it. Their picture AI now has one more example; Lesson 2's "
         "examples are kept as they were. Don't promise it will be fixed: we test to find out.",
         [
             story("teach-button.jpg", "Now we teach it.", "Is it the missing kind, with its right name?",
                   "A girl with a ponytail carefully presses a glowing button on top of her picture AI"),
         ], **studio("m8l5-teach")),
    task("after", "After: test them again", "practice", 5, ["guess-then-check", "honest-record"],
         "Run the same drawings again. Same or changed? Right or wrong?",
         "The same drawings after Teach: each is same or changed, and right or wrong; changed is not always better.",
         "Five minutes. For each drawing: before, it said ___. Will it say the same, or change? Hands: press together for "
         "same, flip for changed. Then they press Ask it under the TV, and check: right or wrong. The row at the end shows each drawing before and after. Watch for “it changed, so it's fixed!”: "
         "changed tells us it's different; now we check, is it right? Report what really happened, even “it changed "
         "nothing”. Then the four ways a drawing can go: a teaching picture. Got worse is real: a child whose tricky "
         "drawing was a small circle may see a triangle it got right turn into Circle after Teach (the new small circle "
         "became its most alike example). If it happens, report it: that is the lesson.",
         [
             puzzle("m8l5-after"),
             slide("Changed is not always better", "A drawing can stay wrong, or even get worse.", "Both of these changed. Did both get better?",
                   "Four boxes: got better (wrong to right, changed), got worse (right to wrong, changed), stayed wrong (same), stayed right (same)",
                   diagram="m8l5-four-ways"),
         ]),
    task("code-test-teach-test", "Code: test, Teach, test", "practice", 5, [],
         "Test, Teach, test again. Then press ▶.",
         "Order matters: test, Teach, then test again to see what changed.",
         "Five minutes. They just did this by hand (before, teach, after); now they build it as a program. The SAME 🧪 test block goes in twice: before 📚 Teach and after it. Say the order out loud: test, "
         "Teach, test again. The rail shows a BEFORE yard (faded) above an AFTER yard, each drawing in the same column, "
         "with a ✓ or a ✗ on each drawing. Changed is not always better: read each one. If Teach is first there is no before. Their picture AI "
         "after Teach is the one they taught; Lesson 2 is not touched. Nothing is saved to the picture AI; your panel shows what their program did.",
         [
             {"type": "concept", "say": "A program runs from the top, so the order is the plan. Test, Teach, test again.",
              "imageDescription": "The real blocks in the right order: when green flag clicked, test my drawings, Teach, test my drawings",
              "explainer": {"term": "Order matters",
                            "text": "Test, then Teach, then test the same drawings again.\nNow we can see what changed.",
                            "blocks": yard_program(YARD_ORDER)}},
         ], stageType="yard", stageConfig=YARD_CONFIG, toolbox="yard-l5",
         starterBlocks=yard_program([]),
         solutionBlocks=yard_program(YARD_ORDER),
         intendedSolution="Under the flag: 🧪 test my drawings, 📚 Teach, then 🧪 test my drawings again.",
         success="Tested, taught, then tested again: the before and after rows are both full.",
         hints=["From 🧪 Test, drag 🧪 test my drawings under the green flag.",
                "Next drag 📚 Teach under it. Then 🧪 test my drawings again, last.",
                "Test, Teach, test. The same test block twice. Press ▶."]),
    task("is-it-fixed", "Is it fixed?", "debug", 4, ["honest-record", "guess-then-check"],
         "A friend says it's fixed. Check what really happened.",
         "One drawing that stayed wrong shows it is not right on every drawing.",
         "Four minutes. A classmate says “It changed, so it's fixed! It's right on every drawing now!” The board shows the practice picture AI before and after Teach added one upside-down triangle (kind-down-1): the turned drawing got better, the one on its side stayed wrong, the circle and the tall thin one stayed right. Children sort each one. Then the row of four comes back, with a ✓ or ✗ under each: right on every drawing? No: find the ✗, the one on its side stayed wrong. The next slide adds the second half: even when all four are right, we only know about the drawings we tried. Ask what really happened, and listen for: “On these drawings it changed. One stayed wrong.”",
         [
             story("fixed-cheer.jpg", "“It changed, so it's fixed!”", "Is it? Let's check.",
                   "A boy in a striped sweater cheers with both fists up beside a picture AI; a girl with a ponytail smiles politely, not sure"),
             puzzle("m8l5-is-it-fixed"),
             slide("We tried these. Not every drawing.", "We know about these. Not about these.", "What does it say for the question marks?",
                   "Four drawings we tried, each with its before and after answer, beside twelve question-mark tiles: drawings not tried yet",
                   diagram="m8l5-not-all"),
         ]),
    task("final-check", "Checkpoint 2", "checkpoint", 4, ["honest-record", "teaching-example"],
         "Answer 5 questions.", "Changed is not always better: Teach can change one drawing and not another, and we only know what we tried.",
         "Four minutes. Read each question aloud; a tap answers it. Question 3 links to real AI: big AIs need lots of "
         "examples of every kind. Question 4 is the one to watch: changed and better are not the same.",
         [
             {"type": "concept", "assessmentIntro": True, "explainer": {"term": "Quiz time", "text": "5 Questions"}},
             question("honest-record", "apply", "After Teach, my drawing's answer changed. Is it right now?",
                      "Not always. Changed only means different. We check.",
                      [("Not always: we check", "Right. Changed only means different."),
                       ("Yes, changed means right", "It can change and still be wrong. Check it."),
                       ("No, changed means wrong", "It might be right. Check it.")]),
             question("honest-record", "reason", "Can Teach change one drawing and leave another the same?",
                      "Yes. Even one that is still wrong.",
                      [("Yes, it can", "True. One got better, another stayed the same."),
                       ("No, it changes all of them", "Some changed, some stayed the same."),
                       ("No, it changes none", "It changed the turned one. Only Teach changes it.")]),
             question("useful-variation", "apply", "A big AI must know dogs drawn every way. What does it need?",
                      "Lots of examples of every kind.",
                      [("Lots of examples of every kind", "Right. The right kind helps most, and big AIs need lots of every kind."),
                       ("Lots of the same kind", "Lots of one kind still misses the others."),
                       ("Just one good example", "One example is one kind. It needs every kind.")]),
             question("honest-record", "apply", "My turned triangle said Circle before Teach and Triangle after. Better, worse or the same?",
                      "Better. The name fits now.",
                      [("Better", "Right. Before it didn't fit; now it fits. We checked."),
                       ("Worse", "It fits now. Check the name: it's a triangle."),
                       ("The same", "The answer changed. Before Circle, after Triangle.")]),
             question("honest-record", "apply", "It's right on my four drawings now. Is it right on every drawing?",
                      "We don't know. We only tried these.",
                      [("We don't know yet", "Right. We haven't tried every drawing."),
                       ("Yes, it's fixed", "Fixed for these drawings. We haven't tried the others."),
                       ("No, it's broken", "It isn't broken. We just haven't tried the others.")]),
         ]),
    task("you-did-it", "You did it!", "celebrate", 3, ["honest-record", "useful-variation"],
         "You helped your picture AI, and checked honestly!", None,
         "Three minutes. Cheer first. Then read each big idea and the class says it back. Check each child: on their own picture AI, they say for each drawing they picked: same or changed, right or wrong. Then ask what we know, and listen for: “On these drawings it changed. We haven't tried every drawing.” “It changed nothing” is an honest answer too. Note any child who only picked drawings that fooled it; next time ask them first which one it got right. The last picture opens Lesson 6: can an example with a wrong name mislead it? Don't answer it today.",
         [
             story("high-five.jpg", "We helped it, and we checked! 🎉", "You taught it the missing kind and tested it honestly.",
                   "The four classmates laugh and high-five above their picture AI machines", kind="celebrate"),
             {"type": "recap", "say": "Say them with me!", "imageDescription": "The big ideas of Lesson 5",
              "explainer": {"term": "The big ideas ⭐", "text": "Everything you learned today:", "layout": "stack", "diagram": "m8l5-big-ideas"}},
             story("name-tag.jpg", "Next: can an example mislead it? 🏷️", "What if an example has the wrong name? Next time we find out.",
                   "A boy in a beanie studies a paper card's blank yellow name tag through a magnifying glass, one eyebrow raised",
                   kind="cliffhanger"),
         ]),
]


lesson = {
    "id": ID,
    "thumbnail": f"{ART}/really-better.jpg",
    "title": "Lesson 5 · Can I Make It Better?",
    "subtitle": "Teach your picture AI the kind it was missing, and test the same drawings before and after.",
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
    "badge": "Fixer",
    "outcomes": {
        "skills": ["Pick the drawings to test", "Teach the missing kind", "Check before and after"],
        "concepts": ["Teach it the kind it is missing", "Test the same drawings, before and after", "Changed is not always better"],
        "tools": ["My picture AI"],
    },
    "tasks": tasks,
}







# The rail's teacher brief (railTeacherBrief), from a slide-by-slide teacher review (2026-11-13): the lesson's
# "before class" line; per step a short teaches line (~10 words) and two points (do · watch); per slide one
# line, at most 70 characters, for what the teacher does with THAT slide (never a repeat of its "say").
TEACHER_BRIEF = {
    "steps": {
        "make-it-better": {
            "points": [
                "Say “before” and “after”, never “a new AI”.",
                "Don’t correct “more is better” yet. The lesson gets there."
            ],
            "slides": [
                "Take 2 or 3 ideas. Listen for “give it more”.",
                "Ask why it gave the wrong name. It never saw one drawn that way.",
                "Read the ideas. Say “after Teach”, never “a new AI”."
            ]
        },
        "missing-kind": {
            "points": [
                "Draw a NEW one like it, never the one that fooled it.",
                "A is the mix-up. B is the missing kind. Will B fix it? We test."
            ],
            "slides": [
                "Ask which kind is missing. A NEW one like it, never the same one.",
                "A (one more upright) is the mix-up. Will B fix it? We test."
            ],
            "teaches": "Add a NEW example of the kind it never had."
        },
        "same-drawings": {
            "points": [
                "Ask: could new drawings show what Teach did? No!",
                "Running the before drawings does not teach it. Only Teach does."
            ],
            "slides": [
                "Ask: could new drawings show what Teach did? (No!)",
                "Chant it twice. Running drawings does not teach it."
            ],
            "teaches": "Run the very same drawings before and after Teach."
        },
        "checkpoint-1": {
            "points": [
                "Read each question aloud.",
                "Question 2: a neater copy is a new drawing to it."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "The same drawings again. New ones can’t show what changed.",
                "No: to the picture AI, a neater copy is a new drawing.",
                "A NEW turned triangle, named Triangle: the kind it never had."
            ],
            "teaches": "Only the same drawings, before and after, show what Teach changed."
        },
        "paper-before-after": {
            "points": [
                "You are the AI, with your 4 examples. Each child draws a turned one.",
                "Also run one circle before and after."
            ],
            "slides": [
                "You are the picture AI: lay out your 4 examples, two of each.",
                "Before, then add ONE turned triangle, then after. Did it change?"
            ],
            "teaches": "On paper too, one new example can change the answer."
        },
        "before": {
            "points": [
                "The child picks the drawings. Don’t hand out a list.",
                "Pick 3: the tricky one, a circle (it could change), and one more."
            ],
            "slides": [
                "Ask first: which will you run again, and why? They choose."
            ],
            "teaches": "The child picks drawings to watch, including one it got right."
        },
        "teach-missing": {
            "points": [
                "A NEW drawing like the tricky one, never the saved one.",
                "Check the name before Teach. Don’t promise a fix."
            ],
            "slides": [
                "A NEW drawing like the tricky one, never the saved one itself."
            ],
            "teaches": "Teach one NEW example of the missing kind, with its right name."
        },
        "code-test-teach-test": {
            "points": [
                "Same test block twice. Say the order: test, Teach, test again.",
                "Changed is not fixed. Read each ✓ and ✗ with the class."
            ],
            "slides": [
                "Say the order. Move Teach to the top: no before to compare."
            ],
            "teaches": "Order matters: test, Teach, then test again to see what changed."
        },
        "after": {
            "points": [
                "Hands first: press together = same, flip over = changed.",
                "Got worse can happen. Report what really happened: that’s the lesson."
            ],
            "slides": [
                "Hands first: together = same, flip = changed. Then check.",
                "Got worse is real. If it happens, report it: that is the lesson."
            ],
            "teaches": "The same drawings after Teach: changed is not always better."
        },
        "is-it-fixed": {
            "points": [
                "Lesson 1’s drawing got better. “Another turned one” stayed wrong.",
                "We only know about the drawings we tried."
            ],
            "slides": [
                "Ask: is it fixed? Take two answers before the board.",
                "Lesson 1’s drawing got better. “Another turned one” stayed wrong.",
                "Even if all are right: we only know the drawings we tried."
            ],
            "teaches": "One drawing stayed wrong, so it is not right on every drawing."
        },
        "final-check": {
            "points": [
                "Read each question aloud.",
                "Many miss question 4? Before Circle, after Triangle: check the name."
            ],
            "slides": [
                "Read each question aloud. A tap answers it.",
                "Not always: changed means we check again.",
                "Yes: Teach can change one drawing and not another.",
                "Lots of every kind: big AIs need many examples of every kind.",
                "Better: before it didn’t fit, after it fits. We checked.",
                "We don’t know yet: we only know the drawings we tried."
            ],
            "teaches": "Changed is not always better. We only know what we tried."
        },
        "you-did-it": {
            "points": [
                "Check each child: for each drawing, same or changed? Right or wrong?",
                "Ask what we know. Listen for: “We haven’t tried every drawing.”"
            ],
            "slides": [
                "Cheer first. They helped it and checked honestly.",
                "Read each big idea. The class says it back.",
                "Take guesses. Don’t answer it: that is Lesson 6."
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
