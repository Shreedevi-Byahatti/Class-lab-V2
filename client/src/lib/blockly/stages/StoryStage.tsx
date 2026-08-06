import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { MazeStageRef } from "./MazeStage";
import { StoryScene, type SceneTheme } from "@/components/workspace/StoryScene";

/**
 * StoryStage — the youngest tier's gridless story canvas (ScratchJr-style).
 * Reuses ScavengeStage's proven walk logic (tap a move → Robo steps one cell,
 * win when he reaches the goal) but renders it ON the generated StoryScene: an
 * ANIMATED Robo sprite walks the grass toward a clear GOAL marker, so the child
 * SEES "tap arrows → Robo walks to the goal → you win". Positions are %-based
 * (device-robust). Implements the same MazeStageRef contract, so the existing
 * run pipeline drives it with zero changes (stageType stays "maze").
 */
const STEP_MS = 600;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// The play field lives in the GROUND band of the side-view scene. The scene now
// has its OWN bounded section (the control console sits BELOW it, not over it), so
// the whole band is visible — Robo can walk the grass right down to the front.
// "up" walks Robo BACK along the path (toward the goal in the mid-ground),
// getting a touch smaller with distance — never up into the sky.
const GROUND_TOP = 46;
const GROUND_H = 42;
const SCALE_BACK = 0.8; // Robo/goal size at the far (top) row vs 1.0 at the front
// Perspective shaping (why): with uniform row spacing a 5-6 row grid packs rows
// ~38px apart while Robo is ~100px tall — the stepping stones directly "behind"
// him vanish and a child can't count them. Two fixes work together:
//   • DEPTH_EXP front-loads the spacing (rows near the viewer are farther apart,
//     like a real ground plane), and
//   • LEAN_PCT slides far rows sideways, so a straight-up route reads as a path
//     receding up-and-across the meadow instead of a stack hidden behind Robo.
const DEPTH_EXP = 1.45;
const LEAN_PCT = 6.5;
// Columns are laid out as an EVEN center band (a fixed % per grid column,
// centered), not stretched across the full width — otherwise a "turn right"
// step jumps a third of the screen while an "up" step is tight, and the path
// reads as scattered. Fixed spacing = evenly-placed stones that read as ONE path.
const COL_STEP = 12;

export type StoryConfig = {
  gridSize: { cols: number; rows: number };
  startPos: { x: number; y: number };
  targetPos: { x: number; y: number };
  theme?: SceneTheme;
  bg?: string;
  targetImg?: string;
  targetEmoji?: string;
};

type Facing = "up" | "down" | "left" | "right";
const ROW: Record<Facing, string> = { right: "16.6667%", up: "33.3333%", down: "50%", left: "16.6667%" };

/** The step-by-step route a child should CODE to reach the goal: go up/down to the
 *  goal's row, then across. A stepping-stone is drawn on each cell so a non-reader
 *  can SEE the distance ("count the stones") and build the plan deliberately —
 *  turning guess-and-mash into "read the path, then code it". */
function routeCells(s: { x: number; y: number }, t: { x: number; y: number }) {
  const cells: { x: number; y: number }[] = [{ x: s.x, y: s.y }];
  let x = s.x, y = s.y;
  const dy = Math.sign(t.y - y);
  while (y !== t.y) { y += dy; cells.push({ x, y }); }
  const dx = Math.sign(t.x - x);
  while (x !== t.x) { x += dx; cells.push({ x, y }); }
  return cells;
}

