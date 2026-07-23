import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { OptImage } from "@/components/shared/OptImage";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playPaintSfx } from "@/lib/sfx";
import { useStore } from "@/store";

/**
 * Rocket-building workshop scene. The kid is building Robo's spaceship piece
 * by piece, each block their program runs attaches a part to one of five
 * named slots (nose / body / fins / window / decal). Slots start as ghosted
 * outlines and fill in with either an emoji (cheap, instant) or an AI-
 * generated sticker URL (when a paint-part block runs with an AI prompt).
 *
 * For v1 (this commit) the stage is mountable, takes a config + filledSlots
 * map, and exposes a stub StageRef. Win condition is "all required slots
 * filled", kids can run a sequence of fill-slot blocks (added in a later
 * phase) or the stage can be seeded with pre-filled slots for demo steps.
 */

/** Slot ids. The kid describes three parts via three paint blocks, nose,
 *  body, fins, which show as guide rings in the viewport. Those three
 *  descriptions are stitched into ONE prompt and the single AI image lands
 *  in the "rocket" COMPOSITE slot, which fills the whole viewport (one image,
 *  one credit). window / decal are kept for possible future steps. */
export type WorkshopSlotId = "rocket" | "nose" | "body" | "fins" | "window" | "decal";

export type WorkshopSlotFill = {
  /** Emoji to render in the slot. Cheap path, no API call. */
  emoji?: string;
  /** Image URL (e.g. from AI sticker generation). Overrides emoji if set. */
  imageUrl?: string;
  /** The kid-typed prompt for this slot, used to caption the reveal. */
  prompt?: string;
  /** Server error from AI gen, when set, the slot renders an explicit
   *  ⚠️ + "AI couldn't paint that" instead of a fallback emoji, so the
   *  kid doesn't mistake the fallback for the AI's actual output. */
  error?: string;
  /** P4 kit designer only — the BACK-of-shirt image for the front/back flip.
   *  Stored ON the "rocket" composite fill so it PERSISTS with the front (the
   *  flip survives navigating away and back), not just for the session. */
  backUrl?: string;
};

/** Per-slot "AI is painting…" state. When set, the slot renders a spinner
 *  + the prompt the kid typed so they see the AI 'working on it'. */
export type WorkshopSlotLoading = { prompt: string };

