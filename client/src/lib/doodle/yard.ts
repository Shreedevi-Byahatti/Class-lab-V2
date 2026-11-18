/**
 * Teach the Machine, the Sorting Yard (stages/YardStage.tsx): the pure run engine behind the rail.
 *
 * The child's blocks (blocks-yard.ts) call the stage one move at a time; the stage hands each move to a
 * YardRun, which holds the whole scene as plain data and answers with what happened. Every answer is the real
 * engine (`askAI` on the child's own picture AI, or the practice one on a device that does not have it), so a
 * wrong row is as honest as a right one. The win is judged on what the stage SAW (3 ask then put pairs, the
 * tray empty), never on the blocks: random clicks cannot pass. Whether a loop was used is judged apart, by the
 * existing forcing (`requireBlockType` in AppLabPanel).
 *
 * Lesson 4 adds the ! pocket (`keep`) and the "fooled" event (an answer that is not the child's own name for the
 * drawing); Lesson 5 is YardTestRun: test, Teach, test again, with the BEFORE and AFTER results kept apart.
 *
 * Contract: docs/ai-studio/g1-2/ttm-coding-yard.md. Pure (no React, no store) so yard.test.ts pins it.
 */
import { unpackPixels } from "../trainer/pack64";
import { rasterize, type Doodle } from "../trainer/raster";
import { SHAPE_NAME, packCardRef } from "./liveMatch";
import { COMPARE, HABIT2, askAI, drawingOf, myPictureAI, practicePictureAI, type L3Drawing, type PictureAI, type Shape } from "./m8l3Activities";
import { myLesson3Tests } from "./m8l4Activities";
import { CHECK_DRAWINGS } from "./m8l1Activities";
import { REF, afterAI, classExample, lessonSetup, myTricks, practiceAfter } from "./m8l5Activities";
import { NEW_REFS, fixState, fixedAI, packAI, pixelsOfRef, doodleOfRef, runNew } from "./m8l6Activities";
import type { DoodleLedger } from "./types";

/** Where a lesson's tray gets its drawings (stageConfig.source). */
export type YardSource = "l1-three" | "l3-my-tests" | "l4-my-tricks" | "l5-before-after" | "l6-wrong-name";
export const YARD_TRAY_SIZE = 3;

/** A drawing in the tray: its pixels (what the picture AI looks at), its strokes for a board drawing, and `truth`:
 *  what it really is (L1's board answer, or what the child said they drew in L4/L5). */
export type YardItem = { id: string; px: Float32Array; doodle?: Doodle; label: string; truth?: Shape };
export type YardKit = {
  ai: PictureAI; tray: YardItem[]; /** L5: the picture AI after Teach, and its new example */ after?: PictureAI;
  /** L6 count-again: the child's own fix ("fixed"), the practice fix because this device lost it ("fixed-practice"), or none yet */
  fix?: "fixed" | "fixed-practice" | "none";
};

const boardItem = (d: L3Drawing, label: string): YardItem | null => {
  const doodle = drawingOf(d);
  return doodle ? { id: d.id, px: rasterize(doodle), doodle, label } : null;
};
const refItem = (id: string, ref: string, truth: Shape, label: string): YardItem => {
  const doodle = packCardRef(ref)!.doodle as Doodle;
  return { id, px: rasterize(doodle), doodle, label, truth };
};

/**
 * The tray and the picture AI for a lesson's code step.
 * `l1-three`: the three drawings the child just checked on Lesson 1's last board, on the practice picture AI (the
 *   sideways triangle lands in the wrong row, as it did on that board).
 * `l3-my-tests`: the child's own Lesson 3 fair tests on their own picture AI (they made two; the tray is topped up
 *   to three with Lesson 3's soft-cornered triangle so repeat 3 has a third drawing). With no picture AI on this
 *   device: the practice picture AI and Lesson 3's compare drawings plus the same triangle.
 * `l4-my-tricks`: the child's own tricky drawings (what fooled their picture AI, with what they drew as the truth),
 *   mixed with drawings it gets right, so "when it's fooled" has both to tell apart. Fallback: Lesson 1's turned
 *   triangle plus two it gets right, on the practice picture AI.
 * `l6-wrong-name`: the pack's three new triangles (all triangles) on the pack's picture AI with ONE triangle named Circle
 *   (count-it), or on the picture AI the child fixed and taught again in Lesson 6's Lab (count-again). A device that lost
 *   the fix (the step was done, the ledger is gone) runs the practice fix and says so; it never blocks the child.
 * `l5-before-after`: Lesson 5's drawings (m8l5Activities lessonSetup), on their own AI and the AI after their Teach,
 *   or the practice AI and the practice Teach (the class example).
 */
