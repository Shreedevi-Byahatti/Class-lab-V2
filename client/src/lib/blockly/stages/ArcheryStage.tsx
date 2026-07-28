import { forwardRef, useImperativeHandle, useRef, useState, useEffect } from "react";
import type { CSSProperties } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import {
  DEFAULT_RINGS,
  BOARD_R,
  ringOuterRadius,
  scoreAt,
  colorAt,
  distFromCentre,
  evaluateWin,
  type Ring,
  type WinMode,
} from "./archerySim";

/**
 * ArcheryStage — "Hawkeye: The Origin" (G5-6). A concentric-ring target + a
 * drifting reticle the kid's MOTION blocks steer; SPACE (the EVENTS step, routed
 * via a window "archery:key" event → AppLabRun.pressKey → the kid's `when space`
 * hat) or a program `shoot` looses an arrow; the reticle's distance from centre
 * picks the ring → gold/red/blue/black points (the geometry in archerySim that
 * also backs the if/else ring sensors); a broadcast pops the mascot.
 *
 * FORCING = the win: each level's `winMode` (aim/score/shoot/readRing/loop/show)
 * is evaluated by archerySim.evaluateWin at program end; getResult() returns
 * "win" or "unforced" (→ AppLabPanel shows the forcingHint).
 *
 * Sizing: measured-px flex (NOT cq units — the repo's Safari/FF blank-stage
 * gotcha), same discipline as ShootoutStage.
 */
export type ArcheryStageRef = MazeStageRef;

export type ArcheryConfig = {
  winMode?: WinMode;
  scoreTarget?: number;
  totalShots?: number;
  rings?: Ring[];
  reticle?: { startX?: number; startY?: number; glideSecs?: number; drift?: number };
  requireBlockType?: string[];
  forcingHint?: string;
  mascot?: { emoji?: string; image?: string; hawk?: boolean };
  assets?: { target?: string; reticle?: string; bg?: string };
};

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// sim (-BOARD_R..BOARD_R) → percentage within the target box (0..100, centre 50)
const toPct = (v: number) => 50 + (v / BOARD_R) * 45;

