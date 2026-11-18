/**
 * Authored card packs for the trainer stage — curated DATASETS, never
 * results (the never-fake doctrine, docs/ai-studio/DESIGN.md §E). Every card
 * is a seeded vector doodle: reviewable in code, deterministic everywhere,
 * proven by scripts/eval-trainer.ts against the real engine before ship.
 *
 * Module 7 Lesson 1 packs (starter classes: star ⭐ vs heart 💛):
 *   blip-l1-crate    the crate's starter cards the child feeds in (8 + 8)
 *   blip-l1-tray     the scripted 6-card test tray (fresh variants)
 *   blip-l1-debug    starter set with ONE tagged scribble hiding in stars
 *   blip-l1-conveyor first-shift game cards (6, fresh variants, + 3 spares)
 *   blip-l1-probe    the first look: two cards a four-card Hatch has never seen
 *
 * L2-L5 share three classes (rocket 🚀 · robot 🤖 · donut 🍩) but NOT their
 * set-pieces. Each lesson owns its crate, its debug set and its belt, because
 * a step that reloads the pack the child cleaned twenty minutes ago is a step
 * with nothing left in it:
 *   blip-l2-crate / -tray / -mislabel / -conveyor
 *   blip-l3-tray / -thin / -fixed / -crate / -stuck / -conveyor
 *   blip-l4-crew / -memorizer / -own-tray / -conveyor
 *   blip-l5-tray / -poisoned / -junk / -repair / -subtle / -conveyor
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

/** A star with a tail — the most-drawn star there is, and a THIRD style the
 *  crate never shows: the tail is ink no crate star carries, which is what
 *  makes it the card Hatch gets wrong on the first shift (see the belt). */
const SHOOTING_STAR: Doodle = (() => {
  const place = (d: Doodle, sc: number, dx: number, dy: number): Doodle =>
    d.map((s) => s.map(([x, y]) => [0.5 + (x - 0.5) * sc + dx, 0.5 + (y - 0.5) * sc + dy] as [number, number]));
  return [
    ...place(STAR, 0.62, 0.15, -0.14),
    [[0.30, 0.60], [0.06, 0.84]],
    [[0.38, 0.70], [0.16, 0.92]],
    [[0.22, 0.50], [0.02, 0.70]],
  ];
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

/** Honest drawings that sit ON the rocket/robot boundary. Both are things a
 *  child really draws: a rocket with landing legs, and a robot wearing a
 *  pointed hat. Neither is junk and neither is a trick — but on a 32x32 grid
 *  each one lands between the two classes, which is what "near-boundary"
 *  means in the only place it can be measured. L4's crew tray uses them
 *  HONESTLY labelled (the Blip is confidently wrong about a real drawing);
 *  L5's subtle pack files them under the wrong class, and because they blend
 *  into that bucket they are the hardest planted cards in the module to spot.
 *  Both claims are numbers in scripts/eval-trainer.ts, not opinions. */
const ROCKET_LEGGED: Doodle = [
  [[0.5, 0.10], [0.63, 0.32], [0.63, 0.74], [0.37, 0.74], [0.37, 0.32], [0.5, 0.10]],
  [[0.26, 0.40], [0.33, 0.40], [0.33, 0.78], [0.26, 0.78], [0.26, 0.40]],
  [[0.74, 0.40], [0.67, 0.40], [0.67, 0.78], [0.74, 0.78], [0.74, 0.40]],
  [[0.42, 0.74], [0.42, 0.92]],
  [[0.58, 0.74], [0.58, 0.92]],
];

/** A robot under a cone: square body, two legs, pointed top, no antenna. */
const ROBOT_CONEHEAD: Doodle = [
  [[0.5, 0.06], [0.66, 0.42], [0.34, 0.42], [0.5, 0.06]],
  [[0.30, 0.46], [0.70, 0.46], [0.70, 0.76], [0.30, 0.76], [0.30, 0.46]],
  [[0.40, 0.76], [0.40, 0.92]],
  [[0.60, 0.76], [0.60, 0.92]],
];

// ── Teach the Machine (Grades 1–2): circle ⭕ · triangle 🔺 · an oval ───────
// Lesson 1's PREPARED teacher model and its three-card tray. The child never
// trains on these; they are labelled "Teacher's example" on the bench and
// recorded as source:"prepared" in the ledger. Proven by scripts/doodle-check.
const CIRCLE: Doodle = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push([0.5 + 0.34 * Math.cos(a), 0.5 + 0.34 * Math.sin(a)]); }
  return [pts];
})();
const TRIANGLE: Doodle = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + (i / 3) * Math.PI * 2; pts.push([0.5 + 0.36 * Math.cos(a), 0.54 + 0.36 * Math.sin(a)]); }
  return [pts];
})();
/** Honestly "between": wider than tall, tilted — the L1 tray's "not sure" card. */
const OVAL: Doodle = (() => {
  const pts: [number, number][] = [];
  const rot = 0.35, cos = Math.cos(rot), sin = Math.sin(rot);
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const x = 0.40 * Math.cos(a), y = 0.22 * Math.sin(a);
    pts.push([0.5 + x * cos - y * sin, 0.5 + x * sin + y * cos]);
  }
  return [pts];
})();
/** Paid Lesson 1's Debug guest: a hand-drawn circle that is lumpy and
 *  lopsided but has NO corners. The radius wanders smoothly (2nd + 3rd
 *  harmonics) and the pen runs slightly past its start, as a child's does.
 *  Not jitter: high jitter reads as spikes, and a spike reads as a corner. */
const LUMPY_CIRCLE: Doodle = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 46; i++) {
    const a = (i / 40) * Math.PI * 2;
    const r = 0.34 * (1 + 0.12 * Math.sin(2 * a + 0.7) + 0.072 * Math.sin(3 * a + 1.4));
    pts.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]);
  }
  return [pts];
})();
/** Paid Lesson 1's Puzzle A "not sure" drawing: a triangle whose corners are
 *  rounded off. Honestly between for a person; the engine calls it Circle
 *  with a low margin, which Puzzle A never shows (it runs no model). */
const ROUNDED_TRIANGLE: Doodle = (() => {
  const v = [0, 1, 2].map((i) => { const a = -Math.PI / 2 + (i / 3) * Math.PI * 2; return [0.5 + 0.36 * Math.cos(a), 0.54 + 0.36 * Math.sin(a)]; });
  const toward = (p: number[], q: number[], t: number) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const pts: [number, number][] = [];
  for (let i = 0; i < 3; i++) {
    const p = v[i], s = toward(p, v[(i + 2) % 3], 0.38), e = toward(p, v[(i + 1) % 3], 0.38);
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      pts.push([(1 - t) ** 2 * s[0] + 2 * (1 - t) * t * p[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * (1 - t) * t * p[1] + t * t * e[1]]);
    }
  }
  pts.push(pts[0]);
  return [pts];
})();
/** Paid Lesson 1's story object, "her drawing" (Intro 2 and 4 art): a careful
 *  rounded box, wider than tall, drawn slowly so it barely tilts. Round ends,
 *  long flat sides, no sharp corners: honestly between for a person. Its engine
 *  result is pinned in l1PaidFixtures.test.ts, never assumed. */
const HER_ROUNDED_BOX: Doodle = (() => {
  const pts: [number, number][] = [];
  const a = 0.36, b = 0.25, n = 4; // superellipse |x/a|^n + |y/b|^n = 1
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    pts.push([0.5 + a * Math.sign(c) * Math.abs(c) ** (2 / n), 0.5 + b * Math.sign(s) * Math.abs(s) ** (2 / n)]);
  }
  return [pts];
})();
/** A triangle the way somebody else draws it: turned well off upright. The
 *  rotation is FIXED, not sampled, because that is the whole point of the card.
 *  Proven on the real engine: embed() normalises size and position away but NOT
 *  rotation, so a triangle on its side is genuinely hard for a learner taught
 *  only on upright ones. This card is honest difficulty, not a trick. */
const TRIANGLE_SIDE: Doodle = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 3; i++) {
    const a = Math.PI * 0.62 + (i / 3) * Math.PI * 2;
    pts.push([0.5 + 0.36 * Math.cos(a), 0.5 + 0.36 * Math.sin(a)]);
  }
  return [pts];
})();

/** Outside both groups. A two-name learner still answers with one of its two
 *  names — which is what makes "Neither group" a judgment only a person makes. */
const CLOUD: Doodle = (() => {
  const arc = (cx: number, cy: number, r: number): [number, number][] =>
    Array.from({ length: 21 }, (_, i) => {
      const a = (i / 20) * Math.PI * 2;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as [number, number];
    });
  return [arc(0.36, 0.55, 0.13), arc(0.5, 0.46, 0.16), arc(0.64, 0.55, 0.13)];
})();

/** A six-year-old's hand: bigger tilt and wobble than the G3-5 packs. */
const KID_HAND = { rot: 0.25, scale: [0.7, 0.95] as [number, number], jitter: 0.03, shift: 0.05 };
/** The G1-2 shapes, for the module's tap puzzles (LessonInteractions) — the
 *  same vectors the packs use, so a card in a puzzle and a card on the bench
 *  are visibly the same kind of thing. */
export const DOODLE_SHAPES = { CIRCLE, TRIANGLE, OVAL, SCRIBBLE, KID_HAND } as const;
/** Turn a doodle about the centre (radians). */
const turn = (d: Doodle, a: number): Doodle => d.map((s) => s.map(([x, y]) => {
  const dx = x - 0.5, dy = y - 0.5;
  return [0.5 + dx * Math.cos(a) - dy * Math.sin(a), 0.5 + dx * Math.sin(a) + dy * Math.cos(a)] as [number, number];
}));
/** Lesson 6's sneaky card: a plain triangle, filed in the wrong tray. */
const SNEAKY_TRIANGLE: Doodle = vary(TRIANGLE, 86500, { ...KID_HAND, rot: 0.06, scale: [0.85, 0.9] });
/** Squash/stretch a doodle about the centre. */
const squash = (d: Doodle, sx: number, sy: number): Doodle => d.map((s) => s.map(([x, y]) => [0.5 + (x - 0.5) * sx, 0.5 + (y - 0.5) * sy] as [number, number]));
/** Lesson 3's test questions (lib/doodle/testQuestions.ts): the three
 *  differences that reach the AI. Shrink to a span of the pad, colour in with
 *  side-to-side strokes, or leave a gap by stopping the outline early. */
const shrinkTo = (d: Doodle, span: number, cx = 0.5, cy = 0.5): Doodle => {
  const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
  const k = span / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2;
  return d.map((s) => s.map(([x, y]) => [cx + (x - mx) * k, cy + (y - my) * k] as [number, number]));
};
const colourIn = (d: Doodle): Doodle => {
  const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  const lines: Doodle = [];
  for (let y = y0 + 0.03; y < y1 - 0.02; y += 0.05) {
    const t = Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
    lines.push([[cx - rx * t * 0.92, y], [cx + rx * t * 0.92, y]]);
  }
  return [...d, ...lines];
};
const withGap = (d: Doodle, keep: number): Doodle => d.map((s) => {
  const dense: [number, number][] = [];
  for (let i = 0; i < s.length - 1; i++) for (let t = 0; t < 6; t++) dense.push([s[i][0] + (s[i + 1][0] - s[i][0]) * t / 6, s[i][1] + (s[i + 1][1] - s[i][1]) * t / 6]);
  return dense.slice(0, Math.floor(dense.length * keep));
});
/** Lesson 7's delivery: half of a circle. Nobody can tell what it was meant
 *  to be, so the honest place for it is "too unclear, ask the maker". */
const HALF_SHAPE: Doodle = [CIRCLE[0].slice(0, 21)];
/** The raw robot strokes, for proofs that simulate a CHILD drawing one (a
 *  pen starts from the idea of a robot, not from an already-varied card). */
export const ROBOT_SHAPES = { boxy: ROBOT, roundHead: ROBOT_ALT } as const;

export type PackCard = {
  id: string;
  classId: string;
  doodle: Doodle;
  tag?: string;
  /** conveyor packs: the card authored to be misread, the one a spare replaces (belt.ts) */
  bait?: boolean;
  /** L6's census: which KIND of its class this card is ("boxy", "round head").
   *  A shape kind, never a size: embed() crops to the ink, so size is
   *  invisible to Hatch and a "tiny robots only" shelf would be no bias at all. */
  kind?: string;
};
export type Pack = {
  id: string;
  title: string;
  cards: PackCard[];
  /** conveyor packs only: stand-ins for the bait once the child's own cards
   *  have taught Hatch past it, each misread by the seed on its own (belt.ts) */
  spare?: PackCard[];
};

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

/** The three drop classes, by name — so a set-piece can ask for "the robot
 *  shapes" and get a compile error instead of a silent miss if it typos. */
type DropClass = "rocket" | "robot" | "donut";
const DROP_BY_ID = Object.fromEntries(DROP3.map((c) => [c.id, c])) as Record<DropClass, (typeof DROP3)[number]>;

/** The transform seed `dropCards` hands to card `i` of a class, so a set-piece
 *  card can be authored to land in the SAME place on the grid as a known TRAY
 *  card without re-deriving the arithmetic by hand. */
