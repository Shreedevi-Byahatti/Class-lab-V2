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
 * Contract: docs/ai-studio/g1-2/ttm-coding-yard.md. Pure (no React, no store) so yard.test.ts pins it.
 */
import { unpackPixels } from "../trainer/pack64";
import { rasterize, type Doodle } from "../trainer/raster";
import { SHAPE_NAME } from "./liveMatch";
import { COMPARE, HABIT2, askAI, drawingOf, myPictureAI, practicePictureAI, type L3Drawing, type PictureAI, type Shape } from "./m8l3Activities";
import { myLesson3Tests } from "./m8l4Activities";
import { CHECK_DRAWINGS } from "./m8l1Activities";
import type { DoodleLedger } from "./types";

/** Where a lesson's tray gets its drawings (stageConfig.source). L3: the child's fair-test drawings. */
export type YardSource = "l1-three" | "l3-my-tests";
export const YARD_TRAY_SIZE = 3;

/** A drawing in the tray: its pixels (what the picture AI looks at) and, for a board drawing, its strokes. */
export type YardItem = { id: string; px: Float32Array; doodle?: Doodle; label: string };
export type YardKit = { ai: PictureAI; tray: YardItem[] };

const boardItem = (d: L3Drawing, label: string): YardItem | null => {
  const doodle = drawingOf(d);
  return doodle ? { id: d.id, px: rasterize(doodle), doodle, label } : null;
};

/**
 * The tray and the picture AI for a lesson's code step.
 * `l3-my-tests`: the child's own Lesson 3 fair tests on their own picture AI (they made two; the tray is topped up
 * to three with Lesson 3's soft-cornered triangle so repeat 3 has a third drawing). With no picture AI on this
 * device: the practice picture AI and Lesson 3's compare drawings plus the same triangle.
 */
export function yardKit(source: YardSource, l2: DoodleLedger | null | undefined, l3: DoodleLedger | null | undefined): YardKit {
  // `l1-three`: the three drawings the child just checked on Lesson 1's last board, on the practice picture AI (the
  // sideways triangle lands in the wrong row, as it did on that board)
  if (source === "l1-three") {
    const tray = CHECK_DRAWINGS.map((d) => ({ id: d.id, px: rasterize(d.doodle), doodle: d.doodle, label: "a drawing you checked" }));
    return { ai: practicePictureAI(), tray };
  }
  const mine = myPictureAI(l2);
  const tray: YardItem[] = [];
  if (mine) {
    for (const t of myLesson3Tests(l3, mine).slice(0, YARD_TRAY_SIZE)) tray.push({ id: t.card.id, px: unpackPixels(t.card.b64!), label: "my test drawing" });
  } else {
    for (const d of COMPARE) { const it = boardItem(d, "a test drawing"); if (it) tray.push(it); }
  }
  for (const d of [HABIT2]) {
    if (tray.length >= YARD_TRAY_SIZE) break;
    const it = boardItem(d, "a test drawing");
    if (it) tray.push(it);
  }
  return { ai: mine ?? practicePictureAI(), tray: tray.slice(0, YARD_TRAY_SIZE) };
}

/* ── the run ─────────────────────────────────────────────────────────────── */

/** A bug the stage SEES as it happens (the run stops there, the rest of the program does nothing). */
export type YardBug = "putFirst" | "tvFull" | "trayEmpty";
export type YardEvent =
  | { kind: "ask"; item: YardItem; says: Shape }
  | { kind: "put"; item: YardItem; row: Shape }
  | { kind: "bug"; bug: YardBug }
  | { kind: "idle" };

export class YardRun {
  tray: YardItem[];
  /** the drawing in the TV and what the picture AI said about it */
  tv: { item: YardItem; says: Shape } | null = null;
  rows: Record<Shape, YardItem[]> = { circle: [], triangle: [] };
  /** every answer, in order (the teacher's record) */
  answers: { item: YardItem; says: Shape }[] = [];
  asks = 0;
  puts = 0;
  bug: YardBug | null = null;
  readonly total: number;

  constructor(private readonly ai: PictureAI, tray: YardItem[]) {
    this.tray = [...tray];
    this.total = tray.length;
  }

