import { useEffect, useRef, useState, type ReactNode } from "react";
import { MazeStage, type MazeStageRef, type MazeConfig } from "@/lib/blockly/stages/MazeStage";
import { rjSound } from "@/lib/youngestSound";

/**
 * Stage-first "Play" view for the youngest tier (experience:"youngest").
 *
 * A teardown of the flat first cut found the killer problems: the maze was a
 * tiny square marooned in a pale-blue void (~72% empty), everything was
 * near-white on near-white (no figure/ground), and there was no world at all.
 * This view fixes the STRUCTURE:
 *   • a warm full-bleed SCENE (sky → grass, clouds, trees) fills the screen — no
 *     dead margins; the empty sides become scenery.
 *   • the maze is a FRAMED board sitting IN that world (not floating in a void).
 *   • the tap controls + GO live in a compact dock at the bottom.
 * Real character art (Robo + friends) drops in via the maze's `assets`; until
 * then the board renders its emoji cast on a saturated field.
 */
export function YoungestWorkspace({
  mazeStageRef,
  task,
  isDone,
  appLab,
  stepIndex = 0,
  stepCount = 1,
  onPrev,
  onNext,
}: {
  mazeStageRef: React.MutableRefObject<MazeStageRef | null>;
  task?: { title?: string; instructions?: string; stageConfig?: unknown } | undefined;
  isDone: boolean;
  appLab: ReactNode;
  stepIndex?: number;
  stepCount?: number;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const navBtn = "shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-[20px] font-black transition disabled:opacity-25 pointer-events-auto";
  const [muted, setMuted] = useState(rjSound.isMuted());

  // Triumphant sting the moment the step is solved (false→true only, so
  // revisiting an already-done step is silent).
  const prevDone = useRef(isDone);
  useEffect(() => {
    if (isDone && !prevDone.current) rjSound.win();
    prevDone.current = isDone;
  }, [isDone]);
  return (
    <div className="h-full w-full flex flex-col relative overflow-hidden" style={{ background: "linear-gradient(180deg,#8fd0ff 0%,#c8ecff 46%,#8ccf4e 46%,#6fb63a 100%)" }}>
      {/* ── scene decoration (behind everything) ── */}
      <div aria-hidden className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        {/* A LIVING world: the sun breathes, clouds drift at three speeds
         *  (parallax depth), trees sway from the base. All `rj-amb` so a
         *  reduced-motion viewer gets the calm still scene. */}
        <div className="rj-amb" style={{ position: "absolute", top: 30, right: "6%", width: 84, height: 84, borderRadius: "50%", background: "radial-gradient(circle at 40% 40%, #FFEFA6, #FFC93C)", boxShadow: "0 0 46px 14px rgba(255,201,60,0.45)", animation: "rj-breathe 5s ease-in-out infinite" }} />
        <div className="rj-amb" style={{ ...cloud(64, "auto", 120, 120), animation: "rj-cloud-drift 44s ease-in-out infinite alternate" }} />
        <div className="rj-amb" style={{ ...cloud(120, 180, "auto", 90, 0.75), animation: "rj-cloud-drift 33s ease-in-out infinite alternate" }} />
        <div className="rj-amb" style={{ ...cloud(150, "auto", 40, 84, 0.7), animation: "rj-cloud-drift 52s ease-in-out infinite alternate-reverse" }} />
        <div style={hill(-60, "#9ad257", 0.6)} /><div style={hill(null, "#8ac84a", 0.6)} />
        <span className="rj-amb" style={{ ...bush("5.5%", 44), transformOrigin: "bottom center", animation: "rj-sway 5.5s ease-in-out infinite" }}>🌳</span>
        <span className="rj-amb" style={{ ...bush("93%", 44), transformOrigin: "bottom center", animation: "rj-sway 6.2s ease-in-out infinite" }}>🌳</span>
        <span style={bush("12%", 26, true)}>🌷</span><span style={bush("86%", 26, true)}>🍄</span>
        {/* Robo's house — the finale destination — anchors the left gutter so the
         *  empty meadow reads as a place, not dead space. */}
        <span style={bush("7%", 40, true)}>🏠</span><span style={bush("90%", 24, true)}>🌼</span>
      </div>

      {/* WIN CELEBRATION — the emotional payoff a watching parent converts on.
       *  Escalates by step: small on early steps, FULL finale (badge board +
       *  full-screen confetti) on the last one. */}
      {isDone && <WinCelebration stepIndex={stepIndex} isFinale={stepIndex >= stepCount - 1} />}

      {/* ── instruction speech bubble + step nav ── */}
      <div className="shrink-0 relative z-10 flex items-center gap-2 px-3 pt-3">
        <button className={navBtn} onClick={onPrev} disabled={stepIndex <= 0} aria-label="Previous step" style={{ background: "rgba(255,255,255,0.85)", color: "#5a6a95" }}>←</button>
        <div className="flex-1 flex justify-center">
          {/* GOAL only — the title. The concrete "do this" cue lives in the plan
           *  track (dock), where the child acts; teaching lives in the LEFT beats.
           *  This kills the old redundancy of teaching the move in three places. */}
          <div className="max-w-[94%] rounded-2xl px-5 py-2.5 text-center" style={{ background: "#fff", border: "2px solid #ffe1a6", boxShadow: "0 6px 18px rgba(0,0,0,0.12)" }}>
            <span className="font-extrabold" style={{ color: "#22314f", fontSize: "clamp(18px, 1.8vw, 26px)" }}>{task?.title}</span>
          </div>
        </div>
        <button className={navBtn} onClick={onNext} disabled={stepIndex >= stepCount - 1} aria-label="Next step" style={{ background: "rgba(255,255,255,0.85)", color: "#5a6a95" }}>→</button>
        {/* Sound toggle (teacher/parent control). Small, out of the child's flow. */}
        <button
          className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[16px] transition pointer-events-auto"
          onClick={() => { const m = !muted; rjSound.setMuted(m); setMuted(m); }}
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          title={muted ? "Sound off" : "Sound on"}
          style={{ background: "rgba(255,255,255,0.85)", color: "#5a6a95" }}
        >
          {muted ? "🔇" : "🔊"}
        </button>
      </div>

      {/* ── THE HERO: the framed maze board sits IN the world ── */}
      <div className="flex-1 min-h-0 relative z-10 flex items-center justify-center p-2">
        <div className="relative" style={{ height: "100%", aspectRatio: "1/1", maxWidth: "100%", borderRadius: 24, border: "6px solid #ffffff", boxShadow: "0 18px 44px -12px rgba(20,60,10,0.5)", overflow: "hidden" }}>
          <MazeStage ref={mazeStageRef} config={task?.stageConfig as unknown as MazeConfig} solved={isDone} />
        </div>
      </div>

      {/* ── the control dock: a WARM CONSOLE that rises out of the meadow, not a
       *  flat white slab. A grass "ground-lip" flows the floor into the console;
       *  a warm cream surface makes the coloured tap controls read clearly (no
       *  more white-on-white). Three zones live inside (tray): plan · drive · GO. ── */}
      <div
        className="shrink-0 relative z-10"
        style={{
          // Mildly fluid height (floored so the GO hero never clips vertically),
          // and a query CONTAINER so the tap controls size off THIS width (cqw) —
          // the whole point of the responsive dock. inline-size only, so the
          // child's h-full still works.
          height: "clamp(176px, 24vh, 198px)",
          containerType: "inline-size",
          borderTopLeftRadius: 26, borderTopRightRadius: 26,
          background: "linear-gradient(180deg,#FFF7ED 0%,#FFEEDD 100%)",
          boxShadow: "0 -8px 22px rgba(60,40,10,0.12)",
        }}
      >
        {/* grass ground-lip: the meadow floor meets the top edge of the console */}
        <div aria-hidden className="absolute inset-x-0 top-0 pointer-events-none" style={{ height: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26, background: "linear-gradient(180deg,#7CC062,#5FA845)", opacity: 0.9 }} />
        {appLab}
      </div>
    </div>
  );
}

// ── Win celebration: a confetti burst + a pop-hold-fade "You did it!" ribbon.
//  Deterministic (index-derived, no Math.random) so it renders stably. ──
const RJ_CONFETTI = Array.from({ length: 48 }, (_, i) => ({
  left: (5 + i * 29) % 96,
  color: ["#ff5d8f", "#ffd93d", "#4ea1ff", "#5be584", "#c77dff", "#ff924c"][i % 6],
  delay: (i % 10) * 0.07,
  dur: 1.5 + (i % 5) * 0.24,
  w: 9 + (i % 4) * 3,
}));
const RJ_POWERS = [
  { icon: "🟢", label: "Events", tint: "#16a34a", bg: "#ECFDF5" },
  { icon: "📋", label: "Order", tint: "#2563eb", bg: "#EFF6FF" },
  { icon: "🔁", label: "Loops", tint: "#7c3aed", bg: "#F5F3FF" },
];
function WinCelebration({ stepIndex, isFinale }: { stepIndex: number; isFinale: boolean }) {
  // Escalating intensity: tiny on steps 1-2, building, then the full finale.
  const count = isFinale ? 48 : stepIndex <= 1 ? 12 : stepIndex === 2 ? 22 : 30;
  return (
    <div className="absolute inset-0 z-30 pointer-events-none overflow-hidden" aria-hidden>
      {RJ_CONFETTI.slice(0, count).map((c, i) => (
        <div
          key={i}
          className="rj-amb"
          style={{ position: "absolute", left: `${c.left}%`, top: "12%", width: c.w, height: c.w * 0.6, background: c.color, borderRadius: 2, animation: `rj-confetti-fall ${c.dur}s ease-in ${c.delay}s both` }}
        />
      ))}
      {isFinale ? (
        <div className="absolute inset-x-0 flex flex-col items-center gap-3 px-4" style={{ top: "16%" }}>
          <div
            className="rj-amb"
            style={{ animation: "rj-ribbon-in .5s cubic-bezier(.2,1.3,.4,1) both", background: "linear-gradient(135deg,#FFD93D,#FF924C)", color: "#7a3b00", fontWeight: 900, fontSize: "clamp(24px, 3.4vw, 44px)", padding: "12px 34px", borderRadius: 24, border: "4px solid #fff", boxShadow: "0 18px 40px rgba(255,146,76,0.55)", whiteSpace: "nowrap" }}
          >
            🎉 You're a coder!
          </div>
          {/* The three powers earned, as filled medallions — the proof for the parent. */}
          <div className="rj-amb flex items-center gap-2.5" style={{ animation: "rj-pop-in .5s ease .25s both" }}>
            {RJ_POWERS.map((p) => (
              <div key={p.label} className="flex flex-col items-center rounded-2xl px-3 py-2" style={{ background: p.bg, border: `2px solid ${p.tint}`, boxShadow: "0 8px 20px rgba(0,0,0,0.12)" }}>
                <span style={{ fontSize: "clamp(20px,2.6vw,30px)" }}>{p.icon}</span>
                <span style={{ fontSize: "clamp(11px,1.2vw,15px)", fontWeight: 900, color: p.tint }}>{p.label}</span>
              </div>
            ))}
          </div>
          {/* A quiet conversion line for the watching grown-up. */}
          <div className="rj-amb rounded-full px-4 py-1.5" style={{ animation: "rj-pop-in .5s ease .5s both", background: "rgba(255,255,255,0.92)", color: "#5a6a95", fontSize: "clamp(12px,1.3vw,16px)", fontWeight: 700, boxShadow: "0 6px 18px rgba(0,0,0,0.12)" }}>
            Your child just wrote their first program 💫
          </div>
        </div>
      ) : (
        <div className="absolute inset-x-0 flex justify-center" style={{ top: "30%" }}>
          <div
            className="rj-amb"
            style={{ animation: "rj-win-ribbon 3.2s ease both", background: "linear-gradient(135deg,#FFD93D,#FF924C)", color: "#7a3b00", fontWeight: 900, fontSize: "clamp(20px, 2.6vw, 34px)", padding: "10px 26px", borderRadius: 20, border: "4px solid #fff", boxShadow: "0 14px 32px rgba(255,146,76,0.5)", whiteSpace: "nowrap" }}
          >
            🎉 You did it!
          </div>
        </div>
      )}
    </div>
  );
}

// ── scene-decoration style helpers (kept tiny; the real art replaces these) ──
function cloud(top: number, topAuto: number | "auto" | null, right: number | "auto", w: number, op = 0.9): React.CSSProperties {
  return { position: "absolute", top, right: right === "auto" ? undefined : right, left: right === "auto" ? 180 : undefined, width: w, height: w * 0.28, background: "#fff", borderRadius: 999, opacity: op };
}
function hill(left: number | null, bg: string, op: number): React.CSSProperties {
  return { position: "absolute", bottom: "44%", left: left ?? undefined, right: left === null ? -40 : undefined, width: 340, height: 120, borderRadius: "50% / 100% 100% 0 0", background: bg, opacity: op, transform: "translateY(60px)" };
}
function bush(left: string, size: number, low = false): React.CSSProperties {
  return { position: "absolute", left, bottom: low ? "6%" : "9%", fontSize: size, opacity: 0.92 };
}
