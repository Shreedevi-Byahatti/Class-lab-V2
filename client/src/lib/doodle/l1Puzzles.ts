/**
 * Paid Lesson 1 (doodle-l1-name-check, build contract 13): the four Studio
 * puzzles and the Debug checker, as pure data + one real model call.
 *
 * Truth rules this file enforces (DoodleBench.tsx:21-23 and contract 13):
 *  - Every stated answer is the REAL prepared model: engine.classify, k = 1,
 *    over the doodle-l1-teacher pack. Nothing here authors an answer.
 *  - A run stores the matched card AT RUN TIME and is never recomputed.
 *  - No confidence, closeness or "why that card won" ever leaves this file:
 *    L1Run has no similarity field, on purpose. The closest-card margins are
 *    too small (0.007 between the top two for the tray circle) to explain.
 *  - A prediction is not an answer. Nothing scores it.
 *
 * Persistence is not ours: DoodleL1Puzzle hands each L1Evidence to the host
 * (onEvidence), which stores it beside the ledger, opaque. So every item
 * carries a stable `id` (a resave of the same action reuses it) and `at`.
 */
import { classify, type Example } from "../trainer/engine";
import { getPack, packExample, type PackCard } from "../trainer/packs";
import { packPixels } from "../trainer/pack64";
import { rasterize, type Doodle, type Stroke } from "../trainer/raster";
import { isBlank, strokesToPixels } from "../trainer/strokes";

export const L1_LESSON_ID = "doodle-l1-name-check";
export const L1_LESSON_VERSION = "doodle-l1-name-check-2026-11";
export const L1_MODEL_ID = "doodle-l1-teacher";
export const L1_CLASSES = ["circle", "triangle"] as const;
export type L1Name = (typeof L1_CLASSES)[number];
export type L1PuzzleId = "namer" | "inspect" | "compare" | "debug" | "pair" | "sign";

/** Every input a puzzle runs or shows, as "packId/cardId" (the host renders
 *  fixtures from this ref). Results are pinned in l1PaidFixtures.test.ts. */
export const L1_FIXTURES = {
  /** Learn 5's worked example only. Puzzle B must not reuse it. */
  learnTriangle: "doodle-l1-name-check/l1n-guest-triangle",
  /** A second drawing from the visitor. The opening's round drawing has its
   *  own fixture; do not present these different pictures as the same work. */
  herDrawing: "doodle-l1-name-check/l1n-her-drawing",
  /** Puzzle B: the child picks ONE visitor's drawing to check. */
  inspectTriangle: "doodle-l1-tray/l1tray-triangle-1",
  inspectCircle: "doodle-l1-tray/l1tray-circle-1",
  /** Puzzle C ("One change, new name"): two triangles. The pointy one gets
   *  Triangle (card 4); rounding off its corners gets Circle (card 2) on the
   *  real model. Both are found by running them, never scripted. */
  findRounded: "doodle-l1-name-check/l1n-namer-between",
  findTriangle: "doodle-l1-name-check/l1n-find-triangle",
  debugCircle: "doodle-l1-name-check/l1n-debug-lumpy-circle",
  namer: ["doodle-l1-name-check/l1n-namer-circle", "doodle-l1-name-check/l1n-namer-triangle", "doodle-l1-name-check/l1n-her-drawing"],
} as const;
export const L1_INSPECT_OFFER = [L1_FIXTURES.inspectTriangle, L1_FIXTURES.inspectCircle] as const;
/** Her drawing is not offered here: it is the story's object, kept for Step 10's sign (N7). */
export const L1_FIND_OFFER = [L1_FIXTURES.findTriangle, L1_FIXTURES.findRounded] as const;
export const L1_FIND_GOAL: L1Name = "triangle";
/** Puzzle C runs both drawings, in either order. */
export const L1_FIND_TRIES = 2;
/** "What changed?" between the two triangles. The corners did. Both have
 *  three sides and the same ink, so those two are honestly wrong. "The size"
 *  is NOT offered: rounding the corners made the drawing smaller (pointy span
 *  0.51, rounded 0.41), so a child who sees a size change is right. */
export type FindChange = "corners" | "sides" | "color";
export const L1_FIND_CHANGES: readonly FindChange[] = ["corners", "sides", "color"];
export const changeWord = (c: FindChange) => c === "corners" ? "The corners" : c === "sides" ? "How many sides" : "The line color";
export const CHANGE_LOOK_AGAIN = "Count the sides: both have three. Look at the corners: one is pointy, one is round.";