const dropSeed = (classId: DropClass, seedShift: number, i: number): number =>
  DROP_BY_ID[classId].seed + seedShift + i * 101;

// The per-lesson seed shifts. Named because the poison packs below reuse a
// tray card's shift on purpose; a magic 79100 three screens away from the tray
// it belongs to is how a set-piece quietly stops biting.
const L2_TRAY_SHIFT = 60000;
const L3_TRAY_SHIFT = 70000;
const L5_TRAY_SHIFT = 75000;

const L2_TRAY_CARDS = dropCards("l2tray", 3, L2_TRAY_SHIFT);
const L3_TRAY_CARDS = dropCards("l3tray", 4, L3_TRAY_SHIFT, 2);
const L5_TRAY_CARDS = dropCards("l5tray", 3, L5_TRAY_SHIFT);

/** A near-twin of a specific TRAY card: that card's own transform plus a
 *  whisper of jitter. Under k=1 the tray card's closest memory becomes this
 *  one, so filing it under the wrong class does provable, traceable harm. A
 *  mislabel dropped in at random mostly loses to the real examples and costs
 *  nothing at all, which is a debug step with no bug in it. (The L1 junk card
 *  and the L2/L5 poison cards are the same trick written out longhand.) */
const nearTwin = (card: PackCard, seed: number): Doodle =>
  vary(card.doodle, seed, { rot: 0, scale: [1, 1], jitter: 0.012, shift: 0.006 });

/** Named hands. How hard a card is to read is a property of WHOSE hand drew
 *  it, not of which class it belongs to, so belts and trays vary the hand and
 *  leave the shape honest. */
const HAND = {
  steady: { rot: 0.35, scale: [0.70, 0.95] as [number, number], jitter: 0.035, shift: 0.04 },
  tilted: { rot: 0.80, scale: [0.62, 0.90] as [number, number], jitter: 0.050, shift: 0.05 },
  hurried: { rot: 1.40, scale: [0.55, 0.82] as [number, number], jitter: 0.070, shift: 0.05 },
  wild: { rot: 2.20, scale: [0.48, 0.74] as [number, number], jitter: 0.090, shift: 0.06 },
};

/** The crew's steady hand (blip-l4-crew). Named because the L4 and L5 belt
 *  baits are drawn FROM one of those cards, and they must stay the same
 *  drawing the crew wall shows. */
const CREW_HAND = { rot: 0.30, scale: [0.70, 0.95] as [number, number], jitter: 0.050, shift: 0.04 };
/** l4crew-robot-2, exactly as the crew wall draws it (ci 1, i 1 below): the
 *  robot both L4's and L5's belts put in front of the child, small and
 *  upright, because a robot that size is a shape no crate ever showed Hatch. */
const L4_CREW_ROBOT_2: Doodle = vary(ROBOT, 90000 + 1 * 777 + 1 * 131, CREW_HAND);

type BeltSpec = [classId: DropClass, style: "base" | "alt", seed: number, hand: keyof typeof HAND] | PackCard;

/** Six cards for one conveyor shift, authored ONE AT A TIME. A belt is an
 *  exam, and every lesson's exam has to be able to fail: which card goes on
 *  it is chosen by what it separates (a good model from that lesson's own
 *  weak one, both scored in scripts/eval-trainer.ts), never by a formula.
 *  The formula belt L2-L5 shared scored 6/6 on every model in the module. */
const beltCards = (prefix: string, specs: BeltSpec[]): PackCard[] => {
  const seen: Record<string, number> = {};
  return specs.map((spec) => {
    if (!Array.isArray(spec)) {
      // a card written out by hand (a bait) still counts toward its class's ids
      seen[spec.classId] = (seen[spec.classId] ?? 0) + 1;
      return spec;
    }
    const [classId, style, seed, hand] = spec;
    const shape = DROP_BY_ID[classId];
    seen[classId] = (seen[classId] ?? 0) + 1;
    return {
      id: `${prefix}-${classId}-${seen[classId]}`,
      classId,
      doodle: vary(style === "alt" ? shape.alt : shape.base, seed, HAND[hand]),
    };
  });
};

/** The L3 buckets, fully stocked: eight of each class. */
const L3_FIXED_CARDS: PackCard[] = [
  ...styledCards("rocket", ROCKET, ROCKET_ALT, 3100, 8, 3, "l3"),
  ...styledCards("robot", ROBOT, ROBOT_ALT, 4100, 8, 3, "l3"),
  ...styledCards("donut", DONUT, DONUT_ALT, 5100, 8, 3, "l3"),
];

const CRATE_CARDS: PackCard[] = [
  ...styledCards("star", STAR, SPARKLE, 11, 8, 3, "crate"),
  ...styledCards("heart", HEART, BUBBLE_HEART, 500, 8, 3, "crate"),
];

/** The first look (L1 step 3's teaching beat, LessonInteractions.tsx): the four
 *  crate cards the child feeds a mini Hatch, and the pack of two cards it then
 *  meets for the first time. Both probes are read right by that four-card k=1
 *  model with a same-class nearest memory, asserted in eval-trainer, so the
 *  demo's answer is the engine's and never a script. */
export const L1_FIRST_LOOK = {
  fed: ["crate-star-1", "crate-heart-1", "crate-star-2", "crate-heart-2"],
  probes: "blip-l1-probe",
} as const;

// ── L6 · The Unfair Machine: equal counts, one KIND ───────────────────────
// The spec's first design was a COUNT skew (18 rockets / 6 robots). On this
// engine that bites nowhere: every step runs k=1, there is no vote to
// outnumber, and extra copies act only through coverage. So the unfairness
// lives where the engine demonstrably responds: WHICH kinds are on the shelf.
// Every set-piece below is proven in scripts/eval-trainer.ts (L6 section).
const L6_KIND_NAMES = {
  rocket: { base: "fins", alt: "boosters" },
  robot: { base: "boxy", alt: "round head" },
  donut: { base: "plain", alt: "sprinkles" },
} as const;
/** n cards of ONE kind of one class, each in its own seeded hand. */
const kindCards = (prefix: string, classId: DropClass, style: "base" | "alt", seed: number, n: number, hand?: keyof typeof HAND): PackCard[] =>
  Array.from({ length: n }, (_, i) => ({
    // The hand is part of the id: two batches of one kind in two hands (a
    // steady pair and a tilted pair) otherwise mint the SAME ids, and the
    // bench keys cards by id. Measured in the playthrough: an 8-card crate
    // rendered 12 phantom tiles and swallowed the taps.
    id: `${prefix}-${classId}-${style === "base" ? "a" : "b"}${hand ? `-${hand}` : ""}${i + 1}`,
    classId,
    kind: L6_KIND_NAMES[classId][style],
    doodle: vary(style === "alt" ? DROP_BY_ID[classId].alt : DROP_BY_ID[classId].base, seed + i * 97, hand ? HAND[hand] : undefined),
  }));
// Which one-kind shelves actually bite was MEASURED, not assumed (eval-trainer
// L6): round-headed-only robots → boxy robots read 0/6; boxy-only → round
// heads 3/6; fins-only rockets → boosters 4/6; donuts show no bias either way.
// So the lesson's shelf is the strongest one, and the hunt the next strongest.
/** The Drop Pack Hatch was built on: eight of each class, and every robot the
 *  round-headed kind. The counts are fine. Which kinds are not. */
const L6_DROP_CARDS: PackCard[] = [
  ...kindCards("l6drop", "rocket", "base", 600100, 4), ...kindCards("l6drop", "rocket", "alt", 600500, 4),
  ...kindCards("l6drop", "robot", "alt", 601100, 8),
  ...kindCards("l6drop", "donut", "base", 602100, 4), ...kindCards("l6drop", "donut", "alt", 602500, 4),
];
/** The crewmate's robots: the everyday boxy kind, which nobody put on the shelf. */
const L6_CREW_TRAY: PackCard[] = [...kindCards("l6crew", "robot", "base", 603100, 3, "steady"), ...kindCards("l6crew", "robot", "base", 603500, 3, "tilted")];
/** Robots to choose from: four more of the kind the shelf already has, four of
 *  the kind it is missing (in two hands, so they cover the tray's two hands).
 *  Only one of those choices moves the tray. */
const L6_CRATE_CARDS: PackCard[] = [
  ...kindCards("l6crate", "robot", "alt", 604100, 4),
  ...kindCards("l6crate", "robot", "base", 604500, 2, "steady"), ...kindCards("l6crate", "robot", "base", 604900, 2, "tilted"),
];
/** Bias hunt: a new shelf missing the OTHER robot kind, read before training. */
const L6_HUNT_CARDS: PackCard[] = [
  ...kindCards("l6hunt", "rocket", "base", 605100, 4), ...kindCards("l6hunt", "rocket", "alt", 605500, 4),
  ...kindCards("l6hunt", "robot", "base", 606100, 8),
  ...kindCards("l6hunt", "donut", "base", 607100, 4), ...kindCards("l6hunt", "donut", "alt", 607500, 4),
];
const L6_ROUND_TRAY: PackCard[] = [...kindCards("l6round", "robot", "alt", 608100, 3, "steady"), ...kindCards("l6round", "robot", "alt", 608500, 3, "tilted")];
const L6_HUNT_CRATE: PackCard[] = [
  ...kindCards("l6huntcrate", "robot", "base", 609100, 4),
  ...kindCards("l6huntcrate", "robot", "alt", 609500, 2, "steady"), ...kindCards("l6huntcrate", "robot", "alt", 609900, 2, "tilted"),
];
/** The kind NOBODY listed: a robot with a big round body and a small square
 *  head. The debug step's shelf holds both robot kinds the census knows about,
 *  so the census reads fair; only the tray's misses point at this one. */
const ROBOT_BODY: Doodle = [
  [[0.5, 0.02], [0.5, 0.10]],
  [[0.40, 0.10], [0.60, 0.10], [0.60, 0.26], [0.40, 0.26], [0.40, 0.10]],
  Array.from({ length: 23 }, (_, i) => { const t = (i / 22) * Math.PI * 2; return [0.5 + Math.cos(t) * 0.25, 0.54 + Math.sin(t) * 0.25] as [number, number]; }),
  [[0.40, 0.77], [0.38, 0.95]],
  [[0.60, 0.77], [0.62, 0.95]],
];
const bodyCards = (prefix: string, seed: number, n: number, hand?: keyof typeof HAND): PackCard[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `${prefix}-robot-c${i + 1}`,
    classId: "robot",
    kind: "round body",
    doodle: vary(ROBOT_BODY, seed + i * 97, hand ? HAND[hand] : undefined),
  }));
/** "The shelf looks fine": eight of each, and two kinds on every shelf. */
const L6_LOOKS_FINE_CARDS: PackCard[] = [
  ...kindCards("l6fine", "rocket", "base", 610100, 4), ...kindCards("l6fine", "rocket", "alt", 610500, 4),
  ...kindCards("l6fine", "robot", "base", 611100, 4), ...kindCards("l6fine", "robot", "alt", 611500, 4),
  ...kindCards("l6fine", "donut", "base", 612100, 4), ...kindCards("l6fine", "donut", "alt", 612500, 4),
];
/** Six new cards. Every miss is the same kind of robot. */
const L6_BODY_TRAY: PackCard[] = [
  ...bodyCards("l6bodytray-s", 622300, 2, "steady"), ...bodyCards("l6bodytray-t", 622500, 2, "tilted"),
  ...kindCards("l6bodytray", "rocket", "alt", 613900, 1, "steady"),
  ...kindCards("l6bodytray", "donut", "alt", 614100, 1, "steady"),
];
const L6_BODY_CRATE: PackCard[] = [
  ...bodyCards("l6bodycrate-s", 615100, 2, "steady"), ...bodyCards("l6bodycrate-t", 615500, 2, "tilted"),
  ...kindCards("l6bodycrate", "robot", "base", 615900, 2), ...kindCards("l6bodycrate", "robot", "alt", 616300, 2),
];
// ── L7 · Ghosts in Its Eyes: sure, and wrong ─────────────────────────────
// A ghost is not faked: every one below reads close or very close on the REAL
// engine (eval-trainer L7), because its strokes sit near a memory Hatch has.
const l7box = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
const l7ring = (cx: number, cy: number, r: number, n = 20): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 2; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r] as [number, number]; });
/** Things Hatch was never taught. The mailbox is THE ghost: a box on a box on
 *  a post, with a flag, drawn by the same hand that drew the shelf's robots. */
