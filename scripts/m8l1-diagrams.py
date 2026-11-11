"""Teach the Machine L1 ("What is AI?") concept diagrams: flat coded SVGs.

Writes client/public/tiny/doodle/m8l1/*.svg. Run: python3 scripts/m8l1-diagrams.py, then node scripts/m8l-svg-tighten.cjs client/public/tiny/doodle/m8l1 client/public/tiny/doodle/m8l2
Each picture carries one idea from the Lesson 1 deck (docs/ai-studio/g1-2/
teach-the-machine-decks/lesson-01). Words are drawn in code, never painted.
"""
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "client", "public", "tiny", "doodle", "m8l1")
os.makedirs(OUT, exist_ok=True)

INK = "#1E2A44"
FONT = "font-family=\"'Fredoka','Nunito','Arial Rounded MT Bold',Verdana,sans-serif\""
BG = "#FFF8EC"


def svg(body, w=960, h=540):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>'


# Every picture is shown at 0.6 of its size (scripts/m8l-svg-tighten.cjs), so these three sizes
# land on the lessons' type scale: 40 → 24px (a key word), 30 → 18px (body), 27 → 16px (a label).
def text(x, y, s, size=34, weight=700, fill=INK, anchor="middle"):
    size = 40 if size >= 36 else 30 if size >= 28 else 27
    return f'<text x="{x}" y="{y}" {FONT} font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{s}</text>'


def dog(cx, cy, s=1.0, fur="#B7793F", ear="#7A4A22", patch=None):
    """A friendly flat dog face centred on (cx, cy)."""
    g = [f'<g transform="translate({cx},{cy}) scale({s})">']
    g.append(f'<ellipse cx="-58" cy="-10" rx="24" ry="48" fill="{ear}" transform="rotate(18 -58 -10)"/>')
    g.append(f'<ellipse cx="58" cy="-10" rx="24" ry="48" fill="{ear}" transform="rotate(-18 58 -10)"/>')
    g.append(f'<circle cx="0" cy="0" r="62" fill="{fur}"/>')
    if patch:
        g.append(f'<circle cx="24" cy="-18" r="22" fill="{patch}"/>')
    g.append('<ellipse cx="0" cy="26" rx="34" ry="26" fill="#F6E6CF"/>')
    g.append(f'<circle cx="-22" cy="-12" r="8" fill="{INK}"/><circle cx="22" cy="-12" r="8" fill="{INK}"/>')
    g.append(f'<ellipse cx="0" cy="14" rx="12" ry="9" fill="{INK}"/>')
    g.append(f'<path d="M -12 32 Q 0 42 12 32" stroke="{INK}" stroke-width="4" fill="none" stroke-linecap="round"/>')
    g.append('</g>')
    return "".join(g)


def tag(cx, cy, word, w=120, fill="#FFE08A"):
    return f'<rect x="{cx - w / 2}" y="{cy - 24}" width="{w}" height="48" rx="24" fill="{fill}" stroke="{INK}" stroke-width="3"/>' + text(cx, cy + 11, word, 30, 800)


def card(cx, cy, w=200, h=200):
    return f'<rect x="{cx - w / 2}" y="{cy - h / 2}" width="{w}" height="{h}" rx="22" fill="#FFFFFF" stroke="#C9D9E8" stroke-width="4"/>'


def arrow(x1, y, x2, color="#E8731A"):
    return f'<line x1="{x1}" y1="{y}" x2="{x2 - 18}" y2="{y}" stroke="{color}" stroke-width="10" stroke-linecap="round"/><path d="M {x2 - 26} {y - 22} L {x2} {y} L {x2 - 26} {y + 22} Z" fill="{color}"/>'