export function fixtureCard(ref: string): PackCard | null {
  const [packId, cardId] = ref.split("/");
  return getPack(packId)?.cards.find((c) => c.id === cardId) ?? null;
}

/** The six prepared cards, in the order the lesson numbers them (1–6). */
export function preparedCards(): PackCard[] {
  return getPack(L1_MODEL_ID)?.cards ?? [];
}
let examplesCache: Example[] | null = null;
function preparedExamples(): Example[] {
  if (!examplesCache) examplesCache = preparedCards().map(packExample);
  return examplesCache;
}
/** The prepared model's version: its exact card list. A change to the pack
 *  changes this string, so an old run is never read as the new model's. */
export const L1_MODEL_VERSION = `${L1_MODEL_ID}@${preparedCards().map((c) => c.id).join(",")}`;

/** "Circle card 2": how the lesson names a prepared card to a child. */
export function cardLabel(cardId: string | null | undefined): string | null {
  const cards = preparedCards();
  const card = cards.find((c) => c.id === cardId);
  if (!card) return null;
  const n = cards.filter((c) => c.classId === card.classId).indexOf(card) + 1;
  return `${nameWord(card.classId)} card ${n}`;
}
export function cardNumber(cardId: string | null | undefined): number | null {
  const i = preparedCards().findIndex((c) => c.id === cardId);
  return i < 0 ? null : i + 1;
}
export const nameWord = (id: string | null | undefined) => id === "circle" ? "Circle" : id === "triangle" ? "Triangle" : id === "unsure" ? "Not sure" : "No answer";

export type L1Run = {
  runId: string;
  inputId: string;
  inputSource: "fixture" | "child";
  /** child inputs only: the packed 32×32 drawing (lib/trainer/pack64) */
  inputB64?: string;
  modelId: typeof L1_MODEL_ID;
  modelVersion: string;
  lessonVersion: string;
  returned: L1Name;
  matchedCardId: string;
  at: number;
};

export type L1Input = { ref: string } | { childId: string; strokes: Stroke[] };

/** Ink below this is "nothing drawn yet", never a run. */
export function hasInk(strokes: Stroke[]): boolean {
  return strokes.some((s) => s.length > 1) && !isBlank(strokesToPixels(strokes));
}

/** One real prepared-model run. Null only when there is nothing to run. */
export function runPrepared(input: L1Input, runId: string, at: number): L1Run | null {
  let pixels: Float32Array, inputId: string, inputSource: L1Run["inputSource"];
  if ("ref" in input) {
    const card = fixtureCard(input.ref);
    if (!card) return null;
    pixels = rasterize(card.doodle); inputId = input.ref; inputSource = "fixture";
  } else {
    if (!hasInk(input.strokes)) return null;
    pixels = strokesToPixels(input.strokes); inputId = input.childId; inputSource = "child";
  }
  const v = classify(preparedExamples(), [...L1_CLASSES], pixels, 1);
  if (!v || !v.nearestId) return null;
  return {
    runId, inputId, inputSource, ...(inputSource === "child" ? { inputB64: packPixels(pixels) } : {}),
    modelId: L1_MODEL_ID, modelVersion: L1_MODEL_VERSION, lessonVersion: L1_LESSON_VERSION,
    returned: v.classId as L1Name, matchedCardId: v.nearestId, at,
  };
}

/* ── the child's marks ──────────────────────────────────────────────────── */
/** "flat": a straight side. Offered where a drawing really has one and the
 *  honest clue may be it (her drawing in Step 4: "Not sure" because of its
 *  long flat sides). Without it a flat-side clue was saved as a round edge. */
export type ClueKind = "edge" | "corner" | "flat";
/** A clue is a kind plus where the child put it (0..1 on the picture). */
export type Clue = { kind: ClueKind; x: number; y: number };
export type NameChoice = L1Name | "unsure";
export type FitJudgment = "fits" | "doesnt-fit" | "unsure";

/* ── where a tap lands on the line (review R1: a mark is checked, tolerantly) ─
 * A child's tap is never exact, so a mark SNAPS to the drawing: a corner mark
 * to the nearest corner, a round-edge mark to the nearest point of the line.
 * Then the page states what is really there. Feedback about the child's own
 * mark is computed from the mark, never assumed (rubric 22, child copy).
 * Works on fixtures and on a child's own strokes alike. */
