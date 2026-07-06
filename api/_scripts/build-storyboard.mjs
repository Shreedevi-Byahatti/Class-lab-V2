// Build a static storyboard for L4/L5 so assets can be reviewed WITHOUT running
// the app (no prod). For each beat: real image thumbnail (green) or CSS-scene
// placeholder (amber). Output: storyboard-l4-l5.html at repo root (open via file://).
import { readFileSync, writeFileSync } from "node:fs";

const LESSONS = [
  { id: "tiny-l4-events", title: "Lesson 4 — Events (the dripping sink)" },
  { id: "tiny-l5-conditionals", title: "Lesson 5 — Conditionals (past the cat)" },
];
const root = new URL("../../", import.meta.url).pathname; // repo root

function exists(webPath) {
  try { readFileSync(root + "client/public" + webPath); return true; } catch { return false; }
}

let cards = 0, real = 0, css = 0, missing = 0;
let body = "";
for (const L of LESSONS) {
  const j = JSON.parse(readFileSync(root + `client/src/data/projects/${L.id}.json`, "utf8"));
  body += `<h2>${L.title}</h2>`;
  for (const t of j.tasks || []) {
    const beats = t.theory?.beats || [];
    if (!beats.length) continue;
    body += `<h3>${t.title || t.id} <span class="stepid">${t.id}</span></h3><div class="row">`;
    for (const b of beats) {
      cards++;
      const cap = (b.caption || b.say || b.text || "").replace(/\*\*/g, "");
      if (b.image) {
        const ok = exists(b.image);
        ok ? real++ : missing++;
        body += `<figure class="${ok ? "real" : "miss"}">${ok
          ? `<img src="client/public${b.image}" loading="lazy">`
          : `<div class="ph miss">MISSING FILE<br>${b.image}</div>`}<figcaption><b>image</b> ${cap}</figcaption></figure>`;
      } else if (b.scene) {
        css++;
        body += `<figure class="css"><div class="ph css">CSS scene<br><code>${b.scene}</code></div><figcaption><b>scene</b> ${cap}</figcaption></figure>`;
      } else {
        body += `<figure class="none"><div class="ph none">text / emoji only</div><figcaption>${cap}</figcaption></figure>`;
      }
    }
    body += `</div>`;
  }
}

const html = `<!doctype html><meta charset="utf8"><title>L4/L5 storyboard</title>
<style>
  body{font:15px/1.5 -apple-system,system-ui,sans-serif;background:#12121a;color:#e6e6ef;margin:0;padding:28px 32px}
  h1{font-size:22px;margin:0 0 4px} h2{margin:34px 0 6px;font-size:19px;border-bottom:1px solid #333;padding-bottom:6px}
  h3{margin:20px 0 8px;font-size:14px;color:#b7b7c8;font-weight:600} .stepid{color:#666;font-weight:400;font-size:11px}
  .legend{color:#9a9ab0;font-size:13px;margin-bottom:8px}
  .row{display:flex;flex-wrap:wrap;gap:12px}
  figure{margin:0;width:230px;background:#1c1c26;border-radius:10px;overflow:hidden;border:2px solid transparent}
  figure.real{border-color:#3ecf8e} figure.css{border-color:#e6a23c} figure.miss{border-color:#f04a5a} figure.none{border-color:#555}
  img{width:100%;height:130px;object-fit:cover;display:block}
  .ph{height:130px;display:grid;place-items:center;text-align:center;font-size:12px;padding:8px}
  .ph.css{background:#2a2418;color:#e6a23c} .ph.miss{background:#2a1818;color:#f04a5a} .ph.none{background:#20202a;color:#888}
  code{background:#000;padding:1px 5px;border-radius:4px;color:#e6a23c}
  figcaption{padding:8px 10px;font-size:12px;color:#c7c7d6} figcaption b{color:#8a8a9a;font-weight:600;text-transform:uppercase;font-size:10px;margin-right:5px}
</style>
<h1>L4 / L5 storyboard — asset review</h1>
<div class="legend"><b style="color:#3ecf8e">■ real image</b> &nbsp; <b style="color:#e6a23c">■ CSS scene (placeholder)</b> &nbsp; <b style="color:#f04a5a">■ missing file</b> &nbsp; <b style="color:#888">■ text/emoji</b><br>
${cards} beats · <b style="color:#3ecf8e">${real} real images</b> · <b style="color:#e6a23c">${css} CSS-scene placeholders</b> · <b style="color:#f04a5a">${missing} missing</b></div>
${body}`;

writeFileSync(root + "storyboard-l4-l5.html", html);
console.log(`storyboard-l4-l5.html written — ${cards} beats: ${real} real, ${css} CSS placeholders, ${missing} missing`);
