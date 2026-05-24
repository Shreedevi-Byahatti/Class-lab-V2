#!/usr/bin/env node
// Generates 24 Discord-style wizard icons via fal.ai nano-banana-2.
// 4 strips × $0.04 = $0.16 total, then cut into 24 individual PNGs under
// client/public/icons/wizard/ with the dark backplate replaced by alpha=0
// so each icon renders cleanly on any wizard background.
//
// Run with:
//   FAL_KEY=$(grep ^FAL_KEY= .env.vercel.local | cut -d= -f2-) \
//     node client/scripts/generate-wizard-icons.mjs

import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("FAL_KEY required"); process.exit(1); }

const STYLE =
  "Discord-style achievement icons, all SAME consistent style across all 6 cells: " +
  "circular badge with thick neon outer ring, soft inner glow, gradient backplate, " +
  "vibrant Snap-style palette (electric pinks, purples, yellows, cyans, greens). " +
  "3D rendered with soft-light shading and gentle bloom. " +
  "Plain near-black background (#0a0a14) outside each badge — DARK GAPS between badges. " +
  "No text, no letters, icon only. Horizontal strip of SIX separate badges in a 6-column " +
  "grid, evenly spaced, each badge fully inside its own square cell with a dark gap " +
  "between them. Same camera angle, same lighting, same shading depth for all 6.";

/**
 * 4 strips of 6 icons each = 24 total icons.
 * Each icon has a distinct gradient color so the wizard's icon set feels varied
 * but consistent in style.
 */
const STRIPS = [
  {
    name: "set-a",
    aspect: "16:9",
    prompt:
      `${STYLE} ` +
      `BADGE 1 (pink/magenta backplate): framed picture / photograph icon. ` +
      `BADGE 2 (yellow/gold backplate): glowing light bulb icon. ` +
      `BADGE 3 (purple/violet backplate): paint palette with brushes icon. ` +
      `BADGE 4 (rainbow gradient backplate): magical sparkles / shooting stars icon. ` +
      `BADGE 5 (cyan backplate): perfect square outline icon, geometric. ` +
      `BADGE 6 (blue backplate): widescreen computer monitor icon.`,
  },
  {
    name: "set-b",
    aspect: "16:9",
    prompt:
      `${STYLE} ` +
      `BADGE 1 (indigo backplate): vertical smartphone icon, portrait orientation. ` +
      `BADGE 2 (teal backplate): old CRT television set icon, classic retro shape. ` +
      `BADGE 3 (rose backplate): vertical picture frame icon, portrait orientation. ` +
      `BADGE 4 (red/orange backplate): film clapperboard icon. ` +
      `BADGE 5 (sky-blue backplate): stopwatch with clock face icon. ` +
      `BADGE 6 (electric yellow backplate): single lightning bolt icon.`,
  },
  {
    name: "set-c",
    aspect: "16:9",
    prompt:
      `${STYLE} ` +
      `BADGE 1 (slate-blue backplate): film slate / movie clapperboard icon, slightly different angle. ` +
      `BADGE 2 (deep purple backplate): film reel / movie spool icon. ` +
      `BADGE 3 (green/emerald backplate): jigsaw puzzle piece icon. ` +
      `BADGE 4 (orange backplate): luggage tag with string icon, label shape. ` +
      `BADGE 5 (forest green backplate): coiled snake icon (representing Python), simple cute. ` +
      `BADGE 6 (golden yellow backplate): bold letters JS icon, JavaScript style.`,
  },
  {
    name: "set-d",
    aspect: "16:9",
    prompt:
      `${STYLE} ` +
      `BADGE 1 (azure blue backplate): globe / browser window icon (HTML / web). ` +
      `BADGE 2 (vibrant pink backplate): colorful paint splatter icon (creative coding). ` +
      `BADGE 3 (sapphire blue backplate): inbox tray with downward arrow icon (upload from device). ` +
      `BADGE 4 (mint green backplate): bold checkmark / tick icon. ` +
      `BADGE 5 (warm orange backplate): manila folder icon, half-open. ` +
      `BADGE 6 (lavender backplate): small camera / webcam icon, lens forward.`,
  },
];

