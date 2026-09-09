/**
 * Authored card packs for the trainer stage — curated DATASETS, never
 * results (the never-fake doctrine, docs/ai-studio/DESIGN.md §E). Every card
 * is a seeded vector doodle: reviewable in code, deterministic everywhere,
 * proven by scripts/eval-trainer.mjs against the real engine before ship.
 *
 * Module 7 Lesson 1 packs (starter classes: star ⭐ vs heart 💛):
 *   blip-l1-crate    the crate's starter cards the child feeds in (8 + 8)
 *   blip-l1-tray     the scripted 6-card test tray (fresh variants)
 *   blip-l1-debug    starter set with ONE tagged scribble hiding in stars
 *   blip-l1-conveyor first-shift game cards (6, fresh variants)
 */
import type { Doodle } from "./raster";
import { rasterize, vary } from "./raster";
import { makeExample, type Example } from "./engine";

// ── base shapes (0..1 space) ────────────────────────────────────────────────
const STAR: Doodle = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? 0.42 : 0.17;
    pts.push([0.5 + Math.cos(ang) * rad, 0.5 + Math.sin(ang) * rad]);
  }
  return [pts];
})();

const HEART: Doodle = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push([0.5 + x / 40, 0.5 - y / 40]);
  }
  return [pts];
})();

/** 4-point sparkle — a second STYLE of star (the style-variety truth: one
 *  example cannot cover a class; about eight varied ones can). */
const SPARKLE: Doodle = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? 0.44 : 0.10;
    pts.push([0.5 + Math.cos(ang) * rad, 0.5 + Math.sin(ang) * rad]);
  }
  return [pts];
})();

/** Bubbly two-lobe heart — a second STYLE of heart. */
const BUBBLE_HEART: Doodle = (() => {
  const lobe = (cx: number): [number, number][] => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 16; i++) {
      const t = Math.PI * 1.15 - (i / 16) * Math.PI * 1.3;
      pts.push([cx + Math.cos(t) * 0.16, 0.34 + Math.sin(t) * -0.16]);
    }
    return pts;
  };
  return [
    [...lobe(0.36), [0.5, 0.55], [0.5, 0.86]],
    [...lobe(0.64), [0.5, 0.55]],
    [[0.2, 0.5], [0.5, 0.86]],
    [[0.8, 0.5], [0.5, 0.86]],
  ];
})();

/** The planted junk: a heart drawing that slipped into the STAR bucket. It
 *  is a near-twin of one tray heart (the exact tray transform plus a whisper
 *  of jitter), so under k=1 that tray card's closest memory is this
 *  mislabeled card and it votes star — provable, deterministic harm the
 *  child traces by the error pattern and removes. */
const JUNK_SCRIBBLE: Doodle = vary(vary(HEART, 9700, { rot: 0.5 }), 5, { rot: 0, scale: [1, 1], jitter: 0.012, shift: 0.006 });

// ── Module 7 L2+ classes: rocket · robot · donut ────────────────────────────
// The drop-sorter's three sticker classes. rocket vs robot is the DESIGNED
// confusable pair (both tall, both boxy-bodied, both with a bright top) and
// donut is the easy win — L6's bias lesson and L8's confusion grid both rest
// on that being TRUE in the engine, not just in the story, so
// scripts/eval-trainer.ts measures the confusion rather than trusting it.

/** Nose cone, body, two fins, exhaust. Tall and narrow. */
const ROCKET: Doodle = [
  [[0.5, 0.08], [0.66, 0.34], [0.66, 0.72], [0.34, 0.72], [0.34, 0.34], [0.5, 0.08]],
  [[0.34, 0.52], [0.18, 0.76], [0.34, 0.72]],
  [[0.66, 0.52], [0.82, 0.76], [0.66, 0.72]],
  [[0.42, 0.72], [0.46, 0.90]],
  [[0.58, 0.72], [0.54, 0.90]],
];

/** Strap-on boosters instead of fins — a second STYLE of rocket. */
const ROCKET_ALT: Doodle = [
  [[0.5, 0.10], [0.63, 0.32], [0.63, 0.74], [0.37, 0.74], [0.37, 0.32], [0.5, 0.10]],
  [[0.26, 0.40], [0.33, 0.40], [0.33, 0.78], [0.26, 0.78], [0.26, 0.40]],
  [[0.74, 0.40], [0.67, 0.40], [0.67, 0.78], [0.74, 0.78], [0.74, 0.40]],
  [[0.5, 0.74], [0.5, 0.90]],
];

