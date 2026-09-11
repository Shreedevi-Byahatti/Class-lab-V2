#!/usr/bin/env node
/**
 * The Modules home (/modules) and the module page (/modules/:id), checked
 * against the rules they were built to (client/src/pages/studioDashboard.css
 * header): state said once, one "You are here", one primary action per
 * screen, fractions never percentages, locked things say in words when they
 * come, fixed lesson-row columns that keep one baseline, and a layout that
 * stacks instead of overflowing at 1000, 760 and 400 wide.
 *
 * Runs the REAL pages twice: seeded through preview-dashboard.html (no auth,
 * no network), then once more inside the real app shell to prove the route,
 * its lazy chunk and the student gate.
 *
 *   pnpm check:dashboard
 *   SHOT_DIR=/tmp/shots pnpm check:dashboard   (also saves screenshots)
 *  Browser scripts need Playwright's Chromium once per machine: pnpm browsers:install
 */
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { mkdirSync } from "node:fs";
import path from "node:path";

const PORT = 5189;
const BASE = `http://localhost:${PORT}`;
const CLIENT = new URL("../client/", import.meta.url).pathname;
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : null;
if (SHOT_DIR) mkdirSync(SHOT_DIR, { recursive: true });

const vite = spawn("node", ["node_modules/vite/bin/vite.js", "--port", String(PORT), "--strictPort"],
  { cwd: CLIENT, stdio: ["ignore", "pipe", "pipe"] });
let up = false;
vite.stdout.on("data", (d) => { if (/ready in|Local:/.test(String(d))) up = true; });
vite.stderr.on("data", (d) => process.stderr.write(d));
const bail = (code) => { try { vite.kill("SIGKILL"); } catch {} process.exit(code); };
for (let i = 0; i < 120 && !up; i++) await sleep(500);
if (!up) { console.error("vite never came up"); bail(1); }

const browser = await chromium.launch();
let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
};
const shot = async (page, name) => { if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, name + ".png"), fullPage: true }); };

/** Open a seeded preview and return page + its visible text. */
async function open(query, width = 1460, height = 900) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.goto(`${BASE}/preview-dashboard.html?${query}`);
  await page.waitForFunction(() => !!window.__dashboardReady, null, { timeout: 30000 });
  await page.waitForSelector(".sd-root", { timeout: 15000 });
  await sleep(400);
  const text = await page.evaluate(() => document.body.innerText);
  return { page, text, errs };
}

// ── 1. Home, mid-module ──────────────────────────────────────────────────
{
  const { page, text: t, errs } = await open("page=home&scenario=mid");
  check("home renders without page errors", errs.length === 0, errs.join(" | "));
  check("exactly one card says You are here", (t.match(/you are here/gi) || []).length === 1);
  check("exactly one primary action on the home", (await page.locator(".sd-btn.primary").count()) === 1);
  check("the band counts classes as a fraction", /3\s+of 9 classes/.test(t));
  check("the band resumes at class 69, step 4", /Class 69 · The New-Eyes Test/.test(t) && /Step 4 of \d+/.test(t));
  check("the band names the lesson in progress", /Now: Lesson 4 · The New-Eyes Test/.test(t));
  check("locked modules say when they come, in words",
    ["Coming after Module 7", "Coming after Module 8", "Coming after Module 9"].every((s) => t.includes(s)));
  check("header counters are fractions", /3\s+of 45 classes/.test(t) && /0\s+of 5 products shipped/.test(t));
  check("no percentage anywhere on the home", !/\d+\s*%/.test(t));
  check("no em-dash reaches the screen", !t.includes("—"));
  await shot(page, "home-1460-mid");
  await page.close();
}

