/**
 * Teach the Machine Lesson 2 ("What Do Examples Teach It?", doodle-l2-make-examples):
 * the drawings its activities use and the ledger moves its maker board makes.
 * Pure, so m8l2Activities.test.ts pins them; the screens are
 * components/concepts/DoodleM8L2Activities.
 *
 * The child's examples are REAL ledger facts (lib/doodle/ledger): each checked
 * example is `addCard` (source child, drawnAs train), and Teach is
 * `mintDataset` + `mintModel` over exactly this lesson's examples. The fold
 * (lib/doodle/fold) reads this ledger in lesson order, so Lesson 3 tests the
 * picture AI made here.
 */
import { addCard, mintDataset, mintModel, retireCard, type Result } from "./ledger";
import type { DoodleCard, DoodleLedger } from "./types";
import { packCardRef, preparedCards } from "./liveMatch";
import { classify, makeExample } from "../trainer/engine";
import { rasterize, vary, type Doodle } from "../trainer/raster";
import { unpackPixels } from "../trainer/pack64";
import { DOODLE_SHAPES, packExample } from "../trainer/packs";

export type Shape = "circle" | "triangle";
export const L2_NAMES: Shape[] = ["circle", "triangle"];
/** Today's routine, not a rule of how AI works (deck slide 12): two examples for each name. */
export const L2_PER_NAME = 2;

/** Deck slide 11, "Does each name fit its drawing?". Card 2 looks different but
 *  fits; cards 3 and 4 are the SAME drawing, named Triangle then Circle. */
export const CHECK_AGREE: { id: string; ref: string; named: Shape }[] = [
  { id: "agree-1", ref: "doodle-l1-teacher/l1teach-triangle-1", named: "triangle" },
  { id: "agree-2", ref: "doodle-l1-name-check/l1n-debug-lumpy-circle", named: "circle" },
  { id: "agree-3", ref: "doodle-practice/practice-circle-2", named: "triangle" },
  { id: "agree-4", ref: "doodle-practice/practice-circle-2", named: "circle" },
];

/** Deck slide 13, line 3: three examples, the wrong name LAST (a triangle named Circle, Example 3). Slide 1's
 *  mistake is checking the first ones and stopping, so the first two fit and only the last one shows why every
 *  name is checked (Suneet 2026-11-13). A drawing no Lesson 1 or 2 screen shows, so the child must check, not
 *  remember (played audit 2026-11-11). */
export const READY_CHECK: { id: string; ref: string; named: Shape }[] = [
  // three, not four: the maker has just checked four names one by one (staging play 2026-11-11)
  { id: "ready-2", ref: "doodle-practice/practice-triangle-1", named: "triangle" },
  { id: "ready-4", ref: "doodle-practice/practice-circle-3", named: "circle" },
  { id: "ready-3", ref: "doodle-l7-delivery/delivery-triangle", named: "circle" },
];

/** "What does a wrong name do?" (the Lesson 1 picture AI, shown for real): a NEW triangle it
 *  names Triangle; then ONE more example is added, a triangle named Circle, and it names the same
 *  new triangle Circle; fix that name and it says Triangle again. Every answer is the real model
 *  (doodle-l1-teacher, k = 1) and clear (gap >= 0.08), see scripts/m8l2-wrong-demo-search.mts.
 *  Neither drawing is on another Lesson 1 or 2 screen. */
export const WRONG_DEMO = { newRef: "doodle-l1-tray/l1tray-triangle-1", wrongSeed: 7167 };
export type DemoStage = "before" | "wrong" | "fixed";
export const wrongDemoDrawing = (): Doodle => vary(DOODLE_SHAPES.TRIANGLE, WRONG_DEMO.wrongSeed, DOODLE_SHAPES.KID_HAND);
/** The picture AI's real answer for the demo's new triangle: before, with the wrong example, and fixed. */
export function demoSays(stage: DemoStage): Shape | null {
  const input = packCardRef(WRONG_DEMO.newRef);
  const cards = preparedCards();
  if (!input || !cards.length) return null;
  const ex = cards.map((c) => packExample(c.card));
  if (stage !== "before") ex.push(makeExample("demo-wrong", stage === "wrong" ? "circle" : "triangle", rasterize(wrongDemoDrawing()), "draw"));
  return (classify(ex, ["circle", "triangle"], rasterize(input.doodle), 1)?.classId as Shape | undefined) ?? null;
}

/** "What does a wrong name do?" as the sticker board (Suneet 2026-11-13: one step a screen, the picture AI on
 *  the rail): a picture AI that learned from TWO cards, a circle and a triangle, each with a name sticker.
 *  The child asks it about a new triangle (Triangle), puts the Circle sticker on the triangle card (both cards
 *  now say Circle, so the nearest card can only say Circle), then puts the right sticker back (Triangle). */
