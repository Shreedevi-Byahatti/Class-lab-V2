/**
 * YardStage: the Sorting Yard, the right rail of Teach the Machine's code steps (BlockLab owns the centre, like the
 * world steps). Contract + approved look: docs/ai-studio/g1-2/ttm-coding-yard.md, rail-world/index.html.
 *
 * ONE fixed board, scaled whole to the rail, in TWO sections with no dead band between them:
 *   1. top:    the tray (the drawings this program uses), the lap pill, the BIG TV (the shipped AiBox) with its label,
 *              and (Lesson 5) the 📚 Teach pill
 *   2. bottom: the two rows, ⭕ and 🔺 (each drawing lands in the row the picture AI said), and (Lesson 4+) the ! pocket
 * The child's blocks drive it (blocks-yard.ts); NOTHING here takes a tap. Every answer is the real engine
 * (lib/doodle/yard.ts YardRun and YardTestRun -> askAI). A bug is a red ring where it went wrong; the one hint is
 * BlockLab's pill. A win is NOT green: green means right, and a win only means the program finished (a person checks
 * the rows). The green Next button is the one win signal.
 *
 * Motion: the next drawing lifts out of the tray and flies into the TV (it goes BEHIND the TV, so it enters it), the
 * answer shape draws itself on the screen, the drawing drops out of the TV into its row (or the pocket).
 */
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import type { YardConfig } from "@/data/projects/schema";
import { useStore } from "@/store";
import { AiBox } from "@/components/concepts/DoodleM8L2Diagrams";
import { Drawing } from "@/components/concepts/ActivityFrame";
import { noteBoardPart } from "@/lib/doodle/noteBoardPart";
import { L2_LESSON, type Shape } from "@/lib/doodle/m8l3Activities";
import { L3_LESSON, L4_LESSON } from "@/lib/doodle/m8l4Activities";
import { L5_LESSON } from "@/lib/doodle/m8l5Activities";
import { L6_LESSON } from "@/lib/doodle/m8l6Activities";
import { YardRun, YardTestRun, isWinningRecord, judgeYard, judgeYardTest, teachChange, yardKit, yardLines, yardTestLines, yardWinLine, type FooledHat, type YardItem, type YardPoint, type YardRing } from "@/lib/doodle/yard";
import { playAllDone, playYardAnswer, playYardDrop, playYardFly } from "@/lib/sfx";

type Props = { config: YardConfig; projectId: string; taskId: string };
type Ring = YardRing | "teach";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const BLUE = "#2F6FD6", ORANGE = "#E07B1A", RED = "#ef4444";

/* the board, in design pixels: always 389 wide, as tall as the rail gives it. Two sections and NO dead band: the
   strip + the TV (section 1) and the two rows (section 2) share the whole height, the TV and the rows take what an
   empty gap used to. */
const W = 389;
/** the shortest board that still lays out cleanly; the stage scales DOWN to fit the rail when it is shorter than this */
const minHFor = (two: boolean) => (two ? 600 : 474);
const CARD = 44; // a drawing in the tray; in a row it grows with the row (Layout.card)
const TRAY_X = (i: number) => 62 + i * 50, TRAY_Y = 12;
const STRIP = 60, GAP = 8, POCKET_W = 104, POCKET_HEAD = 38;
/** Lesson 5's two yards: a header above each, a line between them */
const YARD_HEAD = 26, YARD_SEP = 14;
/** The TV is capped (Suneet, 17 Nov: "the tv might be too big"): the rows get the height, not the TV. Lesson 5 has
 *  four rows (a BEFORE yard and an AFTER yard), so its TV is smaller still. */
