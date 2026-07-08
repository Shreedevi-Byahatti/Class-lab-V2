import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playLaunchSfx, playAsteroidWhoosh } from "@/lib/sfx";

/**
 * Cockpit-view stage — first-person from inside Robo's rocket. Starfield
 * scrolls past the window; asteroids drift in from the right; the kid
 * programs the rocket to dodge them (and eventually to navigate to the
 * home planet).
 *
 * For v1 (this commit) the stage is mountable, takes a config, renders the
 * cockpit + scrolling starfield + a destination planet glowing at the right
 * edge, and exposes a stub StageRef. Real dodge mechanics + asteroid
 * collision land in Phase 3 alongside the new movement primitives.
 */

export type CockpitConfig = {
  /** Emoji shown as the destination at the right edge — e.g. "🪐" for home,
   *  "🌍" for Earth, "⭐" for a waystation. Defaults to "🪐". */
  destinationEmoji?: string;
  /** Label drawn under the destination — e.g. "HOME". */
  destinationLabel?: string;
  /** Number of asteroids drifting across the screen at any time. Defaults
   *  to 4 — enough to feel active without obstructing the kid's view. */
  asteroidCount?: number;
  /** Speed multiplier for the starfield / asteroid scroll. 1 = default. */
  speed?: number;
  /** Hint text shown in the bottom-left of the cockpit. */
  goalHint?: string;
  /** How many moves (lane shifts) the kid needs to "dodge" before the
   *  rocket launches and the level counts as a win. Defaults to 4 —
   *  enough to feel like a sequence, short enough not to bore. */
  movesToWin?: number;
};

export const CockpitStage = forwardRef<
  MazeStageRef,
  { config: CockpitConfig; solved?: boolean }
