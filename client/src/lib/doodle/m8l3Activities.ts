/**
 * Teach the Machine Lesson 3 ("How Does It Answer?"): the child's OWN picture AI, read from
 * the Lesson 2 ledger (doodle-l2-make-examples), and the real answers Lesson 3 shows.
 *
 * Read DIRECTLY from Lesson 2's ledger, not from the fold's `currentModel`: the module still
 * lists older lessons (doodle-l2-teach-it) after Lesson 2 in index order, and a model made
 * there would otherwise be "current". When Lesson 2 has no picture AI on this device (a new
 * browser, or Lesson 2 not done), the lesson uses the practice picture AI (Lesson 1's,
 * doodle-l1-teacher) and says so on screen (deck lesson-03 cover note).
 *
 * The picture AI is k = 1: its answer is the name of the ONE most alike example
 * (`nearestId`), which is what Lesson 3 teaches ("it finds the most alike example and says
 * its name"). Pure, so m8l3Activities.test.ts pins it.
 */
import { classify, makeExample, type Example } from "../trainer/engine";
import { unpackPixels } from "../trainer/pack64";
import { rasterize, vary, type Doodle } from "../trainer/raster";
import { DOODLE_SHAPES, packExample } from "../trainer/packs";
import { addCard, recordTrial, type Result } from "./ledger";
import { packCardRef, preparedCards } from "./liveMatch";
import type { DoodleCard, DoodleLedger } from "./types";

export const L2_LESSON = "doodle-l2-make-examples";
export type Shape = "circle" | "triangle";

/** One example of a picture AI: its drawing (pixels, or a pack card) and the name it was taught. */
export type AiExample = { id: string; name: Shape; card?: DoodleCard; packRef?: string; ex: Example };
export type PictureAI = { kind: "mine" | "practice"; modelId: string | null; examples: AiExample[]; classOrder: Shape[] };

/** The child's own picture AI: Lesson 2's latest child model and exactly the examples it was taught. */
export function myPictureAI(l2: DoodleLedger | null | undefined): PictureAI | null {
  if (!l2) return null;
  const model = [...l2.modelVersions].reverse().find((m) => m.source === "child");
  const data = model && l2.datasetVersions.find((d) => d.id === model.datasetId);
  if (!model || !data) return null;
  const examples: AiExample[] = [];
  for (const id of data.cardIds) {
    const card = l2.cards.find((c) => c.id === id);
    const name = data.labels[id] as Shape | undefined;
    if (!card?.b64 || (name !== "circle" && name !== "triangle")) continue;
    examples.push({ id, name, card, ex: makeExample(id, name, unpackPixels(card.b64), "draw") });
  }
  return examples.length ? { kind: "mine", modelId: model.id, examples, classOrder: ["circle", "triangle"] } : null;
}

/** The practice picture AI (Lesson 1's six examples), for a child with no picture AI on this device. */
export function practicePictureAI(): PictureAI {
  const examples = preparedCards().map(({ card }) => ({
    id: card.id, name: card.classId as Shape, packRef: `doodle-l1-teacher/${card.id}`, ex: packExample(card),
  }));
  return { kind: "practice", modelId: null, examples, classOrder: ["circle", "triangle"] };
}

/** Its real answer for a drawing: the most alike example, and that example's name. */
export function askAI(ai: PictureAI, pixels: Float32Array): { says: Shape; nearestId: string; sameDrawing: boolean } | null {
  const v = classify(ai.examples.map((e) => e.ex), ai.classOrder, pixels, 1);
  if (!v?.nearestId) return null;
  // a drawing it was taught finds itself: nothing is more alike than the same drawing
  return { says: v.classId as Shape, nearestId: v.nearestId, sameDrawing: (v.nearestSim ?? 0) > 0.9999 };
}

/* ── the boards' drawings (practice picture AI), every answer pinned by m8l3Activities.test.ts ──
 * None is on a Lesson 1 or 2 screen (scripts/m8l3-search.mts), and every answer is RIGHT: a turned,
 * moved or bigger drawing that tricks it is Lesson 4's discovery, never shown here. */

/** A board drawing: a pack card, or a seeded kid-hand drawing (it never changes). `rounded`: a triangle whose
 *  corners are rounded off by that much (0.38 is the "honestly between" one, which the engine calls Circle). */
export type L3Drawing = { id: string; ref?: string; seed?: number; shape: Shape; rounded?: number };
function roundedTriangle(cut: number): Doodle {
  const v = [0, 1, 2].map((i) => { const a = -Math.PI / 2 + (i / 3) * Math.PI * 2; return [0.5 + 0.36 * Math.cos(a), 0.54 + 0.36 * Math.sin(a)]; });
  const toward = (p: number[], q: number[], t: number) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const pts: [number, number][] = [];
  for (let i = 0; i < 3; i++) {
    const p = v[i], s = toward(p, v[(i + 2) % 3], cut), e = toward(p, v[(i + 1) % 3], cut);
    for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push([(1 - t) ** 2 * s[0] + 2 * (1 - t) * t * p[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * (1 - t) * t * p[1] + t * t * e[1]]); }
  }
  pts.push(pts[0]);
  return [pts];
}
export const drawingOf = (d: L3Drawing): Doodle | null =>
  d.ref ? packCardRef(d.ref)?.doodle ?? null
  : d.rounded ? vary(roundedTriangle(d.rounded), d.seed!, { ...DOODLE_SHAPES.KID_HAND, jitter: 0.012 })
  : vary(d.shape === "circle" ? DOODLE_SHAPES.CIRCLE : DOODLE_SHAPES.TRIANGLE, d.seed!, DOODLE_SHAPES.KID_HAND);

