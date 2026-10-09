/**
 * The Tricky List tour's sample entry (Lesson 1), shown only when a child's
 * own tries never fooled Concy's AI. The tour says "Here is one that did", so
 * it must REALLY fool the ready-made AI: trickySample.test.ts classifies it
 * against the actual `doodle-l1-teacher` pack and fails if it stops being
 * misread. (The first sample, a jittered triangle, was read correctly; the
 * claim was false. A probe of 600 jittered triangles found none that fooled
 * it. A triangle with puffy, bulging sides does.)
 */
import type { Stroke } from "@/lib/trainer/raster";

/** A triangle whose sides bulge outward by `bulge` (0 = straight). */
export function puffyTriangle(bulge: number, n = 20): Stroke[] {
  const V: [number, number][] = [[0.5, 0.15], [0.15, 0.82], [0.85, 0.82]];
  const cx = 0.5, cy = 0.6;
  const pts: [number, number][] = [];
  for (let s = 0; s < 3; s++) {
    const a = V[s], b = V[(s + 1) % 3];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      const k = Math.sin(Math.PI * t) * bulge;
      const dx = x - cx, dy = y - cy, len = Math.hypot(dx, dy) || 1;
      pts.push([x + (dx / len) * k, y + (dy / len) * k]);
    }
  }
  return [pts];
}

/** What the child sees: a triangle. What Concy's AI says: circle. */
export const TRICKY_SAMPLE = { doodle: puffyTriangle(0.12), drawn: "triangle", said: "circle" } as const;
