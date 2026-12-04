#!/usr/bin/env node
/**
 * Can a pair of children actually get through the Be-Hatch game?
 *
 * Lesson 1 step 2 is a five-minute partner activity with six phases and two
 * people sharing one device. Nothing else in the repo touches it: typecheck,
 * validate-lessons and the beats render check all pass on a panel whose
 * buttons lead nowhere. So play it — pick a rule, sort by it, swap, place the
 * three test cards, mark them — and assert the screen says the right thing at
 * each turn.
 *
 * Needs a preview server:  cd client && npx vite --port 5199 --strictPort
 *   node scripts/blorp-play-check.mjs
 *  Browser scripts need Playwright's Chromium once per machine: pnpm browsers:install
 */
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
const PORT = process.env.PORT || "5199";
await requirePreviewServer(PORT);

let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

const browser = await launchChromium();
const page = await browser.newPage({ viewport: { width: 900, height: 620 } });
const errs = [];
page.on("pageerror", (e) => errs.push(e.message));
await page.goto(`http://localhost:${PORT}/preview-beats.html?lesson=l1&task=teach-blorp`, { waitUntil: "networkidle" });
await new Promise((r) => setTimeout(r, 2500));

const seen = (re) => page.evaluate((s) => new RegExp(s).test(document.body.innerText), re.source);
const tap = async (label) => { await page.getByLabel(label).click(); await new Promise((r) => setTimeout(r, 70)); };

check("it opens on the Trainer's secret, not on the cards",
  (await seen(/TRAINER ONLY/)) && (await seen(/look away/)));

await page.getByRole("button", { name: "It is alive" }).click();
await new Promise((r) => setTimeout(r, 400));
check("picking a rule hands over to sorting", await seen(/Sort all 8 into two piles/));

// Sort by the chosen rule: alive to pile 1, everything else to pile 2. One
// way to place a card: tap it, then tap its pile.
const SHOTS = process.env.SHOTS || "";
const ALIVE = ["🐟", "🐦", "🐝"];
check("before a card is picked, the line says what to do", await seen(/Tap a card, then tap its pile/));
for (const c of ["🍎", "🍌", "🍇", "🐟", "🐦", "🐝", "🚗", "🚲"]) {
  await tap(`pick ${c}`);
  if (c === "🍎") {
    check("picking a card says where it goes next, and both piles offer to take it",
      (await seen(/Now tap the pile 🍎 goes in\./)) && (await page.getByText("put 🍎 here").count()) === 2);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/hatch-game-picked.png` });
  }
  await tap(`drop ${c} in pile ${ALIVE.includes(c) ? 1 : 2}`);
}
// a placed card is not final: pick it back up (a fruit is not alive, so the
// apple sits in pile 2), then put it back
await tap("pick 🍎 up from pile 2");
check("a placed card can be picked back up and moved", await seen(/Now tap the pile 🍎 goes in\./));
await tap("drop 🍎 in pile 2");
check("the rule can be peeked at without being said aloud", await seen(/peek at my rule/));
await page.getByRole("button", { name: /Sorted/ }).click();
await new Promise((r) => setTimeout(r, 400));
check("the swap is a screen of its own, not a button that changes nothing",
  (await seen(/SWAP SEATS/)) && (await seen(/[Nn]o talking, no pointing/)));

await page.getByRole("button", { name: /I am Hatch/ }).click();
await new Promise((r) => setTimeout(r, 400));
check("whoever is Hatch is told they never heard the rule", await seen(/You never heard the rule/));

for (const [c, n] of [["🐛", 1], ["🍒", 2], ["🛹", 2]]) { await tap(`pick ${c}`); await tap(`drop ${c} in pile ${n}`); }
await page.getByRole("button", { name: /Trainer, check me/ }).click();
await new Promise((r) => setTimeout(r, 400));
check("marking shows WHERE Hatch put each card, so nobody has to remember",
  await seen(/→ PILE [12]/));

for (const c of ["🍒", "🐛", "🛹"]) await tap(`${c} correct`);
await page.getByRole("button", { name: /See what happened/ }).click();
await new Promise((r) => setTimeout(r, 1200));
const end = await page.evaluate(() => document.body.innerText);
check("the reveal names the rule that was never spoken", /THE SECRET RULE WAS/.test(end) && /It is alive/.test(end));
check("and scores the three test cards", /Hatch got 3 of 3 from your piles/.test(end),
  (end.match(/Hatch got .* piles\./) || ["not found"])[0]);
check("no page errors", errs.length === 0, errs.join(" | "));

await browser.close();
console.log(failed ? `\n${failed} FAILED` : "\nA PAIR CAN PLAY THE BE-HATCH GAME END TO END");
process.exit(failed ? 1 : 0);