/** "It compares with every example": two new drawings, answered by the most alike example. */
export const COMPARE: L3Drawing[] = [
  { id: "compare-1", ref: "doodle-l1-tray/l1tray-circle-1", shape: "circle" },
  { id: "compare-2", ref: "doodle-l1-name-check/l1n-find-triangle", shape: "triangle" },
];
/** "Taught with, or new to try?" (deck check-2). A and D are its own examples; B and C are new drawings that
 *  LOOK new (no near-copies: see below), so they are the fair tests. */
export const SORT: (L3Drawing & { taught: boolean })[] = [
  { id: "sort-a", ref: "doodle-l1-teacher/l1teach-circle-3", shape: "circle", taught: true },
  // the NEW ones look clearly new (another hand, size or tilt): a Grade 1 child must be able to SEE
  // "not one of its examples" (staging play 2026-11-11: near-copies were guesswork, even for an adult)
  { id: "sort-b", ref: "doodle-l1-tray/l1tray-triangle-1", shape: "triangle", taught: false },
  { id: "sort-c", ref: "doodle-l9-friend/sam-circle", shape: "circle", taught: false },
  { id: "sort-d", ref: "doodle-l1-teacher/l1teach-triangle-1", shape: "triangle", taught: true },
];
/** The habit, once together: one new drawing (deck "your turn"). */
export const HABIT: L3Drawing = { id: "habit-1", ref: "doodle-l1-name-check/l1n-intro-circle", shape: "circle" };
/** The habit's second round (Suneet 2026-11-14): a triangle with softly rounded corners. Many children think
 *  "Circle"; it says Triangle, and it is RIGHT (Lesson 3 never shows a wrong answer), so a thought that differs
 *  from its answer is kept, and the check is on the drawing (three corners). Its answer and margin are pinned. */
export const HABIT2: L3Drawing = { id: "habit-2", rounded: 0.28, seed: 71004, shape: "triangle" };
/** The friend who says "My picture AI is perfect! 3 right!": two of the three tests were its own
 *  examples (no test at all), so only ONE fair test, and it got that one right. */
export const FRIEND: (L3Drawing & { fair: boolean })[] = [
  { id: "friend-1", ref: "doodle-l1-teacher/l1teach-circle-1", shape: "circle", fair: false },
  { id: "friend-2", ref: "doodle-l7-delivery/delivery-triangle", shape: "triangle", fair: true },
  { id: "friend-3", ref: "doodle-l1-teacher/l1teach-triangle-3", shape: "triangle", fair: false },
];

/** Ask a picture AI about one of the boards' drawings. */
export function askDrawing(ai: PictureAI, d: L3Drawing) {
  const doodle = drawingOf(d);
  return doodle ? askAI(ai, rasterize(doodle)) : null;
}

/** The habit's three parts, for a test of MY picture AI: what I thought, what it said, what I checked. */
export type Check = "fits" | "not" | "unsure";
/** Record one fair test of my picture AI in this lesson's ledger: the new drawing (a test card,
 *  never an example) and the trial. "Does not fit" saves what the child says it really is
 *  (`really`): Circle, Triangle, or "other", something it has no name for, saved as no name with
 *  the ledger's "neither" (G6-8 L3 critique P1-2: never assume the other shape).
 *  Testing does not teach it: nothing here touches Lesson 2's examples or its model. */
export type Really = Shape | "other";
export function recordMyTest(l3: DoodleLedger, ai: PictureAI, t: { b64: string; thought: Shape | null; said: Shape; check: Check; really?: Really; taskId?: string }, now = Date.now()): Result<{ trialId: string }> {
  if (ai.kind !== "mine" || !ai.modelId) return { ok: false, reason: "practice_ai_not_recorded" };
  if (t.check === "not" && (!t.really || t.really === t.said)) return { ok: false, reason: "not_fit_needs_what_it_really_is" };
  const really: Shape | null = t.check === "not" && t.really !== "other" ? t.really as Shape : null;
  const drawn = t.check === "fits" ? t.said : really;
  const c = addCard(l3, { source: "child", drawnAs: "test", intendedClassId: drawn, b64: t.b64 }, now);
  if (!c.ok) return c;
  // "something else" is the ledger's own "neither" (outside both names, benchChecks.ts); "not what I drew" needs a correction
  const judgment = t.check === "fits" ? "matches" : t.check === "not" ? (really ? "not-what-i-drew" : "neither") : "unclear";
  const r = recordTrial(c.ledger, { modelId: ai.modelId, cardId: c.id, predicted: t.thought, returned: t.said, judgment, corrected: really, role: "new-test", taskId: t.taskId }, now);
  if (!r.ok) return r;
  return { ok: true, ledger: r.ledger, trialId: r.id };
}
