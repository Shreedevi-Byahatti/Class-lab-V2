/**
 * Teach the Machine Lesson 4 ("Can I Find Where It Goes Wrong?"): the drawings its boards use,
 * the picture AI's REAL picture box, and the ledger moves for the child's own tricky drawing.
 *
 * The picture box is the engine's own step, shown for real: before it compares, the picture AI
 * crops a drawing to its ink and stretches it to fill its box, wide and tall
 * (lib/trainer/engine `embed`). So small, big, moved and tall-thin drawings look the same in the
 * box, and a turned one does not. Pure, so m8l4Activities.test.ts pins every answer.
 */
import { GRID, embed } from "../trainer/engine";
import { rasterize, type Doodle } from "../trainer/raster";
import { packCardRef } from "./liveMatch";
import { addCard, recordTrial, type Result } from "./ledger";
import { COMPARE, askAI, drawingOf, myPictureAI, practicePictureAI, type PictureAI, type Shape } from "./m8l3Activities";
import { unpackPixels } from "../trainer/pack64";
import type { DoodleCard, DoodleLedger } from "./types";

export const L3_LESSON = "doodle-l3-how-it-answers";

/** What it compares: the drawing cropped, stretched, blurred and scaled (engine embed). */
export const boxOf = (d: Doodle): Float32Array => embed(rasterize(d));
/** What the picture box HOLDS, to draw it as ink: embed's first step only, the same crop to the ink
 *  and nearest-neighbour stretch to fill the grid (lib/trainer/engine embed), before its blur and
 *  scaling. m8l4Activities.test.ts pins that blurring this gives embed's own vector. */
export function boxPixels(px: Float32Array): Float32Array {
  let minX = GRID, minY = GRID, maxX = -1, maxY = -1;
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (px[y * GRID + x] > 0.15) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const out = new Float32Array(GRID * GRID);
  if (maxX < 0) return out;
  const w = maxX - minX + 1, h = maxY - minY + 1;
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) out[y * GRID + x] = px[(minY + Math.min(h - 1, Math.floor((y / GRID) * h))) * GRID + minX + Math.min(w - 1, Math.floor((x / GRID) * w))];
  return out;
}
/** The picture box as a TEACHING picture (deck: "a teaching picture of how the picture AI really
 *  works"): the same crop to the ink and stretch to fill, wide and tall separately, applied to the
 *  pen line itself, so a child sees the shape, not pixel steps. The LINE is drawn at the engine's
 *  thickness too (`boxLine`): the stretch fattens it, so a small drawing gets a fat line in its box
 *  and a very small circle comes close to a blob (G6-8 L4 critique P1: that is why it can fool it). */
const PEN_PX = 2 * 1.4 + 1; // rasterize's pen (radius 1.4 grid px), as inked
export function boxLine(d: Doodle): number {
  const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
  const inkPx = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * (GRID - 1) + PEN_PX;
  return Math.min(26, (80 * PEN_PX) / inkPx); // in Drawing units (its drawing area is 80 wide)
}
export function stretchToBox(d: Doodle, pad = Math.max(0, (boxLine(d) / 2 + 1 - 10) / 80)): Doodle {
  const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sx = (x: number) => (x1 - x0 < 1e-6 ? 0.5 : pad + ((x - x0) / (x1 - x0)) * (1 - 2 * pad));
  const sy = (y: number) => (y1 - y0 < 1e-6 ? 0.5 : pad + ((y - y0) / (y1 - y0)) * (1 - 2 * pad));
  return d.map((s) => s.map((p) => [sx(p[0]), sy(p[1])] as [number, number]));
}
/** How alike two picture boxes are, 0..1 (the engine's own cosine). */
export function boxAlike(a: Doodle, b: Doodle): number {
  const x = boxOf(a), y = boxOf(b);
  let d = 0;
  for (let i = 0; i < x.length; i++) d += x[i] * y[i];
  return d; // both are unit length
}

/** Lesson 3's triangle (a new drawing there), changed the deck's four ways for "Do they look the
 *  same in its box?" (small, big, moved, turned), then tall and thin on its own. */
export const BASE_REF = "doodle-l1-name-check/l1n-find-triangle";
const base = (): Doodle => packCardRef(BASE_REF)!.doodle as Doodle;
const map = (d: Doodle, f: (p: [number, number]) => [number, number]): Doodle => d.map((s) => s.map((p) => f(p as [number, number])));
/** Stretch a drawing's ink to fill the paper (the "big" one). */
function fill(d: Doodle): Doodle {
  const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return map(d, ([x, y]) => [0.04 + ((x - x0) / (x1 - x0)) * 0.92, 0.04 + ((y - y0) / (y1 - y0)) * 0.92]);
}
export type Change = { id: string; label: string; same: boolean; make: (d: Doodle) => Doodle };
export const CHANGES: Change[] = [
  { id: "small", label: "Small", same: true, make: (d) => map(d, ([x, y]) => [0.3 + x * 0.4, 0.3 + y * 0.4]) },
  { id: "big", label: "Big", same: true, make: fill },
  { id: "moved", label: "Moved", same: true, make: (d) => map(d, ([x, y]) => [0.55 + x * 0.4, 0.05 + y * 0.4]) },
  { id: "upside-down", label: "Turned", same: false, make: (d) => map(d, ([x, y]) => [1 - x, 1 - y]) }, // spun half way round
];
/** "A tricky-looking one": tall and thin. On paper it looks different; in its box it is the same. */
export const TALL_THIN: Change = { id: "tall-thin", label: "Tall and thin", same: true, make: (d) => map(d, ([x, y]) => [0.38 + (x - 0.5) * 0.3 + 0.12, y]) };
export const baseDrawing = base;
export const changed = (c: Change): Doodle => c.make(base());
/** "Same in its box" is a box at least this alike to the plain triangle's box (pinned: small 0.79,
 *  big 0.91, moved 0.83, tall-thin 0.82; turned 0.35). */
