import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * Sink stage — the L4 EVENTS lesson ("Dodge the Drips"). A slippery sink seen
 * side-on: Tiny walks left → right to the exit 🚪 under a `when green flag →
 * walk` program, but drips 💧 fall onto certain tiles. Stepping onto a dripping
 * tile SPLASHES Tiny — unless he's mid-dodge.
 *
 * The kid wires `when tapped → hop aside` and TAPS Tiny at the right moment to
 * dodge (react at the right moment — the whole point of events). A tap fires
 * the registered handler (onTap), which lands here as `dodge()` and opens a
 * short safe window.
 *
 * Lifecycle note (same as ToyRoomStage): completion reads getResult() at
 * program END, so the WIN (reaching the exit) must happen while the flag-body
 * walk runs — which it does. The tap-dodge just has to fire mid-walk.
 */
export type SinkConfig = {
  /** Lane length in tiles. Tiny starts at 0, exit at length-1. */
  length: number;
  /** Tiles (x) that have a falling drip — stepping on one un-dodged = splash. */
  drips: number[];
  /** How long a tap keeps Tiny safe (ms). Default 900. */
  dodgeWindowMs?: number;
  robotEmoji?: string;
  dripEmoji?: string;
  exitEmoji?: string;
  /** Real-art sprites (all graceful, emoji/CSS fallbacks): `robot` (Tiny),
   *  `faucet` (the leaky tap), `drip` (falling drop), `exit` (the goal),
   *  `ledge` (counter tile the lane repeats), `wall` (backdrop tile),
   *  `pipe` (horizontal pipe the faucet feeds — runs along the top; `leak`
   *  joints sit on it above each drip tile so every drop visibly comes FROM
   *  somewhere), `dressing` (sink clutter on the counter, behind the lane). */
  assets?: {
    robot?: string; faucet?: string; drip?: string; exit?: string;
    ledge?: string; wall?: string; pipe?: string; leak?: string;
    cabinet?: string; dressing?: string[];
  };
};

const STEP_MS = 600;
// Anti-mash: after a dodge window closes, taps are ignored for this long, so
// a kid can't hold the safe window open by tapping fast — timing has to matter.
const DODGE_COOLDOWN_MS = 250;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Props = {
  config: SinkConfig;
  /** Called when the kid taps Tiny — the panel routes it to run.tap(). */
  onToyTap?: (spriteId: string) => void;
};

