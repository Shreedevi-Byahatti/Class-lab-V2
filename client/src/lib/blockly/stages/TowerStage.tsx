import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ForwardedRef } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { createTowerEngine, type TowerEngine, type TowerSnapshot, type TowerConfig } from "./towerEngine";

/** The lesson-facing stageConfig for a "tower" task (validated by schema.ts). */
export type TowerStageConfig = TowerConfig;

/** A tower scene is direct-manipulation (no block RPC), so the run handlers no-op. */
const NOOP = {} as unknown as StageHandlers;

const INK = "#2B2118";
const CREAM = "#F3E3C3";
const CLAY = "#E4572E";
const TEAL = "#0E7C7B";

/** One place-value tile on the plate (a big digit + its two names). */
function PlateTile({
  digit, cap, sub, color, hot, zeroing, onClick,
}: { digit: number; cap: string; sub: string; color: string; hot?: boolean; zeroing?: boolean; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        position: "relative",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        minWidth: "clamp(52px,8.5vw,80px)", padding: "clamp(4px,0.8vh,9px) clamp(8px,1.3vw,15px)",
        background: CREAM, borderRadius: 14, border: `3px solid ${zeroing ? TEAL : hot ? CLAY : "#DCC69B"}`,
        boxShadow: hot ? `0 0 0 4px rgba(228,87,46,.35)` : "0 3px 0 #cbb488",
        cursor: onClick ? "pointer" : "default", pointerEvents: onClick ? "auto" : undefined,
        transition: "border-color .15s, box-shadow .15s",
        animation: hot ? "tw-hot .5s ease-in-out infinite" : undefined,
      }}
    >
      {onClick && (
        <span style={{ position: "absolute", top: "-16px", left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap", background: TEAL, color: "#fff", fontSize: "clamp(8px,1vw,11px)", fontWeight: 800, padding: "2px 7px", borderRadius: 999, animation: "tw-bump .7s ease infinite" }}>👆 tap to trade</span>
      )}
      <span style={{ fontSize: "clamp(26px,4.4vw,44px)", fontWeight: 900, lineHeight: 1, color: hot ? CLAY : INK, fontVariantNumeric: "tabular-nums" }}>{digit}</span>
      <span style={{ fontSize: "clamp(9px,1.2vw,13px)", fontWeight: 800, letterSpacing: 1, color: TEAL, marginTop: 2 }}>{cap}</span>
      <span style={{ fontSize: "clamp(8px,0.95vw,11px)", fontWeight: 700, letterSpacing: 0.5, color: "#8a5a3a" }}>{sub}</span>
    </div>
  );
}

