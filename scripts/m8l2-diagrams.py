"""Teach the Machine L2 ("What do examples teach it?") coded SVGs that are not pack drawings.

Writes client/public/tiny/doodle/m8l2/*.svg. Run: python3 scripts/m8l2-diagrams.py, then node scripts/m8l-svg-tighten.cjs client/public/tiny/doodle/m8l1 client/public/tiny/doodle/m8l2
Reuses Lesson 1's drawing helpers (scripts/m8l1-diagrams.py), so the dog is the same dog.
Pack drawings (circles, triangles) are drawn live by components/concepts/DoodleM8L2Diagrams.
"""
import importlib.util
import os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location("m8l1", os.path.join(HERE, "m8l1-diagrams.py"))
d = importlib.util.module_from_spec(spec)
spec.loader.exec_module(d)  # also rewrites the L1 svgs, unchanged

OUT = os.path.join(HERE, "..", "client", "public", "tiny", "doodle", "m8l2")
os.makedirs(OUT, exist_ok=True)

# deck slide 8 · a wrong name teaches it wrong: a dog drawing named "cat" goes into the picture AI,
# and "cat" is what it learns for it
wrong = d.card(250, 250, 260, 300) + d.dog(250, 215, 1.05)
wrong += f'<rect x="185" y="330" width="130" height="50" rx="25" fill="#FFE08A" stroke="#DC2626" stroke-width="5"/>' + d.text(250, 365, "cat", 32, 800)
wrong += d.text(250, 440, "A wrong name!", 30, 800, "#DC2626")
wrong += d.arrow(410, 250, 560)
wrong += d.ai_box(710, 250, 260, 220, screen=d.tag(710, 232, "cat", 110))
wrong += d.text(710, 410, "It learns “cat”.", 30, 800)

with open(os.path.join(OUT, "wrong-name.svg"), "w") as f:
    f.write(d.svg(wrong))
print("wrote", os.path.join(OUT, "wrong-name.svg"))