export function yardKit(
  source: YardSource,
  l2: DoodleLedger | null | undefined,
  l3: DoodleLedger | null | undefined,
  more: { l4?: DoodleLedger | null; l5?: DoodleLedger | null; l6?: DoodleLedger | null; again?: boolean; fixStepDone?: boolean } = {},
): YardKit {
  if (source === "l6-wrong-name") return l6Kit(more.l6, !!more.again, !!more.fixStepDone);
  if (source === "l1-three") {
    const tray = CHECK_DRAWINGS.map((d) => ({ id: d.id, px: rasterize(d.doodle), doodle: d.doodle, label: "a drawing you checked", truth: d.truth }));
    return { ai: practicePictureAI(), tray };
  }
  const mine = myPictureAI(l2);
  if (source === "l4-my-tricks") return l4Kit(mine, more.l4);
  if (source === "l5-before-after") return l5Kit(mine, more.l4, more.l5);
  const tray: YardItem[] = [];
  if (mine) {
    for (const t of myLesson3Tests(l3, mine).slice(0, YARD_TRAY_SIZE)) tray.push({ id: t.card.id, px: unpackPixels(t.card.b64!), label: "my test drawing" });
  } else {
    for (const d of COMPARE) { const it = boardItem(d, "a test drawing"); if (it) tray.push(it); }
  }
  // top up to 3 (a child with fewer than two saved fair tests, or tests made on another picture AI, still gets a full
  // tray: the step says "sort all 3")
  for (const d of [HABIT2, ...COMPARE]) {
    if (tray.length >= YARD_TRAY_SIZE) break;
    const it = boardItem(d, "a test drawing");
    if (it && !tray.some((x) => x.id === it.id)) tray.push(it);
  }
  return { ai: mine ?? practicePictureAI(), tray: tray.slice(0, YARD_TRAY_SIZE) };
}

/** drawings any picture AI is asked about that we know the truth of, to fill a tray with RIGHT answers */
const rightPool = (): YardItem[] => [
  refItem("l4-circle", REF.circle, "circle", "a circle"),
  refItem("l4-upright", REF.optionA, "triangle", "a triangle"),
  refItem("l4-circle-2", "doodle-l1-name-check/l1n-intro-circle", "circle", "a circle"),
  refItem("l4-tall", REF.tallThin, "triangle", "a tall triangle"),
];

function l4Kit(mine: PictureAI | null, l4: DoodleLedger | null | undefined): YardKit {
  const tricks = mine ? myTricks(l4, mine) : [];
  const ai = mine && tricks.length ? mine : practicePictureAI();
  const fooled: YardItem[] = ai.kind === "mine"
    ? tricks.slice(-2).map((t) => ({ id: t.card.id, px: unpackPixels(t.card.b64!), label: "my tricky drawing", truth: t.shape }))
    : [refItem("l1-turned", REF.fooled, "triangle", "Lesson 1's turned triangle")];
  // the ones this picture AI gets right (so the pocket must stay empty of them)
  const right = rightPool().filter((it) => askAI(ai, it.px)?.says === it.truth);
  const tray: YardItem[] = [right[0], ...fooled, ...right.slice(1)].filter(Boolean).slice(0, YARD_TRAY_SIZE);
  // an own picture AI that gets the pool wrong: top up with the rest of the pool (each one it gets wrong is fooled, and
  // the 😮 block catches it), so the tray still holds 3
  for (const it of rightPool()) { if (tray.length >= YARD_TRAY_SIZE) break; if (!tray.some((x) => x.id === it.id)) tray.push(it); }
  return { ai, tray };
}

/** the pack's three new triangles, every one a triangle (the pack says so), as the tray */
const l6Tray = (): YardItem[] => NEW_REFS.map((ref, i) => ({ id: `l6new-${i + 1}`, px: pixelsOfRef(ref), doodle: doodleOfRef(ref), label: `new triangle ${i + 1}`, truth: "triangle" as Shape }));
function l6Kit(l6: DoodleLedger | null | undefined, again: boolean, fixStepDone: boolean): YardKit {
  const tray = l6Tray();
  if (!again) return { ai: packAI(), tray };
  const mine = fixedAI(l6);
  if (mine) return { ai: mine, tray, fix: "fixed" };
  if (fixStepDone) return { ai: packAI({ fixed: true }), tray, fix: "fixed-practice" };
  return { ai: packAI(), tray, fix: "none" };
}

function l5Kit(mine: PictureAI | null, l4: DoodleLedger | null | undefined, l5: DoodleLedger | null | undefined): YardKit {
  const after = mine ? afterAI(l5) : null;
  const useMine = !!mine && !!after && myTricks(l4, mine).length > 0;
  const setup = lessonSetup(useMine ? mine : null, l4);
  const tray: YardItem[] = setup.choices.slice(0, YARD_TRAY_SIZE).map((c) => ({ id: c.id, px: c.px, doodle: c.doodle, label: c.label, truth: c.truth }));
  if (useMine) return { ai: mine!, tray, after: after! };
  const ex = classExample();
  return { ai: setup.ai, tray, after: practiceAfter({ px: ex.px, name: ex.name, id: ex.id }) };
}

/* ── the run ─────────────────────────────────────────────────────────────── */

/** A bug the stage SEES as it happens (the run stops there, the rest of the program does nothing). */
export type YardBug = "putFirst" | "tvFull" | "trayEmpty" | "keepRight" | "keepEmpty" | "tallyEmpty";
export type YardEvent =
  | { kind: "ask"; item: YardItem; says: Shape; /** the answer is not the child's own name for it (Lesson 4's event) */ fooled: boolean }
  | { kind: "put"; item: YardItem; row: Shape }
  | { kind: "keep"; item: YardItem }
  | { kind: "skip" }
  | { kind: "tally"; item: YardItem; right: boolean }
  | { kind: "bug"; bug: YardBug }
  | { kind: "idle" };