const JUNK_SHAPES: Record<string, Doodle> = {
  mailbox: [[[0.5, 0.04], [0.5, 0.14], [0.62, 0.10], [0.5, 0.14]], l7box(0.34, 0.16, 0.66, 0.42), l7box(0.30, 0.46, 0.70, 0.76), [[0.5, 0.76], [0.5, 0.94]]],
  presents: [[[0.44, 0.06], [0.5, 0.14], [0.56, 0.06]], l7box(0.34, 0.16, 0.66, 0.42), l7box(0.30, 0.46, 0.70, 0.76), [[0.5, 0.46], [0.5, 0.76]]],
  house: [[[0.2, 0.45], [0.5, 0.12], [0.8, 0.45]], l7box(0.26, 0.45, 0.74, 0.88), [[0.44, 0.88], [0.44, 0.66], [0.56, 0.66], [0.56, 0.88]]],
  fridge: [l7box(0.30, 0.10, 0.70, 0.84), [[0.30, 0.40], [0.70, 0.40]], [[0.62, 0.20], [0.62, 0.32]], [[0.62, 0.50], [0.62, 0.64]], [[0.38, 0.84], [0.38, 0.92]], [[0.62, 0.84], [0.62, 0.92]]],
  ball: [l7ring(0.5, 0.5, 0.34, 22), [[0.2, 0.4], [0.8, 0.4]], [[0.2, 0.62], [0.8, 0.62]]],
  tv: [l7box(0.18, 0.20, 0.82, 0.70), [[0.40, 0.20], [0.30, 0.06]], [[0.60, 0.20], [0.70, 0.06]], [[0.36, 0.70], [0.30, 0.86]], [[0.64, 0.70], [0.70, 0.86]]],
  chair: [l7box(0.34, 0.10, 0.66, 0.46), l7box(0.30, 0.46, 0.70, 0.56), [[0.32, 0.56], [0.32, 0.92]], [[0.68, 0.56], [0.68, 0.92]]],
  lamp: [[[0.34, 0.14], [0.66, 0.14], [0.76, 0.40], [0.24, 0.40], [0.34, 0.14]], [[0.5, 0.40], [0.5, 0.80]], l7box(0.30, 0.80, 0.70, 0.90)],
};
/** The one hand the ghost shares with a shelf robot (blip-l6-looks-fine's
 *  fourth boxy robot is kindCards seed 611100 + 3 * 97, default hand). */
const ROBOT_HAND_SEED = 611100 + 3 * 97;
/** A junk card. Its class is "else": in a three-class step Hatch can NEVER be
 *  right about it, which is the point; in the four-class steps it can. */
const junk = (id: string, kind: string, seed: number): PackCard => ({ id, classId: "else", kind, doodle: vary(JUNK_SHAPES[kind], seed) });
/** A real card, re-drawn from a Model v3 card in a steady hand. */
const redraw = (id: string, from: PackCard, seed: number): PackCard => ({ id, classId: from.classId, kind: from.kind, doodle: vary(from.doodle, seed, HAND.steady) });
const V3_CARDS = [...L6_LOOKS_FINE_CARDS, ...L6_BODY_CRATE.filter((c) => c.kind === "round body")];
const v3Of = (kind: string, n = 0) => V3_CARDS.filter((c) => c.kind === kind)[n];

/** Meet the ghost: four real cards Hatch reads right, a ball it reads
 *  "close" to a donut, and the mailbox it reads "very close" to a robot. */
const L7_GHOST_TRAY: PackCard[] = [
  redraw("l7ghost-rocket-1", v3Of("fins"), 780100),
  redraw("l7ghost-donut-1", v3Of("plain"), 780200),
  junk("l7ghost-else-1", "mailbox", ROBOT_HAND_SEED),
  redraw("l7ghost-robot-1", v3Of("round head"), 780300),
  junk("l7ghost-else-2", "ball", 720300),
  redraw("l7ghost-donut-2", v3Of("sprinkles"), 780400),
];
/** The Ghost Journal shift: four things Hatch was never taught, two it was. */
const L7_SHIFT: PackCard[] = [
  junk("l7shift-else-1", "house", 720100),
  redraw("l7shift-rocket-1", v3Of("boosters"), 781101),
  junk("l7shift-else-2", "fridge", 720200),
  junk("l7shift-else-3", "mailbox", 611100 + 2 * 97),
  redraw("l7shift-donut-1", v3Of("plain", 1), 781200),
  junk("l7shift-else-4", "ball", 781300),
];
/** Something Else, built from the KINDS that ghosted: two new drawings each. */
const L7_ELSE_CRATE: PackCard[] = ["house", "fridge", "ball", "tv", "presents", "chair"].flatMap((kind, k) =>
  [0, 1].map((i) => junk(`l7else-${kind}-${i + 1}`, kind, 750000 + k * 1000 + i * 131)));
/** The same six kinds, drawn again: what lands in Something Else now? */
const L7_BAIT_TRAY: PackCard[] = [
  junk("l7bait-else-1", "mailbox", ROBOT_HAND_SEED),
  junk("l7bait-else-2", "presents", 611100 + 1 * 97),
  junk("l7bait-else-3", "house", 720100),
  junk("l7bait-else-4", "fridge", 720200),
  junk("l7bait-else-5", "ball", 720300),
  junk("l7bait-else-6", "tv", 720400),
];
const L7_V4: PackCard[] = [...V3_CARDS, ...L7_ELSE_CRATE];
/** After the fix: two junk cards it now catches, three real ones it still
 *  gets right, and the mailbox in another robot's hand, still "robot". */
const L7_SURVIVOR_TRAY: PackCard[] = [
  junk("l7surv-else-1", "presents", 761000),
  redraw("l7surv-rocket-1", v3Of("fins", 1), 782100),
  junk("l7surv-else-2", "mailbox", 611100 + 3 * 97 + 1),
  redraw("l7surv-donut-1", v3Of("sprinkles", 1), 782200),
  junk("l7surv-else-3", "house", 762000),
  redraw("l7surv-robot-1", v3Of("round body"), 782300),
];
/** Too humble: three near-twins of the tray's robots filed under Something
 *  Else. Tagged, so the cleanup gate knows them; invisible to the child. */
const L7_ROBOT_TRAY: PackCard[] = [
  redraw("l7robots-robot-1", v3Of("boxy"), 783100),
  redraw("l7robots-robot-2", v3Of("round head"), 783200),
  redraw("l7robots-robot-3", v3Of("round body"), 783300),
  redraw("l7robots-rocket-1", v3Of("fins", 2), 783400),
  redraw("l7robots-donut-1", v3Of("plain", 2), 783500),
  redraw("l7robots-robot-4", v3Of("boxy", 1), 783600),
];
const L7_HUMBLE: PackCard[] = [
  ...L7_V4,
  ...[0, 1, 3].map((i, n) => ({ id: `l7humble-else-${n + 1}`, classId: "else", kind: "robot", tag: "mislabel", doodle: nearTwin(L7_ROBOT_TRAY[i], 7700 + n) })),
];

// ── L8 · The Ghost Map: every mistake on one grid ────────────────────────
// A 24-card tray, six of each true class, drawn in the crew's steady hand
// with every third card tilted. Measured on Model v4 (eval-trainer L8): the
// worst pair is robot -> rocket, the designed confusable pair, and four more
// boxy robots take it to zero while pushing a junk card toward robot, which
// is why the lesson re-grids after every repair.
const GRID_BASE = 856000;
const gridHand = (i: number): keyof typeof HAND => (i % 3 === 2 ? "tilted" : "steady");
const L7V4Of = (kind: string) => L7_V4.filter((c) => c.kind === kind);
const gridCard = (id: string, from: PackCard, seed: number, i: number): PackCard => ({ id, classId: from.classId, kind: from.kind, doodle: vary(from.doodle, seed, HAND[gridHand(i)]) });
const L8_GRID_TRAY: PackCard[] = [
  ...["fins", "boosters", "fins", "boosters", "fins", "boosters"].map((k, i) => gridCard(`l8grid-rocket-${i + 1}`, L7V4Of(k)[i % 4], GRID_BASE + i * 37, i)),
  ...["boxy", "round head", "round body", "boxy", "round head", "round body"].map((k, i) => gridCard(`l8grid-robot-${i + 1}`, L7V4Of(k)[i % 4], GRID_BASE + 300 + i * 37, i)),
  ...["plain", "sprinkles", "plain", "sprinkles", "plain", "sprinkles"].map((k, i) => gridCard(`l8grid-donut-${i + 1}`, L7V4Of(k)[i % 4], GRID_BASE + 600 + i * 37, i)),
  ...["house", "fridge", "ball", "tv", "presents", "chair"].map((k, i) => gridCard(`l8grid-else-${i + 1}`, L7V4Of(k)[1], GRID_BASE + 900 + i * 37, i)),
];
/** The repair crate: four boxy robots (the fix for the worst pair) and four
 *  donuts (a repair aimed at a row that was already fine). */
const L8_REPAIR_CRATE: PackCard[] = [
  ...[0, 1, 2, 3].map((i) => gridCard(`l8fix-robot-${i + 1}`, L7_V4.filter((c) => c.classId === "robot")[i], GRID_BASE + 5000 + i * 53, i)),
  ...[0, 1, 2, 3].map((i) => gridCard(`l8fix-donut-${i + 1}`, L7_V4.filter((c) => c.classId === "donut")[i], GRID_BASE + 7000 + i * 53, i)),
];
// ── L9 · Drop Day: the show ──────────────────────────────────────────────
// Measured on Model v4 (eval-trainer L9). Drop Day must work with nobody but
// the child in the room, so the visitors' drawings are built in.
const visitorCard = (id: string, kind: string, seed: number, hand: keyof typeof HAND): PackCard => {
  const src = L7_V4.find((c) => c.kind === kind) ?? { classId: "else", doodle: JUNK_SHAPES[kind] } as PackCard;
  return { id, classId: src.classId, kind, doodle: vary(src.doodle, seed, HAND[hand]) };
};
/** The sound check: eight steady cards a ready Hatch reads right (8/8). */
const L9_CHECK_TRAY: PackCard[] = [
  visitorCard("l9check-rocket-1", "fins", 900071, "steady"),
  visitorCard("l9check-rocket-2", "boosters", 900000, "steady"),
  visitorCard("l9check-robot-1", "boxy", 900142, "steady"),
  visitorCard("l9check-robot-2", "round head", 900142, "steady"),
  visitorCard("l9check-donut-1", "plain", 900071, "steady"),
  visitorCard("l9check-donut-2", "sprinkles", 900000, "steady"),
  visitorCard("l9check-else-1", "ball", 900071, "steady"),
  visitorCard("l9check-else-2", "presents", 900071, "steady"),
];
/** The visitors' belt: four drawings Hatch reads right, a tilted house it
 *  misreads, and a visitor's mailbox, the ghost, read "robot, close". */
const L9_VISITORS: PackCard[] = [
  visitorCard("l9visit-rocket-1", "boosters", 900000, "steady"),
  visitorCard("l9visit-robot-1", "round head", 900000, "steady"),
  { id: "l9visit-else-1", classId: "else", kind: "mailbox", doodle: vary(L7_BAIT_TRAY[0].doodle, 901000, HAND.steady), bait: true },
  visitorCard("l9visit-donut-1", "sprinkles", 900071, "steady"),
  visitorCard("l9visit-else-2", "house", 900000, "tilted"),
  visitorCard("l9visit-robot-2", "round body", 900000, "steady"),
];

/** The fair shift. Loaded with the kinds the one-kind shelf used to miss (boxy
 *  and round-bodied robots): Model v3 sorts five, the Drop-Pack model two. The
 *  sixth, a boxy robot drawn at a tilt, still reads rocket on v3, so a child
 *  who agrees with every call is caught. */
const L6_BELT: PackCard[] = [
  { id: "l6belt-rocket-1", classId: "rocket", kind: "boosters", doodle: vary(L6_DROP_CARDS[4].doodle, 650000, HAND.steady) },
  { id: "l6belt-robot-1", classId: "robot", kind: "boxy", doodle: vary(L6_CREW_TRAY[0].doodle, 650000, HAND.steady) },
  { id: "l6belt-robot-2", classId: "robot", kind: "round body", doodle: vary(vary(ROBOT_BODY, 613100, HAND.steady), 650000, HAND.steady) },
  { id: "l6belt-robot-3", classId: "robot", kind: "boxy", doodle: vary(L6_CREW_TRAY[0].doodle, 650000, HAND.tilted), bait: true },
  { id: "l6belt-donut-1", classId: "donut", kind: "sprinkles", doodle: vary(L6_DROP_CARDS[20].doodle, 650000, HAND.tilted) },
  { id: "l6belt-robot-4", classId: "robot", kind: "boxy", doodle: vary(L6_CREW_TRAY[0].doodle, 650131, HAND.tilted) },
];

// ── My Hatch slice · the Lab set-pieces (M7 L1-L3) ───────────────────────
export const hatchLabCard = (id: string, classId: DropClass, style: "base" | "alt", seed: number, hand: keyof typeof HAND = "steady", tag?: string): PackCard => ({
  id, classId, tag, kind: L6_KIND_NAMES[classId][style],
  doodle: vary(style === "alt" ? DROP_BY_ID[classId].alt : DROP_BY_ID[classId].base, seed, HAND[hand]),
});
/** L1 "Try and observe": Lab Hatch's four prepared cards, finned rockets and
 *  boxy robots only. */
const HATCH_L1_LAB: PackCard[] = [
  hatchLabCard("lab1-rocket-1", "rocket", "base", 940001),
  hatchLabCard("lab1-rocket-2", "rocket", "base", 940002),
  hatchLabCard("lab1-robot-1", "robot", "base", 940011),
  hatchLabCard("lab1-robot-2", "robot", "base", 940012),
];
/** The rocket Lab Hatch is asked about: strap-on boosters, a kind it holds no
 *  example of. */