const TV_W = 280, TV_W_TWO = 200;
type Layout = ReturnType<typeof layoutFor>;
type Row = { shape: Shape; when?: "before" | "after" };
function layoutFor(h: number, o: { pocket: boolean; two: boolean }) {
  const hh = Math.max(minHFor(o.two), h);
  const tvW = o.two ? TV_W_TWO : TV_W;
  const tvH = tvW * 170 / 200;
  const tvY = STRIP + 12; // room for the "Practice" tag that floats above the TV
  const rowsTop = tvY + tvH + 24;
  const rowW = W - 28 - (o.pocket ? POCKET_W + 8 : 0);
  // Lessons 1, 3, 4: two rows share the height under the TV. Lesson 5: two whole yards, BEFORE (⭕, 🔺) and then AFTER
  // (⭕, 🔺), each under its own header, so before and after are never in the same row (Suneet, 17 Nov).
  const rowH = o.two
    ? Math.floor((hh - rowsTop - 8 - 2 * YARD_HEAD - 2 * GAP - YARD_SEP) / 4)
    : Math.floor((hh - rowsTop - 8 - GAP) / 2);
  // before and after cards are the same size: the before ones are only faded
  // where a row's first drawing starts (straight after the row's shape)
  const rowX0 = 70;
  // Lesson 4: a row is sized for TWO full-size drawings, the same size as Lessons 1 and 3 (it was sized for three, so
  // every drawing was about 62px against 88px). Three only meet in one row in a not-yet run; then that row's
  // drawings get smaller to fit (rowCard).
  const card = o.two ? Math.min(56, rowH - 12) : Math.min(88, rowH - 18, o.pocket ? Math.floor((rowW - rowX0) / 2) : Math.floor((rowW - 70 - 16) / 3));
  /** the size of a drawing in a row that holds `n` drawings */
  const rowCard = (n: number) => (o.two || n <= 2 ? card : Math.min(card, Math.floor((rowW + 8 - rowX0 - (n - 1) * 8) / n)));
  /** the size of a drawing in the ! pocket that holds `n` drawings (they stack down the pocket) */
  const pocketCard = (n: number) => Math.max(28, Math.min(card, POCKET_W - 16, Math.floor((2 * rowH + GAP - POCKET_HEAD - 6 - (Math.max(1, n) - 1) * 8) / Math.max(1, n))));
  const afterTop = rowsTop + YARD_HEAD + 2 * rowH + GAP + YARD_SEP;
  /** where a row starts: Lessons 1, 3, 4 have one yard; Lesson 5 has a BEFORE yard above an AFTER yard */
  const rowY = ({ shape, when }: Row) => {
    const k = shape === "circle" ? 0 : rowH + GAP;
    if (!o.two) return rowsTop + k;
    return (when === "after" ? afterTop : rowsTop) + YARD_HEAD + k;
  };
  return {
    h: hh, tvW, tvH, tvX: (W - tvW) / 2, tvY, rowsTop, afterTop, rowH, rowW, card, rowCard, pocketCard, pocketX: W - 14 - POCKET_W,
    tvCenter: { x: W / 2 - CARD / 2, y: tvY + tvH * 0.45 - CARD / 2 },
    rowY,
    rowX: (k: number, size = card) => rowX0 + k * (size + 8),
    // Lesson 5: each drawing keeps ONE column in both yards, so its AFTER card sits straight below its BEFORE one
    colX: (n: number) => 84 + n * (card + 32),
    cardY: (r: Row, size = card) => rowY(r) + (rowH - size) / 2,
  };
}

/** a Lesson 5 yard's header: BEFORE (muted, it is the old result) or AFTER 📚 (it is the one to read) */
const YardHead = ({ top, children, muted }: { top: number; children: string; muted?: boolean }) => (
  <span aria-hidden className="absolute font-extrabold" style={{ left: 16, top, fontSize: 16, letterSpacing: "0.06em", color: muted ? "#7C8497" : "#1E2A44", lineHeight: "20px", zIndex: 1 }}>{children}</span>
);

/** a shape drawn large (the TV's answer, a row's marker); `draw` makes it draw itself */
function ShapeArt({ shape, size, draw, width = 8 }: { shape: Shape; size: number; draw?: boolean; width?: number }) {
  const d = shape === "circle"
    ? "M50,10 a40,39 0 1,0 .1,0 Z"
    : "M50,10 L90,82 L10,82 Z";
  const color = shape === "circle" ? BLUE : ORANGE;
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
      <motion.path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"
        initial={draw ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 0.4, ease: "easeOut" }} />
    </svg>
  );
}

/** The child's own 32×32 drawing, smoothed so it reads as a crayon line next to the vector drawings: the bitmap is
 *  upscaled with smoothing, then its soft edge is firmed up with a little contrast. */
