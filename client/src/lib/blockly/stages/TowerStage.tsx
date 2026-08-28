import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type ForwardedRef } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { TowerCrewGame } from "./TowerCrewGame";

/** The lesson-facing stageConfig for a "tower" task (validated by schema.ts:TowerConfig). */
export type TowerConfig = {
  mode?: "build" | "compare" | "create";
  target?: number;
  preload?: number;
  twoDigit?: boolean;
  holdTopOut?: boolean;
  compareA?: number;
  compareB?: number;
  chooseFrom?: number[];
  builderName?: string;
  ambient?: boolean;
  earnTopOut?: boolean;
};
export type TowerStageConfig = TowerConfig;

/** A tower scene is direct-manipulation (no block RPC), so the run handlers no-op. */
const NOOP = {} as unknown as StageHandlers;

const INK = "#2B2118";
const CREAM = "#F3E3C3";
const CLAY = "#E4572E";   // ones · rooms
const TEAL = "#0E7C7B";   // tens · floors
const GRAPE = "#7A4FA3";  // hundreds · towers — one colour per place, matching the lesson diagrams

/** One place-value tile on the plate (a big digit + its two names). Exported for the
 *  standalone plate preview (preview-plate.html). The in-game plate lives inside
 *  TowerCrewGame; this is kept for the preview harness. */
export function PlateTile({
  digit, cap, sub, color, hot, zeroing, onClick,
}: { digit: number; cap: string; sub: string; color: string; hot?: boolean; zeroing?: boolean; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        position: "relative",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        minWidth: "clamp(52px,8.5vw,80px)", padding: "clamp(4px,0.8vh,9px) clamp(8px,1.3vw,15px)",
        background: CREAM, borderRadius: 14, border: `3px solid ${color}`,
        boxShadow: hot ? `0 0 0 4px ${color}59` : "0 3px 0 #cbb488",
        cursor: onClick ? "pointer" : "default", pointerEvents: onClick ? "auto" : undefined,
        transition: "border-color .15s, box-shadow .15s",
        animation: hot ? "tw-hot .5s ease-in-out infinite" : undefined,
      }}
    >
      {onClick && (
        <span style={{ position: "absolute", top: "-16px", left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap", background: color, color: "#fff", fontSize: "clamp(8px,1vw,11px)", fontWeight: 800, padding: "2px 7px", borderRadius: 999, animation: "tw-bump .7s ease infinite" }}>👆 tap to trade</span>
      )}
      <span style={{ fontSize: "clamp(26px,4.4vw,44px)", fontWeight: 900, lineHeight: 1, color: hot ? color : INK, fontVariantNumeric: "tabular-nums" }}>{digit}</span>
      <span style={{ fontSize: "clamp(9px,1.2vw,13px)", fontWeight: 800, letterSpacing: 1, color: color, marginTop: 2 }}>{cap}</span>
      <span style={{ fontSize: "clamp(8px,0.95vw,11px)", fontWeight: 700, letterSpacing: 0.5, color: "#8a5a3a" }}>{sub}</span>
    </div>
  );
}

// ── CREATE picker: the child chooses their own number, then builds it ─────────
function TowerPicker({ options, onPick, builderName }: { options: number[]; onPick: (n: number) => void; builderName?: string }) {
  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: "linear-gradient(180deg,#c8e6d5 0%,#d3ecdd 46%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "clamp(14px,3vh,28px)", userSelect: "none" }}>
      <div style={{ fontFamily: "'Baloo 2', Inter, ui-rounded, system-ui, sans-serif", fontSize: "clamp(20px,3.4vw,30px)", fontWeight: 900, color: INK }}>
        {/* "YOUR" in capitals reads as shouting and is slower for a Grade-2 reader. */}
        🏗️ Build {builderName ? `${builderName}'s` : "your own"} number!
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "clamp(10px,1.8vw,18px)", justifyContent: "center", maxWidth: "90%" }}>
        {options.map((n) => (
          <button key={n} onClick={() => onPick(n)} style={{ fontFamily: "'Baloo 2', Inter, ui-rounded, system-ui, sans-serif", fontSize: "clamp(24px,3.6vw,38px)", fontWeight: 900, fontVariantNumeric: "tabular-nums", color: INK, background: "#F2A413", border: "4px solid #4a2f22", borderRadius: 18, padding: "clamp(12px,1.8vh,20px) clamp(18px,2.8vw,34px)", cursor: "pointer", boxShadow: "0 5px 0 #C97F0A" }}>{n}</button>
        ))}
      </div>
    </div>
  );
}

// ── COMPARE: two numbers as place-value blocks, tap the bigger ────────────────
function CompareChips({ n }: { n: number }) {
  const h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10;
  return (
    <div style={{ display: "flex", gap: "clamp(6px,1vw,12px)", alignItems: "flex-end", justifyContent: "center", flexWrap: "wrap", minHeight: "clamp(60px,12vh,110px)" }}>
      {Array.from({ length: h }, (_, i) => <div key={"h" + i} style={{ width: "clamp(16px,2vw,26px)", height: "clamp(40px,7vh,58px)", borderRadius: 4, background: GRAPE, border: "2px solid #55317f", boxSizing: "border-box" }} />)}
      {Array.from({ length: t }, (_, i) => <div key={"t" + i} style={{ width: "clamp(12px,1.5vw,20px)", height: "clamp(40px,7vh,58px)", borderRadius: 4, background: TEAL, border: "2px solid #0a635e", boxSizing: "border-box" }} />)}
      {Array.from({ length: o }, (_, i) => <div key={"o" + i} style={{ width: "clamp(12px,1.5vw,20px)", height: "clamp(12px,1.5vw,20px)", borderRadius: 4, background: CLAY, border: "2px solid #b03a15", boxSizing: "border-box", alignSelf: "flex-end" }} />)}
      {h + t + o === 0 && <div style={{ opacity: 0.4, fontWeight: 800 }}>0</div>}
    </div>
  );
}

