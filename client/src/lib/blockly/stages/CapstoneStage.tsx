/**
 * CapstoneStage — the "Connected-Build" stage (L10 "Home at Last").
 *
 * The defining property, and the exact thing every OTHER stage cannot do: ONE
 * artifact scene is on screen the whole lesson, starts bare, and each build
 * step's code adds a PERMANENT piece that accumulates and never resets between
 * steps. Every other stage is a reset-per-step board (AppLabPanel calls
 * `reset()` on step change, wiping back to that step's config). The capstone
 * inverts this.
 *
 * The load-bearing choice (see docs/adr-capstone-connected-build.md §2, §4):
 * the accumulated look is DERIVED from the persisted `wonTaskIds` set, NOT held
 * in throwaway component state and NOT stored in `appLabProjects` (which does
 * not restore cross-device). This is the same pattern the pizzeria uses to keep
 * its window full across reloads (`railSeatsFor`, SproutSidebar.tsx). Deriving
 * from `wonTaskIds` (union-synced across devices) makes the artifact
 * device-portable and self-healing: reconstruct `priorDecor` on every mount
 * from which build steps the child has genuinely WON.
 *
 * `reset()` is the key departure from `MazeStage.reset()`: it clears ONLY the
 * piece THIS step's current run just placed, then lets the derived prior decor
 * (from `wonTaskIds`) stand. It never wipes the accumulated artifact.
 *
 * RENDER: the pieces sit on the real home-cutaway backdrop
 * (/tiny/l10world/home-cutaway.jpg), pinned with a COVER-fit rect exactly like
 * PizzaStage's `useCoverRect` (JS-px measured, bottom-biased so the floor stays
 * glued), and every piece is positioned as a FRACTION of that pinned rect (the
 * region anchors live in `A` below so Suneet can tweak them). The STRUCTURE is
 * drawn so a child SEES it: 2 walls × 3 lantern hooks (the nested loop), 6 plate
 * spots along the table (taken spots hold a cup, empty spots take a plate — the
 * if/else), a light garland swag across the rafters, and a cheese pile on the
 * table. Logic/handlers/getResult/forcing are UNCHANGED — this is render-only.
 */

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/store";
import type { StageHandlers } from "../worker";

/** One build step's declared piece — mirrors the strict `CapstoneConfig` in
 *  client/src/data/projects/schema.ts. Kept in lockstep with that schema. */
export type CapstonePiece = "lights" | "cheese" | "lanterns" | "plates" | "music";

export type CapstoneConfig = {
  piece: CapstonePiece;
  scene?: "house";
  artifact?: "house";
  count?: number;
  slots?: number;
  /** STRUCTURED nested-loop geometry (lanterns). When both are set the home has
   *  `walls` walls of `hooks` hooks and a cursor: `hangLantern` fills the hook +
   *  advances, and THROWS past the last hook ("that wall is full!"); `nextWall`
   *  resets the hook + advances the wall. Only a loop-inside-a-loop wins. */
  walls?: number;
  hooks?: number;
  /** STRUCTURED if-else pattern (plates). A fixed, deterministic taken/empty
   *  table: `setPlate` THROWS on a taken spot, `skipSpot` steps past it, the
   *  `spotTaken` sensor reads the current spot. Only a looped if/else wins. */
  spotsPattern?: Array<"empty" | "taken">;
  requireBlockType?: string[];
  maxBlocks?: number;
  gateCount?: number;
  forcingHint?: string;
  varLabel?: string;
  final?: boolean;
  assets?: {
    backdrop?: string;
    lights?: string;
    cheese?: string;
    lantern?: string;
    plate?: string;
    music?: string;
  };
};

export type CapstoneResult = "win" | "lose" | "running";

export type CapstoneStageRef = {
  handlers: StageHandlers;
  /** Clears ONLY this step's just-placed piece; prior (derived) decor stands. */
  reset(): void;
  /** "win" once THIS step's target piece is placed by the current run. */
  getResult(): CapstoneResult;
};

/** One build step of a capstone lesson, distilled from the project JSON. */
type BuildStep = { id: string; piece: CapstonePiece; count: number };

/** The permanent decor accumulated onto the artifact. Every field is a pure
 *  function of which build steps have been won (+ what the current run has
 *  placed so far). Booleans for one-shot pieces (lights, music); counts for
 *  pieces the child builds up (cheese wedges, lanterns, plates). */
type Decor = { lights: boolean; cheese: number; lanterns: number; plates: number; music: boolean };

