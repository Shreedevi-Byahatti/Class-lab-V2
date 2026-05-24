#!/usr/bin/env node
// One-off recut: nano-banana-2 returned 2×4 grids for sets a/b/c (8 cells)
// and a 1×6 grid for set-d, instead of the strict 1×6 we asked for. So we
// re-address each desired icon by (row, col) within its strip and re-extract
// from the cached PNGs in /tmp. No new fal.ai calls.

import { mkdir } from "node:fs/promises";
import sharp from "sharp";

// strip: name in /tmp/wizard-icons-{name}.png
// rows, cols: grid the model actually produced (NOT what we asked for)
// row, col: 0-indexed cell within that grid for this output
const OUTPUTS = [
  // ── set-a (2 rows × 4 cols) ──
  { strip: "set-a", rows: 2, cols: 4, row: 0, col: 0, file: "step-image.png"     }, // pink photo frame
  { strip: "set-a", rows: 2, cols: 4, row: 0, col: 1, file: "step-idea.png"      }, // gold bulb
  { strip: "set-a", rows: 2, cols: 4, row: 0, col: 2, file: "step-style.png"     }, // purple palette
  { strip: "set-a", rows: 2, cols: 4, row: 0, col: 3, file: "step-review.png"    }, // rainbow sparkles
  { strip: "set-a", rows: 2, cols: 4, row: 1, col: 1, file: "aspect-square.png"  }, // green square
  { strip: "set-a", rows: 2, cols: 4, row: 1, col: 3, file: "aspect-wide.png"    }, // blue monitor

  // ── set-b (2 rows × 4 cols) ──
  { strip: "set-b", rows: 2, cols: 4, row: 0, col: 0, file: "aspect-tall.png"    }, // smartphone
  { strip: "set-b", rows: 2, cols: 4, row: 0, col: 1, file: "aspect-classic.png" }, // CRT TV
  { strip: "set-b", rows: 2, cols: 4, row: 0, col: 2, file: "aspect-portrait.png"}, // pink portrait frame
  { strip: "set-b", rows: 2, cols: 4, row: 0, col: 3, file: "step-action.png"    }, // red clapperboard
  { strip: "set-b", rows: 2, cols: 4, row: 1, col: 0, file: "length-standard.png"}, // dup clapperboard
  { strip: "set-b", rows: 2, cols: 4, row: 1, col: 1, file: "step-length.png"    }, // stopwatch
  { strip: "set-b", rows: 2, cols: 4, row: 1, col: 2, file: "length-short.png"   }, // lightning bolt

  // ── set-c (2 rows × 4 cols) ──
  { strip: "set-c", rows: 2, cols: 4, row: 0, col: 1, file: "length-long.png"    }, // film reel
  { strip: "set-c", rows: 2, cols: 4, row: 0, col: 2, file: "step-language.png"  }, // puzzle piece
  { strip: "set-c", rows: 2, cols: 4, row: 0, col: 3, file: "step-name.png"      }, // orange tag
  { strip: "set-c", rows: 2, cols: 4, row: 1, col: 1, file: "code-python.png"    }, // green snake
  { strip: "set-c", rows: 2, cols: 4, row: 1, col: 2, file: "code-javascript.png"}, // yellow JS

  // ── set-d (1 row × 6 cols) ──
  { strip: "set-d", rows: 1, cols: 6, row: 0, col: 0, file: "code-html.png"      }, // blue globe
  { strip: "set-d", rows: 1, cols: 6, row: 0, col: 1, file: "code-p5.png"        }, // pink splatter
  { strip: "set-d", rows: 1, cols: 6, row: 0, col: 2, file: "step-inbox.png"     }, // blue inbox-down
  { strip: "set-d", rows: 1, cols: 6, row: 0, col: 3, file: "step-confirm.png"   }, // green check
  { strip: "set-d", rows: 1, cols: 6, row: 0, col: 4, file: "source-device.png"  }, // orange folder
  { strip: "set-d", rows: 1, cols: 6, row: 0, col: 5, file: "source-webcam.png"  }, // purple camera
];

async function trimAndTransparentize(srcBuf, outPath, finalSize = 256) {
  const { data, info } = await sharp(srcBuf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 35 && data[i + 1] < 35 && data[i + 2] < 35) {
      data[i + 3] = 0;
    }
  }
  await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .trim()
    .resize(finalSize, finalSize, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .toFile(outPath);
}

async function main() {
  const outDir = "client/public/icons/wizard";
  await mkdir(outDir, { recursive: true });
  for (const out of OUTPUTS) {
    const src = `/tmp/wizard-icons-${out.strip}.png`;
    const meta = await sharp(src).metadata();
    const cellW = Math.floor(meta.width / out.cols);
    const cellH = Math.floor(meta.height / out.rows);
    const cellBuf = await sharp(src)
      .extract({
        left: out.col * cellW,
        top: out.row * cellH,
        width: cellW,
        height: cellH,
      })
      .png()
      .toBuffer();
    const outPath = `${outDir}/${out.file}`;
    await trimAndTransparentize(cellBuf, outPath, 256);
    console.log(`  → ${outPath}`);
  }
  console.log(`\n✓ Done. ${OUTPUTS.length} wizard icons in ${outDir}/.`);
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