export type LinePart = "corner" | "round" | "straight";
/** Taps further than this from any line are "not on the drawing". */
export const TAP_TOLERANCE = 0.1;
/** A corner mark snaps to a corner this close to the tap. */
export const CORNER_TOLERANCE = 0.16;
const STEP = 0.01;
function resample(doodle: Doodle): [number, number][][] {
  return doodle.filter((s) => s.length > 1).map((s) => {
    const out: [number, number][] = [s[0]];
    let carry = 0;
    for (let i = 1; i < s.length; i++) {
      const [x0, y0] = s[i - 1], [x1, y1] = s[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      let t = STEP - carry;
      while (t <= len) { out.push([x0 + ((x1 - x0) * t) / len, y0 + ((y1 - y0) * t) / len]); t += STEP; }
      carry = len - (t - STEP);
    }
    return out;
  });
}
/** How much the line turns at point i, in degrees, over `w` steps each side. */
const isClosed = (s: [number, number][]) => s.length > 8 && Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < 0.08;
function turnAt(s: [number, number][], i: number, w: number): number {
  const closed = isClosed(s);
  // the loose end of an open line is not a bend: a pen that runs past its start is not a corner
  if (!closed && (i < w || i >= s.length - w)) return 0;
  const at = (k: number) => closed ? s[((k % s.length) + s.length) % s.length] : s[k];
  const a = at(i - w), p = at(i), b = at(i + w);
  const d1 = Math.atan2(p[1] - a[1], p[0] - a[0]), d2 = Math.atan2(b[1] - p[1], b[0] - p[0]);
  let d = Math.abs(d2 - d1) * (180 / Math.PI);
  if (d > 180) d = 360 - d;
  return d;
}
/** Corners: where the line turns sharply over a short stretch (local peaks). */
export function cornersOf(doodle: Doodle): [number, number][] {
  const out: [number, number][] = [];
  for (const s of resample(doodle)) {
    const turns = s.map((_, i) => turnAt(s, i, 10));
    s.forEach((p, i) => {
      if (turns[i] < CORNER_TURN) return;
      if (out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.12)) return;
      // the peak of this bend, not its first sharp point
      let best = i;
      for (let k = i; k < Math.min(s.length, i + 12); k++) if (turns[k] > turns[best]) best = k;
      out.push(s[best]);
    });
  }
  return out;
}
const CORNER_TURN = 80;
/** What part of the line is at a point: a corner, a round stretch or a straight one. */
export function partAt(doodle: Doodle, x: number, y: number): { x: number; y: number; part: LinePart; dist: number } | null {
  let best: { s: [number, number][]; i: number; d: number } | null = null;
  for (const s of resample(doodle)) s.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (!best || d < best.d) best = { s, i, d }; });
  if (!best) return null;
  const { s, i, d } = best as { s: [number, number][]; i: number; d: number };
  const p = s[i];
  const corners = cornersOf(doodle);
  if (corners.some((c) => Math.hypot(c[0] - p[0], c[1] - p[1]) < 0.06)) return { x: p[0], y: p[1], part: "corner", dist: d };
  return { x: p[0], y: p[1], part: bendAt(s, i, corners) >= ROUND_BEND ? "round" : "straight", dist: d };
}
/** How far the line bows away from a straight ruler laid along it (±0.15 of
 *  line, stopping short of a corner). A circle bows about 0.04 even with a
 *  wobbly hand; a ruled side bows 0. Wobble only adds bow, never removes it. */
function bendAt(s: [number, number][], i: number, corners: [number, number][]): number {
  const closed = isClosed(s), w = 15;
  const at = (k: number) => closed ? s[((k % s.length) + s.length) % s.length] : s[k];
  const nearCorner = (q: [number, number]) => corners.some((c) => Math.hypot(c[0] - q[0], c[1] - q[1]) < 0.04);
  let lo = i, hi = i;
  while (lo > i - w && (closed || lo > 0) && !nearCorner(at(lo - 1))) lo--;
  while (hi < i + w && (closed || hi < s.length - 1) && !nearCorner(at(hi + 1))) hi++;
  const a = at(lo), b = at(hi), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 0.06) return 0;
  let max = 0;
  for (let k = lo; k <= hi; k++) { const q = at(k); max = Math.max(max, Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / len); }
  return max;
}
const ROUND_BEND = 0.02;

