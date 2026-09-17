/**
 * Stroke paths → the engine's 32×32 grid, for the child's OWN drawings.
 *
 * The trainer bench captures a canvas and downsamples it (TrainerStage
 * `capture()`); the doodle bench keeps the child's strokes as 0..1 points and
 * rasterizes them with the SAME `rasterize()` the authored packs use. Two
 * consequences, both deliberate:
 *   - undo is `strokes.slice(0, -1)` and a redraw, not a pixel operation;
 *   - the node proof harness (scripts/doodle-check.ts) and the browser produce
 *     byte-identical inputs from identical strokes, so what the harness proves
 *     is what the child gets.
 */
import { rasterize, type Stroke } from "./raster";
import { inkLevel } from "./engine";

/** Pen thickness in grid units. 12px on a 200px pad ≈ 1.9 cells of 32. */
export const PEN_THICKNESS = 1.9;

/** Below this ink coverage the pad counts as blank ("Add a drawing first"). */
export const BLANK_INK = 0.012;

export function strokesToPixels(strokes: Stroke[], thickness = PEN_THICKNESS): Float32Array {
  return rasterize(strokes, thickness);
}

export function isBlank(pixels: Float32Array, threshold = BLANK_INK): boolean {
  return inkLevel(pixels) < threshold;
}

/** Stable content hash of a drawing (quantised to bytes, FNV-1a 32-bit, hex).
 *  Lets "tried before" work for a drawing whose bytes were not kept. */
export function inputHash(pixels: Float32Array): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < pixels.length; i++) {
    const b = Math.max(0, Math.min(255, Math.round(pixels[i] * 255)));
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
