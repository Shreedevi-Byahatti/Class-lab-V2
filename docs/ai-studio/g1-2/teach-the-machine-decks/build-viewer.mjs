// Builds lesson-NN/index.html: every slide of a lesson deck on one page, scaled to fit,
// with its teacher notes underneath. Open the result in a browser; nothing is served.
//   node build-viewer.mjs lesson-02        (or no argument: every lesson-* folder)
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ICONS = { Search: "🔍", Star: "⭐", Chat: "💬", Check: "✔️", CheckCircle: "✅", Users: "👥", Lightbulb: "💡", Lock: "🔒", Warning: "⚠️", Home: "🏠", Book: "📖", ThumbsUp: "👍", Tool: "🛠️", Wrench: "🔧", Clock: "⏰", Play: "▶️", Globe: "🌍", Key: "🔑", Verified: "✅", Trust: "🤝", Activity: "📈", Chart: "📊", Code: "💻", Cloud: "☁️", Database: "🗄️", GraduationCap: "🎓", Lightning: "⚡", Link: "🔗", PaperPlane: "✉️", Settings: "⚙️" };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function build(lesson) {
  const dir = join(here, lesson, "project");
  const deck = JSON.parse(readFileSync(join(dir, "deck.json"), "utf8"));
  const fonts = Object.values(deck.faces ?? {}).map((f) => f.href && `<link rel="stylesheet" href="${f.href}">`).filter(Boolean).join("\n");
  const slides = deck.order.map((id, i) => {
    const file = join(dir, "slides", `${id}.html`);
    if (!existsSync(file)) return `<p class="missing">Missing slide: ${id}</p>`;
    let html = readFileSync(file, "utf8");
    const notes = (html.match(/<aside>([\s\S]*?)<\/aside>/) ?? [, ""])[1];
    html = html.replace(/<aside>[\s\S]*?<\/aside>/, "")
      .replace(/\/_blob\/c2c1a47548e50470938e4c045223c231/g, "../assets/concy-wave.webp")
      .replace(/\/_blob\/67062e1de6c1ab9f2894b7bf34183f4d/g, "../assets/labchat-tabs.png")
      .replace(/<x-icon name="(\w+)" style="([^"]*)"><\/x-icon>/g, (_, n, st) => {
        const w = (st.match(/width:(\d+)px/) ?? [, "80"])[1];
        return `<span style="${st};display:inline-flex;align-items:center;justify-content:center;font-size:${Math.round(w * 0.8)}px;line-height:1">${ICONS[n] ?? "●"}</span>`;
      })
      .replace(/<x-shape kind="arrow-(right|up)" style="([^"]*)"><\/x-shape>/g, (_, dir, st) => {
        const color = (st.match(/background:(#[0-9A-Fa-f]+)/) ?? [, "#E8731A"])[1];
        const svg = dir === "up"
          ? `viewBox="0 0 50 100" preserveAspectRatio="none"><path d="M15 100 V40 H0 L25 0 L50 40 H35 V100 Z" fill="${color}"/>`
          : `viewBox="0 0 100 50" preserveAspectRatio="none"><path d="M0 15 H60 V0 L100 25 L60 50 V35 H0 Z" fill="${color}"/>`;
        return `<svg style="${st.replace(/background:[^;]+;?/, "")};flex:none" ${svg}</svg>`;
      });
    return `<div class="slide-box"><div class="num">${i + 1} · ${id}</div><div class="frame"><div class="scaler">${html}</div></div><div class="notes">${esc(notes.trim())}</div></div>`;
  }).join("\n");
  const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(deck.title)}</title>
${fonts}
<style>
body{margin:0;background:#E9E5DD;font-family:system-ui,sans-serif;color:#1E2A44}
header{padding:24px 32px}header h1{margin:0;font-size:28px}header p{margin:6px 0 0;color:#555}
.slide-box{max-width:1280px;margin:0 auto 40px;padding:0 16px}
.num{font-size:13px;color:#666;margin:0 0 6px}
.frame{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.15);background:#fff}
.scaler{position:absolute;top:0;left:0;width:1920px;height:1080px;transform-origin:top left}
.scaler section{position:absolute;inset:0;width:1920px;height:1080px;box-sizing:border-box}
.scaler section *{margin:0;box-sizing:border-box}
.notes{white-space:pre-wrap;font-size:14px;line-height:1.5;background:#FFFDF8;border:1px solid #D8CCB6;border-top:none;border-radius:0 0 10px 10px;padding:12px 16px}
.missing{color:#b00;max-width:1280px;margin:0 auto 40px}
</style></head><body>
<header><h1>${esc(deck.title)}</h1><p>${deck.order.length} slides. Teacher notes are under each slide.</p></header>
${slides}
<script>
function fit(){document.querySelectorAll('.frame').forEach(f=>{f.firstElementChild.style.transform='scale('+(f.clientWidth/1920)+')'})}
addEventListener('resize',fit);fit();
</script></body></html>`;
  writeFileSync(join(here, lesson, "index.html"), page);
  console.log(`${lesson}: ${deck.order.length} slides → ${lesson}/index.html`);
}

const arg = process.argv[2];
const lessons = arg ? [arg] : readdirSync(here).filter((d) => /^lesson-\d+$/.test(d)).sort();
for (const l of lessons) build(l);