export type SnapResult =
  | { ok: true; clue: Clue; onFeature: boolean; part: LinePart }
  | { ok: false; reason: "off-line" };
/** Snap a tap to the drawing for a clue of `kind`, and say what is really there. */
export function snapClue(doodle: Doodle, kind: ClueKind, x: number, y: number): SnapResult {
  const here = partAt(doodle, x, y);
  if (!here || here.dist > TAP_TOLERANCE) return { ok: false, reason: "off-line" };
  if (kind === "corner") {
    const near = cornersOf(doodle).map((c) => ({ c, d: Math.hypot(c[0] - x, c[1] - y) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d <= CORNER_TOLERANCE) return { ok: true, clue: { kind, x: near.c[0], y: near.c[1] }, onFeature: true, part: "corner" };
    return { ok: true, clue: { kind, x: here.x, y: here.y }, onFeature: false, part: here.part };
  }
  // a wobbly hand leaves a few flat-looking stretches on a circle; a person
  // still sees a round line, so a drawing that is round nearly all the way
  // round (and has no corner) counts as round wherever the mark lands
  const part = here.part === "straight" && mostlyRound(doodle) ? "round" : here.part;
  return { ok: true, clue: { kind, x: here.x, y: here.y }, onFeature: part === (kind === "flat" ? "straight" : "round"), part };
}
/** Does the drawing have a straight stretch a person would call a flat side? */
export function hasFlatSide(doodle: Doodle): boolean {
  if (mostlyRound(doodle)) return false;
  return resample(doodle).flat().some(([x, y]) => partAt(doodle, x, y)?.part === "straight");
}
function mostlyRound(doodle: Doodle): boolean {
  if (cornersOf(doodle).length) return false;
  const pts = resample(doodle).flat();
  const round = pts.filter(([x, y]) => partAt(doodle, x, y)?.part === "round").length;
  return pts.length > 0 && round / pts.length >= 0.85;
}
/** One true sentence about a placed mark. */
export function snapLine(kind: ClueKind, r: SnapResult): string {
  if (!r.ok) return "Tap on the line of the drawing.";
  if (r.onFeature) return kind === "corner" ? "Yes, that is a corner. Two lines meet there." : kind === "flat" ? "Yes, that side is flat. Circles have no flat sides." : "Yes, the line curves round there.";
  if (kind === "corner") return r.part === "round" ? "That part curves round. A corner is where two lines meet." : "That part is a straight side. A corner is where two lines meet.";
  if (kind === "flat") return r.part === "corner" ? "That is a corner. A flat side is a straight part of the line." : "That part curves round. A flat side is straight.";
  return r.part === "corner" ? "That is a corner. A round edge curves with no point." : "That part is straight. A round edge curves.";
}

/** A clue that disagrees with the name: a corner on a "Circle", only a round
 *  edge on a "Triangle". Puzzle A asks about it; it never auto-corrects. */
export function clueContradicts(name: NameChoice, clue: Clue | null): boolean {
  if (!clue) return false;
  // a flat side disagrees with Circle (circles have none); a triangle has three
  return (name === "circle" && (clue.kind === "corner" || clue.kind === "flat")) || (name === "triangle" && clue.kind === "edge");
}

/** Feedback on a person's CHECK (never on a prediction, which is not marked).
 *  A fixture's own name is what a person can see in it; the oval is honestly
 *  between, so "Not sure" is fine there. A mistaken check gets a look-again
 *  hint naming the visible clue, and the child may keep their answer. */
export function judgmentFeedback(ref: string, run: L1Run, j: FitJudgment): { ok: boolean; neutral?: true; text: string } {
  const card = fixtureCard(ref);
  const clue = run.returned === "circle" ? "a round edge and no corners" : "three corners";
  if (!card) return { ok: true, text: "You checked the name." };
  // a drawing that is truly between has no right check: any answer with a
  // reason is fair, so the page names what is there and asks for the reason
  if (card.classId === "unsure") return { ok: true, neutral: true, text: card.tag === "her drawing"
    ? `It has round ends and long, flatter sides. People can disagree. What do you see?`
    : `Its corners are rounded off. People can disagree. What do you see?` };
  const nameIsRight = card.classId === run.returned;
  const between = card.tag === "ambiguous";
  if (nameIsRight && j === "fits") return { ok: true, text: `Yes. You can see ${clue}, so ${nameWord(run.returned)} fits.` };
  if (between && j === "unsure") return { ok: true, text: "Fair. It is stretched, but it is round with no corners. Some people say Circle fits." };
  if (!nameIsRight && j === "doesnt-fit") return { ok: true, text: `Yes. ${nameWord(run.returned)} does not fit this drawing.` };
  return { ok: false, text: nameIsRight ? `Look again. Can you see ${clue}? If you can, ${nameWord(run.returned)} fits.` : `Look again. Does this drawing have ${clue}?` };
}
/** Puzzle D: the child's OWN drawing. Nothing here can know whether those
 *  strokes look like a circle: the intended label and the AI's answer agreeing
 *  is not evidence that the name fits the drawing. So this never marks a check
 *  right or wrong; it states the two facts and asks for the visible clue. The
 *  human check is the point of the lesson, not trusting the AI or the label. */
export function intentFeedback(intent: L1Name, run: L1Run, _j: FitJudgment): { ok: true; neutral: true; text: string } {
  const said = nameWord(run.returned), meant = nameWord(intent);
  const clue = run.returned === "circle" ? "a round edge and no corners" : "three corners";
  return { ok: true, neutral: true, text: said === meant
    ? `You meant ${meant}. The picture AI said ${said}. Point to the clue in your drawing: can you see ${clue}?`
    : `You meant ${meant}. The picture AI said ${said}. Look at your drawing: which clue do you see?` };
}

/** Puzzle D's one feedback line for BOTH of the child's drawings: the facts
 *  (what they meant, what the picture AI said) and a prompt to find the clue. Like
 *  intentFeedback, it never grades the child's strokes. */
export function pairFeedback(intent: L1Name, runs: [L1Run, L1Run]): { ok: true; neutral: true; text: string } {
  const meant = nameWord(intent), [a, b] = runs.map((r) => nameWord(r.returned));
  const clue = intent === "circle" ? "a round edge and no corners" : "three corners";
  return { ok: true, neutral: true, text: a === b
    ? `You meant ${meant}. The picture AI said ${a} for both. Can you see ${clue} in each one?`
    : `You meant ${meant}. The picture AI said ${a}, then ${b}. Can you see ${clue} in each one?` };
}

/* ── Step 10 (N8): make her sign ────────────────────────────────────────── */
/** What goes on her sign: a name, or "ask her" (the AI only knows two names). */
export type SignChoice = L1Name | "ask";
export const signWord = (c: SignChoice) => c === "ask" ? "Ask the artist" : nameWord(c);
export const partWord = (p: LinePart) => p === "round" ? "a round part" : p === "straight" ? "a flat side" : "a corner";
/** A mark on her drawing, snapped to its line, with the part really there. */
export type SignMark = { x: number; y: number; part: LinePart };
/** Tap → the nearest point on the line and what part of the line it is (a
 *  corner within reach wins). Null when the tap is not on the line. */
export function markAt(doodle: Doodle, x: number, y: number): SignMark | null {
  const here = partAt(doodle, x, y);
  if (!here || here.dist > TAP_TOLERANCE) return null;
  const near = cornersOf(doodle).map((c) => ({ c, d: Math.hypot(c[0] - x, c[1] - y) })).sort((a, b) => a.d - b.d)[0];
  if (near && near.d <= CORNER_TOLERANCE) return { x: near.c[0], y: near.c[1], part: "corner" };
  return { x: here.x, y: here.y, part: here.part };
}
/** One true line about the sign the child chose and the part they marked.
 *  "ok" never means the AI was right: it means the child's clue supports
 *  their sign. A look-again may be kept. */
export function signFeedback(choice: SignChoice, mark: SignMark | null): { ok: boolean; neutral?: true; text: string } | null {
  if (!mark) return null;
  if (choice === "ask") return { ok: true, neutral: true, text: "Good thinking. The picture AI only knows Circle and Triangle. She can tell us her own name for it." };
  if (choice === "triangle") return { ok: false, text: mark.part === "corner" ? "That is a corner. Count the pointy corners. Are there three?" : "Count the pointy corners. Are there three?" };
  if (mark.part === "round") return { ok: true, text: "That part curves round, and it has no pointy corners. Circle can go on her sign." };
  return { ok: false, text: mark.part === "straight" ? "That part is a flat side. Circles have no flat sides. Do you still pick Circle?" : "That is a pointy corner. Circles have no corners. Do you still pick Circle?" };
}

/* ── the Summary: one ACTUAL saved result (contract §12) ─────────────────── */
export type RecapPick = { kind: "sign" | "pair" | "inspect" | "debug" | "compare"; run: L1Run; judgment: FitJudgment | "fixed" | "sign"; drawing: { ref: string } | { strokes: Stroke[] }; intent?: L1Name; sign?: SignChoice; mark?: SignMark | null };
/** Her sign first (Step 10), then the child's own drawing (older Puzzle D),
 *  then B, then Debug, then C. Null when nothing was saved: the recap then
 *  says so instead of inventing one. */
export function pickRecap(evidence: unknown[]): RecapPick | null {
  const items = evidence.filter((x): x is L1Evidence => !!x && typeof x === "object" && typeof (x as L1Evidence).kind === "string");
  const latest = <K extends L1Evidence["kind"]>(k: K) => items.filter((e): e is Extract<L1Evidence, { kind: K }> => e.kind === k).sort((a, b) => b.at - a.at)[0];
  const s = latest("sign");
  if (s?.run && s.fixtureId) return { kind: "sign", run: s.run, judgment: "sign", drawing: { ref: s.fixtureId }, sign: s.choice, mark: s.mark };
  const d = latest("pair");
  if (d?.runs?.[0] && d.drawings?.[0]) return { kind: "pair", run: d.runs[0], judgment: d.judgments[0], drawing: { strokes: d.drawings[0] }, intent: d.intent };
  const b = latest("inspect");
  if (b?.run) return { kind: "inspect", run: b.run, judgment: b.judgment, drawing: { ref: b.run.inputId } };
  const g = latest("debug");
  if (g?.rerun) return { kind: "debug", run: g.rerun, judgment: g.correctedTick, drawing: { ref: g.fixtureId } };
  const c = latest("compare");
  // the try that found the goal, else the first; tries are saved in the order the child ran them
  const t = c?.tries?.find((x) => x.run?.returned === c.goal) ?? c?.tries?.[0];
  if (t?.run) return { kind: "compare", run: t.run, judgment: t.judgment ?? "unsure", drawing: { ref: t.inputId } };
  return null;
}

/* ── Puzzle D: same name, different look ────────────────────────────────── */
/** A child's drawing kept small enough to save (≤12 strokes × ≤48 points,
 *  3 decimals; under records.RECORD_MAX_CHARS per item, pinned by test) and
 *  still redraw on the Summary after a reload. */
export const compact = (d: Stroke[]): Stroke[] => d.slice(0, 12).map((st) => {
  const every = Math.max(1, Math.ceil(st.length / 48));
  const kept = st.filter((_, i) => i % every === 0 || i === st.length - 1).slice(0, 48);
  return kept.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000] as [number, number]);
});
export type InkBox = { cx: number; cy: number; span: number };
export function inkBox(strokes: Stroke[]): InkBox | null {
  const pts = strokes.flat();
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, span: Math.max(x1 - x0, y1 - y0) };
}
/** The second drawing must MOVE (a quarter of the pad) and keep a readable
 *  size: at least half the first. A tiny mark would spend Lesson 3's
 *  discovery that size does not reach the AI. Orientation is asked for in
 *  words; Lesson 4 owns turning a shape. */
