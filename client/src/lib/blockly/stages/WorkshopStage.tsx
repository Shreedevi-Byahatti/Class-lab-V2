import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playPaintSfx } from "@/lib/sfx";
import { useStore } from "@/store";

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

/** Slot ids. The kid describes three parts via three paint blocks — nose,
 *  body, fins — which show as guide rings in the viewport. Those three
 *  descriptions are stitched into ONE prompt and the single AI image lands
 *  in the "rocket" COMPOSITE slot, which fills the whole viewport (one image,
 *  one credit). window / decal are kept for possible future steps. */
export type WorkshopSlotId = "rocket" | "nose" | "body" | "fins" | "window" | "decal";

export type WorkshopSlotFill = {
  /** Emoji to render in the slot. Cheap path — no API call. */
  emoji?: string;
  /** Image URL (e.g. from AI sticker generation). Overrides emoji if set. */
  imageUrl?: string;
  /** The kid-typed prompt for this slot, used to caption the reveal. */
  prompt?: string;
  /** Server error from AI gen — when set, the slot renders an explicit
   *  ⚠️ + "AI couldn't paint that" instead of a fallback emoji, so the
   *  kid doesn't mistake the fallback for the AI's actual output. */
  error?: string;
};

/** Per-slot "AI is painting…" state. When set, the slot renders a spinner
 *  + the prompt the kid typed so they see the AI 'working on it'. */
export type WorkshopSlotLoading = { prompt: string };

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
  /** Build theme — "rocket" (default, Robo) or "kit" (P4: a football jersey the
   *  child designs; swaps the silhouette + slot labels + reveal copy. The worker
   *  builds the matching AI prompt — see RunOpts.paintTheme in worker.ts). */
  theme?: "rocket" | "kit";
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

/** Layout each slot relative to the rocket silhouette (percent-of-stage).
 *  The "rocket" virtual slot takes the whole stage — when it is filled,
 *  the rocket silhouette + per-part slot rings are hidden and just the
 *  one big AI image renders centered. */
const SLOT_LAYOUT: Record<
  WorkshopSlotId,
  { left: string; top: string; size: string; label: string; fallbackEmoji: string }
