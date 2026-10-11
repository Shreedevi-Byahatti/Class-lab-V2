/**
 * Does a drawing CLEARLY look like a circle or a triangle? Read from its pixels
 * by geometry, never by the child's AI (which can be wrong on purpose).
 *
 * Used where a board must not save a name that contradicts the drawing (a
 * triangle named Circle, a clear circle named "Something else") and where the
 * tray check asks "are you sure?" about a clear shape. Like direction.ts it
 * answers only when sure and returns null otherwise, so a wobbly circle, a
 * cloud, a star, a heart or half a shape is never refused by it.
 *
 * Thresholds were measured (2026-10-11) at both pen widths (pack 1.4, the
 * child's pad 1.9) on every Teach the Machine pack drawing, real pad strokes
 * and child-style trees, houses, rockets and ice creams:
 * - triangle: the biggest triangle inside the outline covers >= 0.66 of it
 *   (trees, ice creams 0.60), and >= 0.894 of the ink lies within 0.8 stroke
 *   widths of that triangle's edges (others <= 0.855). Line: 0.64 and 0.875.
 *   KNOWN LIMIT: Blip's (G3-5) small pack rockets are a triangle outline plus
 *   fins and reach 0.92, so this check is for the G1-2 drawing boards only;
 * - circle: ink sits at an even distance from the centre (spread 0.10-0.17)
 *   on a round, closed outline; clouds and objects spread 0.29 or more.
 */
import { GRID } from "../trainer/engine";
import { triangleDirection } from "./direction";

export type LooksLike = "circle" | "triangle";

const INK = 0.3;
const TRIANGLE_FILL = 0.64;
const ON_EDGES = 0.875;
const EDGE_BAND = 0.8;
const CIRCLE_SPREAD = 0.17;
const CIRCLE_ROUND = 0.9;
const CLOSED = 0.95;

type P = [number, number];

function hull(pts: P[]): P[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P[] = [], up: P[] = [];
  for (const p of s) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of s.reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const area = (h: P[]) => Math.abs(h.reduce((s, p, i) => { const q = h[(i + 1) % h.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const segDist = (p: P, a: P, b: P) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
const perimeter = (h: P[]) => h.reduce((s, p, i) => { const q = h[(i + 1) % h.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);

/** Share of the outline (walked 1px at a time) with ink beside it: an open
 *  half-circle leaves its straight side bare. */
function closedness(h: P[], ink: Uint8Array, grid: number): number {
  let total = 0, inked = 0;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length];
    const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let s = 0; s < steps; s++) {
      const x = a[0] + ((b[0] - a[0]) * s) / steps, y = a[1] + ((b[1] - a[1]) * s) / steps;
      total++;
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2 && !near; dx++) {
        const px = Math.floor(x + dx), py = Math.floor(y + dy);
        if (px >= 0 && py >= 0 && px < grid && py < grid && ink[py * grid + px] && Math.hypot(px + 0.5 - x, py + 0.5 - y) <= 1.6) near = true;
      }
      if (near) inked++;
    }
  }
  return total ? inked / total : 0;
}

export function shapeLooks(px: Float32Array, grid = GRID): LooksLike | null {
  const ink = new Uint8Array(grid * grid);
  const pts: P[] = [];
  for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) if (px[y * grid + x] > INK) { ink[y * grid + x] = 1; pts.push([x + 0.5, y + 0.5]); }
  if (pts.length < 8) return null;
  const h = hull(pts);
  if (h.length < 3) return null;
  const A = area(h);
  if (A < 9) return null;
  if (closedness(h, ink, grid) < CLOSED) return null;

  // the biggest triangle that fits the outline: a drawn triangle IS that
  // triangle, so its ink sits on those three edges (a rocket's fins and
  // window do not)
  let biggest = 0, T: P[] = [];
  for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) for (let k = j + 1; k < h.length; k++) {
    const t = area([h[i], h[j], h[k]]); if (t > biggest) { biggest = t; T = [h[i], h[j], h[k]]; }
  }
  // the band follows the drawing's own stroke width (ink per unit of edge):
  // the child's pad pen is thicker than the pack drawings
  const edge = [0, 1, 2].reduce((s, i) => s + Math.hypot(T[(i + 1) % 3][0] - T[i][0], T[(i + 1) % 3][1] - T[i][1]), 0);
  const band = EDGE_BAND * (pts.length / edge);
  const onEdges = pts.filter((p) => Math.min(segDist(p, T[0], T[1]), segDist(p, T[1], T[2]), segDist(p, T[2], T[0])) <= band).length / pts.length;
  if (biggest / A >= TRIANGLE_FILL && onEdges >= ON_EDGES && triangleDirection(px, grid)) return "triangle";

  const P = perimeter(h);
  const round = (4 * Math.PI * A) / (P * P);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const r = pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy));
  const mean = r.reduce((s, v) => s + v, 0) / r.length;
  const spread = Math.sqrt(r.reduce((s, v) => s + (v - mean) ** 2, 0) / r.length) / mean;
  if (round >= CIRCLE_ROUND && spread <= CIRCLE_SPREAD && !triangleDirection(px, grid)) return "circle";
  return null;
}