export const PAIR_MIN_MOVE = 0.15;
export const PAIR_MIN_SIZE_RATIO = 0.5;
export function pairCheck(first: Stroke[], second: Stroke[]): { ok: true; moved: number; sizeRatio: number } | { ok: false; reason: "empty" | "not-moved" | "too-small"; moved: number; sizeRatio: number } {
  const a = inkBox(first), b = inkBox(second);
  if (!a || !b || !hasInk(first) || !hasInk(second)) return { ok: false, reason: "empty", moved: 0, sizeRatio: 0 };
  const moved = Math.hypot(b.cx - a.cx, b.cy - a.cy);
  const sizeRatio = a.span > 0 ? b.span / a.span : 0;
  if (sizeRatio < PAIR_MIN_SIZE_RATIO) return { ok: false, reason: "too-small", moved, sizeRatio };
  if (moved < PAIR_MIN_MOVE) return { ok: false, reason: "not-moved", moved, sizeRatio };
  return { ok: true, moved, sizeRatio };
}

/* ── evidence: one item per completed action ────────────────────────────── */
type Base = { id: string; at: number; taskId: string; lessonVersion: string };
/** `snapped`: the mark was moved onto the line; `onFeature`: what is there
 *  really is the clue the child named (a corner for "corner", a curve for "edge"). */