/** Antenna, square head, square body, two legs. Tall and boxy — deliberately
 *  the rocket's neighbour in pixel space. */
const ROBOT: Doodle = [
  [[0.5, 0.06], [0.5, 0.16]],
  [[0.34, 0.16], [0.66, 0.16], [0.66, 0.42], [0.34, 0.42], [0.34, 0.16]],
  [[0.30, 0.46], [0.70, 0.46], [0.70, 0.76], [0.30, 0.76], [0.30, 0.46]],
  [[0.40, 0.76], [0.40, 0.92]],
  [[0.60, 0.76], [0.60, 0.92]],
];

/** Round-headed, WIDE-bodied, arms out — a second STYLE of robot, and
 *  deliberately far from the tall boxy one in pixel space. They started out
 *  near-identical, which meant a Blip that had seen one robot recognised
 *  nearly every robot and L3 had no climb to show. A class is only as varied
 *  as its styles actually are on the grid. */
const ROBOT_ALT: Doodle = (() => {
  const circle = (cx: number, cy: number, r: number, n = 20): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * Math.PI * 2;
      return [cx + Math.cos(t) * r, cy + Math.sin(t) * r] as [number, number];
    });
  return [
    [[0.5, 0.04], [0.5, 0.12]],
    circle(0.5, 0.24, 0.13),
    [[0.20, 0.40], [0.80, 0.40], [0.80, 0.68], [0.20, 0.68], [0.20, 0.40]],
    [[0.20, 0.46], [0.06, 0.58]],
    [[0.80, 0.46], [0.94, 0.58]],
    [[0.34, 0.68], [0.34, 0.90]],
    [[0.66, 0.68], [0.66, 0.90]],
  ];
})();

/** A ring: wide, round, hollow. The class that should never be confused. */
const DONUT: Doodle = (() => {
  const circle = (r: number, n = 26): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * Math.PI * 2;
      return [0.5 + Math.cos(t) * r, 0.5 + Math.sin(t) * r] as [number, number];
    });
  return [circle(0.40), circle(0.16)];
})();

/** Sprinkles on top — a second STYLE of donut. */
const DONUT_ALT: Doodle = (() => {
  const circle = (r: number, n = 26): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * Math.PI * 2;
      return [0.5 + Math.cos(t) * r, 0.5 + Math.sin(t) * r] as [number, number];
    });
  return [
    circle(0.41), circle(0.17),
    [[0.34, 0.24], [0.40, 0.20]],
    [[0.60, 0.22], [0.66, 0.27]],
    [[0.24, 0.44], [0.22, 0.51]],
    [[0.72, 0.55], [0.77, 0.50]],
  ];
})();

/** Ink that is not any class — a child's idle biro loop. Used as L5's junk:
 *  it does not look like a rocket OR a robot OR a donut, so filing it under
 *  any of them drags that class toward nothing in particular. */
const SCRIBBLE: Doodle = [
  [[0.18, 0.62], [0.34, 0.30], [0.46, 0.68], [0.58, 0.28], [0.70, 0.66], [0.84, 0.36]],
  [[0.22, 0.42], [0.78, 0.58]],
];

export type PackCard = { id: string; classId: string; doodle: Doodle; tag?: string };
export type Pack = { id: string; title: string; cards: PackCard[] };

