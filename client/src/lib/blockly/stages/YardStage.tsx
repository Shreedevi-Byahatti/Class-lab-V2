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
import { PixelThumb } from "./DoodleBenchKit";
import { noteBoardPart } from "@/lib/doodle/noteBoardPart";
import { L2_LESSON, type Shape } from "@/lib/doodle/m8l3Activities";
import { L3_LESSON } from "@/lib/doodle/m8l4Activities";
import { YardRun, judgeYard, yardKit, yardLines, type YardItem, type YardRing } from "@/lib/doodle/yard";
import { playAllDone, playYardAnswer, playYardDrop, playYardFly } from "@/lib/sfx";

type Props = { config: YardConfig; projectId: string; taskId: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const BLUE = "#2F6FD6", ORANGE = "#E07B1A", RED = "#ef4444", GREEN = "#22c55e";
const INK = "#1E2A44";

/* the board, in design pixels (every screen sees the same picture, scaled whole) */
const W = 389, H = 474;
const CARD = 44;
const TRAY_X = (i: number) => 62 + i * 50, TRAY_Y = 12;
const TV = { w: 292, x: (W - 292) / 2, y: 64 };
const TV_H = TV.w * 170 / 200;
const TV_CENTER = { x: W / 2 - CARD / 2, y: TV.y + TV_H * 0.45 - CARD / 2 };
const ROW_H = 66, ROW_GAP = 8, ROWS_Y = 330;
const ROW_Y = (shape: Shape) => ROWS_Y + (shape === "circle" ? 0 : ROW_H + ROW_GAP);
const ROW_X = (k: number) => 76 + k * 52;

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

const ringOf = (run: YardRun): YardRing => { const v = judgeYard(run, { hasLoop: true }); return v.win ? "none" : v.ring; };

const cardArt = (it: YardItem) => it.doodle
  ? <Drawing doodle={it.doodle} size={CARD} strokeWidth={6} label={it.label} />
  : <PixelThumb pixels={it.px} size={CARD} title={it.label} />;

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

  const note = (hasLoop: boolean, didWin: boolean) => noteBoardPart(projectId, taskId, "Sorting Yard", yardLines(runRef.current, { practice: kitRef.current.ai.kind === "practice", hasLoop, won: didWin }));
  const stopOn = (r: YardRing) => { setRing(r); setLooking(false); bump(); };

  const handlers: StageHandlers = useMemo(() => ({
    yardAsk: async () => {
      const g = gen.current, run = runRef.current;
      const ev = run.ask();
      if (ev.kind === "bug") return stopOn(ringOf(run));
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
      if (ev.kind === "bug") return stopOn(ringOf(run));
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
      const v = judgeYard(runRef.current, { hasLoop: hasLoopRef.current });
      if (!v.win) return "lose";
      // the rail also asks (to tick the step): only the first answer changes the screen
      if (!wonRef.current) { wonRef.current = true; setWon(true); setRing("none"); playAllDone(); note(hasLoopRef.current, true); }
      return "win";
    },
    whyNot(ctx) {
      hasLoopRef.current = ctx?.hasLoop ?? true;
      const v = judgeYard(runRef.current, { hasLoop: hasLoopRef.current });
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
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setRoom({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); setRoom({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  const scale = Math.max(0.2, Math.min(room.w / W, room.h / H, 1.5));

  /* where every drawing is: in the tray, hidden in the TV, or in a row */
  const run = runRef.current;
  const all = kit.tray;
  const place = (it: YardItem): { x: number; y: number; at: "tray" | "tv" | "row"; row?: Shape } => {
    const ti = run.tray.indexOf(it);
    if (ti >= 0) return { x: TRAY_X(all.indexOf(it)), y: TRAY_Y, at: "tray" };
    if (run.tv?.item === it) return { ...TV_CENTER, at: "tv" };
    for (const s of ["circle", "triangle"] as const) {
      const k = run.rows[s].indexOf(it);
      if (k >= 0) return { x: ROW_X(k), y: ROW_Y(s) + (ROW_H - CARD) / 2, at: "row", row: s };
    }
    return { x: TRAY_X(0), y: TRAY_Y, at: "tray" };
  };
  const practice = kit.ai.kind === "practice";

  return (
    <div className="w-full h-full select-none" style={{ background: "#FBFAF7", minHeight: 0 }} data-testid="yard-stage" data-yard-won={won ? "1" : undefined}>
      <div ref={box} className="relative w-full h-full overflow-hidden">
        <div className="absolute" style={{ width: W, height: H, left: "50%", top: "50%", transform: `translate(-50%, -50%) scale(${scale})` }}>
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
          <div className="absolute" style={{ left: TV.x, top: TV.y, width: TV.w, zIndex: 2, borderRadius: 28, boxShadow: ring === "tv" || ring === "tvFrame" ? `0 0 0 5px ${RED}` : "none", transition: "box-shadow .2s" }} data-testid="yard-tv">
            <AiBox width={TV.w} lit={!!tvShape && !looking} tag={practice ? "Practice" : undefined}
              screen={looking
                ? <motion.span className="font-extrabold" style={{ fontSize: 44, color: "#8E9AB0", letterSpacing: 6 }} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 0.7 }}>···</motion.span>
                : tvShape
                  ? <span key={`${run.asks}-${tvShape}`} data-testid="yard-says" data-says={tvShape}><ShapeArt shape={tvShape} size={112} draw /></span>
                  : <span className="font-extrabold" style={{ fontSize: 56, color: "#C2C8D4" }}>?</span>} />
          </div>
          <span className="absolute text-center font-extrabold" style={{ left: 0, width: W, top: TV.y + TV_H + 4, fontSize: 11, letterSpacing: "0.12em", color: "#8A90A0" }}>
            {practice ? "PRACTICE PICTURE AI" : "MY PICTURE AI"}
          </span>

          {/* ── section 2: the two rows ── */}
          {(["circle", "triangle"] as const).map((s) => (
            <div key={s} data-testid={`yard-row-${s}`} className="absolute flex items-center" style={{ left: 14, top: ROW_Y(s), width: W - 28, height: ROW_H, borderRadius: 18, background: s === "circle" ? "#EAF1FD" : "#FDF1E4", boxShadow: won ? `inset 0 0 0 3px ${GREEN}` : "none", transition: "box-shadow .25s" }}>
              <span style={{ marginLeft: 12 }}><ShapeArt shape={s} size={36} width={9} /></span>
            </div>
          ))}

          {/* ── the drawings ── */}
          {all.map((it) => {
            const p = place(it);
            const ringed = ring === "tray" && p.at === "tray";
            return (
              <motion.div key={it.id} data-testid="yard-card" data-at={p.at} className="absolute" style={{ left: 0, top: 0, width: CARD, height: CARD, zIndex: 1, borderRadius: 11, boxShadow: ringed ? `0 0 0 4px ${RED}` : "0 2px 5px rgba(30,42,68,.18)" }}
                initial={false} animate={{ x: p.x, y: p.y, opacity: 1 }} transition={{ duration: p.at === "tv" ? 0.42 : 0.46, ease: [0.3, 0.7, 0.3, 1] }}>
                {cardArt(it)}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
