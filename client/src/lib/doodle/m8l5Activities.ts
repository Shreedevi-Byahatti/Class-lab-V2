/**
 * Teach the Machine Lesson 5 ("Can I Make It Better?"): teach the picture AI the kind of drawing
 * that fooled it, and test the SAME drawings before and after (G6-8 L5 contract, measured):
 *
 *   - "Before" for the child's tricky drawing is READ from Lesson 4 (its trial under the old
 *     model), never re-made; the other picked drawings are run once on the old model.
 *   - Teach adds ONE new drawing of the trick's kind (its shape, drawn the way the trick was),
 *     never the saved trick: a taught drawing finds itself (Lesson 3), so it would look fixed.
 *   - Teach makes a NEW model in THIS lesson's ledger (Lesson 2's examples copied, plus the new
 *     one), so Lesson 2 is never touched; "after" is the new model on the same pixels.
 *   - No trick on this device (practice, never fooled, a new device): the practice picture AI and
 *     Lesson 1's turned drawing. Its Teach lives in this page only and is never saved.
 *   - k = 1. Pure, so m8l5Activities.test.ts pins every answer the lesson's slides print.
 */
import { GRID, embed, makeExample, type Example } from "../trainer/engine";
import { rasterize, type Doodle } from "../trainer/raster";
import { getPack } from "../trainer/packs";
import { unpackPixels } from "../trainer/pack64";
import { packCardRef } from "./liveMatch";
import { addCard, mintDataset, mintModel, recordTrial, type Result } from "./ledger";
import { askAI, myPictureAI, practicePictureAI, type PictureAI, type Shape } from "./m8l3Activities";
import { FOOL_TASK, L1_TURNED_REF } from "./m8l4Activities";
import type { DoodleCard, DoodleLedger } from "./types";

export const L4_LESSON = "doodle-l4-find-where";
export const L5_LESSON = "doodle-l5-make-better";
const NAMES: Shape[] = ["circle", "triangle"];

/** The deck's real drawings (pinned by deckExamplesL5.test.ts on the practice picture AI). */
export const REF = {
  fooled: L1_TURNED_REF, // doodle-l4-tricks/trick-upside-down: Circle, via l1teach-circle-2
  optionA: "doodle-l1-tray/l1tray-triangle-1", // one more upright triangle: leaves it a Circle
  optionB: "doodle-l5-kinds/kind-down-1", // an upside-down triangle named Triangle: the missing kind
  circle: "doodle-l1-tray/l1tray-circle-1",
  tallThin: "doodle-l4-tricks/trick-tall-thin",
};
const turn = (d: Doodle, a: number): Doodle => d.map((s) => s.map(([x, y]) => {
  const dx = x - 0.5, dy = y - 0.5;
  return [0.5 + dx * Math.cos(a) - dy * Math.sin(a), 0.5 + dx * Math.sin(a) + dy * Math.cos(a)] as [number, number];
}));
/** The deck's "on its side" drawing: practice-triangle-4's strokes turned 270 degrees (deckExamplesL5). */
export const sidewaysDrawing = (): Doodle => turn(getPack("doodle-practice")!.cards.find((c) => c.id === "practice-triangle-4")!.doodle as Doodle, (3 * Math.PI) / 2);
const doodleOf = (ref: string) => packCardRef(ref)!.doodle as Doodle;

/** One drawing to run before and after. `truth` is what it really is (for right/wrong). */
export type RunDrawing = { id: string; label: string; role: "fooled" | "turned" | "circle" | "thin"; truth: Shape; px: Float32Array; doodle?: Doodle; b64?: string; before?: Shape };

/** The child's Lesson 4 drawings that fooled THIS picture AI (same model), newest last. */
export function myTricks(l4: DoodleLedger | null | undefined, ai: PictureAI): { card: DoodleCard; said: Shape; shape: Shape }[] {
  if (!l4 || ai.kind !== "mine") return [];
  return l4.trials
    .filter((t) => t.modelId === ai.modelId && t.taskId === FOOL_TASK && t.judgment === "not-what-i-drew" && t.cardId && t.returned)
    .map((t) => ({ t, card: l4.cards.find((c) => c.id === t.cardId) }))
    .filter((x) => !!x.card?.b64 && (x.card.intendedClassId === "circle" || x.card.intendedClassId === "triangle"))
    .map(({ t, card }) => ({ card: card!, said: t.returned as Shape, shape: card!.intendedClassId as Shape }));
}