/** The count a piece step targets (cheese: how many wedges fill the table). */
function targetOf(cfg: { gateCount?: number; count?: number }): number {
  return cfg.gateCount ?? cfg.count ?? 1;
}

/* ── RENDER constants (pure presentation — no logic depends on these) ─────────
 *  The pinned backdrop + the piece sprites on disk. */
const BACKDROP = "/tiny/l10world/home-cutaway.jpg";
const BACKDROP_ASPECT = 1376 / 768; // home-cutaway.jpg is 16:9-ish (w/h)
const SPRITE = {
  lantern: "/tiny/assets/pib-prop-lamp.png", // lights garland bulbs + wall lanterns
  cheese: "/tiny/assets/pib-target-cheese.png",
  plate: "/tiny/assets/pib-sink-plates.png",
  tiny: "/tiny/assets/pib-robot-mouse.png",
  pib: "/tiny/assets/pib-pib-bird.png",
};

/** REGION ANCHORS — every value is a FRACTION (%) of the pinned backdrop rect
 *  (x from left, y from top). Calibrated from the brief's cutaway regions;
 *  grouped here so Suneet can nudge them against the real render. */
const A = {
  // LIGHTS garland swag across the arched rafters (a drooping catenary).
  lights: { x0: 10, x1: 90, topY: 7, sag: 12, bulbs: 9 },
  // LANTERN walls: [left, right] centre x%; 3 hook y% (bottom → top).
  lanternWallX: [11.5, 88.5],
  lanternHookY: [64, 49, 34],
  // PLATE spots: 6 evenly-spaced spots across the round tabletop's front edge.
  plateY: 73,
  plateX0: 39,
  plateX1: 61,
  // CHEESE pile centre on the tabletop.
  cheeseCx: 50,
  cheeseCy: 67,
  // Glowing round WINDOW back-centre (party glow + music note bloom here).
  windowCx: 49,
  windowCy: 29,
  // FLOOR: where Tiny + Pib stand (feet at floorY).
  tinyX: 33,
  pibX: 64,
  floorY: 91,
};

/** Fallback taken/empty table pattern for the plate row when a non-plates step
 *  is showing already-won plates (config.spotsPattern is only present ON the
 *  plates step). Mirrors L10's "set-every-place" pattern. */
const DEFAULT_SPOTS: Array<"empty" | "taken"> = ["taken", "empty", "empty", "taken", "taken", "empty"];

/** Pile offsets (%, relative to the cheese centre) for up to 8 cheese wheels. */
const CHEESE_SLOTS = [
  { dx: -8, dy: 3.5 }, { dx: -2.7, dy: 3.5 }, { dx: 2.7, dy: 3.5 }, { dx: 8, dy: 3.5 },
  { dx: -5.3, dy: -0.4 }, { dx: 0, dy: -0.4 }, { dx: 5.3, dy: -0.4 },
  { dx: -2.7, dy: -4.2 },
];

/** Measure a container and return a COVER rect of the given aspect (w/h): the
 *  image fills the box (may exceed it), centred horizontally and BOTTOM-biased
 *  vertically so the floor stays glued and only the roof/sky clips at the top.
 *  Ported verbatim from PizzaStage's `useCoverRect` (measure + rAF-retry that
 *  survives first-paint 0-boxes + any resize; JS px, NOT CSS container units —
 *  those collapse in Safari/FF under indefinite flex height, per CLAUDE.md). */
function useCoverRect<T extends HTMLElement>(ref: React.RefObject<T | null>, aspect: number) {
  const [rect, setRect] = useState({ left: 0, top: 0, w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let tries = 0;
    const measure = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      if (W === 0 || H === 0) return false;
      let w = W;
      let h = W / aspect;
      if (h < H) {
        h = H;
        w = H * aspect;
      }
      setRect({ left: (W - w) / 2, top: H - h, w, h }); // centre X, bottom-align Y
      return true;
    };
    const tick = () => {
      if (!measure() && tries++ < 180) raf = requestAnimationFrame(tick);
    };
    tick();
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [ref, aspect]);
  return rect;
}

export const CapstoneStage = forwardRef<
  CapstoneStageRef,
  { config: CapstoneConfig; projectId: string }