/** Mix of base + alt style, seeded — a class IS its variety. */
function styledCards(classId: string, base: Doodle, alt: Doodle, seedBase: number, n: number, altEvery: number, prefix: string): PackCard[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${prefix}-${classId}-${i + 1}`,
    classId,
    doodle: vary(i % altEvery === altEvery - 1 ? alt : base, seedBase + i * 101),
  }));
}

// ── L2-L5 shared dataset: the drop's three sticker classes ──────────────────
// One crate the whole back half of the module draws from. Each lesson takes a
// different slice of it, so a child's Blip visibly carries forward: L2 builds
// the buckets, L3 tests them, L4 meets other people's drawings, L5 has them
// poisoned. Seeds are per-lesson so no tray card is ever also a training card.
const DROP3 = [
  { id: "rocket", base: ROCKET, alt: ROCKET_ALT, seed: 3100 },
  { id: "robot", base: ROBOT, alt: ROBOT_ALT, seed: 4100 },
  { id: "donut", base: DONUT, alt: DONUT_ALT, seed: 5100 },
];
const dropCards = (prefix: string, n: number, seedShift: number, altEvery = 3): PackCard[] =>
  DROP3.flatMap((c) => styledCards(c.id, c.base, c.alt, c.seed + seedShift, n, altEvery, prefix));

const CRATE_CARDS: PackCard[] = [
  ...styledCards("star", STAR, SPARKLE, 11, 8, 3, "crate"),
  ...styledCards("heart", HEART, BUBBLE_HEART, 500, 8, 3, "crate"),
];

export const PACKS: Record<string, Pack> = {
  "blip-l1-crate": {
    id: "blip-l1-crate",
    title: "Starter cards from the crate",
    cards: CRATE_CARDS,
  },
  "blip-l1-tray": {
    id: "blip-l1-tray",
    title: "Test tray",
    // fresh seeds — the tray is never the training data; both STYLES appear,
    // which is what makes the one-example flop real
    cards: [
      { id: "tray-star-1", classId: "star", doodle: vary(STAR, 9000) },
      { id: "tray-star-2", classId: "star", doodle: vary(SPARKLE, 9100) },
      // THE WOBBLY STAR — small, tilted, shaky-handed. It carries two of this
      // lesson's teaching moments and is authored to satisfy both, proven by
      // eval-trainer:
      //   · a fully-fed Blip calls it a star, but its closest memory is a much
      //     weaker match (59% against 76% for the next-lowest card), so the
      //     projection wall finally has something to READ. Every other tray
      //     card matches its bucket about equally well; without this one,
      //     "how sure is it?" has no visible answer.
      //   · a Blip fed ONE card per class gets it WRONG, which is what keeps
      //     the one-example flop real.
      { id: "tray-star-3", classId: "star", doodle: vary(STAR, 9280, { rot: 0.9, scale: [0.46, 0.52], jitter: 0.055 }) },
      { id: "tray-heart-1", classId: "heart", doodle: vary(HEART, 9500) },
      { id: "tray-heart-2", classId: "heart", doodle: vary(BUBBLE_HEART, 9600) },
      { id: "tray-heart-3", classId: "heart", doodle: vary(HEART, 9700, { rot: 0.5 }) },
    ],
  },
  "blip-l1-debug": {
    id: "blip-l1-debug",
    title: "Yesterday's buckets",
    cards: [
      ...CRATE_CARDS,
      // the planted junk example, labeled star — the child must find + remove it
      { id: "crate-junk-1", classId: "star", doodle: JUNK_SCRIBBLE, tag: "junk" },
    ],
  },
  "blip-l1-conveyor": {
    id: "blip-l1-conveyor",
    title: "First shift",
    cards: [
      { id: "belt-star-1", classId: "star", doodle: vary(STAR, 20000) },
      { id: "belt-star-2", classId: "star", doodle: vary(SPARKLE, 20100) },
      { id: "belt-star-3", classId: "star", doodle: vary(STAR, 20200) },
      { id: "belt-heart-1", classId: "heart", doodle: vary(HEART, 21000) },
      { id: "belt-heart-2", classId: "heart", doodle: vary(BUBBLE_HEART, 21100) },
      { id: "belt-heart-3", classId: "heart", doodle: vary(HEART, 21200) },
    ],
  },

  /* ── L2 · Feed It Examples — the three-class crate the child sorts ─────── */
  "blip-l2-crate": {
    id: "blip-l2-crate",
    title: "The drop, unsorted",
    cards: dropCards("l2", 10, 0),
  },
  "blip-l2-tray": {
    id: "blip-l2-tray",
    title: "Test tray",
    cards: dropCards("l2tray", 3, 60000),
  },
  /** The mislabel hunt: a robot filed under rocket. Same job as L1's junk
   *  card, but the card is not junk — it is a perfectly good drawing wearing
   *  the wrong name, which is the L2 lesson. */
  "blip-l2-mislabel": {
    id: "blip-l2-mislabel",
    title: "Yesterday's buckets",
    cards: [
      ...dropCards("l2", 10, 0),
      // A near-twin of the tray's first robot (same transform plus a whisper
      // of jitter), so under k=1 that card's closest memory is this
      // mislabelled one and it votes rocket. Provable harm the child traces
      // by the error pattern — a mislabel filed at random does nothing at
      // all, which is a debug step with no bug in it.
      { id: "l2-mislabel-1", classId: "rocket", doodle: vary(vary(ROBOT, 64100), 7, { rot: 0, scale: [1, 1], jitter: 0.012, shift: 0.006 }), tag: "mislabel" },
    ],
  },

  /* ── L3 · Train It, Test It — a bigger tray to score out of ────────────── */
  /** Twelve cards, and every class shows BOTH of its styles (altEvery 2, not
   *  the usual 3). A tray drawn all one way can be aced by a model that has
   *  seen one drawing, which leaves L3 with no climb to show — the whole
   *  lesson is watching a score move. */
  "blip-l3-tray": {
    id: "blip-l3-tray",
    title: "The 12-card tray",
    cards: dropCards("l3tray", 4, 70000, 2),
  },
  /** The under-taught class: ONE robot against eight of everything else, so
   *  the per-class readout points at a single bucket and adding more rockets
   *  cannot fix it. The size is tuned to leave the tray somewhere to climb
   *  from — eight-and-two already scored 11/12, which is not a lesson about
   *  improving anything. */
  "blip-l3-thin": {
    id: "blip-l3-thin",
    title: "Yesterday's buckets",
    cards: [
      ...styledCards("rocket", ROCKET, ROCKET_ALT, 3100, 8, 3, "l3"),
      ...styledCards("robot", ROBOT, ROBOT_ALT, 4100, 1, 3, "l3"),
      ...styledCards("donut", DONUT, DONUT_ALT, 5100, 8, 3, "l3"),
    ],
  },
  /** The same buckets after the child feeds the robot class up — the proof
   *  that the fix is targeted: only robots were added. */
  "blip-l3-fixed": {
    id: "blip-l3-fixed",
    title: "Buckets after the robot top-up",
    cards: [
      ...styledCards("rocket", ROCKET, ROCKET_ALT, 3100, 8, 3, "l3"),
      ...styledCards("robot", ROBOT, ROBOT_ALT, 4100, 8, 3, "l3"),
      ...styledCards("donut", DONUT, DONUT_ALT, 5100, 8, 3, "l3"),
    ],
  },
  "blip-l3-conveyor": {
    id: "blip-l3-conveyor",
    title: "The shift",
    cards: dropCards("l3belt", 2, 80000),
  },

  /* ── L4 · The New-Eyes Test — someone else's handwriting ───────────────── */
  /** The Crew Pack: the same three classes drawn in styles the child has
   *  never fed in — rotated, resized, drawn with the OTHER style as the
   *  default. This is what "new eyes" means, and it must be authored, because
   *  a tray made of their own variants is not a new-eyes test at all. */
  "blip-l4-crew": {
    id: "blip-l4-crew",
    title: "The crew's drawings",
    cards: DROP3.flatMap((c, ci) =>
      Array.from({ length: 4 }, (_, i) => ({
        id: `l4crew-${c.id}-${i + 1}`,
        classId: c.id,
        doodle: vary(i % 2 === 0 ? c.alt : c.base, 90000 + ci * 777 + i * 131, {
          rot: 1.6, scale: [0.58, 0.80], jitter: 0.075, shift: 0.05,
        }),
      })),
    ),
  },
  /** The memorizer: ten near-identical copies per class. Aces its own tray,
   *  falls over on the crew pack — the set-piece L4 is built around. */
  "blip-l4-memorizer": {
    id: "blip-l4-memorizer",
    title: "Ten copies of the same drawing",
    cards: DROP3.flatMap((c) =>
      Array.from({ length: 10 }, (_, i) => ({
        id: `l4mem-${c.id}-${i + 1}`,
        classId: c.id,
        doodle: vary(c.base, c.seed, { rot: 0.03, scale: [0.99, 1.01], jitter: 0.004 }),
      })),
    ),
  },
  /** Their OWN tray: drawn the way they draw, so a memorizer aces it. That is
   *  the point — a perfect self-score is exactly what hides the problem. */
  "blip-l4-own-tray": {
    id: "blip-l4-own-tray",
    title: "Your own tray",
    cards: DROP3.flatMap((c) =>
      Array.from({ length: 2 }, (_, i) => ({
        id: `l4own-${c.id}-${i + 1}`,
        classId: c.id,
        doodle: vary(c.base, c.seed + 950 + i * 37, { rot: 0.12, scale: [0.94, 1.02], jitter: 0.02 }),
      })),
    ),
  },

  /* ── L5 · Break It on Purpose — the poisoned crates ────────────────────── */
  /** Three robots filed as rockets. The errors this causes MATCH the poison:
   *  robot tray cards go to rocket, and nothing else moves. That is what lets
   *  a child trace behaviour back to data instead of guessing. */
  "blip-l5-poisoned": {
    id: "blip-l5-poisoned",
    title: "This morning's crates",
    cards: [
      ...dropCards("l5", 8, 10000),
      // Each one is a near-twin of a specific tray robot, so all three bite
      // and the error pattern is unmistakable: every robot on the tray goes
      // to rocket, and nothing else moves. Poison scattered at random mostly
      // loses to the real examples and leaves the child hunting a bug that
      // is not costing anything.
      { id: "l5-poison-1", classId: "rocket", doodle: vary(vary(ROBOT, 79100), 11, { rot: 0, scale: [1, 1], jitter: 0.012, shift: 0.006 }), tag: "poison" },
      { id: "l5-poison-2", classId: "rocket", doodle: vary(vary(ROBOT, 79201), 12, { rot: 0, scale: [1, 1], jitter: 0.012, shift: 0.006 }), tag: "poison" },
      { id: "l5-poison-3", classId: "rocket", doodle: vary(vary(ROBOT_ALT, 79302), 13, { rot: 0, scale: [1, 1], jitter: 0.012, shift: 0.006 }), tag: "poison" },
    ],
  },
  /** Scribble junk: ink that belongs to no class, filed into all three. A
   *  different failure signature from a mislabel — it blurs everything a
   *  little instead of moving one class a lot. */
  "blip-l5-junk": {
    id: "blip-l5-junk",
    title: "Crates with junk in them",
    cards: [
      ...dropCards("l5", 8, 10000),
      // Scribbled-OVER drawings, filed in the wrong bucket. Two things had to
      // be true and only one was obvious: the card has to LOOK like ruined
      // ink, and it has to actually be some tray card's closest memory. A
      // loose scribble sits far from everything, so at k=1 it is never
      // anyone's nearest and does no harm whatsoever — junk that cannot hurt
      // is a debug step with no bug in it. So each one is a near-twin of a
      // specific tray card (the L1 junk-card trick) wearing a biro scrawl.
      { id: "l5-junk-1", classId: "rocket", doodle: [...vary(vary(DONUT, 80100), 3, { rot: 0, scale: [1, 1], jitter: 0.01, shift: 0.005 }), [[0.30, 0.34], [0.68, 0.62]]], tag: "junk" },
      { id: "l5-junk-2", classId: "donut", doodle: [...vary(vary(ROBOT, 79100), 4, { rot: 0, scale: [1, 1], jitter: 0.01, shift: 0.005 }), [[0.28, 0.62], [0.70, 0.36]]], tag: "junk" },
      { id: "l5-junk-3", classId: "robot", doodle: [...vary(vary(ROCKET, 78100), 5, { rot: 0, scale: [1, 1], jitter: 0.01, shift: 0.005 }), [[0.26, 0.30], [0.72, 0.70]]], tag: "junk" },
    ],
  },
  "blip-l5-tray": {
    id: "blip-l5-tray",
    title: "Test tray",
    cards: dropCards("l5tray", 3, 75000),
  },
};

/** Rasterize a pack card into a real Example the engine can learn from. */
export function packExample(card: PackCard): Example {
  return makeExample(card.id, card.classId, rasterize(card.doodle), "pack", card.tag);
}

export function getPack(id: string): Pack | undefined {
  return PACKS[id];
}
