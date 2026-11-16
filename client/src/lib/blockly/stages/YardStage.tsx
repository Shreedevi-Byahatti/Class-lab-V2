/**
 * YardStage: the Sorting Yard, the right rail of Teach the Machine's code steps (BlockLab owns the centre, like the
 * world steps). Contract + approved look: docs/ai-studio/g1-2/ttm-coding-yard.md, rail-world/index.html.
 *
 * ONE fixed board, scaled whole to the rail, in TWO sections with no dead band between them:
 *   1. top:    the tray (the drawings this program uses), the lap pill, and the BIG TV (the shipped AiBox) with its label
 *   2. bottom: the two rows, ⭕ and 🔺; each drawing lands in the row the picture AI said
 * The child's blocks drive it (blocks-yard.ts); NOTHING here takes a tap. Every answer is the real engine
 * (lib/doodle/yard.ts YardRun -> askAI). A bug is a red ring where it went wrong; the one hint is BlockLab's pill.
 *
 * Motion: the next drawing lifts out of the tray and flies into the TV (it goes BEHIND the TV, so it enters it), the
 * answer shape draws itself on the screen, the drawing drops out of the TV into its row. ~1.2 s per drawing.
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
import { L3_LESSON } from "@/lib/doodle/m8l4Activities";
import { YardRun, judgeYard, yardKit, yardLines, type YardItem, type YardRing } from "@/lib/doodle/yard";
import { playAllDone, playYardAnswer, playYardDrop, playYardFly } from "@/lib/sfx";

type Props = { config: YardConfig; projectId: string; taskId: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const BLUE = "#2F6FD6", ORANGE = "#E07B1A", RED = "#ef4444", GREEN = "#22c55e";
const INK = "#1E2A44";

/* the board, in design pixels: always 389 wide, as tall as the rail gives it. Two sections and NO dead band: the
   strip + the TV (section 1) and the two rows (section 2) share the whole height, the TV and the rows take what an
   empty gap used to. */
const W = 389, MIN_H = 474;
const CARD = 44; // a drawing in the tray; in a row it grows with the row (Layout.card)
const TRAY_X = (i: number) => 62 + i * 50, TRAY_Y = 12;
const STRIP = 60, GAP = 8, MIN_ROW = 84;
type Layout = ReturnType<typeof layoutFor>;
function layoutFor(h: number) {
  const hh = Math.max(MIN_H, h);
  // the TV takes the height left after the strip, the label and two rows of at least MIN_ROW (never wider than the board)
  const tvH0 = hh - STRIP - 18 - (2 * MIN_ROW + GAP) - 8;
  const tvW = Math.min(W - 16, Math.max(260, tvH0 * 200 / 170));
  const tvH = tvW * 170 / 200;
  const tvY = STRIP + 12; // room for the "Practice" tag that floats above the TV
  const rowsTop = tvY + tvH + 18;
  const rowH = Math.floor((hh - rowsTop - 8 - GAP) / 2);
  const card = Math.min(76, rowH - 18);
  return {
    h: hh, tvW, tvH, tvX: (W - tvW) / 2, tvY, rowsTop, rowH, card,
    tvCenter: { x: W / 2 - CARD / 2, y: tvY + tvH * 0.45 - CARD / 2 },
    rowY: (shape: Shape) => rowsTop + (shape === "circle" ? 0 : rowH + GAP),
    rowX: (k: number) => 70 + k * (card + 8),
  };
}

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

const ringOf = (run: YardRun, lesson: number): YardRing => { const v = judgeYard(run, { hasLoop: true, lesson }); return v.win ? "none" : v.ring; };

const cardArt = (it: YardItem) => it.doodle
  ? <Drawing doodle={it.doodle} size={CARD} strokeWidth={6} label={it.label} />
  : <SmoothThumb pixels={it.px} size={CARD} title={it.label} />;