export class YardRun {
  tray: YardItem[];
  /** the drawing in the TV and what the picture AI said about it */
  tv: { item: YardItem; says: Shape } | null = null;
  rows: Record<Shape, YardItem[]> = { circle: [], triangle: [] };
  /** the ! pocket (Lesson 4) */
  pocket: YardItem[] = [];
  /** every answer, in order (the teacher's record) */
  answers: { item: YardItem; says: Shape }[] = [];
  asks = 0;
  puts = 0;
  /** Lesson 6: 📊 marks the drawing just put: right (✓) when the answer is its true name, else wrong (✗) */
  marks = new Map<string, boolean>();
  tallies = 0;
  /** the drawing the last 🧺 put dropped in a row, until a 📊 marks it (or the next 🤖 ask) */
  private justPut: YardItem | null = null;
  bug: YardBug | null = null;
  /** the drawing the last ask took was kept in the pocket, so the next 🧺 put has nothing to put (and is no bug) */
  private keptLast = false;
  readonly total: number;

  constructor(readonly ai: PictureAI, tray: YardItem[]) {
    this.tray = [...tray];
    this.total = tray.length;
  }

  private fail(bug: YardBug): YardEvent { this.bug = bug; return { kind: "bug", bug }; }
  /** a ❗ ran straight after another ❗ for the same drawing: the first one took it, so the TV was empty (two 😮
   *  blocks each holding ❗, or two ❗ in one) */
  get keptTwice(): boolean { return this.bug === "keepEmpty" && this.keptLast; }

  /** 🤖 ask the picture AI: the next drawing leaves the tray and goes into the TV; the real answer shows. */
  ask(): YardEvent {
    if (this.bug) return { kind: "idle" };
    if (this.tv) return this.fail("tvFull");
    const item = this.tray[0];
    if (!item) return this.fail("trayEmpty");
    const a = askAI(this.ai, item.px);
    if (!a) return { kind: "idle" };
    this.tray = this.tray.slice(1);
    this.tv = { item, says: a.says };
    this.keptLast = false;
    this.justPut = null;
    this.answers.push({ item, says: a.says });
    this.asks += 1;
    return { kind: "ask", item, says: a.says, fooled: item.truth !== undefined && a.says !== item.truth };
  }

  /** 🧺 put it in its row: the drawing in the TV drops into the row of its answer. */
  put(): YardEvent {
    if (this.bug) return { kind: "idle" };
    if (!this.tv) {
      if (this.keptLast) { this.keptLast = false; return { kind: "skip" }; }
      return this.fail("putFirst");
    }
    const { item, says } = this.tv;
    this.rows[says] = [...this.rows[says], item];
    this.tv = null;
    this.puts += 1;
    this.justPut = item;
    return { kind: "put", item, row: says };
  }

  /** 📊 tally it ✓ or ✗ (Lesson 6): mark the drawing that was just put. Nothing just put (before the 🧺, before any 🤖, or a
   *  second 📊 for the same drawing) is the bug: there is no card to mark. */
  tally(): YardEvent {
    if (this.bug) return { kind: "idle" };
    const item = this.justPut;
    if (!item) return this.fail("tallyEmpty");
    const right = item.truth !== undefined && this.said(item) === item.truth;
    this.marks.set(item.id, right);
    this.justPut = null;
    this.tallies += 1;
    return { kind: "tally", item, right };
  }
  get rightMarks(): number { return [...this.marks.values()].filter(Boolean).length; }

  /** ❗ put it in the ! pocket (Lesson 4): the drawing in the TV goes into the pocket instead of a row. A drawing the
   *  picture AI got RIGHT in the pocket is the bug (the keep is under the flag, not under 😮 when it's fooled). */
  keep(): YardEvent {
    if (this.bug) return { kind: "idle" };
    if (!this.tv) return this.fail("keepEmpty");
    const { item, says } = this.tv;
    this.pocket = [...this.pocket, item];
    this.tv = null;
    this.keptLast = true;
    if (item.truth === undefined || says === item.truth) return this.fail("keepRight");
    return { kind: "keep", item };
  }

  /** drawings sorted into a row */
  get sorted(): number { return this.rows.circle.length + this.rows.triangle.length; }
  /** where a drawing landed, by the answer it got */
  said(item: YardItem): Shape | undefined { return this.answers.find((a) => a.item === item)?.says; }
  /** drawings in a row that the picture AI got wrong (they belong in the pocket) */
  get fooledInRows(): YardItem[] {
    return (["circle", "triangle"] as const).flatMap((s) => this.rows[s].filter((it) => it.truth !== undefined && it.truth !== s));
  }
}

/* ── the verdict ─────────────────────────────────────────────────────────── */