export type WorkshopConfig = {
  /** Which slots this step expects the kid to fill. Win-condition compares
   *  against this list, others render as decoration. */
  requiredSlots?: WorkshopSlotId[];
  /** Pre-filled slots, useful for demo/wrap steps where the rocket should
   *  appear partially assembled before the kid even runs anything. */
  filledSlots?: Partial<Record<WorkshopSlotId, WorkshopSlotFill>>;
  /** Hint text shown in the bottom-left of the workshop scene. */
  goalHint?: string;
  /** Background scene, defaults to a workshop interior gradient. */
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
 *  The "rocket" virtual slot takes the whole stage, when it is filled,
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
  // (stubbed today, Phase 3 wires actual blocks). Seeded from config so
  // pre-filled slots show up immediately.
  const [fills, setFills] = useState<
    Partial<Record<WorkshopSlotId, WorkshopSlotFill>>
  >(initialFills);
  const [loading, setLoading] = useState<
    Partial<Record<WorkshopSlotId, WorkshopSlotLoading>>
  >({});
  // Brief celebratory state, fires when the last required slot fills.
  const [revealing, setRevealing] = useState(false);
  // P4 kit designer — the kid's name + number, printed as REAL crisp text over
  // the finished jersey (the AI never renders text — it comes out gibberish).
  const [kitPrint, setKitPrint] = useState<{ name: string; number: number } | null>(null);
  // P4 kit front/back flip — which face is showing. The BACK image itself lives
  // on fills.rocket.backUrl (persisted with the front) so the flip survives
  // navigating away and back; `flipped` is session-only (always start on front).
  const [flipped, setFlipped] = useState(false);
  // "Painting the back…" indicator while the back face generates (field ask:
  // the kid should know a flip is coming). Session-only; worker-driven.
  const [kitBackLoading, setKitBackLoading] = useState(false);
  // Visible error banner, surfaces AI failures so a fallback emoji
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
    // The back travels inside initialFills.rocket.backUrl, so it's restored (or
    // absent) automatically per step; just reset which face is showing.
    setFlipped(false);
    setKitBackLoading(false);
  }, [initialFills]);

  // Detect the moment the rocket comes together, that's the kid's payoff.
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

  const handlers: StageHandlers & {
    /** P4 kit designer — worker (kit theme only) stashes the kid's name +
     *  number to print over the finished jersey. Additive + optional: prod's
     *  StageHandlers doesn't declare it, so the local type is widened here;
     *  the worker call is gated on `typeof stage.setKitName === "function"`. */
    setKitName?: (name: string, number: number) => Promise<void>;
    /** P4 kit designer — the AI-drawn BACK of the shirt, enabling the flip.
     *  `forFront` is the front URL it belongs to (freshness guard). */
    setKitBack?: (imageUrl: string, forFront: string) => Promise<void>;
    /** P4 kit designer — "painting the back…" indicator toggle (freshness-guarded). */
    setKitBackLoading?: (loading: boolean, forFront: string) => void;
  } = {
    // Worker tells us a paint is starting BEFORE the AI request fires, so
    // the kid sees "Painting <prompt>…" in the slot instead of a blank
    // canvas while FAL takes 5-10 seconds.
    paintPartStart: async (slot: string, prompt: string) => {
      if (!isKnownSlot(slot)) return;
      setLoading((prev) => ({ ...prev, [slot]: { prompt } }));
    },
    // Workshop primitive, the kid's `paint nose with "a tiger"` block
    // routes through here. Worker has already tried AI; `imageUrl` may be
    // empty if the call failed. Fall back to the slot's default emoji so
    // the kid ALWAYS sees something land, silent failures are the worst.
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
        // The "rocket" composite is the single combined image, it replaces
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
        // Persistent banner, only dismissed by the kid (or by a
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
    // P4 kit designer — stash the AI-drawn back ON the front fill so it PERSISTS
    // with the front (the flip survives navigation) and start on the front face.
    // Drop a late back whose front is no longer showing (a newer Play replaced
    // it) — a fresh AppLabRun is created per Play, so this freshness check must
    // live here on the shared stage, matched against the CURRENT front image.
    setKitBack: async (imageUrl: string, forFront: string) => {
      setFills((prev) => {
        const cur = prev.rocket;
        if (!cur?.imageUrl || cur.imageUrl !== forFront) return prev;
        const updated: WorkshopSlotFill = { ...cur, backUrl: imageUrl || undefined };
        if (projectId) setWorkshopSlotFill(projectId, "rocket", updated);
        return { ...prev, rocket: updated };
      });
      setFlipped(false);
    },
    // P4 kit designer — worker toggles this around the back-face generation.
    // Freshness-guarded like setKitBack: a superseded run's toggle (its front
    // is no longer showing) is ignored, so double-tapping Play can't make the
    // first run's cleanup hide the second run's live "painting…" pill.
    setKitBackLoading: (loading: boolean, forFront: string) => {
      if (fillsRef.current.rocket?.imageUrl !== forFront) return;
      setKitBackLoading(loading);
    },
    // Stub path-stage handlers so worker dispatch never throws if a stray
    // movement block sneaks in (kids on this step shouldn't use them, but
    // the toolbox might leak from earlier steps).
    move: async () => {},
    pathClear: async () => true,
    // Sprite-stage no-ops, same defensive pattern as MazeStage.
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
        // navigating away and back keeps the kid's last rocket, only a
        // deliberate rerun clears it).
        const { rocket: _drop, ...rest } = initialFills;
        void _drop;
        setFills(rest);
        setLoading({});
        setRevealing(false);
        setKitPrint(null);
        // The back lives on fills.rocket.backUrl, which we just dropped above.
        setFlipped(false);
        setKitBackLoading(false);
      },
      getResult() {
        // Win when the single combined rocket image has landed (and didn't
        // error). The three nose/body/fins blocks are just INPUT, they all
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
  // width: min(100cqw,100cqh) on a container-type:size box, which collapses to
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
      className={kit ? "h-full w-full overflow-hidden" : "h-full w-full flex items-center justify-center p-3 overflow-hidden"}
      style={{ background: "var(--ctp-crust)", containerType: "size" }}
    >
      <div
        className={kit ? "relative w-full h-full overflow-hidden" : "relative rounded-3xl overflow-hidden border-4 border-white shadow-2xl"}
        style={kit ? {
          // KIT: fill the whole rail edge-to-edge like the pitch stage does
          // (the square dressing-room card left grey bands around it) and put
          // the jersey in the SAME stadium the child has played in all lesson.
          background: "linear-gradient(180deg, #8ecdf3 0%, #bfe3fb 100%)",
        } : {
          // Fill the box, square frame like the maze, so the rocket gets
          // the whole viewport instead of a cramped portrait sliver. The square
          // side is measured in JS px (squarePx); the min(100cqw,100cqh) is only
          // a pre-measure fallback, because that cq form collapses to 0 on
          // Safari/Firefox (size containment needs a definite height), the same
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
        {/* KIT stadium backdrop — the same stands + coded grass family as the
            shootout stage, so the kit ceremony stays in the lesson's world. */}
        {kit && (
          <>
            <OptImage
              src="/tiny/footballbg/stands.png"
              alt=""
              draggable={false}
              className="absolute inset-x-0 top-0 w-full"
              style={{ height: "34%", objectFit: "cover", objectPosition: "center bottom" }}
            />
            <div aria-hidden className="absolute inset-x-0 bottom-0" style={{ top: "34%", background: "linear-gradient(180deg, #58b158 0%, #45a04e 55%, #2f7d3a 100%)" }} />
            <div aria-hidden className="absolute inset-x-0 bottom-0 opacity-[0.13]" style={{ top: "34%", background: "repeating-linear-gradient(90deg, rgba(255,255,255,0.55) 0 46px, transparent 46px 92px)" }} />
            <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(130% 60% at 50% -5%, rgba(255,255,235,0.22), transparent 46%), radial-gradient(125% 125% at 50% 72%, transparent 55%, rgba(0,0,0,0.24) 100%)" }} />
          </>
        )}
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

        {/* Floor / launchpad strip (rocket only — the kit stands on grass) */}
        {!kit && (
          <div
            className="absolute left-0 right-0 bottom-0"
            style={{
              height: "14%",
              background: scene.floor,
              boxShadow: "inset 0 2px 0 rgba(0,0,0,0.4)",
            }}
          />
        )}

        {/* A couple of ambient tools, kept subtle + out of the rocket's way.
            (Rocket only — the kit board is emoji-free; the stadium is the
            ambience.) */}
        {!kit && (
          <>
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
          </>
        )}

        {/* Rocket silhouette, large + centered, fills most of the box. The
         *  kid's nose / body / fins guide rings sit on top of it so empty
         *  slots read as "places to describe parts of THIS rocket". Once the
         *  single combined AI image lands (the "rocket" composite), the
         *  silhouette is hidden so the painted rocket has the spotlight. */}
        {!fills.rocket && (kit ? <KitTemplateCanvas fills={fills} loading={loading} /> : <RocketSilhouette accent={scene.accent} />)}

        {/* Per-part guide rings (nose / body / fins). They show while the kid
         *  is describing parts + while the one combined image generates. Once
         *  the composite rocket lands it renders separately (full-box white
         *  card, below), so we hide the rings then. The "rocket" slot itself
         *  never renders in this loop. */}
        {(Object.keys(SLOT_LAYOUT) as WorkshopSlotId[])
          .filter((slotId) => {
            if (kit) return false;                 // kit mode: KitTemplateCanvas chips own the slot states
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
                    <OptImage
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
                          "A painted sticker couldn't load, make sure the 'class-lab' storage bucket exists and is set to Public.",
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
                  // Shimmering skeleton, no rotating emoji. A soft moving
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

        {/* Combined rocket, the kid's three part descriptions stitched into
         *  ONE AI image. The PNG is transparent, so we mount it on a white
         *  card that fills the box (an art-print on an easel), instead of a
         *  small cut-off sticker floating over the dark workshop. */}
        {fills.rocket && (
          <div className="absolute inset-0 z-10 flex items-center justify-center p-[5%] animate-fab-pop">
            {fills.rocket.imageUrl ? (
              kit ? (
                <KitFlipCard
                  frontUrl={fills.rocket.imageUrl}
                  backUrl={fills.rocket?.backUrl ?? null}
                  backLoading={kitBackLoading}
                  print={kitPrint}
                  flipped={flipped}
                  onFlip={() => setFlipped((f) => !f)}
                  squarePx={squarePx}
                  onFrontError={() => {
                    setFills((prev) => {
                      const cur = prev.rocket;
                      if (!cur?.imageUrl) return prev;
                      return { ...prev, rocket: { error: "couldn't load your kit", prompt: cur.prompt } };
                    });
                    setErrorBanner("Your kit couldn't load — press Play to try again.");
                  }}
                />
              ) : (
                <div
                  className="relative w-full h-full rounded-2xl overflow-hidden flex items-center justify-center"
                  style={{
                    background: "#ffffff",
                    boxShadow: "0 14px 32px rgba(0,0,0,0.45), inset 0 0 0 3px rgba(255,255,255,0.9)",
                  }}
                >
                  <OptImage
                    src={fills.rocket.imageUrl}
                    alt="Your painted rocket"
                    className="w-full h-full object-contain"
                    draggable={false}
                    onError={() => {
                      setFills((prev) => {
                        const cur = prev.rocket;
                        if (!cur?.imageUrl) return prev;
                        return { ...prev, rocket: { error: "couldn't load the painted rocket", prompt: cur.prompt } };
                      });
                      setErrorBanner(
                        "The painted rocket couldn't load — press Play to try again.",
                      );
                    }}
                  />
                </div>
              )
            ) : fills.rocket.error ? (
              <div
                className="w-full h-full rounded-2xl flex flex-col items-center justify-center gap-2 text-center px-6"
                style={{ border: "3px solid #f87171", background: "rgba(239,68,68,0.18)", color: "#fecaca" }}
                title={`AI couldn't paint "${fills.rocket.prompt ?? (kit ? "your kit" : "your rocket")}"`}
              >
                <span className="text-[40px]" aria-hidden>⚠️</span>
                <span className="text-[13px] font-extrabold">AI couldn't paint that, press Play to try again</span>
              </div>
            ) : null}
          </div>
        )}

        {/* Reveal overlay, fires once when the last required slot fills.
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

        {/* AI failure banner, persistent so a parent/teacher can read the
            actual server error (the kid sees the per-slot ⚠️). Dismiss via
            the × on the right. Anchored to the top so it doesn't fight the
            goal hint at the bottom. */}
        {/* "Painting your rocket…", shows while the single combined AI image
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
              AI couldn't paint that, {errorBanner}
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

        {/* Goal hint — centered along the bottom. */}
        {config.goalHint && (
          <div
            className="absolute left-1/2 -translate-x-1/2 bottom-3 px-3 py-1.5 rounded-full text-[11px] font-bold backdrop-blur-md whitespace-nowrap"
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

/** Rocket silhouette, a stylized rocket shape drawn with SVG. Sits behind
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
/** KIT DESIGNER canvas (owner feedback: "could have been a jersey image with
 *  labels") — a real blank-jersey TEMPLATE image as the board, with three
 *  labeled callout chips wired to their zones by leader lines:
 *    🎨 Colours → the whole shirt   🧵 Pattern → the torso   🛡️ Badge → the chest
 *  Chips live-track the slot states (empty → pulsing "describe it!", loading →
 *  shimmer, filled → the kid's own words, error → red). Replaces the old
 *  rocket-geometry rings + ghost wireframe. */
/** The finished kit as a flippable card: the AI-drawn FRONT (colours + pattern
 *  + badge) and BACK (same shirt from behind) with the kid's crisp name + number
 *  printed on the back, like a real jersey. When there's no back image (older
 *  run / back gen failed) it degrades to a single front face with the name on
 *  it, so the name is never lost. */
function KitFlipCard({
  frontUrl,
  backUrl,
  print,
  flipped,
  onFlip,
  squarePx,
  onFrontError,
  backLoading = false,
}: {
  frontUrl: string;
  backUrl: string | null;
  print: { name: string; number: number } | null;
  flipped: boolean;
  onFlip: () => void;
  squarePx: number;
  onFrontError: () => void;
  /** True while the back face is still generating — shows the "painting the
   *  back…" pill so the kid knows a flip is coming. */
  backLoading?: boolean;
}) {
  const glow = (
    <div
      aria-hidden
      className="absolute left-1/2 -translate-x-1/2 pointer-events-none"
      style={{ top: "-12%", width: "70%", height: "58%", background: "radial-gradient(ellipse at 50% 0%, rgba(255,244,200,0.5) 0%, transparent 68%)" }}
    />
  );
  const nameTag =
    print && (!!print.name || print.number > 0) ? (
      <div
        className="absolute left-1/2 -translate-x-1/2 pointer-events-none flex items-baseline gap-2 px-5 py-2 rounded-2xl animate-fab-pop"
        style={{ bottom: "16%", background: "rgba(255,255,255,0.94)", border: "2px solid rgba(255,215,90,0.9)", boxShadow: "0 10px 26px rgba(0,0,0,0.45)" }}
      >
        {print.name && (
          <span style={{ fontWeight: 900, letterSpacing: "0.12em", fontSize: (squarePx || 320) * 0.045, color: "#1e2440" }}>{print.name}</span>
        )}
        {print.number > 0 && (
          <span style={{ fontWeight: 900, fontSize: (squarePx || 320) * 0.055, color: "#b47f11" }}>Nº {print.number}</span>
        )}
      </div>
    ) : null;

  // No back face → the original single-image behaviour, name printed on front.
  // While the back is still painting, a pulsing pill (where the flip control
  // will appear) tells the kid MORE is coming — no dead-end silence.
  if (!backUrl) {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        {glow}
        <OptImage src={frontUrl} alt="Your kit" className="h-[78%] w-auto object-contain relative" draggable={false} onError={onFrontError} />
        {print && (!!print.name || print.number > 0) && (
          <div
            className="absolute left-1/2 -translate-x-1/2 pointer-events-none flex items-baseline gap-2 px-5 py-2 rounded-2xl animate-fab-pop"
            style={{ bottom: "4%", background: "rgba(255,255,255,0.94)", border: "2px solid rgba(255,215,90,0.9)", boxShadow: "0 10px 26px rgba(0,0,0,0.45)" }}
          >
            {print.name && (
              <span style={{ fontWeight: 900, letterSpacing: "0.12em", fontSize: (squarePx || 320) * 0.045, color: "#1e2440" }}>{print.name}</span>
            )}
            {print.number > 0 && (
              <span style={{ fontWeight: 900, fontSize: (squarePx || 320) * 0.055, color: "#b47f11" }}>Nº {print.number}</span>
            )}
          </div>
        )}
        {backLoading && (
          <div
            className="absolute bottom-[3%] left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-extrabold pointer-events-none"
            style={{
              background: "rgba(255,255,255,0.92)",
              color: "#5b21b6",
              border: "2px dashed rgba(139,92,246,0.75)",
              boxShadow: "0 8px 20px rgba(0,0,0,0.35)",
              animation: "ws-backload-pulse 1.4s ease-in-out infinite",
            }}
          >
            <span aria-hidden>🎨</span> Painting the back of your shirt…
            <style>{`@keyframes ws-backload-pulse { 0%, 100% { opacity: 0.75; } 50% { opacity: 1; } }`}</style>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex items-center justify-center" style={{ perspective: 1400 }}>
      {glow}
      {/* The rotating card is a DIRECT child of the perspective element (above)
          so the 3D foreshortening actually applies, and a <div> (not a <button>)
          so the browser never flattens/clips the preserve-3d transform. The pill
          below is the real button; the card is a keyboard-operable tap target. */}
      <div
        role="button"
        tabIndex={0}
        aria-label={flipped ? "Show the front of your kit" : "Show the back of your kit"}
        onClick={onFlip}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onFlip(); } }}
        className="relative cursor-pointer"
        style={{
          width: "80%",
          height: "80%",
          transformStyle: "preserve-3d",
          transition: "transform 0.7s cubic-bezier(0.22,1,0.36,1)",
          transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        {/* FRONT — colours / pattern / badge */}
        <div className="absolute inset-0 flex items-center justify-center" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
          <OptImage src={frontUrl} alt="Your kit, front" className="max-h-full max-w-full w-auto h-auto object-contain" draggable={false} onError={onFrontError} />
        </div>
        {/* BACK — same shirt from behind + the kid's name & number */}
        <div className="absolute inset-0 flex items-center justify-center" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
          <OptImage src={backUrl} alt="Your kit, back" className="max-h-full max-w-full w-auto h-auto object-contain" draggable={false} />
          {nameTag}
        </div>
      </div>
      {/* Flip hint / control — always visible so the kid knows there's a back. */}
      <button
        type="button"
        onClick={onFlip}
        className="absolute bottom-[3%] left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-extrabold press-bounce"
        style={{ background: "rgba(255,255,255,0.95)", color: "#1e2440", border: "2px solid rgba(255,215,90,0.95)", boxShadow: "0 8px 20px rgba(0,0,0,0.4)" }}
      >
        <span aria-hidden>↻</span> {flipped ? "See the front" : "See the back"}
      </button>
    </div>
  );
}

function KitTemplateCanvas({
  fills,
  loading,
}: {
  fills: Partial<Record<WorkshopSlotId, WorkshopSlotFill>>;
  loading: Partial<Record<WorkshopSlotId, WorkshopSlotLoading>>;
}) {
  const ZONES: {
    id: WorkshopSlotId;
    icon: string;
    label: string;
    /** chip centre + the point on the shirt its leader line touches (% space) */
    chip: { x: number; y: number };
    target: { x: number; y: number };
  }[] = [
    { id: "nose", icon: "🎨", label: "Colours", chip: { x: 15, y: 24 }, target: { x: 36, y: 33 } },
    { id: "fins", icon: "🛡️", label: "Badge",   chip: { x: 15, y: 62 }, target: { x: 42, y: 42 } },
    { id: "body", icon: "🧵", label: "Pattern", chip: { x: 85, y: 40 }, target: { x: 60, y: 52 } },
  ];
  return (
    <div className="absolute inset-0" aria-hidden>
      {/* the blank template — the canvas the kid's words will fill. Hand-drawn
          SVG (not AI art): deterministic, crisp at any size, true alpha, and
          it matches the flat-vector sprite family. */}
      <svg
        viewBox="0 0 200 190"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none"
        style={{ height: "66%", filter: "drop-shadow(0 12px 26px rgba(0,0,0,0.45))" }}
        aria-hidden
      >
        {/* body + sleeves, one silhouette */}
        <path
          d="M63 22 L84 12 Q100 20 116 12 L137 22 L172 40 Q178 44 176 52 L166 76 Q164 83 156 81 L142 74 L142 158 Q142 168 132 168 L68 168 Q58 168 58 158 L58 74 L44 81 Q36 83 34 76 L24 52 Q22 44 28 40 Z"
          fill="#f7f9fc"
          stroke="#2b3350"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        {/* crew collar */}
        <path d="M84 12 Q100 30 116 12 Q100 22 84 12 Z" fill="#dde4f0" stroke="#2b3350" strokeWidth="4.5" strokeLinejoin="round" />
        {/* sleeve cuffs */}
        <path d="M162 66 L172 42" stroke="#c9d3e6" strokeWidth="4" strokeLinecap="round" />
        <path d="M38 66 L28 42" stroke="#c9d3e6" strokeWidth="4" strokeLinecap="round" />
        {/* soft fold hints */}
        <path d="M74 92 Q80 120 76 148" stroke="#dbe2ef" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M126 92 Q120 120 124 148" stroke="#dbe2ef" strokeWidth="4" strokeLinecap="round" fill="none" />
      </svg>
      {/* leader lines, chip → zone */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
        {ZONES.map((z) => (
          <line
            key={z.id}
            x1={z.chip.x} y1={z.chip.y} x2={z.target.x} y2={z.target.y}
            stroke="rgba(255,255,255,0.55)" strokeWidth="0.35" strokeDasharray="1.4 1.1"
          />
        ))}
      </svg>
      {/* zone dots on the shirt */}
      {ZONES.map((z) => (
        <span
          key={`dot-${z.id}`}
          className="absolute rounded-full"
          style={{
            left: `${z.target.x}%`, top: `${z.target.y}%`, width: 10, height: 10,
            transform: "translate(-50%,-50%)",
            background: "#fff", border: "2.5px solid #22d3ee",
            boxShadow: "0 0 8px rgba(34,211,238,0.8)",
          }}
        />
      ))}
      {/* callout chips with live slot state */}
      {ZONES.map((z) => {
        const fill = fills[z.id];
        const isLoading = !!loading[z.id];
        const done = !!(fill?.emoji || fill?.imageUrl || fill?.prompt) && !fill?.error;
        const failed = !!fill?.error;
        return (
          <div
            key={`chip-${z.id}`}
            className="absolute flex flex-col items-center gap-0.5 text-center"
            style={{
              left: `${z.chip.x}%`, top: `${z.chip.y}%`,
              transform: "translate(-50%,-50%)", width: "24%", minWidth: 92,
            }}
          >
            <div
              className="w-full px-2 py-1.5 rounded-xl overflow-hidden relative"
              style={{
                background: failed ? "rgba(239,68,68,0.24)" : done ? "rgba(34,197,94,0.20)" : "rgba(17,17,27,0.62)",
                border: failed ? "2px solid #f87171" : done ? "2px solid #4ade80" : "2px dashed rgba(34,211,238,0.9)",
                animation: !done && !failed && !isLoading ? "ws-slot-pulse 1.8s ease-in-out infinite" : undefined,
                backdropFilter: "blur(3px)",
              }}
            >
              {isLoading && (
                <div
                  className="absolute inset-0"
                  style={{
                    background: "linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.35) 50%, transparent 70%)",
                    backgroundSize: "200% 100%",
                    animation: "ws-shimmer 1.4s linear infinite",
                  }}
                />
              )}
              <div className="relative text-[11px] font-extrabold uppercase tracking-wider" style={{ color: failed ? "#fecaca" : done ? "#bbf7d0" : "#67e8f9" }}>
                {z.icon} {z.label}
              </div>
              <div className="relative text-[10.5px] font-bold leading-tight truncate" style={{ color: "rgba(255,255,255,0.92)" }}>
                {failed ? "AI could not draw it — try again" : done ? `“${(fill?.prompt ?? "").slice(0, 26)}”` : isLoading ? "painting…" : "describe it in BlockLab!"}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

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
