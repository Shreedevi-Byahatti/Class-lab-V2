/**
 * The Blip's learning engine (Module 7 "trainer" stage) — REAL machine
 * learning, deliberately small:
 *
 *   drawing → 32×32 grayscale grid → normalized feature vector → k-nearest-
 *   neighbour classifier (cosine similarity, stable tie-break).
 *
 * Design laws (docs/ai-studio/DESIGN.md §E):
 *   - REAL, never simulated: accuracy numbers only ever come out of this
 *     engine running on actual example data. Set-piece lessons author
 *     DATASETS, never results.
 *   - DETERMINISTIC: same dataset + same input = same answer, every run, on
 *     every machine. KNN over fixed features has no random seed at all, and
 *     ties break by stable class order. An unlucky live roll in front of a
 *     class teaches the opposite lesson (the probability-stage doctrine).
 *   - DEPENDENCY-FREE: pure TypeScript on number arrays, so the SAME code
 *     runs in the browser stage and in the node proof harness
 *     (scripts/eval-trainer.mjs). No CDN, no WASM, nothing leaves the device.
 *
 * v0 features are normalized raw pixels (Quick-Draw-style doodles at 32×32
 * are the sweet spot for instance-based learning). The embed() seam is the
 * upgrade path to a MobileNet embedding later without touching callers.
 */

export const GRID = 32;
export const FEAT_LEN = GRID * GRID;

/** One example: a rasterized drawing plus its label. `tag` marks authored
 *  set-piece items (e.g. "poison") — invisible to the child, used by gates. */
export type Example = {
  id: string;
  classId: string;
  /** 32×32 grayscale, values 0..1 (ink = 1). */
  pixels: Float32Array;
  /** normalized feature vector (unit length), derived from pixels */
  feat: Float32Array;
  source: "draw" | "pack";
  tag?: string;
};

export type Verdict = {
  /** best class id — a classifier MUST answer from its classes */
  classId: string;
  /** Display match strength 0..1 for the best class. `confidence` is a
   * legacy field name; it is nearest-memory similarity, not a probability. */
  confidence: number;
  /** per-class vote share, same order as the classes given */
  shares: Record<string, number>;
  /** The single closest example in memory, and how close it was. At k=1 this
   *  IS the reason for the answer, so the lesson can show a child the exact
   *  card that caused a mistake instead of asserting that one exists.
   *  Reporting it costs nothing: classify already sorts by similarity. */
  nearestId?: string;
  nearestSim?: number;
  /** Per-class MATCH STRENGTH: how close the closest card in that bucket is,
   *  on a 0..1 display scale. This — not `shares` — is what the projection
   *  wall draws.
   *
   *  `shares` is a vote share, and at k=1 there is exactly one vote, so it is
   *  always 1.00 for the winner and 0.00 for everyone else. A wall built on it
   *  can only ever show 100% / 0%, which is why "how sure is it?" had no
   *  visible answer (measured across the whole L1 tray). Nearest-similarity
   *  does vary card by card, and at k=1 it is also the literal reason for the
   *  answer, so the bar and the verdict tell one consistent story. */
  match: Record<string, number>;
};

/** Cosine over non-negative ink vectors lives in a high, narrow band (~0.45
 *  to ~0.98 in practice), so raw similarity drawn as a bar looks nearly full
 *  for everything. Stretch that band across the bar's full travel. Clamped,
 *  monotonic, and applied identically to every class, so the comparison a
 *  child makes between two bars is the same comparison the classifier made. */
export function matchScale(sim: number): number {
  return Math.max(0, Math.min(1, (sim - 0.45) / 0.55));
}

/** The same number in words, because the children this is for have not been
 *  taught percentages. Percent is a Grade 6 topic; this lesson is Grades 3-5,
 *  where the maths is fractions. Asking an 8-year-old to compare 59% with 76%
 *  is asking them to do arithmetic they have not met, to answer a question
 *  about a robot. The bar already carries the amount; the word carries the
 *  meaning, and the two together need no numeracy at all.
 *
 *  Three bands, ordered so "least" is obvious by reading alone. Verified by
 *  eval-trainer: on the full-crate model exactly one tray card lands in the
 *  bottom band, so "tap the one it was least sure about" is answerable
 *  without comparing any numbers. */
export function matchWord(match: number): "very close" | "close" | "not close" {
  return match >= 0.85 ? "very close" : match >= 0.65 ? "close" : "not close";
}

/** Ink coverage 0..1 — the Capture Bay's "is there a drawing here?" meter. */
export function inkLevel(pixels: Float32Array): number {
  let on = 0;
  for (let i = 0; i < pixels.length; i++) if (pixels[i] > 0.15) on++;
  return on / pixels.length;
}

/**
 * pixels → feature vector. Crop to the ink's bounding box, rescale to the
 * full grid (so a small doodle in a corner matches a big centred one), then
 * L2-normalize. Pure math, no canvas, so node can run it identically.
 */
