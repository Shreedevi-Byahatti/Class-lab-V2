import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import { HATCH_NAME } from "@/lib/blipCarry";
import type { MazeStageRef } from "./MazeStage";
import {
  classify,
  inkLevel,
  makeExample,
  scoreTray,
  GRID,
  type Example,
  type Verdict,
  matchWord,
} from "@/lib/trainer/engine";
import { getPack, packExample, type PackCard } from "@/lib/trainer/packs";
import { pickBelt } from "@/lib/trainer/belt";
import { rasterize } from "@/lib/trainer/raster";
import { playPaintSfx, playLaunchSfx, playRailTick, playSettleJingle } from "@/lib/sfx";

/**
 * TrainerStage — Module 7's "raise your Blip" board (AI Studio, The Hatch).
 * The tap-driven no-blocks family (CoordStage pattern): NOOP worker handlers,
 * getResult() flips to "win" when the step's GATES pass.
 *
 * Everything on this board is REAL machine learning (lib/trainer/engine.ts):
 * the confidence bars, the tray scores and the flops all come out of the
 * engine running on actual example data. Set-piece steps author DATASETS
 * (lib/trainer/packs.ts, proven by scripts/eval-trainer.ts); no number on
 * this screen is ever authored directly.
 *
 * Layout: Class Shelf (left) · Capture Bay + TRAIN lever (center) ·
 * Projection Wall (right: the Blip's face, confidence bars, test tray,
 * gates). `mode: "game"` swaps the board for the Drop-Sorter conveyor.
 */

export type TrainerClass = { id: string; label: string; emoji: string };
export type TrainerGates = {
  /** every class bucket needs at least this many examples before TRAIN */
  minPerClass?: number;
  /** Which class ids the PER-CLASS gates (`minPerClass`, `drawnPerClass`) apply
   *  to. Omit it and they apply to every class, which is the plain form and is
   *  unchanged. Naming a subset does two things: only those buckets get a gate
   *  row, and TRAIN stops refusing over the buckets that are NOT named, so a
   *  step can deliberately train on a half-empty shelf.
   *
   *  That is L2's whole spine: fill rockets, train, watch the tray come back
   *  3/9 with robots and donuts at 0/3; then robots, 6/9; then donuts, 9/9.
   *  With the all-classes form its three bucket steps collapse into one 24-tap
   *  chore, and step 4's teacherNote scripts the adult to narrate an empty
   *  donut bucket that the software has just forced them to fill. */
  gateClasses?: string[];
  /** the scripted tray must score at least this many right */
  trayMin?: number;
  /** the child must FIRST experience a failing tray (the flop step) */
  requireFailFirst?: boolean;
  /** The excellence bar above the pass gates — see schema.ts. Every named
   *  criterion must be met for 3★; naming none means the step is pass-only. */
  star3?: { trayMin?: number; roundMin?: number; wallFirstTry?: boolean; noExtraRemovals?: boolean; keepScore?: boolean; censusFirstTry?: boolean };
  /** L6's census: count every shelf, then look at the KINDS on each and pick
   *  the shelf that holds only one kind. Adding stays shut until it is read,
   *  because "more examples" is not the cure when the counts are already equal.
   *  Kinds come from pack metadata (`PackCard.kind`); the answer is computed
   *  from the seeded shelves, never authored. */
  census?: boolean;
  /** L7's encore ("try to ghost it"): the child shows this many of their OWN
   *  drawings and marks each answer right or wrong. The mark is the work, so
   *  a show only counts once it is checked, and the pad clears for a new one. */
  showMin?: number;
  /** L8: tap the worst pair on the confusion grid (the biggest number off
   *  the diagonal). Any cell tied for biggest passes: the child reads the
   *  numbers, and a tie is not theirs to break. Needs `grid`. */
  gridRead?: boolean;
  /** L8: after a repair, the worst pair from the FIRST grid must show fewer
   *  mistakes on the latest one. Pair with beforeAfter so a before exists. */
  gridImprove?: boolean;
  /** The child must READ the wall, not just beat a score: after a run they
   *  pick the card their Blip was least sure about. A score gate alone lets
   *  them hit 6/6 without ever looking at a confidence bar. */
  readWall?: boolean;
  /** The confident-lying gate (module bullet 6, felt not narrated): after a
   *  tray run with at least one miss, the child must tap the MISS whose match
   *  word reads brightest. Bright is not the same as right — found by hand. */
  readWallWrong?: boolean;
  /** The saboteur gate (module bullet 4, the child DOES the breaking):
   *  run the tray clean for a before → draw a fake and file it in the WRONG
   *  bucket → run again and watch the score DROP → then repair your own
   *  poison and watch it come back. All four phases are engine-measured. */
  sabotage?: boolean;
  /** Forces the before/after comparison the step is named for: run the tray,
   *  THEN add your own cards, THEN run again. Adding cards and scoring well
   *  proves nothing about whether your cards changed anything. */
  beforeAfter?: boolean;
  /** the child must draw at least this many of their own per class */
  drawnPerClass?: number;
  /** every tagged (planted) example must be removed from the buckets */
  cleanupTagged?: boolean;
  /** finish a full conveyor round (game mode) */
  finishRound?: boolean;
  /** Game mode's COMPETENCE bar: the shift must sort at least this many of the
   *  belt's cards into the right bin. `finishRound` on its own passes for
   *  pressing the button once per card, so without this a finale cannot be
   *  failed and pays three stars whatever the Blip does. Scored off the belt:
   *  a game step mounts no tray, so `trayMin` can never cover it. */
  roundMin?: number;
};
export type TrainerConfig = {
  mode?: "train" | "game";
  /** A My Hatch board (HatchStage.tsx). The workspace mounts HatchStage
   *  instead of this bench when it is set; nothing here reads it. */
  owned?: import("@/lib/hatch/types").HatchBoardId;
  /** A Module 8 Studio board (BuddyStage.tsx); mounted instead of this bench. */
  buddy?: import("@/lib/buddy/boards").BuddyBoardId;
  /** The claim-check board's cases (8.4a): which simulation set, which replies. */
  claimCheck?: import("@/lib/buddy/claimSims").ClaimCheckConfig;
  /** L7's Ghost Journal (game mode only). Each call on the belt prints its
   *  match word, the child's mark is logged beside it, and a WRONG call whose
   *  word still says close or very close is named a ghost. The journal is
   *  handed up when the shift ends, so it can travel to the Ghost Map. */
  journal?: boolean;
  /** L8's Ghost Map grid: the tray's results drawn as a confusion grid
   *  (rows = what the card really is, columns = what Hatch said). */
  grid?: boolean;
  /** A guided, one-card-at-a-time sorting turn. The child chooses the label;
   *  the pack card's class remains the engine's ground truth. */
  mission?: "collect" | "test" | "new-eyes";
  /** The one class this collecting turn is building. Required by `collect`. */
  collectionClass?: string;
  /** Which group supplied this new-eyes test tray. Required by `new-eyes`.
   * `starter` is an authored sample hand, not a claim that the child drew it. */
  testSource?: "mine" | "crew" | "starter";
  classes: TrainerClass[];
  /** pack whose cards sit in the crate strip for the child to feed in */
  crate?: string;
  /** preload the whole pack into the buckets (debug / later steps) */
  seedPack?: string;
  /** preload just these card ids (the authored one-example flop pair) */
  seedCards?: string[];
  /** the scripted test tray pack */
  tray?: string;
  /** conveyor pack for game mode */
  conveyor?: string;
  /** nearest-memory count; L1 teaches k=1 ("closest memory wins") */
  k?: number;
  allowDraw?: boolean;
  /** Injected by resolveTrainerConfig, never authored: the step's authored
   *  `hints`. L1 shipped 12 of these across 6 steps and NONE of them were
   *  reachable — the bench has no toolbar, and the blocks toolbar that owns
   *  the 💡 button (AppLabPanel.tsx:1094) is not what a trainer lesson
   *  mounts. Authored help a child cannot open is worse than none. */
  hints?: string[];
  /** Injected by resolveTrainerConfig, never authored: this step's own
   *  instruction. The bench has to say what THIS step wants; the generic
   *  feed/train/test loop is not a task. */
  goal?: string;
  /** Authored: bring this child's OWN drawings from an earlier step in. */
  carryDrawings?: boolean;
  /** Injected by resolveTrainerConfig, never authored: the actual doodles. */
  carriedDrawings?: { classId: string; pixels: Float32Array }[];
  inkThreshold?: number;
  gates?: TrainerGates;
  /** DEAD. The bot is Hatch for every child (HATCH_NAME) and nothing on this
   *  board reads this any more — see the note at `const name` below. Kept only
   *  because schema.ts:957 still accepts the key and preview-trainer.tsx:92
   *  still passes one; setting it changes nothing. */
  blipName?: string;
};

const NOOP: StageHandlers = {
  say: async () => {},
  showCharacter: async () => {},
  hideCharacter: async () => {},
  setBackground: async () => {},
  showAnswerButtons: async () => false,
  bumpScore: () => {},
  resetScore: () => {},
  celebrate: async () => {},
};

/* ── little renderers ──────────────────────────────────────────────────── */

/** 32×32 ink → a crisp thumbnail canvas.
 *
 *  `alt` is not optional decoration. A bare <canvas> carries no accessible
 *  name, and this bench draws sixteen of them at a time — so a child using a
 *  screen reader met sixteen anonymous nodes on a board whose entire question
 *  is "which card is this?". Where naming the card is safe (the crate, the
 *  buckets, the tray results, the bins) the name says what it is; where it
 *  would hand over the answer the child is being asked to judge — the card on
 *  the reader — the name says only where the card is. An unnamed thumb is
 *  explicitly decorative and hidden, rather than announced as "canvas". */