export const YardStage = forwardRef<MazeStageRef, Props>(function YardStage({ config, projectId, taskId }, ref) {
  const l2 = useStore((s) => s.projects[L2_LESSON]?.doodle);
  const l3 = useStore((s) => s.projects[L3_LESSON]?.doodle);
  const kit = useMemo(() => yardKit(config.source, l2, l3), [config.source, l2, l3]);
  const kitRef = useRef(kit);
  kitRef.current = kit;

  const runRef = useRef(new YardRun(kit.ai, kit.tray));
  const gen = useRef(0);
  const hasLoopRef = useRef(true);
  const wonRef = useRef(false);
  const [, setTick] = useState(0);
  const bump = () => setTick((n) => n + 1);
  const [looking, setLooking] = useState(false);
  const [tvShape, setTvShape] = useState<Shape | null>(null);
  const [ring, setRing] = useState<YardRing>("none");
  const [won, setWon] = useState(false);

  // a different kit (the ledgers changed) while no run is going: start from the new tray
  useEffect(() => { if (runRef.current.asks === 0) { runRef.current = new YardRun(kit.ai, kit.tray); bump(); } }, [kit]);

  const note = (hasLoop: boolean, didWin: boolean) => noteBoardPart(projectId, taskId, "Sorting Yard", yardLines(runRef.current, { practice: kitRef.current.ai.kind === "practice", hasLoop, won: didWin, lesson: config.lesson }));
  const stopOn = (r: YardRing) => { setRing(r); setLooking(false); bump(); };

  const handlers: StageHandlers = useMemo(() => ({
    yardAsk: async () => {
      const g = gen.current, run = runRef.current;
      const ev = run.ask();
      if (ev.kind === "bug") return stopOn(ringOf(run, config.lesson));
      if (ev.kind !== "ask") return;
      setTvShape(null); setLooking(true); bump(); playYardFly();
      await sleep(430);
      if (g !== gen.current) return;
      playYardAnswer(); setLooking(false); setTvShape(ev.says);
      await sleep(460);
    },
    yardPut: async () => {
      const g = gen.current, run = runRef.current;
      const ev = run.put();
      if (ev.kind === "bug") return stopOn(ringOf(run, config.lesson));
      if (ev.kind !== "put") return;
      playYardDrop(); bump();
      await sleep(480);
      if (g !== gen.current) return;
      note(hasLoopRef.current, false);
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
      runRef.current = new YardRun(kitRef.current.ai, kitRef.current.tray);
      wonRef.current = false;
      setLooking(false); setTvShape(null); setRing("none"); setWon(false); bump();
    },
    getResult() {
      const v = judgeYard(runRef.current, { hasLoop: hasLoopRef.current, lesson: config.lesson });
      if (!v.win) return "lose";
      // the rail also asks (to tick the step): only the first answer changes the screen
      if (!wonRef.current) { wonRef.current = true; setWon(true); setRing("none"); playAllDone(); note(hasLoopRef.current, true); }
      return "win";
    },
    whyNot(ctx) {
      hasLoopRef.current = ctx?.hasLoop ?? true;
      const v = judgeYard(runRef.current, { hasLoop: hasLoopRef.current, lesson: config.lesson });
      if (v.win) return null;
      setRing(v.ring);
      note(hasLoopRef.current, false);
      return v.pill;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [handlers]);

  /* the board scales as a whole to the rail */
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 389, h: 474 });
  const scale = Math.max(0.2, Math.min(room.w / W, 1.5));
  const L = layoutFor(room.h / scale);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setRoom({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); setRoom({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  /* where every drawing is: in the tray, hidden in the TV, or in a row */
  const run = runRef.current;
  const all = kit.tray;
  const place = (it: YardItem): { x: number; y: number; k: number; at: "tray" | "tv" | "row" } => {
    if (run.tray.includes(it)) return { x: TRAY_X(all.indexOf(it)), y: TRAY_Y, k: 1, at: "tray" };
    if (run.tv?.item === it) return { ...L.tvCenter, k: 1, at: "tv" };
    for (const s of ["circle", "triangle"] as const) {
      const k = run.rows[s].indexOf(it);
      if (k >= 0) return { x: L.rowX(k), y: L.rowY(s) + (L.rowH - L.card) / 2, k: L.card / CARD, at: "row" };
    }
    return { x: TRAY_X(0), y: TRAY_Y, k: 1, at: "tray" };
  };
  const practice = kit.ai.kind === "practice";

  return (
    <div className="w-full h-full select-none" style={{ background: "#FBFAF7", minHeight: 0 }} data-testid="yard-stage" data-yard-won={won ? "1" : undefined}>
      <div ref={box} className="relative w-full h-full overflow-hidden">
        <div className="absolute" style={{ width: W, height: L.h, left: "50%", top: 0, transform: `translateX(-50%) scale(${scale})`, transformOrigin: "top center" }}>
          {/* ── section 1: the tray, the lap pill, the TV and its label ── */}
          <span aria-hidden className="absolute" style={{ left: 14, top: TRAY_Y + 8, fontSize: 24 }}>🗂️</span>
          {all.map((_, i) => (
            <span key={i} aria-hidden className="absolute" style={{ left: TRAY_X(i), top: TRAY_Y, width: CARD, height: CARD, borderRadius: 11, border: "2px dashed #DCD8CE", boxSizing: "border-box" }} />
          ))}
          {config.parts.includes("laps") ? (
            <span data-testid="yard-laps" className="absolute grid place-items-center font-extrabold" style={{ left: 232, top: TRAY_Y + 6, width: 80, height: 32, borderRadius: 16, fontSize: 16, color: won ? "#fff" : "#2E8A57", background: won ? GREEN : "#E6F4EC", opacity: run.asks || won ? 1 : 0.4, transition: "opacity .25s, background .25s" }}>
              ↻ {run.asks}/{run.total}
            </span>
          ) : null}

          {/* the big TV: above the drawings, so a drawing that flies into it goes in */}
          <div className="absolute" style={{ left: L.tvX, top: L.tvY, width: L.tvW, zIndex: 2, borderRadius: 28, boxShadow: ring === "tv" || ring === "tvFrame" ? `0 0 0 5px ${RED}` : "none", transition: "box-shadow .2s" }} data-testid="yard-tv">
            <AiBox width={L.tvW} lit={!!tvShape && !looking} tag={practice ? "Practice" : undefined}
              screen={looking
                ? <motion.span className="font-extrabold" style={{ fontSize: 44, color: "#8E9AB0", letterSpacing: 6 }} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 0.7 }}>···</motion.span>
                : tvShape
                  ? <span key={`${run.asks}-${tvShape}`} data-testid="yard-says" data-says={tvShape}><ShapeArt shape={tvShape} size={Math.round(L.tvW * 0.4)} draw /></span>
                  : <span className="font-extrabold" style={{ fontSize: Math.round(L.tvW * 0.2), color: "#C2C8D4" }}>?</span>} />
          </div>
          <span className="absolute text-center font-extrabold" style={{ left: 0, width: W, top: L.tvY + L.tvH + 3, fontSize: 11, letterSpacing: "0.12em", color: "#8A90A0", zIndex: 3 }}>
            {practice ? "PRACTICE PICTURE AI" : "MY PICTURE AI"}
          </span>

          {/* ── section 2: the two rows ── */}
          {(["circle", "triangle"] as const).map((s) => (
            <div key={s} data-testid={`yard-row-${s}`} className="absolute flex items-center" style={{ left: 14, top: L.rowY(s), width: W - 28, height: L.rowH, borderRadius: 18, background: s === "circle" ? "#EAF1FD" : "#FDF1E4", boxShadow: won ? `inset 0 0 0 3px ${GREEN}` : "none", transition: "box-shadow .25s" }}>
              <span style={{ marginLeft: 12 }}><ShapeArt shape={s} size={Math.min(44, L.rowH - 24)} width={9} /></span>
            </div>
          ))}

          {/* ── the drawings ── */}
          {all.map((it) => {
            const p = place(it);
            const ringed = ring === "tray" && p.at === "tray";
            return (
              <motion.div key={it.id} data-testid="yard-card" data-at={p.at} className="absolute" style={{ left: 0, top: 0, width: CARD, height: CARD, zIndex: 1, transformOrigin: "top left", borderRadius: 11, boxShadow: ringed ? `0 0 0 4px ${RED}` : "0 2px 5px rgba(30,42,68,.18)" }}
                initial={false} animate={{ x: p.x, y: p.y, scale: p.k, opacity: 1 }} transition={{ duration: p.at === "tv" ? 0.42 : 0.46, ease: [0.3, 0.7, 0.3, 1] }}>
                {cardArt(it)}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