export type NamerEvidence = Base & { kind: "namer"; pictureId: string; name: NameChoice; clue: Clue | null; snapped: boolean; onFeature: boolean; contradiction: boolean; revisions: number; revisedFrom: NameChoice | null;
  /** "You and the picture AI" (2026-11-09): the real run made after the child
   *  named the drawing. Absent on records saved before the run phase existed. */
  run?: L1Run;
  /** her drawing only: the child's FIRST answer to "same name or different?".
   *  The circle and triangle rows show the computed answer and ask nothing. */
  observed?: "same" | "different" };
/** `revisedFrom`: the check before a look-again hint, when the child changed it (teacher evidence). */
export type InspectEvidence = Base & { kind: "inspect"; offeredIds: string[]; predictedName: NameChoice; run: L1Run; judgment: FitJudgment; clue: Clue | null; revisedFrom?: FitJudgment | null };
/** Puzzle C: every drawing the child chose to run, in order, with their check. */
export type FindTry = { inputId: string; run: L1Run; judgment?: FitJudgment; revisedFrom?: FitJudgment | null };
/** The goal/found/judgment fields remain readable for earlier saved versions. */
/** "One change, new name" (N7) adds `prediction` (before any run), `changed`
 *  (the child's FIRST answer to "What changed?") and every answer tried. */
