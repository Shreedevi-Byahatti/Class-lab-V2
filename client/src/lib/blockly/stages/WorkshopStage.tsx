import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playPaintSfx } from "@/lib/sfx";

/**
 * Rocket-building workshop scene. The kid is building Robo's spaceship piece
 * by piece — each block their program runs attaches a part to one of five
 * named slots (nose / body / fins / window / decal). Slots start as ghosted
 * outlines and fill in with either an emoji (cheap, instant) or an AI-
 * generated sticker URL (when a paint-part block runs with an AI prompt).
 *
 * For v1 (this commit) the stage is mountable, takes a config + filledSlots
 * map, and exposes a stub StageRef. Win condition is "all required slots
 * filled" — kids can run a sequence of fill-slot blocks (added in a later
 * phase) or the stage can be seeded with pre-filled slots for demo steps.
 */

export type WorkshopSlotId = "nose" | "body" | "fins" | "window" | "decal";

export type WorkshopSlotFill = {
  /** Emoji to render in the slot. Cheap path — no API call. */
  emoji?: string;
  /** Image URL (e.g. from AI sticker generation). Overrides emoji if set. */
  imageUrl?: string;
};

export type WorkshopConfig = {
  /** Which slots this step expects the kid to fill. Win-condition compares
   *  against this list — others render as decoration. */
  requiredSlots?: WorkshopSlotId[];
  /** Pre-filled slots — useful for demo/wrap steps where the rocket should
   *  appear partially assembled before the kid even runs anything. */
  filledSlots?: Partial<Record<WorkshopSlotId, WorkshopSlotFill>>;
  /** Hint text shown in the bottom-left of the workshop scene. */
  goalHint?: string;
  /** Background scene — defaults to a workshop interior gradient. */
  scene?: "workshop" | "launchpad";
};

const SCENES = {
  workshop: {
    bg: "linear-gradient(180deg, #1e293b 0%, #334155 60%, #475569 100%)",
    floor:
      "linear-gradient(180deg, rgba(71,85,105,0.95) 0%, rgba(30,41,59,1) 100%)",
    accent: "#22d3ee",
    ambient: ["🔧", "⚙️", "🛠️", "💡"],
  },
  launchpad: {
    bg: "linear-gradient(180deg, #0c4a6e 0%, #075985 50%, #fbbf24 100%)",
    floor:
      "linear-gradient(180deg, rgba(15,23,42,0.95) 0%, rgba(2,6,23,1) 100%)",
    accent: "#fbbf24",
    ambient: ["🔥", "💨", "✨"],
  },
};

/** Layout each slot relative to the rocket silhouette (percent-of-stage). */
const SLOT_LAYOUT: Record<
  WorkshopSlotId,
  { left: string; top: string; size: string; label: string; fallbackEmoji: string }
> = {
  nose:   { left: "50%", top: "17%", size: "20%", label: "Nose", fallbackEmoji: "🔺" },
  body:   { left: "50%", top: "50%", size: "26%", label: "Body", fallbackEmoji: "🚀" },
  fins:   { left: "50%", top: "74%", size: "40%", label: "Fins", fallbackEmoji: "🪽" },
  window: { left: "38%", top: "50%", size: "12%", label: "Window", fallbackEmoji: "👀" },
  decal:  { left: "62%", top: "50%", size: "12%", label: "Decal", fallbackEmoji: "⭐" },
};

const ALL_SLOTS = Object.keys(SLOT_LAYOUT) as WorkshopSlotId[];

function isKnownSlot(s: string): s is WorkshopSlotId {
  return (ALL_SLOTS as string[]).includes(s);
}

export const WorkshopStage = forwardRef<
  MazeStageRef,
  { config: WorkshopConfig; solved?: boolean }