/** Where the red ring goes: the drawings left in the tray, the drawing in the TV, the TV itself, or named cards. */
export type YardRing = "tray" | "tv" | "tvFrame" | "cards" | "none";
/** Where the hint points in BlockLab (Suneet, 17 Nov: a hint must show WHERE in the code). `canvas`: the first block of
 *  this type in the child's program; `palette`: the block to drag in; `lit`: the block that made the mistake (the
 *  judge cannot know its id; the stage, which saw the block's id when it ran, turns it into `id`). */
/** `hat`: ring the whole stack the block sits in (its hat and everything under it), not the one block */
export type YardPoint = { block: string; where: "canvas" | "palette" } | { where: "lit"; hat?: boolean } | { where: "id"; id: string; hat?: boolean };
export type YardVerdict = { win: true } | { win: false; pill: string; ring: YardRing; /** for ring "cards" */ ringIds?: string[]; point?: YardPoint };
const pal = (block: string): YardPoint => ({ block, where: "palette" });
const cnv = (block: string): YardPoint => ({ block, where: "canvas" });
const LIT: YardPoint = { where: "lit" };
const LIT_HAT: YardPoint = { where: "lit", hat: true };

/** Lesson 1's pill texts (sequence only, no repeat block in the palette). */
export const YARD_PILL_L1 = {
  putFirst: "Ask first, then put it in its row.",
  tvFull: "Put the drawing in its row before you ask again.",
  trayEmpty: "The tray is empty. Take away the extra blocks.",
  stuck: "A drawing is stuck in the TV. Add 🧺 put it in its row.",
  nothing: "Nothing was asked yet. Add 🤖 ask the picture AI.",
  /** counts what is left, like Lesson 3 does: "A drawing" with two left read wrong to a child counting the tray */
  left: (n: number) => (n === 1 ? "One drawing is still in the tray. Add more blocks." : `${n} drawings are still in the tray. Add more blocks.`),
  /** blocks on the canvas but not snapped under the flag: they never run */
  loose: "Snap your blocks under the green flag.",
} as const;

/** The contract's pill texts (ttm-coding-yard.md, "Winning"), Lesson 3. One short line saying what to change. */
export const YARD_PILL = {
  putFirst: "Ask first, then put it in its row.",
  tvFull: "Put the drawing in its row before you ask again.",
  trayEmpty: "The tray is empty. Change repeat to 3.",
  trayEmptyNoLoop: "The tray is empty. Ask only 3 times.",
  stuck: "A drawing is stuck in the TV. Put 🧺 put under 🤖 ask.",
  nothing: "Nothing was asked yet. Put 🤖 ask and 🧺 put inside 🔁 repeat 3.",
  oneLeft: "One drawing is still in the tray. Change repeat to 3.",
  manyLeft: (n: number) => `${n} drawings are still in the tray. Change repeat to 3.`,
  leftNoLoop: "A drawing is still in the tray. Put 🤖 ask and 🧺 put inside 🔁 repeat 3.",
  /** repeat already says 3, and there are more asks than drawings */
  trayEmptyExtra: "The tray is empty. Take away the extra blocks.",
  /** all sorted with six blocks and no loop (Lesson 1's way): not the lesson's win; the loop is the point */
  byHand: "All 3 sorted! Now do it with one 🔁 repeat 3.",
  loose: "Snap your blocks under the green flag.",
} as const;

/** Lesson 4's own pill texts (the rest are Lesson 3's). */
export const YARD_PILL_L4 = {
  keepRight: "A right one went in the pocket. Put ❗ under 😮 when it's fooled.",
  fooledInRow: "A fooled drawing is not in the pocket. Add 😮 when it's fooled.",
  keepEmpty: "Nothing is in the TV to keep. Put ❗ under 😮 when it's fooled.",
  /** the 😮 hat is on the canvas but holds nothing: "Add 😮" would tell a child to add what they already added */
  fooledEmpty: "Put ❗ inside 😮.",
  /** the 😮 hat holds blocks, but not ❗ */
  fooledNoKeep: "Put ❗ inside 😮.",
  /** two 😮 blocks each hold ❗: the first ❗ took the drawing, the second found the TV empty */
  twoFooled: "Use only one 😮.",
  /** two ❗ in a row for one drawing */
  twoKeeps: "Use only one ❗.",
} as const;

/** Lesson 6's own pill texts (the rest are Lesson 3's): one short line saying what to change. */
export const YARD_PILL_L6 = {
  nothingToTally: "Nothing to tally yet. Put 📊 under 🧺 put.",
  noTally: "No tally yet. Add 📊 tally it ✓ or ✗.",
  fewTallies: (total: number, marks: number) => `${total} drawings, ${marks === 1 ? "1 tally" : `${marks} tallies`}. Put 📊 inside 🔁 repeat.`,
  notFixed: "Not fixed yet. Fix the name and press 📚 Teach in 🔧 Lab.",
} as const;

/** What the program's 😮 when it's fooled hat holds (Lesson 4): none on the canvas, empty, blocks but no ❗, or ❗. */
export type FooledHat = "none" | "empty" | "noKeep" | "ok";

/**
 * Judge a finished run for Lessons 1, 3 and 4. `hasLoop`: the program under the flag holds a 🔁 repeat (so the pill can
 * say "change repeat to 3"). A win does NOT need the loop here: a 6-block program that sorts all three still wins the
 * scene, and the existing forcing (`requireBlockType: ["controls_repeat_ext"]`) then asks for the tidy way.
 * Lesson 4 wins when every fooled drawing is in the pocket and no right one is.
 */
