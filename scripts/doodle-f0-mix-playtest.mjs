// F0 (Doodle id nonce) browser validation, offline. Uses the client served on
// :5187 and real browser states produced by the reference runners:
//   devA / devB = two separate fresh runs of doodle-l1-reference-playtest (two devices)
//   l1End       = the L1 reference run's saved browser state (L2 not started)
//   chainEnd    = l1 → l2-to-5 → l6-to-9 chained by STATE (the L9 state)
// Every navigation and assertion here FAILS the run on failure; nothing is
// caught into an INFO line except the one disclosed limit (mixed-version seed).
// Usage: node scripts/doodle-f0-mix-playtest.mjs <outDir> <devA> <devB> <l1End> <chainEnd> <legacyFixture>
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
const [out, A, B, L1END, CHAIN, LEGACY] = process.argv.slice(2);
const origin = `http://localhost:${process.env.PORT || "5187"}`;
let fails = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`); if (!ok) fails++; };
const readState = (f) => JSON.parse(readFileSync(f, "utf8"));
const store = (st) => JSON.parse(st.origins.flatMap((o) => o.localStorage).find((x) => x.name === "class-lab-v1").value);
const withLedger = (st, pid, ledger) => {
  const s = structuredClone(st);
  const slot = s.origins.flatMap((o) => o.localStorage).find((x) => x.name === "class-lab-v1");
  const v = JSON.parse(slot.value);
  // the app must have created the project (task states etc.); a bare { doodle } crashes the workspace
  if (!v.state.projects[pid]) throw new Error(`withLedger: ${pid} has no project in this state; open the lesson first`);
  v.state.projects[pid] = { ...v.state.projects[pid], doodle: ledger };
  slot.value = JSON.stringify(v);
  return s;
};
const L1 = "doodle-l1-two-jobs", L2 = "doodle-l2-teach-it", L3 = "doodle-l3-tester";
const KINDS = ["cards", "datasetVersions", "modelVersions", "trials", "evidence", "changes", "audits", "tricky", "programs"];
const ids = (d) => KINDS.flatMap((k) => (d?.[k] ?? []).map((r) => r.id));
const NONCE = /^doodle-[a-z0-9-]+:[a-z]\d+\.[0-9a-z]+\.[0-9a-f]{16}$/;

const sa = readState(A), sb = readState(B), chain = readState(CHAIN), l1End = readState(L1END);
const la = store(sa).state.projects[L1].doodle, lb = store(sb).state.projects[L1].doodle;
// the SEED only: cards from L1's seedPack (child taps can add other prepared-pack cards; those are per-device facts)
const SEED = "doodle-l1-teacher";
const PACK = /^doodle-l1-two-jobs:[cdm]\.[0-9a-z]+$/;
const prepIds = (d) => [...d.cards.filter((c) => c.pack?.id === SEED).map((c) => c.id), ...d.datasetVersions.filter((x) => x.reason === "prepared").map((x) => x.id), ...d.modelVersions.filter((m) => m.source === "prepared").map((m) => m.id)];
check("device A: L1's Concy AI was seeded by the board with pack-derived ids", prepIds(la).length > 0 && prepIds(la).every((i) => PACK.test(i)), prepIds(la).join(" "));
check("device B: the same pack-derived ids", JSON.stringify(prepIds(la)) === JSON.stringify(prepIds(lb)));
const legacyL2 = JSON.parse(readFileSync(LEGACY, "utf8").replaceAll('"doodle-l2:', `"${L2}:`).replaceAll('"doodle-l2"', `"${L2}"`));

