/**
 * eval-grader-semantics — task 2 (tasks/todo.md): the comic completion checks
 * grade the PICTURE a step produced, not the shape of the code.
 *
 * Pure node, no Pyodide: PNGs are synthesised here with a small encoder that
 * exercises every colour type, bit depth and scanline filter, then pushed
 * through the shipped decoder (pngDecode.ts), the shipped checks
 * (artifactChecks.ts) and the shipped grader (gradeSolution in pyodide.ts,
 * whose AST path is lazy, so rules without require_* run in node).
 *
 * The pipeline itself (crop -> expand -> paste in real Pillow) is exercised by
 * scripts/eval-grader-browser.mjs; these fixtures prove the CHECK logic and the
 * adversarial set from tasks/claude-review.md §B: missing, duplicated, swapped,
 * interior-corrupted, unsealed geometry, RGBA mode, stale artifact.
 *
 * The superseded rule (png_valid alone) is run too and the script FAILS if it
 * stops accepting the half-empty page, so the defect stays documented.
 *
 *   pnpm eval:grader
 */
import { decodePng, PngDecodeError, type RgbImage } from "../client/src/lib/pngDecode";
import { checkQuadrants, checkDiffBands, diffBands } from "../client/src/lib/artifactChecks";
import { gradeSolution } from "../client/src/lib/pyodide";