export function judgeYard(run: YardRun, o: { hasLoop: boolean; lesson?: number; again?: boolean; fix?: YardKit["fix"]; fooledHat?: FooledHat; loose?: boolean; repeatTimes?: number; fooledHats?: number; fooledPutHat?: string }): YardVerdict {
  const FLAG = cnv("event_when_flag_clicked");
  // blocks left loose on the canvas never run: say so, before "add more" sends the child to add even more
  const unfinished = !!run.tv || run.asks === 0 || run.tray.length > 0;
  if (o.lesson === 1) {
    const P = YARD_PILL_L1;
    if (!run.bug && o.loose && unfinished) return { win: false, pill: P.loose, ring: "tray", point: FLAG };
    if (run.bug === "putFirst") return { win: false, pill: P.putFirst, ring: "tvFrame", point: LIT };
    if (run.bug === "tvFull") return { win: false, pill: P.tvFull, ring: "tv", point: LIT };
    if (run.bug === "trayEmpty") return { win: false, pill: P.trayEmpty, ring: "tvFrame", point: LIT };
    if (run.tv) return { win: false, pill: P.stuck, ring: "tv", point: pal("yard_put") };
    if (run.asks === 0) return { win: false, pill: P.nothing, ring: "tray", point: pal("yard_ask") };
    if (run.tray.length > 0) return { win: false, pill: P.left(run.tray.length), ring: "tray", point: pal("yard_ask") };
    return run.sorted === run.total && run.puts === run.total ? { win: true } : { win: false, pill: P.left(Math.max(1, run.total - run.sorted)), ring: "tray", point: pal("yard_ask") };
  }
  // Lesson 4: 🧺 (not ❗) inside 😮 makes a put-before-ask; "Ask first" would contradict a child who did ask first
  if (o.lesson === 4 && o.fooledHat === "noKeep" && (run.bug === "putFirst" || run.bug === "tvFull")) return { win: false, pill: YARD_PILL_L4.fooledNoKeep, ring: "tvFrame", point: cnv("yard_when_fooled") };
  // Lesson 4, two 😮 blocks, one holding ❗ and one holding 🧺: both run for one fooled drawing, and whichever runs second
  // finds the TV empty. "Nothing is in the TV to keep" / "Ask first" would blame a block that is right; the extra 😮 (the
  // one with 🧺) is the thing to take away, so ring that whole stack.
  if (o.lesson === 4 && o.fooledPutHat && (o.fooledHats ?? 0) > 1 && (run.bug === "putFirst" || run.bug === "keepEmpty")) return { win: false, pill: YARD_PILL_L4.twoFooled, ring: "tvFrame", point: { where: "id", id: o.fooledPutHat, hat: true } };
  if (run.bug === "putFirst") return { win: false, pill: YARD_PILL.putFirst, ring: "tvFrame", point: LIT };
  if (run.bug === "tvFull") return { win: false, pill: YARD_PILL.tvFull, ring: "tv", point: LIT };
  if (run.bug === "trayEmpty") return !o.hasLoop
    ? { win: false, pill: YARD_PILL.trayEmptyNoLoop, ring: "tvFrame", point: LIT }
    : o.repeatTimes === run.total
      // repeat already says 3: the extra ask is the mistake (ring it), not the number
      ? { win: false, pill: YARD_PILL.trayEmptyExtra, ring: "tvFrame", point: LIT }
      : { win: false, pill: YARD_PILL.trayEmpty, ring: "tvFrame", point: cnv("controls_repeat_ext") };
  if (run.bug === "keepRight") return { win: false, pill: YARD_PILL_L4.keepRight, ring: "cards", ringIds: run.pocket.slice(-1).map((i) => i.id), point: LIT };
  // a second ❗ for the same drawing: "Put ❗ under 😮" would tell the child to do what they already did. Two 😮 blocks:
  // ring the whole extra 😮 stack. Two ❗ in one stack: ring the extra ❗.
  if (run.bug === "keepEmpty" && run.keptTwice) return (o.fooledHats ?? 0) > 1
    ? { win: false, pill: YARD_PILL_L4.twoFooled, ring: "tvFrame", point: LIT_HAT }
    : { win: false, pill: YARD_PILL_L4.twoKeeps, ring: "tvFrame", point: LIT };
  if (run.bug === "keepEmpty") return { win: false, pill: YARD_PILL_L4.keepEmpty, ring: "tvFrame", point: LIT };
  if (run.bug === "tallyEmpty") return { win: false, pill: YARD_PILL_L6.nothingToTally, ring: "tvFrame", point: LIT };
  if (o.loose && unfinished) return { win: false, pill: YARD_PILL.loose, ring: "tray", point: FLAG };
  if (run.tv) return { win: false, pill: YARD_PILL.stuck, ring: "tv", point: pal("yard_put") };
  if (run.asks === 0) return { win: false, pill: YARD_PILL.nothing, ring: "tray", point: pal(o.hasLoop ? "yard_ask" : "controls_repeat_ext") };
  const left = run.tray.length;
  if (left > 0) {
    const pill = !o.hasLoop ? YARD_PILL.leftNoLoop : left === 1 ? YARD_PILL.oneLeft : YARD_PILL.manyLeft(left);
    return { win: false, pill, ring: "tray", point: o.hasLoop ? cnv("controls_repeat_ext") : pal("controls_repeat_ext") };
  }
  if (o.lesson === 4) {
    // say what to change about the 😮 hat the child really has, not "Add 😮" when it is already on the canvas
    const fooledPill = o.fooledHat === "empty" ? YARD_PILL_L4.fooledEmpty : o.fooledHat === "noKeep" ? YARD_PILL_L4.fooledNoKeep : YARD_PILL_L4.fooledInRow;
    // no 😮 on the canvas: point at it in the palette; one there: point at it on the canvas
    const fooledPoint = !o.fooledHat || o.fooledHat === "none" ? pal("yard_when_fooled") : cnv("yard_when_fooled");
    const wrongRows = run.fooledInRows;
    if (wrongRows.length) return { win: false, pill: fooledPill, ring: "cards", ringIds: wrongRows.map((i) => i.id), point: fooledPoint };
    if (!(run.sorted + run.pocket.length === run.total && run.pocket.length > 0)) return { win: false, pill: fooledPill, ring: "tray", point: fooledPoint };
    return o.hasLoop ? { win: true } : { win: false, pill: YARD_PILL.byHand, ring: "none", point: pal("controls_repeat_ext") };
  }
  if (o.lesson === 6) {
    const P = YARD_PILL_L6;
    // the cards sitting in a row with no mark, in the order they were asked
    const unmarked = run.answers.map((a) => a.item).filter((it) => !run.marks.has(it.id) && run.tv?.item !== it).map((it) => it.id);
    if (run.marks.size === 0) return { win: false, pill: P.noTally, ring: "cards", ringIds: unmarked, point: pal("yard_tally") };
    if (run.marks.size < run.total) return { win: false, pill: P.fewTallies(run.total, run.marks.size), ring: "cards", ringIds: unmarked, point: cnv("yard_tally") };
    if (o.again && o.fix === "none") return { win: false, pill: P.notFixed, ring: "cards", ringIds: [...run.marks].filter(([, r]) => !r).map(([id]) => id) };
    if (o.again && run.rightMarks < run.total) return { win: false, pill: P.notFixed, ring: "cards", ringIds: [...run.marks].filter(([, r]) => !r).map(([id]) => id) };
    if (!o.hasLoop && run.sorted === run.total && run.puts === run.total) return { win: false, pill: YARD_PILL.byHand, ring: "none", point: pal("controls_repeat_ext") };
    return run.sorted === run.total && run.puts === run.total && run.tallies === run.total ? { win: true } : { win: false, pill: YARD_PILL.leftNoLoop, ring: "tray", point: pal("controls_repeat_ext") };
  }
  // Lesson 3 is the loop lesson: all sorted with six blocks is Lesson 1's program, not a win here (it used to chime and
  // write a winning record, then the generic forcing pill said "the tidy way")
  if (o.lesson === 3 && !o.hasLoop && run.sorted === run.total && run.puts === run.total) return { win: false, pill: YARD_PILL.byHand, ring: "none", point: pal("controls_repeat_ext") };
  if (run.sorted === run.total && run.puts === run.total) return { win: true };
  return { win: false, pill: YARD_PILL.leftNoLoop, ring: "tray", point: pal("controls_repeat_ext") };
}

