// Before/after the drag engine fix (2026-11-12), same child actions on the L2 "Could the picture AI ever
// say it?" sort. Old engine on :5245 (a clean copy of ea2f8f45), new on :5244. 1920x907, teacher view.
// node scripts/stg-drag-engine-compare.mjs <outDir>
import { chromium } from "playwright";
const out = process.argv[2] ?? "/tmp/drag-compare";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const results = {};
for (const [tag, origin] of [["old", "http://localhost:5245"], ["new", "http://localhost:5244"]]) {
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 907 } })).newPage();
  await page.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
  const shot = (n) => page.screenshot({ path: `${out}/${tag}-${n}.png` });
  const openBoard = async () => {
    await page.goto(`${origin}/projects/doodle-l2-make-examples?bypass=on`); await sleep(4000);
    const skip = page.getByText(/skip story/i).first(); if (await skip.isVisible().catch(() => false)) { await skip.click(); await sleep(1200); }
    await page.locator("button").filter({ hasText: /What is an example\?/ }).filter({ hasText: /XP/ }).first().click(); await sleep(1500);
    for (let i = 0; i < 8 && !(await page.locator('[data-activity-task="Could the picture AI ever say it?"]').count()); i++) {
      const rev = page.locator("button", { hasText: /^👀/ }).first();
      if (await rev.isVisible().catch(() => false)) { await rev.click(); await sleep(1200); continue; }
      await page.locator("button", { hasText: /^Next\s*→$/ }).first().click(); await sleep(1200);
    }
    await sleep(600);
  };
  const box = async (sel) => page.locator(sel).first().boundingBox();
  const state = () => page.evaluate(() => ({
    bank: [...document.querySelectorAll("[data-drag-piece]")].map((e) => e.getAttribute("data-drag-piece") + (e.getAttribute("aria-pressed") === "true" ? "(picked)" : "")),
    never: document.querySelector('[data-drop-slot="never"]')?.innerText.replace(/\s+/g, " ").trim(),
    could: document.querySelector('[data-drop-slot="could"]')?.innerText.replace(/\s+/g, " ").trim(),
    hint: [...document.querySelectorAll("[role=status]")].map((e) => e.innerText.trim()).filter(Boolean)[0] ?? null,
    ghost: !!document.querySelector("[data-drag-ghost]"),
  }));
  const r = {};

  // 1 · a missed drag: "fish" let go on empty white space, then a tap on the Never box
  await openBoard();
  let p = await box('[data-drag-piece="fish"]');
  await page.mouse.move(p.x + p.width / 2, p.y + p.height / 2); await page.mouse.down();
  await page.mouse.move(p.x + p.width / 2 - 260, p.y - 120, { steps: 14 });
  await shot("1a-dragging"); await page.mouse.up(); await sleep(60);
  r.missJustAfter = await state(); await shot("1b-just-let-go");
  await sleep(400); r.missAfter = await state();
  const nev = await box('[data-drop-slot="never"]');
  await page.mouse.click(nev.x + nev.width / 2, nev.y + nev.height / 2); await sleep(700);
  r.tapNeverAfterMiss = await state(); await shot("1c-then-tapped-never");

  // 2 · a big card grabbed near its RIGHT edge: the finger ends past the Never box, the card mostly over it
  await openBoard();
  p = await box('[data-drag-piece="house"]');
  const n2 = await box('[data-drop-slot="never"]');
  const gx = p.x + p.width - 10, gy = p.y + p.height / 2;
  await page.mouse.move(gx, gy); await page.mouse.down();
  await page.mouse.move(n2.x + n2.width + 12, n2.y + n2.height / 2, { steps: 16 });
  await shot("2a-edge-grab-over-box"); await page.mouse.up(); await sleep(500);
  r.edgeGrab = await state(); await shot("2b-edge-grab-result");

  // 3 · a light press (moves 3px): does a drag copy flicker up?
  await openBoard();
  p = await box('[data-drag-piece="circle"]');
  await page.mouse.move(p.x + p.width / 2, p.y + p.height / 2); await page.mouse.down();
  await page.mouse.move(p.x + p.width / 2 + 3, p.y + p.height / 2 + 2);
  r.pressGhost = (await state()).ghost; await shot("3a-light-press");
  await page.mouse.up(); await sleep(300); r.afterLightPress = await state();

  // 4 · tap-to-place still works: tap "circle" (picked above), then tap the box it belongs in
  const c4 = await box('[data-drop-slot="could"]');
  await page.mouse.click(c4.x + c4.width / 2, c4.y + c4.height / 2); await sleep(700);
  r.tapToPlace = await state(); await shot("4-tap-to-place");
  results[tag] = r;
  await page.close();
}
console.log(JSON.stringify(results, null, 1));
await browser.close();