export const StoryStage = forwardRef<MazeStageRef, { config: StoryConfig; solved?: boolean }>(
  function StoryStage({ config, solved = false }, ref) {
    const { gridSize, startPos, targetPos } = config;
    const [pos, setPos] = useState(startPos);
    const [facing, setFacing] = useState<Facing>("up");
    const [walking, setWalking] = useState(false);
    const [bonk, setBonk] = useState(false);
    const posRef = useRef(startPos);
    const atTarget = useRef(false);
    // How far along the stepping-stone route Robo has walked THIS run (max
    // route index reached — a stamped stone stays stamped even if Robo wanders
    // off the suggested route and back). Reset with the level / Start over.
    const [reached, setReached] = useState(0);
    const reachedRef = useRef(0);

    useEffect(() => {
      posRef.current = startPos; atTarget.current = false; setPos(startPos); setWalking(false);
      reachedRef.current = 0; setReached(0);
    }, [startPos.x, startPos.y, config.bg]);

    const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < gridSize.cols && y < gridSize.rows;

    // The visible plan: the route stones the child reads BEFORE coding ("count
    // the stones — that's how many steps"). Recomputed per level.
    const route = routeCells(startPos, targetPos);

    const handlers = {
      pathClear: async (d: "up" | "down" | "left" | "right") => {
        const c = posRef.current; let nx = c.x, ny = c.y;
        if (d === "up") ny -= 1; else if (d === "down") ny += 1; else if (d === "left") nx -= 1; else nx += 1;
        return inBounds(nx, ny);
      },
      move: async (d: string) => {
        const c = posRef.current; let nx = c.x, ny = c.y;
        if (d === "up") ny -= 1; else if (d === "down") ny += 1; else if (d === "left") nx -= 1; else if (d === "right") nx += 1;
        setFacing(d as Facing);
        if (!inBounds(nx, ny)) { setBonk(true); await sleep(STEP_MS); setBonk(false); return; }
        setWalking(true);
        posRef.current = { x: nx, y: ny }; setPos({ x: nx, y: ny });
        // Stamp the stone Robo just landed on (monotonic: once lit, stays lit).
        const idx = route.findIndex((cell) => cell.x === nx && cell.y === ny);
        if (idx > reachedRef.current) { reachedRef.current = idx; setReached(idx); }
        if (nx === targetPos.x && ny === targetPos.y) atTarget.current = true;
        await sleep(STEP_MS);
        setWalking(false);
      },
      // no-op stage primitives so a stray block never crashes the worker
      say: async () => {}, showCharacter: async () => {}, hideCharacter: async () => {},
      setBackground: async () => {}, showAnswerButtons: async () => false, bumpScore: () => {},
      resetScore: () => {}, celebrate: async () => {},
    };

    useImperativeHandle(ref, () => ({
      handlers,
      reset() {
        posRef.current = startPos; atTarget.current = false; setPos(startPos); setWalking(false);
        reachedRef.current = 0; setReached(0);
      },
      getResult() { return atTarget.current ? "win" : "lose"; },
      // Deps MUST cover every closed-over config value: two consecutive levels
      // can share a startPos (front-door → save-whiskers are both (1,4)), and a
      // stale handle would keep the OLD targetPos/gridSize — Robo could never
      // win or even reach the new goal column.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [startPos.x, startPos.y, targetPos.x, targetPos.y, gridSize.cols, gridSize.rows]);

    // depth: 0 at the far/top row → 1 at the near/bottom row, front-weighted
    // (DEPTH_EXP) so near rows get more vertical room. Drives position, the
    // perspective size taper AND the sideways lean (far rows slide right).
    const depth = (y: number) => Math.pow((y + 0.5) / gridSize.rows, DEPTH_EXP);
    const pct = (x: number, y: number) => {
      const d = depth(y);
      const cx = 50 + (x - (gridSize.cols - 1) / 2) * COL_STEP; // even, centered columns
      return {
        left: `${cx + (1 - d) * LEAN_PCT}%`,
        top: `${GROUND_TOP + d * GROUND_H}%`,
      };
    };
    const scaleAt = (y: number) => SCALE_BACK + depth(y) * (1 - SCALE_BACK);
    const rp = pct(pos.x, pos.y), tp = pct(targetPos.x, targetPos.y);
    const rs = scaleAt(pos.y), ts = scaleAt(targetPos.y);
    const flip = facing === "left";
    const won = solved || atTarget.current;

    // Stones stamped so far: all of them on a win (revisiting a solved level
    // shows the whole path lit gold), else as far as Robo has walked.
    const doneIdx = won ? route.length - 1 : reached;

    return (
      <div className="absolute inset-0 overflow-hidden">
        <StoryScene theme={config.theme} bg={config.bg} />

        {/* STEP PATH — a REAL stepping-stone laid on the open ground at each cell
         *  of the route. The ground art has NO painted path, so these stones ARE
         *  the path and always line up with the code. The child SEES the distance
         *  ("count the stones — that's how many taps"), codes it on purpose, then
         *  each stone stamps GOLD ⭐ as Robo lands and the NEXT one glows "step
         *  here". Far stones are drawn first so nearer ones overlap them. */}
        {route.map((cell, idx) => ({ cell, idx })).reverse().map(({ cell, idx }) => {
          const sp = pct(cell.x, cell.y);
          const ss = scaleAt(cell.y);
          const done = idx > 0 && idx <= doneIdx;
          const next = idx === doneIdx + 1 && idx < route.length;
          return (
            <div
              key={`${cell.x},${cell.y}`}
              aria-hidden
              className={`rj-stone ${done ? "rj-stone--done" : ""} ${next ? "rj-stone--next" : ""}`}
              style={{
                position: "absolute", left: sp.left, top: sp.top, zIndex: 2,
                width: "13vmin", height: "9.1vmin",
                transform: `translate(-50%,-24%) scale(${ss})`,
                transition: "left .3s ease-in-out, top .3s ease-in-out",
              }}
            >
              <img src="/robo/junior/stone.png" alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "contain", filter: "drop-shadow(0 0.7vmin 0.5vmin rgba(30,50,10,0.30))" }} />
              {/* gold wash + star when stamped; the "next" halo comes from CSS */}
              {done && <span aria-hidden style={{ position: "absolute", inset: "6% 4% 30% 4%", borderRadius: "50%", background: "radial-gradient(ellipse at 50% 45%, rgba(255,201,64,0.65), rgba(255,201,64,0) 72%)", mixBlendMode: "multiply" }} />}
              {done && <span aria-hidden style={{ position: "absolute", left: "50%", top: "34%", transform: "translate(-50%,-50%)", fontSize: "3.6vmin", filter: "drop-shadow(0 0.2vmin 0.25vmin rgba(120,80,0,0.45))" }}>⭐</span>}
            </div>
          );
        })}

        {/* GOAL marker — unmistakably the destination: a pulsing ring around the
         *  gently bouncing target sprite, so a non-reader knows exactly where to
         *  send Robo. (No glow pad — the route's LAST numbered stone sits right
         *  under it and acts as the landing pad; a pad on top hid that stone.) */}
        <div aria-hidden style={{ position: "absolute", left: tp.left, top: tp.top, transform: `translate(-50%,-84%) scale(${ts})`, zIndex: 3, display: "grid", placeItems: "center" }}>
          <div className="rj-amb" style={{ position: "absolute", width: "18vmin", height: "18vmin", borderRadius: "50%", border: "0.7vmin solid rgba(255,235,150,0.9)", animation: "rj-goal-ring 1.8s ease-out infinite" }} />
          <div className="rj-amb" style={{ animation: "rj-goal-bob 1.6s ease-in-out infinite" }}>
            {config.targetImg
              ? <img src={config.targetImg} alt="" draggable={false} style={{ width: "13vmin", height: "13vmin", objectFit: "contain", filter: "drop-shadow(0 1vmin 0.8vmin rgba(0,0,0,0.25))" }} />
              : <span style={{ fontSize: "11vmin", filter: "drop-shadow(0 1vmin 0.8vmin rgba(0,0,0,0.25))" }}>{config.targetEmoji ?? "⭐"}</span>}
          </div>
        </div>

        {/* ROBO — the animated walk-cycle sprite; glides cell-to-cell + faces the
         *  way it's walking, so movement is unmistakable. */}
        <div
          aria-hidden
          className={`rj-robo ${walking ? "rj-robo--walk" : won ? "rj-robo--cel" : "rj-robo--idle"} ${bonk ? "rj-robo--bonk" : ""}`}
          style={{
            // Sprite rides 2vmin LEFT of the true cell point (visual only): he
            // stands on the left half of each stone, so the NEXT stone's number
            // peeks past his head instead of hiding behind it.
            position: "absolute", left: `calc(${rp.left} - 2vmin)`, top: rp.top, zIndex: 4,
            width: "12.5vmin", height: "12.5vmin",
            transform: `translate(-50%,-82%) scale(${flip ? -rs : rs}, ${rs})`,
            transition: `left ${STEP_MS}ms ease-in-out, top ${STEP_MS}ms ease-in-out, transform ${STEP_MS}ms ease-in-out`,
            backgroundImage: `url(/robo/junior/robo-sheet.png)`, backgroundSize: "400% 700%",
            backgroundPositionY: walking ? ROW[facing] : "0%", backgroundRepeat: "no-repeat",
            imageRendering: "pixelated", filter: "drop-shadow(0 1.4vmin 1vmin rgba(0,0,0,0.3))",
          }}
        />
        <span aria-hidden style={{ position: "absolute", left: `calc(${rp.left} - 2vmin)`, top: `calc(${rp.top} - 0.5vmin)`, transform: "translate(-50%,-50%)", width: "8.5vmin", height: "2vmin", background: "rgba(0,0,0,0.16)", borderRadius: "50%", filter: "blur(0.5vmin)", zIndex: 3, transition: `left ${STEP_MS}ms ease-in-out, top ${STEP_MS}ms ease-in-out` }} />

        <style>{`
          .rj-robo { background-position-x: 0%; }
          /* Idle = sheet row 0, which has only TWO filled frames (a blink).
           * Animating 4 columns here made Robo vanish half the time — the
           * "invisible Robo at level start" bug. 2-step over cols 0-1 only. */
          .rj-robo--idle { animation: rj-robo-blink 1.1s steps(2) infinite; }
          .rj-robo--walk { animation: rj-robo-step 0.52s steps(4) infinite; }
          .rj-robo--cel { background-position-y: 66.6667% !important; animation: rj-robo-cel 0.48s steps(2) infinite; }
          .rj-robo--bonk { animation: rj-robo-bonk 0.4s ease; }
          @keyframes rj-robo-step { from { background-position-x: 0%; } to { background-position-x: 133.3333%; } }
          @keyframes rj-robo-blink { from { background-position-x: 0%; } to { background-position-x: 66.6667%; } }
          @keyframes rj-robo-cel { from { background-position-x: 0%; } to { background-position-x: 66.6667%; } }
          @keyframes rj-robo-bonk { 0%,100% { transform: translate(-50%,-82%); } 30% { transform: translate(-58%,-82%); } 60% { transform: translate(-44%,-82%); } }
          @keyframes rj-goal-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-1.4vmin); } }
          @keyframes rj-goal-ring { 0% { transform: scale(0.62); opacity: 0.9; } 100% { transform: scale(1.15); opacity: 0; } }
          /* Stones: the NEXT one breathes ("step here"), a freshly stamped one
           * pops. Transforms live on the keyframes' own scale wrapper via
           * filter/opacity only — the base transform carries perspective scale. */
          .rj-stone--next { animation: rj-stone-breathe 1.4s ease-in-out infinite; }
          .rj-stone--done { animation: rj-stone-pop 0.45s cubic-bezier(.2,1.5,.4,1); }
          @keyframes rj-stone-breathe { 0%,100% { filter: drop-shadow(0 0 0.5vmin rgba(120,210,255,0.45)) brightness(1); } 50% { filter: drop-shadow(0 0 2vmin rgba(120,210,255,0.95)) brightness(1.08); } }
          @keyframes rj-stone-pop { 0% { filter: brightness(1.6); } 100% { filter: brightness(1); } }
        `}</style>
      </div>
    );
  },
);