/* ── Lesson 5: test, Teach, test again ───────────────────────────────────── */

export type YardTestBug = "teachFirst";
export type YardTestEvent =
  | { kind: "pass"; when: "before" | "after"; run: YardRun }
  | { kind: "teach"; from: number; to: number }
  | { kind: "bug"; bug: YardTestBug }
  | { kind: "idle" };

/** One drawing's result in a pass: what it was told, and whether that is the truth. */
export type PassResult = { item: YardItem; says: Shape; right: boolean };

export class YardTestRun {
  /** every pass the program made, in order; the one in progress is the last */
  passes: { when: "before" | "after"; run: YardRun }[] = [];
  taught = false;
  /** the order the blocks ran, e.g. ["test","teach","test"] */
  order: ("test" | "teach")[] = [];
  bug: YardTestBug | null = null;

  constructor(readonly before: PictureAI, readonly after: PictureAI, readonly tray: YardItem[]) {}

  /** 🧪 test my drawings: a new pass over the whole tray. The first is BEFORE; one made after 📚 Teach is AFTER (on the
   *  picture AI that was taught). The stage walks the returned run with ask and put, one drawing at a time. */
  test(): YardTestEvent {
    if (this.bug) return { kind: "idle" };
    const when = this.taught ? "after" : "before";
    const run = new YardRun(this.taught ? this.after : this.before, this.tray);
    this.passes.push({ when, run });
    this.order.push("test");
    return { kind: "pass", when, run };
  }