>(function CockpitStage({ config, solved = false }, ref) {
  const destinationEmoji = config.destinationEmoji ?? "🪐";
  const destinationLabel = config.destinationLabel ?? "HOME";
  const asteroidCount = config.asteroidCount ?? 4;
  const speed = config.speed ?? 1;
  const movesToWin = config.movesToWin ?? 4;

  // Stable seed for asteroid starting positions/sizes so they don't
  // reshuffle every render and feel like a real environment.
  const asteroids = useMemo(
    () =>
      Array.from({ length: asteroidCount }).map((_, i) => {
        const h = ((i * 73856093) ^ ((i + 1) * 19349663)) & 0xffff;
        return {
          id: i,
          startLeft: 110 + (h % 80),
          top: 15 + ((h >> 4) % 70),
          size: 22 + ((h >> 8) % 32),
          duration: 9 + ((h >> 12) % 5),
          delay: (i / asteroidCount) * 6,
          glyph: ["☄️", "🌑", "🪨", "💫"][i % 4],
        };
      }),
    [asteroidCount],
  );

  const [rocketLane, setRocketLane] = useState<"high" | "mid" | "low">("mid");
  // "flying" = normal cruising; "launching" = blasting off toward the
  // planet (final animation). Drives the rocket's right-edge translate.
  const [phase, setPhase] = useState<"flying" | "launching">("flying");
  const moveCountRef = useRef(0);
  const launchedRef = useRef(false);

  const handlers: StageHandlers = {
    // Reuse the path-stage `move` primitive. "up" / "down" shifts the
    // rocket between three lanes; left/right is a cosmetic asteroid-pass
    // whoosh. Each successful lane shift counts toward the launch
    // threshold — once the kid has moved enough times, the rocket
    // automatically launches toward the home planet and the level wins.
    move: async (direction: string) => {
      if (direction === "up") {
        setRocketLane((cur) =>
          cur === "low" ? "mid" : cur === "mid" ? "high" : "high",
        );
        playAsteroidWhoosh();
      } else if (direction === "down") {
        setRocketLane((cur) =>
          cur === "high" ? "mid" : cur === "mid" ? "low" : "low",
        );
        playAsteroidWhoosh();
      }
      moveCountRef.current += 1;
      // After enough lane-shifts the rocket has "dodged its way home" —
      // trigger the launch animation. Fires once per run.
      if (
        !launchedRef.current &&
        moveCountRef.current >= movesToWin
      ) {
        launchedRef.current = true;
        setPhase("launching");
        playLaunchSfx();
      }
      await sleep(500);
    },
    pathClear: async () => true,
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    showAnswerButtons: async () => false,
    bumpScore: () => {},
    resetScore: () => {},
    celebrate: async () => {},
  };

  useImperativeHandle(
    ref,
    () => ({
      handlers,
      reset() {
        setRocketLane("mid");
        setPhase("flying");
        moveCountRef.current = 0;
        launchedRef.current = false;
      },
      getResult() {
        // Win only if the kid moved enough to trigger launch. Otherwise
        // they need to stack more move blocks — reset asks for it.
        return launchedRef.current ? "win" : "lose";
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [movesToWin],
  );

  const laneTop = rocketLane === "high" ? "30%" : rocketLane === "low" ? "70%" : "50%";

  // Cross-browser frame sizing: largest 16/11 rectangle that fits the panel.
  // The cq form collapses to 0 on Safari/Firefox (size containment needs a
  // definite height); measure the content box in JS px. Mirror of the
  // WorkshopStage fix. (Not used by any live lesson yet — untested, mechanical.)
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [frameW, setFrameW] = useState(0);
  useLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    let raf = 0, tries = 0;
    const measure = (): boolean => {
      const cs = getComputedStyle(el);
      const W = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const H = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const w = Math.min(W, (H * 16) / 11);
      if (w > 0) { setFrameW(w); return true; }
      return false;
    };
    const tick = () => { if (!measure() && tries++ < 180) raf = requestAnimationFrame(tick); };
    tick();
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  return (
    <div
      ref={outerRef}
      className="h-full w-full flex items-center justify-center p-3 overflow-hidden"
      style={{ background: "var(--ctp-crust)", containerType: "size" }}
    >
      <div
        className="relative rounded-3xl overflow-hidden border-4 border-white shadow-2xl"
        style={{
          // Largest 16/11 rectangle that fits — measured in JS px (frameW); the
          // cq form is only a pre-measure fallback (collapses to 0 on Safari/FF).
          aspectRatio: "16 / 11",
          width: frameW > 0 ? `${frameW}px` : "min(100cqw, calc(100cqh * 16 / 11))",
          height: "auto",
          background:
            "radial-gradient(ellipse at 70% 50%, rgba(124,58,237,0.35) 0%, transparent 60%), " +
            "linear-gradient(180deg, #020617 0%, #1e1b4b 50%, #312e81 100%)",
          boxShadow: solved
            ? "0 0 0 4px #fbbf24, 0 18px 36px rgba(0,0,0,0.5)"
            : "0 18px 36px rgba(0,0,0,0.5)",
        }}
      >
        {solved && (
          <div
            className="absolute -top-3 -right-3 z-30 px-2.5 py-1 rounded-full text-[11px] font-extrabold flex items-center gap-1 pointer-events-none"
            style={{
              background: "linear-gradient(135deg, #fbbf24, #ec4899)",
              color: "white",
              boxShadow: "0 6px 14px rgba(251,191,36,0.55), 0 0 0 2px white",
            }}
          >
            <span aria-hidden>🚀</span>
            <span>Launched</span>
          </div>
        )}

        {/* Starfield — many tiny scrolling dots */}
        <StarField />

        {/* Destination planet glowing at the right edge */}
        <div
          className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
          style={{
            animation: "cockpit-planet-pulse 3s ease-in-out infinite",
          }}
        >
          <span
            style={{
              fontSize: "min(14vh, 84px)",
              lineHeight: 1,
              filter:
                "drop-shadow(0 0 28px rgba(251,191,36,0.6)) drop-shadow(0 6px 12px rgba(0,0,0,0.55))",
            }}
            aria-hidden
          >
            {destinationEmoji}
          </span>
          <div
            className="text-[10px] font-extrabold uppercase tracking-widest mt-1 px-2 py-0.5 rounded-full"
            style={{
              background: "rgba(251,191,36,0.18)",
              color: "#fbbf24",
              border: "1px solid rgba(251,191,36,0.5)",
            }}
          >
            {destinationLabel}
          </div>
        </div>

        {/* Asteroids drifting right→left. The earlier version animated
         *  `transform: translateX(-700%)` which is % of the asteroid's
         *  OWN width (22-54px) — total travel was only ~150-380px and
         *  asteroids barely crept onto the screen. Now we animate `left`
         *  directly (% of the CONTAINER) from 110% → -15%. Each asteroid
         *  has its own per-cycle CSS keyframe so randomized vertical
         *  drift + rotation stay deterministic per id. */}
        {asteroids.map((a) => (
          <span
            key={a.id}
            className="absolute select-none pointer-events-none"
            style={{
              top: `${a.top}%`,
              left: "110%",
              fontSize: `${a.size}px`,
              animation: `cockpit-asteroid ${a.duration / speed}s linear ${a.delay}s infinite`,
              filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.5))",
            }}
            aria-hidden
          >
            {a.glyph}
          </span>
        ))}

        {/* Rocket — bottom-left of cockpit window, lane-positioned. When
         *  the launch phase fires, the rocket translates right toward the
         *  planet on a long ease, exits the right edge, and the planet
         *  flashes a "ARRIVED" indicator. */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{
            left: phase === "launching" ? "92%" : "14%",
            top: phase === "launching" ? "50%" : laneTop,
            transform:
              phase === "launching"
                ? "translate(-50%, -50%) scale(0.4) rotate(-12deg)"
                : "translate(-50%, -50%)",
            transition:
              phase === "launching"
                ? "left 1500ms cubic-bezier(.55,.05,.95,.45), top 1500ms ease, transform 1500ms ease"
                : "top 400ms cubic-bezier(.34,1.36,.64,1)",
            zIndex: 10,
            filter:
              phase === "launching"
                ? "drop-shadow(0 0 24px rgba(251,191,36,0.7))"
                : "none",
          }}
        >
          <div className="relative">
            {phase === "launching" && (
              <div
                className="absolute right-full top-1/2 -translate-y-1/2 pointer-events-none"
                style={{
                  width: "min(18vh, 120px)",
                  height: "min(6vh, 36px)",
                  background:
                    "linear-gradient(90deg, rgba(251,191,36,0) 0%, rgba(251,191,36,0.6) 40%, rgba(236,72,153,0.85) 75%, rgba(255,255,255,0.95) 100%)",
                  borderRadius: "100%",
                  filter: "blur(2px)",
                  marginRight: "-8px",
                }}
                aria-hidden
              />
            )}
            <div
              className="flex items-center justify-center rounded-2xl bg-white relative"
              style={{
                width: "min(12vh, 72px)",
                height: "min(12vh, 72px)",
                fontSize: "min(8vh, 48px)",
                lineHeight: 1,
                boxShadow:
                  "0 0 0 3px rgba(124,58,237,0.55), 0 8px 18px rgba(0,0,0,0.45)",
              }}
              aria-label="Robo's rocket"
            >
              <span aria-hidden>🚀</span>
            </div>
          </div>
        </div>

        {/* Cockpit dashboard chrome — bottom strip with rounded corners
         *  framing the lower edge of the "window." */}
        <div
          className="absolute left-0 right-0 bottom-0 pointer-events-none"
          style={{
            height: "16%",
            background:
              "linear-gradient(180deg, rgba(15,23,42,0) 0%, rgba(15,23,42,0.9) 60%, rgba(2,6,23,1) 100%)",
            borderTop: "1px solid rgba(124,58,237,0.4)",
          }}
        />
        <div
          className="absolute left-1/2 bottom-2 -translate-x-1/2 flex items-center gap-1.5 pointer-events-none"
          aria-hidden
        >
          {["#fbbf24", "#22d3ee", "#ec4899"].map((c, i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full"
              style={{
                background: c,
                boxShadow: `0 0 8px ${c}`,
                animation: `cockpit-pip 1.2s ease-in-out ${i * 0.15}s infinite`,
              }}
            />
          ))}
        </div>

        {/* Goal hint */}
        {config.goalHint && (
          <div
            className="absolute left-3 top-3 px-3 py-1.5 rounded-full text-[11px] font-bold backdrop-blur-md"
            style={{
              background: "rgba(8,8,18,0.55)",
              border: "1px solid rgba(124,58,237,0.4)",
              color: "white",
            }}
          >
            🛸 {config.goalHint}
          </div>
        )}
      </div>

      {/* Local keyframes — co-located so the stage is self-contained. */}
      <style>{`
        @keyframes cockpit-asteroid {
          0%   { left: 110%; transform: translate(-50%, -50%) rotate(0deg); }
          100% { left: -15%; transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes cockpit-planet-pulse {
          0%, 100% { transform: translateY(-50%) scale(1); }
          50%      { transform: translateY(-50%) scale(1.06); }
        }
        @keyframes cockpit-pip {
          0%, 100% { opacity: 0.45; transform: scale(1); }
          50%      { opacity: 1;    transform: scale(1.4); }
        }
        @keyframes cockpit-star {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-400%); }
        }
      `}</style>
    </div>
  );
});

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Procedural starfield — three parallax layers of tiny scrolling dots.
 * All CSS, no canvas. Deterministic positions so the field doesn't twinkle
 * differently every render.
 */
function StarField() {
  return (
    <>
      {[0, 1, 2].map((layer) => {
        const count = 18 + layer * 6;
        const speed = 22 - layer * 6; // closer layer = faster scroll
        const opacity = 0.4 + layer * 0.25;
        const size = 1 + layer * 0.6;
        return (
          <div
            key={layer}
            className="absolute inset-0 overflow-hidden pointer-events-none"
            style={{ opacity }}
          >
            <div
              className="absolute top-0 left-0 h-full"
              style={{
                width: "200%",
                animation: `cockpit-star ${speed}s linear infinite`,
              }}
            >
              {Array.from({ length: count }).map((_, i) => {
                const h = ((i * 73856093) ^ (layer * 19349663)) & 0xffff;
                const left = (h % 1000) / 10;
                const top = ((h >> 4) % 1000) / 10;
                return (
                  <span
                    key={i}
                    className="absolute rounded-full bg-white"
                    style={{
                      left: `${left}%`,
                      top: `${top}%`,
                      width: size,
                      height: size,
                    }}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}