export type CompareEvidence = Base & { kind: "compare"; goal?: L1Name; offeredIds: string[]; tries: FindTry[]; found?: boolean; comparison?: "same" | "different" | "unsure"; prediction?: "same" | "different" | "unsure"; changed?: FindChange; changedTries?: FindChange[] };
export type DebugEvidence = Base & { kind: "debug"; fixtureId: string; seededTick: "doesnt-fit"; correctedTick: FitJudgment; clue: Clue | null; onFeature?: boolean; run: L1Run; rerun: L1Run; sameResult: boolean };
export type PairEvidence = Base & { kind: "pair"; intent: L1Name; clue: Clue | null; onFeature?: boolean; prediction: "same" | "different"; runs: [L1Run, L1Run]; sizeRatio: number; moved: number; observed: "same" | "different"; judgments: [FitJudgment, FitJudgment]; drawings: [Stroke[], Stroke[]]; revisedFrom?: [FitJudgment | null, FitJudgment | null] };
/** Step 10 (N8): her sign. `earlierName`: the child's own Step 4 name for her
 *  drawing, when saved; `revisedFrom`: the sign before a look-again, if changed. */
export type SignEvidence = Base & { kind: "sign"; fixtureId: string; run: L1Run; earlierName: NameChoice | null; choice: SignChoice; mark: SignMark | null; revisedFrom: SignChoice | null; revisions: number };
export type L1Evidence = NamerEvidence | InspectEvidence | CompareEvidence | DebugEvidence | PairEvidence | SignEvidence;

/** How a teacher row names a lesson drawing (by what it shows, not its id). */
export function pictureWord(ref: string): string {
  const words: Record<string, string> = {
    [L1_FIXTURES.herDrawing]: "her drawing", [L1_FIXTURES.findRounded]: "the rounded-corner triangle", [L1_FIXTURES.findTriangle]: "the pointy triangle",
    [L1_FIXTURES.inspectTriangle]: "the visitor's triangle", [L1_FIXTURES.inspectCircle]: "the visitor's circle",
    [L1_FIXTURES.namer[0]]: "the circle drawing", [L1_FIXTURES.namer[1]]: "the triangle drawing", [L1_FIXTURES.debugCircle]: "the lumpy circle",
  };
  return words[ref] ?? "a drawing";
}

/** Stable ids: the same action in the same task always resaves to one id. */
export const evidenceId = (taskId: string, puzzle: L1PuzzleId, slot = "0") => `${L1_LESSON_ID}:${taskId}:${puzzle}:${slot}`;
export const runIdFor = (evId: string, n: number, at: number) => `${evId}:run${n}:${at.toString(36)}`;