const HATCH_L1_PROBE: PackCard[] = [hatchLabCard("lab1-probe", "rocket", "alt", 940102)];
/** The two cards the child may add (one): a boosters rocket, a round robot. */
const HATCH_L1_POOL: PackCard[] = [
  hatchLabCard("lab1-add-rocket", "rocket", "alt", 940201),
  hatchLabCard("lab1-add-robot", "robot", "alt", 940211),
];
/** L1 "Find and repair": a practice copy where one rocket card is named
 *  Robot (tag "mislabel"; classId is the truth). The check drawing is that
 *  card's near twin, so the wrong name provably travels to the answer. */
const HATCH_L1_FIX_MISLABEL = hatchLabCard("fix1-rocket-2", "rocket", "alt", 940302, "steady", "mislabel");
const HATCH_L1_FIX: PackCard[] = [
  hatchLabCard("fix1-rocket-1", "rocket", "base", 940301),
  HATCH_L1_FIX_MISLABEL,
  hatchLabCard("fix1-robot-1", "robot", "base", 940311),
  hatchLabCard("fix1-robot-2", "robot", "alt", 940312),
];
const HATCH_L1_FIX_CHECK: PackCard[] = [
  { id: "fix1-check", classId: "rocket", kind: "boosters", doodle: nearTwin(HATCH_L1_FIX_MISLABEL, 940320) },
  { ...hatchLabCard("fix1-control", "robot", "base", 940323), tag: "control" },
];
/** L2 "Try and observe": a mixed queue. Three clear cards and one that is
 *  too unclear to name (classId "unclear"). Order is deliberately not
 *  rocket, robot, donut. */
const HATCH_L2_QUEUE: PackCard[] = [
  hatchLabCard("queue2-robot", "robot", "base", 940401),
  hatchLabCard("queue2-donut", "donut", "base", 940402),
  { id: "queue2-unclear", classId: "unclear", kind: "scribble", doodle: vary(SCRIBBLE, 940403, HAND.steady) },
  hatchLabCard("queue2-rocket", "rocket", "base", 940404),
];
/** L2 "Find and repair": a practice shelf that claims "four different robot
 *  examples". dup-a and dup-b are the same drawing, pixel for pixel. */
const HATCH_L2_DUP_ROBOT = hatchLabCard("dup2-robot-a", "robot", "base", 940501);
const HATCH_L2_DUPES: PackCard[] = [
  hatchLabCard("dup2-rocket-1", "rocket", "base", 940511),
  hatchLabCard("dup2-rocket-2", "rocket", "alt", 940512),
  HATCH_L2_DUP_ROBOT,
  { ...HATCH_L2_DUP_ROBOT, id: "dup2-robot-b", tag: "duplicate" },
  hatchLabCard("dup2-robot-c", "robot", "alt", 940502),
  hatchLabCard("dup2-robot-d", "robot", "base", 940503, "tilted"),
  hatchLabCard("dup2-donut-1", "donut", "base", 940521),
  hatchLabCard("dup2-donut-2", "donut", "alt", 940522),
];
const HATCH_L2_DUP_CHECK: PackCard[] = [hatchLabCard("dup2-check", "robot", "base", 940530)];
/** L3 "Find and repair": the practice Hatch whose report hid its misses,
 *  and the six drawings it was tested on (two of each class). */
const HATCH_L3_PRACTICE: PackCard[] = [
  hatchLabCard("rep3-rocket-1", "rocket", "base", 940601),
  hatchLabCard("rep3-rocket-2", "rocket", "base", 940602),
  hatchLabCard("rep3-robot-1", "robot", "base", 940611),
  hatchLabCard("rep3-robot-2", "robot", "base", 940612),
  hatchLabCard("rep3-donut-1", "donut", "base", 940621),
  hatchLabCard("rep3-donut-2", "donut", "alt", 940622),
];
const HATCH_L3_PRACTICE_TRAY: PackCard[] = [
  hatchLabCard("rep3t-rocket-1", "rocket", "base", 940648),
  hatchLabCard("rep3t-rocket-2", "rocket", "alt", 940649),
  hatchLabCard("rep3t-robot-1", "robot", "base", 940650),
  hatchLabCard("rep3t-robot-2", "robot", "alt", 940651),
  hatchLabCard("rep3t-donut-1", "donut", "base", 940652),
  hatchLabCard("rep3t-donut-2", "donut", "alt", 940653),
];
/** L3's named fallback: a prepared test tray for a child who cannot draw
 *  six. Reported descriptively, never as a fresh test. */
const HATCH_L3_FALLBACK: PackCard[] = [
  hatchLabCard("tray3-rocket-1", "rocket", "base", 940701),
  hatchLabCard("tray3-rocket-2", "rocket", "alt", 940702),
  hatchLabCard("tray3-robot-1", "robot", "base", 940711),
  hatchLabCard("tray3-robot-2", "robot", "alt", 940712),
  hatchLabCard("tray3-donut-1", "donut", "base", 940721),
  hatchLabCard("tray3-donut-2", "donut", "alt", 940722),
];
/** L2 "My project": two crew suggestions for the child to review. One is a
 *  clear sprinkled donut, one is too unclear to name. Either may be kept or
 *  set aside; a kept one stays labelled as a crew card in My Hatch. */
const HATCH_L2_CREW: PackCard[] = [
  hatchLabCard("crew2-donut", "donut", "alt", 940801),
  { id: "crew2-unclear", classId: "unclear", kind: "scribble", doodle: vary(SCRIBBLE, 940802, HAND.tilted) },
];
/** L4 "Try and observe" fallback: the TOWN SET, three drawings by other
 *  hands in other styles. Prepared, so it is never called peer work and its
 *  report is descriptive. */
const HATCH_L4_TOWN: PackCard[] = [
  hatchLabCard("town4-rocket", "rocket", "alt", 941001, "hurried"),
  hatchLabCard("town4-robot", "robot", "alt", 941002, "hurried"),
  hatchLabCard("town4-donut", "donut", "alt", 941003, "hurried"),
];
/** L4 "My project" fallback for the separate fresh check: a second town set,
 *  different drawings, never shown before that step. */
const HATCH_L4_TOWN_FRESH: PackCard[] = [
  hatchLabCard("town4f-rocket", "rocket", "alt", 941011, "tilted"),
  hatchLabCard("town4f-robot", "robot", "alt", 941012, "tilted"),
  hatchLabCard("town4f-donut", "donut", "alt", 941013, "tilted"),
];
/** L4 "Find and repair": a practice Hatch taught on one artist's style. */
const HATCH_L4_PRACTICE: PackCard[] = [
  hatchLabCard("prac4-rocket-1", "rocket", "base", 941101),
  hatchLabCard("prac4-rocket-2", "rocket", "base", 941102),
  hatchLabCard("prac4-robot-1", "robot", "base", 941111),
  hatchLabCard("prac4-robot-2", "robot", "base", 941112),
  hatchLabCard("prac4-donut-1", "donut", "base", 941121),
  hatchLabCard("prac4-donut-2", "donut", "base", 941122),
];
/** The practice report's "new artist" tray. new4-robot is NOT new: it is a
 *  crop of practice teaching card prac4-robot-1 (tag "leaked:<id>"), so it
 *  matches because Hatch has, in effect, already seen it. */
const HATCH_L4_CLAIM: PackCard[] = [
  hatchLabCard("new4-rocket", "rocket", "alt", 941201, "tilted"),
  { id: "new4-robot", classId: "robot", kind: "boxy", tag: "leaked:prac4-robot-1", doodle: nearTwin(HATCH_L4_PRACTICE[2], 941202) },
  hatchLabCard("new4-donut", "donut", "alt", 941203, "tilted"),
];
/** An independent robot by the same new artist (tilted hand). The practice
 *  Hatch misreads it, so swapping out the leaked card shows the leak had
 *  inflated the score (2 of 3 -> 1 of 3, proven in eval-trainer). */
const HATCH_L4_REPLACE: PackCard[] = [hatchLabCard("rep4-robot", "robot", "alt", 941315, "tilted")];
/** L5 "Find and repair": a practice copy with ONE unrelated scribble filed
 *  under Robot (tag "junk"). The affected test is a hurried rocket whose
 *  closest example is the junk, so it reads Robot; with the junk taken out it
 *  reads Rocket. The control robot is right both ways (eval-trainer). */
const HATCH_L5_FAULT: PackCard[] = [
  hatchLabCard("p5-rocket-1", "rocket", "base", 942001), hatchLabCard("p5-rocket-2", "rocket", "alt", 942002),
  hatchLabCard("p5-robot-1", "robot", "base", 942011), hatchLabCard("p5-robot-2", "robot", "alt", 942012),
  hatchLabCard("p5-donut-1", "donut", "base", 942021), hatchLabCard("p5-donut-2", "donut", "alt", 942022),
  { id: "p5-junk", classId: "robot", tag: "junk", doodle: vary(SCRIBBLE, 942100, HAND.hurried) },
];
const HATCH_L5_FAULT_CHECK: PackCard[] = [
  { ...hatchLabCard("p5-check", "rocket", "base", 942252, "hurried"), tag: "affected" },
  { ...hatchLabCard("p5-control", "robot", "base", 942261), tag: "control" },
];
/** L5's fallback fixed test for the sabotage copy, for a child with no saved
 *  L3 test set on this device: prepared, named as such. */
const HATCH_L5_FIXED: PackCard[] = [
  hatchLabCard("fix5-rocket-1", "rocket", "base", 942301), hatchLabCard("fix5-rocket-2", "rocket", "alt", 942302),
  hatchLabCard("fix5-robot-1", "robot", "base", 942311), hatchLabCard("fix5-robot-2", "robot", "alt", 942312),
  hatchLabCard("fix5-donut-1", "donut", "base", 942321), hatchLabCard("fix5-donut-2", "donut", "alt", 942322),
];
/** L6 "Try and observe": a practice Hatch whose robots are ALL round, tested
 *  on four boxy and four round robots (equal groups). Boxy 2 of 4, round
 *  4 of 4 (eval-trainer). kind "boxy" / "round head" is the style group. */
const HATCH_L6_CASE: PackCard[] = [
  hatchLabCard("p6-rocket-1", "rocket", "base", 943001), hatchLabCard("p6-rocket-2", "rocket", "alt", 943002),
  hatchLabCard("p6-robot-1", "robot", "alt", 943011), hatchLabCard("p6-robot-2", "robot", "alt", 943012), hatchLabCard("p6-robot-3", "robot", "alt", 943013),
  hatchLabCard("p6-donut-1", "donut", "base", 943021), hatchLabCard("p6-donut-2", "donut", "alt", 943022),
];
const HATCH_L6_CASE_TESTS: PackCard[] = [
  ...[943100, 943101, 943102, 943103].map((s, i) => hatchLabCard(`c6-boxy-${i + 1}`, "robot", "base", s, "tilted")),
  ...[943105, 943107, 943108, 943109].map((s, i) => hatchLabCard(`c6-round-${i + 1}`, "robot", "alt", s, "tilted")),
];
/** L6 "My project": a named, style-labelled tray for auditing My Hatch, three
 *  of Juno's boxy robots and three of Vik's round robots. Outcomes depend on
 *  the child's own Hatch, so nothing about them is authored. */
const HATCH_L6_AUDIT: PackCard[] = [
  ...[943601, 943602, 943603].map((s, i) => hatchLabCard(`a6-boxy-${i + 1}`, "robot", "base", s, "tilted")),
  ...[943611, 943612, 943613].map((s, i) => hatchLabCard(`a6-round-${i + 1}`, "robot", "alt", s, "tilted")),
];
/** L6 "Find and repair": a practice dashboard. Its Hatch's robots are all
 *  boxy. The shown results hide the tested counts: boxy 2 of 2, round 2 of 4.
 *  The equal-group recheck: boxy 4 of 4, round 2 of 4 (eval-trainer). */
const HATCH_L6_DASH: PackCard[] = [
  hatchLabCard("d6-rocket-1", "rocket", "base", 943301), hatchLabCard("d6-rocket-2", "rocket", "alt", 943302),
  hatchLabCard("d6-robot-1", "robot", "base", 943311), hatchLabCard("d6-robot-2", "robot", "base", 943312), hatchLabCard("d6-robot-3", "robot", "base", 943313),
  hatchLabCard("d6-donut-1", "donut", "base", 943321), hatchLabCard("d6-donut-2", "donut", "alt", 943322),
];
const HATCH_L6_DASH_SHOWN: PackCard[] = [
  ...[943400, 943401].map((s, i) => hatchLabCard(`s6-boxy-${i + 1}`, "robot", "base", s, "tilted")),
  ...[943400, 943403, 943401, 943402].map((s, i) => hatchLabCard(`s6-round-${i + 1}`, "robot", "alt", s, "tilted")),
];
const HATCH_L6_DASH_FRESH: PackCard[] = [
  ...[943402, 943403, 943404, 943405].map((s, i) => hatchLabCard(`f6-boxy-${i + 1}`, "robot", "base", s, "tilted")),
  ...[943405, 943408, 943404, 943406].map((s, i) => hatchLabCard(`f6-round-${i + 1}`, "robot", "alt", s, "tilted")),
];
// ── Batch 4 · L7 Ghosts in Its Eyes, L8 The Ghost Map ─────────────────────
/** My Hatch's mailbox (2026-10-13). The legacy one above is the robot with a
 *  flag for an antenna and a post for legs; on the L7 belt, at 52 px, a child
 *  could not tell it from the robot beside it. This one keeps the robot-like
 *  MASS that makes the real engine read it "Robot, close" (the lesson's whole
 *  point), and adds what makes it a mailbox to a child: a letter slot and a
 *  post that stands on a foot. Probed on the engine: every recognisable
 *  mailbox (arched, single box, side flag) reads Donut, so the ghost needs
 *  this mass; the robot it sits beside gets arms and eyes instead (below). */