export const ArcheryStage = forwardRef<ArcheryStageRef, { config?: ArcheryConfig }>(function ArcheryStage(
  { config },
  ref,
) {
  const rings = config?.rings && config.rings.length ? config.rings : DEFAULT_RINGS;
  const winMode = config?.winMode;
  const scoreTarget = config?.scoreTarget ?? 200;
  const drift = config?.reticle?.drift ?? 0;
  const startX = config?.reticle?.startX ?? -60;
  const startY = config?.reticle?.startY ?? -60;

  // Real art from the source .sb3 (default so every step gets the scene without
  // per-task config). The painted target in the bg is hidden under our crisp,
  // scoring-aligned CSS rings; only its outer white rim + wooden stand + meadow
  // show through. Measured centre/size below place our rings exactly over it.
  const bgSrc = config?.assets?.bg ?? "/demo/archery/bg-day.webp";
  const hawkSrc = "/demo/archery/hawk.webp";
  // the hawk companion is the mascot that reacts to hits/broadcasts (the finale
  // just makes it bigger); an explicit config.mascot.image can still override.
  const mascotSrc = config?.mascot?.image ?? hawkSrc;
  const reticleSrc = config?.assets?.reticle ?? "/demo/archery/reticle.svg";
  const isHawk = !!config?.mascot?.hawk;

  // ── live state (rendered) ──
  const [pos, setPos] = useState({ x: startX, y: startY });
  const [score, setScore] = useState(0);
  const [flash, setFlash] = useState<{ color: string; points: number } | null>(null);
  const [mascot, setMascot] = useState(false);
  const [arrows, setArrows] = useState<{ x: number; y: number; color: string }[]>([]);

  // ── run-scoped mutable state (not rendered every tick) ──
  const st = useRef({ x: startX, y: startY, score: 0, shots: 0, hits: 0, moved: false, shotThisRun: false, broadcastFired: false });
  const driftRaf = useRef<number | null>(null);
  const t0 = useRef(0);

  const setReticle = (x: number, y: number) => {
    st.current.x = x;
    st.current.y = y;
    setPos({ x, y });
  };

  const stopDrift = () => {
    if (driftRaf.current != null) cancelAnimationFrame(driftRaf.current);
    driftRaf.current = null;
  };

  const startDrift = () => {
    if (!drift) return;
    stopDrift();
    t0.current = performance.now();
    const tick = () => {
      const t = (performance.now() - t0.current) / 1000;
      // gentle Lissajous wander around the current aim, amplitude = drift
      const bx = st.current.x + Math.sin(t * 1.7) * drift;
      const by = st.current.y + Math.cos(t * 1.3) * drift;
      setPos({ x: bx, y: by });
      driftRaf.current = requestAnimationFrame(tick);
    };
    driftRaf.current = requestAnimationFrame(tick);
  };

  // the visual (possibly drifting) reticle position; falls back to the aim
  const shownX = drift ? pos.x : st.current.x;
  const shownY = drift ? pos.y : st.current.y;

  function reset() {
    stopDrift();
    st.current = { x: startX, y: startY, score: 0, shots: 0, hits: 0, moved: false, shotThisRun: false, broadcastFired: false };
    setReticle(startX, startY);
    setScore(0);
    setFlash(null);
    setMascot(false);
    setArrows([]);
    startDrift();
  }

  // resolve a shot at the CURRENTLY SHOWN position (so a drifting reticle scores
  // where the kid sees it), record + flash it.
  function resolve() {
    const x = drift ? pos.x : st.current.x;
    const y = drift ? pos.y : st.current.y;
    const points = scoreAt(x, y, rings);
    const color = colorAt(x, y, rings);
    st.current.shots += 1;
    st.current.shotThisRun = true;
    if (points > 0) st.current.hits += 1;
    setArrows((a) => [...a.slice(-4), { x, y, color: color || "black" }]);
    setFlash({ color: color || "miss", points });
    setTimeout(() => setFlash(null), 900);
    return { points, color };
  }

  const handlers: StageHandlers = {
    // required no-ops (StagePreview verbs) so a stray block never errors
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    showAnswerButtons: async () => false,
    bumpScore: () => {},
    resetScore: () => {},
    celebrate: async () => {},

    // ── MOTION ──
    glideArrow: async (x: number, y: number) => {
      st.current.moved = true;
      // clamp into the board so a wild coordinate still lands somewhere sane
      const cx = Math.max(-BOARD_R, Math.min(BOARD_R, x));
      const cy = Math.max(-BOARD_R, Math.min(BOARD_R, y));
      // simple tween
      const fromX = st.current.x, fromY = st.current.y;
      const steps = 14;
      for (let i = 1; i <= steps; i++) {
        setReticle(fromX + ((cx - fromX) * i) / steps, fromY + ((cy - fromY) * i) / steps);
        await sleep(18);
      }
    },
    nudgeAim: async (dir: string) => {
      st.current.moved = true;
      const step = 20;
      const nx = st.current.x + (dir === "left" ? -step : dir === "right" ? step : 0);
      const ny = st.current.y + (dir === "up" ? -step : dir === "down" ? step : 0);
      setReticle(Math.max(-BOARD_R, Math.min(BOARD_R, nx)), Math.max(-BOARD_R, Math.min(BOARD_R, ny)));
      await sleep(120);
    },

    // ── VARIABLES ──
    addScore: async (n: number) => {
      st.current.score += Number(n) || 0;
      setScore(st.current.score);
      // reward pop: the carnival mascot cheers when points land
      setMascot(true);
      setTimeout(() => setMascot(false), 900);
      await sleep(120);
    },

    // ── EVENTS ──
    shoot: async () => {
      resolve();
      await sleep(200);
    },
    // driver: keep the program alive while the kid takes `shots` SPACE shots.
    aimRound: async (shots: number) => {
      const target = Math.max(1, Number(shots) || 1);
      const from = st.current.shots;
      // wait (polling) until the kid has loosed `target` arrows via SPACE
      for (let guard = 0; guard < 6000; guard++) {
        if (st.current.shots - from >= target) break;
        await sleep(50);
      }
    },

    // ── CONDITIONALS (ring sensors) ──
    touching: async (color: string) => {
      const x = drift ? pos.x : st.current.x;
      const y = drift ? pos.y : st.current.y;
      return colorAt(x, y, rings) === color;
    },

    // ── BROADCAST (mascot + loop flag) ──
    archeryBroadcast: async (_msg: string) => {
      st.current.broadcastFired = true;
      setMascot(true);
      setTimeout(() => setMascot(false), 900);
      await sleep(120);
    },
  };

  useImperativeHandle(ref, (): ArcheryStageRef => ({
    handlers,
    reset,
    getResult: () =>
      evaluateWin(
        winMode,
        {
          x: drift ? pos.x : st.current.x,
          y: drift ? pos.y : st.current.y,
          score: st.current.score,
          shots: st.current.shots,
          hits: st.current.hits ? [{ color: "", points: 0 }] : [],
          moved: st.current.moved,
          shotThisRun: st.current.shotThisRun,
          broadcastFired: st.current.broadcastFired,
        },
        scoreTarget,
      ),
  }));

  // SPACE keypress → fire the kid's `when space` hat via AppLabRun.pressKey.
  // Routed through a window event so both mount sites (centre + embedded rail)
  // work without threading a ref. Also increments the shot count for the driver.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("archery:key", { detail: { key: "space" } }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    startDrift();
    return () => stopDrift();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── render: the target board + reticle + score + mascot ──
  const ringColorHex: Record<string, string> = {
    gold: "#ffd43b",
    red: "#e03131",
    blue: "#1971c2",
    black: "#212529",
  };

  // a landed arrow marker (emoji-free): red impact point + wooden shaft + gold fletch
  const ArrowMark = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" style={{ display: "block" }}>
      <line x1="22" y1="2" x2="11" y2="13" stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M19.5 0.5 L23.5 3.5 L19 5 Z" fill="#f6c445" />
      <circle cx="11" cy="13" r="3.2" fill="#e03131" stroke="#fff" strokeWidth="1.3" />
    </svg>
  );

  return (
    <div className="w-full h-full flex items-center justify-center relative select-none overflow-hidden" style={{ background: "#a9d7f5" }}>
      {/* painterly carnival backdrop (same world as the story panels), pinned 4:3.
          The center is deliberately clear; the crisp scoring target is drawn on top. */}
      <div
        className="relative"
        style={{
          width: "100%",
          aspectRatio: "4 / 3",
          maxHeight: "100%",
          backgroundImage: `url(${bgSrc})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {/* score badge (emoji-free: a tiny CSS target glyph) */}
        <div className="absolute top-2 left-2 px-3 py-1.5 rounded-full text-[15px] font-black z-20 flex items-center gap-1.5" style={{ background: "#212529", color: "#ffd43b", boxShadow: "0 4px 12px rgba(0,0,0,.35)" }}>
          <span style={{ width: 16, height: 16, borderRadius: "50%", background: "#e03131", border: "2px solid #fff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#ffd43b" }} />
          </span>
          Score: {score}
        </div>

        {/* the crisp, self-contained scoring target: ground shadow + white rim +
            equal-width rings, drawn at a fixed spot so it always aligns to scoring */}
        <div
          className="absolute"
          style={{ left: "50%", top: "49%", width: "46%", aspectRatio: "1 / 1", transform: "translate(-50%,-50%)" }}
        >
          {/* soft ground shadow */}
          <div style={{ position: "absolute", left: "50%", top: "101%", width: "78%", height: "13%", transform: "translate(-50%,-50%)", borderRadius: "50%", background: "rgba(0,0,0,.28)", filter: "blur(7px)" }} />
          {/* white rim disc (the target's border), gives the mounted look + depth */}
          <div style={{ position: "absolute", left: "50%", top: "50%", width: "110%", height: "110%", transform: "translate(-50%,-50%)", borderRadius: "50%", background: "#fff", boxShadow: "0 14px 32px rgba(0,0,0,.45)", border: "2px solid rgba(0,0,0,.08)" }} />

          {rings.map((r, i) => {
            const outer = ringOuterRadius(i, rings.length); // 0..BOARD_R
            const sizePct = (outer / BOARD_R) * 100; // diameter as % of board
            const c: CSSProperties = {
              position: "absolute",
              left: "50%",
              top: "50%",
              width: `${sizePct}%`,
              height: `${sizePct}%`,
              transform: "translate(-50%,-50%)",
              borderRadius: "50%",
              background: ringColorHex[r.color] ?? "#adb5bd",
              border: "2.5px solid rgba(255,255,255,.9)",
            };
            return <div key={r.color} style={c} />;
          })}

          {/* landed arrows (emoji-free SVG marker) */}
          {arrows.map((a, i) => (
            <div key={i} style={{ position: "absolute", left: `${toPct(a.x)}%`, top: `${toPct(a.y)}%`, transform: "translate(-50%,-50%)", filter: "drop-shadow(0 1px 2px rgba(0,0,0,.5))" }}>
              <ArrowMark />
            </div>
          ))}

          {/* the reticle — recolored crosshair; ✛ if it 404s */}
          <img
            src={reticleSrc}
            alt="aim"
            onError={(e) => { (e.currentTarget as HTMLImageElement).replaceWith(document.createTextNode("✛")); }}
            style={{
              position: "absolute",
              left: `${toPct(shownX)}%`,
              top: `${toPct(shownY)}%`,
              width: "16%",
              transform: "translate(-50%,-50%)",
              filter: "drop-shadow(0 2px 3px rgba(0,0,0,.5))",
              transition: drift ? "none" : "left .12s linear, top .12s linear",
            }}
          />
        </div>

        {/* the hit flash */}
        {flash && (
          <div className="absolute top-[49%] left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-2 rounded-xl text-[20px] font-black pointer-events-none z-20" style={{ background: "rgba(8,8,18,.72)", color: flash.points > 0 ? "#ffd43b" : "#ff8787" }}>
            {flash.points > 0 ? `${flash.color.toUpperCase()}! +${flash.points}` : "MISS!"}
          </div>
        )}

        {/* the hawk companion reacts to hits/broadcasts (bigger on the finale) */}
        {mascot && (
          <img
            src={mascotSrc}
            alt="hawk companion"
            className="absolute bottom-1 right-1 z-20"
            style={{ height: isHawk ? "36%" : "28%", filter: "drop-shadow(0 3px 6px rgba(0,0,0,.4))" }}
          />
        )}
      </div>
    </div>
  );
});