> = {
  rocket: { left: "50%", top: "50%", size: "80%", label: "Rocket", fallbackEmoji: "🚀" },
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
  { config: WorkshopConfig; solved?: boolean; projectId?: string }
>(function WorkshopStage({ config, solved = false, projectId }, ref) {
  const required = useMemo(() => config.requiredSlots ?? [], [config.requiredSlots]);
  const scene = SCENES[config.scene ?? "workshop"];
  // P4 "kit" theme — the same 3-input → 1-composite mechanic, dressed as a
  // football jersey the child designs (nose/body/fins map to colours/pattern/
  // badge). Pure presentation here; the AI prompt swap lives in the worker.
  const kit = config.theme === "kit";
  const KIT_LABELS: Partial<Record<WorkshopSlotId, string>> = { rocket: "Kit", nose: "Colours", body: "Pattern", fins: "Badge" };
  const slotLabel = (id: WorkshopSlotId) => (kit ? KIT_LABELS[id] ?? SLOT_LAYOUT[id].label : SLOT_LAYOUT[id].label);
  const fallbackEmojiFor = (id: WorkshopSlotId) => (kit ? "👕" : SLOT_LAYOUT[id].fallbackEmoji);

  // Workshop fills survive navigation. The kid can complete the task,
  // close the level-complete splash, navigate to a different step, and
  // come back to see their rocket exactly as the AI painted it. Seeded
  // from the per-project workshop state, overlaid with any pre-filled
  // slots from config.
  const persistedFills = useStore((s) =>
    projectId
      ? s.projects[projectId]?.appLabProjects?.[projectId]?.workshopFills
      : undefined,
  );
  const setWorkshopSlotFill = useStore((s) => s.setWorkshopSlotFill);
  const initialFills = useMemo(
    () => ({ ...(config.filledSlots ?? {}), ...(persistedFills as Partial<Record<WorkshopSlotId, WorkshopSlotFill>> ?? {}) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.filledSlots, projectId],
  );

  // Local in-stage fills. Worker can extend via the `paintPart` handler
  // (stubbed today — Phase 3 wires actual blocks). Seeded from config so
  // pre-filled slots show up immediately.
  const [fills, setFills] = useState<
    Partial<Record<WorkshopSlotId, WorkshopSlotFill>>
  >(initialFills);
  const [loading, setLoading] = useState<
    Partial<Record<WorkshopSlotId, WorkshopSlotLoading>>
  >({});
  // Brief celebratory state — fires when the last required slot fills.
  const [revealing, setRevealing] = useState(false);
  // P4 kit designer — the kid's name + number, printed as REAL crisp text over
  // the finished jersey (the AI never renders text — it comes out gibberish).
  const [kitPrint, setKitPrint] = useState<{ name: string; number: number } | null>(null);
  // Visible error banner — surfaces AI failures so a fallback emoji
  // doesn't get mistaken for the kid's actual AI output. Persistent
  // (only dismissed by the kid) so a parent/teacher can read the actual
  // server error if there's a config issue.
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const fillsRef = useRef(fills);
  useEffect(() => {
    fillsRef.current = fills;
  }, [fills]);
  useEffect(() => {
    setFills(initialFills);
    setLoading({});
    setRevealing(false);
  }, [initialFills]);

  // Detect the moment the rocket comes together — that's the kid's payoff.
  // For the paint step this is the single combined "rocket" composite image
  // landing; for any future multi-slot step it's all required slots filled.
  // Trigger a short reveal animation so the moment lands with a "this is
  // YOUR rocket" beat.
  useEffect(() => {
    const composite = fills.rocket;
    const allDone = composite
      ? !!(composite.imageUrl || composite.emoji) && !composite.error
      : required.length > 0 &&
        required.every((s) => {
          const f = fills[s];
          return !!(f?.emoji || f?.imageUrl);
        });
    if (!allDone) return;
    setRevealing(true);
    const t = setTimeout(() => setRevealing(false), 2400);
    return () => clearTimeout(t);
  }, [fills, required]);

  const handlers: StageHandlers = {
    // Worker tells us a paint is starting BEFORE the AI request fires, so
    // the kid sees "Painting <prompt>…" in the slot instead of a blank
    // canvas while FAL takes 5-10 seconds.
    paintPartStart: async (slot: string, prompt: string) => {
      if (!isKnownSlot(slot)) return;
      setLoading((prev) => ({ ...prev, [slot]: { prompt } }));
    },
    // Workshop primitive — the kid's `paint nose with "a tiger"` block
    // routes through here. Worker has already tried AI; `imageUrl` may be
    // empty if the call failed. Fall back to the slot's default emoji so
    // the kid ALWAYS sees something land — silent failures are the worst.
    paintPart: async (slot: string, imageUrl: string, prompt: string, error?: string) => {
      if (!isKnownSlot(slot)) return;
      // The fill carries everything the kid (and parent) should know
      // about this slot: their prompt, the AI URL if it worked, or an
      // explicit error string so the slot shows ⚠️ instead of a
      // misleading fallback emoji.
      const fill: WorkshopSlotFill = imageUrl
        ? { imageUrl, prompt }
        : error
          ? { error, prompt }
          : { emoji: fallbackEmojiFor(slot), prompt };
      setFills((prev) => ({ ...prev, [slot]: fill }));
      setLoading((prev) => {
        // The "rocket" composite is the single combined image — it replaces
        // ALL the per-part shimmer at once, so clear every loading slot, not
        // just one. (The nose/body/fins rings were each shimmering while the
        // one image generated.)
        if (slot === "rocket") return {};
        const next = { ...prev };
        delete next[slot];
        return next;
      });
      // Persist so the kid can navigate away and come back. Across the
      // session and across reloads (the appLabProjects slice is
      // partialized in the persist config).
      if (projectId) {
        setWorkshopSlotFill(projectId, slot, fill);
      }
      if (error) {
        setErrorBanner(error);
        // Persistent banner — only dismissed by the kid (or by a
        // subsequent successful paint, see further down).
      }
      playPaintSfx();
      // Short beat so back-to-back paints don't visually overlap and the
      // kid sees each part land in sequence.
      await sleep(400);
    },
    // P4 kit designer — stash the kid's name + number to overlay on the jersey.
    setKitName: async (name: string, number: number) => {
      setKitPrint({ name: String(name ?? "").toUpperCase().slice(0, 12), number: Number(number) || 0 });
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
        // Called on every Play. Drop the previous combined rocket so the
        // guide rings + "painting…" loading show again for the fresh run
        // (the persisted rocket is still restored on a fresh mount, so
        // navigating away and back keeps the kid's last rocket — only a
        // deliberate rerun clears it).
        const { rocket: _drop, ...rest } = initialFills;
        void _drop;
        setFills(rest);
        setLoading({});
        setRevealing(false);
        setKitPrint(null);
      },
      getResult() {
        // Win when the single combined rocket image has landed (and didn't
        // error). The three nose/body/fins blocks are just INPUT — they all
        // collapse into the one "rocket" composite, so that's what we grade.
        // An errored composite counts as 'lose' so the kid reruns (the error
        // banner has surfaced what to fix) instead of getting "Built ✓" on a
        // warning triangle.
        const composite = fillsRef.current.rocket;
        if (composite) {
          return (composite.imageUrl || composite.emoji) && !composite.error
            ? "win"
            : "lose";
        }
        if (required.length === 0) return "win"; // demo/wrap mode
        const ok = required.every((s) => {
          const f = fillsRef.current[s];
          return !!(f?.emoji || f?.imageUrl) && !f.error;
        });
        return ok ? "win" : "lose";
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [initialFills, required],
  );

  // ── Cross-browser square sizing ─────────────────────────────────────────
  // The frame is the largest square that fits the panel. It used to be
  // width: min(100cqw,100cqh) on a container-type:size box — which collapses to
  // 0 on Safari/Firefox (size containment needs a definite height). Measure the
  // content box in JS px and take min(W,H); rAF-retry + ResizeObserver so it
  // can't stay 0 on first paint (same pattern as MazeStage).
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [squarePx, setSquarePx] = useState(0);
  useLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    let raf = 0, tries = 0;
    const measure = (): boolean => {
      const cs = getComputedStyle(el);
      const W = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const H = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const S = Math.min(W, H);
      if (S > 0) { setSquarePx(S); return true; }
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
          // Fill the box — square frame like the maze, so the rocket gets
          // the whole viewport instead of a cramped portrait sliver. The square
          // side is measured in JS px (squarePx); the min(100cqw,100cqh) is only
          // a pre-measure fallback, because that cq form collapses to 0 on
          // Safari/Firefox (size containment needs a definite height) — the same
          // blank-stage bug the maze had.
          aspectRatio: "1 / 1",
          width: squarePx > 0 ? `${squarePx}px` : "min(100cqw, 100cqh)",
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

        {/* Rocket silhouette — large + centered, fills most of the box. The
         *  kid's nose / body / fins guide rings sit on top of it so empty
         *  slots read as "places to describe parts of THIS rocket". Once the
         *  single combined AI image lands (the "rocket" composite), the
         *  silhouette is hidden so the painted rocket has the spotlight. */}
        {!fills.rocket && (kit ? <JerseySilhouette accent={scene.accent} /> : <RocketSilhouette accent={scene.accent} />)}

        {/* Per-part guide rings (nose / body / fins). They show while the kid
         *  is describing parts + while the one combined image generates. Once
         *  the composite rocket lands it renders separately (full-box white
         *  card, below), so we hide the rings then. The "rocket" slot itself
         *  never renders in this loop. */}
        {(Object.keys(SLOT_LAYOUT) as WorkshopSlotId[])
          .filter((slotId) => {
            if (slotId === "rocket") return false; // composite renders separately
            if (fills.rocket) return false;        // composite present → hide rings
            if (required.length === 0) return true;
            const fill = fills[slotId];
            return required.includes(slotId) || !!(fill?.emoji || fill?.imageUrl || fill?.error);
          })
          .map((slotId) => {
            const slot = SLOT_LAYOUT[slotId];
            const fill = fills[slotId];
            const isFilled = !!(fill?.emoji || fill?.imageUrl);
            const isFailed = !!fill?.error;
            const isLoading = !!loading[slotId];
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
                      onError={() => {
                        // The sticker URL is unreachable (e.g. the 'class-lab'
                        // storage bucket is missing or not public). Convert
                        // this slot to a visible error so the kid never sees a
                        // blank slot AND the rocket can't be marked "Built"
                        // with an invisible part. We only flip the LOCAL fill
                        // (persistence keeps the URL, so it's retried on return
                        // once the bucket is fixed).
                        setFills((prev) => {
                          const cur = prev[slotId];
                          if (!cur?.imageUrl) return prev;
                          return { ...prev, [slotId]: { error: "couldn't load the painted sticker", prompt: cur.prompt } };
                        });
                        setErrorBanner(
                          "A painted sticker couldn't load — make sure the 'class-lab' storage bucket exists and is set to Public.",
                        );
                      }}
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
                ) : isFailed ? (
                  <div
                    className={`w-full h-full flex flex-col items-center justify-center text-center gap-0.5 animate-fab-pop ${slotId === "rocket" ? "rounded-3xl" : "rounded-full"}`}
                    style={{
                      border: "2.5px solid #f87171",
                      background: "rgba(239,68,68,0.20)",
                      color: "#fecaca",
                    }}
                    title={`AI couldn't paint "${fill?.prompt ?? slot.label}"`}
                  >
                    <span className="text-[22px]" aria-hidden>⚠️</span>
                    <span className="text-[8px] font-extrabold uppercase tracking-wider">
                      AI failed
                    </span>
                  </div>
                ) : isLoading ? (
                  // Shimmering skeleton — no rotating emoji. A soft moving
                  // light sweep across the slot reads as "AI is working".
                  // Clean and calm, scales nicely to multiple slots
                  // loading at once. The big "rocket" slot uses a softer
                  // rounded-rect because a circle at 80% of the stage
                  // would crop into the corners.
                  <div
                    className={`w-full h-full overflow-hidden relative ${slotId === "rocket" ? "rounded-3xl" : "rounded-full"}`}
                    style={{
                      border: `2.5px solid ${scene.accent}`,
                      background: "rgba(34,211,238,0.10)",
                    }}
                    aria-label={`Painting ${slot.label}`}
                  >
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.35) 50%, transparent 70%)",
                        backgroundSize: "200% 100%",
                        animation: "ws-shimmer 1.4s linear infinite",
                      }}
                      aria-hidden
                    />
                    <span
                      className="absolute inset-0 flex items-center justify-center text-[9px] font-extrabold uppercase tracking-wider"
                      style={{ color: scene.accent, textShadow: "0 1px 2px rgba(0,0,0,0.5)" }}
                      aria-hidden
                    >
                      {slotLabel(slotId)}
                    </span>
                  </div>
                ) : (
                  <div
                    className={`w-full h-full flex items-center justify-center text-[10px] font-extrabold uppercase tracking-widest text-center px-1 ${slotId === "rocket" ? "rounded-3xl" : "rounded-full"}`}
                    style={{
                      border: `2.5px dashed ${scene.accent}`,
                      background: "rgba(34,211,238,0.08)",
                      color: scene.accent,
                      animation: "ws-slot-pulse 1.8s ease-in-out infinite",
                    }}
                    aria-label={`Empty ${slot.label} slot`}
                  >
                    {slotLabel(slotId)}
                  </div>
                )}
              </div>
            );
          })}

        {/* Combined rocket — the kid's three part descriptions stitched into
         *  ONE AI image. The PNG is transparent, so we mount it on a white
         *  card that fills the box (an art-print on an easel), instead of a
         *  small cut-off sticker floating over the dark workshop. */}
        {fills.rocket && (
          <div className="absolute inset-0 z-10 flex items-center justify-center p-[5%] animate-fab-pop">
            {fills.rocket.imageUrl ? (
              <div
                className="relative w-full h-full rounded-2xl overflow-hidden flex items-center justify-center"
                style={{
                  background: "#ffffff",
                  boxShadow: "0 14px 32px rgba(0,0,0,0.45), inset 0 0 0 3px rgba(255,255,255,0.9)",
                }}
              >
                <img
                  src={fills.rocket.imageUrl}
                  alt={kit ? "Your kit" : "Your painted rocket"}
                  className="w-full h-full object-contain"
                  draggable={false}
                  onError={() => {
                    setFills((prev) => {
                      const cur = prev.rocket;
                      if (!cur?.imageUrl) return prev;
                      return { ...prev, rocket: { error: "couldn't load the painted rocket", prompt: cur.prompt } };
                    });
                    setErrorBanner(
                      "The painted rocket couldn't load — make sure the 'class-lab' storage bucket exists and is set to Public.",
                    );
                  }}
                />
                {kit && kitPrint && (!!kitPrint.name || kitPrint.number > 0) && (
                  <div
                    className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center"
                    style={{ transform: "translateY(3%)", gap: (squarePx || 320) * 0.008 }}
                  >
                    {kitPrint.name && (
                      <span
                        style={{
                          fontWeight: 900,
                          letterSpacing: "0.1em",
                          fontSize: (squarePx || 320) * 0.058,
                          color: "#fff",
                          WebkitTextStroke: `${Math.max(1, (squarePx || 320) * 0.004)}px rgba(0,0,0,0.62)`,
                          textShadow: "0 2px 8px rgba(0,0,0,0.45)",
                        }}
                      >
                        {kitPrint.name}
                      </span>
                    )}
                    {kitPrint.number > 0 && (
                      <span
                        style={{
                          fontWeight: 900,
                          lineHeight: 0.9,
                          fontSize: (squarePx || 320) * 0.16,
                          color: "#fff",
                          WebkitTextStroke: `${Math.max(1.5, (squarePx || 320) * 0.007)}px rgba(0,0,0,0.62)`,
                          textShadow: "0 3px 10px rgba(0,0,0,0.45)",
                        }}
                      >
                        {kitPrint.number}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : fills.rocket.error ? (
              <div
                className="w-full h-full rounded-2xl flex flex-col items-center justify-center gap-2 text-center px-6"
                style={{ border: "3px solid #f87171", background: "rgba(239,68,68,0.18)", color: "#fecaca" }}
                title={`AI couldn't paint "${fills.rocket.prompt ?? "your rocket"}"`}
              >
                <span className="text-[40px]" aria-hidden>⚠️</span>
                <span className="text-[13px] font-extrabold">AI couldn't paint that — press Play to try again</span>
              </div>
            ) : null}
          </div>
        )}

        {/* Reveal overlay — fires once when the last required slot fills.
            Dim the surrounding workshop chrome, sparkle the rocket, and
            flash a 'YOUR ROCKET!' banner so the moment LANDS. The wins
            for the kid are: I typed words → AI drew them → here's MY
            rocket. */}
        {revealing && (
          <>
            <div
              className="absolute inset-0 pointer-events-none z-20"
              style={{
                background:
                  "radial-gradient(circle at 50% 55%, rgba(255,252,0,0.0) 0%, rgba(255,252,0,0.0) 22%, rgba(0,0,0,0.55) 60%)",
                animation: "ws-reveal-dim 2.4s ease-out forwards",
              }}
              aria-hidden
            />
            {Array.from({ length: 14 }).map((_, i) => {
              const angle = (i / 14) * Math.PI * 2;
              const r = 38 + (i % 3) * 6;
              const x = 50 + Math.cos(angle) * r;
              const y = 55 + Math.sin(angle) * r;
              const glyph = ["✨", "⭐", "💫", "🌟"][i % 4];
              return (
                <span
                  key={i}
                  className="absolute z-20 pointer-events-none"
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    fontSize: "min(4vh, 22px)",
                    animation: `ws-reveal-spark 1.8s ease-out ${(i % 5) * 0.08}s forwards`,
                    opacity: 0,
                  }}
                  aria-hidden
                >
                  {glyph}
                </span>
              );
            })}
            <div
              className="absolute z-30 left-1/2 -translate-x-1/2 px-5 py-2 rounded-full text-[15px] font-extrabold uppercase tracking-wider whitespace-nowrap pointer-events-none"
              style={{
                top: "8%",
                background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
                boxShadow: "0 12px 32px rgba(255,45,135,0.55)",
                animation: "ws-reveal-banner 2.4s cubic-bezier(0.22,1,0.36,1) forwards",
                opacity: 0,
              }}
            >
              {kit ? "🎉 Your kit!" : "🎉 Your rocket!"}
            </div>
          </>
        )}

        {/* AI failure banner — persistent so a parent/teacher can read the
            actual server error (the kid sees the per-slot ⚠️). Dismiss via
            the × on the right. Anchored to the top so it doesn't fight the
            goal hint at the bottom. */}
        {/* "Painting your rocket…" — shows while the single combined AI image
         *  generates. Kept deliberately simple: one line, a gently waving
         *  brush, and three bouncing dots. (It's ONE image, so no count.) */}
        {Object.keys(loading).length > 0 && !fills.rocket && (
          <div
            className="absolute z-40 left-1/2 -translate-x-1/2 top-3 px-4 py-2 rounded-full flex items-center gap-2 whitespace-nowrap"
            style={{
              background: "rgba(8,8,18,0.82)",
              border: `1px solid ${scene.accent}`,
              backdropFilter: "blur(8px)",
              boxShadow: `0 10px 26px ${scene.accent}55`,
              color: "white",
              animation: "ws-toast-pop 320ms cubic-bezier(0.22,1,0.36,1)",
            }}
            aria-live="polite"
          >
            <span className="text-[15px]" aria-hidden style={{ animation: "ws-brush 1.6s ease-in-out infinite" }}>🎨</span>
            <span className="text-[12px] font-extrabold">{kit ? "Painting your kit" : "Painting your rocket"}</span>
            <span className="flex items-center gap-[3px] ml-0.5" aria-hidden>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="rounded-full"
                  style={{
                    width: 4,
                    height: 4,
                    background: scene.accent,
                    animation: `ws-dot 1s ease-in-out ${i * 0.15}s infinite`,
                  }}
                />
              ))}
            </span>
          </div>
        )}
        {errorBanner && (
          <div
            className="absolute z-40 left-3 right-3 top-3 px-3 py-2 rounded-2xl text-[11px] font-bold flex items-start gap-2"
            style={{
              background: "rgba(239,68,68,0.96)",
              color: "white",
              boxShadow: "0 10px 24px rgba(239,68,68,0.55)",
              animation: "ws-toast-pop 320ms cubic-bezier(0.22,1,0.36,1)",
            }}
          >
            <span aria-hidden className="text-[14px] leading-none mt-[1px]">⚠️</span>
            <span className="flex-1 break-words leading-snug">
              AI couldn't paint that — {errorBanner}
            </span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss"
              className="shrink-0 -mr-1 -mt-0.5 w-5 h-5 rounded-full flex items-center justify-center font-extrabold"
              style={{ background: "rgba(255,255,255,0.25)", color: "white" }}
            >
              ×
            </button>
          </div>
        )}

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
            {kit ? "👕" : "🔧"} {config.goalHint}
          </div>
        )}

        <style>{`
          @keyframes ws-slot-pulse {
            0%, 100% { opacity: 0.65; transform: scale(0.96); }
            50%      { opacity: 1;    transform: scale(1.04); }
          }
          @keyframes ws-paint-spin {
            0%   { transform: rotate(0deg);   box-shadow: 0 0 0 0 rgba(34,211,238,0.6); }
            50%  {                            box-shadow: 0 0 0 8px rgba(34,211,238,0); }
            100% { transform: rotate(360deg); box-shadow: 0 0 0 0 rgba(34,211,238,0); }
          }
          @keyframes ws-shimmer {
            0%   { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
          @keyframes ws-brush {
            0%, 100% { transform: rotate(-8deg); }
            50%      { transform: rotate(10deg); }
          }
          @keyframes ws-reveal-dim {
            0%   { opacity: 0; }
            18%  { opacity: 1; }
            72%  { opacity: 1; }
            100% { opacity: 0; }
          }
          @keyframes ws-reveal-spark {
            0%   { opacity: 0; transform: scale(0.4) rotate(0deg); }
            25%  { opacity: 1; transform: scale(1.2) rotate(90deg); }
            85%  { opacity: 1; transform: scale(1) rotate(220deg); }
            100% { opacity: 0; transform: scale(0.6) rotate(320deg); }
          }
          @keyframes ws-reveal-banner {
            0%   { opacity: 0; transform: translate(-50%, -30px) scale(0.6); }
            18%  { opacity: 1; transform: translate(-50%, 0) scale(1.08); }
            32%  { opacity: 1; transform: translate(-50%, 0) scale(1); }
            80%  { opacity: 1; transform: translate(-50%, 0) scale(1); }
            100% { opacity: 0; transform: translate(-50%, -10px) scale(0.95); }
          }
          @keyframes ws-toast-pop {
            0%   { opacity: 0; transform: translate(-50%, 18px) scale(0.85); }
            100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
          }
          @keyframes ws-dot {
            0%, 100% { opacity: 0.3; transform: translateY(0); }
            50%      { opacity: 1;   transform: translateY(-3px); }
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

/** Jersey silhouette (P4 "kit" theme) — a stylized short-sleeved football shirt,
 *  front view, drawn with SVG. Sits behind the colours/pattern/badge guide rings
 *  so empty slots read as "parts of THIS kit". Hidden once the AI kit lands. */
function JerseySilhouette({ accent }: { accent: string }) {
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 200 250"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
    >
      <defs>
        <linearGradient id="ws-jersey" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.15)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.04)" />
        </linearGradient>
      </defs>
      {/* Shirt body + short sleeves */}
      <path
        d="M 70 60 L 46 78 L 60 102 L 74 92 L 74 196 Q 74 206 84 206 L 116 206 Q 126 206 126 196 L 126 92 L 140 102 L 154 78 L 130 60 Q 115 74 100 74 Q 85 74 70 60 Z"
        fill="url(#ws-jersey)"
        stroke={accent}
        strokeWidth="1.5"
        strokeDasharray="3 4"
        opacity="0.7"
      />
      {/* Collar */}
      <path
        d="M 82 63 Q 100 80 118 63"
        fill="none"
        stroke={accent}
        strokeWidth="1"
        strokeDasharray="3 4"
        opacity="0.5"
      />
      {/* Badge spot (chest) */}
      <circle cx="100" cy="120" r="10" fill="none" stroke={accent} strokeWidth="1" strokeDasharray="2 3" opacity="0.45" />
    </svg>
  );
}