>(function CapstoneStage({ config, projectId }, ref) {
  // The persisted "genuinely solved" set for THIS project. Reactive: when a
  // build step is won (markTaskWon), this re-renders and the derived decor
  // grows. Device-portable + reload-safe (union-synced), the whole reason we
  // derive from it instead of storing placed pieces.
  const wonTaskIds = useStore((s) => s.projects[projectId]?.wonTaskIds);

  // The lesson's build steps (task id → piece + target). Loaded once from the
  // static project JSON (Vite-cached; already fetched by ProjectWorkspacePage
  // on mount), so the map that turns a won task id into a placed piece is
  // available without threading the whole lesson through AppLabPanel.
  const [buildSteps, setBuildSteps] = useState<BuildStep[]>([]);
  useEffect(() => {
    let cancelled = false;
    void import(`@/data/projects/${projectId}.json`)
      .then((m) => {
        if (cancelled) return;
        const tasks = (m.default as { tasks?: Array<{ id: string; stepType?: string; stageType?: string; conceptIds?: string[]; stageConfig?: CapstoneConfig }> }).tasks ?? [];
        const steps: BuildStep[] = [];
        for (const t of tasks) {
          if (t.stageType === "capstone" && t.stageConfig?.piece) {
            // A real capstone build step: its declared piece + target.
            steps.push({ id: t.id, piece: t.stageConfig.piece, count: targetOf(t.stageConfig) });
          } else if (t.stepType === "practice" && (t.conceptIds ?? []).includes("events")) {
            // The genuine EVENT lesson is kept on its own (sink) stage, because a
            // world-fired-event mechanic can't be honestly reproduced by the
            // accumulate-a-verb capstone model. Winning it still lights the music
            // piece on the home, so the child sees the music they started join
            // the finished party. (L10 has exactly one such step: "Play the Music".)
            steps.push({ id: t.id, piece: "music", count: 1 });
          }
        }
        setBuildSteps(steps);
      })
      .catch((e) => console.warn("[capstone] failed to load lesson build steps:", e));
    return () => { cancelled = true; };
  }, [projectId]);

  // ── PRIOR decor: reconstructed from the WON build steps. This is the crux ──
  const prior: Decor = useMemo(() => {
    const won = new Set(wonTaskIds ?? []);
    const d: Decor = { lights: false, cheese: 0, lanterns: 0, plates: 0, music: false };
    for (const step of buildSteps) {
      if (!won.has(step.id)) continue;
      if (step.piece === "lights") d.lights = true;
      else if (step.piece === "cheese") d.cheese += step.count;
      else if (step.piece === "lanterns") d.lanterns += step.count;
      else if (step.piece === "plates") d.plates += step.count;
      else if (step.piece === "music") d.music = true;
    }
    return d;
  }, [wonTaskIds, buildSteps]);

  // ── This-run state: the piece the CURRENT step's program has placed so far.
  // Refs drive the worker handlers (imperative, no re-render churn per light);
  // a mirrored state drives the render.
  const placedLightsRef = useRef(false);
  const placedCheeseRef = useRef(0);
  const placedLanternsRef = useRef(0);
  const placedPlatesRef = useRef(0);
  const placedMusicRef = useRef(false);
  // Vestigial "twinkle light" gaze sensor (sensor_light_on) from an earlier
  // freeze-dance design. NOT used by any live L10 task: the shipped if/else step
  // is "Set Every Place", which branches on the DETERMINISTIC spotTaken sensor
  // (see spotTaken() below), not this alternating light. Kept inert and harmless;
  // capstone-check.mjs guards that no structured plates toolbox ever exposes
  // sensor_light_on (the sim is blind to this alternating gaze).
  const lightOnRef = useRef(true);
  // ── STRUCTURED forcing state (only the structured lanterns/plates steps use
  // it; the free steps leave it inert). A wrong plan physically FAILS against
  // this geometry, exactly like a maze wall — see capstone-check.mjs, which
  // simulates the same rules to PROVE the intended program wins and the cheats
  // crash without the UI.
  // Lanterns: a cursor at (wall,hook) + per-wall fill counts. hangLantern fills
  // the cursor + advances the hook and REFUSES past the last hook (no wrap);
  // nextWall resets the hook + advances the wall.
  const lanternCursorRef = useRef<{ wall: number; hook: number }>({ wall: 0, hook: 0 });
  const lanternWallFillRef = useRef<number[]>([]);
  // Plates: a cursor across the fixed taken/empty pattern + the set of spots
  // that got a plate. setPlate THROWS on a taken spot; skipSpot steps past it.
  const plateCursorRef = useRef(0);
  const platedSpotsRef = useRef<Set<number>>(new Set());
  // (Re)initialise the structured cursors from the current step's config. Called
  // on every reset() (AppLabPanel resets the stage before each run + on step
  // change), so each RUN starts fresh at (wall 0, hook 0) / spot 0.
  const initStructured = () => {
    lanternCursorRef.current = { wall: 0, hook: 0 };
    lanternWallFillRef.current = config.walls ? Array(config.walls).fill(0) : [];
    plateCursorRef.current = 0;
    platedSpotsRef.current = new Set();
  };
  const [placedLights, setPlacedLights] = useState(false);
  const [placedCheese, setPlacedCheese] = useState(0);
  const [placedLanterns, setPlacedLanterns] = useState(0);
  const [placedPlates, setPlacedPlates] = useState(0);
  const [placedMusic, setPlacedMusic] = useState(false);

  // ── Rendered decor = union(prior, this-run). Prior never gets wiped, so the
  // artifact only ever grows. Count pieces use max() so re-running an already-won
  // step never double-counts (prior already holds the won total).
  const shownLights = prior.lights || placedLights;
  const shownCheese = Math.max(prior.cheese, placedCheese);
  const shownLanterns = Math.max(prior.lanterns, placedLanterns);
  const shownPlates = Math.max(prior.plates, placedPlates);
  const shownMusic = prior.music || placedMusic;

  const handlers: StageHandlers = useMemo(() => ({
    // Capstone build verbs — each adds a permanent piece to the artifact.
    stringLight: async () => {
      placedLightsRef.current = true;
      setPlacedLights(true);
    },
    placeCheese: async (n: number) => {
      placedCheeseRef.current += n;
      setPlacedCheese(placedCheeseRef.current);
    },
    hangLantern: async () => {
      // STRUCTURED (nested-loop step): fill the cursor's hook + advance; refuse
      // past the last hook so a flat `repeat W*H [hangLantern]` crashes on the
      // first wall. Absent walls/hooks ⇒ the free finale (any count is fine).
      if (config.walls != null && config.hooks != null) {
        const { wall, hook } = lanternCursorRef.current;
        if (wall >= config.walls) throw new Error("There are no more walls to deck! 🧱");
        if (hook >= config.hooks) throw new Error("That wall is full! Go to the next wall. 🧱");
        lanternWallFillRef.current[wall] += 1;
        lanternCursorRef.current.hook = hook + 1;
      }
      placedLanternsRef.current += 1;
      setPlacedLanterns(placedLanternsRef.current);
    },
    // STRUCTURED lanterns: reset the hook cursor + step to the next wall. This
    // is the block that makes a loop-inside-a-loop the tidy path.
    nextWall: async () => {
      lanternCursorRef.current = { wall: lanternCursorRef.current.wall + 1, hook: 0 };
    },
    setPlate: async () => {
      // STRUCTURED (if-else step): set a plate at the cursor + advance, but FAIL
      // on a taken spot so a flat `repeat N [setPlate]` crashes on the first one.
      // Absent spotsPattern ⇒ the free accumulate model.
      if (config.spotsPattern != null) {
        const pat = config.spotsPattern;
        const i = plateCursorRef.current;
        if (i >= pat.length) throw new Error("There are no more spots at the table! 🍽️");
        if (pat[i] === "taken") throw new Error("Something's already there! Skip that spot. 🍽️");
        platedSpotsRef.current.add(i);
        plateCursorRef.current = i + 1;
      }
      placedPlatesRef.current += 1;
      setPlacedPlates(placedPlatesRef.current);
    },
    // STRUCTURED plates: step past the current spot WITHOUT setting a plate —
    // the else-forcing partner of setPlate. A one-branch `if` that only skips
    // leaves the empty spots bare (getResult stays "lose").
    skipSpot: async () => {
      const len = config.spotsPattern?.length ?? Number.POSITIVE_INFINITY;
      if (plateCursorRef.current < len) plateCursorRef.current += 1;
    },
    // STRUCTURED plates sensor: is the CURRENT table spot already taken?
    // Deterministic from the fixed pattern, so the child's if/else really
    // branches. Off the pattern (or on a free step) ⇒ false (run the else).
    spotTaken: async () => {
      const pat = config.spotsPattern;
      const i = plateCursorRef.current;
      if (!pat || i >= pat.length) return false;
      return pat[i] === "taken";
    },
    startMusic: async () => {
      placedMusicRef.current = true;
      setPlacedMusic(true);
    },
    // The plates step's light sensor (`sensor_light_on` → rt.catLooking()).
    // Alternates each read so `if the light is on → hold still, else → set a
    // plate` truly branches. Guard-generic, only the plates step exposes it.
    catLooking: async () => {
      const on = lightOnRef.current;
      lightOnRef.current = !on;
      return on;
    },
    // `tiny_wait` ("hold still") — the freeze branch does nothing here. No-op.
    wait: async () => {},
    // No-op sprite/maze primitives so a stray block never crashes the worker.
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    showAnswerButtons: async () => false,
    bumpScore: () => {},
    resetScore: () => {},
    celebrate: async () => {},
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [config]);

  useImperativeHandle(ref, () => ({
    handlers,
    reset() {
      // KEY DEPARTURE from MazeStage.reset(): clear ONLY this run's just-placed
      // piece. Prior decor is derived from wonTaskIds (via `prior`), so it
      // stands untouched, the accumulated artifact is never wiped.
      placedLightsRef.current = false;
      placedCheeseRef.current = 0;
      placedLanternsRef.current = 0;
      placedPlatesRef.current = 0;
      placedMusicRef.current = false;
      lightOnRef.current = true;
      initStructured();
      setPlacedLights(false);
      setPlacedCheese(0);
      setPlacedLanterns(0);
      setPlacedPlates(0);
      setPlacedMusic(false);
    },
    getResult() {
      // Win once THIS step's target piece is placed by the current run.
      // (Concept forcing — the loop for lights, the count for cheese — is
      // enforced separately by AppLabPanel via requireBlockType/masteryStars;
      // getResult only judges whether the piece landed.)
      if (config.piece === "lights") {
        return placedLightsRef.current ? "win" : "lose";
      }
      if (config.piece === "cheese") {
        return placedCheeseRef.current >= targetOf(config) ? "win" : "lose";
      }
      if (config.piece === "lanterns") {
        // STRUCTURED: win only when EVERY wall is fully hooked (a flat loop
        // crashes on the first wall; a flat stacked-body loop overflows the
        // block budget). Free finale: any count up to the target is fine.
        if (config.walls != null && config.hooks != null) {
          const fill = lanternWallFillRef.current;
          const full = fill.length === config.walls && fill.every((n) => n === config.hooks);
          return full ? "win" : "lose";
        }
        return placedLanternsRef.current >= targetOf(config) ? "win" : "lose";
      }
      if (config.piece === "plates") {
        // STRUCTURED: win only when EVERY empty spot has a plate. A one-branch
        // `if` that only skips leaves empties bare → "lose"; a flat setPlate
        // spam crashed mid-run before ever reaching here.
        if (config.spotsPattern != null) {
          const done = config.spotsPattern.every((s, i) => s === "taken" || platedSpotsRef.current.has(i));
          return done ? "win" : "lose";
        }
        return placedPlatesRef.current >= targetOf(config) ? "win" : "lose";
      }
      if (config.piece === "music") {
        return placedMusicRef.current ? "win" : "lose";
      }
      return "lose";
    },
  }), [handlers, config]);

  // ── RENDER (only) — pieces on the pinned home-cutaway backdrop ─────────────
  const wrapRef = useRef<HTMLDivElement>(null);
  const rect = useCoverRect(wrapRef, BACKDROP_ASPECT);
  const u = rect.w; // 1 unit basis = pinned-rect width in px; sprites scale off it

  const cheeseTarget = config.piece === "cheese" ? targetOf(config) : 0;
  const lanternTarget = config.piece === "lanterns" ? targetOf(config) : 0;
  const plateTarget = config.piece === "plates" ? targetOf(config) : 0;
  const isBare = !shownLights && shownCheese === 0 && shownLanterns === 0 && shownPlates === 0 && !shownMusic;

  // LANTERN GEOMETRY — DERIVED from the same config.walls/config.hooks that the
  // forcing reads (see hangLantern/getResult), so the STRUCTURE the child sees
  // can never silently diverge from the structure the level forces. Falls back
  // to the hand-calibrated 2×3 anchors when a step declares no walls/hooks (the
  // free finale). If Suneet retunes walls/hooks in the JSON, HOOK_TOTAL and the
  // hook loop below follow automatically.
  const LANTERN_WALLS = config.walls ?? A.lanternWallX.length; // default 2
  const LANTERN_HOOKS = config.hooks ?? A.lanternHookY.length; // default 3
  const HOOK_TOTAL = LANTERN_WALLS * LANTERN_HOOKS;
  // Wall centre x% / hook y%. When the config matches the hand-placed anchors
  // (the shipped 2×3 case) we use them verbatim, so the render is pixel-identical
  // to the calibrated placement; only a retune BEYOND the anchor count falls back
  // to an even spread between the outer anchors so every hook still lands on-frame
  // (Suneet then re-anchors A.lanternWallX/lanternHookY to taste).
  const wallXOf = (wall: number) => {
    const a = A.lanternWallX;
    if (LANTERN_WALLS <= a.length) return a[wall];
    const lo = a[0], hi = a[a.length - 1];
    return LANTERN_WALLS > 1 ? lo + (wall * (hi - lo)) / (LANTERN_WALLS - 1) : lo;
  };
  const hookYOf = (hook: number) => {
    const a = A.lanternHookY;
    if (LANTERN_HOOKS <= a.length) return a[hook];
    const lo = a[0], hi = a[a.length - 1];
    return LANTERN_HOOKS > 1 ? lo + (hook * (hi - lo)) / (LANTERN_HOOKS - 1) : lo;
  };

  // LANTERNS: fill the hooks bottom-up, left wall then right (the nested-loop
  // order). Cap at the physical hook count; the current cursor hook is the next
  // empty one while this is the active lantern step. (Render-only derivation
  // from the shown count — the real cursor lives in lanternCursorRef, untouched.)
  const lanternFilled = Math.min(HOOK_TOTAL, shownLanterns);
  const lanternCursor = config.piece === "lanterns" && lanternFilled < HOOK_TOTAL ? lanternFilled : -1;

  // PLATES: a fixed taken/empty table. Empty spots take a plate in index order;
  // the current cursor is the next empty spot while this is the active plates step.
  const platePattern = config.spotsPattern ?? DEFAULT_SPOTS;
  const emptySpotIdx = platePattern.flatMap((s, i) => (s === "empty" ? [i] : []));
  const platesSet = Math.min(emptySpotIdx.length, shownPlates);
  const plateCursorIdx = config.piece === "plates" && platesSet < emptySpotIdx.length ? emptySpotIdx[platesSet] : -1;

  // CHEESE: wheels piled on the tabletop; faint ghost wheels show the remaining
  // target slots (like the old flat render, now real sprites on the table).
  const cheeseShown = Math.min(shownCheese, CHEESE_SLOTS.length);
  const cheeseGhost = Math.min(Math.max(cheeseTarget, shownCheese), CHEESE_SLOTS.length);

  // CELEBRATE: this step's target piece just landed by the current run → the
  // window blooms + Tiny and Pib cheer. (Read-only mirror of getResult's shape;
  // it never feeds back into the win logic.)
  const justWon =
    config.piece === "lights" ? placedLights
    : config.piece === "cheese" ? placedCheese >= cheeseTarget
    : config.piece === "lanterns" ? placedLanterns >= lanternTarget
    : config.piece === "plates" ? placedPlates >= plateTarget
    : false;

  // Spread the spots evenly across the tabletop front edge, tracking the ACTUAL
  // pattern length (not a hardcoded 6-spot / divide-by-5) so a retuned
  // spotsPattern of any length still spaces correctly. (Guard div-by-zero.)
  const plateSpan = Math.max(1, platePattern.length - 1);
  const plateXOf = (i: number) => A.plateX0 + (i * (A.plateX1 - A.plateX0)) / plateSpan;

  return (
    <div
      ref={wrapRef}
      className="relative h-full w-full overflow-hidden"
      style={{ background: "#241a12" }}
    >
      {/* the pinned COVER backdrop rect — the home maps 1:1, pieces anchor to
          fractions of it, bottom-biased so the wood floor stays glued */}
      <div className="absolute overflow-hidden" style={{ left: rect.left, top: rect.top, width: rect.w, height: rect.h }}>
        <img src={BACKDROP} alt="" draggable={false} className="absolute inset-0 w-full h-full" />

        {rect.w > 0 && (
          <>
            {/* WINDOW party glow — a warm bloom behind the round window; subtle
                when music is on, blooms bright when the step is finished */}
            {(shownMusic || justWon) && (
              <div
                aria-hidden
                className="absolute pointer-events-none"
                style={{
                  left: `${A.windowCx}%`, top: `${A.windowCy}%`,
                  width: u * 0.34, height: u * 0.34, transform: "translate(-50%,-50%)",
                  borderRadius: "50%",
                  background: "radial-gradient(circle, rgba(255,214,130,0.85), transparent 66%)",
                  filter: "blur(8px)", mixBlendMode: "screen",
                  opacity: justWon ? 1 : 0.5, transition: "opacity 0.8s ease",
                }}
              />
            )}

            {/* LIGHTS — a garland swag across the rafters (a drooping wire +
                bulbs that glow in a staggered ripple, filling bulb-by-bulb) */}
            {(config.piece === "lights" || shownLights) && (
              <>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden>
                  <path
                    d={`M ${A.lights.x0} ${A.lights.topY} Q 50 ${A.lights.topY + 2 * A.lights.sag} ${A.lights.x1} ${A.lights.topY}`}
                    fill="none" stroke="rgba(40,26,14,0.55)" strokeWidth="1.4" vectorEffect="non-scaling-stroke"
                  />
                </svg>
                {Array.from({ length: A.lights.bulbs }).map((_, i) => {
                  const t = i / (A.lights.bulbs - 1);
                  const x = A.lights.x0 + t * (A.lights.x1 - A.lights.x0);
                  const y = A.lights.topY + A.lights.sag * 4 * t * (1 - t);
                  return (
                    <img
                      key={`bulb${i}`}
                      src={SPRITE.lantern}
                      alt=""
                      draggable={false}
                      className="absolute"
                      style={{
                        left: `${x}%`, top: `${y}%`, width: u * 0.032, height: u * 0.032,
                        transform: "translate(-50%,-50%)",
                        filter: "drop-shadow(0 0 6px rgba(255,225,140,0.9))",
                        animation: `cap-bulb 2.4s ease-in-out ${(i * 0.13).toFixed(2)}s infinite`,
                      }}
                    />
                  );
                })}
              </>
            )}

            {/* LANTERN HOOKS — 2 walls × 3 hooks (the nested loop). Empty hook = a
                peg; filled hook = a lantern sprite; the cursor hook is haloed */}
            {(config.piece === "lanterns" || shownLanterns > 0) &&
              Array.from({ length: HOOK_TOTAL }).map((_, g) => {
                const wall = Math.floor(g / LANTERN_HOOKS);
                const hook = g % LANTERN_HOOKS;
                const x = wallXOf(wall);
                const y = hookYOf(hook);
                const filled = g < lanternFilled;
                const isCursor = g === lanternCursor;
                return (
                  <div key={`hook${g}`} className="absolute" style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%,-50%)" }}>
                    {isCursor && (
                      <div
                        aria-hidden
                        className="absolute"
                        style={{
                          left: "50%", top: "50%", width: u * 0.09, height: u * 0.09,
                          transform: "translate(-50%,-50%)", borderRadius: "50%",
                          background: "radial-gradient(circle, rgba(255,224,130,0.75), transparent 70%)",
                          animation: "cap-pulse 1.1s ease-in-out infinite",
                        }}
                      />
                    )}
                    {filled ? (
                      <img
                        src={SPRITE.lantern}
                        alt=""
                        draggable={false}
                        style={{ position: "relative", width: u * 0.06, height: u * 0.06, display: "block", filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.35))" }}
                      />
                    ) : (
                      <div
                        style={{
                          position: "relative", width: u * 0.018, height: u * 0.018, borderRadius: "50%",
                          background: "rgba(90,58,28,0.6)", boxShadow: "0 0 0 2px rgba(255,240,210,0.25)",
                        }}
                      />
                    )}
                  </div>
                );
              })}

            {/* CHEESE — wheels piling on the tabletop; ghost wheels show the target */}
            {(config.piece === "cheese" || shownCheese > 0) &&
              CHEESE_SLOTS.slice(0, cheeseGhost).map((sl, i) => {
                const on = i < cheeseShown;
                return (
                  <img
                    key={`cheese${i}`}
                    src={SPRITE.cheese}
                    alt=""
                    draggable={false}
                    className="absolute"
                    style={{
                      left: `${A.cheeseCx + sl.dx}%`, top: `${A.cheeseCy + sl.dy}%`,
                      width: u * 0.08, height: u * 0.08, transform: "translate(-50%,-50%)",
                      opacity: on ? 1 : 0.18,
                      filter: on ? "drop-shadow(0 3px 4px rgba(0,0,0,0.35))" : "none",
                    }}
                  />
                );
              })}

            {/* PLATE SPOTS — 6 along the table. Taken spot = a cup marker; empty
                spot = a faint outline that fills with a plate; cursor is haloed */}
            {(config.piece === "plates" || shownPlates > 0) &&
              platePattern.map((s, i) => {
                const x = plateXOf(i);
                if (s === "taken") {
                  return (
                    <div
                      key={`spot${i}`}
                      className="absolute"
                      style={{ left: `${x}%`, top: `${A.plateY}%`, transform: "translate(-50%,-50%)", fontSize: u * 0.045, lineHeight: 1 }}
                    >
                      ☕️
                    </div>
                  );
                }
                const rank = emptySpotIdx.indexOf(i);
                const set = rank < platesSet;
                const isCursor = i === plateCursorIdx;
                return (
                  <div key={`spot${i}`} className="absolute" style={{ left: `${x}%`, top: `${A.plateY}%`, transform: "translate(-50%,-50%)" }}>
                    {isCursor && (
                      <div
                        aria-hidden
                        className="absolute"
                        style={{
                          left: "50%", top: "50%", width: u * 0.08, height: u * 0.08,
                          transform: "translate(-50%,-50%)", borderRadius: "50%",
                          background: "radial-gradient(circle, rgba(255,224,130,0.75), transparent 70%)",
                          animation: "cap-pulse 1.1s ease-in-out infinite",
                        }}
                      />
                    )}
                    {set ? (
                      <img
                        src={SPRITE.plate}
                        alt=""
                        draggable={false}
                        style={{ position: "relative", width: u * 0.055, height: u * 0.055, display: "block", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.3))" }}
                      />
                    ) : (
                      <div
                        style={{ position: "relative", width: u * 0.05, height: u * 0.05, borderRadius: "50%", border: "2px dashed rgba(255,245,225,0.55)" }}
                      />
                    )}
                  </div>
                );
              })}

            {/* MUSIC — the party note glowing at the window (won on its own stage) */}
            {shownMusic && (
              <div
                className="absolute"
                style={{
                  left: `${A.windowCx}%`, top: `${A.windowCy}%`, transform: "translate(-50%,-50%)",
                  fontSize: u * 0.055, filter: "drop-shadow(0 0 8px rgba(255,214,130,0.95))",
                  animation: "cap-note 1.6s ease-in-out infinite",
                }}
              >
                🎶
              </div>
            )}

            {/* TINY + PIB standing on the wood floor; they cheer when the step lands */}
            <img
              src={SPRITE.tiny}
              alt=""
              draggable={false}
              className="absolute"
              style={{
                left: `${A.tinyX}%`, top: `${A.floorY}%`, height: u * 0.17, width: "auto",
                transform: "translate(-50%,-100%)", transformOrigin: "bottom center",
                filter: "drop-shadow(0 4px 5px rgba(0,0,0,0.4))",
                animation: justWon ? "cap-cheer 0.6s ease-in-out infinite" : "cap-bob 3s ease-in-out infinite",
              }}
            />
            <img
              src={SPRITE.pib}
              alt=""
              draggable={false}
              className="absolute"
              style={{
                left: `${A.pibX}%`, top: `${A.floorY}%`, height: u * 0.15, width: "auto",
                transform: "translate(-50%,-100%)", transformOrigin: "bottom center",
                filter: "drop-shadow(0 4px 5px rgba(0,0,0,0.4))",
                animation: justWon ? "cap-cheer 0.6s ease-in-out 0.2s infinite" : "cap-bob 3s ease-in-out 0.5s infinite",
              }}
            />
          </>
        )}
      </div>

      {/* Build-progress caption (placeholder chrome). */}
      <div
        className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide z-10"
        style={{ background: "rgba(0,0,0,0.4)", color: "#fef3c7" }}
      >
        🏠 Home at Last
        {shownLights ? " · 💡 lights" : ""}
        {shownCheese > 0 ? ` · 🧀 ${shownCheese}` : ""}
        {shownLanterns > 0 ? ` · 🏮 ${shownLanterns}` : ""}
        {shownPlates > 0 ? ` · 🍽️ ${shownPlates}` : ""}
        {shownMusic ? " · 🎶 music" : ""}
      </div>

      {/* Bare-state hint (placeholder). */}
      {isBare && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[11px] z-10" style={{ color: "#f5e6cf", textShadow: "0 1px 3px rgba(0,0,0,0.6)" }}>
          Run your code to start building the home →
        </div>
      )}

      <style>{`
        @keyframes cap-pulse { 0%,100% { opacity: 0.5; transform: translate(-50%,-50%) scale(0.9); } 50% { opacity: 1; transform: translate(-50%,-50%) scale(1.15); } }
        @keyframes cap-bulb { 0%,100% { opacity: 0.72; } 50% { opacity: 1; } }
        @keyframes cap-note { 0%,100% { transform: translate(-50%,-50%) translateY(0); } 50% { transform: translate(-50%,-50%) translateY(-4px); } }
        @keyframes cap-bob { 0%,100% { transform: translate(-50%,-100%) translateY(0); } 50% { transform: translate(-50%,-100%) translateY(-3px); } }
        @keyframes cap-cheer { 0%,100% { transform: translate(-50%,-100%) translateY(0) rotate(-3deg); } 50% { transform: translate(-50%,-100%) translateY(-7px) rotate(3deg); } }
      `}</style>
    </div>
  );
});