export const STICKER_DEMO = { circleRef: "doodle-l1-teacher/l1teach-circle-1", triangleRef: "doodle-l1-teacher/l1teach-triangle-1", newRef: WRONG_DEMO.newRef };
/** The real answer (k = 1, the nearest card) for the new triangle, with the triangle card named `triangleNamed`. */
export function stickerSays(triangleNamed: Shape): { says: Shape; gap: number } | null {
  const circle = packCardRef(STICKER_DEMO.circleRef), triangle = packCardRef(STICKER_DEMO.triangleRef), input = packCardRef(STICKER_DEMO.newRef);
  if (!circle || !triangle || !input) return null;
  const ex = [
    makeExample("sticker-circle", "circle", rasterize(circle.doodle), "pack"),
    makeExample("sticker-triangle", triangleNamed, rasterize(triangle.doodle), "pack"),
  ];
  const pixels = rasterize(input.doodle);
  const v = classify(ex, ["circle", "triangle"], pixels, 1);
  if (!v) return null;
  // how much nearer the new triangle is to the triangle card than to the circle card: a clear answer, not a toss-up
  const near = (e: (typeof ex)[number]) => classify([e], [e.classId], pixels, 1)?.nearestSim ?? 0;
  return { says: v.classId as Shape, gap: near(ex[1]) - near(ex[0]) };
}

/** "Teach my picture AI" asks about this triangle before and after Teach (the wrong-name board's new triangle). */
export const TEACH_ASK_REF = WRONG_DEMO.newRef;
/** What MY picture AI says about the ask triangle: nothing ("I don't know yet") until Teach, then the nearest of
 *  the child's own taught examples (k = 1, the lesson's model). Real, so it can be wrong. */
export function mineSays(l: DoodleLedger): Shape | null {
  if (!taughtNow(l)) return null;
  const input = packCardRef(TEACH_ASK_REF);
  const ex = myExamples(l).filter((c) => c.b64).map((c) => makeExample(c.id, c.intendedClassId!, unpackPixels(c.b64!), "draw"));
  if (!input || !ex.length) return null;
  return (classify(ex, [...L2_NAMES], rasterize(input.doodle), 1)?.classId as Shape | undefined) ?? null;
}

/** What the drawing really is (the pack's own class), or null when the ref is missing. */
export const truthOf = (ref: string): Shape | null => (packCardRef(ref)?.classId as Shape | undefined) ?? null;

/** This lesson's examples: drawn here by the child, for teaching, not taken out. */
export function myExamples(l: DoodleLedger): DoodleCard[] {
  return l.cards.filter((c) => c.source === "child" && c.drawnAs === "train" && !c.retiredAt && !!c.intendedClassId);
}
export const countOf = (l: DoodleLedger, name: Shape) => myExamples(l).filter((c) => c.intendedClassId === name).length;
export const examplesDone = (l: DoodleLedger) => L2_NAMES.every((n) => countOf(l, n) >= L2_PER_NAME);

/** Save one checked example (the bytes are the pad's packed pixels). Refuses a
 *  name whose tray already holds today's two. */
export function saveExample(l: DoodleLedger, name: Shape, b64: string, now = Date.now()): Result<{ id: string }> {
  if (countOf(l, name) >= L2_PER_NAME) return { ok: false, reason: "tray_full" };
  return addCard(l, { source: "child", drawnAs: "train", intendedClassId: name, b64 }, now);
}
export const takeOut = (l: DoodleLedger, cardId: string, now = Date.now()) => retireCard(l, cardId, now);

/** Has Teach run on exactly the examples in the trays now? */
export function taughtNow(l: DoodleLedger): boolean {
  const model = l.modelVersions[l.modelVersions.length - 1];
  const data = model && l.datasetVersions.find((d) => d.id === model.datasetId);
  if (!data || model.source !== "child") return false;
  const ids = myExamples(l).map((c) => c.id);
  return ids.length === data.cardIds.length && ids.every((id) => data.cardIds.includes(id));
}

/** Teach: freeze this lesson's examples as a dataset and make the child's model from it (k = 1). */
export function teachMine(l: DoodleLedger, now = Date.now()): Result<{ modelId: string }> {
  if (!examplesDone(l)) return { ok: false, reason: "not_enough_examples" };
  const cards = myExamples(l);
  const labels: Record<string, string> = {};
  for (const c of cards) labels[c.id] = c.intendedClassId!;
  const last = l.datasetVersions[l.datasetVersions.length - 1] ?? null;
  const d = mintDataset(l, { cardIds: cards.map((c) => c.id), labels, classOrder: L2_NAMES, reason: last ? "add-examples" : "first-teach", basedOn: last?.id ?? null }, now);
  if (!d.ok) return d;
  const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder: L2_NAMES, source: "child" }, now);
  if (!m.ok) return m;
  return { ok: true, ledger: m.ledger, modelId: m.id };
}