/* ── tiny PNG encoder ──────────────────────────────────────────────────────── */

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(b: Uint8Array): number {
  let c = -1;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function be32(n: number): number[] { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
function chunk(type: string, data: Uint8Array): Uint8Array {
  const t = new TextEncoder().encode(type);
  const body = new Uint8Array(t.length + data.length);
  body.set(t, 0); body.set(data, t.length);
  return new Uint8Array([...be32(data.length), ...body, ...be32(crc32(body))]);
}
async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream("deflate");
  const drained = new Response(cs.readable).arrayBuffer();
  const w = cs.writable.getWriter();
  await w.write(new Uint8Array(bytes)); // copy: ArrayBuffer-backed BufferSource
  await w.close();
  return new Uint8Array(await drained);
}
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

type EncodeOpts = {
  width: number; height: number; colorType: number; bitDepth: number;
  /** raw sample values per pixel (length = channels), in the bit depth's range */
  sample: (x: number, y: number) => number[];
  palette?: number[]; // flat rgb triples
  /** filter type per row; "mixed" cycles 0..4 */
  filter: number | "mixed";
  interlace?: number;
};
async function encodePng(o: EncodeOpts): Promise<Uint8Array> {
  const ch = CHANNELS[o.colorType];
  const bpp = Math.max(1, (ch * o.bitDepth) >> 3);
  const stride = Math.ceil((o.width * ch * o.bitDepth) / 8);
  const raw = new Uint8Array((stride + 1) * o.height);
  const rows: Uint8Array[] = [];
  for (let y = 0; y < o.height; y++) {
    const row = new Uint8Array(stride);
    if (o.bitDepth === 8) {
      for (let x = 0; x < o.width; x++) { const s = o.sample(x, y); for (let c = 0; c < ch; c++) row[x * ch + c] = s[c]; }
    } else if (o.bitDepth === 16) {
      for (let x = 0; x < o.width; x++) { const s = o.sample(x, y); for (let c = 0; c < ch; c++) { row[(x * ch + c) * 2] = s[c] >> 8; row[(x * ch + c) * 2 + 1] = s[c] & 255; } }
    } else {
      for (let x = 0; x < o.width; x++) {
        const v = o.sample(x, y)[0];
        const bitPos = x * o.bitDepth;
        row[bitPos >> 3] |= v << (8 - o.bitDepth - (bitPos & 7));
      }
    }
    rows.push(row);
  }
  for (let y = 0; y < o.height; y++) {
    const ft = o.filter === "mixed" ? y % 5 : o.filter;
    const row = rows[y], prev = y > 0 ? rows[y - 1] : null;
    raw[y * (stride + 1)] = ft;
    for (let x = 0; x < stride; x++) {
      const cur = row[x];
      const a = x >= bpp ? row[x - bpp] : 0;
      const b = prev ? prev[x] : 0;
      const c = prev && x >= bpp ? prev[x - bpp] : 0;
      let v: number;
      switch (ft) {
        case 0: v = cur; break;
        case 1: v = cur - a; break;
        case 2: v = cur - b; break;
        case 3: v = cur - ((a + b) >> 1); break;
        default: { const p = a + b - c; const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = cur - (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      }
      raw[y * (stride + 1) + 1 + x] = v & 255;
    }
  }
  const ihdr = new Uint8Array([...be32(o.width), ...be32(o.height), o.bitDepth, o.colorType, 0, 0, o.interlace ?? 0]);
  const parts = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr)];
  if (o.palette) parts.push(chunk("PLTE", new Uint8Array(o.palette)));
  parts.push(chunk("IDAT", await deflate(raw)), chunk("IEND", new Uint8Array(0)));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let off = 0; for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}
/** Encode an RgbImage as an 8-bit RGB (or RGBA, alpha 255) PNG. */
function encodeRgb(img: RgbImage, rgba = false, filter: number | "mixed" = "mixed"): Promise<Uint8Array> {
  return encodePng({
    width: img.width, height: img.height, colorType: rgba ? 6 : 2, bitDepth: 8, filter,
    sample: (x, y) => { const o = (y * img.width + x) * 3; const px = [img.rgb[o], img.rgb[o + 1], img.rgb[o + 2]]; return rgba ? [...px, 255] : px; },
  });
}

/* ── RgbImage helpers (the pipeline's shape, in TS) ───────────────────────── */

function newImage(w: number, h: number, fill: [number, number, number]): RgbImage {
  const rgb = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) { rgb[i * 3] = fill[0]; rgb[i * 3 + 1] = fill[1]; rgb[i * 3 + 2] = fill[2]; }
  return { width: w, height: h, rgb };
}
function px(img: RgbImage, x: number, y: number): [number, number, number] {
  const o = (y * img.width + x) * 3; return [img.rgb[o], img.rgb[o + 1], img.rgb[o + 2]];
}
function setPx(img: RgbImage, x: number, y: number, c: [number, number, number]) {
  const o = (y * img.width + x) * 3; img.rgb[o] = c[0]; img.rgb[o + 1] = c[1]; img.rgb[o + 2] = c[2];
}
function crop(img: RgbImage, x0: number, y0: number, x1: number, y1: number): RgbImage {
  const out = newImage(x1 - x0, y1 - y0, [0, 0, 0]);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) setPx(out, x - x0, y - y0, px(img, x, y));
  return out;
}
function expand(img: RgbImage, border: number, fill: [number, number, number]): RgbImage {
  const out = newImage(img.width + 2 * border, img.height + 2 * border, fill);
  paste(out, img, border, border);
  return out;
}
function paste(dst: RgbImage, src: RgbImage, x0: number, y0: number) {
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
    if (x0 + x < dst.width && y0 + y < dst.height) setPx(dst, x0 + x, y0 + y, px(src, x, y));
  }
}
/** A 64x64 "strip": four quarters with distinct, non-uniform patterns. */
function makeStrip(): RgbImage {
  const s = newImage(64, 64, [0, 0, 0]);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const q = (x >= 32 ? 1 : 0) + (y >= 32 ? 2 : 0);
    const t = (x * 7 + y * 13 + q * 50) & 255;
    setPx(s, x, y, q === 0 ? [t, 40, 40] : q === 1 ? [40, t, 40] : q === 2 ? [40, 40, t] : [t, t, 40]);
  }
  return s;
}
const HERO: [number, number, number] = [255, 136, 0];
const PAGE_BG: [number, number, number] = [255, 136, 0];

/* ── harness ──────────────────────────────────────────────────────────────── */

type Row = { suite: string; id: string; what: string; ok: boolean; detail?: string };
const rows: Row[] = [];
let superseded = 0, current = 0;
function record(suite: string, id: string, what: string, ok: boolean, detail?: string) {
  rows.push({ suite, id, what, ok, detail });
  if (!ok) current++;
}