def ai_box(cx, cy, w=200, h=170, screen=None):
    """A plain computer box: an AI. No face, ever."""
    b = f'<rect x="{cx - w / 2}" y="{cy - h / 2}" width="{w}" height="{h}" rx="26" fill="#EFD9B4" stroke="#A98A5E" stroke-width="4"/>'
    b += f'<rect x="{cx - w / 2 + 22}" y="{cy - h / 2 + 20}" width="{w - 44}" height="{h - 62}" rx="18" fill="#E7EAF0" stroke="#B9A8E0" stroke-width="5"/>'
    b += f'<circle cx="{cx + w / 2 - 38}" cy="{cy + h / 2 - 22}" r="10" fill="#D9A93A"/>'
    if screen:
        b += screen
    return b


DIAGRAMS = {}

# 1. A computer does what you tell it: you give the steps (left), it does each one (right).
# The steps are computer steps (click, click, draw) and the screen is a drawing app that did them.
BLUE, RED = "#2563EB", "#E5484D"
steps = [text(240, 70, "You tell it", 32, 800, "#475569"), text(740, 70, "The computer does it", 32, 800, "#475569")]
for i, label in enumerate(["Click the pencil", "Click red", "Draw a circle"]):
    y = 120 + i * 120
    steps.append(f'<rect x="60" y="{y}" width="360" height="80" rx="18" fill="{BLUE}"/>')
    steps.append(f'<circle cx="104" cy="{y + 40}" r="24" fill="#FFFFFF"/>' + text(104, y + 51, str(i + 1), 30, 800, BLUE))
    steps.append(text(262, y + 52, label, 32, 800, "#FFFFFF"))
steps.append(arrow(445, 270, 545))


def badge(x, y, n):
    return f'<circle cx="{x}" cy="{y}" r="14" fill="{BLUE}" stroke="#FFFFFF" stroke-width="3"/>' + text(x, y + 6, str(n), 16, 800, "#FFFFFF")


# the monitor
steps.append('<rect x="560" y="105" width="360" height="282" rx="22" fill="#334155"/>')
steps.append('<rect x="574" y="119" width="332" height="254" rx="12" fill="#F8FAFC"/>')
steps.append('<rect x="716" y="387" width="48" height="34" fill="#475569"/><rect x="664" y="419" width="152" height="18" rx="9" fill="#334155"/>')
# the drawing app: a tool bar (pencil + colours) over a white page
steps.append('<rect x="586" y="131" width="308" height="52" rx="10" fill="#E2E8F0"/>')
steps.append(f'<rect x="598" y="138" width="44" height="38" rx="9" fill="#FFFFFF" stroke="{BLUE}" stroke-width="3"/>')
steps.append('<g transform="translate(620,157) rotate(-45)"><rect x="-15" y="-5" width="24" height="10" rx="2" fill="#F59E0B"/><path d="M 9 -5 L 17 0 L 9 5 Z" fill="#FDE68A"/><path d="M 14 -2 L 17 0 L 14 2 Z" fill="#1E293B"/><rect x="-18" y="-5" width="4" height="10" rx="1" fill="#F472B6"/></g>')
for k, col in enumerate([RED, "#3B82F6", "#22C55E", "#FACC15"]):
    x = 690 + k * 50
    if k == 0:
        steps.append(f'<circle cx="{x}" cy="157" r="19" fill="none" stroke="{BLUE}" stroke-width="3"/>')
    steps.append(f'<circle cx="{x}" cy="157" r="13" fill="{col}"/>')
steps.append('<rect x="586" y="193" width="308" height="168" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>')
steps.append(f'<path d="M 740 222 C 785 220 800 255 796 279 C 792 310 762 332 734 330 C 700 328 682 300 684 274 C 686 246 708 223 744 224" fill="none" stroke="{RED}" stroke-width="7" stroke-linecap="round"/>')
# the step numbers, on the thing each step changed
steps.append(badge(644, 136, 1) + badge(708, 138, 2) + badge(806, 226, 3))
DIAGRAMS["steps"] = svg("".join(steps))