export function embed(pixels: Float32Array): Float32Array {
  // bounding box of ink
  let minX = GRID, minY = GRID, maxX = -1, maxY = -1;
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (pixels[y * GRID + x] > 0.15) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const out = new Float32Array(FEAT_LEN);
  if (maxX < 0) return out; // blank stays blank
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  // nearest-neighbour resample of the crop back onto the full grid
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const sx = minX + Math.min(w - 1, Math.floor((x / GRID) * w));
      const sy = minY + Math.min(h - 1, Math.floor((y / GRID) * h));
      out[y * GRID + x] = pixels[sy * GRID + sx];
    }
  }
  // light 3×3 box blur so a shaky line and a clean line read as neighbours
  const blur = new Float32Array(FEAT_LEN);
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      let sum = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy >= 0 && yy < GRID && xx >= 0 && xx < GRID) { sum += out[yy * GRID + xx]; n++; }
        }
      }
      blur[y * GRID + x] = sum / n;
    }
  }
  // L2 normalize
  let norm = 0;
  for (let i = 0; i < FEAT_LEN; i++) norm += blur[i] * blur[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < FEAT_LEN; i++) blur[i] /= norm;
  return blur;
}

export function makeExample(id: string, classId: string, pixels: Float32Array, source: "draw" | "pack", tag?: string): Example {
  return { id, classId, pixels, feat: embed(pixels), source, tag };
}

function cosine(a: Float32Array, b: Float32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s; // both unit vectors
}

/**
 * The trained model IS the example set (instance-based learning — honest to
 * the lesson: "the rule is hidden; you can only feed it and test it").
 * classify() = k nearest by cosine, similarity-weighted vote, stable
 * tie-break by the given class order.
 */
export function classify(examples: Example[], classOrder: string[], input: Float32Array, k = 5): Verdict | null {
  if (!examples.length) return null;
  const feat = input.length === FEAT_LEN ? embed(input) : input;
  const scored = examples
    .map((e) => ({ e, sim: cosine(e.feat, feat) }))
    .sort((a, b) => b.sim - a.sim || a.e.id.localeCompare(b.e.id)) // stable
    .slice(0, Math.min(k, examples.length));
  const votes: Record<string, number> = {};
  for (const c of classOrder) votes[c] = 0;
  let total = 0;
  for (const { e, sim } of scored) {
    const wt = Math.max(sim, 0.0001);
    votes[e.classId] = (votes[e.classId] ?? 0) + wt;
    total += wt;
  }
  let best = classOrder[0];
  for (const c of classOrder) if ((votes[c] ?? 0) > (votes[best] ?? 0)) best = c; // ties keep earlier class
  const shares: Record<string, number> = {};
  for (const c of classOrder) shares[c] = total ? (votes[c] ?? 0) / total : 0;
  const top = scored[0];
  const match: Record<string, number> = {};
  for (const c of classOrder) match[c] = matchScale(nearestSimilarity(examples, c, feat));
  return { classId: best, confidence: match[best] ?? 0, shares, match, nearestId: top?.e.id, nearestSim: top?.sim };
}

/** Score a tray: run every card through the model, count the hits. */
export function scoreTray(
  examples: Example[],
  classOrder: string[],
  tray: { pixels: Float32Array; classId: string }[],
  k = 5,
): { right: number; total: number; perCard: { expected: string; got: string; confidence: number; nearestId?: string }[] } {
  const perCard = tray.map((card) => {
    const v = classify(examples, classOrder, card.pixels, k);
    return { expected: card.classId, got: v?.classId ?? "", confidence: v?.confidence ?? 0, nearestId: v?.nearestId };
  });
  return { right: perCard.filter((c) => c.got === c.expected).length, total: tray.length, perCard };
}

/** Distance of a new drawing from a class's centroid — the L4 variety meter
 *  (also pure math so the harness can assert variety gates). */
export function centroidDistance(examples: Example[], classId: string, feat: Float32Array): number {
  const mine = examples.filter((e) => e.classId === classId);
  if (!mine.length) return 1;
  const c = new Float32Array(FEAT_LEN);
  for (const e of mine) for (let i = 0; i < FEAT_LEN; i++) c[i] += e.feat[i];
  let norm = 0;
  for (let i = 0; i < FEAT_LEN; i++) norm += c[i] * c[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < FEAT_LEN; i++) c[i] /= norm;
  return 1 - cosine(c, feat);
}

/** Near-duplicate check for the copy-spam gate (L2+). */
export function nearestSimilarity(examples: Example[], classId: string, feat: Float32Array): number {
  let best = 0;
  for (const e of examples) {
    if (e.classId !== classId) continue;
    const s = cosine(e.feat, feat);
    if (s > best) best = s;
  }
  return best;
}
