// Decisive correctness test for the bundled emoji font:
// every emoji used anywhere in the app MUST fall inside the union of the
// @font-face unicode-ranges we self-host. If any used emoji is outside the
// ranges, it would silently fall back to the OS emoji on that device — the
// exact cross-device bug we're fixing. This test fails loudly in that case.
const fs = require("fs");
const path = require("path");

// ── 1. Parse unicode-range from the generated @font-face CSS ──────────
const css = fs.readFileSync("client/src/fonts-noto-emoji.css", "utf8");
const ranges = [];
for (const m of css.matchAll(/unicode-range:\s*([^;]+);/g)) {
  for (const part of m[1].split(",")) {
    const t = part.trim().replace(/^U\+/i, "");
    if (t.includes("-")) {
      const [a, b] = t.split("-");
      ranges.push([parseInt(a, 16), parseInt(b, 16)]);
    } else {
      const v = parseInt(t, 16);
      ranges.push([v, v]);
    }
  }
}
ranges.sort((a, b) => a[0] - b[0]);
const covered = (cp) => ranges.some(([a, b]) => cp >= a && cp <= b);
console.log(`Parsed ${ranges.length} unicode-range spans from @font-face CSS.`);

// ── 2. Collect every emoji codepoint used across the codebase ─────────
const exts = new Set([".json", ".ts", ".tsx", ".css", ".html"]);
const skipDirs = new Set(["node_modules", "dist", ".git", "fonts"]);
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!skipDirs.has(e.name)) walk(path.join(dir, e.name));
    } else if (exts.has(path.extname(e.name)) && e.name !== "fonts-noto-emoji.css") {
      files.push(path.join(dir, e.name));
    }
  }
})("client/src");

// Emoji = Extended_Pictographic + the joiners/selectors/keycap/flags that
// participate in emoji sequences. We check each codepoint individually.
const emojiCore = /\p{Extended_Pictographic}/u;
const used = new Map(); // codepoint -> example file
for (const f of files) {
  const txt = fs.readFileSync(f, "utf8");
  for (const ch of txt) {
    const cp = ch.codePointAt(0);
    const isEmoji =
      emojiCore.test(ch) ||
      cp === 0xfe0f || cp === 0x200d || cp === 0x20e3 ||
      (cp >= 0x1f1e6 && cp <= 0x1f1ff); // regional indicators
    if (isEmoji && !used.has(cp)) used.set(cp, f);
  }
}
console.log(`Found ${used.size} distinct emoji-related codepoints in source.`);

// ── 3. Check coverage ────────────────────────────────────────────────
const missing = [];
for (const [cp, file] of used) {
  if (!covered(cp)) missing.push({ cp, file });
}

if (missing.length === 0) {
  console.log(`\n✅ PASS: all ${used.size} used emoji codepoints are covered by the bundled font.`);
  process.exit(0);
} else {
  console.log(`\n❌ FAIL: ${missing.length} used emoji NOT covered by bundled font:`);
  for (const { cp, file } of missing) {
    console.log(
      `   U+${cp.toString(16).toUpperCase()}  ${String.fromCodePoint(cp)}  (e.g. ${path.relative("client/src", file)})`,
    );
  }
  process.exit(1);
}
