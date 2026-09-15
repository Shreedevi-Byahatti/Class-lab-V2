/**
 * artifactChecks — what a produced picture must LOOK like for a step to count.
 *
 * Two checks the comic lesson needs, both pure functions over decoded pixels so
 * they grade the artifact and never the shape of the code (four literal pastes,
 * a loop, computed corners and renamed variables all produce the same page).
 *
 *   checkQuadrants  a 2x2 page holds its four sealed panels, each back in the
 *                   quarter it was cut from. Full-region equality, no tolerance:
 *                   PNG is lossless and the crop -> expand -> paste pipeline was
 *                   measured pixel-identical (tasks/claude-review.md §B), so any
 *                   tolerance would only hide a wrong picture.
 *   checkDiffBands  a signed cover differs from its base picture in at least N
 *                   separate horizontal bands, one per line of text. Two lines
 *                   drawn on top of each other merge into one band and fail,
 *                   which is the overlap the report complained about.
 */
import type { RgbImage } from "./pngDecode";

export type CheckResult = { ok: true } | { ok: false; message: string };

export const QUADRANT_NAMES = ["top-left", "top-right", "bottom-left", "bottom-right"] as const;

/** Pixel-exact: does `img` at (x0, y0) hold exactly `patch`? */
function regionEquals(img: RgbImage, x0: number, y0: number, patch: RgbImage): boolean {
  if (x0 + patch.width > img.width || y0 + patch.height > img.height) return false;
  for (let y = 0; y < patch.height; y++) {
    const io = ((y0 + y) * img.width + x0) * 3;
    const po = y * patch.width * 3;
    const row = patch.width * 3;
    for (let i = 0; i < row; i++) if (img.rgb[io + i] !== patch.rgb[po + i]) return false;
  }
  return true;
}

function imagesEqual(a: RgbImage, b: RgbImage): boolean {
  return a.width === b.width && a.height === b.height && regionEquals(a, 0, 0, b);
}

/** Is the region one flat colour (the page background showing through)? */
function regionUniform(img: RgbImage, x0: number, y0: number, w: number, h: number): boolean {
  const first = ((y0 * img.width) + x0) * 3;
  const r = img.rgb[first], g = img.rgb[first + 1], b = img.rgb[first + 2];
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const o = (y * img.width + x) * 3;
      if (img.rgb[o] !== r || img.rgb[o + 1] !== g || img.rgb[o + 2] !== b) return false;
    }
  }
  return true;
}

function listNames(xs: string[]): string {
  if (xs.length <= 1) return xs.join("");
  return `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}

/**
 * `panels` are the four sealed panels in reading order (top-left, top-right,
 * bottom-left, bottom-right). Geometry is derived from the panels actually
 * present, so a page assembled from the UNSEALED panels (no border) is the
 * wrong size and says so, instead of passing on placement alone.
 */
export function checkQuadrants(
  page: RgbImage,
  panels: RgbImage[],
  names: { page: string; panels: string[] },
): CheckResult {
  if (panels.length !== 4) return { ok: false, message: `this step's check needs exactly four panels, flag it to your teacher.` };
  const [p1, p2, p3, p4] = panels;
  const expectW = p1.width + p2.width;
  const expectH = p1.height + p3.height;
  if (p3.width + p4.width !== expectW || p2.height + p4.height !== expectH) {
    return { ok: false, message: `your sealed panels aren't the same size as each other (${panels.map((p) => `${p.width}×${p.height}`).join(", ")}), re-run the sealing step so all four match.` };
  }
  if (page.width !== expectW || page.height !== expectH) {
    return {
      ok: false,
      message: `${names.page} is ${page.width}×${page.height}, but your four sealed panels are ${p1.width}×${p1.height}, so two across and two down need a ${expectW}×${expectH} page. Build the page from the sealed ${listNames(names.panels)} files.`,
    };
  }
  const origins: [number, number][] = [[0, 0], [p1.width, 0], [0, p1.height], [p1.width, p1.height]];
  const problems: string[] = [];
  for (let q = 0; q < 4; q++) {
    const [x0, y0] = origins[q];
    const want = panels[q];
    if (regionEquals(page, x0, y0, want)) continue;
    const other = panels.findIndex((p, i) => i !== q && imagesEqual(p, want) === false && regionEquals(page, x0, y0, p));
    if (other !== -1) {
      problems.push(`the ${QUADRANT_NAMES[q]} quarter holds panel ${other + 1} instead of panel ${q + 1}`);
    } else if (regionUniform(page, x0, y0, want.width, want.height)) {
      problems.push(`the ${QUADRANT_NAMES[q]} quarter is still blank (panel ${q + 1} isn't on it)`);
    } else {
      problems.push(`the ${QUADRANT_NAMES[q]} quarter doesn't match panel ${q + 1}`);
    }
  }
  if (problems.length === 0) return { ok: true };
  const swapped = problems.some((p) => p.includes("instead of"));
  const tail = swapped
    ? "each panel goes back to the corner it was cut from."
    : "every panel has to be pasted back into its own corner of the page.";
  return { ok: false, message: `${names.page}: ${listNames(problems)}, ${tail}` };
}

