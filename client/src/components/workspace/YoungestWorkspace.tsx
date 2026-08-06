import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { type MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import { StoryStage, type StoryConfig } from "@/lib/blockly/stages/StoryStage";
import { rjSound } from "@/lib/youngestSound";
import { youngestRunBus } from "@/lib/youngestRunBus";
import { type SceneTheme } from "./StoryScene";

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
/** The maze-shaped stageConfig authored in robo-junior.json — StoryStage reads
 *  the same grid/positions and the target sprite/emoji from `assets.target`. */
type RjStageConfig = {
  gridSize?: { cols: number; rows: number };
  startPos?: { x: number; y: number };
  targetPos?: { x: number; y: number };
  targetEmoji?: string;
  assets?: { target?: string };
};

/** The teaching frame for each level (youngest-only). A teach card is shown
 *  BEFORE the child plays — it gives the teacher the one idea + a real-life
 *  analogy to say aloud, names the concept for the watching parent, and states
 *  what the child is about to do. `reflect` echoes back on the win. Kept here
 *  (not JSON) so it stays isolated to the youngest tier; lift to project data
 *  once the schema grows a `teach` block. */
type TeachCard = { chip: string; icon: string; concept: string; line: string; analogy: string; cta: string; reflect: string; tint: string };
const RJ_TEACH: TeachCard[] = [
  { chip: "Events", icon: "⚡", concept: "Robo is asleep", line: "Code sleeps until something STARTS it.", analogy: "Like a doorbell: press it, and DING! 🔔", cta: "Let's wake Robo", reflect: "GO started your code — that's an EVENT! ⚡", tint: "#f59e0b" },
  { chip: "In Order", icon: "📋", concept: "Step by step", line: "Steps run one after another, in ORDER.", analogy: "Socks first, THEN shoes! 🧦👟", cta: "Let's give the steps", reflect: "4 steps, in perfect ORDER! 📋", tint: "#2563eb" },
  { chip: "Make a Path", icon: "🧭", concept: "Turn a corner", line: "MIX your steps to turn and make a path.", analogy: "Like a treasure map: this way, then that way! 🗺️", cta: "Let's find Pip", reflect: "YOUR program turned the corner — a real PATH! 🧭", tint: "#0891b2" },
  { chip: "Loops", icon: "🔁", concept: "Again and again", line: "Doing the same step lots of times? Use REPEAT: one block, many hops!", analogy: "Like clapping to a beat: again, again, again! 👏", cta: "Let's climb to Zed", reflect: "ONE Repeat block did all 5 hops — a LOOP! 🔁", tint: "#7c3aed" },
  { chip: "Big finish!", icon: "🎉", concept: "You're a coder!", line: "You made Robo START, go in ORDER, and REPEAT!", analogy: "⚡ Events    📋 Order    🔁 Loops", cta: "Let's start the party", reflect: "You're a coder! 🏅", tint: "#db2777" },
];

/** The concept reflect-back line for a level (youngest tier), fed to the win
 *  splash so the win names the CS idea the child just practised. */
export function rjReflect(stepIndex: number): string | undefined {
  return RJ_TEACH[Math.min(Math.max(stepIndex, 0), RJ_TEACH.length - 1)]?.reflect;
}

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
  task?: { title?: string; instructions?: string; stageConfig?: RjStageConfig } | undefined;
  isDone: boolean;
  appLab: ReactNode;
  stepIndex?: number;
  stepCount?: number;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const navBtn = "shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-[20px] font-black transition disabled:opacity-25 pointer-events-auto";
  const [muted, setMuted] = useState(rjSound.isMuted());
  const step = Math.min(Math.max(stepIndex, 0), 4);
  const teach = RJ_TEACH[step];
  // TEACH → PLAY phase per level. Each fresh level opens on its teach card (the
  // teacher's surface); "Let's try" reveals the play scene. Revisiting a solved
  // level skips straight to play.
  const [taught, setTaught] = useState(isDone);
  useEffect(() => { setTaught(isDone); }, [stepIndex]); // eslint-disable-line react-hooks/exhaustive-deps
  // Per-page scene palette so the 5 story pages read as different places.
  //  spring-beep = "climb to Zed" → the HILL scene (which has the lookout tower).
  const sceneTheme: SceneTheme = (["morning", "meadow", "dusk", "hill", "party"] as const)[Math.min(Math.max(stepIndex, 0), 4)];

  // Fold the maze-shaped stageConfig + the page palette into the StoryStage
  // config: Robo walks the scene toward the target sprite. Defaults keep a
  // stray/undefined config from ever crashing the play view.
  const sc = task?.stageConfig;
  const storyConfig: StoryConfig = {
    gridSize: sc?.gridSize ?? { cols: 3, rows: 3 },
    startPos: sc?.startPos ?? { x: 1, y: 2 },
    targetPos: sc?.targetPos ?? { x: 1, y: 0 },
    theme: sceneTheme,
    bg: `/robo/junior/bg/${sceneTheme}.webp`,
    targetImg: sc?.assets?.target,
    targetEmoji: sc?.targetEmoji,
  };

  // Triumphant sting the moment the step is solved (false→true only, so
  // revisiting an already-done step is silent).
  const prevDone = useRef(isDone);
  useEffect(() => {
    if (isDone && !prevDone.current) rjSound.win();
    prevDone.current = isDone;
  }, [isDone]);

  // Live run state from the control console (published by YoungestBlockTray):
  // lets the SCENE announce authorship — "Robo is running YOUR program!" while
  // executing, and a warm "fix YOUR program" debugging frame after a miss.
  const run = useSyncExternalStore(youngestRunBus.subscribe, youngestRunBus.get);
  const runningNow = run.status === "running";
  const missedNow = run.status === "notyet" || run.status === "error";
  return (
    <div className="h-full w-full flex flex-col relative overflow-hidden" style={{ background: "linear-gradient(180deg,#8fd0ff 0%,#c8ecff 46%,#8ccf4e 46%,#6fb63a 100%)" }}>
      {/* ══ SECTION 1 · SCENE ═══ the story world, in its OWN bounded band so the
       *  control console below NEVER overlaps (crops) it. Robo walks the fully-
       *  visible scene toward the goal; nav + the objective float on the sky. ═══ */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <StoryStage ref={mazeStageRef} config={storyConfig} solved={isDone} />

        {/* OBJECTIVE + action cue — PLAY phase only, below the global nav. The
         *  concept the child is practising + the concrete "do this". While the
         *  program RUNS this row becomes the authorship banner ("Robo is
         *  running YOUR program!"); after a miss it becomes the warm debugging
         *  frame ("count the stones — fix YOUR program") — cause→effect stays
         *  pinned on the child's OWN code, never on luck. */}
        {taught && !isDone && (
          // STACKED column: the small concept chip shares the nav line (it's
          // narrow enough to clear the corner buttons at every viewport); the
          // wide instruction pill / state banners sit on their OWN line BELOW
          // the nav row, so they can never collide with Teach/next/sound on a
          // 768px portrait iPad.
          <div className="absolute inset-x-0 z-10 flex flex-col items-center gap-1.5 px-4" style={{ top: 10 }}>
            {runningNow ? (
              <div style={{ marginTop: 44, display: "inline-flex", alignItems: "center", gap: 9, background: "linear-gradient(135deg, #ffd75e, #ffb020)", color: "#5a3a00", fontWeight: 900, fontSize: "clamp(16px, 2vw, 23px)", padding: "9px 22px", borderRadius: 999, boxShadow: "0 6px 20px rgba(255,176,32,0.55)", whiteSpace: "nowrap", animation: "rj-breathe 1.2s ease-in-out infinite" }}>
                <span aria-hidden>▶</span>Robo is running <span style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>YOUR</span> program!
              </div>
            ) : missedNow ? (
              <div style={{ marginTop: 44, display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.97)", color: "#b45309", fontWeight: 900, fontSize: "clamp(15px, 1.9vw, 22px)", padding: "8px 20px", borderRadius: 999, boxShadow: "0 6px 18px rgba(0,0,0,0.18)", maxWidth: "92%", textAlign: "center" }}>
                <span aria-hidden>💪</span>So close! Count the stones — then fix your program!
              </div>
            ) : (
              <>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: teach.tint, color: "#fff", fontWeight: 800, fontSize: "clamp(12px, 1.4vw, 16px)", padding: "6px 13px", borderRadius: 999, boxShadow: "0 4px 12px rgba(0,0,0,0.18)", whiteSpace: "nowrap" }}>
                  <span aria-hidden style={{ fontSize: "1.15em" }}>{teach.icon}</span>{teach.chip}
                </div>
                {task?.instructions && (
                  <div style={{ background: "rgba(255,255,255,0.96)", color: "#22314f", fontWeight: 800, fontSize: "clamp(15px, 1.9vw, 22px)", padding: "8px 18px", borderRadius: 999, boxShadow: "0 6px 18px rgba(0,0,0,0.18)", maxWidth: "min(90%, 640px)", textAlign: "center" }}>{task.instructions}</div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* ══ SECTION 2 · CONTROLS ═══ the warm console — its OWN band, stacked
       *  BELOW the scene (never overlapping it). Plan tray · arrow pad · GO.
       *  containerType makes the tap controls size off THIS width (cqw). ═══ */}
      <div
        className="shrink-0 relative z-10"
        style={{
          height: "clamp(214px, 29vh, 244px)",
          containerType: "inline-size",
          borderTopLeftRadius: 26, borderTopRightRadius: 26,
          background: "linear-gradient(180deg,#FFF7ED 0%,#FFEEDD 100%)",
          boxShadow: "0 -8px 22px rgba(60,40,10,0.12)",
        }}
      >
        <div aria-hidden className="absolute inset-x-0 top-0 pointer-events-none" style={{ height: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26, background: "linear-gradient(180deg,#7CC062,#5FA845)", opacity: 0.9 }} />
        {appLab}
      </div>

      {/* ══ GLOBAL NAV ═══ always on top (over the teach card too), so the teacher
       *  can move between levels from ANY screen: ← prev · re-teach · next → · sound.
       *  This is the one consistent way back and forth. ═══ */}
      <div className="absolute inset-x-0 top-0 z-50 flex items-center gap-2 px-3 pt-3 pointer-events-none">
        <button className={navBtn} onClick={onPrev} disabled={stepIndex <= 0} aria-label="Previous level" title="Previous level" style={{ background: "rgba(255,255,255,0.92)", color: "#5a6a95", boxShadow: "0 2px 8px rgba(0,0,0,0.12)" }}>←</button>
        <div className="flex-1" />
        {/* Re-show the teaching for this level (play phase only). */}
        {taught && !isDone && (
          <button
            className="shrink-0 h-10 rounded-full flex items-center justify-center gap-1.5 px-3 text-[13px] font-extrabold transition pointer-events-auto"
            onClick={() => { rjSound.tap(0); setTaught(false); }}
            aria-label="Show the lesson again" title="Show the lesson again"
            style={{ background: "rgba(255,255,255,0.92)", color: teach.tint, boxShadow: "0 2px 8px rgba(0,0,0,0.12)" }}
          >
            💡 Teach
          </button>
        )}
        <button className={navBtn} onClick={onNext} disabled={stepIndex >= stepCount - 1} aria-label="Next level" title="Next level" style={{ background: "rgba(255,255,255,0.92)", color: "#5a6a95", boxShadow: "0 2px 8px rgba(0,0,0,0.12)" }}>→</button>
        <button
          className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-[17px] transition pointer-events-auto"
          onClick={() => { const m = !muted; rjSound.setMuted(m); setMuted(m); }}
          aria-label={muted ? "Turn sound on" : "Turn sound off"} title={muted ? "Sound off" : "Sound on"}
          style={{ background: "rgba(255,255,255,0.92)", color: "#5a6a95", boxShadow: "0 2px 8px rgba(0,0,0,0.12)" }}
        >
          {muted ? "🔇" : "🔊"}
        </button>
      </div>

      {/* TEACH CARD — full-cover overlay: the teacher's surface, shown BEFORE the
       *  child plays. (The win screen is the shared LevelCompleteSplash, which
       *  names the concept via its conceptLine prop.) */}
      {!taught && <TeachCard card={teach} onStart={() => { rjSound.tap(0); setTaught(true); }} />}
    </div>
  );
}


// ── Teach card: the teacher's surface. One concept, one analogy, one action,
//  shown full-screen before the child plays the level. ──
function TeachCard({ card, onStart }: { card: TeachCard; onStart: () => void }) {
  // ── World cohesion: each level's accent tint opens the very scene the child is
  //    about to enter, so the card is a storybook cover of that world. `sky` is an
  //    OPAQUE fallback so a missing .webp can never reveal the play scene behind.
  const SCENES: Record<string, { bg: string; sky: string; sun: string }> = {
    "#f59e0b": { bg: "morning", sky: "#bfe8ff", sun: "#ffe27a" }, // events
    "#2563eb": { bg: "meadow", sky: "#c8ecff", sun: "#fff0a6" }, // in order
    "#0891b2": { bg: "dusk", sky: "#e3b9cd", sun: "#ffd9a0" }, // make a path
    "#7c3aed": { bg: "hill", sky: "#cbc6f2", sun: "#ffe27a" }, // loops
    "#db2777": { bg: "party", sky: "#ffc4ea", sun: "#fff0a6" }, // recap
  };
  const tint = card.tint || "#2563eb";
  const scene = SCENES[tint.toLowerCase()] ?? SCENES["#2563eb"];
  const bgUrl = `/robo/junior/bg/${scene.bg}.webp`;
  const ROUND = 'ui-rounded, "SF Pro Rounded", "Baloo 2", "Nunito", "Segoe UI", system-ui, -apple-system, sans-serif';
  const bw = "clamp(3px,0.6vmin,6px)"; // chunky comic outline weight

  // ── The STAR performs itself: split card.line into words that pop in one-by-one
  //    (left→right, modelling "in order"), and any ALL-CAPS word auto-becomes a loud
  //    tilted colored sticker a non-reader can spot, wobbling forever.
  const words = card.line.split(/\s+/).filter(Boolean);
  const isKey = (w: string) => {
    const m = w.replace(/[^A-Za-z]/g, "");
    return m.length >= 2 && m === m.toUpperCase();
  };

  // rising "idea motes" — the concept bubbling up, laced with sparkle magic
  const motes = [
    { c: card.icon, l: "13%", s: "clamp(20px,3.4vmin,34px)", d: "6.6s", delay: "0s" },
    { c: "✨", l: "30%", s: "clamp(15px,2.6vmin,26px)", d: "5.4s", delay: "0.7s" },
    { c: card.icon, l: "68%", s: "clamp(21px,3.6vmin,36px)", d: "7.2s", delay: "1.4s" },
    { c: "✨", l: "84%", s: "clamp(15px,2.5vmin,24px)", d: "6.0s", delay: "2.3s" },
    { c: card.icon, l: "50%", s: "clamp(15px,2.5vmin,25px)", d: "8.2s", delay: "3.2s" },
  ];
  const twinkles = [
    { l: "22%", t: "20%", d: "2.4s", delay: "0s" },
    { l: "74%", t: "16%", d: "3.1s", delay: ".7s" },
    { l: "46%", t: "11%", d: "2.7s", delay: "1.4s" },
    { l: "12%", t: "40%", d: "3.3s", delay: ".4s" },
    { l: "88%", t: "44%", d: "2.9s", delay: "1.1s" },
  ];
  const clouds = [
    { t: "13%", l: "7%", w: 19, dur: "17s", delay: "0s", o: 0.92 },
    { t: "9%", l: "70%", w: 15, dur: "22s", delay: "1.4s", o: 0.8 },
    { t: "24%", l: "42%", w: 12, dur: "25s", delay: "0.7s", o: 0.7 },
  ];
  const chevs = [0, 0.16, 0.32];

  const css = `
.tc-root, .tc-root * { box-sizing: border-box; }
.tc-cta { transition: transform .1s cubic-bezier(.34,1.6,.5,1), box-shadow .1s ease; -webkit-tap-highlight-color: transparent; }
.tc-cta:hover { filter: brightness(1.05); }
.tc-cta:active { transform: translateY(7px) scale(.98); box-shadow: 0 2px 0 rgba(0,0,0,.28), 0 6px 12px rgba(0,0,0,.28); }
.tc-cta:focus-visible { outline: 4px solid #fff; outline-offset: 3px; }
@keyframes tc-scene { 0%,100% { transform: scale(1.07) translateY(0); } 50% { transform: scale(1.07) translateY(-6px); } }
@keyframes tc-spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }
@keyframes tc-sun-pulse { 0%,100% { transform: scale(1); opacity: .85; } 50% { transform: scale(1.08); opacity: 1; } }
@keyframes tc-cloud { 0% { transform: translateX(0); } 100% { transform: translateX(26px); } }
@keyframes tc-rise { 0% { transform: translateY(12px) scale(.5); opacity: 0; } 18% { opacity: .85; } 100% { transform: translateY(-92px) scale(1.12); opacity: 0; } }
@keyframes tc-twinkle { 0%,100% { transform: scale(.5); opacity: .12; } 50% { transform: scale(1); opacity: 1; } }
@keyframes tc-pop { 0% { transform: scale(.7); opacity: 0; } 62% { transform: scale(1.04); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
@keyframes tc-chip { 0% { transform: translateX(-50%) rotate(-3deg) scale(0); opacity: 0; } 70% { transform: translateX(-50%) rotate(-3deg) scale(1.14); opacity: 1; } 100% { transform: translateX(-50%) rotate(-3deg) scale(1); opacity: 1; } }
@keyframes tc-word { 0% { transform: translateY(14px) scale(.4); opacity: 0; } 60% { transform: translateY(0) scale(1.14); opacity: 1; } 100% { transform: translateY(0) scale(1); opacity: 1; } }
@keyframes tc-wobA { 0%,100% { transform: rotate(-3.4deg); } 50% { transform: rotate(3.4deg); } }
@keyframes tc-wobB { 0%,100% { transform: rotate(3.4deg); } 50% { transform: rotate(-3.4deg); } }
@keyframes tc-robo { from { background-position-x: 0%; } to { background-position-x: 133.3333%; } }
@keyframes tc-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
@keyframes tc-shadow { 0%,100% { transform: translateX(-50%) scaleX(1); opacity: .26; } 50% { transform: translateX(-50%) scaleX(.8); opacity: .15; } }
@keyframes tc-float { 0%,100% { transform: translateY(0) rotate(-7deg); } 50% { transform: translateY(-9px) rotate(7deg); } }
@keyframes tc-chev { 0%,100% { opacity: .25; transform: translateX(-4px); } 50% { opacity: 1; transform: translateX(5px); } }
@keyframes tc-cta { 0%,100% { transform: scale(1); } 50% { transform: scale(1.045); } }
@keyframes tc-shine { 0% { transform: translateX(-130%); } 55%,100% { transform: translateX(130%); } }
@keyframes tc-sway { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg); } }
`;

  return (
    <div
      className="absolute inset-0 z-40 select-none tc-root"
      style={{ overflow: "hidden", backgroundColor: scene.sky, fontFamily: ROUND, WebkitTextSizeAdjust: "100%" }}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />

      {/* L0 — painterly scene backdrop (breathing parallax) */}
      <div
        aria-hidden
        style={{
          position: "absolute", inset: 0, backgroundColor: scene.sky,
          backgroundImage: `url(${bgUrl})`, backgroundSize: "cover", backgroundPosition: "center 64%",
          transformOrigin: "center", animation: "tc-scene 12s ease-in-out infinite",
        }}
      />

      {/* L1 — warm wash + cozy vignette for storybook depth */}
      <div
        aria-hidden
        style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: `radial-gradient(92% 56% at 50% 4%, ${scene.sun}66, transparent 60%), radial-gradient(120% 92% at 50% 36%, transparent 44%, ${tint}30 100%), linear-gradient(180deg, transparent 54%, rgba(0,0,0,0.16) 100%)`,
        }}
      />

      {/* L2 — sky ambience: pulsing sun w/ slow rays + drifting clouds + twinkles */}
      <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "1%", left: "50%", transform: "translateX(-50%)", width: "clamp(120px,20vmin,220px)", height: "clamp(120px,20vmin,220px)", borderRadius: "50%", overflow: "hidden", opacity: 0.9 }}>
          <div style={{ position: "absolute", inset: "-30%", background: `repeating-conic-gradient(from 0deg, ${scene.sun}88 0deg 5deg, transparent 5deg 20deg)`, opacity: 0.4, animation: "tc-spin 60s linear infinite" }} />
          <div style={{ position: "absolute", inset: "26%", borderRadius: "50%", background: `radial-gradient(circle, #fff 0%, ${scene.sun} 46%, ${scene.sun}00 72%)`, animation: "tc-sun-pulse 4s ease-in-out infinite" }} />
        </div>
        {clouds.map((c, i) => (
          <div key={`cl${i}`} style={{ position: "absolute", top: c.t, left: c.l, width: `${c.w}vmin`, height: `${c.w * 0.36}vmin`, background: "#fff", opacity: c.o, borderRadius: 999, boxShadow: `${c.w * 0.28}vmin ${c.w * 0.05}vmin 0 -${c.w * 0.03}vmin #fff, -${c.w * 0.26}vmin ${c.w * 0.05}vmin 0 -${c.w * 0.02}vmin #fff`, animation: `tc-cloud ${c.dur} ease-in-out ${c.delay} infinite alternate` }} />
        ))}
        {twinkles.map((s, i) => (
          <div key={`tw${i}`} style={{ position: "absolute", top: s.t, left: s.l, width: 8, height: 8, borderRadius: "50%", background: "#fff", boxShadow: "0 0 8px #fff", animation: `tc-twinkle ${s.d} ease-in-out ${s.delay} infinite` }} />
        ))}
      </div>

      {/* L3 — the hosted lesson: SPEECH BUBBLE (star) → tail → Robo + chevrons + CTA */}
      <div
        style={{
          position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", gap: "clamp(14px,3vh,32px)",
          padding: "clamp(70px,9vh,104px) clamp(14px,3vw,44px) clamp(16px,3vh,40px)",
        }}
      >
        {/* ===== SPEECH BUBBLE — card.line is the unmistakable star ===== */}
        <div
          style={{
            position: "relative", width: "min(760px,94vw)",
            background: "linear-gradient(180deg,#FFFEF8 0%,#FFF4DE 100%)",
            border: `${bw} solid ${tint}`, borderRadius: "clamp(24px,4vmin,40px)",
            boxShadow: `0 24px 54px rgba(0,0,0,0.28), 0 0 0 clamp(4px,0.8vmin,7px) #fff`,
            padding: "clamp(24px,3.4vh,40px) clamp(20px,3.4vw,44px) clamp(18px,2.8vh,32px)",
            display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
            gap: "clamp(7px,1.5vh,15px)", animation: "tc-pop .6s cubic-bezier(.2,1.35,.4,1) both",
          }}
        >
          {/* concept sticker chip — pinned centered on the top edge (clear of nav) */}
          <div
            style={{
              position: "absolute", top: "clamp(-16px,-2.6vmin,-12px)", left: "50%",
              display: "inline-flex", alignItems: "center", gap: 7, background: tint, color: "#fff",
              fontWeight: 900, letterSpacing: 0.4, textTransform: "uppercase", fontSize: "clamp(12px,1.95vmin,17px)",
              padding: "clamp(6px,1.1vmin,9px) clamp(13px,2vmin,19px)", borderRadius: 999,
              border: "clamp(2px,0.4vmin,3px) solid #fff", boxShadow: `0 8px 18px ${tint}66`, whiteSpace: "nowrap",
              transformOrigin: "top center", animation: "tc-chip .55s cubic-bezier(.2,1.3,.4,1) .2s both",
            }}
          >
            <span aria-hidden style={{ fontSize: "1.2em" }}>{card.icon}</span>{card.chip}
          </div>

          {/* tiny concept kicker (for the watching parent) */}
          <div style={{ marginTop: "clamp(4px,0.9vh,10px)", color: tint, fontWeight: 800, fontSize: "clamp(11px,1.7vmin,15px)", letterSpacing: 0.7, textTransform: "uppercase", opacity: 0.82 }}>
            {card.concept}
          </div>

          {/* THE BIG IDEA — words build in order; ALL-CAPS words shout as stickers */}
          <div style={{ color: "#26324a", fontWeight: 900, fontSize: "clamp(24px, 5vmin, 50px)", lineHeight: 1.16, letterSpacing: "-0.01em", textWrap: "balance", maxWidth: "20ch" }}>
            {words.map((w, i) => {
              const delay = 0.18 + i * 0.06;
              const key = isKey(w);
              return (
                <span
                  key={i}
                  style={{ display: "inline-block", verticalAlign: "middle", marginRight: "0.26em", animation: `tc-word .5s cubic-bezier(.2,1.5,.35,1) ${delay.toFixed(2)}s both` }}
                >
                  {key ? (
                    <span
                      style={{
                        display: "inline-block", background: tint, color: "#fff", borderRadius: "0.24em",
                        padding: "0.02em 0.26em", boxShadow: "0 3px 0 rgba(0,0,0,.2), 0 5px 9px rgba(0,0,0,.22)",
                        whiteSpace: "nowrap", animation: `${i % 2 ? "tc-wobB" : "tc-wobA"} 2.6s ease-in-out ${(delay + 0.55).toFixed(2)}s infinite`,
                      }}
                    >
                      {w}
                    </span>
                  ) : (
                    w
                  )}
                </span>
              );
            })}
          </div>

          {/* the real-life analogy — the thing that makes it click */}
          <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#fff", color: "#6b4e2e", fontWeight: 800, fontSize: "clamp(14px,2.4vmin,23px)", lineHeight: 1.2, padding: "clamp(8px,1.4vh,14px) clamp(14px,2.4vmin,24px)", borderRadius: 16, boxShadow: `inset 0 0 0 2px ${tint}22, 0 6px 16px rgba(120,80,20,0.12)`, maxWidth: "30ch" }}>
            {card.analogy}
          </div>

          {/* reflect — a tiny wonder-prompt for the teacher to voice as Robo */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: tint, fontWeight: 700, fontStyle: "italic", fontSize: "clamp(11px,1.7vmin,15px)", opacity: 0.9, maxWidth: "34ch" }}>
            <span aria-hidden style={{ fontStyle: "normal" }}>🤔</span>{card.reflect}
          </div>

          {/* speech tail — points DOWN at Robo: he is saying this to the child */}
          <div
            aria-hidden
            style={{
              position: "absolute", left: "26%", bottom: "clamp(-20px,-3.4vmin,-14px)",
              width: "clamp(22px,4vmin,38px)", height: "clamp(22px,4vmin,38px)",
              transform: "translateX(-50%) rotate(45deg)", background: "#FFF4DE",
              borderRight: `${bw} solid ${tint}`, borderBottom: `${bw} solid ${tint}`, borderBottomRightRadius: 6,
            }}
          />
        </div>

        {/* ===== ACTION ROW — Robo (host) ›› chevrons ›› glowing PLAY ===== */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: "clamp(8px,2.2vw,26px)", flexWrap: "wrap", maxWidth: "94vw" }}>
          {/* Robo — alive: verified idle walk-cycle (row 3 / y 50%) + bob, holding the
              concept icon up, planted on a soft shadow with little flowers */}
          <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span aria-hidden style={{ position: "absolute", left: "-14%", bottom: "2%", fontSize: "clamp(16px,3vmin,30px)", transformOrigin: "50% 100%", animation: "tc-sway 3.2s ease-in-out infinite" }}>🌷</span>
            <span aria-hidden style={{ position: "absolute", right: "-14%", bottom: "4%", fontSize: "clamp(14px,2.6vmin,26px)", transformOrigin: "50% 100%", animation: "tc-sway 3.6s ease-in-out .4s infinite" }}>🌼</span>
            <div style={{ position: "relative", animation: "tc-bob 2.8s ease-in-out infinite" }}>
              <div
                aria-hidden
                style={{
                  width: "clamp(88px,15vmin,168px)", height: "clamp(88px,15vmin,168px)",
                  backgroundImage: "url(/robo/junior/robo-sheet.png)", backgroundSize: "400% 700%",
                  backgroundPositionY: "50%", // VERIFIED filled idle row (StoryScene.tsx)
                  backgroundRepeat: "no-repeat", imageRendering: "pixelated",
                  filter: "drop-shadow(0 10px 9px rgba(0,0,0,0.28))", animation: "tc-robo .9s steps(4) infinite",
                }}
              />
              {/* the concept, held up in Robo's hand — reinforces it for a non-reader */}
              <div
                aria-hidden
                style={{
                  position: "absolute", top: "-8%", right: "-16%", width: "clamp(38px,7vmin,64px)", height: "clamp(38px,7vmin,64px)",
                  borderRadius: "50%", background: "#fff", border: `clamp(2px,0.5vmin,4px) solid ${tint}`, display: "grid", placeItems: "center",
                  fontSize: "clamp(20px,3.8vmin,36px)", boxShadow: `0 8px 20px ${tint}55`, animation: "tc-float 3s ease-in-out infinite",
                }}
              >
                {card.icon}
              </div>
            </div>
            <div aria-hidden style={{ position: "relative", left: "50%", marginTop: "-6px", width: "clamp(60px,10vmin,110px)", height: "clamp(10px,1.6vmin,16px)", borderRadius: "50%", background: "radial-gradient(closest-side, rgba(0,0,0,0.26), rgba(0,0,0,0) 78%)", animation: "tc-shadow 2.8s ease-in-out infinite" }} />
          </div>

          {/* marching chevrons — a wordless arrow leading the eye to PLAY */}
          <div aria-hidden style={{ alignSelf: "center", display: "flex", alignItems: "center", gap: 1, fontSize: "clamp(22px,4vmin,38px)", fontWeight: 900, color: "#fff", textShadow: `0 2px 0 rgba(0,0,0,.18), 0 0 10px ${tint}` }}>
            {chevs.map((d, i) => (
              <span key={i} style={{ animation: `tc-chev 1s ease-in-out ${d}s infinite` }}>›</span>
            ))}
          </div>

          {/* CTA — chunky 3D squish button; calls onStart to advance to play */}
          <button
            type="button"
            onClick={onStart}
            className="tc-cta"
            style={{
              alignSelf: "center", position: "relative", overflow: "hidden", display: "inline-flex", alignItems: "center", gap: 10,
              background: `linear-gradient(180deg, ${tint} 0%, ${tint}cc 100%)`, color: "#fff", fontFamily: "inherit", fontWeight: 900,
              fontSize: "clamp(18px,3vmin,29px)", padding: "clamp(13px,2vh,19px) clamp(26px,4.4vmin,46px)", borderRadius: 999,
              border: "clamp(3px,0.6vmin,5px) solid #fff", boxShadow: `0 8px 0 rgba(0,0,0,.26), 0 16px 30px ${tint}70`,
              cursor: "pointer", whiteSpace: "nowrap", pointerEvents: "auto", animation: "tc-cta 2.2s ease-in-out infinite",
            }}
          >
            <span style={{ position: "relative", zIndex: 1 }}>{card.cta}</span>
            <span aria-hidden style={{ position: "relative", zIndex: 1, fontSize: "0.86em" }}>▶</span>
            <span aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(105deg, transparent 34%, rgba(255,255,255,0.5) 50%, transparent 66%)", transform: "translateX(-130%)", animation: "tc-shine 3.4s ease-in-out infinite" }} />
          </button>
        </div>
      </div>

      {/* L4 — floating idea-motes above everything (never block the button) */}
      <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        {motes.map((f, i) => (
          <span key={i} style={{ position: "absolute", left: f.l, bottom: "12%", fontSize: f.s, opacity: 0, filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.18))", animation: `tc-rise ${f.d} ease-in-out ${f.delay} infinite` }}>
            {f.c}
          </span>
        ))}
      </div>
    </div>
  );
}
