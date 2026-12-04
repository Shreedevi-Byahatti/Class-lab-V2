// Shoots the two offline teacher views: the 🗝️ key preview and the rail teacher brief. Offline, all /api blocked.
const ROOT = require("path").resolve(__dirname, "../../.."); // the repo root (this kit lives in docs/studio/play-kit)
const { chromium } = require("playwright"); const fs = require("fs");
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true }); const O = "http://localhost:5243";
const keys = ["robo-junior", "robo-big-day-out", "world-cup-penalties", "archery-game", "hero-comic-studio", "planner-blocks"];
const rail = ["doodle-l1-meet-ai", "doodle-l2-make-examples", "doodle-l3-how-it-answers"];
(async () => {
  const b = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}); const ctx = await b.newContext({ viewport: { width: 1470, height: 900 } });
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === O && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 120)));
  for (const id of keys) { await p.goto(`${O}/preview-key.html?lesson=${id}`, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(1500);
    const n = await p.locator("text=/TEACHER KEY|Teacher key|🗝/i").count(); await p.screenshot({ path: `${OUT}/key-${id}.png`, fullPage: true }); console.log("key", id, "key markers", n); }
  for (const id of rail) for (const v of ["teacher", "student"]) { await p.goto(`${O}/preview-teacher-rail.html?lesson=${id}&view=${v}`, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(1200);
    await p.screenshot({ path: `${OUT}/rail-${id}-${v}.png`, fullPage: true }); console.log("rail", id, v); }
  console.log("errors", errs); await b.close();
})();