/** Rows this close together belong to the same line of text (a dotted i, the
 *  bar of a #). Real line gaps in the lesson's layout are 20+ rows. */
const BAND_MERGE_GAP = 3;
/** Ignore specks: a band must be at least this tall and this many pixels. */
const BAND_MIN_ROWS = 6;
const BAND_MIN_PIXELS = 100;
/** A row counts as "written on" once this many of its pixels changed. */
const ROW_MIN_CHANGED = 4;

export type DiffBand = { top: number; bottom: number; pixels: number };

/** Horizontal bands in which `after` differs from `before` (same size only). */
export function diffBands(before: RgbImage, after: RgbImage): DiffBand[] {
  const rowsChanged = new Int32Array(after.height);
  for (let y = 0; y < after.height; y++) {
    let n = 0;
    const ro = y * after.width * 3;
    for (let x = 0; x < after.width; x++) {
      const o = ro + x * 3;
      if (before.rgb[o] !== after.rgb[o] || before.rgb[o + 1] !== after.rgb[o + 1] || before.rgb[o + 2] !== after.rgb[o + 2]) n++;
    }
    rowsChanged[y] = n;
  }
  const bands: DiffBand[] = [];
  let cur: DiffBand | null = null;
  let gap = 0;
  for (let y = 0; y < after.height; y++) {
    const hit = rowsChanged[y] >= ROW_MIN_CHANGED;
    if (hit) {
      if (cur && gap <= BAND_MERGE_GAP) { cur.bottom = y; cur.pixels += rowsChanged[y]; }
      else { if (cur) bands.push(cur); cur = { top: y, bottom: y, pixels: rowsChanged[y] }; }
      gap = 0;
    } else if (cur) {
      gap++;
    }
  }
  if (cur) bands.push(cur);
  return bands.filter((b) => b.bottom - b.top + 1 >= BAND_MIN_ROWS && b.pixels >= BAND_MIN_PIXELS);
}

export function checkDiffBands(
  cover: RgbImage,
  base: RgbImage,
  minBands: number,
  names: { cover: string; base: string },
): CheckResult {
  if (cover.width !== base.width || cover.height !== base.height) {
    return { ok: false, message: `${names.cover} is ${cover.width}×${cover.height} but ${names.base} is ${base.width}×${base.height}, sign the hero picture itself, don't resize it.` };
  }
  const bands = diffBands(base, cover);
  if (bands.length >= minBands) return { ok: true };
  if (bands.length === 0) {
    return { ok: false, message: `${names.cover} looks exactly like ${names.base}, no words landed on it. Check your draw.text lines run before the save.` };
  }
  return {
    ok: false,
    message: `${names.cover} has ${bands.length} line${bands.length === 1 ? "" : "s"} of text on it, it needs ${minBands}: the label, your hero's name and the byline, each on its own line. Two lines drawn on top of each other count as one, so move the lower line further down (a bigger y).`,
  };
}
