/**
 * pngDecode — a dependency-free PNG reader that yields 8-bit RGB pixels.
 *
 * The grader needs to LOOK at what a step produced (which quarter of the comic
 * page is still blank, how many lines of text landed on the cover), and a
 * signature check cannot do that. This module is intentionally free of browser
 * and pyodide imports so the same code runs in the workspace grader and in the
 * node eval scripts.
 *
 * Supported: colour types 0/2/3/4/6, bit depths 1/2/4/8/16, non-interlaced,
 * all five scanline filters. Alpha is dropped (paste() without a mask ignores
 * it too, so an RGBA page compares equal to RGB panels), 16-bit samples keep
 * their high byte, sub-byte grey is scaled to 0..255. Adam7 interlacing is
 * refused with a clear error rather than mis-decoded: Pillow never writes it by
 * default, and a wrong pixel grid would grade the wrong picture. CRCs are not
 * verified; a corrupt stream surfaces as a bad filter byte or a short buffer.
 */

export type RgbImage = {
  width: number;
  height: number;
  /** width * height * 3 bytes, row-major, no padding. */
  rgb: Uint8Array;
};

export class PngDecodeError extends Error {}

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** A 1120×1120 page is 1.25M pixels; this leaves room for a 4k poster and
 *  stops a hostile header from asking for gigabytes. */
const MAX_PIXELS = 40_000_000;

const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

function u32(b: Uint8Array, p: number): number {
  return ((b[p] << 24) >>> 0) + (b[p + 1] << 16) + (b[p + 2] << 8) + b[p + 3];
}

async function inflate(zlibBytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new PngDecodeError("this browser can't unpack PNG data (no DecompressionStream)");
  }
  const ds = new DecompressionStream("deflate");
  // Consume BEFORE writing: a single large chunk can stall on backpressure if
  // nothing is reading the other end yet.
  const drained = new Response(ds.readable).arrayBuffer();
  const writer = ds.writable.getWriter();
  await writer.write(zlibBytes);
  await writer.close();
  return new Uint8Array(await drained);
}

/** Undo the per-row filter. `bpp` is the filter unit in whole bytes (>= 1). */
function unfilter(raw: Uint8Array, height: number, stride: number, bpp: number): Uint8Array {
  if (raw.length < (stride + 1) * height) {
    throw new PngDecodeError(`image data is short (${raw.length} of ${(stride + 1) * height} bytes)`);
  }
  const out = new Uint8Array(stride * height);
  let ip = 0;
  for (let y = 0; y < height; y++) {
    const ft = raw[ip++];
    if (ft > 4) throw new PngDecodeError(`bad filter byte ${ft} on row ${y}`);
    const o = y * stride;
    const prev = o - stride;
    for (let x = 0; x < stride; x++) {
      const cur = raw[ip++];
      const a = x >= bpp ? out[o + x - bpp] : 0;
      const b = y > 0 ? out[prev + x] : 0;
      const c = x >= bpp && y > 0 ? out[prev + x - bpp] : 0;
      let v: number;
      switch (ft) {
        case 0: v = cur; break;
        case 1: v = cur + a; break;
        case 2: v = cur + b; break;
        case 3: v = cur + ((a + b) >> 1); break;
        default: {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          v = cur + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
        }
      }
      out[o + x] = v & 0xff;
    }
  }
  return out;
}

/** Read sample `i` of a row at `bitDepth` bits (1/2/4 → packed, 8/16 → bytes). */
function sampleAt(row: Uint8Array, rowStart: number, i: number, bitDepth: number): number {
  if (bitDepth === 8) return row[rowStart + i];
  if (bitDepth === 16) return row[rowStart + i * 2]; // high byte
  const bitPos = i * bitDepth;
  const byte = row[rowStart + (bitPos >> 3)];
  const shift = 8 - bitDepth - (bitPos & 7);
  return (byte >> shift) & ((1 << bitDepth) - 1);
}