/** Output mapping: which cell of which strip becomes which filename. */
const OUTPUTS = [
  // set-a
  { setName: "set-a", col: 0, file: "step-image.png"     },
  { setName: "set-a", col: 1, file: "step-idea.png"      },
  { setName: "set-a", col: 2, file: "step-style.png"     },
  { setName: "set-a", col: 3, file: "step-review.png"    },
  { setName: "set-a", col: 4, file: "aspect-square.png"  },
  { setName: "set-a", col: 5, file: "aspect-wide.png"    },
  // set-b
  { setName: "set-b", col: 0, file: "aspect-tall.png"    },
  { setName: "set-b", col: 1, file: "aspect-classic.png" },
  { setName: "set-b", col: 2, file: "aspect-portrait.png"},
  { setName: "set-b", col: 3, file: "step-action.png"    },
  { setName: "set-b", col: 4, file: "step-length.png"    },
  { setName: "set-b", col: 5, file: "length-short.png"   },
  // set-c
  { setName: "set-c", col: 0, file: "length-standard.png"},
  { setName: "set-c", col: 1, file: "length-long.png"    },
  { setName: "set-c", col: 2, file: "step-language.png"  },
  { setName: "set-c", col: 3, file: "step-name.png"      },
  { setName: "set-c", col: 4, file: "code-python.png"    },
  { setName: "set-c", col: 5, file: "code-javascript.png"},
  // set-d
  { setName: "set-d", col: 0, file: "code-html.png"      },
  { setName: "set-d", col: 1, file: "code-p5.png"        },
  { setName: "set-d", col: 2, file: "step-inbox.png"     },
  { setName: "set-d", col: 3, file: "step-confirm.png"   },
  { setName: "set-d", col: 4, file: "source-device.png"  },
  { setName: "set-d", col: 5, file: "source-webcam.png"  },
];

async function callFal({ prompt, aspect }) {
  const model = "fal-ai/nano-banana-2";
  const submit = await fetch(`https://queue.fal.run/${model}`, {
    method: "POST",
    headers: { "Authorization": `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, ...(aspect ? { aspect_ratio: aspect } : {}) }),
  });
  const sj = await submit.json();
  if (!submit.ok) throw new Error(`submit failed: ${JSON.stringify(sj)}`);
  const requestId = sj.request_id;
  console.log(`  request_id=${requestId}`);
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    let stj;
    try {
      const st = await fetch(`https://queue.fal.run/${model}/requests/${requestId}/status`, {
        headers: { "Authorization": `Key ${FAL_KEY}` },
      });
      const txt = await st.text();
      if (!txt) { console.log(`    [${i}] empty body, retrying`); continue; }
      stj = JSON.parse(txt);
    } catch (e) {
      console.log(`    [${i}] poll error, retrying:`, e.message);
      continue;
    }
    console.log(`    [${i}] ${stj.status}`);
    if (stj.status === "COMPLETED") break;
    if (stj.status === "FAILED") throw new Error(`failed: ${JSON.stringify(stj)}`);
  }
  const r = await fetch(`https://queue.fal.run/${model}/requests/${requestId}`, {
    headers: { "Authorization": `Key ${FAL_KEY}` },
  });
  const rj = await r.json();
  const imageUrl = rj.images?.[0]?.url ?? rj.image?.url;
  if (!imageUrl) throw new Error(`no image url: ${JSON.stringify(rj)}`);
  return imageUrl;
}

/**
 * Replace dark-navy backplate pixels with alpha=0, then trim transparent borders
 * and pad to a clean square. Two-pass approach matches the badge recovery from
 * the prior session.
 */
async function trimAndTransparentize(srcBuf, outPath, finalSize = 256) {
  const { data, info } = await sharp(srcBuf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // Walk pixels: if R,G,B all close to backplate near-black (#0a0a14 ~= 10,10,20),
  // flip alpha to 0. Use a threshold of 35 on each channel which still catches
  // the gradient-darkened gap pixels without eating the dark portions of the
  // icon ring itself.
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 35 && data[i + 1] < 35 && data[i + 2] < 35) {
      data[i + 3] = 0;
    }
  }
  await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .trim() // crop transparent borders
    .resize(finalSize, finalSize, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .toFile(outPath);
}

async function main() {
  const generated = {};
  for (const strip of STRIPS) {
    console.log(`\n=== ${strip.name} ===`);
    const url = await callFal({ prompt: strip.prompt, aspect: strip.aspect });
    const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
    const path = `/tmp/wizard-icons-${strip.name}.png`;
    await writeFile(path, buf);
    console.log(`  → ${path} (${buf.length} bytes)`);
    generated[strip.name] = { url, path, buf };
  }

  console.log("\n=== cutting + trimming ===");
  const outDir = "client/public/icons/wizard";
  await mkdir(outDir, { recursive: true });
  for (const out of OUTPUTS) {
    const src = generated[out.setName].path;
    const meta = await sharp(src).metadata();
    const cellW = Math.floor(meta.width / 6);
    const cellH = meta.height;
    // Extract cell, then run through the transparentize pipeline.
    const cellBuf = await sharp(src)
      .extract({ left: out.col * cellW, top: 0, width: cellW, height: cellH })
      .png()
      .toBuffer();
    const outPath = `${outDir}/${out.file}`;
    await trimAndTransparentize(cellBuf, outPath, 256);
    console.log(`  → ${outPath}`);
  }
  console.log(`\n✓ Done. 24 wizard icons in ${outDir}/.`);
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