  /** 📚 Teach: add the new example. Teaching before any test is the bug: there is nothing to compare. */
  teach(): YardTestEvent {
    if (this.bug) return { kind: "idle" };
    if (!this.passes.length) { this.bug = "teachFirst"; return { kind: "bug", bug: "teachFirst" }; }
    this.order.push("teach");
    if (this.taught) return { kind: "idle" };
    this.taught = true;
    return { kind: "teach", from: this.before.examples.length, to: this.after.examples.length };
  }

  /** the results of the latest pass of one kind */
  results(when: "before" | "after"): PassResult[] {
    const p = [...this.passes].reverse().find((x) => x.when === when);
    if (!p) return [];
    return p.run.answers.map((a) => ({ item: a.item, says: a.says, right: a.item.truth === a.says }));
  }
  get done(): { before: boolean; after: boolean } {
    const full = (when: "before" | "after") => this.passes.some((p) => p.when === when && p.run.puts === p.run.total && p.run.total > 0);
    return { before: full("before"), after: full("after") };
  }
}

/** Lesson 5's pill texts. */
export const YARD_PILL_L5 = {
  teachFirst: "Test first, so you can see what changed.",
  testAgain: "Test them again after Teach.",
  oneTestNoTeach: "Add 📚 Teach, then test them again.",
  twoTestsNoTeach: "Put 📚 Teach between the two tests.",
  nothing: "Nothing was tested yet. Add 🧪 test my drawings.",
  unfinished: "The test did not finish. Press ▶ again.",
  loose: "Snap your blocks under the green flag.",
} as const;

export type YardTestVerdict = { win: true } | { win: false; pill: string; ring: "teach" | "tray" | "none"; point?: YardPoint };

/** Judge a finished Lesson 5 program: test, then Teach, then test again, each pass over every drawing. */
export function judgeYardTest(t: YardTestRun, o: { loose?: boolean } = {}): YardTestVerdict {
  if (t.bug === "teachFirst") return { win: false, pill: YARD_PILL_L5.teachFirst, ring: "teach", point: LIT };
  const tests = t.order.filter((x) => x === "test").length;
  if (o.loose && !(t.done.before && t.done.after && t.taught)) return { win: false, pill: YARD_PILL_L5.loose, ring: "tray", point: { block: "event_when_flag_clicked", where: "canvas" } };
  if (tests === 0) return { win: false, pill: YARD_PILL_L5.nothing, ring: "tray", point: pal("yard_test_all") };
  const d = t.done;
  if (!t.taught) return { win: false, pill: tests === 1 ? YARD_PILL_L5.oneTestNoTeach : YARD_PILL_L5.twoTestsNoTeach, ring: "teach", point: pal("yard_teach") };
  if (!d.after) return { win: false, pill: YARD_PILL_L5.testAgain, ring: "teach", point: pal("yard_test_all") };
  if (!d.before) return { win: false, pill: YARD_PILL_L5.unfinished, ring: "tray" };
  return { win: true };
}

/** Lesson 5 after a win: what Teach changed. fixed: wrong BEFORE, right AFTER. stillWrong: wrong both times. broken:
 *  right BEFORE, wrong AFTER (an own picture AI can do this). */
export function teachChange(t: YardTestRun): { fixed: string[]; stillWrong: string[]; broken: string[] } {
  const before = new Map(t.results("before").map((r) => [r.item.id, r.right]));
  const after = t.results("after");
  return {
    fixed: after.filter((r) => r.right && before.get(r.item.id) === false).map((r) => r.item.id),
    stillWrong: after.filter((r) => !r.right && before.get(r.item.id) !== true).map((r) => r.item.id),
    broken: after.filter((r) => !r.right && before.get(r.item.id) === true).map((r) => r.item.id),
  };
}

/**
 * The one line a WIN shows where the hint was (Suneet, 17 Nov: winning was silent). NOT "right": the program finished,
 * a person still checks the rows, so the line says what happened and (Lesson 1) asks the child to check.
 */
export function yardWinLine(lesson: number, run: YardRun | null, test?: YardTestRun | null, o: { again?: boolean } = {}): string {
  if (lesson === 6 && run) {
    // no scoreboard: the ✓ / ✗ marks on the cards ARE the tally; this line only says the count
    const right = run.rightMarks, wrong = run.marks.size - right;
    if (!o.again) return `${right} right, ${wrong} wrong.`;
    const before = runNew(packAI()).filter((r) => r.says === "triangle").length;
    return `${right} right! Before the fix: ${before}.`;
  }
  if (lesson === 5 && test) {
    const { fixed, stillWrong, broken } = teachChange(test);
    const n = (k: number) => (k === 1 ? "1 drawing" : `${k} drawings`);
    const is = (k: number) => (k === 1 ? "1 is" : `${k} are`);
    // only what is true for EVERY picture AI: the reason a drawing stays wrong is not always "we did not teach that kind"
    const head = fixed.length ? `Teach fixed ${n(fixed.length)}.` : "Teach did not fix any.";
    if (!stillWrong.length && !broken.length) return fixed.length ? `Teach fixed ${n(fixed.length)}! Every drawing is right now.` : "Teach did not fix any. Look at the AFTER yard.";
    const parts = [head];
    if (stillWrong.length) parts.push(`${is(stillWrong.length)} still wrong.`);
    if (broken.length) parts.push(`${is(broken.length)} wrong now that ${broken.length === 1 ? "was" : "were"} right.`);
    return parts.join(" ");
  }
  const total = run?.total ?? 3;
  if (lesson === 4) {
    const k = run?.pocket.length ?? 1;
    return `All ${total} done! ${k === 1 ? "The fooled one is" : `The ${k} fooled ones are`} in the ! pocket.`;
  }
  if (lesson === 3) return `All ${total} sorted with one 🔁 repeat!`;
  return `All ${total} sorted! Now check each row 👀`;
}

