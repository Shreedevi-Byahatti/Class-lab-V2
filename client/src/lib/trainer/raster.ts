/**
 * Stroke-path → 32×32 grayscale rasterizer. Packs are AUTHORED as vector
 * stroke paths (arrays of 0..1 points) so curated datasets live as reviewable
 * code, render identically in the browser stage and the node proof harness,
 * and ship zero binary assets. The child's own drawings come from a real
 * canvas instead (TrainerStage downsamples getImageData onto this same grid).
 */
import { GRID, FEAT_LEN } from "./engine";

export type Stroke = [number, number][]; // points in 0..1 space
export type Doodle = Stroke[];

/** Stamp a soft round dot of ink around (x, y) in grid units. */
function dot(px: Float32Array, x: number, y: number, radius: number) {
  const r = Math.ceil(radius);
  const x0 = Math.round(x), y0 = Math.round(y);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const xx = x0 + dx, yy = y0 + dy;
      if (xx < 0 || xx >= GRID || yy < 0 || yy >= GRID) continue;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > radius) continue;
      const ink = 1 - (d / radius) * 0.5;
      const i = yy * GRID + xx;
      if (ink > px[i]) px[i] = ink;
    }
  }
}

export function rasterize(doodle: Doodle, thickness = 1.4): Float32Array {
  const px = new Float32Array(FEAT_LEN);
  for (const stroke of doodle) {
    for (let s = 0; s < stroke.length - 1; s++) {
      const [ax, ay] = stroke[s];
      const [bx, by] = stroke[s + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * GRID * 2));
      for (let t = 0; t <= steps; t++) {
        const f = t / steps;
        dot(px, (ax + (bx - ax) * f) * (GRID - 1), (ay + (by - ay) * f) * (GRID - 1), thickness);
      }
    }
    if (stroke.length === 1) dot(px, stroke[0][0] * (GRID - 1), stroke[0][1] * (GRID - 1), thickness);
  }
  return px;
}

/** Deterministic PRNG (mulberry32) — authored variation, never live rolls. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** rotate/scale/jitter a doodle around its centre — seeded style variation. */
export function vary(doodle: Doodle, seed: number, opts?: { rot?: number; scale?: [number, number]; jitter?: number; shift?: number }): Doodle {
  const r = rng(seed);
  const rot = ((r() * 2 - 1) * (opts?.rot ?? 0.35));
  const sc = (opts?.scale?.[0] ?? 0.7) + r() * ((opts?.scale?.[1] ?? 1.05) - (opts?.scale?.[0] ?? 0.7));
  const jit = opts?.jitter ?? 0.018;
  const shx = (r() * 2 - 1) * (opts?.shift ?? 0.08);
  const shy = (r() * 2 - 1) * (opts?.shift ?? 0.08);
  const cos = Math.cos(rot), sin = Math.sin(rot);
  return doodle.map((stroke) =>
    stroke.map(([x, y]) => {
      const cx = x - 0.5, cy = y - 0.5;
      const rx = cx * cos - cy * sin, ry = cx * sin + cy * cos;
      return [
        0.5 + rx * sc + (r() * 2 - 1) * jit + shx,
        0.5 + ry * sc + (r() * 2 - 1) * jit + shy,
      ] as [number, number];
    }),
  );
}