/** Which picture AI this lesson works on, and the drawings a child can pick to run again.
 *  MY picture AI only when Lesson 4 saved a drawing that fooled it (G6-8 L5 contract 4). */
export function lessonSetup(mine: PictureAI | null, l4: DoodleLedger | null | undefined): { ai: PictureAI; trick: RunDrawing; choices: RunDrawing[] } {
  const tricks = mine ? myTricks(l4, mine) : [];
  if (mine && tricks.length) {
    const t = tricks[tricks.length - 1];
    const trick: RunDrawing = { id: t.card.id, label: "My tricky drawing", role: "fooled", truth: t.shape, px: unpackPixels(t.card.b64!), b64: t.card.b64, before: t.said };
    return { ai: mine, trick, choices: [trick, ...shared(mine, trick)] };
  }
  const ai = practicePictureAI();
  const d = doodleOf(REF.fooled);
  const trick: RunDrawing = { id: "l1-turned", label: "Lesson 1's drawing", role: "fooled", truth: "triangle", px: rasterize(d), doodle: d };
  return { ai, trick, choices: [trick, ...shared(ai, trick)] };
}
/** The other drawings to pick from: another turned one, a circle, a tall thin triangle. The circle
 *  offered is one THIS picture AI gets right (deck: "a circle it got right"). */
function shared(ai: PictureAI, trick: RunDrawing): RunDrawing[] {
  const out: RunDrawing[] = [];
  const add = (id: string, label: string, role: RunDrawing["role"], truth: Shape, d: Doodle) => out.push({ id, label, role, truth, px: rasterize(d), doodle: d });
  if (trick.id === "l1-turned") add("sideways", "Another turned one", "turned", "triangle", sidewaysDrawing());
  else {
    // MY trick: another drawing of ITS kind (G6-8 L5 P2-2), so "did that change too?" is a fair question
    const like = likeMyTrick(trick);
    add(like.id, "Another one like my tricky drawing", "turned", trick.truth, like.doodle);
  }
  const circles = [REF.circle, "doodle-l1-name-check/l1n-intro-circle", "doodle-l1-name-check/l1n-namer-circle"];
  // a circle it gets right is the one to watch; if it gets none right, still offer one, or the board (which asks
  // for a circle) could never be finished (third review 2026-11-13)
  const right = circles.find((r) => askAI(ai, rasterize(doodleOf(r)))?.says === "circle") ?? circles[0];
  add("circle", "A circle", "circle", "circle", doodleOf(right));
  add("tall-thin", "A tall, thin one", "thin", "triangle", doodleOf(REF.tallThin));
  return out;
}

/** A pack drawing of the same kind as the child's trick: a circle shrunk to the trick's ink size for a
 *  circle (a small circle; never below tooSmall's 0.25 box), else whichever turned triangle (upside
 *  down, or on its side) is most alike to the trick in the engine's own terms. */
export function likeMyTrick(trick: RunDrawing): { id: string; doodle: Doodle } {
  if (trick.truth === "circle") {
    let minX = GRID, minY = GRID, maxX = -1, maxY = -1;
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (trick.px[y * GRID + x] > 0.15) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    const share = Math.max(0.28, Math.min(0.9, (Math.max(maxX - minX, maxY - minY) + 1) / GRID));
    const d = doodleOf(REF.circle);
    const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
    return { id: "like-circle", doodle: d.map((st) => st.map(([x, y]) => [0.5 - share / 2 + ((x - x0) / s) * share, 0.5 - share / 2 + ((y - y0) / s) * share] as [number, number])) };
  }
  const f = embed(trick.px);
  const alike = (d: Doodle) => embed(rasterize(d)).reduce((sum, v, i) => sum + v * f[i], 0);
  const turned = doodleOf(REF.fooled), side = sidewaysDrawing();
  return alike(side) > alike(turned) ? { id: "like-side", doodle: side } : { id: "l1-turned", doodle: turned };
}