function TowerCompare({ a, b, interactive, onWin }: { a: number; b: number; interactive: boolean; onWin: () => void }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [wrong, setWrong] = useState<"a" | "b" | null>(null);
  const bigger = Math.max(a, b);
  const pick = (val: number, side: "a" | "b") => {
    if (!interactive || chosen != null) return;
    if (val === bigger) { setChosen(side === "a" ? a : b); setTimeout(onWin, 380); }
    else { setWrong(side); setTimeout(() => setWrong(null), 480); }
  };
  const Card = ({ val, side }: { val: number; side: "a" | "b" }) => {
    const isChosen = chosen === val && ((side === "a" ? a : b) === val);
    return (
      <button
        type="button"
        onPointerDown={() => pick(val, side)}
        style={{
          flex: "1 1 40%", maxWidth: 360, minWidth: 200, background: "#fff", border: `4px solid ${isChosen ? "#2a9d3a" : "#e6d7bb"}`,
          borderRadius: 22, padding: "clamp(12px,2.4vh,24px) clamp(10px,1.8vw,20px)", cursor: interactive && chosen == null ? "pointer" : "default",
          display: "flex", flexDirection: "column", alignItems: "center", gap: "clamp(8px,1.6vh,16px)",
          boxShadow: isChosen ? "0 10px 22px rgba(30,120,50,.28)" : "0 8px 20px rgba(40,60,50,.14)",
          animation: wrong === side ? "tw-shake .45s ease" : (isChosen ? "tw-bump .4s ease" : undefined),
        }}
      >
        <div style={{ fontFamily: "'Baloo 2', Inter, ui-rounded, system-ui, sans-serif", fontSize: "clamp(40px,7vw,72px)", fontWeight: 900, lineHeight: 1, color: INK, fontVariantNumeric: "tabular-nums" }}>{val}</div>
        <CompareChips n={val} />
        {isChosen && <div style={{ fontSize: "clamp(14px,2.4vw,20px)", fontWeight: 900, color: "#2a7d2a" }}>bigger! 🎉</div>}
      </button>
    );
  };
  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: "linear-gradient(180deg,#c8e6d5 0%,#d3ecdd 46%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "clamp(14px,3vh,30px)", padding: "clamp(12px,2.5vh,26px)", userSelect: "none" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: TEAL, color: "#fff", padding: "clamp(6px,1.2vh,12px) clamp(16px,2.4vw,28px)", borderRadius: 14, border: "2px dashed rgba(255,255,255,.7)", boxShadow: "0 4px 0 rgba(0,0,0,.18)", fontWeight: 900, fontSize: "clamp(16px,2.6vw,24px)" }}>
        Which is more? Tap it! 👆
      </div>
      <div style={{ display: "flex", gap: "clamp(14px,3vw,40px)", width: "100%", maxWidth: 820, justifyContent: "center", alignItems: "stretch" }}>
        <Card val={a} side="a" />
        <Card val={b} side="b" />
      </div>
      <style>{`@keyframes tw-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}`}</style>
    </div>
  );
}

export const TowerStage = forwardRef<MazeStageRef, { config: TowerStageConfig; onWin?: () => void }>(
  function TowerStage({ config, onWin }, ref: ForwardedRef<MazeStageRef>) {
    const mode = config.mode ?? "build";
    const ambient = !!config.ambient;
    const live = !ambient;
    const wonRef = useRef(false);
    const [picked, setPicked] = useState<number | null>(null);

    const fireWin = useCallback(() => {
      if (!wonRef.current) { wonRef.current = true; onWin?.(); }
    }, [onWin]);

    // reset per task (config change). Component also remounts via key={task.id} upstream.
    const cfgKey = JSON.stringify(config);
    useEffect(() => { wonRef.current = false; setPicked(null); }, [cfgKey]);

    // ── ref contract (mirrors the prior stage: win reported via onWin, not the run loop) ──
    useImperativeHandle(ref, () => ({
      handlers: NOOP,
      reset: () => { wonRef.current = false; setPicked(null); },
      getResult: () => (wonRef.current ? "win" : "running"),
    }), []);

    return (
      <div className="relative w-full h-full overflow-hidden" style={{ background: "#D6EDE2" }}>
        {mode === "compare" ? (
          <TowerCompare a={config.compareA ?? 1} b={config.compareB ?? 2} interactive={live} onWin={fireWin} />
        ) : mode === "create" && picked == null ? (
          <TowerPicker options={config.chooseFrom ?? []} onPick={setPicked} builderName={config.builderName} />
        ) : (
          <TowerCrewGame
            key={`${mode}-${mode === "create" ? picked ?? 0 : config.target ?? 14}`}
            target={mode === "create" ? picked ?? 0 : config.target ?? 14}
            initialCount={config.preload ?? 0}
            interactive={live}
            sound={live}
            earnTopOut={!!config.earnTopOut}
            onWin={fireWin}
          />
        )}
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
 * Deliberately a DIFFERENT place + time from the game canvas: the game is a zoomed-in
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
          daytime build-lot game, so the story rail never looks like a copy of the game. */}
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
        @keyframes tw-hot { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-2px)} }
        @keyframes tw-bump { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
        @keyframes tw-breathe { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-3px) scale(1.012)} }
        @keyframes tw-cheer { 0%,100%{transform:translateY(0) rotate(-2deg)} 50%{transform:translateY(-8px) rotate(2deg)} }
      `}</style>
    </div>
  );
}