export const TowerStage = forwardRef<MazeStageRef, { config: TowerStageConfig; onWin?: () => void }>(
  function TowerStage({ config, onWin }, ref: ForwardedRef<MazeStageRef>) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const boxRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const engineRef = useRef<TowerEngine | null>(null);
    const [snap, setSnap] = useState<TowerSnapshot | null>(null);
    const snapKey = useRef("");
    const mounted = useRef(false);

    // ── engine lifecycle ─────────────────────────────────────────────────────
    useEffect(() => {
      const canvas = canvasRef.current, wrap = wrapRef.current;
      if (!canvas || !wrap) return;
      const engine = createTowerEngine(canvas, { onWin: () => onWin?.(), sound: !config.ambient });
      engineRef.current = engine;

      // Responsive canvas: resize the engine to the ACTUAL panel size on every tick so the
      // flat-vector game FILLS the wide center — like the original tower-crane.html and the
      // Candy/Pizza boards — instead of pillarboxing a fixed portrait design behind cream
      // bars. layout() is fully proportional (towerEngine.ts), so it re-lays-out cleanly at
      // any W×H; nothing crushes.
      const sync = () => {
        engine.resize(wrap.clientWidth || 1, wrap.clientHeight || 1);
      };
      sync();
      engine.setConfig(config);
      engine.start();

      const ro = new ResizeObserver(sync);
      ro.observe(wrap);

      // poll the derived snapshot each frame for the React overlays (plate/banner/CTA)
      let raf = 0;
      const poll = () => {
        const s = engine.snapshot();
        const k = `${s.hundreds}|${s.tens}|${s.ones}|${s.showHund}|${s.hotOnes}|${s.hotTens}|${s.zeroingTens}|${s.bannerSay}|${s.bannerNum}|${s.bannerMode}|${s.showNext}|${s.tapHintGone}|${s.done}|${s.mode}`;
        if (k !== snapKey.current) { snapKey.current = k; setSnap(s); }
        raf = requestAnimationFrame(poll);
      };
      raf = requestAnimationFrame(poll);

      return () => { cancelAnimationFrame(raf); ro.disconnect(); engine.destroy(); engineRef.current = null; };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── re-apply config when the lesson advances tasks (skip first render; the
    //    mount effect already applied it, so this only fires on a real task change) ──
    useEffect(() => {
      if (!mounted.current) { mounted.current = true; return; }
      engineRef.current?.setConfig(config);
      /* eslint-disable-next-line */
    }, [JSON.stringify(config)]);

    // ── ref contract (mirrors CandyStage: win reported via onWin, not the run loop) ──
    useImperativeHandle(ref, () => ({
      handlers: NOOP,
      reset: () => engineRef.current?.setConfig(config),
      getResult: () => (engineRef.current?.isWon() ? "win" : "running"),
    }), [config]);

    const onPointerDown = (e: React.PointerEvent) => {
      const canvas = canvasRef.current, engine = engineRef.current;
      if (!canvas || !engine) return;
      if (engine.snapshot().awaitingPick) return;   // the number picker owns clicks
      const r = canvas.getBoundingClientRect();      // canvas fills the panel; world space == CSS px
      engine.tap(e.clientX - r.left, e.clientY - r.top);
    };

    const ambient = !!config.ambient;
    const bannerBg = snap?.bannerMode?.includes("done") ? "#2a7d2a" : TEAL;
    const showTapHint = !ambient && snap && !snap.tapHintGone && !snap.done && snap.mode === "build";

    return (
      <div ref={wrapRef} className="relative w-full h-full overflow-hidden" style={{ background: "#D6EDE2", touchAction: "none", userSelect: "none", pointerEvents: ambient ? "none" : undefined }}>
        <div ref={boxRef} onPointerDown={ambient ? undefined : onPointerDown} className="relative overflow-hidden" style={{ width: "100%", height: "100%" }}>
        <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />

        {/* BANNER — the order ("Build 14") */}
        {!ambient && snap && !snap.awaitingPick && (
          <div className="absolute" style={{ left: "50%", top: "clamp(10px,2.5vh,26px)", transform: "translateX(-50%)", zIndex: 10, pointerEvents: "none" }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 10, background: bannerBg, color: "#fff",
              padding: "clamp(6px,1.2vh,12px) clamp(16px,2.4vw,28px)", borderRadius: 14,
              border: "2px dashed rgba(255,255,255,.7)", boxShadow: "0 4px 0 rgba(0,0,0,.18)",
              fontWeight: 900, letterSpacing: 0.5, whiteSpace: "nowrap",
            }}>
              <span style={{ fontSize: "clamp(13px,1.8vw,18px)", textTransform: "capitalize", opacity: 0.92 }}>{snap.bannerSay.toLowerCase()}</span>
              <span style={{ fontSize: "clamp(22px,3.4vw,34px)", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{snap.bannerNum}</span>
            </div>
          </div>
        )}

        {/* CREATE picker — the child builds their OWN number (capstone) */}
        {!ambient && snap?.awaitingPick && (
          <div className="absolute" style={{ inset: 0, zIndex: 12, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "clamp(12px,2.5vh,24px)", background: "rgba(214,237,226,.82)" }}>
            <div style={{ fontSize: "clamp(18px,3vw,26px)", fontWeight: 900, color: INK }}>🏗️ Build YOUR number!</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "clamp(8px,1.6vw,16px)", justifyContent: "center", maxWidth: "90%" }}>
              {snap.pickOptions.map((n) => (
                <button key={n} onClick={() => engineRef.current?.pick(n)} style={{ fontSize: "clamp(22px,3.4vw,34px)", fontWeight: 900, fontVariantNumeric: "tabular-nums", color: INK, background: "#F2A413", border: "3px solid #4a2f22", borderRadius: 16, padding: "clamp(10px,1.6vh,18px) clamp(16px,2.6vw,30px)", cursor: "pointer", boxShadow: "0 4px 0 #C97F0A" }}>{n}</button>
              ))}
            </div>
          </div>
        )}

        {/* PLATE — the place-value chart (derived from the blocks, never stored). A pure
            readout on a full-width ground-colored bar so it never overlaps the scene, and
            pointer-events off so taps fall through to the scene, not a drop. */}
        {!ambient && snap && snap.mode === "build" && !snap.awaitingPick && (
          <div className="absolute" style={{ left: 0, right: 0, bottom: 0, zIndex: 10, display: "flex", justifyContent: "center", gap: "clamp(6px,1.2vw,14px)", alignItems: "flex-end", padding: "clamp(6px,1.2vh,12px) 8px clamp(8px,1.4vh,14px)", background: "linear-gradient(180deg, rgba(15,79,74,0) 0%, #0f4f4a 38%)", pointerEvents: "none" }}>
            {snap.showHund && <PlateTile digit={snap.hundreds} cap="HUNDREDS" sub="TOWERS" color={CLAY} />}
            <PlateTile digit={snap.tens} cap="TENS" sub="FLOORS" color={CLAY} hot={snap.hotTens} zeroing={snap.zeroingTens}
              onClick={config.holdTopOut && snap.hotTens && !snap.done ? () => engineRef.current?.tapTens() : undefined} />
            <PlateTile digit={snap.ones} cap="ONES" sub="ROOMS" color={CLAY} hot={snap.hotOnes} />
          </div>
        )}

        {/* tap hint */}
        {showTapHint && (
          <div className="absolute" style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%)", zIndex: 9, pointerEvents: "none",
            background: "rgba(255,255,255,.92)", color: INK, fontWeight: 800, fontSize: "clamp(14px,2vw,18px)",
            padding: "8px 18px", borderRadius: 999, boxShadow: "0 3px 8px rgba(0,0,0,.15)", animation: "tw-bob 1.4s ease-in-out infinite" }}>
            👆 Tap to drop a room!
          </div>
        )}

        {/* No in-canvas "Next" — the lesson advances via onWin → ClassLab's step CTA.
            (The toy's own next() walks a PRIVATE deck and would desync the lesson.) */}
        </div>

        <style>{`
          @keyframes tw-hot { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-2px)} }
          @keyframes tw-bob { 0%,100%{transform:translate(-50%,-50%)} 50%{transform:translate(-50%,-62%)} }
          @keyframes tw-bump { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
        `}</style>
      </div>
    );
  },
);