/** Its answer now, for a drawing. */
export const sayFor = (ai: PictureAI, d: RunDrawing): Shape => askAI(ai, d.px)!.says;

/** What happened to one drawing, before and after Teach (the deck's four boxes). */
export type Outcome = "got-better" | "got-worse" | "stayed-wrong" | "stayed-right";
export function outcomeOf(truth: Shape, before: Shape, after: Shape): Outcome {
  const b = before === truth, a = after === truth;
  return b && a ? "stayed-right" : !b && a ? "got-better" : b && !a ? "got-worse" : "stayed-wrong";
}

/** Teach the missing kind on MY picture AI: copy its examples into this lesson's ledger, add the
 *  ONE new drawing with its right name, and make a new model (k = 1). Lesson 2 is not touched. */
export function teachMissingKind(l5: DoodleLedger, mine: PictureAI, add: { b64: string; name: Shape }, now = Date.now()): Result<{ modelId: string }> {
  if (mine.kind !== "mine" || !mine.modelId) return { ok: false, reason: "practice_ai_not_recorded" };
  let l = l5;
  const ids: string[] = [];
  const labels: Record<string, string> = {};
  for (const e of mine.examples) {
    if (!e.card?.b64) return { ok: false, reason: "example_without_bytes" };
    const c = addCard(l, { source: "child", drawnAs: "train", intendedClassId: e.name, b64: e.card.b64 }, now);
    if (!c.ok) return c;
    l = c.ledger; ids.push(c.id); labels[c.id] = e.name;
  }
  const c = addCard(l, { source: "child", drawnAs: "train", intendedClassId: add.name, b64: add.b64 }, now);
  if (!c.ok) return c;
  l = c.ledger; ids.push(c.id); labels[c.id] = add.name;
  const d = mintDataset(l, { cardIds: ids, labels, classOrder: NAMES, reason: "add-examples", basedOn: null }, now);
  if (!d.ok) return d;
  const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder: NAMES, source: "child" }, now);
  if (!m.ok) return m;
  return { ok: true, ledger: m.ledger, modelId: m.id };
}
/** After Teach: MY picture AI from this lesson's ledger (null before Teach). */
export const afterAI = (l5: DoodleLedger | null | undefined): PictureAI | null => myPictureAI(l5);
/** The practice picture AI after Teach: its six examples plus the child's new one. In this page
 *  only, never saved (the practice picture AI is not the child's). */
export function practiceAfter(add: { px: Float32Array; name: Shape; id?: string }): PictureAI {
  const p = practicePictureAI();
  const id = add.id ?? "my-new-example";
  const ex: Example = makeExample(id, add.name, add.px, "draw");
  return { ...p, examples: [...p.examples, { id, name: add.name, ex }] };
}
/** The class example (kind-down-1): the practice Teach when this page lost the child's drawing. */
export const classExample = () => ({ px: rasterize(doodleOf(REF.optionB)), name: "triangle" as Shape, id: "kind-down-1" });

/** Save a before or after run of MY picture AI in this lesson's ledger (a test card + a trial). */
export function recordRun(l5: DoodleLedger, ai: PictureAI, run: { b64: string; truth: Shape; said: Shape; when: "before" | "after" }, now = Date.now()): Result<{ trialId: string }> {
  if (ai.kind !== "mine" || !ai.modelId) return { ok: false, reason: "practice_ai_not_recorded" };
  const c = addCard(l5, { source: "child", drawnAs: "test", intendedClassId: run.truth, b64: run.b64 }, now);
  if (!c.ok) return c;
  const right = run.said === run.truth;
  const r = recordTrial(c.ledger, { modelId: ai.modelId, cardId: c.id, predicted: null, returned: run.said, judgment: right ? "matches" : "not-what-i-drew", corrected: right ? null : run.truth, role: "tried-before", taskId: run.when }, now);
  if (!r.ok) return r;
  return { ok: true, ledger: r.ledger, trialId: r.id };
}