export const SAME_BOX = 0.7;

/** Lesson 1's upside-down triangle (it said Circle), run again for "Why did it say Circle?". */
export const L1_TURNED_REF = "doodle-l4-tricks/trick-upside-down";

/** The child's own picture AI (from Lesson 2), else the practice one. */
export const lessonAI = (l2: DoodleLedger | null | undefined): PictureAI => myPictureAI(l2) ?? practicePictureAI();

/** Lesson 3's saved fair tests of MY picture AI: the drawings to run again ("same as before?"). */
export function myLesson3Tests(l3: DoodleLedger | null | undefined, ai: PictureAI): { card: DoodleCard; said: Shape }[] {
  if (!l3 || ai.kind !== "mine") return [];
  return l3.trials
    .filter((t) => t.modelId === ai.modelId && t.role === "new-test" && t.cardId && t.returned)
    .map((t) => ({ card: l3.cards.find((c) => c.id === t.cardId)!, said: t.returned as Shape }))
    .filter((x) => !!x.card?.b64);
}

/** Save the child's tricky drawing and its test (the habit) in this lesson's ledger, so Lesson 5 can
 *  run the SAME drawing again before and after Teach. `shape` is what the child drew. */
export function recordTrick(l4: DoodleLedger, ai: PictureAI, t: { b64: string; shape: Shape; thought: Shape | null; said: Shape; taskId?: string }, now = Date.now()): Result<{ trialId: string; cardId: string; fooled: boolean }> {
  if (ai.kind !== "mine" || !ai.modelId) return { ok: false, reason: "practice_ai_not_recorded" };
  const c = addCard(l4, { source: "child", drawnAs: "test", intendedClassId: t.shape, b64: t.b64 }, now);
  if (!c.ok) return c;
  const fooled = t.said !== t.shape;
  const r = recordTrial(c.ledger, { modelId: ai.modelId, cardId: c.id, predicted: t.thought, returned: t.said, judgment: fooled ? "not-what-i-drew" : "matches", corrected: fooled ? t.shape : null, role: "new-test", taskId: t.taskId }, now);
  if (!r.ok) return r;
  return { ok: true, ledger: r.ledger, trialId: r.id, cardId: c.id, fooled };
}

/** Its answer for a doodle, and its most alike example (k = 1). */
export const askDoodle = (ai: PictureAI, d: Doodle) => askAI(ai, rasterize(d));

export const L4_LESSON = "doodle-l4-find-where";
export const FOOL_TASK = "fool-it";

/** One drawing to run again on "Is it broken?": its pixels and what the SAME picture AI said before. */
export type Rerun = { id: string; label: string; px: Float32Array; before: Shape; doodle?: Doodle; b64?: string };
/** The drawings to run again, and on which picture AI. MY picture AI: my Lesson 3 fair tests and today's
 *  tricky drawings, only those it answered itself (same modelId: a child may re-teach in Lesson 2).
 *  None of those on this device (a practice child, a new device): the practice picture AI with
 *  Lesson 1's turned drawing and Lesson 3's two compare drawings, the answers it gave there. */
export function rerunList(mine: PictureAI | null, l3: DoodleLedger | null | undefined, l4: DoodleLedger | null | undefined): { ai: PictureAI; items: Rerun[] } {
  if (mine && mine.kind === "mine") {
    const fromL3: Rerun[] = myLesson3Tests(l3, mine).map(({ card, said }, k) => ({ id: card.id, label: `Lesson 3 test ${k + 1}`, px: unpackPixels(card.b64!), before: said, b64: card.b64 }));
    const tricks: Rerun[] = (l4?.trials ?? [])
      .filter((t) => t.modelId === mine.modelId && t.taskId === FOOL_TASK && t.cardId && t.returned)
      .map((t) => ({ t, card: l4!.cards.find((c) => c.id === t.cardId) }))
      .filter((x) => !!x.card?.b64)
      .map(({ t, card }, k) => ({ id: card!.id, label: k ? `My tricky drawing ${k + 1}` : "My tricky drawing", px: unpackPixels(card!.b64!), before: t.returned as Shape, b64: card!.b64 }));
    const items = [...fromL3, ...tricks].slice(-4);
    if (items.length) return { ai: mine, items };
  }
  const ai = practicePictureAI();
  const turned = packCardRef(L1_TURNED_REF)!.doodle as Doodle;
  const items: Rerun[] = [{ id: "l1-turned", label: "Lesson 1", px: rasterize(turned), before: askDoodle(ai, turned)!.says, doodle: turned },
    ...COMPARE.map((d, k) => { const doodle = drawingOf(d)!; return { id: d.id, label: `Lesson 3 drawing ${k + 1}`, px: rasterize(doodle), before: askDoodle(ai, doodle)!.says, doodle }; })];
  return { ai, items };
}