function SmoothThumb({ pixels, size, title }: { pixels: Float32Array; size: number; title: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const n = Math.round(Math.sqrt(pixels.length));
    const small = document.createElement("canvas"); small.width = n; small.height = n;
    const sctx = small.getContext("2d")!;
    const img = sctx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const v = Math.round(255 - Math.min(1, pixels[i]) * 235);
      img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = Math.min(255, v + 8); img.data[i * 4 + 3] = 255;
    }
    sctx.putImageData(img, 0, 0);
    const ctx = cv.getContext("2d")!;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(small, 0, 0, cv.width, cv.height);
  }, [pixels]);
  return <canvas ref={ref} width={160} height={160} role="img" aria-label={title} style={{ width: size, height: size, borderRadius: 10, background: "#fff", imageRendering: "auto", filter: "contrast(1.9) blur(0.4px)" }} />;
}

const ringOf = (run: YardRun, lesson: number): { ring: YardRing; ids: string[] } => {
  const v = judgeYard(run, { hasLoop: true, lesson });
  return v.win ? { ring: "none", ids: [] } : { ring: v.ring, ids: v.ringIds ?? [] };
};

const cardArt = (it: YardItem) => it.doodle
  ? <Drawing doodle={it.doodle} size={CARD} strokeWidth={6} label={it.label} />
  : <SmoothThumb pixels={it.px} size={CARD} title={it.label} />;

/** the small mark on a card in a row or the pocket. L1: 👀 on a card in a row that differs from what it really is (the
 *  child checks it). L4: ! on a card in the pocket. L5: ✓ or ✗ against what the drawing really is. */
function badgeFor(lesson: number, it: YardItem, at: "row" | "pocket", row?: Shape, marks?: Map<string, boolean>): { text: string; bg: string } | null {
  if (lesson === 1 && at === "row" && it.truth && row && row !== it.truth) return { text: "👀", bg: "#FDE68A" };
  if (lesson === 4 && at === "pocket") return { text: "!", bg: "#7C5CE0" };
  // L6: only a drawing the 📊 tally has marked wears a mark (no scoreboard: the marks ARE the tally)
  if (lesson === 6 && at === "row" && marks?.has(it.id)) return marks.get(it.id) ? { text: "✓", bg: "#1F9D55" } : { text: "✗", bg: "#D64545" };
  if (lesson === 5 && at === "row" && it.truth && row) return row === it.truth ? { text: "✓", bg: "#1F9D55" } : { text: "✗", bg: "#D64545" };
  return null;
}

