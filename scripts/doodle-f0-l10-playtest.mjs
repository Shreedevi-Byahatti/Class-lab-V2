// F0 (Doodle id nonce): bounded L10 carry check, offline. Starts from the L9
// browser state of the l1 → l2-to-5 → l6-to-9 reference chain and drives the
// REAL L10 boards. Every navigation and check fails the run on failure.
// Export: doodle-l10-expo has NO export action in code (approve-then-share is
// a concept beat + a question beat), so there is nothing to exercise there.
// Usage: node scripts/doodle-f0-l10-playtest.mjs <outDir> <chainL9State>
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const [out, CHAIN] = process.argv.slice(2);
const origin = `http://localhost:${process.env.PORT || "5187"}`;
const L10 = "doodle-l10-expo";
let fails = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`); if (!ok) fails++; };
const NEWID = /^doodle-[a-z0-9-]+:([a-z]\d+\.[0-9a-z]+\.[0-9a-f]{16}|[cdm]\.[0-9a-z]+)$/;
const NONCE = /^doodle-[a-z0-9-]+:[a-z]\d+\.[0-9a-z]+\.[0-9a-f]{16}$/;

const chain = JSON.parse(readFileSync(CHAIN, "utf8"));
const before = JSON.parse(chain.origins.flatMap((o) => o.localStorage).find((x) => x.name === "class-lab-v1").value).state.projects;
check("precondition: the L9 chain state has no L10 progress yet", !before[L10]?.doodle || before[L10].doodle.trials.length === 0);

const browser = await chromium.launch();
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, storageState: CHAIN });
await ctx.route("**/*", (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
const p = await ctx.newPage(); p.setDefaultTimeout(15000);
p.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
p.on("console", (m) => { if (m.type() === "error" && !/500|saveProject failed/.test(m.text())) console.log(`CONSOLE-ERROR  ${m.text().slice(0, 400)}`); });
const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem("class-lab-v1")).state.projects);
async function openStep(taskId, mustSee) {
  await p.goto(`${origin}/projects/${L10}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  const skip = p.getByRole("button", { name: /skip/i }).first();
  await skip.waitFor({ state: "visible", timeout: 5000 }).then(() => skip.click()).catch(() => {}); // a seen story deck is simply absent
  await p.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await p.waitForTimeout(300);
  await p.evaluate((id) => window.__selectTask(id), taskId);
  await p.waitForTimeout(500);
  const studio = p.getByText("Studio", { exact: true }).first();
  if (await studio.count()) await studio.click();
  await p.getByTestId(mustSee).first().waitFor({ state: "visible" }).catch(async (e) => {
    await p.screenshot({ path: `${out}/FAIL-l10-${taskId}.png` });
    throw new Error(`L10 ${taskId}: ${mustSee} never showed: ${e.message.split("\n")[0]} · page errors: ${errors.join(" | ")}`);
  });
}

