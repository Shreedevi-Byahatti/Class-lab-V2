/**
 * Draws a SAVED example's pixels as smooth ink. A saved card keeps only the engine's
 * GRID x GRID pixels (lib/trainer/pack64), not the pen strokes, so drawing those pixels
 * scaled up shows stair steps. This draws them k times larger, softens them (two box-blur
 * passes, roughly a Gaussian), then cuts a clean, anti-aliased ink edge (a smoothstep on the
 * normalized value). The saved data never changes: this is only how it is drawn.
 * Tuned by eye on real kid-hand circles and triangles (2026-11-11): k 8, blur k/2, edge 0.52-0.64.
 */
export const INK_SCALE = 8;
const EDGE_LO = 0.52;
const EDGE_HI = 0.64;

/** Alpha (0-255) for a (grid*k) x (grid*k) image of the drawing, row by row. */
export function smoothInkAlpha(px: ArrayLike<number>, grid: number, k = INK_SCALE): Uint8ClampedArray {
  const w = grid * k;
  let v = new Float32Array(w * w);
  // 1 · bilinear up-scale (pixel centres line up, edges clamp)
  for (let y = 0; y < w; y++) {
    const gy = Math.min(Math.max((y + 0.5) / k - 0.5, 0), grid - 1);
    const y0 = Math.floor(gy), y1 = Math.min(y0 + 1, grid - 1), fy = gy - y0;
    for (let x = 0; x < w; x++) {
      const gx = Math.min(Math.max((x + 0.5) / k - 0.5, 0), grid - 1);
      const x0 = Math.floor(gx), x1 = Math.min(x0 + 1, grid - 1), fx = gx - x0;
      const a = Math.min(1, px[y0 * grid + x0]) * (1 - fx) + Math.min(1, px[y0 * grid + x1]) * fx;
      const b = Math.min(1, px[y1 * grid + x0]) * (1 - fx) + Math.min(1, px[y1 * grid + x1]) * fx;
      v[y * w + x] = a * (1 - fy) + b * fy;
    }
  }
  // 2 · soften: two separable box-blur passes of radius k/2
  const r = Math.max(1, Math.round(k / 2));
  const tmp = new Float32Array(w * w);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < w; y++) {
      let acc = 0, n = 0;
      for (let x = 0; x <= r && x < w; x++) { acc += v[y * w + x]; n++; }
      for (let x = 0; x < w; x++) {
        tmp[y * w + x] = acc / n;
        if (x + r + 1 < w) { acc += v[y * w + x + r + 1]; n++; }
        if (x - r >= 0) { acc -= v[y * w + x - r]; n--; }
      }
    }
    const out = new Float32Array(w * w);
    for (let x = 0; x < w; x++) {
      let acc = 0, n = 0;
      for (let y = 0; y <= r && y < w; y++) { acc += tmp[y * w + x]; n++; }
      for (let y = 0; y < w; y++) {
        out[y * w + x] = acc / n;
        if (y + r + 1 < w) { acc += tmp[(y + r + 1) * w + x]; n++; }
        if (y - r >= 0) { acc -= tmp[(y - r) * w + x]; n--; }
      }
    }
    v = out;
  }
  // 3 · a clean ink edge
  let max = 0;
  for (let i = 0; i < v.length; i++) if (v[i] > max) max = v[i];
  const alpha = new Uint8ClampedArray(w * w);
  if (max <= 0) return alpha;
  for (let i = 0; i < v.length; i++) {
    const t = Math.min(Math.max((v[i] / max - EDGE_LO) / (EDGE_HI - EDGE_LO), 0), 1);
    alpha[i] = Math.round(t * t * (3 - 2 * t) * 255);
  }
  return alpha;
}
