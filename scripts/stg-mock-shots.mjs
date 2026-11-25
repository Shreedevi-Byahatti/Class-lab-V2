// Mock proof for decisions 1 + 3 (2026-11-12): two all-puzzle steps now open their board in Studio, and the
// composed ActivityFrame. Offline client on :5244, teacher view (?bypass=on), 1920x907 (Suneet's Chrome).
// node scripts/stg-mock-shots.mjs <outDir>
import { chromium } from "playwright";
const origin = "http://localhost:5244";
const out = process.argv[2] ?? "/tmp/mock-shots";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 907 } });
await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const shot = async (name) => { await page.screenshot({ path: `${out}/${name}.png` }); console.log("shot", name); };
const open = async (id) => {
  await page.setViewportSize({ width: 1920, height: 907 }); await page.goto(`${origin}/projects/${id}?bypass=on`);
  await sleep(4000);
  const skip = page.getByText(/skip story/i).first();
  if (await skip.isVisible().catch(() => false)) { await skip.click(); await sleep(1500); }
};
// the rail's step card (it carries the XP chip), not the top strip's dots
// (below ~1400px the rail locks later steps even for a teacher, so jump at full width, then measure at the target)
const target = { width: Number(process.argv[3] ?? 1920), height: Number(process.argv[4] ?? 907) };
const step = async (title) => {
  await page.setViewportSize({ width: 1920, height: 907 }); await sleep(500);
  await page.locator("button").filter({ hasText: new RegExp(title) }).filter({ hasText: /XP/ }).first().click(); await sleep(1500);
  await page.setViewportSize(target); await sleep(800);
};
const btn = (re) => page.getByRole("button", { name: re }).first();
const measure = () => page.evaluate(() => {
  const g = document.querySelector("[data-activity-group]"); const f = document.querySelector("[data-activity-frame]");
  if (!g || !f) return null;
  const gr = g.getBoundingClientRect(), fr = f.getBoundingClientRect();
  return { frame: [Math.round(fr.top), Math.round(fr.bottom)], group: [Math.round(gr.top), Math.round(gr.bottom)], emptyAbove: Math.round(gr.top - fr.top), emptyBelow: Math.round(fr.bottom - gr.bottom), scrolls: f.scrollHeight > f.clientHeight + 1, studio: !!document.querySelector("[data-studio-activity]") };
});
const draw = async (shape) => {
  const pad = await page.evaluateHandle(() => [...document.querySelectorAll("canvas")].find((c) => c.offsetParent && getComputedStyle(c).touchAction === "none"));
  const b = await pad.boundingBox(); const cx = b.x + b.width / 2, cy = b.y + b.height / 2, R = Math.min(b.width, b.height) * 0.3;
  const pts = shape === "circle" ? Array.from({ length: 41 }, (_, i) => [cx + R * Math.cos(i / 40 * 2 * Math.PI), cy + R * Math.sin(i / 40 * 2 * Math.PI)])
    : [[cx, cy - R], [cx + R, cy + R * 0.7], [cx - R, cy + R * 0.7], [cx, cy - R]];
  await page.mouse.move(...pts[0]); await page.mouse.down();
  for (const p of pts.slice(1)) await page.mouse.move(p[0], p[1], { steps: shape === "circle" ? 1 : 12 });
  await page.mouse.up(); await sleep(400);
};
const report = {};

// 1 · L5 "Before: test them" → Studio
await open("doodle-l5-make-better");
await step("Before: test them");
await shot("1a-l5-before-labconcepts-story");
report.l5BeforeLetsTry = await btn(/Let's try/).textContent().catch(() => "no Let's try");
await btn(/Let's try/).click(); await sleep(2500);
await shot("1b-l5-before-studio-board"); report.l5Before = await measure();
for (const t of [/My tricky drawing/, /Another one like/, /A circle/]) await page.getByText(t).first().click().catch(() => {});
await sleep(500); await shot("1c-l5-before-studio-picked");

// 2 · L5 "Is it fixed?" → stays in LabConcepts (mixed step), new frame
await step("Is it fixed\\?");
for (let i = 0; i < 3 && !(await page.$("[data-activity-frame]")); i++) { await page.locator("button", { hasText: /^Next\s*→$/ }).first().click(); await sleep(1500); }
await shot("2a-l5-is-it-fixed-new-frame"); report.l5Fixed = await measure();
for (const o of [/^Got better$/, /^Stayed wrong$/, /^Stayed right$/, /^Stayed right$/]) { await btn(o).click(); await sleep(1300); }
await shot("2b-l5-is-it-fixed-sorted"); report.l5FixedSorted = await measure();

// 3 · L2 "Make my examples" → Studio
await open("doodle-l2-make-examples");
await step("Make my examples");
await btn(/Let's try/).click(); await sleep(2500);
await shot("3a-l2-maker-studio-board"); report.l2Maker = await measure();
await draw("circle"); await btn(/My drawing is done/).click(); await sleep(1500);
await shot("3b-l2-maker-studio-name-it"); report.l2MakerName = await measure();

report.errors = errors;
console.log(JSON.stringify(report, null, 1));
await browser.close();