export async function decodePng(bytes: Uint8Array): Promise<RgbImage> {
  if (bytes.length < 8 + 25) throw new PngDecodeError("file is too short to be a PNG");
  for (let i = 0; i < 8; i++) if (bytes[i] !== SIGNATURE[i]) throw new PngDecodeError("missing PNG signature");

  let width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
  let palette: Uint8Array | null = null;
  const idat: Uint8Array[] = [];
  let sawIhdr = false, sawIend = false;

  let p = 8;
  while (p + 8 <= bytes.length) {
    const len = u32(bytes, p);
    const type = String.fromCharCode(bytes[p + 4], bytes[p + 5], bytes[p + 6], bytes[p + 7]);
    const dataStart = p + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > bytes.length) throw new PngDecodeError(`chunk ${type} runs past the end of the file`);
    const data = bytes.subarray(dataStart, dataEnd);
    if (type === "IHDR") {
      if (len !== 13) throw new PngDecodeError("bad IHDR length");
      width = u32(data, 0);
      height = u32(data, 4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
      sawIhdr = true;
    } else if (type === "PLTE") {
      palette = data;
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      sawIend = true;
      break;
    }
    p = dataEnd + 4; // skip CRC
  }
  if (!sawIhdr) throw new PngDecodeError("no IHDR chunk");
  if (!sawIend) throw new PngDecodeError("no IEND chunk (file cut off?)");
  if (!(colorType in CHANNELS)) throw new PngDecodeError(`unsupported colour type ${colorType}`);
  if (![1, 2, 4, 8, 16].includes(bitDepth)) throw new PngDecodeError(`unsupported bit depth ${bitDepth}`);
  if (bitDepth < 8 && colorType !== 0 && colorType !== 3) throw new PngDecodeError(`bit depth ${bitDepth} is invalid for colour type ${colorType}`);
  if (interlace !== 0) throw new PngDecodeError("interlaced PNGs aren't supported");
  if (width === 0 || height === 0) throw new PngDecodeError("zero-sized image");
  if (width * height > MAX_PIXELS) throw new PngDecodeError(`image is too large to inspect (${width}×${height})`);
  if (colorType === 3 && !palette) throw new PngDecodeError("palette image without a PLTE chunk");
  if (idat.length === 0) throw new PngDecodeError("no image data");

  let total = 0;
  for (const c of idat) total += c.length;
  const joined = new Uint8Array(new ArrayBuffer(total)); // ArrayBuffer-backed: WritableStream wants a BufferSource
  let off = 0;
  for (const c of idat) { joined.set(c, off); off += c.length; }

  const channels = CHANNELS[colorType];
  const bitsPerPixel = channels * bitDepth;
  const stride = Math.ceil((width * bitsPerPixel) / 8);
  const bpp = Math.max(1, bitsPerPixel >> 3);
  const raw = unfilter(await inflate(joined), height, stride, bpp);

  const rgb = new Uint8Array(width * height * 3);
  const greyScale = bitDepth < 8 ? 255 / ((1 << bitDepth) - 1) : 1;
  for (let y = 0; y < height; y++) {
    const rs = y * stride;
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 3;
      switch (colorType) {
        case 0: {
          const g = Math.round(sampleAt(raw, rs, x, bitDepth) * greyScale);
          rgb[o] = g; rgb[o + 1] = g; rgb[o + 2] = g;
          break;
        }
        case 4: {
          const g = sampleAt(raw, rs, x * 2, bitDepth);
          rgb[o] = g; rgb[o + 1] = g; rgb[o + 2] = g;
          break;
        }
        case 3: {
          const idx = sampleAt(raw, rs, x, bitDepth);
          if (idx * 3 + 2 >= palette!.length) throw new PngDecodeError(`palette index ${idx} out of range`);
          rgb[o] = palette![idx * 3]; rgb[o + 1] = palette![idx * 3 + 1]; rgb[o + 2] = palette![idx * 3 + 2];
          break;
        }
        default: {
          // 2 = RGB, 6 = RGBA; alpha (if any) is dropped.
          const base = x * channels;
          rgb[o] = sampleAt(raw, rs, base, bitDepth);
          rgb[o + 1] = sampleAt(raw, rs, base + 1, bitDepth);
          rgb[o + 2] = sampleAt(raw, rs, base + 2, bitDepth);
        }
      }
    }
  }
  return { width, height, rgb };
}
