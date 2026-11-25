// L3 code step, the child BUILDS it: the canvas starts with only the flag. Every block is dragged from the palette.
// A forgotten check is caught (run 1), the check is added (one more drag), run 2 makes 3 fair tests and wins.
import { chromium } from "/Users/suneetjagdev/class-lab-ttm-staging/node_modules/playwright/index.mjs";
import { mkdirSync, rmSync } from "node:fs";
const origin = "http://localhost:5244";
const OUT = process.argv[2]; rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const [W, H] = [Number(process.argv[3] ?? 1470), Number(process.argv[4] ?? 695)];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H } });
await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin === origin && !u.pathname.startsWith("/api/")) return r.continue(); return r.abort(); });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(9000);
let n = 0; const log = [];
const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, "0")}-${name}.png` }); };
const tid = async (id, wait = 250) => { await page.getByTestId(id).click(); await page.waitForTimeout(wait); };
const play = async () => { await page.getByRole("button", { name: "Play", exact: true }).click(); await page.waitForTimeout(700); };
const program = () => page.evaluate(() => window.__ws.getTopBlocks(true).map((b) => { const r = (x) => { const s = []; for (; x; x = x.getNextBlock()) s.push(x.type === "controls_repeat_ext" ? `repeat{${r(x.getInputTargetBlock("DO"))}}` : x.type.replace(/^tester_|^event_when_/, "")); return s.join(" > "); }; return r(b); }));
const pill = async () => page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => e.children.length === 0 && /Same drawing|Nobody checked|thought|Not there yet|Not 3|never asks|Draw first/.test(e.textContent || "")).map((e) => e.textContent.trim()).slice(0, 3));
const draw = async (shape) => {
  const b = await page.locator(`[data-testid="tester-pad"] canvas`).boundingBox();
  const cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * 0.32;
  const pts = shape === "circle" ? Array.from({ length: 41 }, (_, i) => [cx + r * Math.cos((i / 40) * 2 * Math.PI), cy + r * Math.sin((i / 40) * 2 * Math.PI)])
    : [[cx, cy - r], [cx + r, cy + r * 0.8], [cx - r, cy + r * 0.8], [cx, cy - r]];
  await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down();
  for (const [x, y] of pts.slice(1)) await page.mouse.move(x, y, { steps: shape === "circle" ? 2 : 10 });
  await page.mouse.up(); await page.waitForTimeout(150);
};
const said = async () => ((await page.getByTestId("l3-says").textContent()) ?? "").toLowerCase().match(/circle|triangle/)?.[0];
const drag = async (type, target) => {
  const p = await page.evaluate(([type, target]) => {
    const w = window.__ws;
    const src = (w.getFlyout?.() ?? w.getToolbox().getFlyout()).getWorkspace();
    const b = src.getAllBlocks(false).find((x) => x.type === type);
    const t = w.getAllBlocks(false).find((x) => x.type === target.type);
    const c = target.slot === "DO" ? t.getInput("DO").connection : t.nextConnection;
    const at = (blk, conn) => { const r = blk.getSvgRoot().getBoundingClientRect(); const xy = blk.getRelativeToSurfaceXY(); const s = blk.workspace.scale; return { x: r.left + (conn.x - xy.x) * s, y: r.top + (conn.y - xy.y) * s }; };
    const from = at(b, b.previousConnection), to = at(t, c);
    const r = b.getSvgRoot().getBoundingClientRect();
    return { gx: r.left + 40, gy: r.top + 16, dx: to.x - from.x, dy: to.y - from.y };
  }, [type, target]);
  await page.mouse.move(p.gx, p.gy); await page.mouse.down();
  await page.mouse.move(p.gx + 8, p.gy + 8, { steps: 4 });
  await page.mouse.move(p.gx + p.dx + 6, p.gy + p.dy + 6, { steps: 18 });
  await page.mouse.move(p.gx + p.dx, p.gy + p.dy, { steps: 4 });
  await page.mouse.up(); await page.waitForTimeout(500);
};
const oneTest = async (shape, k) => {
  await draw(shape); await tid("tester-done", 300);
  await tid(`tester-think-${shape}`, 1800);
  const s = await said();
  if (k !== null) { await tid(s === shape ? "tester-fit-fits" : "tester-fit-not", 1300); }
  return s;
};

await page.goto(origin + "/projects/doodle-l3-how-it-answers?bypass=on"); await page.waitForTimeout(3000);
for (let k = 0; k < 6; k++) { const sk = page.getByText(/^Skip/).first(); if (await sk.isVisible().catch(() => false)) { await sk.click(); await page.waitForTimeout(400); } else break; }
await page.evaluate(() => window.__selectTask("test-my-ai")); await page.waitForTimeout(1500);
for (let k = 0; k < 4 && !(await page.getByRole("button", { name: "Play", exact: true }).isVisible().catch(() => false)); k++) {
  const b = page.locator("button:visible").filter({ hasText: /^Next part of this step|^Next →$|Let's try!/ }).last(); if (await b.count()) { await b.click(); await page.waitForTimeout(900); } else break; }
await page.waitForTimeout(800);
log.push({ start: await program() });
await shot("start-only-the-flag");

// the child builds it, forgetting the check
await drag("controls_repeat_ext", { type: "event_when_flag_clicked", slot: "next" });
await drag("tester_draw", { type: "controls_repeat_ext", slot: "DO" });
await drag("tester_think", { type: "tester_draw", slot: "next" });
await drag("tester_ask", { type: "tester_think", slot: "next" });
log.push({ built: await program() });
await shot("built-no-check");

// run 1: the first test runs, then nobody checked
await play(); await oneTest("circle", null); await draw("triangle").catch(() => {}); await page.waitForTimeout(1500);
log.push({ run: 1, pill: await pill() });
await shot("run1-not-checked");

// add the check
await drag("tester_check", { type: "tester_ask", slot: "next" });
log.push({ fixed: await program() });

// run 2: three fair tests
await play();
const results = [];
for (const [k, shape] of [[0, "circle"], [1, "triangle"], [2, "circle"]]) { results.push({ shape, said: await oneTest(shape, k) }); if (k === 1) await shot("run2-two-done"); }
await page.waitForTimeout(1500);
await shot("run2-win");
log.push({ run: 2, results, winCard: await page.getByText(/Next Level|You did it/).count() });
console.log(JSON.stringify({ log, errors: errors.slice(0, 5) }, null, 1));
await browser.close();