/* A — decoder round trips */
async function suiteDecoder() {
  const W = 13, H = 7;
  const combos: [number, number][] = [[0, 1], [0, 2], [0, 4], [0, 8], [0, 16], [2, 8], [2, 16], [3, 1], [3, 2], [3, 4], [3, 8], [4, 8], [4, 16], [6, 8], [6, 16]];
  const palette: number[] = [];
  for (let i = 0; i < 256; i++) palette.push((i * 3) & 255, (i * 5) & 255, (i * 7) & 255);
  for (const [ct, bd] of combos) {
    const max = (1 << bd) - 1;
    const ch = CHANNELS[ct];
    const sample = (x: number, y: number): number[] => {
      const base = (x * 37 + y * 101) & 0xffff;
      const out: number[] = [];
      for (let c = 0; c < ch; c++) out.push(((base + c * 9973) & 0xffff) % (max + 1));
      return out;
    };
    const expected = (x: number, y: number): number[] => {
      const s = sample(x, y);
      const to8 = (v: number) => (bd === 16 ? v >> 8 : bd < 8 ? Math.round((v * 255) / max) : v);
      if (ct === 0 || ct === 4) { const g = to8(s[0]); return [g, g, g]; }
      if (ct === 3) { const i = s[0]; return [palette[i * 3], palette[i * 3 + 1], palette[i * 3 + 2]]; }
      return [to8(s[0]), to8(s[1]), to8(s[2])];
    };
    const png = await encodePng({ width: W, height: H, colorType: ct, bitDepth: bd, filter: "mixed", sample, palette: ct === 3 ? palette : undefined });
    let ok = true, detail = "";
    try {
      const img = await decodePng(png);
      if (img.width !== W || img.height !== H) { ok = false; detail = `size ${img.width}x${img.height}`; }
      else for (let y = 0; y < H && ok; y++) for (let x = 0; x < W && ok; x++) {
        const e = expected(x, y), g = px(img, x, y);
        if (e[0] !== g[0] || e[1] !== g[1] || e[2] !== g[2]) { ok = false; detail = `(${x},${y}) got ${g} want ${e}`; }
      }
    } catch (e) { ok = false; detail = (e as Error).message; }
    record("A decode", `ct${ct}/bd${bd}`, `colour type ${ct}, ${bd}-bit, filters 0-4 round-trip`, ok, detail);
  }
  // refusals
  const interlaced = await encodePng({ width: 4, height: 4, colorType: 2, bitDepth: 8, filter: 0, sample: () => [1, 2, 3], interlace: 1 });
  await expectThrow("A decode", "interlaced", "Adam7 is refused, not mis-decoded", interlaced, /interlaced/);
  const good = await encodePng({ width: 4, height: 4, colorType: 2, bitDepth: 8, filter: 0, sample: () => [1, 2, 3] });
  await expectThrow("A decode", "truncated", "a cut-off file is refused", good.subarray(0, good.length - 20), /IEND|past the end/);
  await expectThrow("A decode", "not-png", "junk with a .png name is refused", new TextEncoder().encode("hello, i am not a png at all, honest"), /signature/);
}
async function expectThrow(suite: string, id: string, what: string, bytes: Uint8Array, re: RegExp) {
  try { await decodePng(bytes); record(suite, id, what, false, "decoded without error"); }
  catch (e) { const ok = e instanceof PngDecodeError && re.test(e.message); record(suite, id, what, ok, e instanceof Error ? e.message : String(e)); }
}

