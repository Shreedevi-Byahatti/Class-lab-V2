const fs = require("fs");
let css = fs.readFileSync("/tmp/noto.css", "utf8");
let i = 0;
css = css.replace(/https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2/g, () => `/fonts/noto-color-emoji/emoji-${i++}.woff2`);
const header = [
  "/* Noto Color Emoji (COLRv1) - self-hosted for cross-device consistency.",
  " * The whole app uses emoji AS its artwork (rocket, unicorn, rocks...).",
  " * Without a bundled emoji font each OS renders its own set: Apple emoji",
  " * on a Mac, Google/Noto on a Chromebook, Microsoft on Windows. Bundling",
  " * Noto makes the artwork identical on every device.",
  " * Generated from Google Fonts CSS (v39); files in public/fonts/noto-color-emoji/.",
  " */",
  "",
  "",
].join("\n");
fs.writeFileSync("client/src/fonts-noto-emoji.css", header + css);
console.log("wrote client/src/fonts-noto-emoji.css; replaced", i, "urls");
