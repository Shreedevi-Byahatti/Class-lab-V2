/**
 * Which way a drawn triangle points, read from its pixels: the end with less
 * ink across it is the tip. An upright triangle is narrow at the top and wide
 * at the bottom, so it points "up".
 *
 * Used where a lesson asks a child to draw a triangle in a given direction
 * (Lesson 4's tricks, Lesson 5's new upside-down examples). It is a check on
 * the child's own "yes, it points down", not a classifier, so it answers only
 * when the drawing is clearly one way and returns null otherwise: a wobbly or
 * odd drawing is never refused by it.
 */
import { GRID } from "../trainer/engine";

export type Direction = "up" | "down" | "left" | "right";

/** How much wider one end must be than the other before we call it. */
const CLEAR = 1.8;
const INK = 0.3;

export function triangleDirection(px: Float32Array, grid = GRID): Direction | null {
  let x0 = grid, x1 = -1, y0 = grid, y1 = -1;
  for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) {
    if (px[y * grid + x] > INK) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  if (x1 < 0 || w < 4 || h < 4) return null;
  // ink extent across a band of rows (or columns) a quarter of the way in from each end
  const spanRows = (from: number, to: number) => {
    let lo = grid, hi = -1;
    for (let y = from; y <= to; y++) for (let x = x0; x <= x1; x++) if (px[y * grid + x] > INK) { if (x < lo) lo = x; if (x > hi) hi = x; }
    return hi < 0 ? 0 : hi - lo + 1;
  };
  const spanCols = (from: number, to: number) => {
    let lo = grid, hi = -1;
    for (let x = from; x <= to; x++) for (let y = y0; y <= y1; y++) if (px[y * grid + x] > INK) { if (y < lo) lo = y; if (y > hi) hi = y; }
    return hi < 0 ? 0 : hi - lo + 1;
  };
  const qh = Math.max(1, Math.floor(h / 4)), qw = Math.max(1, Math.floor(w / 4));
  const top = spanRows(y0, y0 + qh - 1), bottom = spanRows(y1 - qh + 1, y1);
  const left = spanCols(x0, x0 + qw - 1), right = spanCols(x1 - qw + 1, x1);
  const vertical = Math.max(top, bottom) / Math.max(1, Math.min(top, bottom));
  const horizontal = Math.max(left, right) / Math.max(1, Math.min(left, right));
  if (vertical >= CLEAR && vertical >= horizontal) return top < bottom ? "up" : "down";
  if (horizontal >= CLEAR) return left < right ? "left" : "right";
  return null;
}

/** The direction check on a test card ("Does it point down / a new way?").
 *  "different" is new to the step too: not up, and not a way an earlier card
 *  in this step already pointed (L4 played on staging 2026-10-11: a second
 *  upside-down triangle passed as "a new way"). Unsure (null) never refuses. */
export function directionRefusal(want: "down" | "different", seen: Direction | null, used: string[]): string | null {
  if (!seen) return null;
  if (want === "down") return seen === "down" ? null : `This one points ${seen}. Redraw it pointing down.`;
  if (seen === "up") return "This one points up. Redraw it pointing a new way.";
  if (used.includes(seen)) return `This one points ${seen}, like your first one. Turn it a new way.`;
  return null;
}