/* B — quadrants */
type Files = { name: string; bytes: Uint8Array }[];
async function buildComicFixtures() {
  const strip = makeStrip();
  const pw = 32, ph = 32;
  const panels = [crop(strip, 0, 0, pw, ph), crop(strip, pw, 0, 64, ph), crop(strip, 0, ph, pw, 64), crop(strip, pw, ph, 64, 64)];
  const sealed = panels.map((p) => expand(p, 4, HERO)); // 40x40
  const sw = 40;
  const page = (put: [number, number, number][]) => { // [panelIndex, x, y]
    const pg = newImage(sw * 2, sw * 2, PAGE_BG);
    for (const [i, x, y] of put) paste(pg, sealed[i], x, y);
    return pg;
  };
  const correct = page([[0, 0, 0], [1, sw, 0], [2, 0, sw], [3, sw, sw]]);
  const starterOnly = page([[0, 0, 0], [1, sw, 0]]);
  const swapped = page([[0, 0, 0], [1, sw, 0], [3, 0, sw], [2, sw, sw]]);
  const duplicated = page([[0, 0, 0], [1, sw, 0], [2, 0, sw], [2, sw, sw]]);
  const corrupted = page([[0, 0, 0], [1, sw, 0], [2, 0, sw], [3, sw, sw]]);
  setPx(corrupted, sw + 20, 20, [1, 2, 3]); // one interior pixel of the top-right quarter
  const unsealed = newImage(64, 64, PAGE_BG);
  panels.forEach((p, i) => paste(unsealed, p, (i % 2) * pw, Math.floor(i / 2) * ph));
  const sealedFiles: Files = [];
  for (let i = 0; i < 4; i++) sealedFiles.push({ name: `panel${i + 1}_b.png`, bytes: await encodeRgb(sealed[i]) });
  return { sealed, sealedFiles, correct, starterOnly, swapped, duplicated, corrupted, unsealed };
}

const PAGE_RULE = "png_quadrants:comic_page.png,panel1_b.png,panel2_b.png,panel3_b.png,panel4_b.png";
const OLD_PAGE_RULE = "png_valid:comic_page.png"; // shipped rule minus its AST clause
async function gradeFiles(rule: string, files: Files, produced: string[] | undefined) {
  return gradeSolution(rule, { stdout: "", code: "", files, producedNames: produced });
}

async function suiteQuadrants() {
  const fx = await buildComicFixtures();
  const withPage = async (img: RgbImage, rgba = false): Promise<Files> => [...fx.sealedFiles, { name: "comic_page.png", bytes: await encodeRgb(img, rgba) }];
  const PRODUCED = ["comic_page.png"];

  const cases: { id: string; what: string; files: Files; expectOk: boolean; expectMsg?: RegExp[] }[] = [
    { id: "Q1", what: "correct 2x2 page passes", files: await withPage(fx.correct), expectOk: true },
    { id: "Q2", what: "untouched starter (p1/p2 only) fails naming the blank quarters", files: await withPage(fx.starterOnly), expectOk: false, expectMsg: [/bottom-left quarter is still blank/, /bottom-right quarter is still blank/] },
    { id: "Q3", what: "p3/p4 swapped fails saying which panel sits where", files: await withPage(fx.swapped), expectOk: false, expectMsg: [/bottom-left quarter holds panel 4 instead of panel 3/, /bottom-right quarter holds panel 3 instead of panel 4/] },
    { id: "Q4", what: "panel 3 pasted twice fails on the duplicated quarter only", files: await withPage(fx.duplicated), expectOk: false, expectMsg: [/bottom-right quarter holds panel 3 instead of panel 4/, /^(?!.*bottom-left quarter)/] },
    { id: "Q5", what: "one interior pixel wrong in the top-right fails (no tolerance)", files: await withPage(fx.corrupted), expectOk: false, expectMsg: [/top-right quarter doesn't match panel 2/] },
    { id: "Q6", what: "page built from UNSEALED panels fails on geometry, naming the sealed files", files: await withPage(fx.unsealed), expectOk: false, expectMsg: [/is 64×64/, /80×80 page/, /panel1_b\.png/] },
    { id: "Q7", what: "RGBA page with correct content passes (mode normalised)", files: await withPage(fx.correct, true), expectOk: true },
    { id: "Q9", what: "a missing sealed panel is reported as the step-6 prerequisite", files: (await withPage(fx.correct)).filter((f) => f.name !== "panel3_b.png"), expectOk: false, expectMsg: [/sealed panels from the loop step are missing: panel3_b\.png/] },
  ];
  for (const c of cases) {
    const v = await gradeFiles(PAGE_RULE, c.files, PRODUCED);
    let ok = v.ok === c.expectOk;
    if (ok && c.expectMsg) ok = c.expectMsg.every((re) => re.test(v.message ?? ""));
    record("B quadrants", c.id, c.what, ok, v.ok ? "ok" : v.message);
  }
  // Q8 stale: a correct page from an earlier attempt, current run wrote nothing
  const stale = await gradeFiles(PAGE_RULE, await withPage(fx.correct), []);
  record("B quadrants", "Q8", "stale correct page + no-write run fails as 'not written by this Run'", !stale.ok && /wasn't written by this Run/.test(stale.message ?? ""), stale.message);
  // Q10 the direct check API agrees with the grader on the correct page
  const decodedPage = await decodePng(await encodeRgb(fx.correct));
  const decodedPanels = await Promise.all(fx.sealedFiles.map((f) => decodePng(f.bytes)));
  const direct = checkQuadrants(decodedPage, decodedPanels, { page: "comic_page.png", panels: fx.sealedFiles.map((f) => f.name) });
  record("B quadrants", "Q10", "checkQuadrants() direct call passes the correct page", direct.ok);
  // superseded rule: the shipped check accepts the half-empty page
  const old = await gradeFiles(OLD_PAGE_RULE, await withPage(fx.starterOnly), PRODUCED);
  if (!old.ok) superseded++;
  record("B quadrants", "S1", "SUPERSEDED png_valid alone accepts the half-empty page (the shipped defect)", old.ok, old.ok ? "accepted, as it did in production" : "no longer accepted?!");
}

/* C — text bands */
function makeCoverBase(): RgbImage {
  const b = newImage(120, 300, [0, 0, 0]);
  for (let y = 0; y < 300; y++) for (let x = 0; x < 120; x++) setPx(b, x, y, [(x * 3) & 255, (y * 2) & 255, 90]);
  return b;
}
/** "Text": white pixels on rows y0..y1 with a ragged, glyph-like x coverage. */
function writeLine(img: RgbImage, y0: number, y1: number, x0 = 10, x1 = 100) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x + y) % 3 !== 0) setPx(img, x, y, [255, 255, 255]);
}
function clone(img: RgbImage): RgbImage { return { width: img.width, height: img.height, rgb: new Uint8Array(img.rgb) }; }