# 2. How did you learn what a dog is? Someone showed you dogs and said "dog".
dogs = [dog(200, 250, 1.15), dog(480, 250, 1.15, "#3B3B3B", "#1E1E1E", "#FFFFFF"), dog(760, 250, 1.15, "#E2B65C", "#B8862E")]
dogs += [tag(200, 420, "dog"), tag(480, 420, "dog"), tag(760, 420, "dog")]
DIAGRAMS["dogs"] = svg("".join(dogs))

# 3. A picture + its right name = an example.
ex = [card(170, 250), dog(170, 250, 1.0), text(170, 400, "A picture", 30, 800)]
ex += [text(320, 268, "+", 70, 800, "#E8731A"), tag(460, 250, "dog", 140), text(460, 400, "Its right name", 30, 800)]
ex += [text(600, 268, "=", 70, 800, "#E8731A")]
ex += [f'<rect x="660" y="130" width="230" height="250" rx="24" fill="#FFFFFF" stroke="#2563C9" stroke-width="6"/>', dog(775, 225, 0.9), tag(775, 335, "dog", 110)]
ex += [text(775, 430, "An example", 34, 800, "#2563C9")]
DIAGRAMS["example"] = svg("".join(ex))

# 4. People gave the AI examples. It learned from them.
learn = []
for i, (fur, ear, patch) in enumerate([("#B7793F", "#7A4A22", None), ("#3B3B3B", "#1E1E1E", "#FFFFFF"), ("#E2B65C", "#B8862E", None)]):
    y = 110 + i * 150
    learn.append(f'<rect x="90" y="{y - 60}" width="250" height="120" rx="18" fill="#FFFFFF" stroke="#C9D9E8" stroke-width="4"/>')
    learn.append(dog(160, y, 0.62, fur, ear, patch) + tag(268, y, "dog", 100))
learn.append(arrow(380, 260, 560))
learn.append(text(470, 225, "examples", 28, 800, "#C2410C"))
DIAGRAMS["ai-learns"] = svg("".join(learn + [ai_box(720, 250, 240, 200, text(720, 262, "AI", 56, 800, "#2563C9"))]))
# The same picture before the word is taught: the box has no name yet.
DIAGRAMS["ai-learns-q"] = svg("".join(learn + [ai_box(720, 250, 240, 200, text(720, 272, "?", 80, 800, "#B9A8E0"))]))

# 5. Different AIs learn different jobs.
jobs = [f'<rect x="60" y="60" width="400" height="420" rx="26" fill="#FFFFFF" stroke="#C9D9E8" stroke-width="4"/>',
        f'<rect x="500" y="60" width="400" height="420" rx="26" fill="#FFFFFF" stroke="#C9D9E8" stroke-width="4"/>']
jobs.append(text(260, 120, "Picture AI", 38, 800, "#2563C9"))
jobs.append(ai_box(260, 250, 220, 180, f'<circle cx="260" cy="228" r="40" fill="none" stroke="#E8731A" stroke-width="8"/>'))
jobs.append(tag(260, 405, "Circle", 150))
jobs.append(text(260, 462, "It names pictures.", 28, 700))
jobs.append(text(700, 120, "Talking AI", 38, 800, "#2563C9"))
jobs.append('<rect x="560" y="170" width="250" height="90" rx="30" fill="#E6F1FA" stroke="#2563C9" stroke-width="4"/>')
jobs.append('<rect x="590" y="200" width="190" height="10" rx="5" fill="#7FA6D6"/><rect x="590" y="225" width="130" height="10" rx="5" fill="#7FA6D6"/>')
jobs.append('<rect x="600" y="290" width="250" height="90" rx="30" fill="#FFE8D6" stroke="#E8731A" stroke-width="4"/>')
jobs.append('<rect x="630" y="320" width="190" height="10" rx="5" fill="#F0A574"/><rect x="630" y="345" width="150" height="10" rx="5" fill="#F0A574"/>')
jobs.append(text(700, 462, "It answers with words.", 28, 700))
DIAGRAMS["ai-jobs"] = svg("".join(jobs))

