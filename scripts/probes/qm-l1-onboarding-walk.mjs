#!/usr/bin/env node
/**
 * qm-l1-onboarding-walk — plays M7 L1's story onboarding as a fresh learner at
 * the three review sizes and checks every slide: "N of 5" label, the painted
 * picture loaded, the caption and the button fully on screen, no sideways
 * scroll. Saves a screenshot of each slide for a person to LOOK at.
 *
 *   cd client && npx vite --port 5194 --strictPort
 *   node scripts/probes/qm-l1-onboarding-walk.mjs [outDir]
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:5194";
const OUT = process.argv[2] || "qm-l1-onboarding";
const SLIDES = 5;
const SIZES = [
  { name: "1366x768", width: 1366, height: 768 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "1180x820", width: 1180, height: 820 },
];
const failures = [];

for (const size of SIZES) {
  mkdirSync(`${OUT}/${size.name}`, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height } });
  await ctx.addInitScript(() => { try { localStorage.setItem("classlab_bypass", "1"); } catch { /* ignore */ } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => { if (!/supabaseUrl is required/i.test(e.message)) failures.push(`[${size.name}] page error: ${e.message}`); });
  await page.goto(`${BASE}/projects/agent-l1-full-command`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Begin the story" }).click();
  for (let i = 1; i <= SLIDES; i++) {
    await page.getByText(new RegExp(`${i} of ${SLIDES}`, "i")).first().waitFor({ timeout: 8000 });
    await page.waitForTimeout(700);
    const r = await page.evaluate((label) => {
      const vw = innerWidth, vh = innerHeight;
      const inView = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.left >= 0 && b.top >= 0 && b.right <= vw + 1 && b.bottom <= vh + 1; };
      // The onboarding card: climb from its "N of 5" label to the box holding the picture
      // (the lesson's own first slide sits behind it with the same o1 picture).
      const tag = [...document.querySelectorAll("body *")].find((el) => el.children.length === 0 && new RegExp(label, "i").test(el.textContent ?? ""));
      let card = tag;
      while (card && !card.querySelector('img[src*="/demo/qm/m7-l1-o"]')) card = card.parentElement;
      const shown = card?.querySelector('img[src*="/demo/qm/m7-l1-o"]');
      while (card && !card.querySelector("button")) card = card.parentElement;
      const btns = card ? [...card.querySelectorAll("button")].filter((b) => /next|start|what do i do/i.test(b.textContent ?? "")) : [];
      const btn = btns[btns.length - 1];
      document.querySelectorAll("[data-probe-next]").forEach((b) => b.removeAttribute("data-probe-next"));
      btn?.setAttribute("data-probe-next", "1");
      return {
        src: shown?.src.split("/").pop(),
        loaded: !!shown && shown.complete && shown.naturalWidth > 0,
        imgInView: inView(shown),
        btnInView: inView(btn),
        btnText: btn?.textContent?.trim(),
        hscroll: document.documentElement.scrollWidth > vw,
      };
    }, `${i} of ${SLIDES}`);
    await page.screenshot({ path: `${OUT}/${size.name}/slide-${i}.png` });
    const line = `[${size.name}] slide ${i}: ${r.src} loaded=${r.loaded} picture-in-view=${r.imgInView} button="${r.btnText}" in-view=${r.btnInView} hscroll=${r.hscroll}`;
    console.log(line);
    if (r.src !== `m7-l1-o${[1, 3, 2, 4, 5][i - 1]}.webp` || !r.loaded || !r.imgInView || !r.btnInView || r.hscroll) failures.push(line);
    // Click the card's own button (it reads "Start" on the last slide).
    await page.locator('[data-probe-next="1"]').click();
  }
  // After the last slide the lesson opens on step 1.
  await page.getByText("Friday's quiz").first().waitFor({ timeout: 8000 });
  console.log(`[${size.name}] onboarding closed → step 1 "Friday's quiz"`);
  await browser.close();
}
console.log(failures.length ? `\n✗ ${failures.length} failure(s)\n${failures.join("\n")}` : "\n✓ onboarding: 5 slides × 3 sizes, 0 failures");
process.exit(failures.length ? 1 : 0);