const COVER_RULE = "png_diff_bands:cover_signed.png,hero.png,3";
async function suiteBands() {
  const base = makeCoverBase();
  const baseFile = { name: "hero.png", bytes: await encodeRgb(base) };
  const variants: { id: string; what: string; make: (c: RgbImage) => void; expectOk: boolean; expectMsg?: RegExp; expectBands: number }[] = [
    { id: "B1", what: "three separated lines pass", make: (c) => { writeLine(c, 20, 40); writeLine(c, 70, 110); writeLine(c, 140, 165); }, expectOk: true, expectBands: 3 },
    { id: "B2", what: "label only (untouched starter) fails: 1 line", make: (c) => { writeLine(c, 20, 40); }, expectOk: false, expectMsg: /has 1 line of text on it, it needs 3/, expectBands: 1 },
    { id: "B3", what: "label + name fails: 2 lines", make: (c) => { writeLine(c, 20, 40); writeLine(c, 70, 110); }, expectOk: false, expectMsg: /has 2 lines of text/, expectBands: 2 },
    { id: "B4", what: "three lines where name and byline OVERLAP fail as 2 (the report's crowding)", make: (c) => { writeLine(c, 20, 40); writeLine(c, 70, 110); writeLine(c, 100, 125); }, expectOk: false, expectMsg: /Two lines drawn on top of each other count as one/, expectBands: 2 },
    { id: "B5", what: "nothing drawn fails as 'looks exactly like'", make: () => {}, expectOk: false, expectMsg: /looks exactly like hero\.png/, expectBands: 0 },
    { id: "B6", what: "a 2-row speck does not count as a line", make: (c) => { writeLine(c, 20, 40); writeLine(c, 70, 110); writeLine(c, 200, 201, 50, 60); }, expectOk: false, expectMsg: /has 2 lines/, expectBands: 2 },
    { id: "B8", what: "a 2-row gap inside one line (dotted i) stays one line", make: (c) => { writeLine(c, 20, 24); writeLine(c, 27, 40); writeLine(c, 70, 110); writeLine(c, 140, 165); }, expectOk: true, expectBands: 3 },
    { id: "B9", what: "lines 4 rows apart are separate lines", make: (c) => { writeLine(c, 20, 40); writeLine(c, 45, 70); writeLine(c, 75, 100); }, expectOk: true, expectBands: 3 },
  ];
  for (const v of variants) {
    const cover = clone(base); v.make(cover);
    const bands = diffBands(base, cover);
    const verdict = await gradeFiles(COVER_RULE, [baseFile, { name: "cover_signed.png", bytes: await encodeRgb(cover) }], ["cover_signed.png"]);
    let ok = verdict.ok === v.expectOk && bands.length === v.expectBands;
    if (ok && v.expectMsg) ok = v.expectMsg.test(verdict.message ?? "");
    record("C bands", v.id, v.what, ok, `bands=${bands.length} ${verdict.ok ? "ok" : verdict.message}`);
  }
  // B7 size mismatch
  const small = newImage(60, 150, [0, 0, 0]);
  const mis = await gradeFiles(COVER_RULE, [baseFile, { name: "cover_signed.png", bytes: await encodeRgb(small) }], ["cover_signed.png"]);
  record("C bands", "B7", "a resized cover is refused with both sizes named", !mis.ok && /60×150/.test(mis.message ?? "") && /120×300/.test(mis.message ?? ""), mis.message);
  // B10 RGBA cover with three lines passes
  const c3 = clone(base); writeLine(c3, 20, 40); writeLine(c3, 70, 110); writeLine(c3, 140, 165);
  const rgba = await gradeFiles(COVER_RULE, [baseFile, { name: "cover_signed.png", bytes: await encodeRgb(c3, true) }], ["cover_signed.png"]);
  record("C bands", "B10", "RGBA cover with three lines passes", rgba.ok, rgba.message);
  // B11 stale: signed cover from before, this run wrote nothing
  const stale = await gradeFiles(COVER_RULE, [baseFile, { name: "cover_signed.png", bytes: await encodeRgb(c3) }], []);
  record("C bands", "B11", "stale signed cover + no-write run fails as 'not written by this Run'", !stale.ok && /wasn't written by this Run/.test(stale.message ?? ""), stale.message);
  // direct check API on the passing cover
  const direct = checkDiffBands(await decodePng(await encodeRgb(c3)), await decodePng(baseFile.bytes), 3, { cover: "cover_signed.png", base: "hero.png" });
  record("C bands", "B12", "checkDiffBands() direct call passes three lines", direct.ok);
  // superseded rule accepts the label-only cover
  const c1 = clone(base); writeLine(c1, 20, 40);
  const old = await gradeFiles("png_valid:cover_signed.png", [baseFile, { name: "cover_signed.png", bytes: await encodeRgb(c1) }], ["cover_signed.png"]);
  if (!old.ok) superseded++;
  record("C bands", "S2", "SUPERSEDED png_valid alone accepts the label-only cover (the shipped defect)", old.ok, old.ok ? "accepted, as it did in production" : "no longer accepted?!");
}

async function main() {
await suiteDecoder();
await suiteQuadrants();
await suiteBands();

console.log("\ngrader semantics — synthetic PNGs through the shipped decoder, checks and gradeSolution\n");
let lastSuite = "";
for (const r of rows) {
  if (r.suite !== lastSuite) { console.log(`  ${r.suite}`); lastSuite = r.suite; }
  console.log(`    ${(r.ok ? "pass" : "FAIL").padEnd(4)} ${r.id.padEnd(9)} ${r.what}`);
  if (!r.ok || r.id.startsWith("S")) console.log(`         ${r.detail ?? ""}`);
}
console.log(`\n  ${current} current failure(s), ${superseded} superseded rule(s) that stopped failing\n`);
if (current > 0 || superseded > 0) { console.error("GRADER-SEMANTICS FAILED"); process.exit(1); }
console.log("ALL GRADER-SEMANTICS CASES PASS");
}
void main();
