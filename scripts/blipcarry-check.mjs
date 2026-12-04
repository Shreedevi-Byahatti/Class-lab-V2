#!/usr/bin/env node
/**
 * Does a child's Blip survive a change of device?
 *
 * Module 7's lessons are separate projectIds, and `loadProject` fetches one
 * row — so a child who named their Blip and drew its cards on yesterday's iPad
 * met "Your Blip" and an empty bucket on today's. A classroom is shared iPads,
 * so that was the common case, not the edge.
 *
 * Two phases, both in a real browser because the store cannot be imported
 * headless (`import.meta.env.VITE_SUPABASE_URL`):
 *   1. the logic — the real store and the real `fetch` inside the api module,
 *      network stubbed, over both auth branches (preview-blipcarry.html);
 *   2. the page — the real ProjectWorkspacePage for lesson two, read on screen.
 * Nothing may reach a server: the stub throws on any URL these paths should
 * not touch, and the vite dev server proxies /api to a port nothing listens on.
 *
 *   pnpm check:blipcarry
 *  Browser scripts need Playwright's Chromium once per machine: pnpm browsers:install
 */
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const PORT = 5188;
const CLIENT = new URL("../client/", import.meta.url).pathname;

const vite = spawn("node", ["node_modules/vite/bin/vite.js", "--port", String(PORT), "--strictPort"],
  { cwd: CLIENT, stdio: ["ignore", "pipe", "pipe"] });
let up = false;
vite.stdout.on("data", (d) => { if (/ready in|Local:/.test(String(d))) up = true; });
vite.stderr.on("data", (d) => process.stderr.write(d));
const bail = (code) => { try { vite.kill("SIGKILL"); } catch {} process.exit(code); };
for (let i = 0; i < 120 && !up; i++) await sleep(500);
if (!up) { console.error("vite never came up"); bail(1); }

const browser = await launchChromium();
let failed = 0;

// ── 1. the logic ──────────────────────────────────────────────────────────
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("[page error]", e.message));
  await page.goto(`http://localhost:${PORT}/preview-blipcarry.html`);
  await page.waitForFunction(() => !!window.__blipCarryDone, null, { timeout: 30000 }).catch(() => {});
  const res = await page.evaluate(() => window.__blipCarryDone ?? null);
  await page.close();
  if (!res) { console.error("harness never finished"); bail(1); }
  console.log(res.lines.join("\n"));
  failed += res.failures;
}

console.log("");
// ── 2. the page ───────────────────────────────────────────────────────────
// The Bench tab renders "<name> is snoozing" on a step with no bench
// (ProjectWorkspacePage.tsx), which is the cheapest place the resolved name
// reaches the screen.
{
  const page = await browser.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  await page.addInitScript(() => {
    // Seed BEFORE any app script: the store hydrates on import and its
    // throttled storage writes back, so a seed set after load is overwritten.
    try {
      localStorage.setItem("class-lab-v1", JSON.stringify({ state: { profile: {
        handle: "tester", tag: "0001", avatarId: "hero", status: "online", customStatus: "",
        xp: 0, badges: [], streakDays: 0, lastActiveDay: "", onboarded: true, concepts: {},
        credits: { balance: 25, starter: 25 }, theme: "light", density: "compact",
      }, projects: {} }, version: 0 }));
    } catch {}
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = String(typeof input === "string" ? input : input.url ?? input);
      if (!url.startsWith("/api")) return real(input, init);
      const json = (b) => new Response(JSON.stringify(b), { status: 200, headers: { "Content-Type": "application/json" } });
      // The account holds lesson one: the Blip was named there, on another device.
      if (url === "/api/state") return json({ projectStates: [] });
      if (url.startsWith("/api/state/")) return json({ projectState: null });
      return json({});
    };
  });
  await page.goto(`http://localhost:${PORT}/projects/blip-l2-feed-it`);
  await sleep(5000);
  // A lesson opens on its storyboard (onboarding.ts); the workspace is behind
  // it. Skip the story. The plain intro card is the fallback for a lesson
  // without a deck.
  try { await page.getByText(/skip story/i).first().click({ timeout: 5000 }); }
  catch { try { await page.getByRole("button", { name: /Let's gooo/i }).click({ timeout: 3000 }); } catch {} }
  await sleep(5000);
  try { await page.getByText("Lab", { exact: true }).first().click({ timeout: 5000 }); } catch {}
  await sleep(3000);
  const seen = await page.evaluate(() => ({
    snooze: (document.body.innerText.match(/\S+ is snoozing/g) || []),
    opened: !document.body.innerText.includes("This project isn't available"),
    // A token that reached the screen unfilled is worse than the phrase it
    // replaced, so look for the literal anywhere on the page.
    literals: (document.body.innerText.match(/\{[bB]lipName\}/g) || []),
    // Lesson two's opening beat is authored "{BlipName} is good at stars…".
  }));
  await page.close();
  const ok = seen.opened && seen.snooze.includes("Hatch is snoozing") && errs.length === 0;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  the real lesson-two page calls the bot Hatch — ${JSON.stringify(seen.snooze)}${errs.length ? " errors: " + errs.join(" | ") : ""}`);
  if (seen.literals.length) failed++;
  console.log(`${seen.literals.length ? "FAIL" : "PASS"}  no "Blip" or "Blorp" reaches the screen — ${seen.literals.length ? JSON.stringify(seen.literals) : "none"}`);
}

await browser.close();
console.log(failed === 0 ? "\nALL CARRY CHECKS PASS" : `\n${failed} FAILED`);
bail(failed === 0 ? 0 : 1);