# 6. People are in charge.
charge = []
for i, label in enumerate(["Give examples", "Check answers", "Decide"]):
    cx = 170 + i * 310
    charge.append(f'<rect x="{cx - 135}" y="80" width="270" height="380" rx="26" fill="#FFFFFF" stroke="#C9D9E8" stroke-width="4"/>')
    charge.append(text(cx, 420, label, 32, 800))
# give examples: a hand-held card with a tag
charge.append(card(170, 230, 150, 150) + '<circle cx="170" cy="215" r="42" fill="none" stroke="#E8731A" stroke-width="8"/>' + tag(170, 290, "Circle", 120))
# check answers: magnifier over a check mark
charge.append(f'<circle cx="465" cy="215" r="70" fill="#E6F1FA" stroke="{INK}" stroke-width="10"/><line x1="515" y1="265" x2="565" y2="315" stroke="{INK}" stroke-width="16" stroke-linecap="round"/>')
charge.append('<path d="M 432 215 L 458 240 L 500 190" stroke="#2E9E5B" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
# decide: a raised hand with a star
charge.append('<g transform="translate(790,230)"><rect x="-40" y="-20" width="80" height="100" rx="30" fill="#F2C9A0"/>'
              '<rect x="-38" y="-90" width="18" height="80" rx="9" fill="#F2C9A0"/><rect x="-16" y="-104" width="18" height="94" rx="9" fill="#F2C9A0"/>'
              '<rect x="6" y="-98" width="18" height="88" rx="9" fill="#F2C9A0"/><rect x="28" y="-80" width="16" height="72" rx="8" fill="#F2C9A0"/>'
              '<rect x="-66" y="-6" width="34" height="18" rx="9" fill="#F2C9A0" transform="rotate(-30 -50 3)"/></g>')
DIAGRAMS["in-charge"] = svg("".join(charge))

# 7. Show me with your hands: the three checks a person makes.
hands = []
for i, (label, col, mark) in enumerate([("Fits", "#2E9E5B", "check"), ("Does not fit", "#DC2626", "cross"), ("Not sure", "#D9A93A", "wave")]):
    cx = 170 + i * 310
    hands.append(f'<rect x="{cx - 135}" y="80" width="270" height="380" rx="26" fill="#FFFFFF" stroke="{col}" stroke-width="5"/>')
    hands.append(f'<circle cx="{cx}" cy="230" r="92" fill="{col}" opacity="0.14"/>')
    if mark == "check":
        hands.append(f'<path d="M {cx - 48} 232 L {cx - 12} 268 L {cx + 52} 196" stroke="{col}" stroke-width="18" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    elif mark == "cross":
        hands.append(f'<path d="M {cx - 44} 186 L {cx + 44} 274 M {cx + 44} 186 L {cx - 44} 274" stroke="{col}" stroke-width="18" stroke-linecap="round"/>')
    else:
        hands.append(f'<path d="M {cx - 60} 230 Q {cx - 30} 190 {cx} 230 T {cx + 60} 230" stroke="{col}" stroke-width="18" fill="none" stroke-linecap="round"/>')
    hands.append(text(cx, 410, label, 34, 800, col))
DIAGRAMS["hands"] = svg("".join(hands))

# ── textbook pages for "AI can be wrong" and "Be the checker" (Suneet, 2026-11-10) ──
GREEN, AMBER, GREY = "#2E9E5B", "#D9A93A", "#94A3B8"


def sign(cx, cy, kind, r=46):
    """One of the three checker signs, in its colour."""
    col = {"check": GREEN, "cross": "#DC2626", "wave": AMBER}[kind]
    g = f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{col}" opacity="0.16"/>'
    k = r / 46
    if kind == "check":
        g += f'<path d="M {cx - 22 * k} {cy + 2 * k} L {cx - 6 * k} {cy + 18 * k} L {cx + 24 * k} {cy - 16 * k}" stroke="{col}" stroke-width="{10 * k}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    elif kind == "cross":
        g += f'<path d="M {cx - 20 * k} {cy - 20 * k} L {cx + 20 * k} {cy + 20 * k} M {cx + 20 * k} {cy - 20 * k} L {cx - 20 * k} {cy + 20 * k}" stroke="{col}" stroke-width="{10 * k}" stroke-linecap="round"/>'
    else:
        g += f'<path d="M {cx - 26 * k} {cy} Q {cx - 13 * k} {cy - 18 * k} {cx} {cy} T {cx + 26 * k} {cy}" stroke="{col}" stroke-width="{10 * k}" fill="none" stroke-linecap="round"/>'
    return g


def tri(cx, cy, s, down=False, col=INK, w=6):
    h = s * 0.87
    if down:
        return f'<path d="M {cx - s / 2} {cy - h / 2} L {cx + s / 2} {cy - h / 2} L {cx} {cy + h / 2} Z" fill="none" stroke="{col}" stroke-width="{w}" stroke-linejoin="round"/>'
    return f'<path d="M {cx} {cy - h / 2} L {cx + s / 2} {cy + h / 2} L {cx - s / 2} {cy + h / 2} Z" fill="none" stroke="{col}" stroke-width="{w}" stroke-linejoin="round"/>'


def ring(cx, cy, r, col=INK, w=6):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{col}" stroke-width="{w}"/>'


def panel(x, y, w, h, stroke="#C9D9E8"):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="24" fill="#FFFFFF" stroke="{stroke}" stroke-width="4"/>'


# Sure is not the same as right: what it said (sounding sure) beside what the drawing really is
sure = [panel(70, 70, 380, 360, "#DC2626"), text(260, 130, "It said:", 30, 700, "#475569")]
sure.append(f'<rect x="120" y="170" width="280" height="120" rx="28" fill="#FEF2F2" stroke="#DC2626" stroke-width="5"/>')
sure.append(text(260, 250, "Circle", 60, 800))
sure.append(text(260, 360, "It sounded sure.", 30, 800, "#DC2626"))
sure.append(panel(510, 70, 380, 360, GREEN) + text(700, 130, "The drawing is:", 30, 700, "#475569"))
sure.append(tri(700, 238, 120, True, INK, 9))
sure.append(text(700, 360, "a triangle", 34, 800, GREEN))
sure.append(text(480, 490, "Sure is not the same as right.", 34, 800))
DIAGRAMS["sounds-sure"] = svg("".join(sure))

# Why can an AI be wrong? Three numbered reasons, each with its picture
why = []
rows = ["It only has the examples people gave it.", "A new drawing can look different.", "It does not think or know like you."]
for i, line in enumerate(rows):
    y = 110 + i * 160
    why.append(f'<rect x="40" y="{y - 62}" width="880" height="124" rx="22" fill="#FFFFFF" stroke="#C9D9E8" stroke-width="4"/>')
    why.append(f'<circle cx="92" cy="{y}" r="26" fill="{INK}"/>' + text(92, y + 10, str(i + 1), 28, 800, "#FFFFFF"))
    why.append(text(340, y + 11, line, 29, 800, INK, "start"))
# 1: its six examples, all pointing up
for k in range(3):
    why.append(ring(158 + k * 50, 82, 16, INK, 4))
    why.append(tri(158 + k * 50, 136, 34, False, INK, 4))
# 2: a new drawing, upside down
why.append(f'<rect x="168" y="{270 - 50}" width="110" height="100" rx="16" fill="#FFF7ED" stroke="#E8731A" stroke-width="4"/>' + tri(223, 268, 62, True, INK, 6))
# 3: the plain box: no face, no thoughts
why.append(ai_box(223, 430, 128, 104))
DIAGRAMS["why-wrong"] = svg("".join(why))

# Be the checker: how to play, in four numbered steps
play = []
steps4 = ["Draw a circle", "Hold it up", "Your teacher", "You check"]
steps4b = ["or a triangle.", "", "gives it a name.", "with your hands."]
for i in range(4):
    x = 30 + i * 230
    play.append(panel(x, 70, 210, 400))
    play.append(f'<circle cx="{x + 34}" cy="104" r="22" fill="{INK}"/>' + text(x + 34, 113, str(i + 1), 26, 800, "#FFFFFF"))
    play.append(text(x + 105, 392, steps4[i], 27, 800))
    if steps4b[i]:
        play.append(text(x + 105, 428, steps4b[i], 25, 700, "#475569"))
# 1 draw: paper, a circle and a pencil
play.append(f'<rect x="70" y="160" width="130" height="160" rx="10" fill="#FFFDF5" stroke="#E2D9C2" stroke-width="4"/>' + ring(135, 230, 38, INK, 6))
play.append('<g transform="translate(205,290) rotate(-40)"><rect x="-44" y="-9" width="70" height="18" rx="3" fill="#F59E0B"/><path d="M 26 -9 L 44 0 L 26 9 Z" fill="#FDE68A"/><path d="M 37 -4 L 44 0 L 37 4 Z" fill="#1E293B"/></g>')
# 2 hold it up: the paper raised, an arrow up
play.append(f'<rect x="300" y="150" width="130" height="150" rx="10" fill="#FFFDF5" stroke="#E2D9C2" stroke-width="4"/>' + tri(365, 228, 62, False, INK, 6))
play.append(f'<path d="M 365 340 L 365 310" stroke="#E8731A" stroke-width="8" stroke-linecap="round"/><path d="M 350 318 L 365 300 L 380 318" stroke="#E8731A" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
# 3 the teacher names it: the drawing and a name tag
play.append(f'<rect x="530" y="140" width="130" height="120" rx="10" fill="#FFFDF5" stroke="#E2D9C2" stroke-width="4"/>' + tri(595, 202, 56, False, INK, 6))
play.append(tag(595, 300, "Triangle", 150))
# 4 you check: the three signs
play.append(sign(815, 160, "check", 36) + sign(815, 240, "cross", 36) + sign(815, 320, "wave", 36))
DIAGRAMS["play-steps"] = svg("".join(play))

# The three signs and what each means: about the AI's ANSWER (step 5) and about a NAME (step 6)
def legend(what):
    g = []
    for k, (kind, label, meaning, col) in enumerate([("check", "Fits", f"The {what} is right.", GREEN), ("cross", "Does not fit", f"The {what} is wrong.", "#DC2626"), ("wave", "Not sure", "I can't tell yet. That's OK!", AMBER)]):
        y = 110 + k * 160
        g.append(f'<rect x="60" y="{y - 64}" width="840" height="128" rx="24" fill="#FFFFFF" stroke="{col}" stroke-width="4"/>')
        g.append(sign(150, y, kind, 46))
        g.append(text(230, y - 6, label, 36, 800, col, "start"))
        g.append(text(230, y + 36, meaning, 29, 700, "#334155", "start"))
    return svg("".join(g))


DIAGRAMS["hand-signs"] = legend("answer")
DIAGRAMS["hand-signs-name"] = legend("name")

# Now switch jobs: round 1 and round 2
sw = []
for i, (head, rows2) in enumerate([("Round 1", [("✏️", "You draw."), ("🏷️", "Your teacher names it."), ("✋", "You check.")]),
                                     ("Round 2", [("✏️", "Your teacher draws."), ("🏷️", "You name it."), ("✋", "Your teacher checks.")])]):
    x = 60 + i * 450
    sw.append(panel(x, 60, 390, 420, "#2563C9" if i else "#C9D9E8"))
    sw.append(text(x + 195, 120, head, 38, 800, "#2563C9"))
    for k, (icon, line) in enumerate(rows2):
        y = 200 + k * 95
        sw.append(text(x + 52, y + 12, icon, 40, 400))
        sw.append(text(x + 92, y + 10, line, 28, 800, INK, "start"))

DIAGRAMS["switch-jobs"] = svg("".join(sw))

for name, body in DIAGRAMS.items():
    with open(os.path.join(OUT, f"{name}.svg"), "w") as f:
        f.write(body)
    print("wrote", name)