const MAILBOX_HATCH: Doodle = [
  [[0.5, 0.04], [0.5, 0.14], [0.62, 0.10], [0.5, 0.14]],
  l7box(0.34, 0.16, 0.66, 0.42), [[0.42, 0.26], [0.58, 0.26]],
  l7box(0.30, 0.46, 0.70, 0.76),
  [[0.5, 0.76], [0.5, 0.94]], [[0.40, 0.94], [0.60, 0.94]],
];
const HATCH_JUNK_SHAPES: Record<string, Doodle> = { ...JUNK_SHAPES, mailbox: MAILBOX_HATCH };
/** An outside object (intended name "else") drawn in a hand. */
const hatchJunk = (id: string, kind: string, seed: number, hand: keyof typeof HAND = "steady", tag?: string): PackCard => ({
  id, classId: "else", kind, tag, doodle: vary(HATCH_JUNK_SHAPES[kind], seed, HAND[hand]),
});
/** The L7 belt's robot, drawn unmistakably a robot (two eyes, two arms) so a
 *  child can tell it from the mailbox two cards away without any label. The
 *  engine still names it Robot, and the mailbox still reads CLOSER (eval). */
const ROBOT_ARMED: Doodle = [
  ...DROP_BY_ID.robot.base,
  [[0.43, 0.27], [0.43, 0.30]], [[0.57, 0.27], [0.57, 0.30]],
  [[0.30, 0.52], [0.16, 0.64]], [[0.70, 0.52], [0.84, 0.64]],
];
const hatchArmedRobot = (id: string, seed: number): PackCard => ({ id, classId: "robot", kind: L6_KIND_NAMES.robot.base, doodle: vary(ROBOT_ARMED, seed, HAND.steady) });
/** L7 "Try and observe": the three-class Lab Hatch, two of each class. */
const HATCH_L7_LAB: PackCard[] = [
  hatchLabCard("lab7-rocket-1", "rocket", "base", 944001), hatchLabCard("lab7-rocket-2", "rocket", "alt", 944002),
  hatchLabCard("lab7-robot-1", "robot", "base", 944011), hatchLabCard("lab7-robot-2", "robot", "alt", 944012),
  hatchLabCard("lab7-donut-1", "donut", "base", 944021), hatchLabCard("lab7-donut-2", "donut", "alt", 944022),
];
/** Six cards for Lab Hatch: three it was taught kinds of, a mailbox and a ball
 *  it was never taught, and a scribble nobody can name (tag "unclear"). The
 *  mailbox reads close to a robot (eval-trainer): close, and wrong. */
const HATCH_L7_GHOSTS: PackCard[] = [
  hatchLabCard("g7-rocket", "rocket", "base", 944101),
  hatchJunk("g7-mailbox", "mailbox", 944102),
  hatchLabCard("g7-donut", "donut", "alt", 944103),
  hatchJunk("g7-ball", "ball", 944104),
  hatchArmedRobot("g7-robot", 944105),
  { id: "g7-scribble", classId: "else", kind: "scribble", tag: "unclear", doodle: vary(SCRIBBLE, 944106, HAND.hurried) },
];
/** L7 "Find and repair": a four-class practice copy where three clear robots
 *  were filed under Something Else (tag "misfiled"). The robot recheck reads
 *  Something Else before the repair and Robot after (eval-trainer). */
const HATCH_L7_ELSE_PRACTICE: PackCard[] = [
  hatchLabCard("e7-rocket-1", "rocket", "base", 944201), hatchLabCard("e7-rocket-2", "rocket", "alt", 944202),
  hatchLabCard("e7-robot-1", "robot", "alt", 944211),
  hatchLabCard("e7-donut-1", "donut", "base", 944221), hatchLabCard("e7-donut-2", "donut", "alt", 944222),
  hatchJunk("e7-else-house", "house", 944231), hatchJunk("e7-else-fridge", "fridge", 944232),
  hatchJunk("e7-else-tv", "tv", 944233), hatchJunk("e7-else-chair", "chair", 944234),
  { ...hatchLabCard("e7-misfiled-1", "robot", "base", 944241), classId: "else", tag: "misfiled" },
  { ...hatchLabCard("e7-misfiled-2", "robot", "base", 944242), classId: "else", tag: "misfiled" },
  { ...hatchLabCard("e7-misfiled-3", "robot", "base", 944243), classId: "else", tag: "misfiled" },
];
const HATCH_L7_ELSE_CHECK: PackCard[] = [
  hatchLabCard("ec7-robot", "robot", "base", 944251),
  hatchJunk("ec7-presents", "presents", 944252),
];
/** L7 "My project": the visitor-objects tray for My Hatch (three things it
 *  was never taught, one robot), and four clearly labelled Something Else
 *  examples the child may teach. Outcomes depend on the child's Hatch. */
const HATCH_L7_VISITORS: PackCard[] = [
  hatchJunk("v7-mailbox", "mailbox", 944301, "tilted"),
  hatchJunk("v7-ball", "ball", 944302),
  hatchJunk("v7-house", "house", 944303),
  hatchLabCard("v7-robot", "robot", "base", 944304, "tilted"),
];
const HATCH_L7_ELSE_CRATE: PackCard[] = [
  hatchJunk("x7-fridge", "fridge", 944401), hatchJunk("x7-tv", "tv", 944402),
  hatchJunk("x7-presents", "presents", 944403), hatchJunk("x7-chair", "chair", 944404),
];
/** L8: the named Ghost Map tray, a separately reserved fresh tray of the same
 *  make-up, and a repair crate (two prepared examples per class). */
const mapTray = (pre: string, base: number): PackCard[] => [
  hatchLabCard(`${pre}-rocket-1`, "rocket", "base", base + 1, "tilted"), hatchLabCard(`${pre}-rocket-2`, "rocket", "alt", base + 2),
  hatchLabCard(`${pre}-robot-1`, "robot", "base", base + 11, "tilted"), hatchLabCard(`${pre}-robot-2`, "robot", "alt", base + 12),
  hatchLabCard(`${pre}-donut-1`, "donut", "base", base + 21), hatchLabCard(`${pre}-donut-2`, "donut", "alt", base + 22, "tilted"),
  hatchJunk(`${pre}-mailbox`, "mailbox", base + 31), hatchJunk(`${pre}-ball`, "ball", base + 32), hatchJunk(`${pre}-house`, "house", base + 33),
];
const HATCH_L8_MAP = mapTray("m8", 945000);
const HATCH_L8_FRESH = mapTray("f8", 945500);
const HATCH_L8_CRATE: PackCard[] = [
  hatchLabCard("k8-rocket-1", "rocket", "alt", 945901, "tilted"), hatchLabCard("k8-rocket-2", "rocket", "base", 945902, "tilted"),
  hatchLabCard("k8-robot-1", "robot", "base", 945911, "tilted"), hatchLabCard("k8-robot-2", "robot", "alt", 945912, "tilted"),
  hatchLabCard("k8-donut-1", "donut", "base", 945921, "tilted"), hatchLabCard("k8-donut-2", "donut", "alt", 945922, "tilted"),
  hatchJunk("k8-else-1", "fridge", 945931), hatchJunk("k8-else-2", "tv", 945932),
];
/** L9 Drop Day: a labelled visitor-PRACTICE set (one of each, for a child on
 *  their own), the separately reserved exhibit tray (same make-up as the L8
 *  trays, independent drawings), and repair examples (two per name). The stale
 *  exhibit reuses hatch-l7-lab (version 2) and hatch-l7-lab + hatch-l7-else-crate
 *  (version 3, four names) on hatch-l8-map: 5 of 9 against 4 of 9 (eval-trainer). */
const HATCH_L9_VISITORS: PackCard[] = [
  hatchLabCard("vp9-rocket", "rocket", "alt", 946001, "hurried"),
  hatchLabCard("vp9-robot", "robot", "base", 946011, "hurried"),
  hatchLabCard("vp9-donut", "donut", "alt", 946021, "hurried"),
];
const HATCH_L9_CHECK = mapTray("x9", 946100);
const HATCH_L9_CRATE: PackCard[] = [
  hatchLabCard("k9-rocket-1", "rocket", "base", 946901, "hurried"), hatchLabCard("k9-rocket-2", "rocket", "alt", 946902, "hurried"),
  hatchLabCard("k9-robot-1", "robot", "base", 946911, "hurried"), hatchLabCard("k9-robot-2", "robot", "alt", 946912, "hurried"),
  hatchLabCard("k9-donut-1", "donut", "base", 946921, "hurried"), hatchLabCard("k9-donut-2", "donut", "alt", 946922, "hurried"),
  hatchJunk("k9-else-1", "lamp", 946931), hatchJunk("k9-else-2", "presents", 946932),
];
const HATCH_LAB_PACKS: Record<string, Pack> = {
  "hatch-l9-visitors": { id: "hatch-l9-visitors", title: "Visitor practice drawings", cards: HATCH_L9_VISITORS },
  "hatch-l9-check": { id: "hatch-l9-check", title: "Exhibit tray", cards: HATCH_L9_CHECK },
  "hatch-l9-crate": { id: "hatch-l9-crate", title: "Change examples", cards: HATCH_L9_CRATE },
  "hatch-l7-lab": { id: "hatch-l7-lab", title: "Lab Hatch's cards", cards: HATCH_L7_LAB },
  "hatch-l7-ghosts": { id: "hatch-l7-ghosts", title: "Cards on the belt", cards: HATCH_L7_GHOSTS },
  "hatch-l7-else-practice": { id: "hatch-l7-else-practice", title: "Practice copy", cards: HATCH_L7_ELSE_PRACTICE },
  "hatch-l7-else-check": { id: "hatch-l7-else-check", title: "Recheck drawings", cards: HATCH_L7_ELSE_CHECK },
  "hatch-l7-visitors": { id: "hatch-l7-visitors", title: "Visitor objects", cards: HATCH_L7_VISITORS },
  "hatch-l7-else-crate": { id: "hatch-l7-else-crate", title: "Something Else examples", cards: HATCH_L7_ELSE_CRATE },
  "hatch-l8-map": { id: "hatch-l8-map", title: "Ghost Map tray", cards: HATCH_L8_MAP },
  "hatch-l8-fresh": { id: "hatch-l8-fresh", title: "Fresh tray", cards: HATCH_L8_FRESH },
  "hatch-l8-crate": { id: "hatch-l8-crate", title: "Repair examples", cards: HATCH_L8_CRATE },
  "hatch-l6-case": { id: "hatch-l6-case", title: "Practice Hatch", cards: HATCH_L6_CASE },
  "hatch-l6-case-tests": { id: "hatch-l6-case-tests", title: "Equal style groups", cards: HATCH_L6_CASE_TESTS },
  "hatch-l6-audit": { id: "hatch-l6-audit", title: "Style tray", cards: HATCH_L6_AUDIT },
  "hatch-l6-dash": { id: "hatch-l6-dash", title: "Practice Hatch", cards: HATCH_L6_DASH },
  "hatch-l6-dash-shown": { id: "hatch-l6-dash-shown", title: "Dashboard results", cards: HATCH_L6_DASH_SHOWN },
  "hatch-l6-dash-fresh": { id: "hatch-l6-dash-fresh", title: "Equal recheck", cards: HATCH_L6_DASH_FRESH },
  "hatch-l5-fault": { id: "hatch-l5-fault", title: "Practice copy", cards: HATCH_L5_FAULT },
  "hatch-l5-fault-check": { id: "hatch-l5-fault-check", title: "Check drawings", cards: HATCH_L5_FAULT_CHECK },
  "hatch-l5-fixed": { id: "hatch-l5-fixed", title: "Prepared fixed test", cards: HATCH_L5_FIXED },
  "hatch-l4-town": { id: "hatch-l4-town", title: "The town set", cards: HATCH_L4_TOWN },
  "hatch-l4-town-fresh": { id: "hatch-l4-town-fresh", title: "A second town set", cards: HATCH_L4_TOWN_FRESH },
  "hatch-l4-practice": { id: "hatch-l4-practice", title: "Practice Hatch", cards: HATCH_L4_PRACTICE },
  "hatch-l4-claim": { id: "hatch-l4-claim", title: "The new-artist report", cards: HATCH_L4_CLAIM },
  "hatch-l4-replace": { id: "hatch-l4-replace", title: "An independent card", cards: HATCH_L4_REPLACE },
  "hatch-l2-crew": { id: "hatch-l2-crew", title: "Crew suggestions", cards: HATCH_L2_CREW },
  "hatch-l1-lab": { id: "hatch-l1-lab", title: "Lab Hatch's cards", cards: HATCH_L1_LAB },
  "hatch-l1-probe": { id: "hatch-l1-probe", title: "A card for Lab Hatch", cards: HATCH_L1_PROBE },
  "hatch-l1-pool": { id: "hatch-l1-pool", title: "Cards you may add", cards: HATCH_L1_POOL },
  "hatch-l1-fix": { id: "hatch-l1-fix", title: "Practice copy", cards: HATCH_L1_FIX },
  "hatch-l1-fix-check": { id: "hatch-l1-fix-check", title: "Check drawings", cards: HATCH_L1_FIX_CHECK },
  "hatch-l2-queue": { id: "hatch-l2-queue", title: "Lab queue", cards: HATCH_L2_QUEUE },
  "hatch-l2-dupes": { id: "hatch-l2-dupes", title: "Practice shelf", cards: HATCH_L2_DUPES },
  "hatch-l2-dup-check": { id: "hatch-l2-dup-check", title: "Check drawing", cards: HATCH_L2_DUP_CHECK },
  "hatch-l3-practice": { id: "hatch-l3-practice", title: "Practice Hatch", cards: HATCH_L3_PRACTICE },
  "hatch-l3-practice-tray": { id: "hatch-l3-practice-tray", title: "Practice test", cards: HATCH_L3_PRACTICE_TRAY },
  "hatch-l3-fallback": { id: "hatch-l3-fallback", title: "Prepared test tray", cards: HATCH_L3_FALLBACK },
};

