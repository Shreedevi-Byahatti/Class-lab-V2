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
};

/** Rasterize a pack card into a real Example the engine can learn from. */
export function packExample(card: PackCard): Example {
  return makeExample(card.id, card.classId, rasterize(card.doodle), "pack", card.tag);
}

export function getPack(id: string): Pack | undefined {
  return PACKS[id];
}
