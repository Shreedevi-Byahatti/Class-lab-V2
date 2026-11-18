"""Teach the Machine checkpoint pictures (Suneet 2026-11-14: "fix the quiz, decide the best for kids").

One source of truth for the coded picture on each checkpoint question of Lessons 1-5. Every m8lN-build.py calls
apply(lesson) before writing; run this file on its own to apply it to the lesson JSON in place.

A picture shows what a question is ABOUT, never its answer: no ✓ / ✗ where right or wrong is what is asked.
Questions with no honest picture stay words only (the LabChat safety ones, "a cat", "when do I say my thought",
and two where any drawing would lean toward a wrong answer).

  figure            kind "doodle": items (shape / look / seed / name / label), title, says (the TV), before + after
  options           label -> a picture answer (a drawing and/or a name sticker)
"""
import json, os, sys

def d(shape=None, look=None, seed=None, name=None, label=None, neat=None):
    return {k: v for k, v in dict(shape=shape, look=look, neat=neat, seed=seed, name=name, label=label).items() if v is not None}

def fig(items, title=None, says=None, before=None, after=None):
    return {k: v for k, v in dict(kind="doodle", items=items, title=title, says=says, before=before, after=after).items() if v is not None}

EXAMPLES = [d("circle", seed=3, name="Circle"), d("circle", seed=8, name="Circle"), d("triangle", seed=4, name="Triangle"), d("triangle", seed=9, name="Triangle")]
TURNED = d("triangle", look="turned", seed=11)

PICTURES = {
    "doodle-l1-meet-ai": {
        "How did the AI learn?": {"figure": fig([d("circle", seed=5)], says="Circle")},
        "What is an example?": {"options": {
            "A picture and its right name": d("triangle", seed=6, name="Triangle"),
            "A picture with no name": d("triangle", seed=6),
            "A name with no picture": d(name="Triangle")}},
        "The picture AI says Circle. The drawing is a triangle. What do you do?": {"figure": fig([d("triangle", seed=7)], says="Circle")},
        "A picture AI says Triangle for a circle. What happened?": {"figure": fig([d("circle", seed=2)], says="Triangle")},
    },
    "doodle-l2-make-examples": {
        "Which one teaches it the right name?": {"options": {
            "A circle named “Circle”": d("circle", seed=3, name="Circle"),
            "A circle named “Triangle”": d("circle", seed=3, name="Triangle"),
            "A circle with no name": d("circle", seed=3)}},
        "I want it to say “Star”. What do I give it?": {"figure": fig([d("star", seed=5)])},
        "A triangle drawing has the name “Circle”. What does it learn?": {"figure": fig([d("triangle", seed=4, name="Circle")])},
        "I made four examples but did not press Teach. Has it learned them?": {"figure": fig(EXAMPLES, title="My four examples")},
        "My two circles look different. Is that OK?": {"figure": fig([d("circle", seed=3, name="Circle"), d("circle", look="big", seed=12, name="Circle")])},
        "A circle is named Triangle. What do I fix?": {"figure": fig([d("circle", seed=8, name="Triangle")])},
        "Only example 1 is checked. Can I press Teach?": {"figure": fig([dict(EXAMPLES[0], label="checked"), *EXAMPLES[1:]], title="My four examples")},
        "Why do I check every name before Teach?": {"figure": fig(EXAMPLES, title="My four examples")},
    },
    "doodle-l3-how-it-answers": {
        "A new drawing comes in. How does the picture AI pick a name?": {"figure": fig([d("circle", seed=14, label="new"), *EXAMPLES], title="A new one, and its examples")},
        "Its examples are named Circle and Triangle. Could it ever say Star?": {"figure": fig(EXAMPLES, title="Its examples")},
        "We taught a drawing the WRONG name. We test that same drawing. What comes back?": {"figure": fig([d("triangle", seed=4, name="Circle", label="taught")])},
        "I want to find out how it does on drawings it never saw. What do I test?": {"figure": fig(EXAMPLES, title="Its examples")},
        "This drawing looks a lot like one of its examples, but it is new. Fair test?": {"figure": fig([d("circle", seed=3, name="Circle", label="its example"), d("circle", seed=21, label="new")])},
        "I test my picture AI ten times. How many examples does it have now?": {"figure": fig(EXAMPLES, title="Its examples")},
        "It says Circle for my triangle. I say “It's a triangle!” Does that teach it?": {"figure": fig([d("triangle", seed=7)], says="Circle")},
    },
    "doodle-l4-find-where": {
        "I draw my triangle really big. Could that fool it?": {"figure": fig([d("triangle", seed=4, label="its example"), d("triangle", look="big", seed=15, label="big")])},
        "I draw my triangle on its side. Could that fool it?": {"figure": fig([d("triangle", seed=4, label="its example"), d("triangle", look="side", seed=15, label="on its side")])},
        "I draw it tall and thin. Could that fool it?": {"figure": fig([d("triangle", seed=4, label="its example"), d("triangle", look="tall", seed=15, label="tall and thin")])},
        "My turned triangle got the name Circle. Why?": {"figure": fig([TURNED], says="Circle")},
        "My drawing fooled it. Is my picture AI broken?": {"figure": fig([TURNED], says="Circle")},
        "I run the same tricky drawing again. What will it say?": {"figure": fig([TURNED], says="Circle", title="Last time")},
        "My turned triangle still has 3 corners. Why does it fool the AI and not me?": {"figure": fig([TURNED], says="Circle")},
        "It was fooled once. Will it get every drawing wrong now?": {"figure": fig([TURNED], says="Circle")},
    },
    "doodle-l5-make-better": {
        "I want to see what Teach changed. After Teach, what do I run?": {"figure": fig([TURNED, d("triangle", seed=4), d("circle", seed=3)], title="Before Teach, we ran")},
        "For “after”, I draw my drawing again, but neater. Will that show what Teach changed?": {"figure": fig([dict(TURNED, label="before"), d("triangle", look="turned", neat=True, seed=11, label="neater")])},
        "A turned triangle fooled it. Which example do we add?": {"figure": fig([dict(TURNED, label="fooled it")]), "options": {
            "A new turned triangle, named Triangle": d("triangle", look="turned", seed=23, name="Triangle"),
            "One more triangle pointing up": d("triangle", seed=5, name="Triangle"),
            "The same drawing that fooled it": dict(TURNED)}},
        "Can Teach change one drawing and leave another the same?": {"figure": fig([dict(TURNED, label="drawing 1"), d("circle", seed=3, label="drawing 2")])},
        "My turned triangle said Circle before Teach and Triangle after. Better, worse or the same?": {"figure": fig([TURNED], before="Circle", after="Triangle")},
        "It's right on my four drawings now. Is it right on every drawing?": {"figure": fig([dict(TURNED, label="right"), d("triangle", seed=4, label="right"), d("circle", seed=3, label="right"), d("triangle", look="tall", seed=15, label="right")], title="My four drawings")},
    },
}