/** Config for the ambient story rail (passed from SproutSidebar, not task stageConfig). */
export type TowerRailConfig = {
  target?: number;
  served?: number;
  totalOrders?: number;
  reaction?: "idle" | "cheer";
  builderName?: string;
};

/**
 * TowerRail — the STORY scene for the right rail (the tower analogue of CandyRail).
 * Deliberately a DIFFERENT place + time from the game canvas: the canvas is a zoomed-in
 * DAYTIME build lot (crane, plate, one tower); this rail is the cosy EVENING NEIGHBOURHOOD
 * Maya's crew builds FOR. The current order waits in a speech bubble, Maya waves on the
 * plaza (cheers on a win), and the whole neighbourhood WAKES UP — dim + asleep at the
 * start, warm + glowing as the child finishes apartments (served/total). Passive but alive.
 */
export function TowerRail({ config }: { config: TowerRailConfig }) {
  const target = config.target ?? null;
  const served = Math.max(0, config.served ?? 0);
  const total = Math.max(1, config.totalOrders ?? 5);
  const cheering = config.reaction === "cheer";
  // 0..1 — the neighbourhood lights up as orders are built (progress-as-light).
  const lit = Math.min(1, (served + (cheering ? 1 : 0)) / total);

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: "#1b2a44", userSelect: "none" }}>
      {/* the NEIGHBOURHOOD Maya's crew builds for — a DIFFERENT place + time from the
          daytime build-lot canvas, so the story rail never looks like a copy of the game. */}
      <img src="/tiny/tower/rail-city.webp" alt="" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      {/* progress-as-light: dim/asleep at the start, warms + brightens as apartments finish. */}
      <div aria-hidden style={{ position: "absolute", inset: 0, background: `rgba(12,18,42,${(0.52 * (1 - lit)).toFixed(3)})`, transition: "background .6s ease" }} />
      <div aria-hidden style={{ position: "absolute", inset: 0, background: `radial-gradient(120% 62% at 50% 80%, rgba(255,196,120,${(0.14 + 0.24 * lit).toFixed(3)}), transparent 68%)`, transition: "background .6s ease" }} />

      {/* crew banner */}
      <div className="absolute" style={{ left: "50%", top: "clamp(8px,2.2vh,22px)", transform: "translateX(-50%)", zIndex: 5, background: "linear-gradient(#0E7C7B,#0A5B5A)", color: "#fff", fontWeight: 900, fontSize: "clamp(13px,3vw,20px)", letterSpacing: 0.4, padding: "clamp(5px,1vh,10px) clamp(12px,3vw,22px)", borderRadius: 12, border: "2px solid #F2A413", boxShadow: "0 4px 0 rgba(0,0,0,.2)", whiteSpace: "nowrap" }}>
        🏗️ {config.builderName ? `${config.builderName}'s` : "Maya's"} Tower Crew
      </div>

      {/* Maya the crew engineer, on the plaza */}
      <div className="absolute" style={{ left: "clamp(4px,3%,22px)", bottom: 0, width: "clamp(92px,29%,160px)", zIndex: 4, transformOrigin: "bottom center", animation: cheering ? "tw-cheer .8s ease infinite" : "tw-breathe 3.6s ease-in-out infinite" }}>
        <img src={`/tiny/tower/cast/${cheering ? "maya-cheer" : "maya"}.webp`} alt="" draggable={false} style={{ width: "100%", height: "auto", display: "block", filter: "drop-shadow(0 8px 8px rgba(6,10,30,.45))" }} />
      </div>

      {/* the order / story bubble */}
      <div className="absolute" style={{ left: "50%", top: "clamp(58px,15%,120px)", transform: "translateX(-50%)", zIndex: 6, maxWidth: "86%", background: "#fff", border: "3px solid #F2A413", borderRadius: 16, padding: "clamp(7px,1.4vh,13px) clamp(12px,3vw,20px)", boxShadow: "0 6px 14px rgba(60,30,10,.22)", textAlign: "center" }}>
        {cheering ? (
          <div style={{ fontSize: "clamp(14px,3.4vw,20px)", fontWeight: 900, color: "#2a7d2a" }}>Built it! 🎉</div>
        ) : target != null ? (
          <>
            <div style={{ fontSize: "clamp(11px,2.4vw,14px)", fontWeight: 800, color: "#8a5a3a" }}>A family needs</div>
            <div style={{ fontSize: "clamp(16px,4vw,26px)", fontWeight: 900, color: "#0E7C7B", lineHeight: 1.05 }}>apartment <span style={{ color: "#E4572E", fontVariantNumeric: "tabular-nums" }}>{target}</span>! 🏗️</div>
          </>
        ) : (
          <div style={{ fontSize: "clamp(13px,3vw,18px)", fontWeight: 900, color: "#0E7C7B" }}>Let's build the city! 🏙️</div>
        )}
      </div>

      {/* served-progress */}
      <div className="absolute" style={{ left: "50%", bottom: "clamp(8px,2vh,18px)", transform: "translateX(-50%)", zIndex: 6, display: "flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,.94)", border: "2px solid #F2A413", borderRadius: 999, padding: "clamp(3px,.7vh,6px) clamp(10px,2.4vw,16px)", boxShadow: "0 3px 6px rgba(90,50,20,.2)", whiteSpace: "nowrap" }}>
        <span style={{ fontSize: "clamp(12px,2.6vw,15px)" }}>{served > 0 ? "🏢".repeat(Math.min(served, 5)) : "🏗️"}</span>
        <span style={{ fontSize: "clamp(11px,2.4vw,14px)", fontWeight: 800, color: "#8a5a3a" }}>{served}/{total} built</span>
      </div>

      <style>{`
        @keyframes tw-breathe { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-3px) scale(1.012)} }
        @keyframes tw-cheer { 0%,100%{transform:translateY(0) rotate(-2deg)} 50%{transform:translateY(-8px) rotate(2deg)} }
      `}</style>
    </div>
  );
}
