#!/usr/bin/env node
/**
 * doodle-playtest — plays the Teach the Machine bench like a six-year-old, in
 * a real browser, and asserts what the child would SEE.
 *
 * Companion to scripts/doodle-check.ts (headless engine + reducer proofs).
 * This one proves the BENCH: that Add-to needs ink, that Teach wakes up at
 * N and N, that the test pad asks for a human check and records the judgment,
 * that Neither records without a world event, and that the demo shelf runs.
 *
 * MANUAL tool (needs the client dev server + Playwright's Chromium):
 *     pnpm -F @class-lab/client dev --port 5186 --strictPort
 *     pnpm playtest:doodle            # PORT=5186 by default
 * CHROMIUM=/path/to/chromium overrides the browser binary; otherwise
 * Playwright's own download is used (pnpm browsers:install).
 */
let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("doodle-playtest needs Playwright: pnpm browsers:install"); process.exit(2); }

const PORT = process.env.PORT || "5186";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);
const BASE = `http://localhost:${PORT}/preview-doodle.html`;
const SHOTS = process.env.SHOTS; // optional dir for evidence frames

let failures = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`); if (!ok) failures++; };

const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(e.message.slice(0, 200)));
const wins = [];
page.on("console", (m) => { const t = m.text(); if (t.startsWith("WIN ")) wins.push(t.slice(4)); });

async function open(step) {
  await page.goto(`${BASE}?step=${step}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  // the header names whose AI it is: "Concy's AI" (Lesson 1) or "Your AI"
  await page.getByTestId("doodle-bench").waitFor({ timeout: 30000 });
}
// config.declare: say what you drew before Guess
async function declare(id) { await page.getByTestId(`doodle-declare-${id}`).click(); await page.waitForTimeout(80); }
// config.tricky: a wrong try waits for "Add to my Tricky List" / "Not tricky"
async function decide(add = true) {
  if (!(await page.getByTestId("doodle-tricky-decide").count())) return false;
  await page.getByTestId(add ? "doodle-tricky-add" : "doodle-tricky-skip").click(); await page.waitForTimeout(150);
  return true;
}
// config.predict: say what the AI will say (🤷 is a real answer), then Guess
async function guessNow(pick = "unsure") {
  if (await page.getByTestId("doodle-predict").count()) { await page.getByTestId(`doodle-predict-${pick}`).click(); await page.waitForTimeout(80); }
  await page.getByTestId("doodle-guess").click();
}
async function shot(name) { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); }