export const SinkStage = forwardRef<MazeStageRef, Props>(function SinkStage({ config, onToyTap }, ref) {
  const length = Math.max(2, config.length);
  const lastX = length - 1;
  const drips = useMemo(() => new Set(config.drips ?? []), [config.drips]);
  const dodgeWindowMs = config.dodgeWindowMs ?? 900;
  const robotEmoji = config.robotEmoji ?? "🐭";
  const dripEmoji = config.dripEmoji ?? "💧";
  const exitEmoji = config.exitEmoji ?? "🚪";

  const posRef = useRef(0);
  const splashedRef = useRef(false);
  const wonRef = useRef(false);
  const dodgingRef = useRef(false);
  const cooldownRef = useRef(false);
  const dodgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cooldownTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pos, setPos] = useState(0);
  const [splashed, setSplashed] = useState(false);
  const [won, setWon] = useState(false);
  const [dodging, setDodging] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [dodged, setDodged] = useState(0); // how many drips successfully hopped
  const [flash, setFlash] = useState<"none" | "bonk" | "splash">("none");

  const clearDodge = () => {
    if (dodgeTimer.current) { clearTimeout(dodgeTimer.current); dodgeTimer.current = null; }
    if (cooldownTimer.current) { clearTimeout(cooldownTimer.current); cooldownTimer.current = null; }
    cooldownRef.current = false;
  };

  const handlers: StageHandlers = useMemo(() => ({
    move: async (direction) => {
      if (splashedRef.current || wonRef.current) return;
      if (direction !== "right") { setFlash("bonk"); await sleep(STEP_MS); setFlash("none"); return; }
      const nx = posRef.current + 1;
      if (nx > lastX) { setFlash("bonk"); await sleep(STEP_MS); setFlash("none"); return; }
      // Stepping onto a dripping tile while NOT mid-dodge = splash.
      if (drips.has(nx) && !dodgingRef.current) {
        splashedRef.current = true;
        setSplashed(true);
        setFlash("splash");
        await sleep(STEP_MS);
        return;
      }
      // Passed a drip tile WHILE dodging = a clean hop → tick the counter.
      if (drips.has(nx)) setDodged((d) => d + 1);
      posRef.current = nx;
      setPos(nx);
      if (nx === lastX) { wonRef.current = true; setWon(true); }
      await sleep(STEP_MS);
    },
    // Fired from inside `when tapped → hop aside`. Opens ONE fixed safe window.
    // A tap while already dodging (or in the post-dodge cooldown) does nothing —
    // you can't hold the window open by mashing; a single well-timed tap dodges
    // one drip, then you must tap again for the next.
    dodge: async () => {
      if (dodgingRef.current || cooldownRef.current) { await sleep(120); return; }
      dodgingRef.current = true;
      setDodging(true);
      if (dodgeTimer.current) clearTimeout(dodgeTimer.current);
      dodgeTimer.current = setTimeout(() => {
        dodgingRef.current = false;
        setDodging(false);
        cooldownRef.current = true;
        cooldownTimer.current = setTimeout(() => { cooldownRef.current = false; }, DODGE_COOLDOWN_MS);
      }, dodgeWindowMs);
      await sleep(220);
    },
    isSolved: () => wonRef.current,
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    showAnswerButtons: async () => false,
    bumpScore: () => {},
    resetScore: () => {},
    celebrate: async () => {},
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [drips, lastX, dodgeWindowMs]);

  useImperativeHandle(ref, () => ({
    handlers,
    reset() {
      clearDodge();
      posRef.current = 0; splashedRef.current = false; wonRef.current = false; dodgingRef.current = false;
      setPos(0); setSplashed(false); setWon(false); setDodging(false); setFlash("none"); setDodged(0); setTapped(false);
    },
    getResult() { return splashedRef.current ? "lose" : wonRef.current ? "win" : "running"; },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [handlers]);

  // The walk lane leaves a margin on the left — that zone belongs to the
  // faucet, so the tap never overlaps tile 0, Tiny, or the grid.
  const LANE_L = 13;
  const laneW = 100 - LANE_L;
  const xPct = (x: number) => LANE_L + ((x + 0.5) / length) * laneW;
  const onTapTiny = () => { setTapped(true); onToyTap?.("TINY"); };
  // A drip is the very next tile and Tiny isn't hopping yet → prompt the tap,
  // so the kid always knows WHEN to tap (timing is guided, not guessed).
  const dripAhead = !won && !splashed && !dodging && drips.has(pos + 1);

  const A = config.assets;
  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: "linear-gradient(180deg,#bfe3f2 0%,#a7d4ea 50%,#8fc3dd 100%)", containerType: "size" }}>
      {/* kitchen-wall tile backdrop above the counter */}
      {A?.wall && (
        <div
          aria-hidden
          className="absolute inset-x-0 top-0"
          style={{ height: "56%", backgroundImage: `url(${A.wall})`, backgroundSize: "11cqmin 11cqmin", imageRendering: "pixelated", opacity: 0.9 }}
        />
      )}
      {/* the leaky supply pipe on the wall — the water's SOURCE. It runs from
       *  the faucet's column across the wall, LOW enough to read as attached
       *  plumbing (just above Tiny's headroom); a leak clamp sits on it above
       *  every drip tile, so each drop visibly forms at a crack. */}
      {A?.pipe && (
        <div
          aria-hidden
          className="absolute"
          style={{ left: "5%", right: 0, bottom: "56%", height: "5.5cqmin", backgroundImage: `url(${A.pipe})`, backgroundSize: "auto 100%", backgroundRepeat: "repeat-x", imageRendering: "pixelated", filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.22))" }}
        />
      )}
      {/* vertical riser joining the faucet column to the pipe */}
      {A?.pipe && A?.faucet && (
        <div aria-hidden className="absolute" style={{ left: "5%", bottom: "44%", width: "2.4cqmin", height: "13%", background: "linear-gradient(90deg,#8d949e 0%,#e8ecf1 45%,#aab2bc 100%)", borderLeft: "1.5px solid #161018", borderRight: "1.5px solid #161018" }} />
      )}
      {A?.leak && [...drips].map((x) => (
        <div
          key={`leak${x}`}
          aria-hidden
          className="absolute"
          style={{ left: `${xPct(x)}%`, bottom: "50.5%", transform: "translateX(-50%)", width: "9cqmin", height: "11cqmin", backgroundImage: `url(${A.leak})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center top", imageRendering: "pixelated", zIndex: 1 }}
        />
      ))}
      {/* the tap — STANDING on the counter in its own left zone (the walk
       *  lane starts at LANE_L, so the faucet never overlaps Tiny or a tile) */}
      <div className="absolute" style={{ left: "0%", bottom: "43.5%", width: `${LANE_L}%`, ...(A?.faucet ? { height: "17cqmin", backgroundImage: `url(${A.faucet})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center bottom", imageRendering: "pixelated", filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.25))" } : { fontSize: "clamp(20px,7cqh,34px)" }) }}>
        {A?.faucet ? null : "🚰"}
      </div>

      {/* Dodged counter — the measure: how many drips your rule hopped, like the
       *  maze's cheese counter. Only shows when there are drips to dodge. */}
      {drips.size > 0 && (
        <div className="absolute z-30 flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-extrabold" style={{ right: "5%", top: "5%", background: "rgba(255,255,255,0.92)", color: "#2f6fb3", boxShadow: "0 2px 6px rgba(0,0,0,0.15)" }}>
          {A?.drip ? (
            <span aria-hidden className="inline-block" style={{ width: 14, height: 14, backgroundImage: `url(${A.drip})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", imageRendering: "pixelated" }} />
          ) : (
            <span aria-hidden>{dripEmoji}</span>
          )}
          <span className="tabular-nums">Dodged {dodged}/{drips.size}</span>
        </div>
      )}

      {/* "tap!" cue floating over Tiny when a drip is one step ahead */}
      {dripAhead && (
        <div aria-hidden className="absolute z-20 flex flex-col items-center" style={{ left: `${xPct(pos)}%`, bottom: "50%", transform: "translateX(-50%)", animation: "maze-part-pulse 0.7s ease-in-out infinite" }}>
          <span style={{ fontSize: "clamp(16px,5cqh,24px)" }}>👆</span>
          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold" style={{ background: "#ff9f43", color: "#fff" }}>tap!</span>
        </div>
      )}

      {/* Sink floor band — counter tile when art is on, gradient otherwise */}
      <div
        className="absolute inset-x-0"
        style={{
          bottom: "20%", height: "24%",
          ...(A?.ledge
            ? { backgroundImage: `url(${A.ledge})`, backgroundSize: "auto 100%", backgroundRepeat: "repeat-x", imageRendering: "pixelated" }
            : { background: "linear-gradient(180deg,#dfeef5,#c3dde8)", borderTop: "3px solid #ffffff" }),
        }}
      />
      {/* the wooden cabinet under the counter — a kitchen counter stands on
       *  cupboards, it doesn't float over water */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0"
        style={{
          height: "20%",
          ...(A?.cabinet
            ? { backgroundImage: `url(${A.cabinet})`, backgroundSize: "13cqmin 13cqmin", imageRendering: "pixelated" }
            : { background: "linear-gradient(180deg,#8a5a34,#6f4526)" }),
        }}
      >
        <div className="absolute inset-x-0 top-0" style={{ height: 4, background: "rgba(40,24,12,0.5)" }} />
      </div>
      {/* Tile grid on the walk lane — SAME language as the maze lessons: thin
       *  dark dashed internal lines on contiguous cells (no gaps, no rounded
       *  boxes). Drip tiles wash blue, the exit washes gold. */}
      {Array.from({ length }, (_, x) => {
        const isDrip = drips.has(x);
        const isExit = x === lastX;
        return (
          <div
            key={`tile${x}`}
            aria-hidden
            className="absolute"
            style={{
              left: `${LANE_L + (x * laneW) / length}%`, bottom: "20%",
              width: `${laneW / length}%`, height: "24%",
              borderRight: x < lastX ? "1.5px dashed rgba(13,11,20,0.5)" : "none",
              borderLeft: x === 0 ? "1.5px dashed rgba(13,11,20,0.5)" : "none",
              background: isDrip ? "rgba(56,132,222,0.16)" : isExit ? "rgba(240,180,40,0.16)" : "transparent",
            }}
          />
        );
      })}
      {/* wet marks on the drip tiles so the danger reads on the counter too */}
      {[...drips].map((x) => (
        <div key={`w${x}`} aria-hidden className="absolute" style={{ left: `${xPct(x)}%`, bottom: "40%", transform: "translateX(-50%)", width: "7cqmin", height: "2.2cqmin", borderRadius: "50%", background: "rgba(64,140,210,0.38)" }} />
      ))}

      {/* sink clutter on the counter, behind the walk lane */}
      {(A?.dressing ?? []).slice(0, 2).map((img, i) => (
        <div
          key={`d${i}`}
          aria-hidden
          className="absolute"
          style={{
            left: i === 0 ? "14%" : "80%",
            bottom: "42%",
            width: "11cqmin", height: "11cqmin",
            backgroundImage: `url(${img})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center bottom",
            imageRendering: "pixelated", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.25))", opacity: 0.95,
          }}
        />
      ))}

      {/* Falling drips — they form at the leak clamps and fall to the counter */}
      {[...drips].map((x) => (
        <div key={x} className="absolute" style={{ left: `${xPct(x)}%`, bottom: "47%", transform: "translateX(-50%)", ...(A?.drip ? { width: "5cqmin", height: "5cqmin", backgroundImage: `url(${A.drip})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", imageRendering: "pixelated" } : { fontSize: "clamp(16px,5cqh,26px)" }), animation: "sink-drip 1.3s ease-in infinite", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.15))" }}>
          {A?.drip ? null : dripEmoji}
        </div>
      ))}

      {/* Exit door */}
      <div className="absolute flex items-center justify-center" style={{ left: `${xPct(lastX)}%`, bottom: "26%", transform: "translateX(-50%)", ...(A?.exit ? { width: "13cqmin", height: "13cqmin", backgroundImage: `url(${A.exit})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center bottom", imageRendering: "pixelated" } : { fontSize: "clamp(26px,9cqh,48px)" }), filter: won ? "drop-shadow(0 0 14px rgba(255,205,120,0.9))" : "drop-shadow(0 3px 6px rgba(0,0,0,0.35))" }}>
        {A?.exit ? null : exitEmoji}
      </div>

      {/* Tiny — tappable; hops up when dodging */}
      <button type="button" onClick={onTapTiny} aria-label="Tap Tiny to dodge" className="absolute" style={{ left: `${xPct(pos)}%`, bottom: dodging ? "42%" : "26%", transform: "translateX(-50%)", background: "transparent", border: "none", cursor: "pointer", padding: 4, transition: "left .3s ease, bottom .18s ease", filter: flash === "splash" ? "drop-shadow(0 0 10px rgba(56,132,222,0.95))" : "drop-shadow(0 3px 5px rgba(0,0,0,0.4))" }}>
        {config.assets?.robot ? (
          <img src={config.assets.robot} alt="" style={{ width: "clamp(26px,8cqh,46px)", height: "clamp(26px,8cqh,46px)", objectFit: "contain" }} />
        ) : (
          <span style={{ fontSize: "clamp(26px,8cqh,46px)", lineHeight: 1 }}>{robotEmoji}</span>
        )}
        {!tapped && (
          <span aria-hidden className="absolute inset-0" style={{ borderRadius: "50%", boxShadow: "0 0 0 3px rgba(255,255,255,0.7)", animation: "maze-part-pulse 1.4s ease-in-out infinite" }} />
        )}
      </button>

      {splashed && (
        <div className="absolute inset-0 z-40 flex items-center justify-center animate-fade-in" style={{ background: "rgba(56,132,222,0.22)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold" style={{ background: "rgba(255,255,255,0.94)", color: "#2f6fb3" }}>Splash! 💦 Tap Reset and try again</div>
        </div>
      )}
      {won && (
        <div className="absolute z-30" style={{ left: "50%", top: "10%", transform: "translateX(-50%)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold animate-fab-pop" style={{ background: "rgba(255,255,255,0.94)", color: "#2f6fb3" }}>Across the sink! 🎉</div>
        </div>
      )}
    </div>
  );
});