export function PixelThumb({ pixels, size = 44, ring, alt }: { pixels: Float32Array; size?: number; ring?: string; alt?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    const img = ctx.createImageData(GRID, GRID);
    for (let i = 0; i < pixels.length; i++) {
      const v = Math.round(255 - pixels[i] * 235);
      img.data[i * 4] = v;
      img.data[i * 4 + 1] = v;
      img.data[i * 4 + 2] = Math.min(255, v + 8);
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [pixels]);
  return (
    <canvas
      ref={ref}
      role={alt ? "img" : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
      width={GRID}
      height={GRID}
      style={{ width: size, height: size, imageRendering: "pixelated", borderRadius: 8, border: `2px solid ${ring ?? "#e6e0f4"}`, background: "#fff" }}
    />
  );
}

/** When TRAIN replaces itself with the next move, keep keyboard learners on
 * that move instead of dropping focus onto the page body. */
function useFocusWhenReady(ready: boolean) {
  const nextActionRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() => nextActionRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [ready]);
  return nextActionRef;
}

/** The Blip: a friendly bot head whose projector eyes show what it thinks.
 *  `happy` is the completion reaction — on this board the creature reacting IS
 *  the celebration, which is why the step needs no full-screen splash. */
export function BlipFace({ verdict, classes, trained, thinking, happy, ingest, idle }: { verdict: Verdict | null; classes: TrainerClass[]; trained: boolean; thinking: boolean; happy?: boolean; ingest?: Float32Array[] | null; idle?: boolean }) {
  const guess = verdict ? classes.find((c) => c.id === verdict.classId) : null;
  /* "?" is the bench's "trained, show me a card" prompt. The rail has no card
     to show, so there its trained face rests with lit eyes instead of looking
     puzzled under "Hatch is learning". */
  const eye = happy ? "^" : !trained ? "…" : thinking ? "◌" : guess ? guess.emoji : idle ? "•" : "?";
  /* THE GULP: while training, the eyes strobe through the cards being
     swallowed — learning is visibly made OF the examples */
  const [strobe, setStrobe] = useState(0);
  useEffect(() => {
    if (!ingest?.length) return;
    const t = window.setInterval(() => setStrobe((n) => n + 1), 90);
    return () => window.clearInterval(t);
  }, [ingest]);
  const gulping = !!ingest?.length;
  const strobePx = gulping ? ingest![strobe % ingest!.length] : null;
  return (
    <div
      className="flex flex-col items-center"
      style={{ position: "relative", ...(happy ? { animation: "blip-cheer 620ms ease-in-out 2" } : {}) }}
      aria-label={gulping ? `${HATCH_NAME} is learning the cards` : happy ? `${HATCH_NAME} is happy` : trained ? `${HATCH_NAME} guesses ${guess?.label ?? "nothing yet"}` : `${HATCH_NAME} is untrained`}
    >
      <style>{`
@keyframes blip-cheer{0%,100%{transform:translateY(0)}35%{transform:translateY(-9px)}70%{transform:translateY(-3px)}}
@keyframes blip-breathe{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.025)}}
@keyframes blip-blink{0%,93%,100%{opacity:0}95%,97%{opacity:1}}
@keyframes blip-gulp{0%{transform:translate(var(--gx),var(--gy)) scale(1);opacity:.95}70%{opacity:.9}100%{transform:translate(0,6px) scale(.12);opacity:0}}
@keyframes blip-antenna{0%,100%{opacity:.55}50%{opacity:1}}
`}</style>
      {/* flying cards, spiralling into the head */}
      {gulping && (
        <div aria-hidden style={{ position: "absolute", left: "50%", top: 56, width: 0, height: 0, zIndex: 5 }}>
          {ingest!.slice(0, 12).map((px, i) => {
            const a = (i / Math.min(12, ingest!.length)) * Math.PI * 2;
            const r = 96 + (i % 3) * 22;
            return (
              <div key={i} style={{
                position: "absolute", left: -17, top: -17,
                ["--gx" as string]: `${Math.round(Math.cos(a) * r)}px`,
                ["--gy" as string]: `${Math.round(Math.sin(a) * r * 0.7)}px`,
                animation: `blip-gulp 560ms ease-in ${i * 95}ms both`,
              }}>
                <PixelThumb pixels={px} size={34} alt="" />
              </div>
            );
          })}
        </div>
      )}
      <div style={{ width: 6, height: 14, background: "#b9aede", borderRadius: 3 }} />
      <div style={{ width: 14, height: 14, background: "#8839ef", borderRadius: 999, marginTop: -4, boxShadow: trained ? "0 0 10px rgba(136,57,239,0.55)" : "none", animation: gulping ? "blip-antenna 300ms ease-in-out infinite" : "blip-antenna 3.2s ease-in-out infinite" }} />
      <div
        style={{
          width: 132,
          height: 96,
          borderRadius: 24,
          background: "linear-gradient(180deg, #7d74a8, #5c5482)",
          border: "3px solid #4a4370",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          marginTop: 2,
          boxShadow: "0 8px 20px -8px rgba(74,67,112,0.6)",
          transformOrigin: "bottom center",
          animation: happy || gulping ? undefined : "blip-breathe 3.4s ease-in-out infinite",
        }}
      >
        {[0, 1].map((i) => (
          <div
            key={i}
            style={{
              position: "relative",
              width: 42,
              height: 42,
              borderRadius: 999,
              overflow: "hidden",
              background: gulping ? "#efe9ff" : happy ? "#fff6d8" : trained ? "#fffdf2" : "#2d2a45",
              border: `3px solid ${happy ? "#e8b93a" : gulping ? "#8839ef" : "#38324f"}`,
              display: "grid",
              placeItems: "center",
              fontSize: 20,
              color: "#38324f",
              boxShadow: gulping
                ? "0 0 18px rgba(136,57,239,0.8)"
                : happy
                  ? "0 0 22px rgba(232,185,58,0.85)"
                  : trained ? "0 0 14px rgba(255,235,170,0.8)" : "inset 0 2px 6px rgba(0,0,0,0.5)",
              transition: "background 240ms ease",
            }}
            aria-hidden
          >
            {strobePx ? <PixelThumb pixels={strobePx} size={34} alt="" /> : eye}
            {/* an idle blink keeps the machine alive between taps */}
            {trained && !thinking && !happy && !gulping && (
              <div style={{ position: "absolute", inset: 0, background: "#5c5482", animation: `blip-blink ${4.4 + i * 0.3}s linear infinite` }} />
            )}
          </div>
        ))}
      </div>
      <div style={{ width: 40, height: 8, background: "#4a4370", borderRadius: 4, marginTop: 3 }} />
    </div>
  );
}

/* ── the interactive scene ─────────────────────────────────────────────── */

type TrayResult = { cardId: string; expected: string; got: string; confidence: number; pixels: Float32Array; nearestId?: string };

/** What a planted card is CALLED, in the words the lessons already use with
 *  children: L1 says "junk card", L2's own success line says "the mislabelled
 *  card", L5 says "poisoned card". The cleanup chip has to use the same noun
 *  the step does, or it sends the child hunting for the wrong thing. Keyed by
 *  the pack card's `tag`; "" is the fallback for a tag with no vocabulary. */
const TAG_WORDS: Record<string, { one: string; many: string }> = {
  junk: { one: "junk card", many: "junk cards" },
  mislabel: { one: "mislabelled card", many: "mislabelled cards" },
  poison: { one: "poisoned card", many: "poisoned cards" },
  "": { one: "bad card", many: "bad cards" },
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* Per-class colour identity, by class INDEX (packs carry no colour). The bin,
 * its label plate and its Add-to button all wear the same ink, so "which bin
 * does this belong to" is answerable by colour before it is answerable by
 * reading — the sorting-bin convention every classroom already has. */
const CLASS_INKS = [
  { ink: "#2563eb", tint: "#eaf1fe", edge: "#b9d0f8" },
  { ink: "#0e9488", tint: "#e6f6f4", edge: "#b0ddd7" },
  { ink: "#b45309", tint: "#fdf1e0", edge: "#eed3a4" },
  { ink: "#7c3aed", tint: "#f1eafe", edge: "#d4c2f5" },
];
const classInk = (i: number) => CLASS_INKS[i % CLASS_INKS.length];

/** Exported for the local preview harness (client/src/preview-trainer.tsx),
 *  which mounts the bench directly with an authored stageConfig so every gate
 *  and star path can be exercised without walking eight steps first. */
export type TrayMiss = { cardId: string; got: string; expected: string; gotEmoji: string; expEmoji: string };
/** One line of the Ghost Journal: what Hatch called a card, how close its
 *  word read, whether that was right, and what the child said. */
export type GhostEntry = { cardId: string; gotEmoji: string; word: string; ok: boolean; childSaidRight: boolean; ghost: boolean };
/** A ghost is a WRONG answer that still reads close or very close: bright is
 *  not right. Exported so the Ghost Map counts ghosts the same way. */
export const isGhost = (ok: boolean, word: string) => !ok && (word === "close" || word === "very close");
/** A confusion grid: counts[trueClass][saidClass]. */
export type GhostGrid = { classes: { id: string; emoji: string; label: string }[]; counts: Record<string, Record<string, number>> };
export function buildGrid(classes: { id: string; emoji: string; label: string }[], results: { expected: string; got: string }[]): GhostGrid {
  const counts: Record<string, Record<string, number>> = {};
  for (const t of classes) { counts[t.id] = {}; for (const q of classes) counts[t.id][q.id] = 0; }
  for (const r of results) if (counts[r.expected] && counts[r.expected][r.got] !== undefined) counts[r.expected][r.got]++;
  return { classes: classes.map((c) => ({ id: c.id, emoji: c.emoji, label: c.label })), counts };
}
/** The biggest number off the diagonal, and every cell that ties it. */
export function worstCells(g: GhostGrid): { max: number; cells: [string, string][] } {
  let max = 0;
  for (const t of g.classes) for (const q of g.classes) if (t.id !== q.id) max = Math.max(max, g.counts[t.id][q.id]);
  const cells: [string, string][] = [];
  if (max > 0) for (const t of g.classes) for (const q of g.classes) if (t.id !== q.id && g.counts[t.id][q.id] === max) cells.push([t.id, q.id]);
  return { max, cells };
}

export function TrainerScene({ config, onWin, onAdvance, onDrawing, onTrayScore, onJournal, onGrid, onStartOver }: { config: TrainerConfig; onWin: () => void; onAdvance?: () => void; onDrawing?: (classId: string, pixels: Float32Array) => void; onTrayScore?: (right: number, misses?: TrayMiss[]) => void; onJournal?: (entries: GhostEntry[]) => void; onGrid?: (grid: GhostGrid) => void; onStartOver?: () => void }) {
  const classes = config.classes;
  const classOrder = useMemo(() => classes.map((c) => c.id), [classes]);
  const k = config.k ?? 1;
  const gates: TrainerGates = config.gates ?? {};
  const ink = config.inkThreshold ?? 0.015;
  /** The classes the PER-CLASS gates actually police. Omitting `gateClasses`
   *  keeps the every-bucket behaviour every step outside L2 was written
   *  against, so nothing else on the bench changes. */
  const gatedClasses = gates.gateClasses?.length
    ? classes.filter((c) => gates.gateClasses!.includes(c.id))
    : classes;

  // buckets: preloaded seed examples + whatever the child adds
  const [examples, setExamples] = useState<Example[]>(() => {
    const out: Example[] = [];
    const seedPack = config.seedPack ? getPack(config.seedPack) : undefined;
    /* seedPack alone: the whole pack. seedPack WITH seedCards: just that
       SUBSET of the pack (the saboteur bench seeds a deliberately thin model
       so a child's honest copy can win a nearest-match race). seedCards with
       a crate (no seedPack): the authored flop pair, as before. */
    if (seedPack && config.seedCards?.length) {
      out.push(...seedPack.cards.filter((c) => config.seedCards!.includes(c.id)).map(packExample));
    } else if (seedPack) {
      out.push(...seedPack.cards.map(packExample));
    }
    if (!seedPack && config.seedCards?.length) {
      const source = getPack(config.crate ?? "");
      for (const id of config.seedCards) {
        const card = source?.cards.find((c) => c.id === id) ?? getPack("blip-l1-crate")?.cards.find((c) => c.id === id);
        if (card && !out.some((e) => e.id === card.id)) out.push(packExample(card));
      }
    }
    // The child's own cards from an earlier bench, labelled by them. They go in
    // AFTER the authored seed so a step still has its set-piece data; these are
    // additions, and a wonky one showing up in the results IS the lesson.
    if (config.carryDrawings) {
      (config.carriedDrawings ?? []).forEach((d, i) => {
        out.push(makeExample(`carried-${i}`, d.classId, d.pixels, "draw"));
      });
    }
    return out;
  });
  // game mode ships with the child's already-trained model: auto-train the
  // preloaded examples on mount (there is no lever on the game board)
  const [trainedCount, setTrainedCount] = useState(() => (config.mode === "game" ? Number.MAX_SAFE_INTEGER : 0));
  const trained = trainedCount > 0;
  const dirty = examples.length !== trainedCount;
  const [training, setTraining] = useState(false);
  /** the cards mid-gulp (train animation); null when not training */
  const [ingest, setIngest] = useState<Float32Array[] | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [lastInput, setLastInput] = useState<Float32Array | null>(null);
  const [trayResults, setTrayResults] = useState<TrayResult[] | null>(null);
  const [trayHistory, setTrayHistory] = useState<number[]>([]);
  /** One entry per tray run: the score AND how many of the child's own
   *  drawings were in the buckets for that run. The sabotage gate is derived
   *  from this — never from what the child claims they drew. */
  const [runMeta, setRunMeta] = useState<{ right: number; own: number }[]>([]);
  const baselineRef = useRef<number | null>(null);
  // readWall: which tray card the child says it was least sure about.
  const [wallPick, setWallPick] = useState<string | null>(null);
  // What separates a read from a guess, and a repair from a purge. Counted,
  // never inferred — the 3★ criteria below are only honest if they measure
  // what the child actually did.
  const [wallMisses, setWallMisses] = useState(0);
  const [extraRemovals, setExtraRemovals] = useState(0);
  // beforeAfter: how many tray runs had happened when they added their FIRST
  // own card. Needed to prove the comparison actually happened in that order.
  const [firstDrawAtRun, setFirstDrawAtRun] = useState<number | null>(null);
  const [runningTray, setRunningTray] = useState(false);
  // Keyboard learners: when TRAIN finishes, land on "Run the tray" instead of
  // dropping focus onto the page body (the focused benches already do this).
  const fullTrayRef = useFocusWhenReady(trained && !training && !dirty);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** Collection feedback belongs beside the card a child just labelled, not
   *  in Hatch's speech bubble half a screen away. */
  const [collectionNote, setCollectionNote] = useState<string | null>(null);
  /** The read-the-wall correction. Separate from `note` on purpose: `note`
   *  renders up in the machine strip, ~700px away from the tray a child has
   *  just tapped, at 12px, and the panel they were looking at did not change
   *  at all. The belt already gets this right (the verdict lands where the
   *  cards are), so the wall does too. */
  const [wallNote, setWallNote] = useState<string | null>(null);
  const wonRef = useRef(false);
  /** The planted cards this bench OPENED with: how many, and what kind. The
   *  cleanup chip used to say "a junk card", singular, over three poisoned
   *  cards, and over L2/L3's single MISLABEL whose own teacherNote insists it
   *  is a labelling bug and not junk. Captured on the first render because
   *  `examples` shrinks as the child cleans up. */
  const plantedRef = useRef<{ total: number; tag: string } | null>(null);
  if (plantedRef.current === null) {
    const tagged = examples.filter((e) => e.tag);
    const kinds = new Set(tagged.map((e) => e.tag!));
    plantedRef.current = { total: tagged.length, tag: kinds.size === 1 ? [...kinds][0] : "" };
  }
  const planted = plantedRef.current;
  const plantedWords = TAG_WORDS[planted.tag] ?? TAG_WORDS[""];
  const plantedNoun = planted.total > 1 ? plantedWords.many : plantedWords.one;

  const crate = config.crate ? getPack(config.crate) : undefined;
  const tray = config.tray ? getPack(config.tray) : undefined;
  const conveyor = config.conveyor ? getPack(config.conveyor) : undefined;
  const crateLeft = (crate?.cards ?? []).filter((c) => !examples.some((e) => e.id === c.id));
  const drawnBy = (cid: string) => examples.filter((e) => e.classId === cid && e.source === "draw").length;
  const countBy = (cid: string) => examples.filter((e) => e.classId === cid).length;
  // L2's Label Lab is a sorting turn, not a 30-card vending machine. Only
  // reveal the one kind of card this step asks a child to build, and stop at
  // the gate's exact count. The buttons below make the child's label choice;
  // `feedCard` records that card under its real pack class for the ML engine.
  const collectionClass = config.mission === "collect" ? config.collectionClass : undefined;
  const collectionTarget = collectionClass ? classes.find((c) => c.id === collectionClass) : undefined;
  const collectionNeeded = collectionTarget
    ? Math.max(0, (gates.minPerClass ?? 0) - countBy(collectionTarget.id))
    : 0;
  const collectionCards = collectionTarget
    ? crateLeft.filter((card) => card.classId === collectionTarget.id).slice(0, collectionNeeded)
    : [];
  // Naming the first and the last card makes the child look closely twice.
  // Between those two moments, two small, visible batches let them practise a
  // genuine data-lab move — giving several clearly similar examples the same
  // label — without asking for twenty-four identical button presses.
  const collectionBatchCards = collectionTarget && countBy(collectionTarget.id) > 0 && collectionCards.length > 1
    ? collectionCards.slice(0, Math.min(3, collectionCards.length))
    : [];
  const isTestMission = config.mission === "test";
  const newEyesSource = config.mission === "new-eyes" ? config.testSource : undefined;
  const trainReady = config.seedCards !== undefined || gatedClasses.every((c) => countBy(c.id) >= (gates.minPerClass ?? 1));

  /* drawing canvas */
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [hasInk, setHasInk] = useState(false);
  const CANVAS = 200;
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS, CANVAS);
  }, []);
  const strokeTo = (x: number, y: number, begin: boolean) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#312b4d";
    ctx.lineWidth = 12;
    if (begin) { ctx.beginPath(); ctx.moveTo(x, y); }
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasInk(true);
  };
  const pos = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * CANVAS, y: ((e.clientY - r.top) / r.height) * CANVAS };
  };
  const clearCanvas = () => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS, CANVAS);
    setHasInk(false);
  };
  const capture = (): Float32Array | null => {
    const cv = canvasRef.current;
    if (!cv) return null;
    const off = document.createElement("canvas");
    off.width = GRID;
    off.height = GRID;
    const octx = off.getContext("2d")!;
    octx.drawImage(cv, 0, 0, GRID, GRID);
    const img = octx.getImageData(0, 0, GRID, GRID);
    const px = new Float32Array(GRID * GRID);
    for (let i = 0; i < px.length; i++) {
      const lum = (img.data[i * 4] + img.data[i * 4 + 1] + img.data[i * 4 + 2]) / (3 * 255);
      px[i] = 1 - lum;
    }
    return px;
  };

  /** The before/after gate asks "did adding examples change the score?", and
   *  ADDING is not only drawing. This was written inside addDrawing alone, so
   *  a step with `beforeAfter` and `allowDraw: false` had no reachable way to
   *  set it: the pad is the only caller of addDrawing and it does not render.
   *  Two steps shipped that way (L3 wrong-fix, L4 the-memorizer) and could
   *  never fire onWin — a child would sit on them forever. */
  const noteFirstAddition = () => setFirstDrawAtRun((n) => (n === null ? trayHistory.length : n));

  const addDrawing = (classId: string) => {
    const px = capture();
    if (!px) return;
    if (inkLevel(px) < ink) { setNote("Draw a bit more first, the card is nearly blank!"); return; }
    playPaintSfx();
    const ex = makeExample(`draw-${classId}-${Date.now()}`, classId, px, "draw");
    setExamples((xs) => [...xs, ex]);
    noteFirstAddition();
    onDrawing?.(classId, px);
    setNote(null);
    clearCanvas();
  };

  const feedCard = (cardId: string) => {
    const card = crate?.cards.find((c) => c.id === cardId);
    if (!card) return;
    playPaintSfx();
    setExamples((xs) => {
      if (xs.some((e) => e.id === card.id)) return xs;
      noteFirstAddition();
      return [...xs, packExample(card)];
    });
  };

  const labelCollectionCard = (labelId: string) => {
    const card = collectionCards[0];
    if (!card || feedLocked) return;
    if (labelId !== card.classId) {
      setCollectionNote("Not that bucket. Compare the card's shape with the bucket names, then try again.");
      return;
    }
    feedCard(card.id);
    setCollectionNote(`Yes! That belongs in ${collectionTarget?.emoji} ${collectionTarget?.label}.`);
  };

  const addCollectionBatch = () => {
    if (!collectionTarget || !collectionBatchCards.length || feedLocked) return;
    const cards = collectionBatchCards;
    playPaintSfx();
    setExamples((xs) => {
      const newCards = cards.filter((card) => !xs.some((example) => example.id === card.id));
      if (!newCards.length) return xs;
      noteFirstAddition();
      return [...xs, ...newCards.map(packExample)];
    });
    setCollectionNote(`Yes! All ${cards.length} belong on the ${collectionTarget.label} shelf.`);
  };

  const removeExample = (id: string) => {
    setExamples((xs) => {
      const gone = xs.find((e) => e.id === id);
      if (gone && !gone.tag) setExtraRemovals((n) => n + 1);
      return xs.filter((e) => e.id !== id);
    });
    setSelectedId(null);
  };

  const doTrain = () => {
    // One thing at a time: a re-train while the tray is still running would
    // null the results mid-run and leave a half-filled wall (QA 2026-09-13).
    if (training || runningTray) return;
    const min = gates.minPerClass ?? 1;
    // Only the GATED buckets can hold TRAIN back. A step that names a subset is
    // asking to train on a half-empty shelf on purpose, and the tray coming
    // back wrong for the empty buckets is the whole lesson: measured on
    // blip-l2-crate against blip-l2-tray, 8 rockets alone score 3/9, plus 8
    // robots 6/9, plus 8 donuts 9/9.
    const short = gatedClasses.filter((c) => countBy(c.id) < min);
    if (short.length && !config.seedCards) {
      setNote(`Feed more examples first: ${short.map((c) => `${c.emoji} needs ${min - countBy(c.id)} more`).join(" · ")}`);
      return;
    }
    setTraining(true);
    setNote(null);
    playLaunchSfx();
    /* THE GULP: training is the module's title event, so it is an EVENT —
       the fed cards visibly fly into the head while the eyes strobe through
       them. A shuffled sample, so every pull looks alive. */
    const sample = [...examples].sort((a, b) => (a.id < b.id ? -1 : 1)).filter((_, i, xs) => i % Math.max(1, Math.floor(xs.length / 12)) === 0).slice(0, 12);
    setIngest(sample.map((e) => e.pixels));
    window.setTimeout(() => {
      setIngest(null);
      setTraining(false);
      setTrainedCount(examples.length);
      setVerdict(null);
      setTrayResults(null);
    }, 1700);
  };

  /* "Try to ghost it": each show waits for the child's check before it counts. */
  const [pendingShow, setPendingShow] = useState<{ pixels: Float32Array; got: string; word: string } | null>(null);
  const [wildLog, setWildLog] = useState<{ pixels: Float32Array; got: string; word: string; saidRight: boolean }[]>([]);
  const showBlip = () => {
    if (!trained) { setNote("Pull the TRAIN lever first!"); return; }
    const px = capture();
    if (!px || inkLevel(px) < ink) { setNote("Draw something to show first."); return; }
    setLastInput(px);
    const v = classify(examples, classOrder, px, k);
    setVerdict(v);
    if (gates.showMin && v) setPendingShow({ pixels: px, got: v.classId, word: matchWord(v.confidence) });
    setNote(null);
  };
  const markShow = (saidRight: boolean) => {
    if (!pendingShow) return;
    const row = { ...pendingShow, saidRight };
    setWildLog((l) => [...l, row]);
    setPendingShow(null);
    clearCanvas();
    // The child is the judge here: there is no answer key for a drawing only
    // they know the meaning of, so a ghost is logged when THEY say wrong and
    // the word still read close or very close.
    const emoji = classes.find((c) => c.id === row.got)?.emoji ?? "❓";
    onJournal?.([{ cardId: `wild-${wildLog.length + 1}`, gotEmoji: emoji, word: row.word, ok: saidRight, childSaidRight: true, ghost: isGhost(saidRight, row.word) }]);
  };

  const runTray = () => {
    if (training || runningTray) return;
    if (!trained || !tray) { setNote("Pull the TRAIN lever first!"); return; }
    setRunningTray(true);
    setWallPick(null);
    setWallNote(null);
    setTrayResults([]);
    setNote(null);
    const cards = tray.cards;
    cards.forEach((card, i) => {
      window.setTimeout(() => {
        const px = rasterize(card.doodle);
        const v = classify(examples, classOrder, px, k);
        playRailTick();
        setTrayResults((rs) => [...(rs ?? []), { cardId: card.id, expected: card.classId, got: v?.classId ?? "", confidence: v?.confidence ?? 0, pixels: px, nearestId: v?.nearestId }]);
        setVerdict(v);
        setLastInput(px);
        if (i === cards.length - 1) {
          setRunningTray(false);
          const marks = cards.map((c) => {
            const vv = classify(examples, classOrder, rasterize(c.doodle), k);
            return { c, ok: vv?.classId === c.classId, got: vv?.classId ?? "" };
          });
          const right = marks.filter((m) => m.ok).length;
          const emoji = (id: string) => classes.find((x) => x.id === id)?.emoji ?? "❓";
          setTrayHistory((h) => [...h, right]);
          onTrayScore?.(right, marks.filter((m) => !m.ok).map((m) => ({
            cardId: m.c.id, got: m.got, expected: m.c.classId,
            gotEmoji: emoji(m.got), expEmoji: emoji(m.c.classId),
          })));
          const own = examples.filter((e) => e.id.startsWith("draw-")).length;
          setRunMeta((m) => [...m, { right, own }]);
          baselineRef.current ??= right;
          // the saboteur's dead-end escape: a harmless fake never drops the
          // score, so say HOW to make one that does instead of going quiet
          if (gates.sabotage && own > 0 && baselineRef.current !== null && right >= baselineRef.current) {
            setNote("No damage yet! Make your fake look MORE like a real tray card, or copy a DIFFERENT one, and run again.");
          }
        }
      }, 420 * (i + 1));
    });
  };

  /* game mode (Drop Sorter) */
  const [beltIdx, setBeltIdx] = useState(0);
  const [beltScore, setBeltScore] = useState(0);
  const [beltDone, setBeltDone] = useState(false);
  // Fixed at mount: the authored six, or a spare in place of the bait when the
  // child's own carried cards taught Hatch past every one of them (belt.ts).
  // Game mode has no crate and no pad, so the model cannot change under the
  // belt; freezing it here is what keeps card 3 of 6 the same card all shift.
  const [beltCards] = useState<PackCard[]>(() => (conveyor ? pickBelt(conveyor, examples, classOrder, k) : []));
  const beltCard = beltCards[beltIdx];
  const beltVerdict = useMemo(
    () => (beltCard && trained ? classify(examples, classOrder, rasterize(beltCard.doodle), k) : null),
    [beltCard, trained, examples, classOrder, k],
  );
  // Every card the belt has already handled: which bin it went into and
  // whether that was right. The shift is a SHIFT — the child should be able to
  // see the pile they built, not just a counter.
  const [beltLog, setBeltLog] = useState<{ cardId: string; got: string; ok: boolean; judgedRight: boolean; pixels: Float32Array; word: string }[]>([]);
  /** How many the BLIP got right. Shown at the end beside the child's own
   *  score, because "your Blip got 5, and you caught all 6" is the ending
   *  this module has been building to. */
  const [beltModelRight, setBeltModelRight] = useState(0);

  /**
   * THE SHIFT IS AN INSPECTION, and this is the fix for a real defect: the
   * belt used to score the MODEL while the child clicked "next card". Model
   * and belt are both authored, so the score was identical for every child on
   * every run — no bar could pass one and fail another, and three finales were
   * unlosable. The child contributed nothing but clicks.
   *
   * Now the Blip sorts and the CHILD checks its work, which is the habit the
   * whole module argues for: it never tells you it is wrong, so checking is
   * your job (blip-l5-break-it, Quick Check Q3). The score is the child's
   * judging accuracy. Every belt carries at least one card the model gets
   * wrong — proven in eval-trainer — so agreeing with everything fails.
   *
   * It also removes a dead end: the child's carried cards can change what the
   * Blip answers, but never whether they can judge it, so a shift can no
   * longer be lost to work they did two lessons ago.
   */
  const beltJudge = (childSaysRight: boolean) => {
    if (!beltCard || !beltVerdict) return;
    const modelWasRight = beltVerdict.classId === beltCard.classId;
    const judgedRight = childSaysRight === modelWasRight;
    if (judgedRight) setBeltScore((s) => s + 1);
    if (modelWasRight) setBeltModelRight((n) => n + 1);
    setBeltLog((l) => [...l, { cardId: beltCard.id, got: beltVerdict.classId, ok: modelWasRight, judgedRight, pixels: rasterize(beltCard.doodle), word: matchWord(beltVerdict.confidence) }]);
    if (beltIdx + 1 >= beltCards.length) setBeltDone(true);
    else setBeltIdx((i) => i + 1);
  };

  const journalMode = !!config.journal && config.mode === "game";
  const journalSent = useRef(false);
  useEffect(() => {
    if (!journalMode || !beltDone || journalSent.current) return;
    journalSent.current = true;
    const emojiOf = (id: string) => classes.find((c) => c.id === id)?.emoji ?? "❓";
    onJournal?.(beltLog.map((r) => ({ cardId: r.cardId, gotEmoji: emojiOf(r.got), word: r.word, ok: r.ok, childSaidRight: r.ok === r.judgedRight, ghost: isGhost(r.ok, r.word) })));
  }, [journalMode, beltDone, beltLog, classes, onJournal]);

  /* gates → win */
  const trayBest = trayHistory.length ? Math.max(...trayHistory) : null;
  const failedOnce = trayHistory.some((h) => h < (gates.trayMin ?? 0));
  // The flop step teaches "one example is not enough", which only lands if the
  // child SEES one example fail. That gate reads history, so feeding first
  // makes it unreachable — 8 per class scores full marks and there is no undo
  // on the bench. So the crate stays shut until the tray has run once. The
  // escape hatch matters: if the child empties the buckets they can no longer
  // train or test, so the crate re-opens rather than trapping them.
  const crateLocked = !!gates.requireFailFirst && trayHistory.length === 0 && examples.length > 0;
  const hasCrate = !!crate && (collectionTarget ? collectionCards.length > 0 : crateLeft.length > 0);
  const carriedCount = config.carryDrawings ? (config.carriedDrawings?.length ?? 0) : 0;
  // beforeAfter needs a tray run BEFORE the first drawing, and that gate reads
  // history — so a child who draws first could never satisfy it. Shut the
  // "add to bucket" buttons until there is a before, exactly as the flop step
  // shuts the crate. The pad still draws, and Show me still works.
  const beforeLocked = (!!gates.beforeAfter || !!gates.sabotage) && trayHistory.length === 0;
  /* THE GRID (L8). Built from the run on screen, so it can only be read by
     running the tray; the first finished run is kept as the "before". */
  const gridOn = !!config.grid;
  const latestGrid = useMemo(() => (gridOn && trayResults && tray && trayResults.length === tray.cards.length && !runningTray ? buildGrid(classes, trayResults) : null),
    [gridOn, trayResults, tray, runningTray, classes]);
  const [firstGrid, setFirstGrid] = useState<GhostGrid | null>(null);
  useEffect(() => {
    if (!latestGrid) return;
    setFirstGrid((g) => g ?? latestGrid);
    onGrid?.(latestGrid);
  }, [latestGrid, onGrid]);
  const [gridPick, setGridPick] = useState<[string, string] | null>(null);
  const [gridNote, setGridNote] = useState<string | null>(null);
  const worstNow = latestGrid ? worstCells(latestGrid) : null;
  const gridPickOk = !!gridPick && !!worstNow && worstNow.cells.some(([t, q]) => t === gridPick[0] && q === gridPick[1]);
  const pickGridCell = (t: string, q: string) => {
    if (!latestGrid || t === q) return;
    setGridPick([t, q]);
    const w = worstCells(latestGrid);
    setGridNote(w.cells.some(([a, b]) => a === t && b === q) ? null : "Look again. Find the biggest number that is NOT on the green line.");
  };
  const firstWorst = firstGrid ? worstCells(firstGrid) : null;
  const firstWorstCell = firstWorst?.cells[0] ?? null;
  const firstWorstCount = firstWorst?.max ?? 0;
  const latestAtFirstWorst = firstWorstCell && latestGrid ? latestGrid.counts[firstWorstCell[0]][firstWorstCell[1]] : firstWorstCount;
  const gridImproved = trayHistory.length >= 2 && !!firstWorstCell && latestAtFirstWorst < firstWorstCount;
  /* THE CENSUS (L6). Every shelf holds the same number of cards, so "feed it
     more" looks like the cure and is not: at k=1 there is no vote to outnumber.
     The shelf that fails is the one holding only ONE kind of thing. The answer
     is read off the SEEDED shelves' pack metadata at mount, so it can never
     drift from the data a child is looking at (eval-trainer proves exactly
     one such shelf per census pack). */
  const kindOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const id of [config.seedPack, config.crate]) for (const c of (id ? getPack(id)?.cards : undefined) ?? []) if (c.kind) m.set(c.id, c.kind);
    return m;
  }, [config.seedPack, config.crate]);
  const censusAnswer = useMemo(() => {
    const seeded = (config.seedPack ? getPack(config.seedPack)?.cards : undefined) ?? [];
    return classes.filter((c) => new Set(seeded.filter((x) => x.classId === c.id && x.kind).map((x) => x.kind)).size === 1).map((c) => c.id);
  }, [config.seedPack, classes]);
  const [censusKindsOpen, setCensusKindsOpen] = useState(false);
  const [censusPick, setCensusPick] = useState<string | null>(null);
  const [censusMisses, setCensusMisses] = useState(0);
  const [censusNote, setCensusNote] = useState<string | null>(null);
  const censusOk = !!censusPick && censusAnswer.includes(censusPick);
  const censusLocked = !!gates.census && !censusOk;
  const pickCensus = (classId: string) => {
    if (censusOk) return;
    setCensusPick(classId);
    if (censusAnswer.includes(classId)) { setCensusNote(null); return; }
    const kinds = new Set(examples.filter((e) => e.classId === classId).map((e) => kindOf.get(e.id) ?? "yours"));
    setCensusMisses((n) => n + 1);
    setCensusNote(`Look again. That shelf has ${kinds.size} kinds. Find the shelf with only one.`);
  };
  const addLocked = beforeLocked || censusLocked;
  /** Feeding is an addition too, so the before/after gate has to hold the crate
   *  shut until there IS a before — otherwise the comparison can be satisfied
   *  backwards, which is the thing the gate exists to prevent. */
  const feedLocked = crateLocked || addLocked;
  const gateRows: { label: string; ok: boolean }[] = [];
  if (gates.gridRead) gateRows.push({ label: gridPickOk ? "You found the worst pair" : "Find the worst pair: the biggest number off the green line", ok: gridPickOk });
  if (gates.gridImprove) gateRows.push({
    label: gridImproved
      ? `Worst pair fixed: ${firstWorstCount} → ${latestAtFirstWorst}`
      : firstGrid ? "Repair the worst pair, then run the grid again" : "Run the grid first, for a before",
    ok: gridImproved,
  });
  if (gates.showMin) gateRows.push({ label: `Try to ghost it: ${Math.min(wildLog.length, gates.showMin)}/${gates.showMin} drawings checked`, ok: wildLog.length >= gates.showMin });
  if (gates.census) gateRows.push({ label: censusOk ? "Census read: you found the one-kind shelf" : "Read the census: which shelf has only ONE kind?", ok: censusOk });
  if (gates.minPerClass) for (const c of gatedClasses) gateRows.push({ label: `${c.emoji} ${c.label}: ${Math.min(countBy(c.id), gates.minPerClass)}/${gates.minPerClass} examples`, ok: countBy(c.id) >= gates.minPerClass });
  // A step that gates ONE class ("draw two of the failing kind") must not print
  // that class before the child has read the tray and found it themselves.
  const hideGatedClass = gatedClasses.length < classes.length && trayHistory.length === 0;
  if (gates.drawnPerClass) for (const c of gatedClasses) gateRows.push({ label: hideGatedClass ? `draw ${gates.drawnPerClass} of the failing kind: ${Math.min(drawnBy(c.id), gates.drawnPerClass)}/${gates.drawnPerClass}` : `${c.emoji} draw your own: ${Math.min(drawnBy(c.id), gates.drawnPerClass)}/${gates.drawnPerClass}`, ok: drawnBy(c.id) >= gates.drawnPerClass });
  if (gates.requireFailFirst) gateRows.push({ label: failedOnce ? "You saw what one card does" : "Run the tray first, see what ONE card can do", ok: failedOnce });
  if (gates.trayMin && tray) gateRows.push({ label: `Test tray: ${trayBest ?? 0}/${tray.cards.length} right (need ${gates.trayMin})`, ok: (trayBest ?? 0) >= gates.trayMin });
  // The wall gate is answered FROM the run that is on screen, so it can only
  // be satisfied by looking at the bars.
  const trayDone = !!trayResults && !!tray && trayResults.length === tray.cards.length && !runningTray;
  const leastSure = trayDone ? trayResults!.reduce((a, b) => (b.confidence < a.confidence ? b : a)) : null;
  const leastSureId = leastSure?.cardId ?? null;
  // The cue word has to be the band that card ACTUALLY prints, because the
  // tile prints matchWord() and nothing else. Hardcoding "not close" sent L5's
  // class hunting for a word no card on that tray shows: measured on
  // blip-l5-poisoned + blip-l5-tray, the least-sure card reads "close" and is
  // the only one of the nine that does.
  const leastSureWord = leastSure ? matchWord(leastSure.confidence) : null;
  const wallOk = !!wallPick && wallPick === leastSureId;
  if (gates.readWall) gateRows.push({ label: wallOk ? "You read the wall" : "Find the card with the weakest match word", ok: wallOk });
  // readWallWrong: the target is the WRONG answer with the brightest word
  const wrongOnes = trayDone ? trayResults!.filter((r) => r.got !== r.expected) : [];
  const brightWrong = wrongOnes.length ? wrongOnes.reduce((a, b) => (b.confidence > a.confidence ? b : a)) : null;
  const brightWrongWord = brightWrong ? matchWord(brightWrong.confidence) : null;
  /* the child can only read the PRINTED WORD, so any miss wearing the
     brightest band passes — targeting raw confidence would fail a child on
     a difference the wall does not show */
  const wallWrongOk = !!wallPick && brightWrongWord !== null &&
    wrongOnes.some((r) => r.cardId === wallPick && matchWord(r.confidence) === brightWrongWord);
  const pickBrightWrong = (cardId: string) => {
    setWallPick(cardId);
    const picked = trayResults?.find((result) => result.cardId === cardId);
    if (picked && brightWrongWord && picked.got !== picked.expected && matchWord(picked.confidence) === brightWrongWord) {
      setWallNote(null);
      return;
    }
    const misses = wallMisses + 1;
    setWallMisses(misses);
    setWallNote(misses >= 3
      ? `Find a ✗ card whose word says “${brightWrongWord}.”`
      : picked?.got === picked?.expected
        ? "That card is right. Find a card with a ✗ first."
        : "That card is wrong, but compare its word with the other ✗ cards.");
  };
  if (gates.readWallWrong) gateRows.push({
    label: wallWrongOk
      ? "Caught it: bright AND wrong"
      : trayDone && wrongOnes.length === 0
        ? "Run the tray until a miss shows up"
        : "Find the MISS with the brightest match word",
    ok: wallWrongOk,
  });
  // sabotage: four measured phases (before → poison → drop → repair)
  if (gates.sabotage) {
    const ownNow = examples.filter((e) => e.id.startsWith("draw-")).length;
    const base = runMeta.length ? runMeta[0].right : null;
    const sawDrop = base !== null && runMeta.some((m, i) => i > 0 && m.own > 0 && m.right < base);
    const lastRun = runMeta.length ? runMeta[runMeta.length - 1] : null;
    const repaired = sawDrop && lastRun !== null && lastRun.own === 0 && base !== null && lastRun.right >= base;
    gateRows.push({ label: base === null ? "Run the tray CLEAN first, for a before" : `Clean score saved: ${base}/${tray?.cards.length ?? 9}`, ok: base !== null });
    gateRows.push({ label: ownNow > 0 || sawDrop ? "Fake planted in the wrong bucket" : "Draw a fake and file it in the WRONG bucket", ok: ownNow > 0 || sawDrop });
    gateRows.push({ label: sawDrop ? "Damage proven: the score DROPPED" : "Run the tray again. Did your fake do damage?", ok: sawDrop });
    gateRows.push({ label: repaired ? "Repaired: fake out, score back" : "Now repair it: take your fake out, run again", ok: repaired });
  }
  // The before/after gate needs a run, then their cards, then another run.
  const beforeAfterOk = firstDrawAtRun !== null && firstDrawAtRun >= 1 && trayHistory.length > firstDrawAtRun;
  if (gates.beforeAfter) {
    gateRows.push({
      label: beforeAfterOk
        ? `Before ${trayHistory[firstDrawAtRun! - 1]}/${tray?.cards.length ?? 6} → after ${trayHistory[trayHistory.length - 1]}/${tray?.cards.length ?? 6}`
        : firstDrawAtRun === null || firstDrawAtRun < 1
          ? "Run the tray FIRST, so you have a before"
          : "Now run the tray again, and compare",
      ok: beforeAfterOk,
    });
  }
  if (gates.cleanupTagged) {
    const left = examples.filter((e) => e.tag).length;
    gateRows.push({
      label: planted.total === 0
        ? "Nothing is planted in these buckets"
        : left === 0
          ? planted.total > 1
            ? `All ${planted.total} ${plantedWords.many} found and taken out`
            : `${cap(plantedWords.one)} found and taken out`
          : planted.total > 1
            ? `${left} of ${planted.total} ${plantedWords.many} still in the buckets…`
            : `A ${plantedWords.one} is hiding in a bucket…`,
      ok: left === 0,
    });
  }
  if (gates.finishRound) gateRows.push({ label: beltDone ? `Shift checked: all ${beltCards.length} cards` : `Check every card: ${beltIdx}/${beltCards.length}`, ok: beltDone });
  // The INSPECTION bar. `finishRound` passes for pressing a button once per
  // card, which is why every finale paid three stars whatever happened. This
  // scores what the CHILD decided, not what the Blip did — the Blip's answers
  // are authored and identical for everyone, so a bar on them cannot
  // discriminate, while a bar on the checking can.
  if (gates.roundMin) gateRows.push({
    label: beltDone
      ? `You caught ${beltScore} of ${beltCards.length}. You need ${gates.roundMin}.`
      : `Catch at least ${gates.roundMin} of ${beltCards.length}: ${beltScore} so far`,
    ok: beltDone && beltScore >= gates.roundMin,
  });
  const allOk = gateRows.length > 0 && gateRows.every((g) => g.ok);
  // In the narrow, two-column lesson workspace the physical TRAIN lever can
  // be above the fold once a Label Lab card collapses into its “ready” state.
  // This is deliberately the same action and eligibility as that lever — a
  // compact, sticky way back to the next learning move, not a shortcut around
  // the gates.
  const compactAction = (!trained || dirty)
    ? trainReady
      ? {
          label: training ? "TRAINING…" : trained ? "⚡ TRAIN AGAIN" : "⚡ TRAIN HATCH",
          onClick: doTrain,
          disabled: training,
        }
      : undefined
    : tray
      ? {
          label: runningTray ? "TESTING…" : "🧪 RUN TEST TRAY",
          onClick: runTray,
          disabled: runningTray,
        }
      : undefined;
  // Every other activity in the product rates the child's work
  // (LevelCompleteSplash.tsx:152 draws 3 gold for the smart way, else 2 and a
  // nudge). This stage deliberately has no splash — it buries the result the
  // child just made — so the stars go on the in-place strip instead. Pass is
  // 2★ because the required gates already did the forcing; 3★ is headroom.
  //
  // Each criterion measures the SMART WAY on its own step, in the maze's
  // sense: read the bars instead of guessing, repair instead of purge, make
  // your own cards earn their place. Missing one is still a pass.
  const s3 = gates.star3;
  const beforeScore = firstDrawAtRun !== null && firstDrawAtRun >= 1 ? trayHistory[firstDrawAtRun - 1] : null;
  const afterScore = trayHistory.length ? trayHistory[trayHistory.length - 1] : null;
  const starMisses: string[] = [];
  if (s3?.trayMin && (trayBest ?? 0) < s3.trayMin) starMisses.push(`get ${s3.trayMin} of ${tray?.cards.length ?? 6} right`);
  if (s3?.roundMin && beltScore < s3.roundMin) starMisses.push(`catch all ${s3.roundMin} of ${beltCards.length} on the shift`);
  if (s3?.wallFirstTry && wallMisses > 0) {
    starMisses.push(gates.readWallWrong
      ? "find a bright wrong answer first try"
      : "find the weakest-match card first try");
  }
  if (s3?.noExtraRemovals && extraRemovals > 0) starMisses.push(`take out ONLY the ${plantedNoun}`);
  if (s3?.censusFirstTry && censusMisses > 0) starMisses.push("find the one-kind shelf with your first pick");
  if (s3?.keepScore && beforeScore !== null && afterScore !== null && afterScore < beforeScore) starMisses.push("keep the score up with your own cards");
  const stars = !allOk ? 0 : starMisses.length === 0 ? 3 : 2;
  const starNudge = stars === 2 ? `Three stars next time: ${starMisses[0]}.` : undefined;
  // Say what they actually achieved, in their Blip's terms — never a generic
  // "complete!". The number here is the real tray score, same as the wall.
  // A collect step is passed with a LOW score on purpose (8 rockets alone read
  // 3 of 9): say the number and why, never "Nice!" over a 3.
  const partialCollect = !!collectionTarget && !!tray && trayBest != null && trayBest < tray.cards.length;
  const successLine = partialCollect
    ? `${HATCH_NAME} got ${trayBest} of ${tray!.cards.length} right. It can only answer from the buckets it has.`
    : tray && trayBest != null
      ? `Nice! ${HATCH_NAME} got ${trayBest} of ${tray.cards.length} right.`
      : `Nice! ${HATCH_NAME} did it.`;
  useEffect(() => {
    if (allOk && !wonRef.current) {
      wonRef.current = true;
      playSettleJingle();
      onWin();
    }
  }, [allOk, onWin]);

  /* ONE fixed name, and nothing can override it. `config.blipName` used to
   * win here, which meant any stale saved blob — or a preview harness passing
   * a name for its own convenience (preview-trainer.tsx:92 passes "Bolt") —
   * renamed the bot in front of a child, on a module whose validator bans the
   * old names outright. SproutSidebar.tsx:174 already resolved this the same
   * way: `const blipName = HATCH_NAME`. */
  const name = HATCH_NAME;

  /* Lesson 5 begins by making an unsettling but essential distinction: a
   * model can find a strong match and still be wrong. Keep the poisoned shelves,
   * the real new-card tray, and the exact bright-wrong gate—only remove the
   * dashboard clutter that hides the evidence a child has to compare. */
  const focusedPoisonCheck = config.seedPack === "blip-l5-poisoned"
    && config.allowDraw === false
    && !!gates.readWallWrong;
  if (focusedPoisonCheck) {
    return (
      <PoisonCheckBench
        name={name}
        classes={classes}
        examples={examples}
        trained={trained}
        dirty={dirty}
        training={training}
        onTrain={doTrain}
        trayCards={tray?.cards ?? []}
        runningTray={runningTray}
        onRunTray={runTray}
        trayResults={trayResults}
        onPick={pickBrightWrong}
        pickedId={wallPick}
        wallSolved={wallWrongOk}
        wallNote={wallNote}
        allOk={allOk}
        successLine={successLine}
        stars={stars}
        starNudge={starNudge}
        onAdvance={onAdvance}
      />
    );
  }

  /* Lesson 1 is the child’s first encounter with training. The full Bench is
   * useful later, when there is evidence to diagnose, but here it asks a new
   * learner to decode three dashboards before they have seen one memory form.
   * This narrow route is deliberately pinned to the authored first crate:
   * three stars and three hearts, then the same real trainer and tray. */
  const focusedFirstTraining = config.crate === "blip-l1-crate"
    && !config.seedPack
    && config.seedCards === undefined
    && config.allowDraw === false
    && !gates.requireFailFirst;
  if (focusedFirstTraining) {
    return (
      <FirstTrainingBench
        name={name}
        classes={classes}
        examples={examples}
        crateCards={crate?.cards ?? []}
        targetCount={gates.minPerClass ?? 3}
        onFeed={feedCard}
        trained={trained}
        dirty={dirty}
        training={training}
        onTrain={doTrain}
        trayCards={tray?.cards ?? []}
        runningTray={runningTray}
        onRunTray={runTray}
        trayResults={trayResults}
        allOk={allOk}
        successLine={successLine}
        stars={stars}
        starNudge={starNudge}
        onAdvance={onAdvance}
      />
    );
  }

  /* Lesson 2 is the first time a child gives an example a label. It needs a
   * deliberately small scene: one card, one question, and an actual shelf
   * that grows. The general-purpose Bench remains available for later,
   * messier investigations; putting its whole dashboard in front of this
   * first move makes the important cause-and-effect almost impossible to see.
   */
  if (collectionTarget && config.mission === "collect") {
    return (
      <CollectionBench
        name={name}
        target={collectionTarget}
        classes={classes}
        examples={examples}
        currentCard={collectionCards[0]}
        batchCards={collectionBatchCards}
        cardsLeft={collectionNeeded}
        targetCount={gates.minPerClass ?? 0}
        note={collectionNote}
        labelsDisabled={feedLocked}
        onLabel={labelCollectionCard}
        onBatch={addCollectionBatch}
        trained={trained}
        dirty={dirty}
        training={training}
        onTrain={doTrain}
        trayCards={tray?.cards ?? []}
        runningTray={runningTray}
        onRunTray={runTray}
        trayResults={trayResults}
        allOk={allOk}
        successLine={successLine}
        stars={stars}
        starNudge={starNudge}
        onAdvance={onAdvance}
      />
    );
  }

  /* L3 begins with the cleanest possible testing move: a prepared memory
   * shelf and a sealed tray. Keep that lesson out of the diagnostic Bench so
   * the child can first see what "new card" actually means. Steps that ask
   * for a repair still use the full Bench, because their controls are the
   * evidence the child has to investigate. */
  // A carried-in card can sink the tray, and the fresh-tray bench has no way to
  // take one out (no ✕, no ↺). Carry steps get the full bench, which has both.
  const focusedFreshTray = (isTestMission || newEyesSource) && !crate && config.allowDraw === false && !gates.readWall && !config.carryDrawings;
  if (focusedFreshTray) {
    return (
      <FreshTrayBench
        name={name}
        classes={classes}
        examples={examples}
        testSource={newEyesSource}
        trained={trained}
        dirty={dirty}
        training={training}
        onTrain={doTrain}
        trayCards={tray?.cards ?? []}
        runningTray={runningTray}
        onRunTray={runTray}
        trayResults={trayResults}
        allOk={allOk}
        successLine={successLine}
        stars={stars}
        starNudge={starNudge}
        onAdvance={onAdvance}
      />
    );
  }

  /* ── layout ── */
  if (config.mode === "game") {
    return (
      <div className="w-full h-full flex flex-col items-center gap-3 px-6 py-3 overflow-y-auto thin-scroll" style={{ background: "#f3f0fb" }}>
        <div className="w-full" style={{ maxWidth: 760 }}><TaskStrip goal={config.goal} rows={gateRows} hints={config.hints} onStartOver={onStartOver} /></div>
        <div className="flex-1 min-h-0 w-full flex flex-col items-center justify-center gap-5">
        {/* Say it out loud when the model on this belt was partly built by the
            child. Carrying their cards silently is the same as not carrying
            them: the point is that it is THEIR Blip doing the shift. */}
        {carriedCount > 0 && (
          <div className="rounded-full px-3.5 py-1.5 text-[12.5px] font-extrabold" style={{ background: "#f3ecff", color: "#8839ef", border: "1px solid #ddc9f6" }}>
            ✍️ Sorting with {carriedCount} card{carriedCount === 1 ? "" : "s"} you drew
          </div>
        )}
        <div className="flex items-center gap-8">
          <BlipFace verdict={beltVerdict} classes={classes} trained={trained} thinking={false} happy={allOk} />
          <div className="flex flex-col items-center gap-2">
            <div className="text-[13px] font-extrabold" style={{ color: "#6f688c" }}>Card {Math.min(beltIdx + 1, beltCards.length)} of {beltCards.length}</div>
            {beltCard && !beltDone ? <PixelThumb pixels={rasterize(beltCard.doodle)} size={110} ring="#cfc6e6" alt="the card on the reader now" /> : <div style={{ fontSize: 64 }}>📦</div>}
          </div>
          <div className="flex flex-col gap-2 min-w-[190px]">
            {classes.map((c) => {
              const share = beltVerdict?.match[c.id] ?? 0;
              return (
                <div key={c.id}>
                  <div className="text-[12px] font-bold" style={{ color: "#38324f" }}>{c.emoji} {c.label}</div>
                  <div style={{ height: 10, background: "#e6e0f4", borderRadius: 999 }}>
                    <div style={{ width: `${Math.round(share * 100)}%`, height: 10, borderRadius: 999, background: beltVerdict?.classId === c.id ? "#8839ef" : "#b9aede", transition: "width 260ms ease" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {beltDone && allOk ? (
          <div style={{ width: "min(560px, 92%)" }}>
            <SuccessStrip line={`Shift done. ${name} got ${beltModelRight} of ${beltCards.length} right, and you called all ${beltScore} correctly.`} onAdvance={onAdvance} stars={stars}
              celebrate={stars === 3 || beltScore === beltCards.length} />
          </div>
        ) : beltDone ? (
          /* The belt ran to the end and came up short of `roundMin`. Printing
             "Shift complete!" over that, with a Next button and a star strip,
             is exactly the fabricated pass this module argues against. And the
             belt is deterministic — same cards, same model, same answers — so
             "have another go" would be a second lie. Say what happened, and
             what would actually change it. */
          <div className="rounded-xl px-3 py-2.5 flex flex-col gap-1" style={{ width: "min(560px, 92%)", background: "#fff8ec", border: "1.5px solid #ecd9b0" }}>
            <span className="text-[14px] font-extrabold" style={{ color: "#8a6a2f" }}>
              Shift over. {name} got {beltModelRight} of {beltCards.length} right. You called {beltScore} of them correctly.
            </span>
            {gates.roundMin ? (
              <span className="text-[13px] font-extrabold" style={{ color: "#8a6a2f" }}>
                Go again and see if you can call all {gates.roundMin}.
              </span>
            ) : null}
            <span className="text-[12.5px] font-bold" style={{ color: "#6f688c" }}>
              It never says when it is wrong. Look at the card, then at the bin it chose, then decide.
            </span>
            {/* The recovery, where the child is actually looking. Telling them
                to start over while the only control is a 30px glyph at the top
                of the page is the same as not offering one. */}
            {onStartOver && (
              <button
                type="button"
                onClick={onStartOver}
                className="press-bounce rounded-full font-extrabold text-[13px] self-start mt-1"
                style={{ padding: "12px 20px", minHeight: 44, background: "#8a6a2f", color: "#fff", border: "none" }}
              >↺ Run the shift again</button>
            )}
          </div>
        ) : (
          /* The child's two moves. Hatch's answer is stated above the
             buttons rather than inside them, so the question being asked is
             "is that right?" and not "which button advances?". */
          <div className="flex flex-col items-center gap-2.5">
            <div className="text-[15px] font-extrabold" style={{ color: "#38324f" }}>
              {beltVerdict
                ? <>{name} says <span style={{ color: "#8839ef" }}>{classes.find((c) => c.id === beltVerdict.classId)?.emoji} {classes.find((c) => c.id === beltVerdict.classId)?.label}</span>{journalMode ? <>, and its word says <span style={{ color: "#b45309" }}>{matchWord(beltVerdict.confidence)}</span></> : null}. Is that right?</>
                : "No cards in the buckets, so this shift cannot run."}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => beltJudge(true)}
                disabled={!trained || !beltVerdict}
                aria-label={`${name} got this card right`}
                className="press-bounce rounded-full font-extrabold text-[15px]"
                style={{ padding: "12px 26px", background: "#1c7c3c", color: "#fff", border: "none", opacity: trained && beltVerdict ? 1 : 0.45 }}
              >✓ Right</button>
              <button
                type="button"
                onClick={() => beltJudge(false)}
                disabled={!trained || !beltVerdict}
                aria-label={`${name} got this card wrong`}
                className="press-bounce rounded-full font-extrabold text-[15px]"
                style={{ padding: "12px 26px", background: "#c02626", color: "#fff", border: "none", opacity: trained && beltVerdict ? 1 : 0.45 }}
              >✗ Wrong</button>
            </div>
          </div>
        )}

        {/* THE BELT, drawn. The step's story is "six cards ride the belt", and
            without the track that was one card centred in a half-empty panel.
            Slots show the run at a glance: done, on the reader now, still to
            come — and the bins below fill with what the Blip decided, so the
            child watches their own model do a shift. */}
        <div className="flex flex-col items-center gap-2 w-full" style={{ maxWidth: 620 }}>
          <div className="w-full rounded-2xl px-3 py-2.5 flex items-center justify-center gap-2" style={{ background: "#ece7f8", border: "1.5px solid #ddd4f0" }}>
            {beltCards.map((c, i) => {
              const done = i < beltIdx || (beltDone && i === beltIdx);
              const now = !beltDone && i === beltIdx;
              const rec = beltLog[i];
              return (
                /* The slot shows YOUR call, because that is what is scored.
                   What the Blip decided is in the bins underneath. A slot the
                   child mis-judged stays visible to the end of the shift, so
                   the miss can be talked about rather than just counted.

                   The card itself is drawn in the slot: the only channel that
                   said WHICH card each slot was used to be the `title`, and a
                   hover tooltip does not exist on the tablets these lessons
                   run on. The ✓/✗ badge and the aria-label carry the verdict;
                   the tooltip is now an extra rather than the only way in.

                   The `title` now uses the bot's real name, same as the
                   aria-label; scripts/module-7-playthrough.mjs finds a
                   mis-judged slot on the name-free substring instead. */
                <div
                  key={c.id}
                  title={done
                    ? `${rec?.ok ? `${HATCH_NAME} sorted this right` : `${HATCH_NAME} sorted this wrong`}, you ${rec?.judgedRight ? "spotted it" : "missed it"}`
                    : now ? "on the reader now" : "still to come"}
                  aria-label={done
                    ? `card ${i + 1}: ${name} sorted it ${rec?.ok ? "right" : "wrong"}, and you called it ${rec?.judgedRight ? "correctly" : "wrong"}`
                    : now ? `card ${i + 1}, on the reader now` : `card ${i + 1}, still to come`}
                  style={{
                    position: "relative",
                    width: 44, height: 44, borderRadius: 9, display: "grid", placeItems: "center",
                    background: done ? (rec?.judgedRight ? "#eefaf0" : "#fdf3f3") : "#fff",
                    border: `2px solid ${now ? "#8839ef" : done ? (rec?.judgedRight ? "#7fd292" : "#f3a1a1") : "#ddd4f0"}`,
                    transform: now ? "translateY(-6px) scale(1.12)" : "none",
                    boxShadow: now ? "0 8px 16px -8px rgba(136,57,239,.75)" : "none",
                    transition: "transform 200ms ease",
                    fontSize: 15, fontWeight: 900, color: "#9b93b5",
                  }}
                >
                  {done && rec ? (
                    <>
                      <PixelThumb pixels={rec.pixels} size={34} ring="transparent" />
                      <span
                        aria-hidden
                        style={{
                          position: "absolute", right: -3, bottom: -3, width: 18, height: 18, borderRadius: 999,
                          display: "grid", placeItems: "center", fontSize: 11, fontWeight: 900, color: "#fff",
                          background: rec.judgedRight ? "#1c7c3c" : "#c02626", border: "1.5px solid #fff",
                        }}
                      >{rec.judgedRight ? "✓" : "✗"}</span>
                    </>
                  ) : now ? "👁️" : i + 1}
                </div>
              );
            })}
          </div>
          <div className="flex items-start justify-center gap-3 w-full">
            {classes.map((c) => {
              const mine = beltLog.filter((r) => r.got === c.id);
              return (
                <div key={c.id} className="flex-1 rounded-2xl px-2.5 py-2" style={{ background: "#fff", border: "1.5px solid #e6e0f4", minHeight: 74 }}>
                  <div className="flex items-center justify-between mb-1.5 px-0.5">
                    <span className="text-[12.5px] font-extrabold" style={{ color: "#38324f" }}>{c.emoji} {c.label} bin</span>
                    <span className="text-[12px] font-black tabular-nums px-2 py-0.5 rounded-full" style={{ color: "#6f688c", background: "#f3f0fb" }}>{mine.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {mine.length === 0
                      ? <span className="text-[11.5px] font-bold px-0.5" style={{ color: "#b3abcb" }}>empty</span>
                      : mine.map((r) => (
                          <span key={r.cardId} style={{ position: "relative", lineHeight: 0 }}>
                            <PixelThumb
                              pixels={r.pixels}
                              size={34}
                              ring={r.ok ? "#7fd292" : "#f3a1a1"}
                              alt={`a card ${name} put in the ${c.label} bin, ${r.ok ? "right" : "wrong"}`}
                            />
                            <span
                              aria-hidden
                              style={{
                                position: "absolute", right: -4, bottom: -4, width: 16, height: 16, borderRadius: 999,
                                display: "grid", placeItems: "center", fontSize: 10, fontWeight: 900, color: "#fff",
                                background: r.ok ? "#1c7c3c" : "#c02626", border: "1.5px solid #fff",
                              }}
                            >{r.ok ? "✓" : "✗"}</span>
                          </span>
                        ))}
                  </div>
                </div>
              );
            })}
          </div>
          {journalMode && beltLog.length > 0 && <GhostJournal name={name} rows={beltLog} classes={classes} />}
        </div>
        </div>
      </div>
    );
  }

  /* The bench is a WORKBENCH, and it reads left to right in two halves:
   * what it has eaten, then the machine and what the machine did. The old
   * three fixed columns broke twice over — the results column collapsed to
   * 210px once the rail took its share (measured at 1180x900), and all three
   * panels were stretched to full height with their content pooled at the top,
   * so every step looked half-empty. Panels now HUG their content and sit on
   * the lavender ground; empty ground reads as air, an empty white box reads as
   * broken. Both halves flex, so nothing collapses. */
  /* The bench is a PLACE, not a panel. Every other stage in the product is a
   * lit scene with a world colour and things standing on a floor line
   * (PizzaStage.tsx:162 paints #2a1a12 and grounds its cast on a painted
   * floor; the same is true of the candy shop, the tower and the gorge).
   * Ours was white cards on flat lavender, which is why it read as a form.
   *
   * So: a dark workshop wall with the Blip's own light pooling on it, a wooden
   * bench across the bottom, and every control sitting ON that bench with a
   * lip and a shadow. Nothing about the controls moves — the affordances that
   * took several passes to get right are untouched — but they are now objects
   * in a room instead of cards on a background. */
  return (
    <div className="trainer-stage w-full h-full overflow-y-auto thin-scroll" style={{ background: "#1e1830", containerType: "inline-size" }}>
      {/* The whole workspace is sometimes a two-column lesson, not a full
          browser window. At that width the old row wrapped into “all three
          buckets, then the tray”, hiding the next action below a long scroll.
          Keep the real feed → train → test loop together in the visible
          portion; the bucket bank remains immediately below as the evidence
          the child can inspect when they need it. Container queries follow the
          actual Bench width rather than guessing from browser width. */}
      <style>{`
@container (max-width: 680px) {
  .trainer-stage .trainer-bench { align-items: stretch; }
  .trainer-stage .trainer-compact-action { display: inline-flex !important; }
  .trainer-stage .trainer-results {
    order: 1 !important;
    flex: 1 1 100% !important;
    min-width: 0 !important;
  }
  .trainer-stage .trainer-bucket-bank {
    order: 2 !important;
    flex: 1 1 100% !important;
    min-width: 0 !important;
  }
}
/* On a New Eyes draw step, the child has earned the right to draw only
   after seeing the first tray. Put that live next action at the top of the
   results column. The comparison and the evidence remain available directly
   below it; they must not be sacrificed merely to make the pad reachable. */
.trainer-stage .trainer-draw-pad--next { order: -1; }
`}</style>
    <div className="flex flex-col mx-auto" style={{ maxWidth: 1200 }}>

      {/* THE WALL — dark, with the Blip's own light pooling on it. */}
      <div className="flex flex-col gap-3 px-3 pt-3 pb-4" style={{
        background:
          "radial-gradient(120% 90% at 50% 96%, rgba(136,57,239,.34) 0%, rgba(136,57,239,0) 64%)," +
          "linear-gradient(180deg,#2b2247 0%,#241d3a 100%)",
      }}>
      <TaskStrip goal={config.goal} rows={gateRows} hints={config.hints} onStartOver={onStartOver} action={compactAction} />

          {/* The lever, across. It was a narrow 244px column with the button
              stacked under the face; laid out as a strip the Blip, the state
              and the one action the child needs read in a single line. */}
          <div className="rounded-2xl p-3 flex items-center gap-3 flex-wrap" style={{ background: "linear-gradient(180deg,#fffdf9,#f4eefc)", border: "1.5px solid #cbbfe6", boxShadow: "0 10px 20px -10px rgba(0,0,0,.65), inset 0 -3px 0 rgba(120,90,60,.18)" }}>
            <BlipFace verdict={verdict} classes={classes} trained={trained} thinking={training || runningTray} happy={allOk} ingest={ingest} />
            <div className="flex flex-col gap-1" style={{ flex: "1 1 160px", minWidth: 150 }}>
              {/* ONE voice: Hatch speaks its own state (the candy-customer
                  pattern) instead of a status strip narrating from nowhere */}
              <div style={{ position: "relative", background: "#fff", border: "2px solid #ddd4f0", borderRadius: 14, padding: "8px 12px" }}>
                <div aria-hidden style={{ position: "absolute", left: -7, top: 16, width: 12, height: 12, background: "#fff", borderLeft: "2px solid #ddd4f0", borderBottom: "2px solid #ddd4f0", transform: "rotate(45deg)" }} />
                <div className="text-[13.5px] font-bold" style={{ color: trained ? "#6f688c" : "#8839ef", lineHeight: 1.4 }}>
                  {ingest
                    ? "Learning your cards…"
                    : crateLocked
                      ? `Pull TRAIN, then run the tray. See what ONE card can do.`
                      : beforeLocked
                        // before/after steps open with the crate and pad shut:
                        // the first job is a number, not a card
                        ? (trained ? "Run the tray for a before. Then you can add cards." : "Pull TRAIN, then run the tray for a before.")
                      : censusLocked
                        ? "Before you add anything, read my census. Which shelf has only one kind?"
                      : gates.requireFailFirst && failedOnce && crateLeft.length > 0 && !dirty
                        ? "Now feed me the whole crate, then pull TRAIN."
                      : !trained
                        ? hasCrate
                          ? `I know NOTHING yet. Feed me, then pull TRAIN.`
                          : `I know NOTHING yet. Pull TRAIN to teach me.`
                        : dirty
                          ? "New cards in my buckets. Pull TRAIN again."
                          : allOk
                            ? "That was a good shift, Trainer."
                            : "I am trained and ready."}
                </div>
                {note && <div className="text-[12px] font-bold" style={{ color: "#b45309", marginTop: 3 }}>{note}</div>}
              </div>
              {/* The module's spine, small and secondary — it says where you are
                  in the cycle, not what this step wants. The task strip above
                  carries the job. */}
              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                {[
                  // Step 1 tracks what is actually possible: a seeded bench
                  // (steps 5, 6, 8) ships no crate, a drawing step wants
                  // drawings rather than crate taps, and while the crate is
                  // shut for the flop nothing can be fed at all. A lit "feed
                  // it" in any of those sends the child hunting for a control
                  // that is not there.
                  gates.drawnPerClass
                    ? { n: 1, label: "Draw your own, add them", on: !addLocked && classes.some((c) => drawnBy(c.id) < (gates.drawnPerClass ?? 0)) }
                    : collectionTarget
                      ? { n: 1, label: `Label ${collectionTarget.label}`, on: !feedLocked && collectionCards.length > 0 }
                    : hasCrate
                      ? { n: 1, label: "Feed it examples", on: !feedLocked && (!trained || dirty || (!!gates.requireFailFirst && failedOnce && crateLeft.length > 0)) }
                      : { n: 1, label: "Examples already in the buckets", on: false },
                  { n: 2, label: "Pull TRAIN", on: dirty || !trained },
                  { n: 3, label: "Test what it learned", on: trained && !dirty },
                ].map((r, i) => (
                  <span key={r.n} className="flex items-center gap-1.5">
                    {i > 0 && <span aria-hidden style={{ color: "#ddd4f0", fontWeight: 900 }}>·</span>}
                    <span
                      className="grid place-items-center rounded-full text-[11px] font-black"
                      style={{ width: 19, height: 19, flexShrink: 0, background: r.on ? "#8839ef" : "#ece7f8", color: r.on ? "#fff" : "#9b93b5" }}
                    >{r.n}</span>
                    <span className="text-[11.5px] font-bold" style={{ color: r.on ? "#38324f" : "#b3abcb" }}>{r.label}</span>
                  </span>
                ))}
              </div>
            </div>
          {/* The projection, thrown on the wall right beside the Blip that makes it. */}
          <div className="rounded-2xl p-2.5 flex flex-col gap-1.5" style={{ position: "relative", overflow: "hidden", flex: "2 1 300px", minWidth: 260, background: "linear-gradient(180deg,#2c2350,#211a3c)", border: "1.5px solid #4a3f77", boxShadow: "inset 0 0 26px rgba(136,57,239,.35)" }}>
            <style>{`
@keyframes wall-flash{0%{opacity:0}18%{opacity:.55}100%{opacity:0}}
@keyframes wall-scan{0%{transform:translateY(-30px)}100%{transform:translateY(140px)}}
`}</style>
            {/* a slow scanline keeps the wall alive; a one-shot flash marks
                the moment a gulp becomes a trained model */}
            <div aria-hidden style={{ position: "absolute", left: 0, right: 0, top: 0, height: 26, background: "linear-gradient(180deg, transparent, rgba(165,107,255,.14), transparent)", animation: "wall-scan 7.5s linear infinite" }} />
            {trainedCount > 0 && trainedCount !== Number.MAX_SAFE_INTEGER && (
              <div key={trainedCount} aria-hidden style={{ position: "absolute", inset: 0, background: "radial-gradient(80% 80% at 50% 50%, rgba(255,209,102,.5), transparent 70%)", animation: "wall-flash 750ms ease-out both", pointerEvents: "none" }} />
            )}
            <div className="flex items-center justify-between">
              {/* Not "thinks". Five lessons argue that it does not think, it
                  matches the closest card it remembers, and this panel draws
                  exactly that: how close the nearest card in each bucket is. */}
              <span className="text-[12.5px] font-extrabold" style={{ color: "#d9cffa" }}>🔎 {name} matches it against…</span>
              {lastInput && (
                <span className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold" style={{ color: "#9b8fd0" }}>looking at:</span>
                  <PixelThumb pixels={lastInput} size={38} alt="the card it is looking at" />
                </span>
              )}
            </div>
            {classes.map((c) => {
              const share = verdict?.match[c.id] ?? 0;
              const isBest = verdict?.classId === c.id;
              return (
                <div key={c.id} className="flex items-center gap-2">
                  <span className="text-[15px] w-7 text-center" aria-hidden>{c.emoji}</span>
                  <div className="flex-1" style={{ height: 15, background: "rgba(255,255,255,.10)", borderRadius: 999 }}>
                    <div style={{ width: `${Math.round(share * 100)}%`, height: 16, borderRadius: 999, background: isBest ? "linear-gradient(90deg,#a56bff,#ffd166)" : "#5b4f8c", boxShadow: isBest ? "0 0 14px rgba(255,209,102,.55)" : "none", transition: "width 260ms ease" }} />
                  </div>
                  <span className="text-[11.5px] font-black text-right" style={{ color: isBest ? "#ffd166" : "#8e82c4", width: 74 }}>{verdict ? matchWord(share) : "—"}</span>
                </div>
              );
            })}
          </div>
            <button
              type="button"
              onClick={doTrain}
              disabled={training || runningTray || (!dirty && trained)}
              className="press-bounce rounded-2xl font-black text-[17px]"
              style={{
                padding: "16px 26px",
                minWidth: 168,
                background: training ? "#b9aede" : dirty || !trained ? "linear-gradient(135deg, #8839ef, #FF2D87)" : "#e4ddf3",
                color: dirty || !trained || training ? "#fff" : "#9b93b5",
                border: "none",
                boxShadow: dirty || !trained ? "0 8px 22px -8px rgba(136,57,239,0.55)" : "none",
              }}
            >
              {training ? "TRAINING…" : trained && !dirty ? "TRAINED ✓" : "⚡ TRAIN"}
            </button>
          </div>

      </div>

      {/* THE BENCH — the wooden surface everything else stands on. A flow
          section, not an absolute band, so the floor line lands under the
          machine at every panel height instead of cutting through a bin. */}
      <div className="trainer-bench flex items-start gap-3 flex-wrap px-3 pt-3 pb-4" style={{
        background:
          "repeating-linear-gradient(93deg, rgba(0,0,0,.06) 0px, rgba(0,0,0,.06) 2px, transparent 2px, transparent 54px)," +
          "repeating-linear-gradient(1deg, rgba(255,226,180,.05) 0px, rgba(255,226,180,.05) 1px, transparent 1px, transparent 11px)," +
          "linear-gradient(180deg,#7d5636 0%,#63452a 5%,#4a3220 100%)",
        boxShadow: "inset 0 3px 0 rgba(255,222,176,.38), inset 0 14px 26px -14px rgba(0,0,0,.8), 0 22px 34px -12px rgba(0,0,0,.75)",
      }}>

        {/* L2 · LABEL LAB. The old full crate asked a child to find the eight
            right cards among thirty and then silently used the authored label.
            This panel puts the learning action first: look at ONE card, say
            which bucket it belongs in, then see the pile grow. */}
        {collectionTarget && (
          <section
            aria-label="Label the next card"
            className="rounded-2xl p-3 flex items-center gap-3 flex-wrap"
            style={{
              flexBasis: "100%",
              background: "linear-gradient(135deg,#fff9ea,#fdf1e0)",
              border: "2px solid #e8bb6d",
              boxShadow: "0 10px 20px -10px rgba(0,0,0,.65), inset 0 2px 0 rgba(255,255,255,.9)",
            }}
          >
            <div className="flex flex-col gap-0.5" style={{ minWidth: 138 }}>
              <span className="text-[13px] font-black" style={{ color: "#7c4a08" }}>🏷️ LABEL LAB</span>
              <span className="text-[12px] font-bold" style={{ color: "#95631d" }}>
                {collectionCards.length
                  ? `${collectionNeeded} card${collectionNeeded === 1 ? "" : "s"} left for ${collectionTarget.label}`
                  : `${gates.minPerClass ?? 0} ${collectionTarget.label} are ready.`}
              </span>
            </div>
            {collectionCards[0] ? (
              <>
                <div className="rounded-2xl p-2" style={{ background: "#fff", border: "2px solid #f2d39a", lineHeight: 0 }}>
                  <PixelThumb pixels={rasterize(collectionCards[0].doodle)} size={72} ring="#e8bb6d" alt="The next sticker card from the drop" />
                </div>
                <div className="flex flex-col gap-1.5" style={{ flex: "1 1 320px" }}>
                  <span className="text-[14px] font-extrabold" style={{ color: "#4d3518" }}>Which bucket does this sticker belong in?</span>
                  <div className="flex gap-2 flex-wrap" role="group" aria-label="Choose a label for this card">
                    {classes.map((c, ci) => {
                      const colour = classInk(ci);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => labelCollectionCard(c.id)}
                          disabled={feedLocked}
                          aria-label={`Label as ${c.label}`}
                          className="press-bounce rounded-xl text-[14px] font-black"
                          style={{ minHeight: 48, padding: "10px 16px", background: colour.tint, color: colour.ink, border: `2px solid ${colour.edge}`, opacity: feedLocked ? 0.45 : 1 }}
                        >{c.emoji} {c.label}</button>
                      );
                    })}
                  </div>
                  {collectionNote && (
                    <span role="status" className="text-[12.5px] font-bold" style={{ color: collectionNote.startsWith("Yes!") ? "#1c7c3c" : "#b45309" }}>
                      {collectionNote}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 text-[14px] font-extrabold" style={{ color: "#1c7c3c" }}>
                <span aria-hidden style={{ fontSize: 25 }}>✓</span>
                The bucket has what it needs. Pull TRAIN and test Hatch.
              </div>
            )}
          </section>
        )}

        {/* L6 · THE SHELF CENSUS. Two reads, in order: how many (they are
            equal, so it looks fair), then which KINDS (one shelf holds only
            one). The pick is checked against the seeded data, and adding stays
            shut until it is right, so the fix is aimed, never a pile-on. */}
        {gates.census && (
          <CensusPanel
            classes={classes}
            examples={examples}
            kindOf={kindOf}
            kindsOpen={censusKindsOpen}
            onOpenKinds={() => setCensusKindsOpen(true)}
            pick={censusPick}
            solved={censusOk}
            note={censusNote}
            onPick={pickCensus}
          />
        )}

        {/* ── LEFT · WHAT IT HAS EATEN — buckets, the crate, the pad. Every
                input the child has lives in one column. ───────────────── */}
        <div className="trainer-bucket-bank flex flex-col gap-2" style={{ flex: "0 1 330px", minWidth: 260 }}>
          {classes.map((c, ci) => { const ik = classInk(ci); return (
            <div key={c.id} className="rounded-2xl p-2" style={{ background: ik.tint, border: `2px solid ${ik.edge}`, boxShadow: "0 10px 20px -10px rgba(0,0,0,.65), inset 0 -4px 0 rgba(0,0,0,.08)" }}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[13px] font-extrabold rounded-full" style={{ background: ik.ink, color: "#fff", padding: "3px 11px" }}>{c.emoji} {c.label}</span>
                <span className="text-[13px] font-black tabular-nums px-2 py-0.5 rounded-full" style={{ color: ik.ink, background: "#fff" }}>{countBy(c.id)}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 rounded-xl p-1.5" style={{ background: "rgba(255,255,255,.6)", boxShadow: "inset 0 2px 6px rgba(0,0,0,.09)", minHeight: 62 }}>
                {examples.filter((e) => e.classId === c.id).map((e, i) => (
                  /* The ✕ is a SIBLING button, not a <span onClick> nested
                     inside the card button. Nested interactives are invalid
                     HTML, and the span carried no role, tabIndex or key
                     handler — so on the seven steps that gate on
                     cleanupTagged, taking the planted card out was impossible
                     with a keyboard, i.e. the step could not be finished at
                     all without a mouse. */
                  <div key={e.id} style={{ position: "relative", lineHeight: 0 }}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(selectedId === e.id ? null : e.id)}
                      // The "example in <bucket>" prefix is load-bearing:
                      // scripts/trainer-playtest.mjs:86 and
                      // scripts/module-7-playthrough.mjs:97 address these
                      // tiles by it (Playwright name matching is a substring,
                      // so the numbering appends safely). The number is what
                      // makes sixteen identical names tellable apart, and
                      // "drew it yourself" is the green ring said out loud —
                      // which cards are YOURS is the whole point of the
                      // before/after step.
                      aria-label={`example in ${c.label}, card ${i + 1}${e.source === "draw" ? ", you drew it" : ""}`}
                      aria-pressed={selectedId === e.id}
                      style={{ background: "none", border: "none", padding: 0, cursor: "pointer", lineHeight: 0 }}
                    >
                      <PixelThumb pixels={e.pixels} size={48} ring={selectedId === e.id ? "#FF2D87" : e.source === "draw" ? "#7fd292" : "#e6e0f4"} />
                    </button>
                    {selectedId === e.id && (
                      <button
                        type="button"
                        onClick={() => removeExample(e.id)}
                        aria-label={`Take this card out of ${c.label}`}
                        style={{ position: "absolute", top: -10, right: -10, width: 28, height: 28, borderRadius: 999, background: "#ef4444", color: "#fff", fontSize: 15, fontWeight: 800, display: "grid", placeItems: "center", border: "2px solid #fff", padding: 0, cursor: "pointer", lineHeight: 1, boxShadow: "0 2px 6px rgba(0,0,0,0.25)" }}
                      >✕</button>
                    )}
                  </div>
                ))}
                {countBy(c.id) === 0 && (
                  <span className="text-[12px] px-1 py-2" style={{ color: "#8a83a8" }}>empty. Feed it examples</span>
                )}
              </div>
            </div>
          );})}
        </div>

        {/* ── RIGHT · THE MACHINE AND WHAT IT DID ───────────────────────── */}
        <div className="trainer-results flex flex-col gap-2.5" style={{ flex: "1.7 1 420px", minWidth: 330 }}>

          {tray && (
            <div className="rounded-2xl p-3 flex flex-col gap-2" style={{ background: "linear-gradient(180deg,#f1f3f8,#d8dde9)", border: "1.5px solid #9aa4bd", boxShadow: "0 10px 20px -10px rgba(0,0,0,.65), inset 0 2px 0 rgba(255,255,255,.9), inset 0 -3px 0 rgba(70,80,110,.18)" }}>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[15px] font-extrabold" style={{ color: "#38324f" }}>🧪 Test tray</span>
                <div className="flex items-center gap-2">
                  {/* These are SCORES, not a count of attempts — "tries: 6"
                      read as six tries. It only earns its space once there is
                      a second run to compare against; before that the big
                      number beside the tray already says it. */}
                  {trayHistory.length > 1 && (
                    <span className="text-[11.5px] font-bold tabular-nums" style={{ color: "#6f688c" }}>right each run: {trayHistory.join(" → ")}</span>
                  )}
                  <button type="button" ref={fullTrayRef} onClick={runTray} disabled={runningTray || training || !trained} className="press-bounce rounded-full text-[15px] font-extrabold" style={{ padding: "12px 20px", minHeight: 48, background: "#8839ef", color: "#fff", border: "none", opacity: runningTray || training || !trained ? 0.45 : 1 }}>
                    {runningTray ? "Testing…" : "Run the tray →"}
                  </button>
                </div>
              </div>
              {isTestMission && (
                <div className="rounded-xl px-3 py-2 flex flex-col gap-1.5" style={{ background: "linear-gradient(135deg,#eef4ff,#f5f0ff)", border: "1.5px solid #c9d8f7" }}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[14px] font-black" style={{ color: "#36589b" }}>🧪 TEST LOG</span>
                    <span className="text-[13px] font-bold" style={{ color: "#6576a0" }}>{tray.cards.length} fresh cards - Hatch has never seen these</span>
                  </div>
                  {trayHistory.length ? (
                    <div className="flex items-center gap-1.5 flex-wrap" aria-label="Test score history">
                      {trayHistory.map((score, i) => (
                        <span key={`${score}-${i}`} className="rounded-lg px-2 py-1 text-[13px] font-black tabular-nums" style={{ color: "#2f477b", background: "#fff", border: "1px solid #c9d8f7" }}>
                          Run {i + 1}: {score}/{tray.cards.length}
                        </span>
                      ))}
                      {trayHistory.length > 1 && (() => {
                        const change = trayHistory[trayHistory.length - 1] - trayHistory[0];
                        return <span className="text-[13px] font-extrabold" style={{ color: change > 0 ? "#1c7c3c" : "#9b6517" }}>
                          {change > 0 ? `↑ ${change} more right` : "↔ No change yet"}
                        </span>;
                      })()}
                    </div>
                  ) : (
                    <span className="text-[14px] font-bold" style={{ color: "#58698e", lineHeight: 1.4 }}>Train Hatch, then run the tray. Your first honest number goes in the Test Log.</span>
                  )}
                </div>
              )}
              {/* The two illustrated sources make New Eyes visible: the same
                  test can be fresh from MY hand or from the CREW'S hands.
                  Draw steps keep this explanation; the pad itself moves above
                  the tray evidence once drawing is the learner's next move. */}
              {newEyesSource && (
                <div className="rounded-xl px-3 py-2.5 flex flex-col gap-2" style={{ background: "linear-gradient(135deg,#f0f8f5,#eff4ff)", border: "1.5px solid #b9dfd0" }}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[14px] font-black" style={{ color: "#167665" }}>👀 NEW EYES CHECK</span>
                    <span className="text-[13px] font-bold" style={{ color: "#4b7f73" }}>These cards are new either way. The hands that drew them matter.</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { id: "mine", icon: "✍️", title: "MY HAND", detail: "Fresh cards I drew" },
                      { id: "crew", icon: "🧑‍🤝‍🧑", title: "CREW'S 3 HANDS", detail: "Fresh cards other people drew" },
                    ] as const).map((source) => {
                      const active = source.id === newEyesSource;
                      return (
                        <div key={source.id} className="rounded-lg px-2.5 py-2 flex items-center gap-2" style={{ background: active ? "#fff" : "rgba(255,255,255,.52)", border: `2px solid ${active ? "#25a48c" : "transparent"}`, boxShadow: active ? "0 2px 7px rgba(22,118,101,.15)" : "none" }}>
                          <span aria-hidden style={{ fontSize: 19 }}>{source.icon}</span>
                          <span className="flex flex-col min-w-0">
                            <span className="text-[13px] font-black" style={{ color: active ? "#167665" : "#648b82" }}>{source.title}</span>
                            <span className="text-[12px] font-bold" style={{ color: "#63877f" }}>{source.detail}</span>
                          </span>
                          {active && <span className="ml-auto text-[12px] font-black" style={{ color: "#167665" }}>NOW</span>}
                        </div>
                      );
                    })}
                  </div>
                  <span className="text-[14px] font-bold" style={{ color: "#426d63", lineHeight: 1.4 }}>
                    {newEyesSource === "crew" ? "The crew tray asks whether Hatch learned more than one person's drawing style." : "Your tray is a warm-up. The crew tray comes next."}
                  </span>
                </div>
              )}
              {gridOn && latestGrid && (
                <GhostGridPanel
                  grid={latestGrid}
                  before={trayHistory.length >= 2 ? firstGrid : null}
                  picking={!!gates.gridRead && !gridPickOk}
                  pick={gridPick}
                  pickOk={gridPickOk}
                  note={gridNote}
                  onPick={pickGridCell}
                  name={name}
                />
              )}
              {trayResults?.length ? (
                <>
                <div className="flex flex-wrap items-start gap-2.5">
                  {trayResults.map((r) => {
                    const ok = r.got === r.expected;
                    const picking = (!!gates.readWall && trayDone && !wallOk)
                      || (!!gates.readWallWrong && trayDone && !wallWrongOk && wrongOnes.length > 0);
                    const picked = wallPick === r.cardId;
                    const tile = (
                      <div className="flex flex-col items-center gap-1 rounded-lg p-1.5" style={{
                        background: ok ? "#f2fbf4" : "#fdf3f3",
                        border: `1px solid ${picked ? "#8839ef" : ok ? "#cfeed8" : "#f6d5d5"}`,
                        boxShadow: picked ? "0 0 0 2px rgba(136,57,239,.35)" : "none",
                      }}>
                        <PixelThumb pixels={r.pixels} size={56} ring={ok ? "#7fd292" : "#f3a1a1"} alt={`a ${classes.find((c) => c.id === r.expected)?.label ?? r.expected} card`} />
                        <span className="text-[12px] font-black" style={{ color: ok ? "#1c7c3c" : "#c02626" }}>
                          {ok ? "✓" : "✗"} {classes.find((c) => c.id === r.got)?.emoji ?? "?"}
                        </span>
                        {/* This word is the ENTIRE answer channel for the
                            readWall gate, so it has to be legible: #9b93b5 on
                            these tiles measures 2.7:1, well under the 4.5 AA
                            bar. #6f688c is this palette's darker step and
                            measures 4.8:1 on the same two backgrounds. */}
                        <span className="text-[11px] font-bold" style={{ color: "#6f688c" }}>{matchWord(r.confidence)}</span>
                      </div>
                    );
                    return picking ? (
                      <button
                        key={r.cardId}
                        type="button"
                        className="press-bounce"
                        style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
                        // The "tray card, <word>" prefix is load-bearing —
                        // scripts/trainer-playtest.mjs:80 and
                        // scripts/module-7-playthrough.mjs:113 read the
                        // confidence band straight off this name — so the rest
                        // appends. Without it the name said the band and
                        // nothing else: not what the card was, not whether it
                        // was right, which is most of what is on the tile.
                        aria-label={`tray card, ${matchWord(r.confidence)}, a ${classes.find((c) => c.id === r.expected)?.label ?? r.expected} card, ${name} said ${classes.find((c) => c.id === r.got)?.label ?? "nothing"}, ${ok ? "right" : "wrong"}`}
                        onClick={() => {
                          setWallPick(r.cardId);
                          if (gates.readWallWrong) {
                            if (brightWrongWord && r.got !== r.expected && matchWord(r.confidence) === brightWrongWord) { setWallNote(null); return; }
                            const missesW = wallMisses + 1;
                            setWallMisses(missesW);
                            setWallNote(missesW >= 3
                              ? `Not that one. You want a ✗ card whose word says "${brightWrongWord}".`
                              : r.got === r.expected
                                ? "That one is RIGHT. You are hunting a miss that still reads bright."
                                : "A miss, yes, but not the brightest one. Compare the words under the ✗ cards.");
                            return;
                          }
                          if (r.cardId === leastSureId) { setWallNote(null); return; }
                          // Escalating, not answering. The correction used to
                          // repeat the target word on the very first miss, and
                          // since exactly one card on each of these trays
                          // carries that word (measured at k=1: L1 tray one
                          // "not close" of six, L4 crew one "not close" of
                          // twelve, L5 tray one "close" of nine), the hint WAS
                          // the answer. Say what to do instead; name the word
                          // only once a child is genuinely stuck.
                          // No percentages either: percent is a Grade 6 idea
                          // and this wall speaks in words.
                          const misses = wallMisses + 1;
                          setWallMisses(misses);
                          setWallNote(misses >= 3
                            ? `Not that one. The card you want is the one that says "${leastSureWord}".`
                            : "Not that one. Read the word under each card, and find the one with the weakest match word.");
                        }}
                      >{tile}</button>
                    ) : <div key={r.cardId}>{tile}</div>;
                  })}
                  {!runningTray && trayResults.length === tray.cards.length && (
                    /* The score is a counter on the MACHINE, not a number in
                       the margin — same dark glass as the projection wall, so
                       the tray and the wall read as one instrument. */
                    <div className="self-center ml-auto rounded-xl px-3.5 py-2 text-center" style={{ background: "linear-gradient(180deg,#2c2350,#211a3c)", border: "1.5px solid #4a3f77", boxShadow: "inset 0 0 16px rgba(136,57,239,.35)" }}>
                      <div className="text-[27px] font-black tabular-nums leading-none" style={{ color: "#ffd166", textShadow: "0 0 12px rgba(255,209,102,.5)" }}>
                        {trayResults.filter((r) => r.got === r.expected).length}/{tray.cards.length}
                      </div>
                      <div className="text-[10.5px] font-bold" style={{ color: "#9b8fd0" }}>right</div>
                    </div>
                  )}
                </div>

                {/* Read-the-wall prompt: the step is named for the bars, so the
                    child answers a question only the bars can answer. */}
                {gates.readWall && trayDone && !wallOk && (
                  <div className="rounded-xl px-3 py-2 flex flex-col gap-1" style={{ background: "#f3ecff", border: "1px solid #ddc9f6" }}>
                    <span className="text-[13px] font-extrabold" style={{ color: "#8839ef" }}>
                      👆 Which card has the WEAKEST match word? Read the word under each card, then tap that one.
                    </span>
                    {wallNote && (
                      <span className="text-[12.5px] font-bold" style={{ color: "#b45309" }}>{wallNote}</span>
                    )}
                  </div>
                )}
                {/* The bright-miss read had its taps counted against the 3★ bar
                    but no prompt, so a wrong tap cost a star in silence. */}
                {gates.readWallWrong && trayDone && !wallWrongOk && wrongOnes.length > 0 && (
                  <div className="rounded-xl px-3 py-2 flex flex-col gap-1" style={{ background: "#f3ecff", border: "1px solid #ddc9f6" }}>
                    <span className="text-[13px] font-extrabold" style={{ color: "#8839ef" }}>
                      👆 Which ✗ card has the BRIGHTEST match word? A strong match can still be wrong. Tap that one.
                    </span>
                    {wallNote && (
                      <span className="text-[12.5px] font-bold" style={{ color: "#b45309" }}>{wallNote}</span>
                    )}
                  </div>
                )}

                {/* WHY it missed. At k=1 the nearest remembered card IS the
                    reason, so the child sees the actual cause instead of being
                    told that a cause exists. This is the thinking move of the
                    whole module: a wrong answer is traceable to a card you fed
                    it. */}
                {trayDone && trayResults.some((r) => r.got !== r.expected) && (
                  <div className="rounded-xl p-2.5 flex flex-col gap-2" style={{ background: "#fff8f6", border: "1px solid #f6d5d5" }}>
                    <span className="text-[12.5px] font-extrabold" style={{ color: "#c02626" }}>🔎 Why it missed</span>
                    {trayResults.filter((r) => r.got !== r.expected).map((r) => {
                      const near = examples.find((e) => e.id === r.nearestId);
                      return (
                        <div key={r.cardId} className="flex items-center gap-2 flex-wrap">
                          <PixelThumb pixels={r.pixels} size={40} ring="#f3a1a1" alt={`the ${classes.find((c) => c.id === r.expected)?.label ?? r.expected} card it got wrong`} />
                          <span className="text-[12px] font-bold" style={{ color: "#6f688c" }}>
                            it said {classes.find((c) => c.id === r.got)?.emoji}
                          </span>
                          {near && <>
                            <span className="text-[12px] font-bold" style={{ color: "#9b93b5" }}>because the closest card it remembers is</span>
                            <PixelThumb pixels={near.pixels} size={40} ring="#e6e0f4" alt={`the closest card it remembers, from the ${classes.find((c) => c.id === near.classId)?.label ?? near.classId} bucket`} />
                            <span className="text-[12px] font-bold" style={{ color: "#6f688c" }}>
                              from the {classes.find((c) => c.id === near.classId)?.emoji} bucket
                            </span>
                          </>}
                        </div>
                      );
                    })}
                  </div>
                )}
                </>
              ) : (
                /* Not an empty box with a sentence in it. The tray's cards are
                 * shown face-up but dimmed BEFORE the run, so "cards it has
                 * never seen" is a thing the child can look at rather than a
                 * claim — and it previews the test it is about to run. */
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex flex-wrap items-center gap-2">
                    {tray.cards.map((c) => (
                      <div key={c.id} style={{ opacity: 0.4, filter: "grayscale(1)" }}>
                        <PixelThumb pixels={rasterize(c.doodle)} size={46} ring="#e6e0f4" />
                      </div>
                    ))}
                  </div>
                  <span className="text-[12.5px] font-bold flex-1 min-w-[160px]" style={{ color: "#9b93b5", lineHeight: 1.45 }}>
                    {tray.cards.length} cards {name} has never seen.{" "}
                    {trained ? "Run the tray and watch what it does with them." : "Train it first, then run the tray."}
                  </span>
                </div>
              )}
            </div>
          )}

          {allOk && <SuccessStrip line={successLine} onAdvance={onAdvance} stars={stars} nudge={starNudge}
            celebrate={stars === 3 || (!!tray && trayBest === tray.cards.length)} />}

          {/* THE PAD — once a New Eyes tray has run, this becomes the child's
              immediate next move. Its conditional order lifts it above the
              completed result wall, while keeping the illustrated comparison
              and traceable evidence on the same Bench below. */}
          {config.allowDraw !== false && (
            <div className={`trainer-draw-pad rounded-2xl p-2.5 flex flex-col gap-2${newEyesSource && trayResults?.length && !addLocked ? " trainer-draw-pad--next" : ""}`} style={{ background: "linear-gradient(180deg,#fffdf6,#faf4e6)", border: "1.5px solid #e0d5b8", boxShadow: "0 10px 20px -10px rgba(0,0,0,.65), inset 0 -3px 0 rgba(120,90,60,.14)" }}>
              <div className="text-[13px] font-extrabold px-0.5" style={{ color: addLocked ? "#8a83a8" : "#5a4a28" }}>
                {addLocked ? (beforeLocked ? "🔒 Run the tray first, for a before" : "🔒 Read the census first") : `✍️ Draw your own${examples.filter((e) => e.source === "draw").length ? ` · ${examples.filter((e) => e.source === "draw").length} by you` : ""}`}
              </div>
              <div className="flex items-center gap-3 flex-wrap">
              <div style={{ position: "relative", width: "min(190px, 46%)", minWidth: 150, flexShrink: 0 }}>
                <canvas
                  ref={canvasRef}
                  // The pad is the one canvas on this bench a child interacts with;
                  // every other one is a thumbnail. Naming it gives it an
                  // accessible name and makes it addressable.
                  aria-label="Draw a card"
                  width={CANVAS}
                  height={CANVAS}
                  className="w-full"
                  style={{ aspectRatio: "1 / 1", height: "auto", borderRadius: 12, border: "2px solid #e0d7c2", touchAction: "none", cursor: "crosshair", background: "#fff" }}
                  /* iPad: only the primary pointer draws (a resting palm is a second
                     pointer), and a cancelled or lost pointer ends the stroke. */
                  onPointerDown={(e) => { if (!e.isPrimary || drawingRef.current) return; drawingRef.current = true; (e.target as HTMLElement).setPointerCapture(e.pointerId); const p = pos(e); strokeTo(p.x, p.y, true); }}
                  onPointerMove={(e) => { if (!drawingRef.current || !e.isPrimary) return; const p = pos(e); strokeTo(p.x, p.y, false); }}
                  onPointerUp={(e) => { if (e.isPrimary) drawingRef.current = false; }}
                  onPointerCancel={() => { drawingRef.current = false; }}
                  onLostPointerCapture={() => { drawingRef.current = false; }}
                />
                {!hasInk && !addLocked && (
                  <div aria-hidden style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none", color: "#c6bda2", fontWeight: 800, fontSize: 13.5 }}>✏️ draw here</div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5 flex-1" style={{ minWidth: 200 }}>
                {!gates.showMin && classes.map((c, ci) => { const ik = classInk(ci); return (
                  <button key={c.id} type="button" onClick={() => addDrawing(c.id)} disabled={!hasInk || addLocked} className="press-bounce rounded-full text-[12px] font-extrabold" style={{ padding: "12px 6px", minHeight: 44, background: ik.tint, color: ik.ink, border: `1px solid ${ik.edge}`, opacity: hasInk && !addLocked ? 1 : 0.45 }}>
                    Add to {c.emoji}
                  </button>
                );})}
                <button type="button" onClick={showBlip} disabled={!hasInk || !trained || !!pendingShow} className="press-bounce rounded-full text-[12px] font-extrabold truncate" style={{ padding: "12px 6px", minHeight: 44, background: "#f3ecff", color: "#8839ef", border: "1px solid #ddc9f6", opacity: hasInk && trained ? 1 : 0.45 }}>
                  Show {name} 👀
                </button>
                <button type="button" onClick={clearCanvas} className="press-bounce rounded-full text-[12px] font-bold" style={{ padding: "12px 6px", minHeight: 44, background: "#f0edf9", color: "#6f688c", border: "none" }}>Clear</button>
              </div>
              </div>
              {gates.showMin && pendingShow && (
                <div role="group" aria-label="Check Hatch's answer" className="rounded-xl px-3 py-2 flex items-center gap-2 flex-wrap" style={{ background: "#fff", border: "1.5px solid #ddc9f6" }}>
                  <span className="text-[13.5px] font-extrabold" style={{ color: "#38324f", flex: "1 1 200px" }}>
                    {name} says {classes.find((c) => c.id === pendingShow.got)?.emoji} {classes.find((c) => c.id === pendingShow.got)?.label}, and its word says <span style={{ color: "#b45309" }}>{pendingShow.word}</span>. Is that right?
                  </span>
                  <button type="button" onClick={() => markShow(true)} aria-label={`${name} got my drawing right`} className="press-bounce rounded-full font-extrabold text-[13px]" style={{ padding: "10px 18px", minHeight: 44, background: "#1c7c3c", color: "#fff", border: "none" }}>✓ Right</button>
                  <button type="button" onClick={() => markShow(false)} aria-label={`${name} got my drawing wrong`} className="press-bounce rounded-full font-extrabold text-[13px]" style={{ padding: "10px 18px", minHeight: 44, background: "#c02626", color: "#fff", border: "none" }}>✗ Wrong</button>
                </div>
              )}
              {gates.showMin && wildLog.length > 0 && (
                <div aria-label="My ghost hunt" className="flex flex-col gap-1">
                  {wildLog.map((r, i) => {
                    const cls = classes.find((c) => c.id === r.got);
                    const ghost = isGhost(r.saidRight, r.word);
                    return (
                      <div key={i} className="flex items-center gap-2 flex-wrap text-[12.5px] font-bold" style={{ color: "#4a4466" }}>
                        <PixelThumb pixels={r.pixels} size={28} ring={r.saidRight ? "#7fd292" : "#f3a1a1"} alt={`my drawing ${i + 1}`} />
                        <span>{cls?.emoji} {cls?.label}, <span style={{ color: "#b45309" }}>{r.word}</span></span>
                        <span style={{ color: r.saidRight ? "#1c7c3c" : "#c02626" }}>{r.saidRight ? "✓ right" : "✗ wrong"}</span>
                        {ghost && <span className="rounded-full px-2 py-0.5 text-[11.5px] font-black" style={{ background: "#fff4e5", color: "#b45309", border: "1px solid #f2d39a" }}>👻 you ghosted it</span>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

        {/* THE SUPPLY CRATE — on the bench floor, full width. In the left
            column it stacked the page twice as tall as the tray while the
            right half of the bench sat bare; as a floor crate it fills the
            room and keeps the feeding loop one glance away from the bins. */}
        {!collectionTarget && crate && crateLeft.length > 0 && (
            <div className="rounded-2xl p-2.5" style={{ flexBasis: "100%",
              background:
                "repeating-linear-gradient(0deg, rgba(0,0,0,.11) 0px, rgba(0,0,0,.11) 2px, transparent 2px, transparent 24px)," +
                (feedLocked ? "linear-gradient(180deg,#6b5540,#57432f)" : "linear-gradient(180deg,#8a6238,#6f4c29)"),
              border: "2px solid #4c331b",
              boxShadow: "0 10px 20px -10px rgba(0,0,0,.65), inset 0 2px 0 rgba(255,226,180,.28)",
            }}>
              <div className="text-[13px] font-extrabold px-0.5 mb-1.5" style={{ color: feedLocked ? "#d9cbb4" : "#f8ead0" }}>
                {feedLocked ? (censusLocked && !crateLocked && !beforeLocked ? "🔒 Crate shut. Read the census first." : "🔒 Crate shut. Run the tray first.") : "📦 Tap a card to feed it"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {crateLeft.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => feedCard(card.id)}
                    disabled={feedLocked}
                    className={feedLocked ? undefined : "press-bounce"}
                    style={{ background: "none", border: "none", padding: 0, cursor: feedLocked ? "not-allowed" : "pointer", opacity: feedLocked ? 0.4 : 1 }}
                    // The NAME has to stay exactly "feed card":
                    // scripts/trainer-playtest.mjs:70,106 and
                    // scripts/module-7-playthrough.mjs:57-59 address these
                    // with the CSS selector `button[aria-label="feed card"]`,
                    // which is an exact match. Sixteen identically-named
                    // buttons is still the defect it always was, so what the
                    // card IS goes in the accessible DESCRIPTION instead —
                    // announced right after the name, and free of the
                    // selector. Fold it back into the name the day those two
                    // scripts move to `[aria-label^="feed card"]`.
                    aria-label="feed card"
                    aria-describedby={`feed-${card.id}`}
                  >
                    <PixelThumb pixels={rasterize(card.doodle)} size={48} ring={feedLocked ? "#8a7a62" : "#c9a76a"} />
                    <span id={`feed-${card.id}`} className="sr-only">
                      {classes.find((k) => k.id === card.classId)?.label ?? card.classId} card
                    </span>
                  </button>
                ))}
              </div>
            </div>
        )}

    </div>
    </div>
  );
}

/** L6's census, on the bench floor. Kinds come from pack metadata; the
 *  child's own drawings have none, so they are grouped as "your drawings",
 *  which is the honest label: only the child knows what kind they drew. */
function CensusPanel({ classes, examples, kindOf, kindsOpen, onOpenKinds, pick, solved, note, onPick }: {
  classes: TrainerClass[];
  examples: Example[];
  kindOf: Map<string, string>;
  kindsOpen: boolean;
  onOpenKinds: () => void;
  pick: string | null;
  solved: boolean;
  note: string | null;
  onPick: (classId: string) => void;
}) {
  const counts = classes.map((c) => examples.filter((e) => e.classId === c.id).length);
  const max = Math.max(1, ...counts);
  const equal = counts.every((n) => n === counts[0]);
  const groupsFor = (classId: string) => {
    const groups = new Map<string, Example[]>();
    for (const e of examples.filter((x) => x.classId === classId)) {
      const kind = kindOf.get(e.id) ?? "your drawings";
      groups.set(kind, [...(groups.get(kind) ?? []), e]);
    }
    return [...groups.entries()];
  };
  const picked = classes.find((c) => c.id === pick);
  return (
    <section
      aria-label="Shelf census"
      className="rounded-2xl p-3 flex flex-col gap-2.5"
      style={{ flexBasis: "100%", background: "linear-gradient(135deg,#f4fbff,#e8f3fa)", border: "2px solid #9cc7e0", boxShadow: "0 10px 20px -10px rgba(0,0,0,.65), inset 0 2px 0 rgba(255,255,255,.9)" }}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[13px] font-black" style={{ color: "#1f5a7a" }}>📋 SHELF CENSUS</span>
        <span className="rounded-full px-2.5 py-0.5 text-[12px] font-black" style={{ color: "#1f5a7a", background: "#fff", border: "1px solid #b9d8ea" }}>
          {solved ? "✓ census read" : kindsOpen ? "2 of 2 · Which kinds?" : "1 of 2 · How many?"}
        </span>
      </div>
      <div className="flex flex-col gap-1.5" aria-label="How many cards on each shelf">
        {classes.map((c, ci) => {
          const ik = classInk(ci);
          return (
            <div key={c.id} className="flex items-center gap-2">
              <span className="text-[13px] font-black" style={{ color: ik.ink, width: 104, flexShrink: 0 }}>{c.emoji} {c.label}</span>
              <div className="flex-1" style={{ height: 14, background: "#fff", borderRadius: 999, border: "1px solid #cfe2ee" }}>
                <div style={{ width: `${(counts[ci] / max) * 100}%`, height: "100%", background: ik.ink, borderRadius: 999, transition: "width 260ms ease" }} />
              </div>
              <span className="text-[13px] font-black tabular-nums text-right" style={{ color: ik.ink, width: 28 }}>{counts[ci]}</span>
            </div>
          );
        })}
      </div>
      {!kindsOpen ? (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[14px] font-extrabold" style={{ color: "#1f3e52", flex: "1 1 220px" }}>
            {equal ? "Every shelf has the same number of cards. That looks fair." : "Some shelves have more cards than others."}
          </span>
          <button
            type="button"
            onClick={onOpenKinds}
            className="press-bounce rounded-xl text-[14px] font-black"
            style={{ minHeight: 48, padding: "10px 16px", background: "#1f5a7a", color: "#fff", border: "none", boxShadow: "0 4px 0 #123a52" }}
          >Now look at the kinds →</button>
        </div>
      ) : (
        <>
          <span className="text-[14px] font-extrabold" style={{ color: "#1f3e52" }}>
            {solved ? "Found it." : "Which shelf has only ONE kind of thing on it? Tap that shelf."}
          </span>
          <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }} role="group" aria-label="Which kinds are on each shelf">
            {classes.map((c, ci) => {
              const ik = classInk(ci);
              const isPick = pick === c.id;
              const good = isPick && solved;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onPick(c.id)}
                  aria-pressed={isPick}
                  aria-label={`${c.label} shelf: ${groupsFor(c.id).map(([k, xs]) => `${xs.length} ${k}`).join(", ")}`}
                  className={solved ? undefined : "press-bounce"}
                  style={{
                    textAlign: "left", padding: 8, borderRadius: 14, cursor: solved ? "default" : "pointer",
                    background: good ? "#effaf1" : ik.tint,
                    border: `2px solid ${good ? "#5fb873" : isPick ? "#e08a3c" : ik.edge}`,
                  }}
                >
                  <span className="block text-[13px] font-black mb-1" style={{ color: ik.ink }}>{c.emoji} {c.label}</span>
                  <span className="flex flex-col gap-1">
                    {groupsFor(c.id).map(([kind, xs]) => (
                      <span key={kind} className="flex items-center gap-1.5 flex-wrap">
                        <span className="rounded-full px-2 py-0.5 text-[12px] font-black" style={{ background: "#fff", color: ik.ink, border: `1px solid ${ik.edge}` }}>{kind} · {xs.length}</span>
                        {xs.slice(0, 3).map((e) => <PixelThumb key={e.id} pixels={e.pixels} size={28} ring={ik.edge} alt={`a ${kind} card`} />)}
                      </span>
                    ))}
                    {!groupsFor(c.id).length && <span className="text-[12px] font-bold" style={{ color: "#8a83a8" }}>empty shelf</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {note && !solved && <span role="status" className="text-[13px] font-bold" style={{ color: "#b45309" }}>{note}</span>}
          {solved && picked && (
            <span role="status" className="text-[13.5px] font-extrabold" style={{ color: "#1c7c3c" }}>
              Yes. Every card on the {picked.label} shelf is the same kind. Hatch has never seen any other kind of {picked.label.toLowerCase().replace(/s$/, "")}.
            </span>
          )}
        </>
      )}
    </section>
  );
}

/** L8's confusion grid. Rows are what each card really is, columns are what
 *  Hatch said. The green diagonal is every right answer; every other number is
 *  a kind of mistake, and an empty square is a mistake it never made. After a
 *  repair, each changed square shows before → after, so a fix that moved a
 *  mistake somewhere else is visible rather than hidden in a total. */
function GhostGridPanel({ grid, before, picking, pick, pickOk, note, onPick, name }: {
  grid: GhostGrid; before: GhostGrid | null; picking: boolean; pick: [string, string] | null; pickOk: boolean; note: string | null;
  onPick: (t: string, q: string) => void; name: string;
}) {
  const w = worstCells(grid);
  const peak = Math.max(1, w.max);
  const right = grid.classes.reduce((n, c) => n + grid.counts[c.id][c.id], 0);
  const total = grid.classes.reduce((n, t) => n + grid.classes.reduce((m, q) => m + grid.counts[t.id][q.id], 0), 0);
  return (
    <section aria-label="Ghost Map grid" className="rounded-xl px-3 py-2.5 flex flex-col gap-2" style={{ background: "#fff", border: "1.5px solid #d9d2ee" }}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[14px] font-black" style={{ color: "#38324f" }}>🗺️ The grid · {right} of {total} on the green line</span>
        <span className="text-[12px] font-bold" style={{ color: "#6f688c" }}>rows: what it really is · columns: what {name} said</span>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "separate", borderSpacing: 4 }}>
          <thead>
            <tr>
              <th />
              {grid.classes.map((q) => <th key={q.id} scope="col" className="text-[12px] font-black" style={{ color: "#6f688c", padding: "0 4px" }}>said {q.emoji}</th>)}
            </tr>
          </thead>
          <tbody>
            {grid.classes.map((t) => (
              <tr key={t.id}>
                <th scope="row" className="text-[12.5px] font-black text-left" style={{ color: "#38324f", paddingRight: 6, whiteSpace: "nowrap" }}>{t.emoji} {t.label}</th>
                {grid.classes.map((q) => {
                  const n = grid.counts[t.id][q.id];
                  const diag = t.id === q.id;
                  const was = before ? before.counts[t.id][q.id] : null;
                  const isPick = !!pick && pick[0] === t.id && pick[1] === q.id;
                  const bg = diag ? `rgba(28,124,60,${0.10 + 0.5 * (n / 6)})` : n ? `rgba(192,38,38,${0.12 + 0.55 * (n / peak)})` : "#faf8ff";
                  const cell = (
                    <span className="grid place-items-center rounded-lg tabular-nums" style={{
                      width: 58, height: 44, background: bg, fontWeight: 900, fontSize: 15,
                      color: diag ? "#14532d" : n ? "#7f1d1d" : "#c5bfd8",
                      border: `2px solid ${isPick ? (pickOk ? "#1c7c3c" : "#e08a3c") : "transparent"}`,
                    }}>
                      {was !== null && was !== n ? <span style={{ fontSize: 12.5 }}>{was}→{n}</span> : n || "·"}
                    </span>
                  );
                  return (
                    <td key={q.id} style={{ padding: 0 }}>
                      {picking && !diag ? (
                        <button type="button" onClick={() => onPick(t.id, q.id)} aria-label={`${t.label} read as ${q.label}: ${n}`} className="press-bounce" style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}>{cell}</button>
                      ) : cell}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <span className="text-[12.5px] font-bold" style={{ color: "#6f688c" }}>A dot is a mistake {name} never made. That is a result too.</span>
      {note && <span role="status" className="text-[13px] font-bold" style={{ color: "#b45309" }}>{note}</span>}
      {pickOk && pick && (
        <span role="status" className="text-[13.5px] font-extrabold" style={{ color: "#1c7c3c" }}>
          Worst pair: {grid.classes.find((c) => c.id === pick[0])?.label} read as {grid.classes.find((c) => c.id === pick[1])?.label}, {grid.counts[pick[0]][pick[1]]} times.
        </span>
      )}
    </section>
  );
}

/** L7's Ghost Journal: every call, its word, and the child's mark, one line
 *  each. A ghost is named where it happened, next to the drawing, because
 *  "bright is not right" has to be seen on a real card to land. */
function GhostJournal({ name, rows, classes }: { name: string; rows: { cardId: string; got: string; ok: boolean; judgedRight: boolean; pixels: Float32Array; word: string }[]; classes: TrainerClass[] }) {
  const ghosts = rows.filter((r) => isGhost(r.ok, r.word)).length;
  return (
    <section aria-label="Ghost Journal" className="w-full rounded-2xl px-3 py-2.5 flex flex-col gap-1.5" style={{ background: "#fff", border: "1.5px solid #e6e0f4" }}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-black" style={{ color: "#38324f" }}>👻 Ghost Journal</span>
        <span className="text-[12px] font-black rounded-full px-2 py-0.5" style={{ color: ghosts ? "#b45309" : "#6f688c", background: ghosts ? "#fff4e5" : "#f3f0fb" }}>
          {ghosts === 1 ? "1 ghost" : `${ghosts} ghosts`}
        </span>
      </div>
      {rows.map((r, i) => {
        const cls = classes.find((c) => c.id === r.got);
        const ghost = isGhost(r.ok, r.word);
        return (
          <div key={r.cardId} className="flex items-center gap-2 flex-wrap text-[12.5px] font-bold" style={{ color: "#4a4466" }}>
            <span className="tabular-nums" style={{ width: 16, color: "#9b93b5" }}>{i + 1}</span>
            <PixelThumb pixels={r.pixels} size={30} ring={r.ok ? "#7fd292" : "#f3a1a1"} alt={`card ${i + 1}`} />
            <span>{name} said {cls?.emoji} {cls?.label}, <span style={{ color: "#b45309" }}>{r.word}</span></span>
            <span style={{ color: r.ok ? "#1c7c3c" : "#c02626" }}>{r.ok ? "✓ right" : "✗ wrong"}</span>
            {ghost && <span className="rounded-full px-2 py-0.5 text-[11.5px] font-black" style={{ background: "#fff4e5", color: "#b45309", border: "1px solid #f2d39a" }}>👻 ghost: sure, and wrong</span>}
            <span style={{ color: r.judgedRight ? "#1c7c3c" : "#c02626", marginLeft: "auto" }}>{!r.judgedRight ? "you missed it" : r.ok ? "you checked it" : "you caught it"}</span>
          </div>
        );
      })}
    </section>
  );
}

/** The completion moment, IN PLACE. No overlay: the child's result (tray
 *  verdicts, confidence bars, score) stays fully readable behind nothing at
 *  all, and this strip both congratulates and carries them forward. The rail's
 *  CTA is the same action in the place every other lesson puts it. */
function SuccessStrip({ line, onAdvance, stars = 3, nudge, celebrate }: { line: string; onAdvance?: () => void; stars?: number; nudge?: string; celebrate?: boolean }) {
  const CONF = ["#8839ef", "#FF2D87", "#ffd166", "#22c55e", "#5b8def"];
  // On the full bench the strip renders under the tray and the wall, which on
  // a 768px-tall classroom screen is below the fold: bring it into view.
  const selfRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    selfRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);
  return (
    <div
      ref={selfRef}
      className="rounded-xl px-3 py-2.5 flex items-center gap-3 flex-wrap"
      style={{
        position: "relative",
        background: "#eefaf0",
        border: `1.5px solid ${celebrate ? "#e8b93a" : "#b7e0c0"}`,
        boxShadow: celebrate ? "0 0 0 3px rgba(232,185,58,0.35), 0 6px 18px -6px rgba(232,185,58,0.5)" : undefined,
        animation: "trainer-rise 220ms ease both",
      }}
    >
      <style>{`
@keyframes trainer-rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
@keyframes trainer-conf{0%{transform:translateY(-6px) rotate(0deg);opacity:1}100%{transform:translateY(120px) rotate(320deg);opacity:0}}
`}</style>
      {celebrate && (
        <div aria-hidden style={{ position: "absolute", left: 0, right: 0, top: 0, height: 0, pointerEvents: "none" }}>
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i} style={{
              position: "absolute", left: `${4 + ((i * 5.4) % 92)}%`, top: -4,
              width: 7 + (i % 3) * 3, height: 10 + ((i * 2) % 3) * 3,
              background: CONF[i % CONF.length], borderRadius: 2,
              animation: `trainer-conf ${0.9 + (i % 5) * 0.18}s ease-in ${(i % 7) * 0.06}s both`,
            }} />
          ))}
        </div>
      )}
      <span className="flex items-center gap-0.5" aria-label={`${stars} of 3 stars`}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ fontSize: 17, filter: i < stars ? "none" : "grayscale(1)", opacity: i < stars ? 1 : 0.35 }}>⭐</span>
        ))}
      </span>
      <span className="text-[14px] font-extrabold" style={{ color: "#1c7c3c" }}>{line}</span>
      {nudge && <span className="text-[12px] font-bold" style={{ color: "#6f688c" }}>{nudge}</span>}
      {onAdvance && (
        <button
          type="button"
          onClick={onAdvance}
          className="press-bounce rounded-full font-extrabold text-[13px] ml-auto"
          style={{ padding: "12px 20px", minHeight: 44, background: "linear-gradient(135deg, #22c55e, #5dd47e)", color: "#0b3d1e", border: "none", boxShadow: "0 4px 0 #0a8f5f" }}
        >
          Next step →
        </button>
      )}
    </div>
  );
}

/**
 * The first Bench a Grade 3–5 child meets. This is intentionally not a
 * shrunken version of the full dashboard: its job is to make one new idea
 * visible — a label saves a picture on a shelf, and that shelf is what Hatch
 * can use later. The data, engine, gates, and tray are the same real ones the
 * general Bench uses above; only the order and visual framing differ.
 */
function CollectionBench({
  name,
  target,
  classes,
  examples,
  currentCard,
  batchCards,
  cardsLeft,
  targetCount,
  note,
  labelsDisabled,
  onLabel,
  onBatch,
  trained,
  dirty,
  training,
  onTrain,
  trayCards,
  runningTray,
  onRunTray,
  trayResults,
  allOk,
  successLine,
  stars,
  starNudge,
  onAdvance,
}: {
  name: string;
  target: TrainerClass;
  classes: TrainerClass[];
  examples: Example[];
  currentCard?: PackCard;
  batchCards: PackCard[];
  cardsLeft: number;
  targetCount: number;
  note: string | null;
  labelsDisabled: boolean;
  onLabel: (classId: string) => void;
  onBatch: () => void;
  trained: boolean;
  dirty: boolean;
  training: boolean;
  onTrain: () => void;
  trayCards: PackCard[];
  runningTray: boolean;
  onRunTray: () => void;
  trayResults: TrayResult[] | null;
  allOk: boolean;
  successLine: string;
  stars: number;
  starNudge?: string;
  onAdvance?: () => void;
}) {
  const targetCards = examples.filter((example) => example.classId === target.id);
  const collecting = !!currentCard;
  const batching = batchCards.length > 1;
  const readyToTrain = !collecting && (!trained || dirty);
  const readyToCheck = !collecting && trained && !dirty && !runningTray && !trayResults;
  const nextActionRef = useFocusWhenReady(readyToCheck);
  const hasResult = !!trayResults?.length && !runningTray;
  const right = trayResults?.filter((result) => result.got === result.expected).length ?? 0;
  const targetIndex = classes.findIndex((item) => item.id === target.id);
  const targetColour = classInk(targetIndex < 0 ? 0 : targetIndex);
  const targetName = target.label.toLowerCase();

  return (
    <div
      className="w-full h-full overflow-y-auto thin-scroll"
      style={{ background: "#f7f5ef", color: "#30283f" }}
    >
      <style>{`
@keyframes collection-card-in { from { opacity: 0; transform: translateY(8px) rotate(-2deg); } to { opacity: 1; transform: translateY(0) rotate(0); } }
@keyframes collection-shelf-glow { 0%,100% { box-shadow: inset 0 -5px 0 rgba(85,54,20,.18); } 50% { box-shadow: inset 0 -5px 0 rgba(85,54,20,.18), 0 0 0 4px rgba(255,209,102,.26); } }
`}</style>
      <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col gap-3 px-3 py-3">
        <header
          className="flex items-center gap-3 rounded-2xl pl-3 pr-14 py-2"
          style={{ background: "#fff", border: "1.5px solid #e4ddcf", boxShadow: "0 4px 14px -12px rgba(47,39,62,.45)" }}
        >
          <span aria-hidden className="grid place-items-center rounded-xl" style={{ width: 42, height: 42, background: "#fff1c9", fontSize: 24 }}>🏷️</span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[12px] font-black uppercase tracking-[.08em]" style={{ color: "#80612d" }}>Hatch’s label shelf</span>
            <span className="text-[16px] font-black" style={{ color: "#30283f" }}>{target.emoji} {target.label} · {targetCards.length}/{targetCount} saved</span>
          </span>
          <span
            className="rounded-full px-2.5 py-1 text-[12px] font-black"
            style={{ color: targetColour.ink, background: targetColour.tint, border: `1px solid ${targetColour.edge}` }}
          >
            {collecting ? `${cardsLeft} to name` : "shelf ready"}
          </span>
        </header>

        {collecting && currentCard && (
          <main className="grid items-center gap-3 rounded-3xl p-4" style={{ background: "#fffdf8", border: "2px solid #eadfca", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)", gridTemplateColumns: "minmax(0, 1fr)" }}>
            <div className="flex flex-col gap-1 text-center">
              <span className="text-[13px] font-black uppercase tracking-[.08em]" style={{ color: "#80612d" }}>{batching ? `Give these ${batchCards.length} pictures a name` : "Give this picture a name"}</span>
              <h2 className="m-0 text-[22px] font-black leading-tight" style={{ color: "#30283f" }}>{batching ? "You spotted the pattern." : "Which name fits this picture?"}</h2>
              <p className="m-0 text-[15px] font-bold leading-snug" style={{ color: "#645a72" }}>
                {batching
                  ? `These new pictures have the same important parts. Give all ${batchCards.length} the ${target.label} label.`
                  : "Hatch saves each named card on its matching shelf."}
              </p>
            </div>

            <div className="grid items-center gap-3" style={{ gridTemplateColumns: "minmax(116px, .8fr) minmax(0, 1fr)" }}>
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex flex-wrap justify-center gap-1.5 rounded-3xl p-2.5" style={{ background: "#fff", border: "3px solid #e7c77f", boxShadow: "0 7px 0 #c7943e" }}>
                  {(batching ? batchCards : [currentCard]).map((card) => (
                    <PixelThumb key={card.id} pixels={rasterize(card.doodle)} size={batching ? 62 : 118} ring="#fff0c7" alt={batching ? "A new picture with the same label" : "A new picture to give a name"} />
                  ))}
                </div>
                <span className="text-[12px] font-bold" style={{ color: "#80612d" }}>{batching ? `${batchCards.length} new pictures` : "new picture"}</span>
              </div>
              <div className="flex flex-col gap-2">
                <span aria-hidden className="hidden text-center text-[28px] sm:block" style={{ color: "#c7943e" }}>→</span>
                <div
                  className="rounded-2xl p-2.5"
                  style={{ background: targetColour.tint, border: `2px solid ${targetColour.edge}`, animation: note?.startsWith("Yes!") ? "collection-shelf-glow 650ms ease" : undefined }}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[14px] font-black" style={{ color: targetColour.ink }}>{target.emoji} {target.label} shelf</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-black" style={{ color: targetColour.ink }}>{targetCards.length}/{targetCount}</span>
                  </div>
                  <div className="flex min-h-[46px] flex-wrap gap-1 rounded-xl p-1" style={{ background: "rgba(255,255,255,.7)", boxShadow: "inset 0 -4px 0 rgba(85,54,20,.12)" }}>
                    {targetCards.map((card) => <PixelThumb key={card.id} pixels={card.pixels} size={35} ring={targetColour.edge} alt={`a remembered ${targetName} card`} />)}
                    {!targetCards.length && <span className="self-center px-1 text-[12px] font-bold" style={{ color: targetColour.ink }}>waiting for its first card</span>}
                  </div>
                </div>
              </div>
            </div>

            {batching ? (
              <button
                type="button"
                onClick={onBatch}
                disabled={labelsDisabled}
                aria-label={`Add these ${batchCards.length} ${target.label} cards`}
                className="press-bounce rounded-2xl text-[16px] font-black"
                style={{ minHeight: 54, padding: "12px 14px", background: targetColour.ink, color: "#fff", border: `2px solid ${targetColour.edge}`, boxShadow: "0 4px 0 rgba(47,39,62,.24)", opacity: labelsDisabled ? 0.45 : 1 }}
              >{target.emoji} Add these {batchCards.length} {target.label} cards</button>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="group" aria-label="Choose a name for this picture">
                {classes.map((item, index) => {
                  const colour = classInk(index);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onLabel(item.id)}
                      disabled={labelsDisabled}
                      aria-label={`Label as ${item.label}`}
                      className="press-bounce rounded-2xl text-[16px] font-black"
                      style={{ minHeight: 54, padding: "12px 14px", background: colour.tint, color: colour.ink, border: `2px solid ${colour.edge}`, opacity: labelsDisabled ? 0.45 : 1 }}
                    >{item.emoji} {item.label}</button>
                  );
                })}
              </div>
            )}
            {note && <p role="status" className="m-0 rounded-xl px-3 py-2 text-center text-[14px] font-bold" style={{ color: note.startsWith("Yes!") ? "#1c7c3c" : "#9a5c08", background: note.startsWith("Yes!") ? "#eefaf0" : "#fff3dd" }}>{note}</p>}
          </main>
        )}

        {readyToTrain && (
          <main className="flex flex-col items-center gap-3 rounded-3xl p-4 text-center" style={{ background: "#fffdf8", border: "2px solid #eadfca", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <div className="rounded-full px-3 py-1 text-[13px] font-black" style={{ color: targetColour.ink, background: targetColour.tint, border: `1px solid ${targetColour.edge}` }}>✓ {targetCount} {targetName} cards are saved</div>
            <h2 className="m-0 text-[23px] font-black" style={{ color: "#30283f" }}>Your {targetName} shelf is ready.</h2>
            <p className="m-0 max-w-[510px] text-[16px] font-bold leading-snug" style={{ color: "#645a72" }}>Hatch will look through the named cards on its shelves. Then it will meet new cards.</p>
            <div className="flex flex-wrap justify-center gap-1.5 rounded-2xl p-2" style={{ background: "#f5f1e8", border: "1px solid #e8dfce" }}>
              {targetCards.map((card) => <span key={card.id} style={{ animation: "collection-card-in 260ms ease both" }}><PixelThumb pixels={card.pixels} size={46} ring={targetColour.edge} alt={`a remembered ${targetName} card`} /></span>)}
            </div>
            <button
              type="button"
              onClick={onTrain}
              disabled={training}
              className="press-bounce rounded-2xl text-[17px] font-black"
              style={{ minHeight: 54, padding: "14px 28px", background: training ? "#b9aede" : "#713cc6", color: "#fff", border: "none", boxShadow: "0 5px 0 #472181", opacity: training ? 0.7 : 1 }}
            >{training ? "TRAINING…" : "⚡ TRAIN"}</button>
            {training && <span role="status" className="text-[14px] font-bold" style={{ color: "#6c568e" }}>{name} is saving the pictures as memories…</span>}
          </main>
        )}

        {readyToCheck && (
          <main className="flex flex-col items-center gap-3 rounded-3xl p-4 text-center" style={{ background: "#fffdf8", border: "2px solid #eadfca", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <span className="rounded-full px-3 py-1 text-[13px] font-black" style={{ color: "#36589b", background: "#edf4ff", border: "1px solid #c9d8f7" }}>🧪 fair check</span>
            <h2 className="m-0 text-[23px] font-black" style={{ color: "#30283f" }}>Time for a fair check.</h2>
            <p className="m-0 max-w-[510px] text-[16px] font-bold leading-snug" style={{ color: "#645a72" }}>These cards did not sit on any shelf. They are new to {name}.</p>
            <div className="flex max-w-[500px] flex-wrap justify-center gap-1.5 rounded-2xl p-2" style={{ background: "#f1f4f9", border: "1px solid #d1d8e6" }} aria-label="New cards in the test tray">
              {trayCards.map((card) => <span key={card.id} style={{ filter: "grayscale(.8)", opacity: .78 }}><PixelThumb pixels={rasterize(card.doodle)} size={42} ring="#aebbd0" alt="a new card for Hatch to check" /></span>)}
            </div>
            <button type="button" ref={nextActionRef} onClick={onRunTray} className="press-bounce rounded-2xl text-[17px] font-black" style={{ minHeight: 54, padding: "14px 28px", background: "#36589b", color: "#fff", border: "none", boxShadow: "0 5px 0 #233d70" }}>Run the tray →</button>
          </main>
        )}

        {runningTray && (
          <main className="flex flex-col items-center gap-3 rounded-3xl p-5 text-center" style={{ background: "#fffdf8", border: "2px solid #eadfca" }}>
            <span aria-hidden className="text-[38px]">🧪</span>
            <h2 className="m-0 text-[22px] font-black" style={{ color: "#30283f" }}>{name} is checking the new cards…</h2>
            <p role="status" className="m-0 text-[15px] font-bold" style={{ color: "#645a72" }}>It can only compare each one with the cards saved on its shelves.</p>
            <div className="flex flex-wrap justify-center gap-1.5">{trayCards.map((card) => <PixelThumb key={card.id} pixels={rasterize(card.doodle)} size={39} ring="#d7dbe4" alt="a card being checked" />)}</div>
          </main>
        )}

        {hasResult && (
          <main className="flex flex-col gap-3 rounded-3xl p-4" style={{ background: "#fffdf8", border: "2px solid #eadfca", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-black uppercase tracking-[.08em]" style={{ color: "#36589b" }}>the result</span>
                <h2 className="m-0 text-[22px] font-black" style={{ color: "#30283f" }}>Here is {name}’s check.</h2>
              </div>
              <span className="rounded-2xl px-3 py-2 text-center" style={{ color: "#233d70", background: "#edf4ff", border: "2px solid #c9d8f7" }}><strong className="block text-[24px] leading-none">{right}/{trayCards.length}</strong><span className="text-[11px] font-black">right</span></span>
            </div>
            <p className="m-0 text-[15px] font-bold leading-snug" style={{ color: "#645a72" }}>{right === trayCards.length ? `${name} had examples for every kind of card.` : `${name} could only compare new cards with the names on its shelves.`}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {trayResults?.map((result) => {
                const expected = classes.find((item) => item.id === result.expected);
                const got = classes.find((item) => item.id === result.got);
                const correct = result.expected === result.got;
                return (
                  <div key={result.cardId} className="flex flex-col items-center gap-1 rounded-xl p-1.5 text-center" style={{ background: correct ? "#f0fbf2" : "#fff3f1", border: `1.5px solid ${correct ? "#bfe5c5" : "#f2c6be"}` }}>
                    <PixelThumb pixels={result.pixels} size={46} ring={correct ? "#78bd86" : "#e39689"} alt={`a ${expected?.label ?? "new"} card`} />
                    <span className="text-[11px] font-black" style={{ color: correct ? "#1c7c3c" : "#b34835" }}>{correct ? "✓ right" : `said ${got?.emoji ?? "?"}`}</span>
                  </div>
                );
              })}
            </div>
            {allOk && <SuccessStrip line={successLine} onAdvance={onAdvance} stars={stars} nudge={starNudge} celebrate={stars === 3 || right === trayCards.length} />}
          </main>
        )}

        <details className="rounded-2xl px-3 py-2" style={{ background: "#fff", border: "1.5px solid #e4ddcf" }}>
          <summary className="cursor-pointer text-[14px] font-black" style={{ color: "#51445f" }}>See every shelf</summary>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {classes.map((item, index) => {
              const colour = classInk(index);
              const cards = examples.filter((example) => example.classId === item.id);
              return <div key={item.id} className="rounded-xl p-2" style={{ background: colour.tint, border: `1px solid ${colour.edge}` }}>
                <div className="flex items-center justify-between text-[12px] font-black" style={{ color: colour.ink }}><span>{item.emoji} {item.label}</span><span>{cards.length}</span></div>
                <div className="mt-1 flex min-h-[28px] flex-wrap gap-1">{cards.length ? cards.map((card) => <PixelThumb key={card.id} pixels={card.pixels} size={25} ring={colour.edge} alt={`a remembered ${item.label.toLowerCase()} card`} />) : <span className="text-[11px] font-bold" style={{ color: colour.ink }}>no cards yet</span>}</div>
              </div>;
            })}
          </div>
        </details>
      </div>
    </div>
  );
}

/**
 * Lesson 1's first concrete training turn. A child should be able to point to
 * the exact six memories Hatch is allowed to make before they see a train
 * button, score, or unfamiliar Bench control. It calls the same feed/train/
 * tray functions as the full Bench; this is an explanation of the action, not
 * a pretend version of it.
 */
function FirstTrainingBench({
  name,
  classes,
  examples,
  crateCards,
  targetCount,
  onFeed,
  trained,
  dirty,
  training,
  onTrain,
  trayCards,
  runningTray,
  onRunTray,
  trayResults,
  allOk,
  successLine,
  stars,
  starNudge,
  onAdvance,
}: {
  name: string;
  classes: TrainerClass[];
  examples: Example[];
  crateCards: PackCard[];
  targetCount: number;
  onFeed: (cardId: string) => void;
  trained: boolean;
  dirty: boolean;
  training: boolean;
  onTrain: () => void;
  trayCards: PackCard[];
  runningTray: boolean;
  onRunTray: () => void;
  trayResults: TrayResult[] | null;
  allOk: boolean;
  successLine: string;
  stars: number;
  starNudge?: string;
  onAdvance?: () => void;
}) {
  const rememberedIds = new Set(examples.map((example) => example.id));
  const memoriesFor = (classId: string) => examples.filter((example) => example.classId === classId);
  const readyToTrain = classes.every((item) => memoriesFor(item.id).length >= targetCount) && (!trained || dirty);
  const readyToCheck = trained && !dirty && !runningTray && !trayResults;
  const nextActionRef = useFocusWhenReady(readyToCheck);
  const hasResult = !!trayResults?.length && !runningTray;
  const right = trayResults?.filter((result) => result.got === result.expected).length ?? 0;
  const rememberedTotal = classes.reduce((total, item) => total + Math.min(memoriesFor(item.id).length, targetCount), 0);

  return (
    <div className="w-full h-full overflow-y-auto thin-scroll" style={{ background: "#f7f4fc", color: "#30283f" }}>
      <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col gap-3 px-3 py-3">
        <header className="flex items-center gap-3 rounded-2xl pl-3 pr-14 py-2" style={{ background: "#fff", border: "1.5px solid #dfd6ee", boxShadow: "0 4px 14px -12px rgba(47,39,62,.45)" }}>
          <span aria-hidden className="grid place-items-center rounded-xl" style={{ width: 42, height: 42, background: "#f0e8ff", fontSize: 24 }}>🧠</span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[12px] font-black uppercase tracking-[.08em]" style={{ color: "#7454a8" }}>Hatch’s memory shelves</span>
            <span className="text-[16px] font-black" style={{ color: "#30283f" }}>{hasResult ? `First check · ${right}/${trayCards.length}` : `${rememberedTotal}/6 memories`}</span>
          </span>
          <span className="rounded-full px-2.5 py-1 text-[12px] font-black" style={{ color: "#643c9c", background: "#f2ebff", border: "1px solid #dbc8f5" }}>first training</span>
        </header>

        {!readyToTrain && !readyToCheck && !hasResult && !runningTray && (
          <main className="flex flex-col gap-3 rounded-3xl p-4 text-center" style={{ background: "#fff", border: "2px solid #dfd6ee", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <div>
              <span className="rounded-full px-3 py-1 text-[13px] font-black" style={{ color: "#643c9c", background: "#f2ebff", border: "1px solid #dbc8f5" }}>1 picture → 1 memory</span>
              <h2 className="m-2 text-[23px] font-black leading-tight" style={{ color: "#30283f" }}>Show Hatch 3 stars and 3 hearts.</h2>
              <p className="m-0 text-[16px] font-bold leading-snug" style={{ color: "#645a72" }}>Each card you show becomes one small memory for Hatch.</p>
            </div>

            <div className="grid gap-2 text-left sm:grid-cols-2">
              {classes.map((item, index) => {
                const colour = classInk(index);
                const memories = memoriesFor(item.id);
                const nextCard = crateCards.find((card) => card.classId === item.id && !rememberedIds.has(card.id));
                const complete = memories.length >= targetCount;
                return (
                  <section key={item.id} className="rounded-2xl p-2.5" style={{ background: colour.tint, border: `1.5px solid ${colour.edge}` }} aria-label={`${item.label} memory shelf`}>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-[15px] font-black" style={{ color: colour.ink }}>{item.emoji} {item.label}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-black" style={{ color: colour.ink }}>{Math.min(memories.length, targetCount)}/{targetCount}</span>
                    </div>
                    <div className="flex min-h-[44px] flex-wrap gap-1 rounded-xl p-1" style={{ background: "rgba(255,255,255,.72)", boxShadow: "inset 0 -4px 0 rgba(85,54,20,.1)" }}>
                      {memories.map((memory) => <PixelThumb key={memory.id} pixels={memory.pixels} size={34} ring={colour.edge} alt={`a remembered ${item.label.toLowerCase().replace(/s$/, "")} card`} />)}
                      {!memories.length && <span className="self-center px-1 text-[12px] font-bold" style={{ color: colour.ink }}>empty shelf</span>}
                    </div>
                    {nextCard && !complete ? (
                      <button
                        type="button"
                        onClick={() => onFeed(nextCard.id)}
                        aria-label="feed card"
                        aria-describedby={`first-memory-${item.id}`}
                        className="press-bounce mt-2 flex w-full items-center justify-center gap-2 rounded-xl text-[14px] font-black"
                        style={{ minHeight: 48, padding: "8px 10px", background: "#fff", color: colour.ink, border: `1.5px solid ${colour.edge}`, boxShadow: `0 3px 0 ${colour.edge}` }}
                      >
                        <PixelThumb pixels={rasterize(nextCard.doodle)} size={28} ring={colour.edge} alt={`the next ${item.label.toLowerCase().replace(/s$/, "")} card`} />
                        Show Hatch this {item.emoji}
                      </button>
                    ) : (
                      <p id={`first-memory-${item.id}`} className="m-0 mt-2 text-center text-[12px] font-black" style={{ minHeight: 32, color: colour.ink }}>{complete ? `✓ ${targetCount} memories saved` : "No card left"}</p>
                    )}
                    {nextCard && !complete && <span id={`first-memory-${item.id}`} className="sr-only">Show Hatch a {item.label.toLowerCase().replace(/s$/, "")} card.</span>}
                  </section>
                );
              })}
            </div>
          </main>
        )}

        {readyToTrain && (
          <main className="flex flex-col items-center gap-3 rounded-3xl p-4 text-center" style={{ background: "#fff", border: "2px solid #dfd6ee", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <span className="rounded-full px-3 py-1 text-[13px] font-black" style={{ color: "#1c7c3c", background: "#eefaf0", border: "1px solid #c7e9cf" }}>✓ six memories are ready</span>
            <h2 className="m-0 text-[23px] font-black" style={{ color: "#30283f" }}>Ready to train.</h2>
            <p className="m-0 max-w-[530px] text-[16px] font-bold leading-snug" style={{ color: "#645a72" }}>Training saves these labelled memories. For this tiny Hatch, the closest memory helps it choose a name for a new picture.</p>
            <div className="flex flex-wrap justify-center gap-1.5 rounded-2xl p-2" style={{ background: "#f5f0fd", border: "1px solid #e2d7f2" }}>
              {examples.map((memory) => <PixelThumb key={memory.id} pixels={memory.pixels} size={44} ring="#cdb8eb" alt="a memory Hatch will study" />)}
            </div>
            <button type="button" onClick={onTrain} disabled={training} className="press-bounce rounded-2xl text-[17px] font-black" style={{ minHeight: 54, padding: "14px 28px", background: training ? "#b9aede" : "#713cc6", color: "#fff", border: "none", boxShadow: "0 5px 0 #472181", opacity: training ? 0.7 : 1 }}>{training ? "TRAINING…" : "⚡ TRAIN"}</button>
            {training && <span role="status" className="text-[14px] font-bold" style={{ color: "#6c568e" }}>{name} is studying its six memories…</span>}
          </main>
        )}

        {readyToCheck && (
          <main className="flex flex-col items-center gap-3 rounded-3xl p-4 text-center" style={{ background: "#fff", border: "2px solid #dfd6ee", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <span className="rounded-full px-3 py-1 text-[13px] font-black" style={{ color: "#36589b", background: "#edf4ff", border: "1px solid #c9d8f7" }}>new pictures</span>
            <h2 className="m-0 text-[23px] font-black" style={{ color: "#30283f" }}>Let’s see what Hatch remembers.</h2>
            <p className="m-0 max-w-[530px] text-[16px] font-bold leading-snug" style={{ color: "#645a72" }}>These cards were not used for training. Hatch must use its six memories to name them.</p>
            <div className="flex flex-wrap justify-center gap-1.5 rounded-2xl p-2" style={{ background: "#f0f4f9", border: "1px solid #c8d2e2" }}>{trayCards.map((card) => <PixelThumb key={card.id} pixels={rasterize(card.doodle)} size={42} ring="#aebbd0" alt="a new picture for Hatch to name" />)}</div>
            <span role="status" className="sr-only">{name} is trained. Run the tray now.</span>
            <button ref={nextActionRef} type="button" onClick={onRunTray} className="press-bounce rounded-2xl text-[17px] font-black" style={{ minHeight: 54, padding: "14px 28px", background: "#36589b", color: "#fff", border: "none", boxShadow: "0 5px 0 #233d70" }}>Run the tray →</button>
          </main>
        )}

        {runningTray && (
          <main className="flex flex-col items-center gap-3 rounded-3xl p-5 text-center" style={{ background: "#fff", border: "2px solid #dfd6ee" }}>
            <span aria-hidden className="text-[38px]">🧠</span>
            <h2 className="m-0 text-[22px] font-black" style={{ color: "#30283f" }}>{name} is using its memories…</h2>
            <p role="status" className="m-0 text-[15px] font-bold" style={{ color: "#645a72" }}>For every new picture, it looks for the memory that seems most similar.</p>
          </main>
        )}

        {hasResult && (
          <main className="flex flex-col gap-3 rounded-3xl p-4" style={{ background: "#fff", border: "2px solid #dfd6ee", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <div className="flex items-start justify-between gap-3">
              <div><span className="text-[13px] font-black uppercase tracking-[.08em]" style={{ color: "#36589b" }}>first check</span><h2 className="m-1 text-[22px] font-black" style={{ color: "#30283f" }}>Here is what Hatch remembered.</h2></div>
              <span className="rounded-2xl px-3 py-2 text-center" style={{ color: "#233d70", background: "#edf4ff", border: "2px solid #c9d8f7" }}><strong className="block text-[24px] leading-none">{right}/{trayCards.length}</strong><span className="text-[11px] font-black">right</span></span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{trayResults?.map((result) => {
              const expected = classes.find((item) => item.id === result.expected);
              const got = classes.find((item) => item.id === result.got);
              const correct = result.expected === result.got;
              return <div key={result.cardId} className="flex flex-col items-center gap-1 rounded-xl p-1.5 text-center" style={{ background: correct ? "#f0fbf2" : "#fff3f1", border: `1.5px solid ${correct ? "#bfe5c5" : "#f2c6be"}` }}><PixelThumb pixels={result.pixels} size={46} ring={correct ? "#78bd86" : "#e39689"} alt={`a ${expected?.label ?? "new"} card`} /><span className="text-[11px] font-black" style={{ color: correct ? "#1c7c3c" : "#b34835" }}>{correct ? "✓ right" : `said ${got?.emoji ?? "?"}`}</span></div>;
            })}</div>
            {allOk && <SuccessStrip line={successLine} onAdvance={onAdvance} stars={stars} nudge={starNudge} celebrate={stars === 3 || right === trayCards.length} />}
          </main>
        )}

        <details className="rounded-2xl px-3 py-2" style={{ background: "#fff", border: "1.5px solid #dfd6ee" }}>
          <summary className="cursor-pointer text-[14px] font-black" style={{ color: "#51445f" }}>See every memory</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">{classes.map((item, index) => {
            const colour = classInk(index);
            const memories = memoriesFor(item.id);
            return <div key={item.id} className="rounded-xl p-2" style={{ background: colour.tint, border: `1px solid ${colour.edge}` }}><div className="text-[12px] font-black" style={{ color: colour.ink }}>{item.emoji} {item.label} · {memories.length}</div><div className="mt-1 flex min-h-[28px] flex-wrap gap-1">{memories.map((memory) => <PixelThumb key={memory.id} pixels={memory.pixels} size={25} ring={colour.edge} alt={`a remembered ${item.label.toLowerCase()} card`} />)}</div></div>;
          })}</div>
        </details>
      </div>
    </div>
  );
}

/**
 * Lesson 5's first evidence investigation. This is intentionally not a score
 * dashboard: the child has one question that requires two pieces of evidence
 * at once—the tick/cross says whether Hatch was right; the word says how much
 * its nearest memory looked like the new card. The data and the gate are the
 * original ones, including the poisoned shelves.
 */
function PoisonCheckBench({
  name,
  classes,
  examples,
  trained,
  dirty,
  training,
  onTrain,
  trayCards,
  runningTray,
  onRunTray,
  trayResults,
  onPick,
  pickedId,
  wallSolved,
  wallNote,
  allOk,
  successLine,
  stars,
  starNudge,
  onAdvance,
}: {
  name: string;
  classes: TrainerClass[];
  examples: Example[];
  trained: boolean;
  dirty: boolean;
  training: boolean;
  onTrain: () => void;
  trayCards: PackCard[];
  runningTray: boolean;
  onRunTray: () => void;
  trayResults: TrayResult[] | null;
  onPick: (cardId: string) => void;
  pickedId: string | null;
  wallSolved: boolean;
  wallNote: string | null;
  allOk: boolean;
  successLine: string;
  stars: number;
  starNudge?: string;
  onAdvance?: () => void;
}) {
  const trainNeeded = !trained || dirty;
  const hasResult = !!trayResults?.length && !runningTray;
  const readyToCheck = !trainNeeded && !hasResult && !runningTray;
  const nextActionRef = useFocusWhenReady(readyToCheck);
  const right = trayResults?.filter((result) => result.got === result.expected).length ?? 0;

  return (
    <div className="w-full h-full overflow-y-auto thin-scroll" style={{ background: "#f8f6f0", color: "#30283f" }}>
      <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col gap-3 px-3 py-3">
        <header className="flex items-center gap-3 rounded-2xl pl-3 pr-14 py-2" style={{ background: "#fff", border: "1.5px solid #e7dbc2", boxShadow: "0 4px 14px -12px rgba(47,39,62,.45)" }}>
          <span aria-hidden className="grid place-items-center rounded-xl" style={{ width: 42, height: 42, background: "#fff1cf", fontSize: 24 }}>🔎</span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[12px] font-black uppercase tracking-[.08em]" style={{ color: "#8a651f" }}>Hatch’s evidence wall</span>
            <span className="text-[16px] font-black" style={{ color: "#30283f" }}>{hasResult ? `Evidence · ${right}/${trayCards.length} right` : `${examples.length} saved memories`}</span>
          </span>
          <span className="rounded-full px-2.5 py-1 text-[12px] font-black" style={{ color: "#80521d", background: "#fff5e5", border: "1px solid #f0d6a2" }}>poison check</span>
        </header>

        {!hasResult && !runningTray && (
          <main className="flex flex-col gap-3 rounded-3xl p-4 text-center" style={{ background: "#fff", border: "2px solid #e7dbc2", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <div>
              <span className="rounded-full px-3 py-1 text-[13px] font-black" style={{ color: "#80521d", background: "#fff5e5", border: "1px solid #f0d6a2" }}>check the evidence</span>
              <h2 className="m-2 text-[23px] font-black leading-tight" style={{ color: "#30283f" }}>{trainNeeded ? `First, train ${name} on these saved memories.` : `Now check ${trayCards.length} new cards.`}</h2>
              <p className="m-0 text-[16px] font-bold leading-snug" style={{ color: "#645a72" }}>{trainNeeded ? `Training lets ${name} save the shelf cards before it checks anything new.` : `These cards are new to ${name}. The shelves are the only evidence it may use.`}</p>
            </div>

            <div className="grid gap-2 text-left sm:grid-cols-2">
              <section className="rounded-2xl p-2.5" style={{ background: "#fff9ed", border: "1.5px solid #eed9a5" }} aria-label="Cards Hatch studied">
                <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-black" style={{ color: "#80521d" }}><span aria-hidden>📚</span> Hatch studied these shelves</div>
                <div className="flex flex-col gap-1.5">
                  {classes.map((item, index) => {
                    const colour = classInk(index);
                    const cards = examples.filter((example) => example.classId === item.id);
                    return <div key={item.id} className="flex items-center gap-1.5 rounded-xl px-1.5 py-1" style={{ background: "rgba(255,255,255,.72)" }}>
                      <span className="w-[92px] whitespace-nowrap text-[11px] font-black" style={{ color: colour.ink }}>{item.emoji} {item.label} · {cards.length}</span>
                      <span className="flex flex-wrap gap-1">{cards.slice(0, 6).map((card) => <PixelThumb key={card.id} pixels={card.pixels} size={25} ring={colour.edge} alt={`a saved ${item.label.toLowerCase()} card`} />)}</span>
                    </div>;
                  })}
                </div>
              </section>
              <section className="rounded-2xl p-2.5" style={{ background: "#f0f4f9", border: "1.5px solid #c8d2e2" }} aria-label="New cards for the check">
                <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-black" style={{ color: "#36589b" }}><span aria-hidden>🔒</span> Hatch may not study these</div>
                <p className="m-0 mb-1.5 text-[11px] font-bold leading-snug" style={{ color: "#5873a1" }}>They stay new until the check begins.</p>
                <div className="flex flex-wrap gap-1.5">{trayCards.map((card) => <span key={card.id} style={{ opacity: 0.72, filter: "grayscale(.82)" }}><PixelThumb pixels={rasterize(card.doodle)} size={34} ring="#aebbd0" alt="a sealed new card" /></span>)}</div>
              </section>
            </div>

            {training ? (
              <div role="status" className="rounded-2xl px-4 py-3 text-[16px] font-black" style={{ color: "#fff", background: "#8a651f" }}>{name} is studying the saved shelves…</div>
            ) : trainNeeded ? (
              <button type="button" onClick={onTrain} className="press-bounce rounded-2xl text-[17px] font-black" style={{ minHeight: 54, padding: "14px 28px", background: "#8a651f", color: "#fff", border: "none", boxShadow: "0 5px 0 #5c4314" }}>⚡ TRAIN</button>
            ) : (
              <><span role="status" className="sr-only">{name} is trained. Run the tray now.</span><button ref={nextActionRef} type="button" onClick={onRunTray} className="press-bounce rounded-2xl text-[17px] font-black" style={{ minHeight: 54, padding: "14px 28px", background: "#36589b", color: "#fff", border: "none", boxShadow: "0 5px 0 #233d70" }}>Run the tray →</button></>
            )}
          </main>
        )}

        {runningTray && (
          <main className="flex flex-col items-center gap-3 rounded-3xl p-5 text-center" style={{ background: "#fff", border: "2px solid #e7dbc2" }}>
            <span aria-hidden className="text-[38px]">🔎</span>
            <h2 className="m-0 text-[22px] font-black" style={{ color: "#30283f" }}>{name} is making its calls…</h2>
            <p role="status" className="m-0 text-[15px] font-bold" style={{ color: "#645a72" }}>A strong match word only means a card looks like one memory. It does not prove the answer is right.</p>
          </main>
        )}

        {hasResult && (
          <main className="flex flex-col gap-3 rounded-3xl p-4" style={{ background: "#fff", border: "2px solid #e7dbc2", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-black uppercase tracking-[.08em]" style={{ color: "#8a651f" }}>evidence, not a guess</span>
                <h2 className="m-0 text-[22px] font-black" style={{ color: "#30283f" }}>{wallSolved ? "You caught a strong wrong answer." : "Which wrong card has the strongest match word?"}</h2>
                <p className="m-0 text-[14px] font-bold leading-snug" style={{ color: "#645a72" }}>First find a ✗. Then find one ✗ card whose word says <strong>very close</strong>.</p>
              </div>
              <span className="rounded-2xl px-3 py-2 text-center" style={{ color: "#233d70", background: "#edf4ff", border: "2px solid #c9d8f7" }}><strong className="block text-[24px] leading-none">{right}/{trayCards.length}</strong><span className="text-[11px] font-black">right</span></span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {trayResults?.map((result) => {
                const expected = classes.find((item) => item.id === result.expected);
                const got = classes.find((item) => item.id === result.got);
                const correct = result.got === result.expected;
                const picked = pickedId === result.cardId;
                const tile = <div className="flex h-full flex-col items-center gap-1 rounded-xl p-1.5 text-center" style={{ background: correct ? "#f0fbf2" : "#fff3f1", border: `1.5px solid ${picked ? "#8839ef" : correct ? "#bfe5c5" : "#f2c6be"}`, boxShadow: picked ? "0 0 0 2px rgba(136,57,239,.25)" : "none" }}>
                  <PixelThumb pixels={result.pixels} size={43} ring={correct ? "#78bd86" : "#e39689"} alt={`a ${expected?.label ?? "new"} card`} />
                  <span className="text-[12px] font-black" style={{ color: correct ? "#1c7c3c" : "#b34835" }}>{correct ? "✓ right" : "✗ wrong"}</span>
                  <span className="rounded-full px-1.5 py-0.5 text-[12.5px] font-black" style={{ color: "#51445f", background: "#f4f0fb" }}>{matchWord(result.confidence)}</span>
                  <span className="text-[11px] font-bold" style={{ color: "#6f688c" }}>{name} said {got?.emoji ?? "?"}</span>
                </div>;
                return wallSolved ? <div key={result.cardId}>{tile}</div> : (
                  <button
                    key={result.cardId}
                    type="button"
                    onClick={() => onPick(result.cardId)}
                    aria-label={`tray card, ${matchWord(result.confidence)}, a ${expected?.label ?? result.expected} card, ${name} said ${got?.label ?? "nothing"}, ${correct ? "right" : "wrong"}`}
                    className="press-bounce"
                    style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
                  >{tile}</button>
                );
              })}
            </div>
            <div className="rounded-xl px-3 py-2 text-[13px] font-bold leading-snug" style={{ color: "#80521d", background: "#fff5e5", border: "1px solid #f0d6a2" }}>Match words: <strong>very close</strong> = strongest match · <strong>close</strong> = less strong · <strong>not close</strong> = weakest match.</div>
            {!wallSolved && <div className="rounded-xl px-3 py-2 text-[14px] font-bold leading-snug" style={{ color: "#80521d", background: "#fff5e5", border: "1px solid #f0d6a2" }}>👆 A strong match can still be wrong. Read both the tick or cross and the word.{wallNote && <span className="block mt-1" style={{ color: "#b45309" }}>{wallNote}</span>}</div>}
            {allOk && <SuccessStrip line={successLine} onAdvance={onAdvance} stars={stars} nudge={starNudge} celebrate={stars === 3} />}
          </main>
        )}

        <details className="rounded-2xl px-3 py-2" style={{ background: "#fff", border: "1.5px solid #e7dbc2" }}>
          <summary className="cursor-pointer text-[14px] font-black" style={{ color: "#51445f" }}>See every saved shelf card</summary>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">{classes.map((item, index) => {
            const colour = classInk(index);
            const cards = examples.filter((example) => example.classId === item.id);
            return <div key={item.id} className="rounded-xl p-2" style={{ background: colour.tint, border: `1px solid ${colour.edge}` }}><div className="flex justify-between text-[12px] font-black" style={{ color: colour.ink }}><span>{item.emoji} {item.label}</span><span>{cards.length}</span></div><div className="mt-1 flex min-h-[28px] flex-wrap gap-1">{cards.map((card) => <PixelThumb key={card.id} pixels={card.pixels} size={25} ring={colour.edge} alt={`a saved ${item.label.toLowerCase()} card`} />)}</div></div>;
          })}</div>
        </details>
      </div>
    </div>
  );
}

/** A clean first test: study shelf cards on one side, untouched tray cards on
 * the other. It is a separate surface from the repair Bench on purpose. A
 * child should learn why a test is fair before being asked to diagnose it. */
function FreshTrayBench({
  name,
  classes,
  examples,
  testSource,
  trained,
  dirty,
  training,
  onTrain,
  trayCards,
  runningTray,
  onRunTray,
  trayResults,
  allOk,
  successLine,
  stars,
  starNudge,
  onAdvance,
}: {
  name: string;
  classes: TrainerClass[];
  examples: Example[];
  testSource?: "mine" | "crew" | "starter";
  trained: boolean;
  dirty: boolean;
  training: boolean;
  onTrain: () => void;
  trayCards: PackCard[];
  runningTray: boolean;
  onRunTray: () => void;
  trayResults: TrayResult[] | null;
  allOk: boolean;
  successLine: string;
  stars: number;
  starNudge?: string;
  onAdvance?: () => void;
}) {
  const trainNeeded = !trained || dirty;
  const hasResult = !!trayResults?.length && !runningTray;
  const readyToCheck = !trainNeeded && !hasResult && !runningTray;
  const nextActionRef = useFocusWhenReady(readyToCheck);
  const right = trayResults?.filter((result) => result.got === result.expected).length ?? 0;
  const sourcePhrase = testSource === "mine"
    ? "your hand"
    : testSource === "starter"
      ? "the starter hand"
      : "three crew hands";
  const sourceLabel = testSource === "mine"
    ? "Your hand"
    : testSource === "starter"
      ? "Starter hand"
      : "Crew hands";
  const sourceOrigin = testSource === "starter"
    ? "came from the starter hand"
    : `were drawn by ${sourcePhrase}`;
  const freshHeading = testSource
    ? `${trayCards.length} new cards from ${sourcePhrase} wait in the test tray.`
    : `${trayCards.length} new cards wait in the test tray.`;
  const freshExplanation = testSource
    ? `They are new to ${name}, and they ${sourceOrigin}.`
    : `${name} did not see these while it learned. That makes this a fair check.`;
  const missesByKind = classes.flatMap((item) => {
    const missed = trayResults?.filter((result) => result.expected === item.id && result.got !== result.expected).length ?? 0;
    if (!missed) return [];
    return [{ item, missed, remembered: examples.filter((example) => example.classId === item.id).length }];
  });

  return (
    <div className="w-full h-full overflow-y-auto thin-scroll" style={{ background: "#f4f7fb", color: "#30283f" }}>
      <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col gap-3 px-3 py-3">
        <header className="flex items-center gap-3 rounded-2xl pl-3 pr-14 py-2" style={{ background: "#fff", border: "1.5px solid #d9e0ed", boxShadow: "0 4px 14px -12px rgba(47,39,62,.45)" }}>
          <span aria-hidden className="grid place-items-center rounded-xl" style={{ width: 42, height: 42, background: "#e9f1ff", fontSize: 24 }}>🧪</span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[12px] font-black uppercase tracking-[.08em]" style={{ color: "#49699a" }}>Hatch’s fair-check station</span>
            <span className="text-[16px] font-black" style={{ color: "#30283f" }}>{hasResult ? `Test Log · ${right}/${trayCards.length}` : testSource ? `${sourceLabel} check` : "Train first. Test second."}</span>
          </span>
          <span className="rounded-full px-2.5 py-1 text-[12px] font-black" style={{ color: "#36589b", background: "#edf4ff", border: "1px solid #c9d8f7" }}>{trayCards.length} new cards</span>
        </header>

        {!hasResult && (
          <main className="flex flex-col items-center gap-3 rounded-3xl p-4 text-center" style={{ background: "#fff", border: "2px solid #d9e0ed", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <span className="rounded-full px-3 py-1 text-[13px] font-black" style={{ color: "#36589b", background: "#edf4ff", border: "1px solid #c9d8f7" }}>the test stays sealed</span>
            <h2 className="m-0 text-[23px] font-black leading-tight" style={{ color: "#30283f" }}>{freshHeading}</h2>
            <p className="m-0 max-w-[540px] text-[16px] font-bold leading-snug" style={{ color: "#645a72" }}>{freshExplanation}</p>

            <div className="grid w-full gap-2 text-left sm:grid-cols-2">
              <section className="rounded-2xl p-2.5" style={{ background: "#f7f3ff", border: "1.5px solid #d9cbed" }} aria-label="Cards Hatch may study">
                <div className="mb-1 flex items-center gap-1.5 text-[13px] font-black" style={{ color: "#6e4ca1" }}><span aria-hidden>📚</span> Hatch may study these</div>
                <div className="flex flex-col gap-1.5">
                  {classes.map((item, index) => {
                    const colour = classInk(index);
                    const cards = examples.filter((example) => example.classId === item.id);
                    return <div key={item.id} className="flex items-center gap-1.5 rounded-xl px-1.5 py-1" style={{ background: "rgba(255,255,255,.68)" }}>
                      <span className="w-[92px] whitespace-nowrap text-[11px] font-black" style={{ color: colour.ink }}>{item.emoji} {item.label} · {cards.length}</span>
                      <span className="flex flex-wrap gap-1">{cards.slice(0, 4).map((card) => <PixelThumb key={card.id} pixels={card.pixels} size={25} ring={colour.edge} alt={`a remembered ${item.label.toLowerCase()} card`} />)}</span>
                    </div>;
                  })}
                </div>
              </section>
              <section className="rounded-2xl p-2.5" style={{ background: "#f0f4f9", border: "1.5px solid #c8d2e2" }} aria-label="Cards Hatch may not study">
                <div className="mb-1 flex items-center gap-1.5 text-[13px] font-black" style={{ color: "#36589b" }}><span aria-hidden>🔒</span> Hatch may not study these</div>
                {testSource && <div className="mb-1 text-[11px] font-bold" style={{ color: "#5873a1" }}>{testSource === "starter" ? "from the starter hand" : `drawn by ${sourcePhrase}`}</div>}
                <div className="flex flex-wrap gap-1.5">
                  {trayCards.map((card) => <span key={card.id} style={{ opacity: 0.72, filter: "grayscale(.85)" }}><PixelThumb pixels={rasterize(card.doodle)} size={34} ring="#aebbd0" alt="a sealed new card" /></span>)}
                </div>
              </section>
            </div>

            {training ? (
              <div role="status" className="rounded-2xl px-4 py-3 text-[16px] font-black" style={{ color: "#fff", background: "#713cc6" }}>{name} is studying only the shelf cards…</div>
            ) : trainNeeded ? (
              <button type="button" onClick={onTrain} className="press-bounce rounded-2xl text-[17px] font-black" style={{ minHeight: 54, padding: "14px 28px", background: "#713cc6", color: "#fff", border: "none", boxShadow: "0 5px 0 #472181" }}>⚡ TRAIN</button>
            ) : (
              <><span role="status" className="sr-only">{name} is trained. Run the tray now.</span><button ref={nextActionRef} type="button" onClick={onRunTray} disabled={runningTray} className="press-bounce rounded-2xl text-[17px] font-black" style={{ minHeight: 54, padding: "14px 28px", background: "#36589b", color: "#fff", border: "none", boxShadow: "0 5px 0 #233d70", opacity: runningTray ? 0.65 : 1 }}>{runningTray ? "CHECKING…" : "Run the tray →"}</button></>
            )}
          </main>
        )}

        {hasResult && (
          <main className="flex flex-col gap-3 rounded-3xl p-4" style={{ background: "#fff", border: "2px solid #d9e0ed", boxShadow: "0 12px 24px -18px rgba(47,39,62,.55)" }}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-black uppercase tracking-[.08em]" style={{ color: "#36589b" }}>test log</span>
                <h2 className="m-0 text-[22px] font-black" style={{ color: "#30283f" }}>The first honest number.</h2>
                <p className="m-0 text-[14px] font-bold" style={{ color: "#645a72" }}>{testSource ? `Fresh cards from ${sourcePhrase}. A measured answer out.` : `${trayCards.length - right} card${trayCards.length - right === 1 ? "" : "s"} missed. The number is in the Test Log; find the kind next.`}</p>
              </div>
              <span className="rounded-2xl px-3 py-2 text-center" style={{ color: "#233d70", background: "#edf4ff", border: "2px solid #c9d8f7" }}><strong className="block text-[24px] leading-none">{right}/{trayCards.length}</strong><span className="text-[11px] font-black">right</span></span>
            </div>
            {!!testSource && !!missesByKind.length && (
              <p className="m-0 rounded-xl px-3 py-2 text-[14px] font-bold leading-snug" style={{ color: "#80521d", background: "#fff5e5", border: "1px solid #f0d6a2" }}>
                Look at the shelves: {missesByKind.map(({ item, missed, remembered }) => `${missed} ${item.label.toLowerCase().replace(/s$/, "")} card${missed === 1 ? "" : "s"} missed, and it had only ${remembered} ${item.label.toLowerCase().replace(/s$/, "")} card${remembered === 1 ? "" : "s"} to compare`).join(" · ")}.
              </p>
            )}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {trayResults?.map((result) => {
                const expected = classes.find((item) => item.id === result.expected);
                const got = classes.find((item) => item.id === result.got);
                const correct = result.got === result.expected;
                return <div key={result.cardId} className="flex flex-col items-center gap-1 rounded-xl p-1.5 text-center" style={{ background: correct ? "#f0fbf2" : "#fff3f1", border: `1.5px solid ${correct ? "#bfe5c5" : "#f2c6be"}` }}>
                  <PixelThumb pixels={result.pixels} size={43} ring={correct ? "#78bd86" : "#e39689"} alt={`a ${expected?.label ?? "new"} card`} />
                  <span className="text-[12px] font-black" style={{ color: correct ? "#1c7c3c" : "#b34835" }}>{correct ? "✓ right" : testSource ? `${expected?.emoji ?? "?"} → ${got?.emoji ?? "?"}` : "✗ missed"}</span>
                </div>;
              })}
            </div>
            {allOk && <SuccessStrip line={successLine} onAdvance={onAdvance} stars={stars} nudge={starNudge} celebrate={stars === 3 || right === trayCards.length} />}
          </main>
        )}

        <details className="rounded-2xl px-3 py-2" style={{ background: "#fff", border: "1.5px solid #d9e0ed" }}>
          <summary className="cursor-pointer text-[14px] font-black" style={{ color: "#51445f" }}>See every card Hatch studied</summary>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {classes.map((item, index) => {
              const colour = classInk(index);
              const cards = examples.filter((example) => example.classId === item.id);
              return <div key={item.id} className="rounded-xl p-2" style={{ background: colour.tint, border: `1px solid ${colour.edge}` }}>
                <div className="flex items-center justify-between text-[12px] font-black" style={{ color: colour.ink }}><span>{item.emoji} {item.label}</span><span>{cards.length}</span></div>
                <div className="mt-1 flex min-h-[28px] flex-wrap gap-1">{cards.map((card) => <PixelThumb key={card.id} pixels={card.pixels} size={25} ring={colour.edge} alt={`a studied ${item.label.toLowerCase()} card`} />)}</div>
              </div>;
            })}
          </div>
        </details>
      </div>
    </div>
  );
}

/** THE JOB. The step's own instruction and what is still outstanding, in one
 *  strip STUCK TO THE TOP of the bench.
 *
 *  Before this the bench opened with the generic feed → train → test loop and
 *  put the gate list at the very bottom. Two things went wrong. On the drawing
 *  step the loop reads "Examples are already in the buckets · Pull TRAIN ·
 *  Test what it learned", which is not the job — the job is "draw 2 stars and
 *  2 hearts" and it appeared only in the side rail, which a child working in
 *  the middle of the screen is not reading. And the gate list, the one place
 *  the bench states a goal, sat 881px down: measured at 1330x760 and 1330x620
 *  it is below the fold, so on a laptop it is simply never seen. */
function TaskStrip({ goal, rows, hints, onStartOver, action }: {
  goal?: string;
  rows: { label: string; ok: boolean }[];
  hints?: string[];
  onStartOver?: () => void;
  action?: { label: string; onClick: () => void; disabled?: boolean };
}) {
  const [helpOpen, setHelpOpen] = useState(false);
  const left = rows.filter((r) => !r.ok).length;
  if (!goal && !rows.length) return null;
  return (
    <div
      className="rounded-2xl px-3.5 py-2.5 flex flex-col gap-2 sticky top-0 z-10"
      style={{ background: "#ffffff", border: "1.5px solid #e6e0f4", boxShadow: "0 6px 16px -12px rgba(74,67,112,.5)" }}
    >
      {goal && (
        <div className="flex items-start gap-2">
          <span aria-hidden style={{ fontSize: 15, lineHeight: 1.3 }}>🎯</span>
          <span className="text-[16px] font-extrabold flex-1" style={{ color: "#38324f", lineHeight: 1.4 }}>{goal}</span>
          {/* The two controls every sibling stage gives a child and this one
              did not: help, and a way back. CandyStage.tsx:1092 puts ↺ right
              in the scene; the blocks toolbar carries 💡 and ↺ together
              (AppLabPanel.tsx:1077, :1094). A bench with no way back is also
              the last place a child can get stuck. */}
          {!!hints?.length && (
            <button
              type="button"
              onClick={() => setHelpOpen((o) => !o)}
              className="press-bounce rounded-full text-[12px] font-extrabold shrink-0"
              aria-expanded={helpOpen}
              style={{ padding: "11px 15px", minHeight: 44, background: helpOpen ? "#8839ef" : "#f3ecff", color: helpOpen ? "#fff" : "#8839ef", border: "1px solid #ddc9f6" }}
            >💡 Stuck?</button>
          )}
          {onStartOver && (
            <button
              type="button"
              onClick={onStartOver}
              title="Start this step over"
              aria-label="Start this step over"
              className="press-bounce rounded-full text-[13px] font-black shrink-0"
              style={{ width: 44, height: 44, background: "#f0edf9", color: "#6f688c", border: "1px solid #e2dbf2" }}
            >↺</button>
          )}
        </div>
      )}
      {helpOpen && !!hints?.length && (
        <div className="rounded-xl px-3 py-2 flex flex-col gap-1" style={{ background: "#faf6ff", border: "1px solid #e6d9fa" }}>
          {hints.map((h, i) => (
            <span key={i} className="text-[12.5px] font-bold" style={{ color: "#6f688c" }}>💡 {h}</span>
          ))}
        </div>
      )}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          disabled={action.disabled}
          aria-label={action.label}
          className="trainer-compact-action press-bounce rounded-xl text-[15px] font-black items-center justify-center"
          style={{ display: "none", minHeight: 48, padding: "11px 16px", background: action.disabled ? "#b9aede" : "linear-gradient(135deg,#8839ef,#FF2D87)", color: "#fff", border: "none", boxShadow: action.disabled ? "none" : "0 7px 16px -8px rgba(136,57,239,.7)" }}
        >{action.label}</button>
      )}
      {rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          {rows.map((g, i) => (
            <span
              key={i}
              className="text-[12px] font-bold rounded-full px-2.5 py-1"
              style={{
                color: g.ok ? "#1c7c3c" : "#6f688c",
                background: g.ok ? "#eefaf0" : "#f5f2fc",
                border: `1px solid ${g.ok ? "#c7e9cf" : "#e9e3f6"}`,
              }}
            >{g.ok ? "✅" : "⬜"} {g.label}</span>
          ))}
          <span className="text-[12px] font-black ml-auto" style={{ color: left ? "#8839ef" : "#1c7c3c" }}>
            {left ? `${left} to go` : "all done"}
          </span>
        </div>
      )}
    </div>
  );
}

/** Goal, hints and the child's carried drawings, folded into the stage config.
 *  Same shape as resolveStrikerConfig (shootoutSim.ts:207): the caller
 *  decides, the stage stays a pure function of its config.
 *
 *  It used to read `characterSheet.blipName` and rename the bot with it, from
 *  when children named their own. They do not any more — the bot is Hatch for
 *  everyone, validate-lessons fails on the old names, and no lesson writes the
 *  sheet key — so honouring a leftover value in a saved blob could only ever
 *  put a banned name in front of a child. `characterSheet` stays in the
 *  signature for the callers that already pass it. */
export function resolveTrainerConfig(
  config: TrainerConfig,
  characterSheet: Record<string, string> | undefined,
  saved?: { classId: string; b64: string }[],
  goal?: string,
  hints?: string[],
): TrainerConfig {
  let out: TrainerConfig = config;
  if (goal) out = { ...out, goal };
  if (hints?.length) out = { ...out, hints };
  if (!config?.carryDrawings || !saved?.length) return out;
  // The saved rows come off the server unvalidated: a corrupt card drops out
  // here, never the whole lesson page (atob throws inside render otherwise).
  const carried: { classId: string; pixels: Float32Array }[] = [];
  for (const d of saved) {
    if (typeof d?.classId !== "string" || typeof d?.b64 !== "string") continue;
    try { carried.push({ classId: d.classId, pixels: unpackPixels(d.b64) }); } catch { /* skip the corrupt card */ }
  }
  return carried.length ? { ...out, carriedDrawings: carried } : out;
}

/* ── the child's doodles, small enough to keep ──────────────────────────────
 * A 32x32 grid of floats is 4KB raw; one byte per pixel, base64'd, is ~1.4KB
 * and rides in the same project blob as everything else. The loss is invisible
 * to a cosine k-NN over a blurred grid — verified by eval:trainer, which runs
 * the real engine over the same encoder. */
export function packPixels(px: Float32Array): string {
  const bytes = new Uint8Array(px.length);
  for (let i = 0; i < px.length; i++) bytes[i] = Math.max(0, Math.min(255, Math.round(px[i] * 255)));
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
export function unpackPixels(b64: string): Float32Array {
  const bin = atob(b64);
  const out = new Float32Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i) / 255;
  return out;
}

/* ── registry wrapper (CoordStage pattern) ─────────────────────────────── */

export const TrainerStage = forwardRef<MazeStageRef, { config: TrainerConfig; onWin?: () => void; onAdvance?: () => void; onDrawing?: (classId: string, pixels: Float32Array) => void; onTrayScore?: (right: number, misses?: TrayMiss[]) => void; onJournal?: (entries: GhostEntry[]) => void; onGrid?: (grid: GhostGrid) => void }>(
  function TrainerStage({ config, onWin, onAdvance, onDrawing, onTrayScore, onJournal, onGrid }, ref) {
    const wonRef = useRef(false);
    const [resetKey, setResetKey] = useState(0);
    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      onWin?.();
    }, [onWin]);
    const reset = useCallback(() => {
      wonRef.current = false;
      setResetKey((key) => key + 1);
    }, []);
    useImperativeHandle(
      ref,
      () => ({ handlers: NOOP, reset, getResult: () => (wonRef.current ? "win" : "running") }),
      [reset],
    );
    return (
      <div className="relative w-full h-full overflow-hidden">
        <TrainerScene key={resetKey} config={config} onWin={solve} onAdvance={onAdvance} onDrawing={onDrawing} onTrayScore={onTrayScore} onJournal={onJournal} onGrid={onGrid} onStartOver={reset} />
      </div>
    );
  },
);
