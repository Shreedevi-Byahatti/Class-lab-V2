// L4 (fool) / L5 (better) code steps, played as a child builds them, offline local. Usage: <l4|l5> <outDir> [w h]
import { chromium } from "/Users/suneetjagdev/class-lab-ttm-staging/node_modules/playwright/index.mjs";
import { mkdirSync, rmSync } from "node:fs";
const origin = "http://localhost:5244";
const WHICH = process.argv[2]; const OUT = process.argv[3]; rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const [W, H] = [Number(process.argv[4] ?? 1470), Number(process.argv[5] ?? 695)];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H } });
await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin === origin && !u.pathname.startsWith("/api/")) return r.continue(); return r.abort(); });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(9000);
let n = 0; const log = [];
const shot = async (name) => { await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, "0")}-${name}.png` }); };
const tid = async (id, wait = 250) => { await page.getByTestId(id).click(); await page.waitForTimeout(wait); };
const play = async () => { await page.getByRole("button", { name: "Play", exact: true }).click(); await page.waitForTimeout(700); };
const program = () => page.evaluate(() => window.__ws.getTopBlocks(true).map((b) => { const r = (x) => { const s = []; for (; x; x = x.getNextBlock()) { const kids = ["DO"].map((i) => x.getInput(i) ? `{${r(x.getInputTargetBlock(i))}}` : "").join(""); s.push(x.type.replace(/^tester_|^event_when_|^controls_/, "") + kids); } return s.join(" > "); }; return r(b); }));
const text = (id) => page.getByTestId(id).first().textContent().catch(() => null);
const draw = async (shape) => {
  const b = await page.locator(`[data-testid="tester-pad"] canvas`).boundingBox();
  const cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * 0.32;
  const pts = shape === "circle" ? Array.from({ length: 41 }, (_, i) => [cx + r * Math.cos((i / 40) * 2 * Math.PI), cy + r * Math.sin((i / 40) * 2 * Math.PI)])
    : shape === "down" ? [[cx - r, cy - r * 0.8], [cx + r, cy - r * 0.8], [cx, cy + r], [cx - r, cy - r * 0.8]]
    : [[cx, cy - r], [cx + r, cy + r * 0.8], [cx - r, cy + r * 0.8], [cx, cy - r]];
  await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down();
  for (const [x, y] of pts.slice(1)) await page.mouse.move(x, y, { steps: shape === "circle" ? 2 : 10 });
  await page.mouse.up(); await page.waitForTimeout(150);
};
const CAT = { controls_repeat_ext: "Loops", tester_if_fooled: "Decide", tester_save: "Decide", tester_draw_tricky: "Test", tester_ask: "Test", tester_draw_example: "Teach", tester_teach: "Teach", tester_retest: "Teach" };
const drag = async (type, target) => {
  // like a child: tap the category in the rail so its blocks scroll into the palette
  const cat = page.locator(".blocklyToolboxCategory, .blocklyTreeRow").filter({ hasText: CAT[type] }).first();
  if (await cat.count()) { await cat.click(); await page.waitForTimeout(450); }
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
const open = async (lesson, task) => {
  await page.goto(origin + `/projects/${lesson}?bypass=on`); await page.waitForTimeout(3000);
  for (let k = 0; k < 6; k++) { const sk = page.getByText(/^Skip/).first(); if (await sk.isVisible().catch(() => false)) { await sk.click(); await page.waitForTimeout(400); } else break; }
  await page.evaluate((id) => window.__selectTask(id), task); await page.waitForTimeout(1500);
  await shot("concept-slide");
  for (let k = 0; k < 4 && !(await page.getByRole("button", { name: "Play", exact: true }).isVisible().catch(() => false)); k++) {
    const b = page.locator("button:visible").filter({ hasText: /^Next part of this step|^Next →$|Let's try!/ }).last(); if (await b.count()) { await b.click(); await page.waitForTimeout(900); } else break; }
  await page.waitForTimeout(800);
  log.push({ start: await program() });
  await shot("start-flag-only");
};

if (WHICH === "l4") {
  await open("doodle-l4-find-where", "fool-it");
  // built without the if: the first fooling drawing is not kept
  await drag("controls_repeat_ext", { type: "event_when_flag_clicked", slot: "next" });
  await drag("tester_draw_tricky", { type: "controls_repeat_ext", slot: "DO" });
  await drag("tester_ask", { type: "tester_draw_tricky", slot: "next" });
  log.push({ built: await program() }); await shot("built-no-if");
  await play(); await draw("down"); await tid("tester-done", 300); await shot("run1-name");
  await tid("fool-drew-triangle", 2300); await shot("run1-asked");
  log.push({ run1Try1: await text("fool-row-0"), state: await page.getByTestId("fool-row-0").getAttribute("data-row-state") });
  await page.waitForTimeout(1500);
  log.push({ run1: await text("tester-fix"), bug: await text("tester-bug") }); await shot("run1-stopped");
  // add the if, and the save inside it
  await drag("tester_if_fooled", { type: "tester_ask", slot: "next" });
  await drag("tester_save", { type: "tester_if_fooled", slot: "DO" });
  log.push({ fixed: await program() }); await shot("fixed");
  await play();
  for (const [k, shape, named] of [[0, "down", "triangle"], [1, "circle", "circle"], [2, "down", "triangle"]]) {
    await draw(shape); await tid("tester-done", 300); await tid(`fool-drew-${named}`, 2600);
    await page.waitForTimeout(1200);
    log.push({ try: k + 1, row: await page.getByTestId(`fool-row-${k}`).getAttribute("data-row-state"), star: await text(`fool-star-${k}`) });
    if (k === 0) await shot("run2-try1");
  }
  await page.waitForTimeout(1500); await shot("run2-win");
  log.push({ winCard: await page.getByText(/Next Level|You did it/).count(), line: await text("tester-ask") });
} else {
  await open("doodle-l5-make-better", "teach-missing");
  // built without Teach
  await drag("tester_draw_example", { type: "event_when_flag_clicked", slot: "next" });
  await drag("tester_retest", { type: "tester_draw_example", slot: "next" });
  log.push({ built: await program() }); await shot("built-no-teach");
  await play(); await draw("down"); await tid("tester-done", 300); await shot("run1-name");
  await tid("better-name-triangle", 300); await page.waitForTimeout(2800);
  log.push({ run1: await text("tester-fix"), bug: await text("tester-bug") }); await shot("run1-stopped");
  // Teach goes in between
  await drag("tester_teach", { type: "tester_draw_example", slot: "next" });
  log.push({ fixed: await program() });
  await play(); await draw("down"); await tid("tester-done", 300); await tid("better-name-triangle", 300);
  await page.waitForTimeout(1000); await shot("run2-teaching");
  await page.waitForTimeout(3600); await shot("run2-after");
  log.push({ after: await text("better-after"), winCard: await page.getByText(/Next Level|You did it/).count() });
  await page.waitForTimeout(1500); await shot("run2-win");
}
console.log(JSON.stringify({ log, errors: errors.slice(0, 5) }, null, 1));
await browser.close();