// ── 2. Home, nothing touched ─────────────────────────────────────────────
{
  const { page, text: t, errs } = await open("page=home&scenario=fresh");
  check("fresh home renders without page errors", errs.length === 0, errs.join(" | "));
  check("fresh: the band is Up next and starts the module", /up next/i.test(t) && t.includes("Start module") && /0\s+of 9 classes/.test(t));
  check("fresh: the band points at lesson one", /Next: Lesson 1 · The Hatch/.test(t));
  check("fresh: still exactly one primary action", (await page.locator(".sd-btn.primary").count()) === 1);
  await shot(page, "home-1460-fresh");
  await page.close();
}

// ── 3. Module page, mid-module ───────────────────────────────────────────
{
  const { page, text: t, errs } = await open("page=module&module=how-ai-works&scenario=mid");
  check("module page renders without page errors", errs.length === 0, errs.join(" | "));
  check("hero resumes at step 4 with Continue lesson", /Step 4 of \d+/.test(t) && t.includes("Continue lesson"));
  check("exactly one current row", (await page.locator(".sd-row.is-current").count()) === 1);
  check("exactly one primary action on the module page", (await page.locator(".sd-btn.primary").count()) === 1);
  const labels = await page.$$eval(".sd-row .sd-status .lab", (els) => els.map((e) => e.textContent.trim()));
  const want = ["Completed", "Completed", "Completed", "In progress", "Up next", "Coming soon", "Coming soon", "Coming soon", "Coming soon"];
  check("row states read in order, each said once", JSON.stringify(labels) === JSON.stringify(want), labels.join(", "));
  check("unwritten lessons say so", (t.match(/Not written yet/g) || []).length === 4);
  check("rail counts lessons and steps as fractions", /3\s+\/ 9 lessons/.test(t) && /\d+ \/ \d+ steps/.test(t));
  check("next module is pinned and says when it comes", /next module/i.test(t) && t.includes("Directing AI") && t.includes("Coming after Module 7"));
  const labTops = await page.$$eval(".sd-row .sd-status", (cells) => cells.map((c) => Math.round(c.querySelector(".lab").getBoundingClientRect().top - c.getBoundingClientRect().top)));
  check("status labels share one baseline inside their cell", new Set(labTops).size === 1, labTops.join(","));
  const thumbW = await page.$$eval(".sd-row-thumb", (els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
  check("thumbnails never widen their column", thumbW.every((w) => w === 92), thumbW.join(","));
  const railPinned = await page.evaluate(() => {
    const rail = document.querySelector(".sd-rail"), next = document.querySelector(".sd-nextmod");
    return Math.abs(rail.getBoundingClientRect().bottom - next.getBoundingClientRect().bottom) < 2;
  });
  check("the next-module card sits on the rail's bottom edge", railPinned);
  check("no percentage anywhere on the module page", !/\d+\s*%/.test(t));
  await shot(page, "module-1460-mid");
  await page.close();
}

// ── 4. Module page, everything open is done ──────────────────────────────
{
  const { page, text: t, errs } = await open("page=module&module=how-ai-works&scenario=done");
  check("done: renders without page errors", errs.length === 0, errs.join(" | "));
  check("done: says every open lesson is done, no dangling action", t.includes("Every open lesson is done.") && (await page.locator(".sd-btn.primary").count()) === 0);
  check("done: rail reads 5 / 9 lessons", /5\s+\/ 9 lessons/.test(t));
  await page.close();
}

// ── 5. Layout at 1000, 760 and 400 ───────────────────────────────────────
{
  const { page } = await open("page=home&scenario=mid", 1000, 900);
  const stacked = await page.evaluate(() => {
    const body = document.querySelector(".sd-band-body"), resume = document.querySelector(".sd-band-resume");
    return resume.getBoundingClientRect().top >= body.getBoundingClientRect().bottom - 1;
  });
  check("1000 wide: the band's resume column drops under the copy", stacked);
  await shot(page, "home-1000-mid");
  await page.close();
}
{
  const { page } = await open("page=module&module=how-ai-works&scenario=mid", 1000, 900);
  const oneCol = await page.evaluate(() => {
    const list = document.querySelector(".sd-cols > .sd-panel"), rail = document.querySelector(".sd-rail");
    return rail.getBoundingClientRect().top >= list.getBoundingClientRect().bottom - 1;
  });
  check("1000 wide: the rail drops under the lesson list", oneCol);
  await shot(page, "module-1000-mid");
  await page.close();
}
{
  const { page } = await open("page=home&scenario=mid", 760, 900);
  const fullWidth = await page.$$eval(".sd-grid .sd-card", (cards) => {
    const grid = cards[0].parentElement.getBoundingClientRect().width;
    return cards.every((c) => Math.abs(c.getBoundingClientRect().width - grid) < 2);
  });
  check("760 wide: module cards go one-up", fullWidth);
  await page.close();
}
for (const [query, name] of [["page=home&scenario=mid", "home"], ["page=module&module=how-ai-works&scenario=mid", "module"]]) {
  const { page } = await open(query, 400, 800);
  const over = await page.evaluate(() => { const r = document.querySelector(".sd-root"); return r.scrollWidth - r.clientWidth; });
  check(`400 wide: the ${name} page never scrolls sideways`, over <= 0, `${over}px over`);
  await shot(page, `${name}-400-mid`);
  await page.close();
}

// ── 6. The real app shell: route, lazy chunk, student gate ───────────────
const seedProfile = () => {
  try {
    localStorage.setItem("class-lab-v1", JSON.stringify({ state: { profile: {
      handle: "coder", tag: "0001", avatarId: "hero", status: "online", customStatus: "",
      xp: 0, badges: [], streakDays: 0, lastActiveDay: "", onboarded: true, concepts: {},
      credits: { balance: 600, starter: 600 }, theme: "light", density: "compact",
    }, projects: {} }, version: 0 }));
  } catch {}
  const real = window.fetch;
  window.fetch = async (input, init) => {
    const url = String(typeof input === "string" ? input : input.url ?? input);
    if (!url.startsWith("/api")) return real(input, init);
    return new Response(JSON.stringify({}), { status: 200, headers: { "Content-Type": "application/json" } });
  };
};
{
  const page = await browser.newPage({ viewport: { width: 1460, height: 900 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.addInitScript(seedProfile);
  await page.goto(`${BASE}/modules`);
  await page.waitForSelector(".sd-root", { timeout: 30000 }).catch(() => {});
  await sleep(1500);
  const t = await page.evaluate(() => document.body.innerText);
  check("real app: /modules renders the home inside the chrome", t.includes("Hey, coder") && t.includes("How AI Actually Works"), errs.join(" | "));
  await shot(page, "app-home");
  await page.goto(`${BASE}/modules/how-ai-works`);
  await page.waitForSelector(".sd-hero", { timeout: 30000 }).catch(() => {});
  await sleep(1500);
  const t2 = await page.evaluate(() => document.body.innerText);
  check("real app: /modules/how-ai-works renders the module page", t2.includes("Lessons in this module") && t2.includes("Back to modules"));
  await shot(page, "app-module");
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1460, height: 900 } });
  await page.addInitScript(seedProfile);
  await page.addInitScript(() => {
    localStorage.setItem("classlab_student_token", "check-token");
    localStorage.setItem("classlab_student_info", JSON.stringify({ id: "s1", name: "Sam", classId: "c1", grade: 4, projectId: null, roomName: "Room", teacher: "T", members: [], type: "paid", unlocked: [] }));
  });
  await page.goto(`${BASE}/modules`);
  await sleep(2500);
  check("real app: a student session is bounced off /modules", !page.url().endsWith("/modules"), page.url());
  await page.close();
}

await browser.close();
console.log(failed === 0 ? "\nALL DASHBOARD CHECKS PASS" : `\n${failed} FAILED`);
bail(failed === 0 ? 0 : 1);