const browser = await launchChromium();
const errors = [];
const newPage = async (storageState) => {
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, ...(storageState ? { storageState } : {}) });
  await ctx.route("**/*", (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
  const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
  // an error boundary swallows the throw: keep console errors too, and print them as they happen
  p.on("console", (m) => { if (m.type() === "error") console.log(`CONSOLE-ERROR  ${m.text().slice(0, 400)}`); });
  return { ctx, p };
};
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("class-lab-v1")).state.projects);
// open a step through the same DEV hook world-playtest uses; throws (fails the run) if it does not mount
async function openStep(p, lesson, taskId, mustSee) {
  await p.goto(`${origin}/projects/${lesson}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  const skip = p.getByRole("button", { name: /skip/i }).first();
  await skip.waitFor({ state: "visible", timeout: 5000 }).then(() => skip.click()).catch(() => {}); // a seen story deck is simply absent
  // the workspace remounts after the deck closes: wait for the hook again
  await p.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 }).catch(async (e) => {
    await p.screenshot({ path: `${out}/FAIL-openStep-${lesson}-${taskId}.png` });
    throw new Error(`openStep ${lesson}/${taskId}: no __selectTask after the deck (url ${p.url()}): ${e.message.split("\n")[0]} · page errors: ${errors.join(" | ")}`);
  });
  await p.waitForTimeout(300);
  await p.evaluate((id) => window.__selectTask(id), taskId);
  await p.waitForTimeout(500);
  const studio = p.getByText("Studio", { exact: true }).first();
  if (await studio.count()) await studio.click();
  await p.getByTestId(mustSee).first().waitFor({ state: "visible", timeout: 15000 });
}
const ring = (r) => Array.from({ length: 33 }, (_, i) => [0.5 + r * Math.cos((i / 32) * 2 * Math.PI), 0.5 + r * Math.sin((i / 32) * 2 * Math.PI)]);
async function drawCircle(p, testId) {
  const b = await p.getByTestId(testId).locator("canvas").boundingBox();
  const pts = ring(0.3);
  await p.mouse.move(b.x + pts[0][0] * b.width, b.y + pts[0][1] * b.height); await p.mouse.down();
  for (const [x, y] of pts.slice(1)) await p.mouse.move(b.x + x * b.width, b.y + y * b.height, { steps: 2 });
  await p.mouse.up();
}

try {
  // ── 1. two devices seed L1: merges computed by the SERVED merge module ──
  {
    const { ctx, p } = await newPage();
    await p.goto(origin + "/");
    const r = await p.evaluate(async ({ la, lb, L1 }) => {
      const { mergeDoodleLedger } = await import("/src/lib/doodle/merge.ts");
      const prepared = (d) => d.modelVersions.filter((m) => m.source === "prepared").length;
      const ab = mergeDoodleLedger(la, lb, L1), ba = mergeDoodleLedger(lb, la, L1);
      // an OLD client seeded the same pack: legacy seq ids for the prepared facts
      const map = new Map(); let n = 0;
      const legacyId = (id) => { if (!map.has(id)) map.set(id, `${L1}:${id.split(":")[1][0]}${++n}`); return map.get(id); };
      const old = structuredClone(la);
      for (const c of old.cards) if (c.pack?.id === "doodle-l1-teacher") c.id = legacyId(c.id);
      for (const d of old.datasetVersions) if (d.reason === "prepared") { d.id = legacyId(d.id); d.cardIds = d.cardIds.map((i) => map.get(i) ?? i); d.labels = Object.fromEntries(Object.entries(d.labels).map(([k, v]) => [map.get(k) ?? k, v])); }
      for (const m of old.modelVersions) if (m.source === "prepared") { m.id = legacyId(m.id); m.datasetId = map.get(m.datasetId) ?? m.datasetId; }
      for (const t of old.trials) t.modelId = map.get(t.modelId) ?? t.modelId;
      const seedCards = la.cards.filter((c) => c.pack?.id === "doodle-l1-teacher").length;
      return { ab: prepared(ab), ba: prepared(ba), abCards: ab.cards.length, want: la.cards.length + lb.cards.length - seedCards, mixed: prepared(mergeDoodleLedger(old, lb, L1)) };
    }, { la, lb, L1 });
    check("two fresh devices seeding L1 merge to ONE prepared model (both orders)", r.ab === 1 && r.ba === 1, `a→b ${r.ab}, b→a ${r.ba}`);
    check("…one copy of each seed card, and every child-made card from BOTH devices", r.abCards === r.want, `${r.abCards} merged, expected A+B-seed = ${r.want}`);
    console.log(`INFO  mixed-version seed (old client legacy ids + new client pack ids): ${r.mixed} prepared models after merge — the disclosed, accepted limit`);
    await ctx.close();
  }

  // ── 2. a LEGACY L2 ledger, played in the real lesson, then carried into L3 ──
  {
    // let the app create the L2 project from the L1-end state, then put the legacy ledger in it
    {
      const { ctx: c0, p: p0 } = await newPage(L1END);
      await p0.goto(`${origin}/projects/${L2}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
      await p0.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
      await p0.waitForTimeout(1000);
      await c0.storageState({ path: `${out}/l2-opened-browser-state.json` });
      await c0.close();
    }
    const st = withLedger(readState(`${out}/l2-opened-browser-state.json`), L2, legacyL2);
    writeFileSync(`${out}/legacy-l2-browser-state.json`, JSON.stringify(st));
    const { ctx, p } = await newPage(`${out}/legacy-l2-browser-state.json`);
    const legacyChild = legacyL2.cards.filter((c) => c.source === "child" && c.drawnAs === "train").map((c) => c.id);
    const legacyModel = legacyL2.modelVersions.filter((m) => m.source === "child").at(-1).id;

    await openStep(p, L2, "teach-it", "doodle-tray-circle");
    await p.screenshot({ path: `${out}/legacy-l2-trays.png` });
    // the activity-layout collection (DoodleTeachingCards) draws one .collection-saved per card, no id attribute
    for (const cls of ["circle", "triangle"]) {
      const want = legacyL2.cards.filter((c) => c.source === "child" && c.drawnAs === "train" && c.intendedClassId === cls).length;
      const tray = p.getByTestId(`doodle-tray-${cls}`);
      const drawn = await tray.locator(".collection-saved").evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0).length);
      check(`L2 ${cls} tray DRAWS each legacy teaching card`, want > 0 && drawn === want, `legacy ${want} · drawn ${drawn}`);
    }
    check("(the legacy cards are these ids)", legacyChild.length === 4, legacyChild.join(","));

    await openStep(p, L2, "first-guesses", "doodle-test-pad");
    check("the carried legacy model is the child's AI (no catch-up 'practice AI' offer)", (await p.getByTestId("doodle-catch-up").count()) === 0);
    const before = (await saved(p))[L2].doodle.trials.length;
    await drawCircle(p, "doodle-test-pad");
    await p.getByRole("button", { name: /Drawing ready/ }).click();
    await p.getByTestId("doodle-declare-circle").click();
    await p.getByTestId("doodle-guess").click();
    const verdict = p.getByTestId("doodle-verdict");
    await verdict.waitFor({ state: "visible" });
    const said = (await verdict.getByRole("img", { name: /AI says/ }).getAttribute("aria-label")) ?? "";
    await p.screenshot({ path: `${out}/legacy-l2-guess.png` });
    await p.getByRole("button", { name: said.includes("circle") ? "Yes, it matches" : "Not what I drew", exact: true }).click();
    if (await p.getByTestId("doodle-tricky-add").count()) await p.getByTestId("doodle-tricky-add").click();
    await p.waitForTimeout(800); // the store's 400ms localStorage debounce
    const l2 = (await saved(p))[L2].doodle;
    const added = l2.trials.slice(before);
    check("a child's new trial on top of the legacy ledger is saved once", added.length === 1, `${before} → ${l2.trials.length}`);
    check("…with a nonce id, judged against the carried legacy model", added.length === 1 && NONCE.test(added[0].id) && added[0].modelId === legacyModel, added[0] ? `${added[0].id} on ${added[0].modelId}` : "none");
    check("…and every legacy id is still there", ids(legacyL2).every((i) => ids(l2).includes(i)));
    await p.screenshot({ path: `${out}/legacy-l2-judged.png` });

    await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForTimeout(2500);
    const reloaded = (await saved(p))[L2].doodle;
    check("after a reload, the same records (legacy + new), unchanged", JSON.stringify(ids(reloaded).sort()) === JSON.stringify(ids(l2).sort()), `${ids(reloaded).length} records`);

    await openStep(p, L3, "four-fair-tries", "doodle-bench");
    await p.screenshot({ path: `${out}/legacy-l3-question.png` });
    // L3 first asks which question the child is testing; the test pad (and the AI under test) come after it
    await p.getByRole("button", { name: "Does it know small circles?", exact: true }).click();
    await p.getByTestId("doodle-test-pad").waitFor({ state: "visible" });
    await p.screenshot({ path: `${out}/legacy-l3-carried.png` });
    check("L3 carries the AI from the legacy L2 ledger: after the question, the TEST PAD is shown, not the catch-up", (await p.getByTestId("doodle-catch-up").count()) === 0 && (await p.getByTestId("doodle-test-pad").isVisible()));
    await ctx.close();
  }

  // ── 3. chain-end: a legacy L2 merged into a fully played new L2 (STORAGE proof only, not rendered) ──
  {
    const { ctx, p } = await newPage(CHAIN);
    await p.goto(origin + "/");
    const chainL2 = store(chain).state.projects[L2].doodle;
    const merged = await p.evaluate(async ({ a, b, L2 }) => (await import("/src/lib/doodle/merge.ts")).mergeDoodleLedger(a, b, L2), { a: legacyL2, b: chainL2, L2 });
    check("[storage] legacy L2 + played new L2: the merge keeps every legacy id and every new id", ids(legacyL2).every((i) => ids(merged).includes(i)) && ids(chainL2).every((i) => ids(merged).includes(i)), `${ids(merged).length} records`);
    await ctx.close();
  }
  check("no browser errors", errors.length === 0, errors.join(" | "));
} finally { await browser.close(); }
console.log(fails ? `${fails} FAIL` : "ALL F0 MIX CHECKS PASS");
process.exit(fails ? 1 : 0);