  private fail(bug: YardBug): YardEvent { this.bug = bug; return { kind: "bug", bug }; }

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
    this.answers.push({ item, says: a.says });
    this.asks += 1;
    return { kind: "ask", item, says: a.says };
  }

  /** 🧺 put it in its row: the drawing in the TV drops into the row of its answer. */
  put(): YardEvent {
    if (this.bug) return { kind: "idle" };
    if (!this.tv) return this.fail("putFirst");
    const { item, says } = this.tv;
    this.rows[says] = [...this.rows[says], item];
    this.tv = null;
    this.puts += 1;
    return { kind: "put", item, row: says };
  }

  /** drawings sorted into a row */
  get sorted(): number { return this.rows.circle.length + this.rows.triangle.length; }
}

/* ── the verdict ─────────────────────────────────────────────────────────── */

/** Where the red ring goes: the drawings left in the tray, the drawing in the TV, or the TV itself. */
export type YardRing = "tray" | "tv" | "tvFrame" | "none";
export type YardVerdict = { win: true } | { win: false; pill: string; ring: YardRing };

/** Lesson 1's pill texts (sequence only, no repeat block in the palette). */
export const YARD_PILL_L1 = {
  putFirst: "Ask first, then put it in its row.",
  tvFull: "Put the drawing in its row before you ask again.",
  trayEmpty: "The tray is empty. Take away the extra blocks.",
  stuck: "A drawing is stuck in the TV. Add 🧺 put it in its row.",
  nothing: "Nothing was asked yet. Add 🤖 ask the picture AI.",
  left: "A drawing is still in the tray. Add more blocks.",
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
} as const;

/**
 * Judge a finished run for Lesson 3. `hasLoop`: the program under the flag holds a 🔁 repeat (so the pill can say
 * "change repeat to 3"). A win does NOT need the loop here: a 6-block program that sorts all three still wins the
 * scene, and the existing forcing (`requireBlockType: ["controls_repeat_ext"]`) then asks for the tidy way.
 */
export function judgeYard(run: YardRun, o: { hasLoop: boolean; lesson?: number }): YardVerdict {
  if (o.lesson === 1) {
    const P = YARD_PILL_L1;
    if (run.bug === "putFirst") return { win: false, pill: P.putFirst, ring: "tvFrame" };
    if (run.bug === "tvFull") return { win: false, pill: P.tvFull, ring: "tv" };
    if (run.bug === "trayEmpty") return { win: false, pill: P.trayEmpty, ring: "tvFrame" };
    if (run.tv) return { win: false, pill: P.stuck, ring: "tv" };
    if (run.asks === 0) return { win: false, pill: P.nothing, ring: "tray" };
    if (run.tray.length > 0) return { win: false, pill: P.left, ring: "tray" };
    return run.sorted === run.total && run.puts === run.total ? { win: true } : { win: false, pill: P.left, ring: "tray" };
  }
  if (run.bug === "putFirst") return { win: false, pill: YARD_PILL.putFirst, ring: "tvFrame" };
  if (run.bug === "tvFull") return { win: false, pill: YARD_PILL.tvFull, ring: "tv" };
  if (run.bug === "trayEmpty") return { win: false, pill: o.hasLoop ? YARD_PILL.trayEmpty : YARD_PILL.trayEmptyNoLoop, ring: "tvFrame" };
  if (run.tv) return { win: false, pill: YARD_PILL.stuck, ring: "tv" };
  if (run.asks === 0) return { win: false, pill: YARD_PILL.nothing, ring: "tray" };
  const left = run.tray.length;
  if (left > 0) {
    const pill = !o.hasLoop ? YARD_PILL.leftNoLoop : left === 1 ? YARD_PILL.oneLeft : YARD_PILL.manyLeft(left);
    return { win: false, pill, ring: "tray" };
  }
  if (run.sorted === run.total && run.puts === run.total) return { win: true };
  return { win: false, pill: YARD_PILL.leftNoLoop, ring: "tray" };
}

/* ── the teacher's record (store.noteBoard): plain English, the labels the child saw ── */

export function yardLines(run: YardRun, o: { practice: boolean; hasLoop: boolean; won: boolean; lesson?: number }): string[] {
  const said = run.answers.map((a, i) => `Drawing ${i + 1}: ${SHAPE_NAME[a.says]}`);
  const lines = [
    `Ran their sorting program on ${o.practice ? "the practice picture AI" : "their own picture AI"}`,
    run.asks ? `Asked ${run.asks === 1 ? "1 time" : `${run.asks} times`} (${said.join(", ")})` : "Asked 0 times",
    `Sorted ${run.sorted} of ${run.total} drawings into rows`,
  ];
  if (o.lesson !== 1) lines.push(o.hasLoop ? "Used 🔁 repeat" : "No 🔁 repeat in the program");
  if (o.won) lines.push("The tray emptied: all drawings sorted");
  return lines;
}