/* ── the teacher's record (store.noteBoard): plain English, the labels the child saw ── */

export function yardLines(run: YardRun, o: { practice: boolean; hasLoop: boolean; won: boolean; lesson?: number; again?: boolean; fix?: YardKit["fix"] }): string[] {
  const said = run.answers.map((a, i) => `Drawing ${i + 1}: ${SHAPE_NAME[a.says]}`);
  const lines = [
    o.lesson === 6
      ? `Ran their tally program on the practice picture AI ${o.again ? (o.fix === "none" ? "before any fix (the wrong example is still named Circle)" : "after the fix (the wrong example renamed Triangle)") : "with one wrong example (a triangle named Circle)"}`
      : `Ran their sorting program on ${o.practice ? "the practice picture AI" : "their own picture AI"}`,
    run.asks ? `Asked ${run.asks === 1 ? "1 time" : `${run.asks} times`} (${said.join(", ")})` : "Asked 0 times",
    `Sorted ${run.sorted} of ${run.total} drawings into rows`,
  ];
  if (o.lesson === 4) {
    const kept = run.pocket.map((it) => run.answers.findIndex((a) => a.item === it) + 1);
    lines.push(kept.length ? `Put ${kept.length === 1 ? "1 drawing" : `${kept.length} drawings`} in the ! pocket (${kept.map((k) => `Drawing ${k}`).join(", ")})` : "Put nothing in the ! pocket");
  }
  if (o.lesson === 6) {
    const marks = run.answers.map((a, i) => (run.marks.has(a.item.id) ? `Drawing ${i + 1}: ${run.marks.get(a.item.id) ? "✓" : "✗"}` : null)).filter(Boolean);
    lines.push(marks.length ? `Tallied ${marks.length === 1 ? "1 drawing" : `${marks.length} drawings`} (${marks.join(", ")})` : "Tallied 0 drawings");
    if (o.again) {
      const before = runNew(packAI()).filter((r) => r.says === "triangle").length;
      if (o.fix !== "none") lines.push(`Before the fix: ${before} right, ${run.total - before} wrong. After the fix: ${run.rightMarks} right, ${run.marks.size - run.rightMarks} wrong`);
      if (o.fix === "fixed-practice") lines.push("No fix of their own on this device: ran the fixed practice picture AI");
      if (o.fix === "none") lines.push("Ran before fixing the name in the Lab");
    }
  }
  if (o.lesson !== 1) lines.push(o.hasLoop ? "Used 🔁 repeat" : "No 🔁 repeat in the program");
  if (o.won) lines.push(o.lesson === 4 ? "Every fooled drawing is in the pocket, and no right one" : o.lesson === 6 ? (o.again ? "Tallied every drawing after the fix: all right" : "Tallied every drawing: the marks match the answers") : "The tray emptied: all drawings sorted");
  return lines;
}

/** The last line of a record that came from a WINNING run (a replay that does not win must not replace it). */
export const YARD_WIN_LINES = [
  "The tray emptied: all drawings sorted",
  "Every fooled drawing is in the pocket, and no right one",
  "Tested, taught, then tested again",
  "Tallied every drawing: the marks match the answers",
  "Tallied every drawing after the fix: all right",
] as const;
export const isWinningRecord = (lines: readonly string[] | undefined | null): boolean => !!lines?.some((l) => (YARD_WIN_LINES as readonly string[]).includes(l));

/** Lesson 5's record: the order the blocks ran and how many were right before and after Teach. */
export function yardTestLines(t: YardTestRun, o: { practice: boolean; won: boolean }): string[] {
  const right = (r: PassResult[]) => r.filter((x) => x.right).length;
  const b = t.results("before"), a = t.results("after");
  const lines = [
    `Ran their test program on ${o.practice ? "the practice picture AI" : "their own picture AI"}`,
    `Block order: ${t.order.map((x) => (x === "test" ? "test" : "Teach")).join(", ") || "none"}`,
  ];
  if (b.length) lines.push(`Before Teach: right on ${right(b)} of ${t.tray.length} (${b.map((x, i) => `Drawing ${i + 1}: ${SHAPE_NAME[x.says]}`).join(", ")})`);
  if (a.length) lines.push(`After Teach: right on ${right(a)} of ${t.tray.length} (${a.map((x, i) => `Drawing ${i + 1}: ${SHAPE_NAME[x.says]}`).join(", ")})`);
  if (o.won) lines.push("Tested, taught, then tested again");
  return lines;
}

/** helper for the stage and tests: ask then put every drawing of a pass (what 🧪 test my drawings does) */
export function playPass(run: YardRun): void {
  while (run.tray.length) { const e = run.ask(); if (e.kind !== "ask") return; run.put(); }
}

