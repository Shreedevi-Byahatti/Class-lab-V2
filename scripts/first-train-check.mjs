#!/usr/bin/env node
/**
 * Can a child get through the first look, and does the screen say what
 * happened?
 *
 * Lesson 1 step 3's teaching beat feeds four cards to a mini Hatch and then
 * asks the child, twice, what it will say about a card it has never seen.
 * The first build of this panel passed typecheck, validate-lessons and the
 * render check while teaching nothing anyone could name. So play it: feed,
 * guess right, see the answer and the matched memory, guess again, finish;
 * then guess wrong once and make sure the screen stays honest and kind.
 *
 * Needs a preview server:  cd client && npx vite --port 5199 --strictPort
 *   node scripts/first-train-check.mjs          (SHOTS=<dir> to save screenshots)
 *  Browser scripts need Playwright's Chromium once per machine: pnpm browsers:install
 */
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
const PORT = process.env.PORT || "5199";
const SHOTS = process.env.SHOTS || "";
await requirePreviewServer(PORT);

let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await launchChromium();
const errs = [];

async function open() {
  const page = await browser.newPage({ viewport: { width: 900, height: 620 } });
  page.on("pageerror", (e) => errs.push(e.message));
  await page.goto(`http://localhost:${PORT}/preview-beats.html?lesson=l1&task=first-train`, { waitUntil: "networkidle" });
  await sleep(2500);
  return page;
}
const seen = (page, re) => page.evaluate((s) => new RegExp(s).test(document.body.innerText), re.source);
const feedAll = async (page) => {
  for (const label of ["feed a star card", "feed a heart card", "feed a star card", "feed a heart card"]) {
    await page.getByLabel(label).first().click(); await sleep(90);
  }
};
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/first-train-${name}.png` }); };

// ── the happy path: right both times ──────────────────────────────────────
{
  const page = await open();
  check("it opens on the feed", await seen(page, /Tap every card to FEED Hatch\./));
  await shot(page, "1-feed");
  await feedAll(page);
  check("four fed → a card it has never seen, and a question", (await seen(page, /A card it has NEVER seen\. What will Hatch say\?/)) && (await seen(page, /its 4 memories/)) && (await seen(page, /never seen/)));
  await shot(page, "2-guess");
  await page.getByRole("button", { name: "Hatch will say star" }).click(); await sleep(400);
  check("it answers star, agrees with the child, and lights the memory it matched",
    (await seen(page, /It says ⭐, same as you\./)) && (await seen(page, /closest memory/)) && (await page.getByLabel(/closest memory: a star card/).count()) === 1,
    "the ringed card is a star");
  check("the rule is named as a comparison, not a claim", await seen(page, /It picked the closest memory\. Nobody typed a rule\./));
  await shot(page, "3-reveal-star");
  await page.getByRole("button", { name: "Show it another card" }).click(); await sleep(300);
  check("a second never-seen card, a second guess", await seen(page, /What will Hatch say\?/));
  await page.getByRole("button", { name: "Hatch will say heart" }).click(); await sleep(1400);
  check("the heart: it says heart, and the matched memory is a heart",
    (await seen(page, /It says 💛, same as you\./)) && (await page.getByLabel(/closest memory: a heart card/).count()) === 1);
  check("the payoff is on screen", await seen(page, /It found the rule by ITSELF\. You never typed it\./));
  await shot(page, "4-reveal-heart");
  await page.close();
}

// ── in the REAL beats player: the beat completes ─────────────────────────
// preview-beats mounts every panel with a no-op onDone (preview-beats.tsx:94),
// so "You did it!" can only be seen where ConceptBeats wires it: the workspace.
// Same seed + network stub as check:blipcarry, so nothing reaches a server.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", (e) => errs.push(e.message));
  await page.addInitScript(() => {
    try { localStorage.setItem("class-lab-v1", JSON.stringify({ state: { profile: { handle: "tester", tag: "0001", avatarId: "hero", status: "online", customStatus: "", xp: 0, badges: [], streakDays: 0, lastActiveDay: "", onboarded: true, concepts: {}, credits: { balance: 25, starter: 25 }, theme: "light", density: "compact" }, projects: {} }, version: 0 })); } catch {}
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = String(typeof input === "string" ? input : input.url ?? input);
      if (!url.startsWith("/api")) return real(input, init);
      const json = (b) => new Response(JSON.stringify(b), { status: 200, headers: { "Content-Type": "application/json" } });
      if (url === "/api/state") return json({ projectStates: [] });
      if (url.startsWith("/api/state/")) return json({ projectState: null });
      return json({});
    };
  });
  await page.goto(`http://localhost:${PORT}/projects/blip-l1-hatch`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await sleep(5000);
  // Lesson one opens on its intro overlay (ProjectIntroOverlay: "Begin the
  // story" / "SKIP STORY", not <button>s). Skip the story; the dots sit under it.
  try { await page.getByText(/SKIP STORY/i).first().click({ timeout: 5000 }); } catch {}
  await sleep(1500);
  // A click that does not throw is NOT arrival: the rail also carries decorative
  // step tiles whose only job is to expand the strip, so clicking one "succeeds"
  // while the player stays put. Assert the rail actually MOVED.
  const railStep = async () => (await page.locator("body").innerText()).match(/Step \d+ of \d+/)?.[0] ?? "(no rail)";
  let reached = false;
  let stepDetail = "";
  try {
    await page.getByRole("button", { name: /^Step 3: / }).click({ timeout: 5000 });
    await sleep(2000);
    const rail = await railStep();
    reached = /^Step 3 of /.test(rail);
    if (!reached) stepDetail = `clicked, but the rail still says "${rail}"`;
  } catch (e) {
    stepDetail = `no step-3 control: ${e.message.split("\n")[0]}`;
  }
  check("the real player opens step 3", reached, stepDetail);
  if (reached) {
    // beat 0 is the no-slot scene; the panel is beat 1.
    // The forward control's ACCESSIBLE NAME is "Next part of this step"
    // (ConceptBeats.tsx:761) — that aria-label overrides the visible "Next →",
    // so matching the visible text finds nothing. This click used to sit in a
    // bare try/catch: it silently hit nothing for every run, and the failure
    // surfaced one line later as "the panel is broken". Look for it by name,
    // say so when it is missing, and never blame the panel for a lost selector.
    const next = page.getByRole("button", { name: "Next part of this step" });
    const nextCount = await next.count();
    check("step 3 offers a way to its next beat", nextCount > 0,
      nextCount > 0 ? "" : `no button named "Next part of this step" — the control or its aria-label moved`);
    if (nextCount > 0) { await next.first().click({ timeout: 5000 }); }
    await sleep(1200);
    const onPanel = nextCount > 0 && await seen(page, /Tap every card to FEED Hatch\./);
    check("and reaches the panel", onPanel,
      onPanel ? "" : nextCount === 0 ? "not reached — no forward control to click" : `still on "${await railStep()}", beat text did not change`);
    if (onPanel) {
      await feedAll(page);
      await page.getByRole("button", { name: "Hatch will say star" }).click(); await sleep(400);
      await page.getByRole("button", { name: "Show it another card" }).click(); await sleep(300);
      await page.getByRole("button", { name: "Hatch will say heart" }).click(); await sleep(1600);
      check("the beat completes in the real player", await seen(page, /You did it/));
      await shot(page, "6-workspace-done");
    }
  }
  await page.close();
}

// ── a wrong guess: honest, and nobody is scolded ──────────────────────────
{
  const page = await open();
  await feedAll(page);
  await page.getByRole("button", { name: "Hatch will say heart" }).click(); await sleep(400);
  check("a wrong guess is reported plainly", await seen(page, /You said 💛\. It says ⭐\./));
  check("and the matched memory still shows", (await page.getByLabel(/closest memory: a star card/).count()) === 1);
  await shot(page, "5-wrong-guess");
  await page.close();
}

check("no page errors", errs.length === 0, errs.slice(0, 2).join(" | "));
await browser.close();
console.log(failed ? `\n${failed} FAILED` : "\nA CHILD CAN GET THROUGH THE FIRST LOOK, AND THE SCREEN SAYS WHAT HAPPENED");
process.exit(failed ? 1 : 0);