export const YardStage = forwardRef<MazeStageRef, Props>(function YardStage({ config, projectId, taskId }, ref) {
  const lesson = config.lesson;
  const isTest = lesson === 5;
  const l2 = useStore((s) => s.projects[L2_LESSON]?.doodle);
  const l3 = useStore((s) => s.projects[L3_LESSON]?.doodle);
  const l4 = useStore((s) => s.projects[L4_LESSON]?.doodle);
  const l5 = useStore((s) => s.projects[L5_LESSON]?.doodle);
  const l6 = useStore((s) => s.projects[L6_LESSON]?.doodle);
  /** Lesson 6: did the child finish the fix board here (so a lost ledger is a lost device, not a skipped fix) */
  const fixStepDone = useStore((s) => !!s.projects[L6_LESSON]?.completedTaskIds?.includes("fix-it"));
  const kit = useMemo(() => yardKit(config.source, l2, l3, { l4, l5, l6, again: config.again, fixStepDone }), [config.source, config.again, l2, l3, l4, l5, l6, fixStepDone]);
  const kitRef = useRef(kit);
  kitRef.current = kit;

  // Lessons 1, 3, 4: one YardRun. Lesson 5: a YardTestRun whose passes are YardRuns; `idle` shows the tray before any test.
  const makeRun = () => new YardRun(kitRef.current.ai, kitRef.current.tray);
  const makeTest = () => new YardTestRun(kitRef.current.ai, kitRef.current.after ?? kitRef.current.ai, kitRef.current.tray);
  const runRef = useRef(makeRun());
  const testRef = useRef(makeTest());
  const gen = useRef(0);
  const hasLoopRef = useRef(true);
  /** what the 😮 when it's fooled hat holds (Lesson 4), read off the canvas by the panel */
  const fooledRef = useRef<FooledHat | undefined>(undefined);
  /** the rest of what the panel read off the canvas: loose blocks, the repeat's number */
  const progRef = useRef<{ loose?: boolean; repeatTimes?: number; fooledHats?: number; fooledPutHat?: string }>({});
  const judgeOpts = () => ({ hasLoop: hasLoopRef.current, lesson, again: config.again, fix: kitRef.current.fix, fooledHat: fooledRef.current, loose: progRef.current.loose, repeatTimes: progRef.current.repeatTimes, fooledHats: progRef.current.fooledHats, fooledPutHat: progRef.current.fooledPutHat });
  /** where the last not-yet hint points in BlockLab (the panel rings that block) */
  const pointRef = useRef<YardPoint | null>(null);
  /** the block that made the run's mistake (the run goes on calling the next blocks, so the last one lit is not it) */
  const bugBlockRef = useRef<string | null>(null);
  const blame = (block?: string) => { if (!bugBlockRef.current && block) bugBlockRef.current = block; };
  const wonRef = useRef(false);
  const [, setTick] = useState(0);
  const bump = () => setTick((n) => n + 1);
  const [looking, setLooking] = useState(false);
  const [tvShape, setTvShape] = useState<Shape | null>(null);
  const [ring, setRing] = useState<Ring>("none");
  const [ringIds, setRingIds] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const [teachN, setTeachN] = useState(kit.ai.examples.length);
  /** the drawing the TV is looking at (shown small under its answer, so three ⭕ answers are about three drawings) */
  const [tvItem, setTvItem] = useState<YardItem | null>(null);

  // a different kit (the ledgers changed) while no run is going: start from the new tray
  useEffect(() => {
    if (runRef.current.asks === 0 && testRef.current.passes.length === 0) { runRef.current = makeRun(); testRef.current = makeTest(); setTeachN(kit.ai.examples.length); bump(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kit]);

  /** the pass or run on screen now */
  const current = (): YardRun => (isTest ? testRef.current.passes[testRef.current.passes.length - 1]?.run ?? runRef.current : runRef.current);

  /** the generation whose run wrote a WINNING record: only a later non-winning state of that SAME run may replace it */
  const winGen = useRef(-1);
  const note = (hasLoop: boolean, didWin: boolean) => {
    const practice = kitRef.current.ai.kind === "practice";
    // a replay that did not win must not replace a winning record (a new winning run may)
    if (!didWin && winGen.current !== gen.current && isWinningRecord(useStore.getState().projects[projectId]?.boardRecords?.[taskId]?.lines)) return;
    if (didWin) winGen.current = gen.current;
    noteBoardPart(projectId, taskId, "Sorting Yard", isTest
      ? yardTestLines(testRef.current, { practice, won: didWin })
      : yardLines(runRef.current, { practice, hasLoop, won: didWin, lesson, again: config.again, fix: kitRef.current.fix }));
  };
  /** write the record for the state the engine is in NOW: the final record exists the moment of the win, before any end animation */
  const record = () => {
    const win = isTest ? judgeYardTest(testRef.current, { loose: progRef.current.loose }).win : judgeYard(runRef.current, judgeOpts()).win;
    note(hasLoopRef.current, win);
  };
  const stopOn = (r: Ring, ids: string[] = []) => { setRing(r); setRingIds(ids); setLooking(false); bump(); };

  /** one 🤖 ask: the drawing flies into the TV, the TV answers */
  const animAsk = async (run: YardRun, g: number, block?: string): Promise<boolean | undefined> => {
    const ev = run.ask();
    if (ev.kind === "bug") { blame(block); const r = ringOf(run, lesson); stopOn(r.ring, r.ids); return; }
    if (ev.kind !== "ask") return;
    setTvShape(null); setTvItem(ev.item); setLooking(true); bump(); playYardFly();
    await sleep(430);
    if (g !== gen.current) return;
    playYardAnswer(); setLooking(false); setTvShape(ev.says);
    await sleep(460);
    return ev.fooled;
  };
  /** one 🧺 put / ❗ keep: the drawing drops out of the TV */
  const animPut = async (run: YardRun, g: number, keep: boolean, block?: string) => {
    const ev = keep ? run.keep() : run.put();
    if (ev.kind === "bug") { blame(block); const r = ringOf(run, lesson); stopOn(r.ring, r.ids); return; }
    if (ev.kind !== "put" && ev.kind !== "keep") return;
    playYardDrop(); bump();
    record();
    await sleep(480);
  };

  /** one 📊 tally: the card just put gets its ✓ or ✗ */
  const animTally = async (run: YardRun, block?: string) => {
    const ev = run.tally();
    if (ev.kind === "bug") { blame(block); const r = ringOf(run, lesson); stopOn(r.ring, r.ids); return; }
    if (ev.kind !== "tally") return;
    playYardAnswer(); bump();
    record();
    await sleep(520);
  };

  const handlers: StageHandlers = useMemo(() => ({
    yardAsk: async (block?: string) => animAsk(runRef.current, gen.current, block),
    yardPut: async (block?: string) => { await animPut(runRef.current, gen.current, false, block); },
    yardKeep: async (block?: string) => { await animPut(runRef.current, gen.current, true, block); },
    yardTally: async (block?: string) => { await animTally(runRef.current, block); },
    // Lesson 5: 🧪 test my drawings is a whole pass, each drawing asked and put in turn
    yardTestAll: async () => {
      const g = gen.current, t = testRef.current;
      const e = t.test();
      if (e.kind !== "pass") return;
      setTvShape(null); setTvItem(null); bump();
      for (let i = 0; i < e.run.total; i++) {
        if (g !== gen.current) return;
        await animAsk(e.run, g);
        if (g !== gen.current) return;
        await animPut(e.run, g, false);
      }
    },
    // Lesson 5: 📚 Teach adds the one more example (the AI used for the next test)
    yardTeach: async (block?: string) => {
      const g = gen.current, t = testRef.current;
      const e = t.teach();
      if (e.kind === "bug") { blame(block); stopOn("teach"); return; }
      if (e.kind !== "teach") return;
      playYardAnswer(); setTeachN(e.to); bump();
      record();
      await sleep(800);
      void g;
    },
    // No-op sprite-stage handlers so a stray block never crashes the worker.
    say: async () => {}, showCharacter: async () => {}, hideCharacter: async () => {}, setBackground: async () => {},
    showAnswerButtons: async () => false, bumpScore: () => {}, resetScore: () => {}, celebrate: async () => {},
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  useImperativeHandle(ref, () => ({
    handlers,
    reset() {
      gen.current += 1;
      runRef.current = makeRun(); testRef.current = makeTest();
      wonRef.current = false; pointRef.current = null; bugBlockRef.current = null;
      setLooking(false); setTvShape(null); setTvItem(null); setRing("none"); setRingIds([]); setWon(false); setTeachN(kitRef.current.ai.examples.length); bump();
    },
    getResult(final?: boolean) {
      const win = isTest ? judgeYardTest(testRef.current, { loose: progRef.current.loose }).win : judgeYard(runRef.current, judgeOpts()).win;
      if (!win) return "lose";
      // the rail asks on every render, mid-run too (a run can sort all 3 and then go wrong): only the panel's ask at
      // the END of a run marks the win
      if (!final) return wonRef.current ? "win" : "lose";
      // the rail also asks (to tick the step): only the first answer changes the screen. Not green: the program
      // finished, a person checks the rows. The green Next button and a soft sound are the win.
      if (!wonRef.current) { wonRef.current = true; setWon(true); setRing("none"); setRingIds([]); playAllDone(); note(hasLoopRef.current, true); }
      return "win";
    },
    programInfo(ctx) { hasLoopRef.current = ctx.hasLoop; fooledRef.current = ctx.fooledHat; progRef.current = { loose: ctx.loose, repeatTimes: ctx.repeatTimes, fooledHats: ctx.fooledHats, fooledPutHat: ctx.fooledPutHat }; },
    whyNot(ctx) {
      hasLoopRef.current = ctx?.hasLoop ?? true;
      if (ctx) { fooledRef.current = ctx.fooledHat; progRef.current = { loose: ctx.loose, repeatTimes: ctx.repeatTimes, fooledHats: ctx.fooledHats, fooledPutHat: ctx.fooledPutHat }; }
      if (isTest) {
        const v = judgeYardTest(testRef.current, { loose: progRef.current.loose });
        if (v.win) { pointRef.current = null; return null; }
        setRing(v.ring); setRingIds([]); note(false, false);
        pointRef.current = v.point ?? null;
        return v.pill;
      }
      const v = judgeYard(runRef.current, judgeOpts());
      if (v.win) { pointRef.current = null; return null; }
      setRing(v.ring); setRingIds(v.ringIds ?? []);
      note(hasLoopRef.current, false);
      pointRef.current = v.point ?? null;
      return v.pill;
    },
    pointAt() {
      const pt = pointRef.current;
      if (pt?.where !== "lit") return pt;
      return bugBlockRef.current ? { where: "id", id: bugBlockRef.current, hat: pt.hat } : null;
    },
    winLine() { return wonRef.current ? yardWinLine(lesson, isTest ? null : runRef.current, isTest ? testRef.current : null, { again: config.again }) : null; },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [handlers]);

  /* the board scales as a whole to the rail */
  // The ! pocket shows only where a block can fill it (Lesson 4's ❗ put it in the ! pocket). In Lesson 5 it sat empty
  // and faded next to drawings marked ✗, so it read as broken (Suneet, 17 Nov: "fooled, that tray is not working").
  const hasPocket = config.parts.includes("pocket") && !isTest;
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 389, h: 474 });
  const scale = Math.max(0.2, Math.min(room.w / W, room.h / minHFor(isTest), 1.5));
  const L: Layout = layoutFor(room.h / scale, { pocket: hasPocket, two: isTest });
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setRoom({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); setRoom({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  /* where every drawing is: in the tray, hidden in the TV, in a row, or in the pocket */
  const run = current();
  const all = kit.tray;
  const passNo = isTest ? testRef.current.passes.length : 0;
  type Spot = { x: number; y: number; k: number; at: "tray" | "tv" | "row" | "pocket"; row?: Shape; o?: number };
  // Lesson 5: the first pass is the BEFORE one: its results land in the BEFORE yard; the AFTER pass lands in the AFTER
  // yard below, while the BEFORE results stay where they were, faded
  const isBefore = isTest && testRef.current.passes[testRef.current.passes.length - 1]?.when === "before";
  const place = (it: YardItem): Spot => {
    const same = (x: YardItem | null | undefined) => !!x && x.id === it.id;
    if (run.tray.some(same)) return { x: TRAY_X(all.indexOf(it)), y: TRAY_Y, k: 1, at: "tray" };
    if (same(run.tv?.item)) return { ...L.tvCenter, k: 1, at: "tv" };
    const pk = run.pocket.findIndex(same);
    if (pk >= 0) {
      const size = L.pocketCard(run.pocket.length);
      return { x: L.pocketX + (POCKET_W - size) / 2, y: L.rowsTop + POCKET_HEAD + pk * (size + 8), k: size / CARD, at: "pocket" };
    }
    for (const s of ["circle", "triangle"] as const) {
      const k = run.rows[s].findIndex(same);
      if (k >= 0) {
        if (!isTest) {
          const size = L.rowCard(run.rows[s].length);
          return { x: L.rowX(k, size), y: L.cardY({ shape: s }, size), k: size / CARD, at: "row", row: s };
        }
        return { x: L.colX(all.indexOf(it)), y: L.cardY({ shape: s, when: isBefore ? "before" : "after" }), k: L.card / CARD, at: "row", row: s };
      }
    }
    return { x: TRAY_X(0), y: TRAY_Y, k: 1, at: "tray" };
  };
  const practice = kit.ai.kind === "practice";
  const beforeRun = isTest && testRef.current.passes.length > 1 ? testRef.current.passes.find((p) => p.when === "before")?.run : undefined;
  const pocketUsed = run.pocket.length > 0;

  return (
    <div className="w-full h-full select-none" style={{ background: "#FBFAF7", minHeight: 0 }} data-testid="yard-stage" data-yard-lesson={lesson} data-yard-won={won ? "1" : undefined}>
      <div ref={box} className="relative w-full h-full overflow-hidden">
        <div className="absolute" style={{ width: W, height: L.h, left: "50%", top: 0, transform: `translateX(-50%) scale(${scale})`, transformOrigin: "top center" }}>
          {/* ── section 1: the tray, the lap pill, the TV and its label ── */}
          <span aria-hidden className="absolute" style={{ left: 14, top: TRAY_Y + 8, fontSize: 24 }}>🗂️</span>
          {all.map((_, i) => (
            <span key={i} aria-hidden className="absolute" style={{ left: TRAY_X(i), top: TRAY_Y, width: CARD, height: CARD, borderRadius: 11, border: "2px dashed #DCD8CE", boxSizing: "border-box" }} />
          ))}
          {config.parts.includes("laps") ? (
            <span data-testid="yard-laps" className="absolute grid place-items-center font-extrabold" style={{ left: 232, top: TRAY_Y + 6, width: 80, height: 32, borderRadius: 16, fontSize: 16, color: "#2E8A57", background: "#E6F4EC", opacity: run.asks ? 1 : 0.4, transition: "opacity .25s" }}>
              ↻ {run.asks}/{run.total}
            </span>
          ) : null}

          {/* the big TV: above the drawings, so a drawing that flies into it goes in */}
          <div className="absolute" style={{ left: L.tvX, top: L.tvY, width: L.tvW, zIndex: 2, borderRadius: 28, boxShadow: ring === "tv" || ring === "tvFrame" ? `0 0 0 5px ${RED}` : "none", transition: "box-shadow .2s" }} data-testid="yard-tv">
            <AiBox width={L.tvW} lit={!!tvShape && !looking && !won}
              screen={looking
                ? <motion.span className="font-extrabold" style={{ fontSize: 44, color: "#8E9AB0", letterSpacing: 6 }} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 0.7 }}>···</motion.span>
                : tvShape
                  ? <span key={`${passNo}-${run.asks}-${tvShape}`} data-testid="yard-says" data-says={tvShape} className="flex flex-col items-center" style={{ gap: 3, opacity: won ? 0.3 : 1, transition: "opacity .5s" }}>
                      <ShapeArt shape={tvShape} size={Math.round(L.tvW * 0.34)} draw />
                      {tvItem ? <span data-testid="yard-asked" style={{ width: Math.round(L.tvW * 0.17), height: Math.round(L.tvW * 0.17), display: "block", transform: "none" }}><span style={{ display: "block", transform: `scale(${(L.tvW * 0.17) / CARD})`, transformOrigin: "top left", width: CARD, height: CARD, borderRadius: 9, boxShadow: "0 1px 3px rgba(30,42,68,.3)", overflow: "hidden" }}>{cardArt(tvItem)}</span></span> : null}
                    </span>
                  : <span className="font-extrabold" style={{ fontSize: Math.round(L.tvW * 0.2), color: "#C2C8D4" }}>?</span>} />
          </div>
          <span className="absolute text-center font-extrabold" style={{ left: 0, width: W, top: L.tvY + L.tvH + 4, fontSize: 11, letterSpacing: "0.12em", color: "#8A90A0", zIndex: 3 }}>
            {practice ? "PRACTICE PICTURE AI" : "MY PICTURE AI"}
          </span>
          {config.parts.includes("teach") ? (
            <motion.span key={teachN} data-testid="yard-teach" className="absolute grid place-items-center font-extrabold" initial={{ scale: 1.35 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 14 }}
              style={{ right: 14, top: L.tvY + L.tvH - 2, height: 26, padding: "0 12px", borderRadius: 13, fontSize: 14, color: "#6B47D6", background: "#EFEAFE", zIndex: 3, boxShadow: ring === "teach" ? `0 0 0 4px ${RED}` : "none" }}>
              📚 {teachN}
            </motion.span>
          ) : null}
          {config.parts.includes("teach") && teachN > kit.ai.examples.length ? (
            <motion.span key={`plus-${teachN}`} data-testid="yard-teach-plus" aria-hidden className="absolute font-extrabold" initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -34 }} transition={{ duration: 1.4, ease: "easeOut" }}
              style={{ right: 22, top: L.tvY + L.tvH - 26, fontSize: 20, color: "#6B47D6", zIndex: 4 }}>
              +1
            </motion.span>
          ) : null}

          {/* ── section 2: the two rows (Lesson 5: a BEFORE yard and an AFTER yard), and the ! pocket ── */}
          {isTest ? <>
            <YardHead top={L.rowsTop + 2} muted>BEFORE</YardHead>
            <span aria-hidden className="absolute" style={{ left: 14, width: L.rowW, top: L.afterTop - YARD_SEP / 2 - 1, height: 2, borderRadius: 1, background: "#E4DFD3" }} />
            <YardHead top={L.afterTop + 2}>AFTER 📚</YardHead>
            {won ? (() => {
              const c = teachChange(testRef.current);
              return (
                <span data-testid="yard-teach-change" className="absolute font-extrabold" style={{ right: 16, top: L.afterTop + 3, fontSize: 13, lineHeight: "18px", color: "#1E2A44", zIndex: 1 }}>
                  {c.fixed.length ? <span style={{ color: "#1F9D55" }}>✓ {c.fixed.length} fixed</span> : null}
                  {c.fixed.length && c.stillWrong.length + c.broken.length ? "  ·  " : null}
                  {c.stillWrong.length + c.broken.length ? <span style={{ color: "#D64545" }}>✗ {c.stillWrong.length + c.broken.length} {c.fixed.length ? "still " : ""}wrong</span> : null}
                </span>
              );
            })() : null}
          </> : null}
          {(isTest ? (["before", "after"] as const) : ([undefined] as const)).flatMap((when) => (["circle", "triangle"] as const).map((s) => (
            <div key={`${when ?? "one"}-${s}`} data-testid={`yard-row-${s}`} data-when={when} className="absolute flex items-center" style={{ left: 14, top: L.rowY({ shape: s, when }), width: L.rowW, height: L.rowH, borderRadius: 18, background: s === "circle" ? "#EAF1FD" : "#FDF1E4", opacity: when === "before" ? 0.8 : 1 }}>
              <span style={{ marginLeft: 12 }}><ShapeArt shape={s} size={Math.min(isTest ? 32 : 44, L.rowH - 24)} width={9} /></span>
            </div>
          )))}
          {hasPocket ? (
            <div data-testid="yard-pocket" className="absolute grid justify-center font-extrabold" style={{ left: L.pocketX, top: L.rowsTop, width: POCKET_W, height: L.rowH * 2 + GAP, borderRadius: 18, background: "#F1ECFD", border: pocketUsed ? "2px solid transparent" : "2px dashed #A98EF0", boxSizing: "border-box", alignContent: "start", paddingTop: 2 }}>
              <span style={{ fontSize: 26, color: "#6B47D6", lineHeight: "34px", textAlign: "center" }}>!</span>
              {!pocketUsed ? <span style={{ fontSize: 13, color: "#6B47D6", fontWeight: 800, lineHeight: "15px", marginTop: -4 }}>fooled</span> : null}
            </div>
          ) : null}

          {/* ── the BEFORE results (Lesson 5) stay in the BEFORE yard, same size, faded, while the AFTER ones land below ── */}
          {beforeRun ? (["circle", "triangle"] as const).flatMap((s) => beforeRun.rows[s].map((it) => {
            const b = badgeFor(lesson, it, "row", s);
            return (
              <div key={`ghost-${it.id}`} data-testid="yard-ghost" className="absolute" style={{ left: L.colX(all.findIndex((x) => x.id === it.id)), top: L.cardY({ shape: s, when: "before" }), width: L.card, height: L.card, zIndex: 1 }}>
                <div style={{ width: CARD, height: CARD, transform: `scale(${L.card / CARD})`, transformOrigin: "top left", opacity: 0.6, borderRadius: 11, boxShadow: "0 1px 3px rgba(30,42,68,.14)", overflow: "hidden" }}>{cardArt(it)}</div>
                {b ? <span className="absolute grid place-items-center font-extrabold" style={{ right: -9, top: -9, width: 22, height: 22, borderRadius: 11, fontSize: 13, color: "#fff", background: b.bg, opacity: 0.85 }}>{b.text}</span> : null}
              </div>
            );
          })) : null}

          {/* ── the drawings ── */}
          {all.map((it) => {
            const p = place(it);
            const ringed = (ring === "tray" && p.at === "tray") || (ring === "cards" && ringIds.includes(it.id));
            const b = p.at === "row" || p.at === "pocket" ? badgeFor(lesson, it, p.at, p.row, run.marks) : null;
            return (
              <motion.div key={`${passNo}-${it.id}`} data-testid="yard-card" data-at={p.at} className="absolute" style={{ left: 0, top: 0, width: CARD, height: CARD, zIndex: 1, transformOrigin: "top left", borderRadius: 11, boxShadow: ringed ? `0 0 0 4px ${RED}` : "0 2px 5px rgba(30,42,68,.18)" }}
                initial={false} animate={{ x: p.x, y: p.y, scale: p.k, opacity: p.o ?? 1 }} transition={{ duration: p.at === "tv" ? 0.42 : 0.46, ease: [0.3, 0.7, 0.3, 1] }}>
                {cardArt(it)}
                {b ? <span data-testid="yard-badge" className="absolute grid place-items-center font-extrabold" style={{ right: -9 / p.k, top: -9 / p.k, width: 22 / p.k, height: 22 / p.k, borderRadius: 11 / p.k, fontSize: 13 / p.k, color: "#fff", background: b.bg, boxShadow: "0 1px 3px rgba(0,0,0,.25)" }}>{b.text}</span> : null}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
