/**
 * Paid Lesson 1 (doodle-l1-name-check): writes the Learn and quiz diagrams
 * from REAL data. Every drawing is a pack card's own strokes, and every
 * "Concy's AI said / matched card" is a live engine.classify run (via
 * lib/doodle/l1Puzzles.runPrepared), so a picture can never contradict the
 * model. Re-run after any pack or engine change:
 *   pnpm -F @class-lab/api exec tsx ../scripts/doodle-l1-name-check-diagrams.mts [--check]
 * --check exits 1 if a committed SVG differs from what the data now says.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { L1_FIXTURES, L1_INSPECT_OFFER, cardNumber, fixtureDoodle, nameWord, preparedCards, runPrepared } from "../client/src/lib/doodle/l1Puzzles.ts";
import type { Doodle } from "../client/src/lib/trainer/raster.ts";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../client/public/tiny/doodle/diagrams");
const INK = "#2e1065", MUTED = "#6b6385", PAPER = "#ffffff", LINE = "#e4dcf5", ACCENT = "#f59e0b", PURPLE = "#7c3aed", SOFT = "#f5f0ff";
const FONT = `font-family="Nunito, 'Trebuchet MS', system-ui, sans-serif"`;

const path = (d: Doodle, x: number, y: number, s: number) =>
  d.map((st) => `M${st.map(([px, py]) => `${(x + px * s).toFixed(1)},${(y + py * s).toFixed(1)}`).join(" L")}`).join(" ");
const strokes = (d: Doodle, x: number, y: number, s: number, color = INK, w = 5) =>
  `<path d="${path(d, x, y, s)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const card = (x: number, y: number, s: number, opts: { fill?: string; stroke?: string; sw?: number } = {}) =>
  `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.1}" fill="${opts.fill ?? PAPER}" stroke="${opts.stroke ?? LINE}" stroke-width="${opts.sw ?? 3}"/>`;
const text = (x: number, y: number, t: string, size = 26, weight = 800, color = INK, anchor = "middle") =>
  `<text x="${x}" y="${y}" ${FONT} font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${t}</text>`;
const tag = (cx: number, y: number, t: string, fill = SOFT, color = PURPLE, size = 24) => {
  const w = t.length * size * 0.62 + 32;
  return `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${size + 18}" rx="${(size + 18) / 2}" fill="${fill}"/>${text(cx, y + size + 3, t, size, 900, color)}`;
};
const svg = (w: number, h: number, body: string, title: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;
const mustDoodle = (ref: string) => { const d = fixtureDoodle(ref); if (!d) throw new Error(`missing fixture ${ref}`); return d; };
const mustRun = (ref: string) => { const r = runPrepared({ ref }, "diagram", 0); if (!r) throw new Error(`no run for ${ref}`); return r; };

const teacher = preparedCards();
const circle1 = teacher.find((c) => c.id === "l1teach-circle-1")!.doodle;
const triangle1 = teacher.find((c) => c.id === "l1teach-triangle-1")!.doodle;
const guest = mustDoodle(L1_FIXTURES.learnTriangle);
const guestRun = mustRun(L1_FIXTURES.learnTriangle);
const files: Record<string, string> = {};

// Learn 2.1: a visibly smooth outline. A polyline from the prepared model's
// sample strokes had many straight corners, contradicting this teaching point.
// This illustration teaches the human clue; it is never sent to the model.
const smoothRound = 'M320 124 C370 116 411 154 407 205 C411 251 370 291 320 292 C271 295 231 259 232 207 C229 162 267 126 320 124 Z';
for (const lit of [false, true]) {
  files[`l1n-round-edge${lit ? "" : "-hold"}.svg`] = svg(640, 460,
    card(170, 56, 300) + (lit ? `<path d="${smoothRound}" fill="none" stroke="${ACCENT}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>` : "") +
    `<path d="${smoothRound}" fill="none" stroke="${INK}" stroke-width="${lit ? 6 : 8}" stroke-linecap="round" stroke-linejoin="round"/>` +
    (lit ? tag(320, 380, "Circle") : ""),
    lit ? "A rounded drawing with its edge traced in orange and named Circle" : "An unnamed drawing with one continuous rounded edge");
}
// Learn 2.2: three corners appear one at a time (hold = no dots)
const tri = triangle1[0];
for (const n of [0, 3]) {
  const dots = tri.slice(0, n).map(([px, py], i) => `<circle cx="${170 + px * 300}" cy="${20 + py * 300}" r="24" fill="${ACCENT}"/>${text(170 + px * 300, 20 + py * 300 + 10, String(i + 1), 28, 900, "#fff")}`).join("");
  files[`l1n-three-corners${n ? "" : "-hold"}.svg`] = svg(640, 420, card(170, 20, 300) + strokes(triangle1, 170, 20, 300, INK, 7) + dots + (n ? tag(320, 345, "Triangle") : ""),
    n ? "A drawing named Triangle with its three corners numbered 1, 2, 3" : "An unnamed three-corner drawing to inspect");
}
// Learn 2.3: a person's rule, as two picture rows a child can say aloud
{
  const dots = tri.slice(0, 3).map(([px, py]) => `<circle cx="${50 + px * 150}" cy="${30 + py * 150}" r="12" fill="${ACCENT}"/>`).join("");
  const round = `<g transform="translate(125 297) scale(0.68) translate(-320 -207)"><path d="${smoothRound}" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/></g>`;
  files["l1n-person-rule.svg"] = svg(720, 400,
    `<rect x="10" y="10" width="700" height="185" rx="24" fill="#fff7e6"/>` + card(50, 30, 150) + strokes(triangle1, 50, 30, 150, INK, 6) + dots +
    text(250, 95, "3 pointy corners", 30, 900, "#92400e", "start") + text(250, 145, "→ Triangle", 34, 900, INK, "start") +
    `<rect x="10" y="205" width="700" height="185" rx="24" fill="#fff7e6"/>` + card(50, 222, 150) + round +
    text(250, 290, "Round, no corners", 30, 900, "#92400e", "start") + text(250, 340, "→ Circle", 34, 900, INK, "start"),
    "A person's rule in two rows: a triangle with its three pointy corners marked means Triangle; a round line with no corners means Circle");
}
// Unplugged: four moves the student and teacher can follow on a one-to-one video call.
files["l1n-paper-steps.svg"] = String.raw`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 260" role="img" aria-label="Four video lesson moves: draw a shape, show it on camera, the picture AI player picks the more alike named card, then check the clue together">
  <title>Draw, show, pick a card, check</title>
  <rect width="800" height="260" rx="22" fill="#faf7ff"/>
  <g font-family="Inter,Arial,sans-serif" text-anchor="middle">
    <g transform="translate(12 12)"><rect width="185" height="236" rx="18" fill="#fff" stroke="#e2d9ef" stroke-width="3"/><circle cx="92" cy="45" r="23" fill="#6c4bd0"/><text x="92" y="54" font-size="24" font-weight="800" fill="#fff">1</text><rect x="48" y="83" width="88" height="88" rx="8" fill="#fffaf1" stroke="#ccbce3" stroke-width="3"/><path d="M92 101 L122 153 L61 153 Z" fill="none" stroke="#6446be" stroke-width="6" stroke-linejoin="round"/><text x="92" y="213" font-size="24" font-weight="750" fill="#382753">Draw</text></g>
    <g transform="translate(209 12)"><rect width="185" height="236" rx="18" fill="#fff" stroke="#e2d9ef" stroke-width="3"/><circle cx="92" cy="45" r="23" fill="#6c4bd0"/><text x="92" y="54" font-size="24" font-weight="800" fill="#fff">2</text><rect x="34" y="89" width="116" height="79" rx="9" fill="#f1ebff" stroke="#ccbce3" stroke-width="3"/><rect x="64" y="103" width="56" height="51" rx="4" fill="#fff"/><path d="M92 111 L110 145 L74 145 Z" fill="none" stroke="#6446be" stroke-width="4"/><circle cx="92" cy="95" r="5" fill="#6c4bd0"/><text x="92" y="213" font-size="24" font-weight="750" fill="#382753">Show</text></g>
    <g transform="translate(406 12)"><rect width="185" height="236" rx="18" fill="#fff" stroke="#e2d9ef" stroke-width="3"/><circle cx="92" cy="45" r="23" fill="#6c4bd0"/><text x="92" y="54" font-size="24" font-weight="800" fill="#fff">3</text><rect x="18" y="92" width="68" height="68" rx="8" fill="#fff" stroke="#ccbce3" stroke-width="3"/><circle cx="52" cy="122" r="20" fill="none" stroke="#6446be" stroke-width="4"/><text x="52" y="154" font-size="12" font-weight="800" fill="#4a328e">Circle</text><rect x="99" y="92" width="68" height="68" rx="8" fill="#fff" stroke="#f4a43a" stroke-width="5"/><path d="M133 104 L152 136 L114 136 Z" fill="none" stroke="#6446be" stroke-width="4" stroke-linejoin="round"/><text x="133" y="154" font-size="12" font-weight="800" fill="#4a328e">Triangle</text><text x="133" y="182" font-size="22" font-weight="900" fill="#f4a43a">▲</text><text x="92" y="213" font-size="24" font-weight="750" fill="#382753">Pick a card</text></g>
    <g transform="translate(603 12)"><rect width="185" height="236" rx="18" fill="#fff" stroke="#e2d9ef" stroke-width="3"/><circle cx="92" cy="45" r="23" fill="#6c4bd0"/><text x="92" y="54" font-size="24" font-weight="800" fill="#fff">4</text><path d="M92 96 L139 173 L45 173 Z" fill="none" stroke="#6446be" stroke-width="6" stroke-linejoin="round"/><circle cx="92" cy="96" r="8" fill="#f4a43a"/><circle cx="139" cy="173" r="8" fill="#f4a43a"/><circle cx="45" cy="173" r="8" fill="#f4a43a"/><text x="92" y="213" font-size="24" font-weight="750" fill="#382753">Check</text></g>
  </g>
</svg>
`;
// ── Quiz-only pictures: show the situation the question is about, NEVER the answer.
// (No "name"/"picture"/"new"/"prepared"/"rule"/"matched"/"checks" labels: the child must apply the idea.)
{
  const guestD = guest, lumpy = mustDoodle(L1_FIXTURES.debugCircle), qTri = mustDoodle(L1_FIXTURES.inspectTriangle);
  // CP1 Q1: a drawing and a word, unlabeled
  files["l1n-quiz-drawing-and-word.svg"] = svg(640, 330, card(60, 30, 260) + strokes(circle1, 60, 30, 260, INK, 6) + tag(470, 140, "Circle", SOFT, PURPLE, 34),
    "A round drawing beside the word Circle");
  // CP1 Q2: six cards grouped together, one drawing set apart, no headings
  files["l1n-quiz-group-and-one.svg"] = svg(720, 330,
    `<rect x="10" y="10" width="420" height="300" rx="22" fill="${SOFT}"/>` +
    teacher.map((c, i) => card(30 + (i % 3) * 132, 30 + Math.floor(i / 3) * 140, 120) + strokes(c.doodle, 30 + (i % 3) * 132, 30 + Math.floor(i / 3) * 140, 120, INK, 4)).join("") +
    card(480, 50, 220) + strokes(qTri, 480, 50, 220, INK, 5),
    "Six cards grouped together on the left, and one drawing on its own on the right");
  // CP2 Q1: the drawing and the six cards, the matched one ringed; no words saying how
  const matchQ = cardNumber(mustRun(L1_FIXTURES.learnTriangle).matchedCardId)!;
  files["l1n-quiz-one-card-ringed.svg"] = svg(720, 400, card(280, 20, 160) + strokes(guestD, 280, 20, 160, INK, 5) + text(360, 214, "↓", 34, 900, PURPLE) +
    teacher.map((c, i) => { const x = 30 + i * 112, on = matchQ === i + 1; return card(x, 240, 100, { fill: on ? "#fff7e6" : PAPER, stroke: on ? ACCENT : LINE, sw: on ? 6 : 3 }) + strokes(c.doodle, x, 240, 100, INK, 4) + text(x + 50, 370, nameWord(c.classId), 18, 800, MUTED); }).join(""),
    "A drawing above six named cards; one card has a ring around it");
  // CP2 Q2: two ways side by side, unlabeled: corners numbered vs a drawing beside named cards
  files["l1n-quiz-two-ways.svg"] = svg(720, 300,
    `<rect x="10" y="10" width="300" height="280" rx="22" fill="#fff7e6"/>` + card(60, 40, 200) + strokes(triangle1, 60, 40, 200, INK, 5) +
    triangle1[0].slice(0, 3).map(([px, py], i) => `<circle cx="${60 + px * 200}" cy="${40 + py * 200}" r="17" fill="${ACCENT}"/>` + text(60 + px * 200, 40 + py * 200 + 7, String(i + 1), 20, 900, "#fff")).join("") +
    `<rect x="330" y="10" width="380" height="280" rx="22" fill="${SOFT}"/>` + card(350, 90, 110) + strokes(guestD, 350, 90, 110, INK, 4) + text(482, 152, "→", 34, 900, PURPLE) +
    teacher.map((c, i) => card(510 + (i % 3) * 64, 70 + Math.floor(i / 3) * 76, 58) + strokes(c.doodle, 510 + (i % 3) * 64, 70 + Math.floor(i / 3) * 76, 58, INK, 3)).join(""),
    "Left: a triangle with its corners numbered 1, 2, 3. Right: a drawing next to six small cards");
  // CP2 Q3: the lumpy drawing and what the AI said; the check is the child's job
  const lumpyRun = mustRun(L1_FIXTURES.debugCircle);
  files["l1n-quiz-lumpy-ai-says.svg"] = svg(720, 330, card(60, 30, 270) + strokes(lumpy, 60, 30, 270, INK, 6) +
    `<rect x="390" y="110" width="290" height="110" rx="22" fill="${SOFT}"/>` + text(535, 152, "The picture AI says", 22, 800, MUTED) + text(535, 198, nameWord(lumpyRun.returned), 38, 900, PURPLE),
    `A lumpy round drawing, and the picture AI saying ${nameWord(lumpyRun.returned)}`);
  // CP2 Q4 (transfer): a drawing no card is like. The picture shows only the
  // situation: the star and the AI's six named cards. It never says what the AI
  // returns; the question is what it CAN say, true for any input (k = 1, 2 names).
  const g = mustRun(L1_FIXTURES.learnTriangle);
  const star = [Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.16 : 0.38; return [0.5 + r * Math.cos(a), 0.52 + r * Math.sin(a)] as [number, number]; })];
  files["l1n-quiz-star.svg"] = svg(720, 390, card(250, 20, 220) + strokes(star, 250, 20, 220, INK, 6) + text(360, 270, "↓", 34, 900, PURPLE) +
    teacher.map((c, i) => { const x = 30 + i * 112; return card(x + 16, 285, 72) + strokes(c.doodle, x + 16, 285, 72, INK, 3) + text(x + 52, 380, nameWord(c.classId), 18, 800, MUTED); }).join(""),
    "A star drawing above the picture AI's six cards: three named Circle and three named Triangle");
  // CP2 Q5: the drawing to inspect, the child's guess and the AI's different answer
  files["l1n-quiz-guess-vs-ai.svg"] = svg(720, 330, card(50, 30, 270) + strokes(guestD, 50, 30, 270, INK, 6) +
    `<rect x="370" y="50" width="310" height="96" rx="22" fill="#eef2ff"/>` + text(525, 88, "Your guess", 20, 800, MUTED) + text(525, 128, "Circle", 30, 900, "#3730a3") +
    `<rect x="370" y="170" width="310" height="96" rx="22" fill="${SOFT}"/>` + text(525, 208, "The picture AI said", 20, 800, MUTED) + text(525, 248, nameWord(g.returned), 30, 900, PURPLE),
    `A drawing to look at, with the guess Circle and the picture AI saying ${nameWord(g.returned)}`);
}
// Puzzle B and C openers: each shows ITS OWN inputs, never Learn 5's worked drawing
// B: the two visitors' drawings the child chooses between, in the board's order
files["l1n-check-one-guess.svg"] = svg(720, 400, L1_INSPECT_OFFER.map((ref, i) =>
  card(60 + i * 340, 30, 260) + strokes(mustDoodle(ref), 60 + i * 340, 30, 260, INK, 6) + tag(190 + i * 340, 330, `Drawing ${i + 1} · no name yet`, "#eef2ff", "#3730a3", 21)).join(""),
  "Two visitors' drawings, a triangle and a circle, with no names yet");
// C: the two triangles; no result is shown (the board runs them for real)
const COMPARE = [L1_FIXTURES.findTriangle, L1_FIXTURES.findRounded];
files["l1n-compare-two.svg"] = svg(720, 360, COMPARE.map((ref, i) =>
  card(60 + i * 340, 30, 260) + strokes(mustDoodle(ref), 60 + i * 340, 30, 260, INK, 6) + tag(190 + i * 340, 310, `Drawing ${i + 1}`, "#eef2ff", "#3730a3", 22)).join(""),
  "Two triangle drawings with no names yet: one with pointy corners, one with rounded-off corners");
// Learn 5.4 + Intro 5 interim: the name appears; a person checks it
files["l1n-human-name-check.svg"] = svg(720, 440,
  card(60, 40, 260) + strokes(guest, 60, 40, 260, INK, 6) + text(190, 340, "the drawing", 22, 800, MUTED) +
  `<rect x="380" y="70" width="290" height="110" rx="22" fill="${SOFT}"/>` + text(525, 112, "The picture AI says", 22, 800, MUTED) + text(525, 160, nameWord(guestRun.returned), 40, 900, PURPLE) +
  text(525, 232, "Does the name fit?", 26, 900, INK) + tag(525, 252, "👍 Fits", "#ecfdf5", "#047857", 22) + tag(525, 308, "👎 Doesn't fit", "#fef2f2", "#b91c1c", 22) + tag(525, 364, "🤷 Not sure", "#f1f5f9", "#334155", 22),
  `A drawing, the picture AI saying ${nameWord(guestRun.returned)}, and three hand signals: fits, does not fit, not sure`);
// Quiz images
files["l1n-q-picture-and-name.svg"] = svg(640, 360, card(60, 30, 260) + strokes(circle1, 60, 30, 260, INK, 6) + text(190, 330, "picture", 24, 800, MUTED) + tag(470, 130, "Circle", SOFT, PURPLE, 34) + text(470, 230, "name", 24, 800, MUTED),
  "A circle drawing (the picture) beside the word Circle (the name)");
const dbg = mustRun(L1_FIXTURES.debugCircle);
files["l1n-q-person-check.svg"] = svg(720, 360,
  card(40, 40, 260) + strokes(mustDoodle(L1_FIXTURES.debugCircle), 40, 40, 260, INK, 6) +
  `<rect x="350" y="60" width="330" height="90" rx="20" fill="${SOFT}"/>` + text(515, 100, "The picture AI says", 22, 800, MUTED) + text(515, 136, nameWord(dbg.returned), 32, 900, PURPLE) +
  `<rect x="350" y="180" width="330" height="120" rx="20" fill="#fef2f2"/>` + text(515, 222, "The checker said", 22, 800, "#b91c1c") + text(515, 266, "👎 Doesn't fit", 26, 900, "#b91c1c"),
  `A lumpy round drawing; the picture AI says ${nameWord(dbg.returned)}; the checker marked it Doesn't fit. Which clue is right is the child's job, so no clue is shown`);

// ── The story object: her drawing (Intro, Learn 5, Puzzle D, Recap). Every
// name and card below comes from the real run, never typed in.
{
  const her = mustDoodle(L1_FIXTURES.herDrawing), herRun = mustRun(L1_FIXTURES.herDrawing);
  const herCard = teacher.find((c) => c.id === herRun.matchedCardId)!, herN = cardNumber(herRun.matchedCardId)!, herName = nameWord(herRun.returned);
  const aiBox = (x: number, y: number) => `<rect x="${x}" y="${y}" width="300" height="104" rx="22" fill="${SOFT}"/>` + text(x + 150, y + 40, "The picture AI says", 22, 800, MUTED) + text(x + 150, y + 86, herName, 36, 900, PURPLE);
  const sign = (x: number, y: number, body: string) => `<rect x="${x + 112}" y="${y + 120}" width="16" height="80" rx="4" fill="#c8a679"/><rect x="${x}" y="${y}" width="240" height="128" rx="16" fill="#fffaf0" stroke="#c8a679" stroke-width="6"/>` + body;
  // Intro 5: the lesson's question
  files["l1n-her-sign-question.svg"] = svg(720, 420, card(40, 50, 290) + strokes(her, 40, 50, 290, INK, 7) + text(185, 380, "Her drawing", 24, 800, MUTED) +
    aiBox(380, 30) + sign(410, 170, text(530, 270, "?", 84, 900, "#c8a679")) + text(530, 405, "Her sign", 22, 800, MUTED),
    `Her drawing, the picture AI saying ${herName}, and her name sign, still blank with a question mark`);
  // Learn 5.2: her drawing beside the card it matched. Hold: just the two. Reveal: the flat sides and the round card.
  // the long sides: the middle 60% of the top and bottom runs (a slight tilt is fine)
  const pts = her.flat(), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, half = (Math.max(...xs) - Math.min(...xs)) / 2;
  const side = (top: boolean) => [pts.filter(([x, y]) => (top ? y < cy : y > cy) && Math.abs(x - cx) < 0.6 * half).sort((a, b) => a[0] - b[0])];
  for (const lit of [false, true]) {
    const flats = lit ? [side(true), side(false)].map((d) => strokes(d, 60, 30, 270, ACCENT, 16)).join("") : "";
    const round = lit ? strokes(herCard.doodle, 410, 30, 270, ACCENT, 16) : "";
    files[`l1n-her-vs-card${lit ? "" : "-hold"}.svg`] = svg(740, 420,
      card(60, 30, 270) + flats + strokes(her, 60, 30, 270, INK, 7) + tag(195, 318, "Her drawing", "#eef2ff", "#3730a3", 22) +
      card(410, 30, 270) + round + strokes(herCard.doodle, 410, 30, 270, INK, 7) + tag(545, 318, `Card ${herN} · ${nameWord(herCard.classId)}`, SOFT, PURPLE, 22) +
      (lit ? text(195, 400, "Long flat sides", 26, 900, "#b45309") + text(545, 400, "Round all over", 26, 900, "#b45309") : ""),
      lit ? `Her drawing with its two long flat sides marked in orange, beside card ${herN}, a ${nameWord(herCard.classId)} card, which is round all over`
        : `Her drawing beside card ${herN}, the ${nameWord(herCard.classId)} card the picture AI matched`);
  }
  // Learn 5.4: a person checks the AI's name for her drawing
  files["l1n-her-check.svg"] = svg(720, 440, card(50, 40, 280) + strokes(her, 50, 40, 280, INK, 7) + text(190, 360, "Her drawing", 22, 800, MUTED) +
    aiBox(380, 40) + text(530, 196, "Does the name fit?", 26, 900, INK) +
    tag(530, 214, "👍 Fits", "#ecfdf5", "#047857", 22) + tag(530, 272, "👎 Doesn't fit", "#fef2f2", "#b91c1c", 22) + tag(530, 330, "🤷 Not sure", "#f1f5f9", "#334155", 22),
    `Her drawing, the picture AI saying ${herName}, and three hand signals: fits, does not fit, not sure`);
  // Puzzle D opener: the child decides; the three sign choices, none picked
  files["l1n-her-sign.svg"] = svg(720, 420, card(40, 50, 290) + strokes(her, 40, 50, 290, INK, 7) + text(185, 380, "Her drawing", 24, 800, MUTED) +
    sign(420, 40, text(540, 92, "Her sign says…", 24, 900, "#7c5a2e") + text(540, 140, "?", 44, 900, "#c8a679")) +
    tag(540, 260, "Circle", SOFT, PURPLE, 24) + tag(540, 312, "Triangle", SOFT, PURPLE, 24) + tag(540, 364, "Ask her", "#f1f5f9", "#334155", 24),
    "Her drawing and her blank name sign, with three choices: Circle, Triangle, or Ask her");
}
// Recap 1: the lesson's three ideas, in order, as pictures
{
  const p = (x: number, n: number, body: string, label: string) => `<rect x="${x}" y="10" width="230" height="300" rx="22" fill="${SOFT}"/><circle cx="${x + 34}" cy="44" r="22" fill="${PURPLE}"/>` + text(x + 34, 53, String(n), 24, 900, "#fff") + body + text(x + 115, 285, label, 21, 900, INK);
  const run = mustRun(L1_FIXTURES.learnTriangle), runCard = teacher.find((c) => c.id === run.matchedCardId)!;
  files["l1n-three-ideas.svg"] = svg(740, 320,
    p(10, 1, card(55, 70, 120) + strokes(circle1, 55, 70, 120, INK, 5) + tag(115, 205, "Circle", "#fff", PURPLE, 22), "People name cards") +
    p(255, 2, card(268, 95, 72) + strokes(guest, 268, 95, 72, INK, 4) + text(358, 141, "→", 30, 900, PURPLE) + card(378, 85, 92, { stroke: ACCENT, sw: 5 }) + strokes(runCard.doodle, 378, 85, 92, INK, 4) + tag(410, 196, nameWord(run.returned), "#fff", PURPLE, 20), "AI borrows a name") +
    p(500, 3, card(555, 70, 120) + strokes(guest, 555, 70, 120, INK, 5) + text(615, 236, "👍 👎 🤷", 30, 900, INK), "A person checks"),
    `Three ideas: people name the cards; the picture AI borrows the name of the most alike card (here ${nameWord(run.returned)}); a person checks the name`);
}

const check = process.argv.includes("--check");
let stale = 0;
for (const [name, body] of Object.entries(files)) {
  const p = join(OUT, name);
  if (check) { if (!existsSync(p) || readFileSync(p, "utf8") !== body) { console.error(`stale: ${name}`); stale++; } }
  else writeFileSync(p, body);
}
console.log(`${check ? "checked" : "wrote"} ${Object.keys(files).length} diagrams; Learn 5 guest → ${nameWord(guestRun.returned)} via card ${cardNumber(guestRun.matchedCardId)} (${guestRun.matchedCardId})`);
if (stale) process.exit(1);