/** The child's name beside the AI's: "Not sure" is never the same as a name. */
export const sameName = (name: NameChoice, run: L1Run): "same" | "different" => name === run.returned ? "same" : "different";

/** Same input, same model → the same name AND the same matched card. */
export const sameResult = (a: L1Run, b: L1Run) => a.inputId === b.inputId && a.modelVersion === b.modelVersion && a.returned === b.returned && a.matchedCardId === b.matchedCardId;

/** The teacher board's one-line summary of an item (noteDoodleBoard). Facts
 *  only: what the child chose and what the model actually returned. */
export function noteLine(e: L1Evidence): string {
  const clue = (c: Clue | null) => c ? `marked a ${c.kind === "edge" ? "round edge" : c.kind === "flat" ? "flat side" : "corner"}` : "no clue marked";
  // the card number the child saw on screen, so the teacher and child say the same "card 4"
  const run = (r: L1Run) => `AI said ${nameWord(r.returned)} (matched card ${cardNumber(r.matchedCardId) ?? r.matchedCardId})`;
  const fit = (j: FitJudgment) => j === "fits" ? "name fits" : j === "doesnt-fit" ? "name does not fit" : "not sure";
  switch (e.kind) {
    case "namer": return `Named ${pictureWord(e.pictureId)} ${nameWord(e.name)}, ${clue(e.clue)}${e.clue && !e.onFeature ? " (not on that clue; told what is there)" : ""}${e.contradiction ? ", clue and name disagree (asked to look again)" : ""}${e.revisions ? `, changed ${e.revisions}×` : ""}${e.run ? `; ${run(e.run)}, ${sameName(e.name, e.run) === "same" ? "the same name" : "a different name"}` : ""}${e.observed ? ` (child said ${e.observed})` : ""}.`;
    case "inspect": return `Chose ${pictureWord(e.run.inputId)}; guessed ${nameWord(e.predictedName)}; ${run(e.run)}; judged: ${fit(e.judgment)}; ${clue(e.clue)}.`;
    case "compare": return e.comparison
      ? `${e.prediction ? `Predicted ${e.prediction === "unsure" ? "not sure" : `${e.prediction} names`}; ` : ""}compared two actual AI results: ${e.tries.map((t, i) => `${i + 1}) ${pictureWord(t.inputId)}: ${run(t.run)}`).join("; ")}; child said ${e.comparison === "unsure" ? "not sure whether the names match" : `the names were ${e.comparison}`}${e.changed ? `; what changed: ${changeWord(e.changed).toLowerCase()}${e.changedTries && e.changedTries.length > 1 ? ` first, then ${e.changedTries.slice(1).map((c) => changeWord(c).toLowerCase()).join(", then ")}` : ""}` : ""}.`
      : `Looking for ${nameWord(e.goal)}: ${e.tries.map((t, i) => `${i + 1}) ${pictureWord(t.inputId)}: ${run(t.run)}, ${fit(t.judgment ?? "unsure")}`).join("; ")}.${e.found ? "" : ` Did not find ${nameWord(e.goal)}.`}`;
    case "debug": return `Fixed the checker's tick to "${fit(e.correctedTick)}", ${clue(e.clue)}; reran the same drawing: ${run(e.rerun)}${e.sameResult ? ", unchanged" : ", CHANGED (report this)"}.`;
    case "pair": return `Drew two ${nameWord(e.intent)}s (second ${Math.round(e.sizeRatio * 100)}% of the first's size), predicted ${e.prediction}; ${run(e.runs[0])} / ${run(e.runs[1])}: ${e.observed}.`;
    case "sign": return `Her sign: ${signWord(e.choice)} (${run(e.run)}; child's clue: ${e.mark ? partWord(e.mark.part) : "none"}${e.earlierName ? `; in Step 4 they said ${nameWord(e.earlierName)}` : ""}${e.revisedFrom ? `; first chose ${signWord(e.revisedFrom)}` : ""}).`;
  }
}

/** Fixture doodles for drawing on screen (vector, so the picture is sharp). */
export function fixtureDoodle(ref: string): Doodle | null {
  return fixtureCard(ref)?.doodle ?? null;
}