PICTURES["doodle-l6-wrong-name"] = {
    "A wobbly circle is named Circle. Is it a good example?": {"figure": fig([d("circle", seed=3, name="Circle")])},
    "One example has a wrong name. Will the picture AI notice?": {"figure": fig([d("triangle", seed=4, name="Circle")], title="One example")},
    "A triangle example is named Circle. Will every new triangle get Circle?": {"figure": fig([d("triangle", seed=4, name="Circle", label="its example"), d("triangle", seed=21, label="new")])},
    "Which example teaches it wrong?": {"options": {
        "Neat triangle, named Circle": d("triangle", neat=True, seed=5, name="Circle"),
        "Wobbly circle, named Circle": d("circle", seed=3, name="Circle"),
        "Wobbly triangle, named Triangle": d("triangle", seed=9, name="Triangle")}},
    "A triangle is named Circle. Which drawings could it fool?": {"figure": fig([d("triangle", seed=4, name="Circle")])},
    "A triangle is named Circle. Point to the part I fix.": {"figure": fig([d("triangle", seed=4, name="Circle")])},
    "After Teach, what do I run to see what changed?": {"figure": fig([d("triangle", seed=4), d("circle", seed=3), d("triangle", seed=9)], title="Before Teach, we ran")},
    "Look at the tally. How many are wrong?": {"figure": fig([d("triangle", seed=4, name="✓ right"), d("triangle", seed=9, name="✓ right"), d("triangle", seed=21, name="✗ wrong")], title="The tally")},
}

# first-AI-lesson wording (review page: "That was your coding" is odd in the first AI lesson)
FEEDBACK = {
    "doodle-l1-meet-ai": {("How did the AI learn?", "A person wrote every step"): "Steps are how code works. An AI learned from examples."},
}

def apply(lesson):
    """Puts the pictures on `lesson` (a lesson dict) in place; fails loudly on a caption or option that moved."""
    pics, fb = PICTURES.get(lesson["id"], {}), FEEDBACK.get(lesson["id"], {})
    seen = set()
    for t in lesson["tasks"]:
        for b in t.get("theory", {}).get("beats", []):
            if b.get("type") != "question":
                continue
            cap = b.get("caption")
            p = pics.get(cap)
            if p:
                seen.add(cap)
                if "figure" in p:
                    b["figure"] = p["figure"]
                labels = {o["label"]: o for o in b["options"]}
                for label, pic in p.get("options", {}).items():
                    assert label in labels, f"{lesson['id']}: no option {label!r} on {cap!r}"
                    labels[label]["doodle"] = pic
            for o in b.get("options", []):
                if (cap, o["label"]) in fb:
                    o["feedback"] = fb[(cap, o["label"])]
    missing = set(pics) - seen
    assert not missing, f"{lesson['id']}: questions not found: {sorted(missing)}"
    return lesson

if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    for lid in PICTURES:
        p = os.path.join(here, "..", "client", "src", "data", "projects", f"{lid}.json")
        lesson = json.load(open(p, encoding="utf-8"))
        apply(lesson)
        with open(p, "w", encoding="utf-8") as f:
            json.dump(lesson, f, indent=1, ensure_ascii=False)
            f.write("\n")
        print("pictures:", lid, sum(1 for c in PICTURES[lid]))