/** draw a stroke path (0..1 pad coords) on a pad found by test id */
async function stroke(testId, pts) {
  const box = await page.getByTestId(testId).locator("canvas").boundingBox();
  const at = ([x, y]) => [box.x + x * box.width, box.y + y * box.height];
  const [x0, y0] = at(pts[0]);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (const p of pts.slice(1)) { const [x, y] = at(p); await page.mouse.move(x, y, { steps: 4 }); }
  await page.mouse.up();
  await page.waitForTimeout(60);
}
const circlePts = (cx = 0.5, cy = 0.5, r = 0.3, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const trianglePts = (cx = 0.5, cy = 0.55, r = 0.32, rot = -Math.PI / 2) => Array.from({ length: 4 }, (_, i) => { const a = rot + (i / 3) * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const zigzagPts = [[0.1, 0.6], [0.25, 0.3], [0.4, 0.6], [0.55, 0.3], [0.7, 0.6], [0.85, 0.3]];

const btn = (re) => page.getByRole("button", { name: re });
const text = (re) => page.getByText(re).first();

// ── 1. LEARN, save-only step (L2 "Draw teaching cards"): 4 + 4, no Teach ────
await open("draw-teaching-cards");
await page.getByRole("button", { name: "reset ledger" }).click();
await open("draw-teaching-cards");
check("learn: Add-to is disabled with a blank pad", await btn(/Put it in the Circle tray/).isDisabled());
await stroke("doodle-pad", circlePts(0.5, 0.5, 0.3));
check("learn: Add-to enables once there is ink", !(await btn(/Put it in the Circle tray/).isDisabled()));
await btn(/Put it in the Circle tray/).click();
for (const pts of [circlePts(0.52, 0.48, 0.22), circlePts(0.45, 0.5, 0.33), circlePts(0.55, 0.52, 0.2)]) { await stroke("doodle-pad", pts); await btn(/Put it in the Circle tray/).click(); }
for (const pts of [trianglePts(), trianglePts(0.5, 0.55, 0.26, -Math.PI / 2 + 0.2), trianglePts(0.5, 0.56, 0.34, -Math.PI / 2 - 0.15), trianglePts(0.48, 0.55, 0.24)]) { await stroke("doodle-pad", pts); await btn(/Put it in the Triangle tray/).click(); }
await page.waitForTimeout(200);
check("learn: both trays read full at 4", (await page.getByText("✓ 4").count()) === 2, `${await page.getByText("✓ 4").count()} trays`);
check("learn: a save-only step has NO Teach button", (await page.getByTestId("doodle-teach").count()) === 0);
check("learn: save-only step wins at 4 + 4", wins.includes("draw-teaching-cards"));
await shot("l2-draw-teaching-cards");

// ── 1b. REVIEW (L2 "Look at your trays"): the real cards, move / undo / confirm
await open("look-at-your-trays");
const trayCount = async (id) => page.getByTestId(`doodle-review-${id}`).getByTestId("doodle-review-card").count();
check("review: the child's own 4 + 4 cards are shown", (await trayCount("circle")) === 4 && (await trayCount("triangle")) === 4);
check("review: not done before both trays are checked", !wins.includes("look-at-your-trays"));
// every card is named by the child (QA F-02: no tray-level "All right")
const sayCard = async (tray, i, ans) => { await page.getByTestId(`doodle-review-${tray}`).getByTestId("doodle-review-card").nth(i).click(); await page.getByTestId(`doodle-review-say-${ans}`).click(); await page.waitForTimeout(120); };
check("review: there is no tray-level All right", (await btn(/All right/).count()) === 0);
await sayCard("circle", 0, "triangle");
check("review: calling a clear circle Triangle asks to look again", (await page.getByTestId("doodle-review-look-again").count()) === 1 && (await trayCount("circle")) === 4);
await page.getByTestId("doodle-review-say-out").click(); await page.waitForTimeout(120);
await page.getByTestId("doodle-review-say-out").click(); await page.waitForTimeout(200);
check("review: a second Not a clear shape takes it out", (await trayCount("circle")) === 3);
check("review: a short tray offers a pad to draw one more", (await page.getByTestId("doodle-review-draw").count()) === 1);
await page.getByTestId("doodle-review-undo").click(); await page.waitForTimeout(200);
check("review: Undo puts it back", (await trayCount("circle")) === 4 && (await trayCount("triangle")) === 4 && (await page.getByTestId("doodle-review-draw").count()) === 0);
for (let i = 0; i < 4; i++) await sayCard("circle", i, "circle");
check("review: one tray named is not done", !wins.includes("look-at-your-trays"));
for (let i = 0; i < 4; i++) await sayCard("triangle", i, "triangle");
await page.waitForTimeout(200);
check("review: every card named wins the step", wins.includes("look-at-your-trays"));
await shot("l2-look-at-your-trays");

// ── 2. TEACH (L2 "Teach!"): the trays carried in, the moment plays ───────────
await open("teach-it");
check("learn: the 4 + 4 carried into the Teach step", (await page.getByText("✓ 4").count()) === 2, `${await page.getByText("✓ 4").count()} full trays`);
check("learn: Teach wakes up at 4 and 4", !(await page.getByTestId("doodle-teach").isDisabled()));
check("learn: not won before Teach", !wins.includes("teach-it"));
check("teach moment: the AI box is asleep before Teach", (await page.getByTestId("doodle-teach-moment").getAttribute("data-lit")) === "0");
await page.getByTestId("doodle-teach").click();
await page.waitForTimeout(500);
const flyingCards = await page.getByTestId("doodle-flying-card").count();
check("teach moment: the child's own cards fly into the box", flyingCards === 8, `${flyingCards} cards in flight`);
check("teach moment: the box stays dark while they fly", (await page.getByTestId("doodle-teach-moment").getAttribute("data-lit")) === "0");
await page.waitForTimeout(2200);
check("teach moment: the lamp lights and Concy says what it remembers", (await page.getByTestId("doodle-teach-moment").getAttribute("data-lit")) === "1" && /Your AI remembers 8 drawings!/.test(await page.getByTestId("doodle-teach-concy").innerText()));
check("learn: Teach freezes a model — header says it remembers 8", (await text(/Remembers 8 drawings/).count()) === 1);
check("learn: Teach step wins only after Teach", wins.includes("teach-it"));
await shot("l2-taught");

// ── 3. TEST on the child's OWN model (L2 "First guesses", 2 tries) ─────────
await open("first-guesses");
check("test: Guess is disabled with a blank pad", await page.getByTestId("doodle-guess").isDisabled());
await stroke("doodle-test-pad", trianglePts(0.5, 0.55, 0.3, -Math.PI / 2 + 0.1));
check("predict: Guess waits for 'What will your AI say?'", (await page.getByTestId("doodle-predict").count()) === 1 && (await page.getByTestId("doodle-guess").isDisabled()));
await guessNow("circle");
await page.getByTestId("doodle-verdict").waitFor({ timeout: 5000 });
const verdict = await page.getByTestId("doodle-verdict").innerText();
check("test: a guess is shown as a guess to check", /Your AI says/.test(verdict) && /Look at your drawing\. Is your AI right\?/.test(verdict), verdict.split("\n")[0]);
check("predict: 'You said' stays beside 'Your AI says'", /You said\s*⭕ Circle\s*Your AI says\s*(⭕|🔺)/.test(await page.getByTestId("doodle-you-said").innerText()));
check("test: no percentage anywhere on the bench", !/%/.test(await page.locator("body").innerText()));
const saidTriangle = /Triangle/.test(verdict.split("\n")[0]);
if (saidTriangle) await btn(/Yes, it matches/).click();
else { await btn(/Not what I drew/).click(); await btn(/Triangle$/).click(); }
await page.waitForTimeout(300);
await decide(false);
const strip = await page.getByTestId("doodle-trials").innerText();
check("test: the judgment is recorded in the trial strip", /You said ⭕ · It said .* · (✅ matched|❌ did not match)/.test(strip) && /It picked this card from your trays/.test(verdict), strip.replace(/\n/g, " | ").slice(0, 120));
check("test: one try of two does not finish the step", !wins.includes("first-guesses"));
// Neither on an outside-group drawing, then check the strip
await stroke("doodle-test-pad", zigzagPts);
await guessNow();
await page.getByTestId("doodle-verdict").waitFor({ timeout: 5000 });
const v2 = await page.getByTestId("doodle-verdict").innerText();
check("test: a two-label learner still answers with one of its labels", /Your AI says:?\s*\S+ (Circle|Triangle)/.test(v2), v2.split("\n")[0]);
await btn(/Neither group/).click();
await page.waitForTimeout(300);
check("test: Neither is recorded as the person's judgment", /🚫 neither/.test(await page.getByTestId("doodle-trials").innerText()));
check("tricky: a wrong try asks 'Add to my Tricky List?'", (await page.getByTestId("doodle-tricky-decide").count()) === 1);
check("tricky: Guess waits for the decision", (await page.getByTestId("doodle-guess").count()) === 0);
await decide(true);
check("tricky: the chip counts the entry", /Tricky List · [1-9]/.test(await page.getByTestId("doodle-tricky-chip").innerText()));
check("test: two judged tries, every wrong one decided, wins the step", wins.includes("first-guesses"));
await page.getByTestId("doodle-tricky-chip").click();
check("tricky: the list shows the drawing as 'Not one of its shapes'", /Not one of its shapes/.test(await page.getByTestId("doodle-tricky-list").innerText()));
await btn(/^Close$/).click(); await page.waitForTimeout(100);
await shot("l2-s6-tested");

// ── 4. DEMO (L1 s3): the teacher's prepared model, three tray cards ─────────
await open("meet-the-picture-learner");
await page.getByText("Peek at its teaching pictures", { exact: true }).click();
check("demo: the teacher's shelf shows 3 + 3 prepared cards", (await page.locator('canvas[aria-label^="Concy\'s"]').count()) === 6, `${await page.locator('canvas[aria-label^="Concy\'s"]').count()} cards`);
// Card 1 is judged WRONGLY on purpose ("did not match" on a right guess): the
// bench must reject a contradictory check every time on these authored cards.
let lookAgainSeen = false, lookAgainBlocked = false;
for (let i = 0; i < 3; i++) {
  await page.getByTestId("doodle-demo-card").waitFor({ timeout: 5000 });
  await btn(/Not sure/).first().click();
  await page.getByTestId("doodle-guess").click();
  await page.waitForTimeout(150);
  const said = await page.getByTestId("doodle-demo-card").getByRole("img").getAttribute("aria-label");
  const pick = i === 2 ? /Not sure/ : i === 0 && /AI says circle/.test(said) ? /Did not match/ : /It matched/;
  await btn(pick).click();
  await page.waitForTimeout(150);
  if (await page.getByTestId("doodle-look-again").count()) {
    if (i === 0) lookAgainSeen = true;
    await btn(pick).click(); // repeated wrong answer still cannot advance
    await page.waitForTimeout(150);
    if (i === 0) lookAgainBlocked = (await page.getByTestId("doodle-look-again").count()) === 1;
    await btn(/It matched/).click();
  }
}
check("demo: a check that contradicts a clear drawing gets one 'look again'", lookAgainSeen);
check("demo: a repeated contradiction is refused", lookAgainBlocked);
check("demo: three tray cards judged → step wins", wins.includes("meet-the-picture-learner"));
const demoSum = await page.getByTestId("doodle-demo-summary").innerText();
check("demo: the summary reports what the learner really did, not the child's taps", /2 clear matches\. Keep checking!/.test(demoSum), demoSum);
await shot("l1-s3-demo");


// ── 5. LESSON 3 · four fair tries on the model Lesson 2 taught (no predict question in L3) ──
await open("four-fair-tries");
check("L3: the bench sees Lesson 2's model (cross-lesson fold)", /Remembers 8 drawings/.test(await page.locator("body").innerText()));
const shapes3 = [circlePts(0.5, 0.5, 0.3), trianglePts(), circlePts(0.48, 0.52, 0.2), trianglePts(0.5, 0.55, 0.26, -Math.PI / 2 + 0.3)];
for (let i = 0; i < 4; i++) {
  check(`L3: prompt ${i + 1} is shown`, (await page.locator("body").innerText()).includes(["Draw a ⭕ circle.", "Draw a 🔺 triangle.", "Draw a ⭕ a new way.", "Draw a 🔺 a new way."][i]));
  await stroke("doodle-test-pad", shapes3[i]);
  const want = i % 2 === 0 ? "Circle" : "Triangle";
  if (i === 1) {
    // the old hole: a circle offered for a triangle slot
    await declare("circle");
    check("L3: a slot stays closed for the wrong shape", (await page.getByTestId("doodle-guess").isDisabled()) && /This try needs a 🔺 Triangle/.test(await page.getByTestId("doodle-slot-note").innerText()));
  }
  await declare(want.toLowerCase());
  await guessNow(i % 2 === 0 ? "circle" : "triangle");
  await page.getByTestId("doodle-verdict").waitFor({ timeout: 5000 });
  const v = await page.getByTestId("doodle-verdict").innerText();
  const right = new RegExp(`Your AI says:?\\s*\\S+ ${want}`).test(v);
  if (i === 0) check("L3: no predict question on the fair tries", (await page.getByTestId("doodle-predict").count()) === 0 && (await page.getByTestId("doodle-you-said").count()) === 0);
  if (i === 0) {
    // a check that contradicts the child's own answer is never recorded
    const n0 = (await page.getByTestId("doodle-trials").innerText()).split("It said ").length;
    await btn(right ? /Not what I drew/ : /Yes, it matches/).click(); await page.waitForTimeout(150);
    await btn(/Neither group/).click(); await page.waitForTimeout(150);
    check("L3: a check that contradicts 'I drew a ⭕' is refused, every time", (await page.getByTestId("doodle-look-again").count()) === 1 && (await page.getByTestId("doodle-trials").innerText()).split("It said ").length === n0);
  }
  await btn(right ? /Yes, it matches/ : /Not what I drew/).click();
  await page.waitForTimeout(200);
  if (!right) check("L3: a wrong try asks for a Tricky decision", await decide(i % 2 === 1));
}
check("L3: four judged tries win the step", wins.includes("four-fair-tries"));
await shot("l3-four-tries");

// ── 6. LESSON 4 · Trick It! Concy's tricky cards, then the child's own ─────────
await open("trick-cards");
check("L4: the trick board tests the child's own AI", /🧠 Your AI/.test(await page.locator("body").innerText()));
let fooledCards = 0;
for (let i = 0; i < 3; i++) {
  await page.getByTestId("doodle-trick-card").waitFor({ timeout: 5000 });
  check(`L4: card ${i + 1}: Guess waits for 'Will it fool your AI?'`, await page.getByTestId("doodle-guess").isDisabled());
  await page.getByTestId("doodle-fool-yes").click();
  await page.getByTestId("doodle-guess").click();
  const v = await page.getByTestId("doodle-verdict").innerText();
  const right = /says: 🔺 Triangle/.test(v);
  if (i === 0) {
    // the card is a triangle: a check against the truth is refused, nothing recorded
    await btn(right ? /No, wrong/ : /Yes, right/).click(); await page.waitForTimeout(150);
    check("L4: a check that is not true to the card gets a look-again", (await page.getByTestId("doodle-look-again").count()) === 1 && (await page.getByTestId("doodle-trials").innerText()).split("It said ").length === 1);
  }
  await btn(right ? /Yes, right/ : /No, wrong/).click(); await page.waitForTimeout(200);
  if (!right) {
    fooledCards++;
    check(`L4: card ${i + 1}: a fool is a win, collected with no 'Not tricky'`, /You fooled it!/.test(await page.getByTestId("doodle-tricky-decide").innerText()) && (await page.getByTestId("doodle-tricky-skip").count()) === 0);
    await decide(true);
  }
}
check("L4: the fool counter matches what happened", new RegExp(`Fooled: ${fooledCards}`).test(await page.getByTestId("doodle-fool-count").innerText()));
check("L4: three cards checked, every fool collected, wins the step", wins.includes("trick-cards"));
await shot("l4-trick-cards");
await open("draw-tricks");
for (const pts of [trianglePts(0.5, 0.5, 0.3, Math.PI / 2), trianglePts(0.5, 0.5, 0.3, 0)]) {
  await stroke("doodle-test-pad", pts); await declare("triangle"); await guessNow();
  await page.getByTestId("doodle-verdict").waitFor();
  const v = await page.getByTestId("doodle-verdict").innerText();
  const right = /says:?\s*\S+ Triangle/.test(v);
  await btn(right ? /Yes, it matches/ : /Not what I drew/).click(); await page.waitForTimeout(200);
  if (!right) {
    check("L4: drawing your own trick: a fool reads 'You fooled it!'", /You fooled it!/.test(await page.getByTestId("doodle-tricky-decide").innerText()));
    await decide(true);
  }
}
check("L4: two own tricks checked wins the step", wins.includes("draw-tricks"));
await shot("l4-draw-tricks");

// ── 7. LESSON 5 · Fix It! before → a new kind → teach again → after + stamp ──
await open("before");
check("L5: the Tricky List drawings are offered to run again", (await page.getByTestId("doodle-fix-before").count()) === 1);
await page.getByTestId("doodle-fix-run").click(); await page.waitForTimeout(300);
check("L5: running them records the Before row and wins the step", wins.includes("before") && /Before/.test(await page.getByTestId("doodle-fix-before").innerText()));
await open("teach-a-new-kind");
check("L5: Concy's new-kind cards are offered", (await page.getByTestId("doodle-kind-cards").count()) === 1);
await page.getByRole("button", { name: /^Concy's card/ }).first().click();
await btn(/Put it in the Circle tray/).click(); await page.waitForTimeout(150);
check("L5: an upside-down triangle put in the circle tray is caught", /Is that a circle\? Look at it again\./.test(await page.locator("body").innerText()));
await btn(/Put it in the Triangle tray/).click(); await page.waitForTimeout(150);
await page.getByRole("button", { name: /^Concy's card/ }).first().click();
await btn(/Put it in the Triangle tray/).click(); await page.waitForTimeout(250);
check("L5: two new-kind cards in the triangle tray win the step", wins.includes("teach-a-new-kind"));
await open("teach-again");
await page.getByTestId("doodle-teach").click(); await page.waitForTimeout(2600);
check("L5: teach again: it remembers 10 drawings", /Your AI remembers 10 drawings!/.test(await page.getByTestId("doodle-teach-concy").innerText()));
await open("after");
await page.getByTestId("doodle-fix-run").click(); await page.waitForTimeout(300);
const afterText = await page.getByTestId("doodle-fix-after").innerText();
check("L5: Before and After are shown side by side", /Before/.test(afterText) && /After/.test(afterText));
await page.getByTestId("doodle-fix-stamp").click(); await page.waitForTimeout(300);
for (let tries = 0; tries < 2 && (await page.getByTestId("doodle-fix-retry").count()); tries++) {
  // still tricky: add one more kind right here, teach, run again
  await stroke("doodle-fix-pad", trianglePts(0.5, 0.5, 0.3, Math.PI / 2));
  await btn(/Put it in the 🔺 tray/).click(); await page.getByTestId("doodle-fix-teach").click(); await page.waitForTimeout(400);
  if (await page.getByTestId("doodle-fix-stamp").count()) { await page.getByTestId("doodle-fix-stamp").click(); await page.waitForTimeout(300); }
}
check("L5: the ✅ stamp follows the record", (await page.getByTestId("doodle-fix-stamped").count()) === 1 || (await page.getByTestId("doodle-fix-honest").count()) === 1);
check("L5: the after step is done", wins.includes("after"));
await shot("l5-fixed");

// ── 8. LESSON 6 · the sneaky wrong card, then the child's own trays ─────────
await open("find-the-sneaky-card");
await page.getByTestId("doodle-sneaky-run").click(); await page.waitForTimeout(200);
const sillyRow = await page.getByTestId("doodle-sneaky").innerText();
check("L6: Concy's AI makes three silly guesses", (sillyRow.match(/❌/g) ?? []).length === 3, sillyRow.split("\n").slice(0, 3).join(" "));
await page.getByTestId("doodle-sneaky-other").first().click(); await page.waitForTimeout(100);
check("L6: tapping a card in the right tray says so, nothing moves", /It is in the right tray/.test(await page.locator("body").innerText()) && (await page.getByTestId("doodle-sneaky-move").count()) === 0);
await page.getByTestId("doodle-sneaky-card").click(); await page.getByTestId("doodle-sneaky-move").click(); await page.waitForTimeout(150);
check("L6: the moved card is in the triangle tray", (await page.getByTestId("doodle-sneaky-tray-triangle").locator("button").count()) === 5);
check("L6: moving alone does not win (Teach first)", !wins.includes("find-the-sneaky-card"));
await page.getByTestId("doodle-sneaky-teach").click(); await page.waitForTimeout(2400);
await page.getByTestId("doodle-sneaky-rerun").click(); await page.waitForTimeout(250);
check("L6: after Teach, the same drawings are right and the step is won", wins.includes("find-the-sneaky-card") && /No more silly guesses/.test(await page.getByTestId("doodle-sneaky-concy").innerText()));
await shot("l6-sneaky");

await open("check-your-trays");
const checkStrip = page.getByTestId("doodle-check-strip").locator("button");
const nCards = await checkStrip.count();
check("L6: the check shows the child's own trays", nCards >= 8 && (await page.getByText(/practice trays/).count()) === 0, `${nCards} cards`);
let keptMove = false, undone = false;
for (let i = 0; i < nCards; i++) {
  await btn(/⭕ Circle/).click(); await page.waitForTimeout(150);
  const flash = await page.getByTestId("doodle-check-flash").innerText();
  await page.waitForTimeout(1200);
  if (!/Moved/.test(flash)) continue;
  if (!keptMove) { keptMove = true; continue; }
  // any other "move" was a slip: tap it in the strip and answer again (Undo)
  await checkStrip.nth(i).click(); await page.waitForTimeout(100);
  await btn(/🔺 Triangle/).click(); await page.waitForTimeout(1350);
  undone = true;
}
const recap = await page.getByTestId("doodle-check-recap").innerText();
check("L6: every card answered; Undo works; the recap counts one move", undone && /You checked \d+ cards\. You moved 1\./.test(recap), recap.split("\n")[0]);
await page.getByTestId("doodle-check-finish").click(); await page.waitForTimeout(400);
check("L6: Teach again saves the check and wins the step", wins.includes("check-your-trays") && /You moved 1/.test(await page.getByTestId("doodle-check-done").innerText()));
await shot("l6-checked");

// ── 9. LESSON 7 · things it never learned: Neither is the child's answer ─────
await open("mystery-drawings");
const shapes7 = [[...circlePts(0.35, 0.55, 0.15), ...circlePts(0.6, 0.5, 0.18)], zigzagPts, [[0.5, 0.15], [0.62, 0.85], [0.15, 0.4], [0.85, 0.4], [0.38, 0.85], [0.5, 0.15]]];
for (let i = 0; i < 3; i++) {
  await stroke("doodle-test-pad", shapes7[i]); await declare("outside"); await guessNow(); await page.getByTestId("doodle-verdict").waitFor();
  check(`L7: try ${i + 1}: it still says one of its two shapes`, /Your AI says: .*(Circle|Triangle)/.test((await page.getByTestId("doodle-verdict").innerText()).split("\n")[0]));
  if (i === 0) {
    await btn(/Yes, it matches/).click(); await page.waitForTimeout(150);
    const hint = await page.getByTestId("doodle-look-again").innerText();
    const glow = await page.getByTestId("doodle-neither").evaluate((el) => getComputedStyle(el).backgroundColor);
    check("L7: ✅ on a drawing they called something else asks 'Is it really…? Look again!' and Neither glows", /Is it really a .* Look again!/.test(hint) && glow === "rgb(234, 88, 12)", `${hint} · ${glow}`);
    await btn(/Yes, it matches/).click(); await page.waitForTimeout(150);
    check("L7: ✅ is refused again, nothing recorded", !/\d+ of 3 done/.test(await page.locator("body").innerText()) || /0 of 3 done/.test(await page.locator("body").innerText()));
  }
  await page.getByTestId("doodle-neither").click(); await page.waitForTimeout(200);
  check(`L7: try ${i + 1}: Neither goes on the Tricky List with no 'Not tricky'`, /Good! It is Neither/.test(await page.getByTestId("doodle-tricky-decide").innerText()) && (await page.getByTestId("doodle-tricky-skip").count()) === 0);
  await page.getByTestId("doodle-tricky-add").click(); await page.waitForTimeout(200);
}
check("L7: three Neither tries win the step", wins.includes("mystery-drawings"));
await shot("l7-neither");

// ── 10. LESSON 9 · a friend's turn: Sam's drawings, teach one more, star one ──
await open("friend-tries-it");
check("L9: the board names the friend: 'Sam drew these for you.'", /Sam drew these for you/.test(await page.locator("body").innerText()));
check("L9: no prediction game on a friend's drawings", (await page.getByTestId("doodle-fool-yes").count()) === 0);
let tricked = 0;
for (let i = 0; i < 3; i++) {
  await page.getByTestId("doodle-guess").click(); await page.getByTestId("doodle-verdict").waitFor();
  const v = await page.getByTestId("doodle-verdict").innerText();
  const said = /says: .*Circle/.test(v.split("\n")[0]) ? "circle" : "triangle";
  const truth = /Sam drew a ⭕/.test(await page.getByTestId("doodle-trick-card").innerText()) ? "circle" : "triangle";
  await btn(said === truth ? /Yes, right/ : /No, wrong/).click(); await page.waitForTimeout(200);
  if (await page.getByTestId("doodle-tricky-decide").count()) {
    tricked++;
    check(`L9: Sam's drawing ${i + 1} tricked it: it goes on the list, no 'Not tricky'`, /Sam's drawing tricked/.test(await page.getByTestId("doodle-tricky-decide").innerText()) && (await page.getByTestId("doodle-tricky-skip").count()) === 0);
    await page.getByTestId("doodle-tricky-add").click(); await page.waitForTimeout(200);
  }
}
check("L9: Sam's puffy triangle tricks this child's AI too (proven for typical AIs)", tricked >= 1, `${tricked} tricked`);
check("L9: all three checked wins the step", wins.includes("friend-tries-it"));
await shot("l9-sam");

await open("teach-one-more");
if (await page.getByTestId("doodle-teachone-nothing").count()) {
  check("L9: nothing tricked it: an honest 'nothing to teach', step done", wins.includes("teach-one-more"));
} else {
  await page.getByTestId("doodle-teachone-tray-circle").click(); await page.waitForTimeout(100);
  check("L9: the wrong tray gets a look-again", /Look again\. Sam drew a 🔺/.test(await page.getByTestId("doodle-look-again").innerText()));
  await page.getByTestId("doodle-teachone-tray-triangle").click(); await page.waitForTimeout(200);
  await page.getByTestId("doodle-teachone-teach").click(); await page.waitForTimeout(300);
  await page.getByTestId("doodle-teachone-try").click(); await page.waitForTimeout(300);
  check("L9: after teaching, Sam's drawing is right and stamped ✅ Fixed from the record", (await page.getByTestId("doodle-teachone-fixed").count()) === 1);
  check("L9: the step is won", wins.includes("teach-one-more"));
}
await shot("l9-teachone");

await open("my-tricky-list");
const entries = await page.getByTestId("doodle-star-entry").count();
check("L9: the whole Tricky List is shown, with statuses", entries >= 1 && /✅|🤔|🚫/.test(await page.getByTestId("doodle-star-list").innerText()), `${entries} entries`);
check("L9: nothing starred yet: the step waits", !wins.includes("my-tricky-list"));
await page.getByTestId("doodle-star-entry").first().click(); await page.waitForTimeout(250);
check("L9: one ⭐ wins the step", wins.includes("my-tricky-list") && /That one goes to the Expo/.test(await page.getByTestId("doodle-star-list").innerText()));
if (entries > 1) {
  await page.getByTestId("doodle-star-entry").nth(1).click(); await page.waitForTimeout(250);
  check("L9: starring another moves the ⭐ (only one at a time)", (await page.locator('[data-testid="doodle-star-entry"][aria-pressed="true"]').count()) === 1);
}
await shot("l9-star");

// ── catch-up: no taught AI anywhere → Concy's practice AI, never a dead end ──
await open("four-fair-tries");
await page.getByRole("button", { name: "reset ledger" }).click();
await open("four-fair-tries");
check("catch-up: with no AI, the test pad offers Concy's practice AI", (await page.getByTestId("doodle-use-practice").count()) === 1);
await page.getByTestId("doodle-use-practice").click(); await page.waitForTimeout(300);
check("catch-up: the board now tests Concy's AI, and says so", /🧠 Concy's AI/.test(await page.locator("body").innerText()) && (await page.getByTestId("doodle-catch-up-note").count()) === 1);
await stroke("doodle-test-pad", circlePts(0.5, 0.5, 0.3)); await declare("circle"); await guessNow();
check("catch-up: the practice AI really guesses", (await page.getByTestId("doodle-verdict").count()) === 1);
await page.getByRole("button", { name: "reset ledger" }).click();
await open("check-your-trays");
check("catch-up: no trays of their own → Concy's practice trays to check", /no trays yet/.test(await page.getByTestId("doodle-check").innerText()));
const practiceN = await page.getByTestId("doodle-check-strip").locator("button").count();
for (let i = 0; i < practiceN; i++) {
  const card = page.getByTestId("doodle-check-card");
  await card.getByRole("button", { name: /⭕ Circle/ }).click(); await page.waitForTimeout(150);
  if (/Moved/.test(await page.getByTestId("doodle-check-flash").innerText())) {
    await page.waitForTimeout(1250); await page.getByTestId("doodle-check-strip").locator("button").nth(i).click(); await page.waitForTimeout(100);
    await page.getByTestId("doodle-check-card").getByRole("button", { name: /🔺 Triangle/ }).click();
  }
  await page.waitForTimeout(1250);
}
await page.getByTestId("doodle-check-finish").click(); await page.waitForTimeout(300);
check("catch-up: checking the practice trays finishes the step, and says whose", wins.includes("check-your-trays") && /practice trays/.test(await page.getByTestId("doodle-check-done").innerText()));

check("no page errors", pageErrors.length === 0, pageErrors.join(" | "));
await browser.close();
console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL PLAYED");
process.exit(failures ? 1 : 0);