>(function WorkshopStage({ config, solved = false }, ref) {
  const required = useMemo(() => config.requiredSlots ?? [], [config.requiredSlots]);
  const initialFills = useMemo(() => config.filledSlots ?? {}, [config.filledSlots]);
  const scene = SCENES[config.scene ?? "workshop"];

  // Local in-stage fills. Worker can extend via the `paintPart` handler
  // (stubbed today — Phase 3 wires actual blocks). Seeded from config so
  // pre-filled slots show up immediately.
  const [fills, setFills] = useState<
    Partial<Record<WorkshopSlotId, WorkshopSlotFill>>
  >(initialFills);
  const fillsRef = useRef(fills);
  useEffect(() => {
    fillsRef.current = fills;
  }, [fills]);
  useEffect(() => {
    setFills(initialFills);
  }, [initialFills]);

  const handlers: StageHandlers = {
    // Workshop primitive — the kid's `paint nose with "a tiger"` block
    // routes through here. Worker has already tried AI; `imageUrl` may be
    // empty if the call failed. Fall back to the slot's default emoji so
    // the kid ALWAYS sees something land — silent failures are the worst.
    paintPart: async (slot: string, imageUrl: string) => {
      if (!isKnownSlot(slot)) return;
      setFills((prev) => ({
        ...prev,
        [slot]: imageUrl
          ? { imageUrl }
          : { emoji: SLOT_LAYOUT[slot].fallbackEmoji },
      }));
      playPaintSfx();
      // Short beat so back-to-back paints don't visually overlap and the
      // kid sees each part land in sequence.
      await sleep(400);
    },
    // Stub path-stage handlers so worker dispatch never throws if a stray
    // movement block sneaks in (kids on this step shouldn't use them, but
    // the toolbox might leak from earlier steps).
    move: async () => {},
    pathClear: async () => true,
    // Sprite-stage no-ops — same defensive pattern as MazeStage.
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
        setFills(initialFills);
      },
      getResult() {
        // Win when every required slot has a fill — emoji OR image URL.
        if (required.length === 0) return "win"; // demo/wrap mode
        const ok = required.every((s) => {
          const f = fillsRef.current[s];
          return !!(f?.emoji || f?.imageUrl);
        });
        return ok ? "win" : "lose";
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [initialFills, required],
  );

  return (
    <div
      className="h-full w-full flex items-center justify-center p-3 overflow-hidden"
      style={{ background: "var(--ctp-crust)", containerType: "size" }}
    >
      <div
        className="relative rounded-3xl overflow-hidden border-4 border-white shadow-2xl"
        style={{
          // Fill the box — square frame like the maze, so the rocket gets
          // the whole viewport instead of a cramped portrait sliver.
          aspectRatio: "1 / 1",
          width: "min(100cqw, 100cqh)",
          height: "auto",
          background: scene.bg,
          boxShadow: solved
            ? `0 0 0 4px ${scene.accent}, 0 18px 36px rgba(0,0,0,0.45)`
            : "0 18px 36px rgba(0,0,0,0.45)",
        }}
      >
        {solved && (
          <div
            className="absolute top-3 right-3 z-30 px-2.5 py-1 rounded-full text-[11px] font-extrabold flex items-center gap-1 pointer-events-none"
            style={{
              background: `linear-gradient(135deg, ${scene.accent}, #0ea5e9)`,
              color: "white",
              boxShadow: "0 6px 14px rgba(34,211,238,0.55)",
            }}
          >
            <span aria-hidden>✓</span>
            <span>Built</span>
          </div>
        )}

        {/* Floor / launchpad strip */}
        <div
          className="absolute left-0 right-0 bottom-0"
          style={{
            height: "14%",
            background: scene.floor,
            boxShadow: "inset 0 2px 0 rgba(0,0,0,0.4)",
          }}
        />

        {/* A couple of ambient tools, kept subtle + out of the rocket's way. */}
        <span
          className="absolute select-none pointer-events-none opacity-40"
          style={{ left: "12%", top: "10%", fontSize: "min(5vh, 26px)" }}
          aria-hidden
        >🔧</span>
        <span
          className="absolute select-none pointer-events-none opacity-40"
          style={{ right: "12%", top: "12%", fontSize: "min(5vh, 26px)" }}
          aria-hidden
        >💡</span>

        {/* Rocket silhouette — large + centered, fills most of the box. */}
        <RocketSilhouette accent={scene.accent} />

        {/* Slots — only the ones THIS step needs (plus any already painted).
         *  Empty = a clean dashed ring (NO text label). Filled = the
         *  painted emoji or AI sticker. */}
        {(Object.keys(SLOT_LAYOUT) as WorkshopSlotId[])
          .filter((slotId) => {
            if (required.length === 0) return true;
            const fill = fills[slotId];
            return required.includes(slotId) || !!(fill?.emoji || fill?.imageUrl);
          })
          .map((slotId) => {
            const slot = SLOT_LAYOUT[slotId];
            const fill = fills[slotId];
            const isFilled = !!(fill?.emoji || fill?.imageUrl);
            return (
              <div
                key={slotId}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                style={{
                  left: slot.left,
                  top: slot.top,
                  width: slot.size,
                  aspectRatio: "1 / 1",
                }}
              >
                {isFilled ? (
                  fill?.imageUrl ? (
                    <img
                      src={fill.imageUrl}
                      alt=""
                      className="w-full h-full object-contain animate-fab-pop"
                      draggable={false}
                      style={{ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.45))" }}
                    />
                  ) : (
                    <span
                      className="w-full h-full flex items-center justify-center animate-fab-pop"
                      style={{
                        fontSize: "min(10vh, 72px)",
                        lineHeight: 1,
                        filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.45))",
                      }}
                      aria-hidden
                    >
                      {fill?.emoji}
                    </span>
                  )
                ) : (
                  <div
                    className="w-full h-full rounded-full flex items-center justify-center text-[10px] font-extrabold uppercase tracking-widest text-center px-1"
                    style={{
                      border: `2.5px dashed ${scene.accent}`,
                      background: "rgba(34,211,238,0.08)",
                      color: scene.accent,
                      animation: "ws-slot-pulse 1.8s ease-in-out infinite",
                    }}
                    aria-label={`Empty ${slot.label} slot`}
                  >
                    {slot.label}
                  </div>
                )}
              </div>
            );
          })}

        {/* Goal hint */}
        {config.goalHint && (
          <div
            className="absolute left-3 bottom-3 px-3 py-1.5 rounded-full text-[11px] font-bold backdrop-blur-md"
            style={{
              background: "rgba(8,8,18,0.55)",
              border: "1px solid rgba(255,255,255,0.18)",
              color: "white",
            }}
          >
            🔧 {config.goalHint}
          </div>
        )}

        <style>{`
          @keyframes ws-slot-pulse {
            0%, 100% { opacity: 0.65; transform: scale(0.96); }
            50%      { opacity: 1;    transform: scale(1.04); }
          }
        `}</style>
      </div>
    </div>
  );
});

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** Rocket silhouette — a stylized rocket shape drawn with SVG. Sits behind
 *  the slot overlays so empty slots feel like "places to put parts on the
 *  rocket" and filled slots feel like "the part attached to the rocket". */
function RocketSilhouette({ accent }: { accent: string }) {
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 200 250"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
    >
      <defs>
        <linearGradient id="ws-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.15)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.04)" />
        </linearGradient>
      </defs>
      {/* Body */}
      <path
        d="M 100 25 Q 75 60 75 110 L 75 165 Q 75 185 100 185 Q 125 185 125 165 L 125 110 Q 125 60 100 25 Z"
        fill="url(#ws-body)"
        stroke={accent}
        strokeWidth="1.5"
        strokeDasharray="3 4"
        opacity="0.7"
      />
      {/* Fins L+R */}
      <path
        d="M 75 150 L 45 200 L 75 180 Z"
        fill="url(#ws-body)"
        stroke={accent}
        strokeWidth="1"
        strokeDasharray="3 4"
        opacity="0.5"
      />
      <path
        d="M 125 150 L 155 200 L 125 180 Z"
        fill="url(#ws-body)"
        stroke={accent}
        strokeWidth="1"
        strokeDasharray="3 4"
        opacity="0.5"
      />
      {/* Flame plume (tiny) */}
      <path
        d="M 92 188 Q 100 210 108 188"
        fill="none"
        stroke={accent}
        strokeWidth="1"
        opacity="0.4"
      />
    </svg>
  );
}