try {
  // ── teach-one-more: the trays DRAW the cards carried from L1-L9 ──
  await openStep("teach-one-more", "doodle-tray-circle");
  await p.screenshot({ path: `${out}/l10-teach-one-more.png` });
  const drawn = await p.locator("[data-fly-card]").evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getAttribute("data-fly-card")));
  // what the SERVED fold says the trays should hold (the same call the bench makes)
  const want = await p.evaluate(async () => {
    const { resolveDoodleWorld } = await import("/src/lib/doodle/fold.ts");
    const { teachingCards } = await import("/src/lib/doodle/trays.ts");
    const { DOODLE_LESSON_ORDER } = await import("/src/lib/doodleWorld.ts");
    const projects = JSON.parse(localStorage.getItem("class-lab-v1")).state.projects;
    const rows = Object.fromEntries(Object.entries(projects).filter(([k, v]) => k.startsWith("doodle-") && v.doodle).map(([k, v]) => [k, v.doodle]));
    return teachingCards(resolveDoodleWorld(rows, DOODLE_LESSON_ORDER)).map((c) => c.id);
  });
  check("L10 trays draw exactly the cards the module fold carries in", want.length > 0 && JSON.stringify([...drawn].sort()) === JSON.stringify([...want].sort()), `${drawn.length} drawn, ${want.length} expected`);
  const from = [...new Set(drawn.map((i) => i.split(":")[0]))];
  check("…and they come from EARLIER lessons, not L10", drawn.length > 0 && !from.includes(L10), from.join(", "));
  check("…every carried card id has the new form", drawn.every((i) => NEWID.test(i)), drawn.filter((i) => !NEWID.test(i)).join(",") || "all new-form");

  // ── retest-after-teaching: the carried AI is tested; a new trial lands in L10 ──
  await openStep("retest-after-teaching", "doodle-test-pad");
  check("the carried AI is the child's (no catch-up 'practice AI' offer)", (await p.getByTestId("doodle-catch-up").count()) === 0);
  const models = await p.evaluate(async () => {
    const projects = JSON.parse(localStorage.getItem("class-lab-v1")).state.projects;
    return Object.entries(projects).filter(([k, v]) => k.startsWith("doodle-") && v.doodle).flatMap(([, v]) => v.doodle.modelVersions.map((m) => m.id));
  });
  const b = await p.getByTestId("doodle-test-pad").locator("canvas").boundingBox();
  const ring = Array.from({ length: 33 }, (_, i) => [0.5 + 0.3 * Math.cos((i / 32) * 2 * Math.PI), 0.5 + 0.3 * Math.sin((i / 32) * 2 * Math.PI)]);
  await p.mouse.move(b.x + ring[0][0] * b.width, b.y + ring[0][1] * b.height); await p.mouse.down();
  for (const [x, y] of ring.slice(1)) await p.mouse.move(b.x + x * b.width, b.y + y * b.height, { steps: 2 });
  await p.mouse.up();
  // retest-after-teaching uses the CLASSIC bench layout (no activityLayout, no declare): draw → 🔍 Guess → judge
  await p.getByTestId("doodle-guess").click();
  const verdict = p.getByTestId("doodle-verdict"); await verdict.waitFor({ state: "visible" });
  const vtext = await verdict.innerText();
  await p.screenshot({ path: `${out}/l10-retest-guess.png` });
  const matched = /circle/i.test(vtext) && !/triangle/i.test(vtext);
  await p.getByRole("button", { name: matched ? /Yes, it matches/ : /Not what I drew/ }).click();
  if (!matched) await p.getByRole("button", { name: /I drew a .*Circle/ }).click();
  if (await p.getByTestId("doodle-tricky-add").count()) await p.getByTestId("doodle-tricky-add").click();
  await p.waitForTimeout(800); // the store's 400ms localStorage debounce
  const t = (await saved())[L10]?.doodle?.trials ?? [];
  check("a child's trial in L10 is saved once, in the L10 ledger", t.length === 1, `${t.length} trial(s)`);
  check("…with a nonce id, judged against a model CARRIED from an earlier lesson", t.length === 1 && NONCE.test(t[0].id) && models.includes(t[0].modelId) && !t[0].modelId.startsWith(L10 + ":"), t[0] ? `${t[0].id} on ${t[0].modelId}` : "none");
  await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForTimeout(2500);
  const t2 = (await saved())[L10].doodle.trials;
  check("after a reload, the L10 trial is unchanged", t2.length === 1 && t2[0].id === t[0].id);

  // ── the two world steps read the L7 plan carried in ──
  for (const step of ["build-the-change", "final-visitor-test"]) {
    await openStep(step, "world-scene");
    await p.screenshot({ path: `${out}/l10-${step}.png` });
    check(`L10 ${step}: the world board mounts with the carried L7 plan`, await p.getByTestId("world-scene").isVisible());
  }
  check("no browser errors", errors.length === 0, errors.join(" | "));
} finally { await browser.close(); }
console.log(fails ? `${fails} FAIL` : "ALL F0 L10 CHECKS PASS");
process.exit(fails ? 1 : 0);