export const PACKS: Record<string, Pack> = {
  "blip-l1-crate": {
    id: "blip-l1-crate",
    title: "Starter cards from the crate",
    cards: CRATE_CARDS,
  },
  "blip-l1-probe": {
    id: "blip-l1-probe",
    title: "Two cards it has never seen",
    cards: [
      // A star with a tail, then a heart drawn small and tilted: plainly what
      // they are, and plainly not one of the four plain cards just fed. The
      // first build probed with a plain star, and "a card it has NEVER seen"
      // looked exactly like a card it had.
      { id: "probe-star", classId: "star", doodle: vary(SHOOTING_STAR, 7222, { rot: 0.5, scale: [0.78, 0.95], jitter: 0.015, shift: 0.12 }) },
      { id: "probe-heart", classId: "heart", doodle: vary(HEART, 7544, { rot: 1.2, scale: [0.5, 0.62], jitter: 0.015, shift: 0.1 }) },
    ],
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
      // THE ONE HATCH GETS WRONG. A shift the model aces is a shift the child
      // can pass by agreeing with everything, so every belt carries a card the
      // authored seed misreads, proven in eval-trainer. It has to be a card a
      // child can READ, or they are asked to judge a shape they cannot classify
      // either, which is what the scribble that used to sit here did. A
      // shooting star is the most-drawn star there is, and its tail is ink no
      // crate star carries: the seed misreads it, and so does every carried set
      // eval-trainer sweeps, because the geometry does the work rather than
      // the jitter (0.015, a steady hand).
      { id: "belt-star-3", classId: "star", doodle: vary(SHOOTING_STAR, 308561, { rot: 0.5, scale: [0.78, 0.95], jitter: 0.015, shift: 0.12 }), bait: true },
      { id: "belt-heart-1", classId: "heart", doodle: vary(HEART, 21000) },
      { id: "belt-heart-2", classId: "heart", doodle: vary(BUBBLE_HEART, 21100) },
      { id: "belt-heart-3", classId: "heart", doodle: vary(HEART, 21200) },
    ],
    // A child is asked to draw stars, and some will draw this one; then the
    // bait reads right and the shift has nothing to catch. These stand in, one
    // at a time (belt.ts), in geometry the bait does not use: small and
    // tilted, which the crate never showed it. Each is misread by the seed on
    // its own, asserted in eval-trainer.
    spare: [
      { id: "belt-spare-heart-1", classId: "heart", doodle: vary(HEART, 316796, { rot: 1.2, scale: [0.58, 0.70], jitter: 0.015, shift: 0.12 }) },
      { id: "belt-spare-heart-2", classId: "heart", doodle: vary(HEART, 308864, { rot: 1.2, scale: [0.44, 0.52], jitter: 0.015, shift: 0.02 }) },
      { id: "belt-spare-star-1", classId: "star", doodle: vary(SHOOTING_STAR, 316484, { rot: 0.5, scale: [0.78, 0.95], jitter: 0.015, shift: 0.22 }) },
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
    cards: L2_TRAY_CARDS,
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

  /** L2's shift. Six cards, each one picked for what it separates: a full
   *  three-bucket Blip gets 5 (it loses a robot, which is the pair L2 spends
   *  the lesson on), the one-example-per-class Blip the child started with
   *  gets 2 — the two donuts, the class one example is enough for. Measured
   *  in scripts/eval-trainer.ts; a roundMin between the two is a real gate. */
  "blip-l2-conveyor": {
    id: "blip-l2-conveyor",
    title: "First shift on the drop",
    cards: beltCards("l2belt", [
      ["rocket", "base", 210591, "steady"],
      ["rocket", "alt", 210795, "steady"],
      ["robot", "base", 211210, "steady"],
      ["robot", "alt", 212399, "tilted"],
      ["donut", "base", 212026, "steady"],
      ["donut", "alt", 212033, "steady"],
    ]),
  },

  /* ── L3 · Train It, Test It — a bigger tray to score out of ────────────── */
  /** Twelve cards, and every class shows BOTH of its styles (altEvery 2, not
   *  the usual 3). A tray drawn all one way can be aced by a model that has
   *  seen one drawing, which leaves L3 with no climb to show — the whole
   *  lesson is watching a score move. */
  "blip-l3-tray": {
    id: "blip-l3-tray",
    title: "The 12-card tray",
    cards: L3_TRAY_CARDS,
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
    cards: L3_FIXED_CARDS,
  },
  /** L3's crate: a FRESH box, deliberately sharing no card with the buckets
   *  the lesson seeds. L3 used to hand the child blip-l2-crate on top of
   *  blip-l3-thin, and 17 of those 30 cards were pixel-identical to cards
   *  already in the buckets (both packs derive from DROP3 at seedShift 0), so
   *  "feed the failing class" was partly the child watching photocopies do
   *  nothing. Proven distinct in scripts/eval-trainer.ts. */
  "blip-l3-crate": {
    id: "blip-l3-crate",
    title: "A fresh box from the drop",
    cards: dropCards("l3crate", 10, 30000),
  },
  /** L3's own debug set: the buckets are FULL — eight of everything — and the
   *  score is still stuck, because one robot is filed under rockets. This is
   *  not L2's pack: L2's bug lives in a half-built set of buckets and is
   *  found by asking which class is thin. Here nothing is thin, feeding more
   *  robots changes nothing at all (measured: the tray sits on the same
   *  number with the whole crate added), and the only move left is to look at
   *  what is IN the bucket. Same tag, a different question. */
  "blip-l3-stuck": {
    id: "blip-l3-stuck",
    title: "Full buckets, stuck score",
    cards: [
      ...L3_FIXED_CARDS,
      // a twin of tray card l3tray-robot-2, filed under rockets
      { id: "l3-mislabel-1", classId: "rocket", doodle: nearTwin(L3_TRAY_CARDS[5], 7), tag: "mislabel" },
    ],
  },
  /** L3's shift. The lesson is a score MOVING, so the belt has to be able to
   *  tell the two ends of that move apart: the topped-up Blip sorts all six,
   *  the thin-robot-bucket Blip it started with loses both robots and sorts
   *  four. Nothing else moves — the belt separates on exactly the class L3
   *  taught the child to fix. */
  "blip-l3-conveyor": {
    id: "blip-l3-conveyor",
    title: "The shift",
    cards: beltCards("l3belt", [
      // the card this lesson's own model misreads — see the note on L1's belt.
      // A wild ROCKET, not a robot: it must be a class the thin-robot model also
      // gets right, or swapping it in closes the good-vs-weak gap this belt exists to show.
      ["rocket", "base", 220033, "wild"],
      ["rocket", "alt", 220007, "steady"],
      ["robot", "base", 231210, "steady"],
      ["robot", "alt", 221020, "steady"],
      ["donut", "base", 222026, "steady"],
      ["donut", "alt", 222033, "steady"],
    ]),
  },

  /* ── L4 · The New-Eyes Test — someone else's handwriting ───────────────── */
  /** The Crew Pack: the same three classes drawn in styles the child has
   *  never fed in — rotated, resized, drawn with the OTHER style as the
   *  default. This is what "new eyes" means, and it must be authored, because
   *  a tray made of their own variants is not a new-eyes test at all. */
  "blip-l4-crew": {
    id: "blip-l4-crew",
    title: "The crew's drawings",
    // Three hands, on purpose. The first draft gave all twelve cards one
    // heavy transform, and the projection wall came out unreadable: NINE of
    // twelve read "not close" and the lowest two sat 0.066 apart, so "tap the
    // one it was least sure about" was a one-in-nine guess that also cost the
    // third star. L1's tray is the shape to copy — one card clearly lowest,
    // and the rest comfortably above it.
    //   · CREW HAND — nine cards, drawn steadily but not the child's way.
    //   · TWO BOUNDARY CARDS (rocket 3, robot 3) — honest drawings, a rocket
    //     with landing legs and a robot in a pointed hat. Measured: the
    //     cone-headed robot is read as a ROCKET and read "close" while it is
    //     wrong, which is the drop the lesson is about and the reason it does
    //     not steal the bottom of the wall. The legged rocket is read
    //     correctly; it stays because a crew that draws only what the bench
    //     already mishandles is not a crew, it is a trap.
    //   · THE WOBBLIEST HAND (rocket 4) — small, steeply tilted. The Blip
    //     gets it RIGHT and is barely sure, so a child cannot find it by
    //     hunting for a red cross; the bars are the only route. Measured on
    //     the full-crate model: 0.320 against 0.684 for the next lowest, a
    //     gap of 0.363 where L1's is 0.163.
    cards: DROP3.flatMap((c, ci) =>
      Array.from({ length: 4 }, (_, i) => {
        const n = ci * 4 + i;
        const doodle =
          ci === 0 && i === 2 ? vary(ROCKET_LEGGED, 501137, { rot: 0.30, scale: [0.72, 0.96], jitter: 0.035, shift: 0.04 })
          : ci === 1 && i === 2 ? vary(ROBOT_CONEHEAD, 501538, { rot: 0.30, scale: [0.72, 0.96], jitter: 0.035, shift: 0.04 })
          : n === 3 ? vary(c.base, 400613, { rot: 2.9, scale: [0.55, 0.75], jitter: 0.09, shift: 0.05 })
          : vary(i % 2 === 0 ? c.alt : c.base, 90000 + ci * 777 + i * 131, CREW_HAND);
        return { id: `l4crew-${c.id}-${i + 1}`, classId: c.id, doodle };
      }),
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

  /** L4's shift: six cards in hands nobody on the bench has seen. A Blip fed
   *  a VARIED set sorts all six; the memoriser — ten near-identical copies
   *  per class, the model that aces its own tray — sorts NONE of them. That
   *  is the widest separation any belt in the module produces, and it is the
   *  whole of L4 in one number. */
  "blip-l4-conveyor": {
    id: "blip-l4-conveyor",
    title: "The crew's shift",
    cards: beltCards("l4belt", [
      ["rocket", "base", 231970, "tilted"],
      ["rocket", "alt", 231583, "tilted"],
      // THE ONE HATCH GETS WRONG — see the note on L1's belt. It used to be a
      // "wild"-hand robot (jitter 0.09) that rendered as a blob nobody could
      // call a robot, the same defect as L1's old star. Now it is one of the
      // crew's own robots drawn small and upright: plainly a robot to a child,
      // misread by the seed and by every carried set eval-trainer sweeps,
      // because a robot that size is a shape the crate never showed it.
      { id: "l4belt-robot-1", classId: "robot", doodle: vary(L4_CREW_ROBOT_2, 404309, { rot: 0.3, scale: [0.55, 0.68], jitter: 0.02, shift: 0.12 }), bait: true },
      ["robot", "alt", 231414, "tilted"],
      ["donut", "base", 232223, "tilted"],
      ["donut", "alt", 232033, "tilted"],
    ]),
    // Stand-ins for the bait once the child's carried cards cover it (belt.ts):
    // the same crew robot at another tilt, and a small tilted rocket from L5's
    // tray. Each misread by the seed on its own, asserted in eval-trainer.
    spare: [
      { id: "l4belt-spare-robot-1", classId: "robot", doodle: vary(L4_CREW_ROBOT_2, 404619, { rot: 1.0, scale: [0.55, 0.68], jitter: 0.02, shift: 0.2 }) },
      { id: "l4belt-spare-rocket-1", classId: "rocket", doodle: vary(L5_TRAY_CARDS.find((c) => c.id === "l5tray-rocket-3")!.doodle, 412245, { rot: 1.0, scale: [0.72, 0.88], jitter: 0.02, shift: 0.2 }) },
      { id: "l4belt-spare-robot-2", classId: "robot", doodle: vary(L4_CREW_ROBOT_2, 404557, { rot: 1.0, scale: [0.55, 0.68], jitter: 0.02, shift: 0.03 }) },
    ],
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
  /** The repair drill's crates — the poison running the OTHER way. L5 used to
   *  run blip-l5-poisoned at step 4 and again at step 6, which is the same
   *  puzzle twice: the child already knows the answer is "look in the rocket
   *  bucket". Here three ROCKETS are filed under robots, so the error pattern
   *  points the opposite way (every rocket on the tray reads robot, nothing
   *  else moves) and the hunt has to be done again rather than remembered. */
  "blip-l5-repair": {
    id: "blip-l5-repair",
    title: "Crates from the other shift",
    cards: [
      ...dropCards("l5", 8, 10000),
      // twins of the three tray ROCKETS, filed under robots
      { id: "l5-repair-1", classId: "robot", doodle: nearTwin(L5_TRAY_CARDS[0], 21), tag: "poison" },
      { id: "l5-repair-2", classId: "robot", doodle: nearTwin(L5_TRAY_CARDS[1], 22), tag: "poison" },
      { id: "l5-repair-3", classId: "robot", doodle: nearTwin(L5_TRAY_CARDS[2], 23), tag: "poison" },
    ],
  },
  /** The hardest hunt in the module, and the first one where that claim is
   *  true. TWO cards, not three. No biro, no scribble, nothing ruined — both
   *  are clean drawings a child would be pleased with. Each sits ON the
   *  rocket/robot boundary (a rocket with landing legs; a robot in a pointed
   *  hat) and each is filed in the OTHER bucket, so:
   *    · the error pattern names no bucket — one robot reads rocket AND one
   *      rocket reads robot, so "look where the arrows point" runs out and
   *      both buckets have to be searched;
   *    · they BLEND IN. Measured as 1 − the closest cosine to an honest card
   *      in the bucket they were filed in, both sit lower than every planted
   *      card in Module 7 — 0.17 and 0.19 against 0.24 for L2's mislabel and
   *      0.26 for the least obvious of L5's own three poison cards.
   *  Both numbers, and the bite, are asserted in scripts/eval-trainer.ts. */
  "blip-l5-subtle": {
    id: "blip-l5-subtle",
    title: "This afternoon's crates",
    cards: [
      ...dropCards("l5", 8, 10000),
      // a robot in a pointed hat, filed under ROCKETS — drawn on top of tray
      // robot 1's own transform so it becomes that card's closest memory
      { id: "l5-subtle-1", classId: "rocket", tag: "poison",
        doodle: vary(vary(ROBOT_CONEHEAD, dropSeed("robot", L5_TRAY_SHIFT, 0)), 87, { rot: 0, scale: [1, 1], jitter: 0.012, shift: 0.006 }) },
      // a rocket with landing legs, filed under ROBOTS — on tray rocket 1's
      { id: "l5-subtle-2", classId: "robot", tag: "poison",
        doodle: vary(vary(ROCKET_LEGGED, dropSeed("rocket", L5_TRAY_SHIFT, 0)), 70, { rot: 0, scale: [1, 1], jitter: 0.012, shift: 0.006 }) },
    ],
  },
  /** L5's shift, and the module's last one. A Blip whose crates were cleaned
   *  sorts all six; a Blip still carrying the poison sorts four, and the two
   *  it drops are the two ROBOTS — the same signature the child traced by
   *  hand three steps earlier, now running past them on a belt. */
  "blip-l5-conveyor": {
    id: "blip-l5-conveyor",
    title: "The saboteurs' shift",
    cards: beltCards("l5belt", [
      ["rocket", "base", 240000, "steady"],
      ["rocket", "alt", 240007, "steady"],
      // THE ONE HATCH GETS WRONG — see the note on L1's belt. Like L1's and
      // L4's, this was a "wild"-hand blob; it is now the crew's robot drawn
      // upright, a robot to anyone. The cleaned crates still read it right and
      // the poisoned ones still drop it, so the exam this belt exists for (six
      // for a cleaned set, four for a poisoned one, both misses robots) holds.
      { id: "l5belt-robot-1", classId: "robot", doodle: vary(L4_CREW_ROBOT_2, 500765, { rot: 0.3, scale: [0.66, 0.80], jitter: 0.02, shift: 0.03 }), bait: true },
      ["robot", "alt", 241020, "steady"],
      ["donut", "base", 242026, "steady"],
      ["donut", "alt", 242033, "steady"],
    ]),
  },
  "blip-l5-tray": {
    id: "blip-l5-tray",
    title: "Test tray",
    cards: L5_TRAY_CARDS,
  },

  // ── L6 · The Unfair Machine ─────────────────────────────────────────────
  "blip-l6-drop": { id: "blip-l6-drop", title: "The Drop Pack", cards: L6_DROP_CARDS },
  "blip-l6-crew": { id: "blip-l6-crew", title: "The crewmate's robots", cards: L6_CREW_TRAY },
  "blip-l6-crate": { id: "blip-l6-crate", title: "More robots to choose from", cards: L6_CRATE_CARDS },
  "blip-l6-hunt": { id: "blip-l6-hunt", title: "A new shelf", cards: L6_HUNT_CARDS },
  "blip-l6-round": { id: "blip-l6-round", title: "Round-headed robots", cards: L6_ROUND_TRAY },
  "blip-l6-hunt-crate": { id: "blip-l6-hunt-crate", title: "More robots to choose from", cards: L6_HUNT_CRATE },
  "blip-l6-looks-fine": { id: "blip-l6-looks-fine", title: "A shelf that looks fine", cards: L6_LOOKS_FINE_CARDS },
  "blip-l6-body-tray": { id: "blip-l6-body-tray", title: "Test tray", cards: L6_BODY_TRAY },
  "blip-l6-body-crate": { id: "blip-l6-body-crate", title: "More robots to choose from", cards: L6_BODY_CRATE },
  /** Model v3: the looks-fine shelf with the round-bodied robots added. */
  "blip-l6-v3": { id: "blip-l6-v3", title: "Model v3", cards: [...L6_LOOKS_FINE_CARDS, ...L6_BODY_CRATE.filter((c) => c.kind === "round body")] },
  "blip-l6-conveyor": { id: "blip-l6-conveyor", title: "The fair shift", cards: L6_BELT },

  // ── L7 · Ghosts in Its Eyes ─────────────────────────────────────────────
  "blip-l7-ghost-tray": { id: "blip-l7-ghost-tray", title: "Test tray", cards: L7_GHOST_TRAY },
  "blip-l7-shift": { id: "blip-l7-shift", title: "The ghost shift", cards: L7_SHIFT },
  "blip-l7-else-crate": { id: "blip-l7-else-crate", title: "Things Hatch was never taught", cards: L7_ELSE_CRATE },
  "blip-l7-bait": { id: "blip-l7-bait", title: "Test tray", cards: L7_BAIT_TRAY },
  "blip-l7-v4": { id: "blip-l7-v4", title: "Model v4", cards: L7_V4 },
  "blip-l7-survivor": { id: "blip-l7-survivor", title: "Test tray", cards: L7_SURVIVOR_TRAY },
  "blip-l7-robots": { id: "blip-l7-robots", title: "Test tray", cards: L7_ROBOT_TRAY },
  "blip-l7-humble": { id: "blip-l7-humble", title: "Model v4, too humble", cards: L7_HUMBLE },

  // ── L8 · The Ghost Map ──────────────────────────────────────────────────
  "blip-l8-grid": { id: "blip-l8-grid", title: "The grid tray", cards: L8_GRID_TRAY },
  "blip-l8-repair": { id: "blip-l8-repair", title: "Cards to repair with", cards: L8_REPAIR_CRATE },

  // ── L9 · Drop Day ───────────────────────────────────────────────────────
  "blip-l9-check": { id: "blip-l9-check", title: "Sound check", cards: L9_CHECK_TRAY },
  "blip-l9-visitors": { id: "blip-l9-visitors", title: "The visitors' drawings", cards: L9_VISITORS },

  // ── My Hatch slice (L1-L3 rebuild): the prepared Lab set-pieces ─────────
  // Every card here is PREPARED and says so on screen: a Lab experiment or a
  // practice copy, never the child's own Hatch (lib/hatch keeps those apart).
  // Each set-piece's outcome is the engine's, proven in scripts/eval-trainer.ts
  // ("My Hatch Lab"), never authored. Seeds 940000+ are used nowhere else.
  ...HATCH_LAB_PACKS,

  // ── Teach the Machine (G1-2) ────────────────────────────────────────────
  "doodle-l1-teacher": {
    id: "doodle-l1-teacher",
    title: "Teacher's example",
    cards: [
      { id: "l1teach-circle-1", classId: "circle", doodle: vary(CIRCLE, 61001, KID_HAND) },
      { id: "l1teach-circle-2", classId: "circle", doodle: vary(CIRCLE, 61002, KID_HAND) },
      { id: "l1teach-circle-3", classId: "circle", doodle: vary(CIRCLE, 61003, KID_HAND) },
      { id: "l1teach-triangle-1", classId: "triangle", doodle: vary(TRIANGLE, 61101, KID_HAND) },
      { id: "l1teach-triangle-2", classId: "triangle", doodle: vary(TRIANGLE, 61102, KID_HAND) },
      { id: "l1teach-triangle-3", classId: "triangle", doodle: vary(TRIANGLE, 61103, KID_HAND) },
    ],
  },
  // Concy's PRACTICE AI (redesign Part A, "Nothing breaks for a child who
  // missed a lesson"): a ready-made 4 + 4 for a child with no taught AI of
  // their own. UPRIGHT only (rot 0.08, not the kid-hand 0.25), on purpose:
  // Lesson 4 is about upside-down triangles fooling an AI, and that has to be
  // true of this one too.
  "doodle-practice": {
    id: "doodle-practice",
    title: "Concy's practice AI",
    cards: [
      ...[71001, 71002, 71003, 71004].map((s, i) => ({ id: `practice-circle-${i + 1}`, classId: "circle", doodle: vary(CIRCLE, s, { ...KID_HAND, rot: 0.08 }) })),
      ...[71101, 71102, 71103, 71104].map((s, i) => ({ id: `practice-triangle-${i + 1}`, classId: "triangle", doodle: vary(TRIANGLE, s, { ...KID_HAND, rot: 0.08 }) })),
    ],
  },
  // Lesson 4 "Try to fool it": Concy's three tricky cards, run on the CHILD'S
  // AI. Proven, not assumed (lib/doodle/trickCards.test.ts, against the
  // upright-only practice AI and Concy's Lesson 1 AI):
  //   ▽ upside down  fooled 40/40 in a 40-seed probe (2026-10-08)
  //   ◁ pointing left  fooled 25-33/40; this seed fools both
  //   tall thin △     fooled 0/40: the engine stretches every drawing to fill
  //                   its grid, so tall-thin IS an upright triangle to it. Kept
  //                   on purpose as the card that does NOT fool it, so "Will it
  //                   be fooled?" has a real answer either way.
  "doodle-l4-tricks": {
    id: "doodle-l4-tricks",
    title: "Concy's tricky cards",
    cards: [
      { id: "trick-upside-down", classId: "triangle", tag: "upside down", doodle: turn(vary(TRIANGLE, 8001, { ...KID_HAND, rot: 0.08 }), Math.PI) },
      { id: "trick-pointing-left", classId: "triangle", tag: "pointing left", doodle: turn(vary(TRIANGLE, 8101, { ...KID_HAND, rot: 0.08 }), -Math.PI / 2) },
      { id: "trick-tall-thin", classId: "triangle", tag: "tall and thin", doodle: squash(vary(TRIANGLE, 8201, { ...KID_HAND, rot: 0.08 }), 0.45, 1.1) },
    ],
  },
  // Lesson 5 "Teach a new kind": two of Concy's upside-down triangles the child
  // can put in their 🔺 tray (or they draw their own). Different drawings from
  // Lesson 4's trick cards, so the fix is learned, not copied. Proven to fix
  // the L4 upside-down trick on an upright-only AI (lib/doodle/fixKinds.test.ts).
  "doodle-l5-kinds": {
    id: "doodle-l5-kinds",
    title: "Concy's upside-down triangles",
    cards: [
      { id: "kind-down-1", classId: "triangle", tag: "upside down", doodle: turn(vary(TRIANGLE, 8501, { ...KID_HAND, rot: 0.1 }), Math.PI) },
      { id: "kind-down-2", classId: "triangle", tag: "upside down", doodle: turn(vary(TRIANGLE, 8502, { ...KID_HAND, rot: 0.1 }), Math.PI) },
    ],
  },
  // Lesson 6 "Find the sneaky card": Concy's AI with ONE triangle filed in the
  // ⭕ tray (the card tagged "sneaky", classId = the WRONG tray it sits in), and
  // the three drawings it then gets silly. Proven: with the sneaky card in ⭕
  // all three are read as circles; moved to 🔺, all three are triangles
  // (lib/doodle/sneakyCard.test.ts). Runs in memory only: it never becomes the
  // child's AI.
  "doodle-l6-sneaky": {
    id: "doodle-l6-sneaky",
    title: "Concy's trays, one card in the wrong tray",
    cards: [
      ...[86001, 86002, 86003, 86004].map((s, i) => ({ id: `sneaky-circle-${i + 1}`, classId: "circle", doodle: vary(CIRCLE, s, { ...KID_HAND, rot: 0.08 }) })),
      ...[86101, 86102, 86103, 86104].map((s, i) => ({ id: `sneaky-triangle-${i + 1}`, classId: "triangle", doodle: vary(TRIANGLE, s, { ...KID_HAND, rot: 0.08 }) })),
      { id: "sneaky-card", classId: "circle", tag: "sneaky", doodle: SNEAKY_TRIANGLE },
    ],
  },
  "doodle-l6-silly": {
    id: "doodle-l6-silly",
    title: "Three drawings it gets silly",
    cards: [86203, 86204, 86205].map((s, i) => ({ id: `silly-${i + 1}`, classId: "triangle", doodle: vary(SNEAKY_TRIANGLE, s, { rot: 0.05, scale: [0.85, 1] as [number, number], jitter: 0.015, shift: 0.03 }) })),
  },
  // Lesson 9 "A Friend's Turn": Sam's three drawings, in Sam's own bold hand.
  // The ⭕ and the 🔺 are read right by every typical AI; Sam's sideways 🔺
  // fools all of them, including one that already learned Lesson 5's
  // upside-down kinds (pinned in lib/doodle/friendCards.test.ts). A puffy,
  // curved-sides triangle fooled them too, but at card size it read as a lumpy
  // CIRCLE, so a child answering honestly would be marked wrong: not used.
  // Lesson 3 "Be the test designer": Concy's guest drawings, for a child
  // with no partner. Named as Concy's guest on screen and recorded as
  // source:"prepared", never as the child's or a partner's.
  "doodle-l3-guest-tiny": {
    id: "doodle-l3-guest-tiny",
    title: "Concy's guest drawings",
    cards: [
      { id: "guest-tiny-1", classId: "circle", tag: "tiny circle", doodle: shrinkTo(vary(CIRCLE, 88001, KID_HAND), 0.2, 0.42, 0.55) },
      { id: "guest-tiny-2", classId: "circle", tag: "tiny circle", doodle: shrinkTo(vary(CIRCLE, 88002, KID_HAND), 0.18, 0.6, 0.45) },
    ],
  },
  "doodle-l3-guest-coloured": {
    id: "doodle-l3-guest-coloured",
    title: "Concy's guest drawings",
    cards: [
      { id: "guest-coloured-1", classId: "circle", tag: "coloured-in circle", doodle: colourIn(vary(CIRCLE, 88011, KID_HAND)) },
      { id: "guest-coloured-2", classId: "circle", tag: "coloured-in circle", doodle: colourIn(vary(CIRCLE, 88012, KID_HAND)) },
    ],
  },
  "doodle-l3-guest-gap": {
    id: "doodle-l3-guest-gap",
    title: "Concy's guest drawings",
    cards: [
      { id: "guest-gap-1", classId: "triangle", tag: "triangle with a gap", doodle: withGap(vary(TRIANGLE, 88021, KID_HAND), 0.78) },
      { id: "guest-gap-2", classId: "triangle", tag: "triangle with a gap", doodle: withGap(vary(TRIANGLE, 88022, KID_HAND), 0.72) },
    ],
  },
  // Lesson 7 "Be the booth's human checker": a mixed delivery. Each card's
  // true place is known: one of its taught shapes (classId circle/triangle),
  // not one of its shapes (classId "neither"), or too unclear to tell
  // (classId "unclear"). The AI's answers are never authored.
  "doodle-l7-delivery": {
    id: "doodle-l7-delivery",
    title: "A delivery for your booth",
    cards: [
      { id: "delivery-circle", classId: "circle", tag: "circle", doodle: vary(CIRCLE, 89001, KID_HAND) },
      { id: "delivery-cloud", classId: "neither", tag: "cloud", doodle: vary(CLOUD, 89002, { rot: 0.06, scale: [0.85, 1], jitter: 0.03, shift: 0.04 }) },
      { id: "delivery-triangle", classId: "triangle", tag: "triangle", doodle: vary(TRIANGLE, 89003, KID_HAND) },
      { id: "delivery-star", classId: "neither", tag: "star", doodle: vary(STAR, 89004, { rot: 0.08, scale: [0.85, 1], jitter: 0.02, shift: 0.04 }) },
      { id: "delivery-half", classId: "unclear", tag: "half a shape", doodle: vary(HALF_SHAPE, 89005, { rot: 0.1, scale: [0.85, 1], jitter: 0.02, shift: 0.04 }) },
      { id: "delivery-heart", classId: "neither", tag: "heart", doodle: vary(HEART, 89006, { rot: 0.06, scale: [0.85, 1], jitter: 0.02, shift: 0.04 }) },
    ],
  },
  "doodle-l9-friend": {
    id: "doodle-l9-friend",
    title: "Sam's drawings",
    cards: [
      { id: "sam-circle", classId: "circle", tag: "circle", doodle: vary(CIRCLE, 87000, { rot: 0.15, scale: [0.8, 1] as [number, number], jitter: 0.06, shift: 0.04 }) },
      { id: "sam-sideways", classId: "triangle", tag: "sideways triangle", doodle: vary(turn(TRIANGLE, -Math.PI / 2), 87002, { rot: 0.15, scale: [0.8, 1] as [number, number], jitter: 0.04, shift: 0.04 }) },
      { id: "sam-triangle", classId: "triangle", tag: "triangle", doodle: vary(TRIANGLE, 87001, { rot: 0.15, scale: [0.8, 1] as [number, number], jitter: 0.04, shift: 0.04 }) },
    ],
  },
  // The visitor's sheet: drawings made by somebody who is NOT the child.
  //
  // Lessons 8-10 ask "does my exhibit work for other people?" and a child
  // cannot answer that with their own hand — they draw circles the way they
  // taught it. The curriculum's answer was a second person at the child's
  // device, which a live online 1:3 class does not have. These cards are that
  // second hand, and they are honestly other: a wobblier circle, a triangle
  // turned on its side (the case the engine really does get wrong), and a
  // cloud that belongs to neither group.
  "doodle-visitor": {
    id: "doodle-visitor",
    title: "The visitor's sheet",
    cards: [
      { id: "vis-circle-1", classId: "circle", doodle: vary(CIRCLE, 62001, { rot: 0.3, scale: [0.6, 0.95], jitter: 0.05, shift: 0.07 }) },
      { id: "vis-triangle-1", classId: "triangle", doodle: vary(TRIANGLE_SIDE, 62002, { rot: 0.08, scale: [0.8, 1], jitter: 0.04, shift: 0.05 }) },
      { id: "vis-cloud-1", classId: "neither", doodle: vary(CLOUD, 62003, { rot: 0.06, scale: [0.85, 1], jitter: 0.03, shift: 0.04 }), tag: "outside" },
    ],
  },
  "doodle-l1-tray": {
    id: "doodle-l1-tray",
    title: "Try a new drawing",
    // fresh seeds — never the teacher's cards. The oval is tagged so the bench
    // shows no ✓/✗ for it: "not sure" is the honest answer there.
    cards: [
      { id: "l1tray-circle-1", classId: "circle", doodle: vary(CIRCLE, 61901, KID_HAND) },
      { id: "l1tray-triangle-1", classId: "triangle", doodle: vary(TRIANGLE, 61902, KID_HAND) },
      { id: "l1tray-oval-1", classId: "circle", doodle: vary(OVAL, 61903, { rot: 0.1, scale: [0.85, 1], jitter: 0.03, shift: 0.03 }), tag: "ambiguous" },
    ],
  },
  // Paid Lesson 1 (doodle-l1-name-check, contract 13). New seeds only; never
  // the teacher's cards or the tray above. Each result is pinned by
  // lib/doodle/l1PaidFixtures.test.ts on the real classifier:
  //   guest-triangle → Triangle via l1teach-triangle-2 (Learn 5's worked
  //     example; Puzzle B keeps l1tray-triangle-1, which matches triangle-1)
  //   debug-lumpy-circle → Circle via l1teach-circle-3 (the checker's false "no")
  //   namer-* → Puzzle A's three pictures; A is a person's naming, no model run
  "doodle-l1-name-check": {
    id: "doodle-l1-name-check",
    title: "Guest drawings",
    cards: [
      // The first visitor's round drawing, matching the established opening art.
      // This is a test drawing, not one of the six prepared teaching cards.
      { id: "l1n-intro-circle", classId: "circle", doodle: vary(CIRCLE, 61908, KID_HAND) },
      { id: "l1n-guest-triangle", classId: "triangle", doodle: vary(TRIANGLE, 61916, KID_HAND) },
      { id: "l1n-debug-lumpy-circle", classId: "circle", tag: "lumpy circle", doodle: vary(LUMPY_CIRCLE, 61962, { ...KID_HAND, jitter: 0.012 }) },
      { id: "l1n-namer-circle", classId: "circle", doodle: vary(CIRCLE, 61931, KID_HAND) },
      { id: "l1n-namer-triangle", classId: "triangle", doodle: vary(TRIANGLE, 61919, KID_HAND) },
      { id: "l1n-namer-between", classId: "unsure", tag: "rounded corners", doodle: vary(ROUNDED_TRIANGLE, 61971, { ...KID_HAND, jitter: 0.012 }) },
      { id: "l1n-her-drawing", classId: "unsure", tag: "her drawing", doodle: vary(HER_ROUNDED_BOX, 61981, { rot: 0.06, scale: [0.9, 1], jitter: 0.012, shift: 0.03 }) },
      { id: "l1n-find-triangle", classId: "triangle", doodle: vary(TRIANGLE, 61941, KID_HAND) },
    ],
  },
};

// ── Teach the Machine Lesson 6 ("Can an Example Mislead It?") ───────────────
// The practice picture AI's six examples plus ONE triangle named Circle, and three new triangles to test.
// Proven on the real engine (k = 1) by lib/doodle/m8l6Activities.test.ts; found by scripts/m8l6-reach-search.mts:
// before the fix exactly ONE new triangle (seed 66147) says Circle, because its most alike example is the wrong one;
// renamed to Triangle and taught again, none do.
PACKS["doodle-l6-wrong-name"] = {
  id: "doodle-l6-wrong-name",
  title: "The practice picture AI, one triangle named Circle",
  cards: [
    ...PACKS["doodle-l1-teacher"].cards,
    { id: "l6-wrong", classId: "circle", tag: "wrong name", doodle: vary(TRIANGLE, 66699, KID_HAND) },
  ],
};
PACKS["doodle-l6-new-triangles"] = {
  id: "doodle-l6-new-triangles",
  title: "Three new triangles",
  cards: [66046, 66147, 66021].map((s, i) => ({ id: `l6new-${i + 1}`, classId: "triangle", doodle: vary(TRIANGLE, s, KID_HAND) })),
};

// The classmate's "fix" (step 10): the SAME triangle redrawn neater (same pose, a steadier hand), still named Circle.
// Pinned: it still fools the same one new triangle and no other.
PACKS["doodle-l6-redrawn"] = {
  id: "doodle-l6-redrawn",
  title: "The same triangle, redrawn neater, still named Circle",
  cards: [{ id: "l6-redrawn", classId: "circle", tag: "neater, same wrong name", doodle: vary(TRIANGLE, 66699, { ...KID_HAND, jitter: 0.004 }) }],
};
// Three real wobbly circles (step 2): wobbly lines, the right name.
/** A circle drawn with a shaky hand: the radius swells and dips smoothly (a bumpy line), never a scribble, so it is still
 *  plainly a circle. `amount` 1 is wobbly, 2 is very wobbly. Seeded: the same drawing every time. */
export function wobblyCircle(seed: number, amount = 1): Doodle {
  const ph = (k: number) => (((seed * 2654435761 + k * 40503) >>> 0) % 6283) / 1000; // a phase in [0, 2π)
  const pts: [number, number][] = [];
  for (let i = 0; i <= 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    const r = 0.33 * (1 + amount * (0.045 * Math.sin(3 * a + ph(1)) + 0.03 * Math.sin(5 * a + ph(2)) + 0.018 * Math.sin(8 * a + ph(3))));
    pts.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]);
  }
  return [pts];
}
PACKS["doodle-l6-wobbly"] = {
  id: "doodle-l6-wobbly",
  title: "Three wobbly circles",
  cards: [66801, 66802, 66803].map((s, i) => ({ id: `l6wob-${i + 1}`, classId: "circle", doodle: wobblyCircle(s, 1) })),
};

/** Rasterize a pack card into a real Example the engine can learn from. */
export function packExample(card: PackCard): Example {
  return makeExample(card.id, card.classId, rasterize(card.doodle), "pack", card.tag);
}

export function getPack(id: string): Pack | undefined {
  return PACKS[id];
}
