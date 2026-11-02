// F0 (Doodle id nonce) browser validation, offline. Uses the client modules served
// on :5187 and real browser states produced by the reference runners:
//   devA / devB  = two separate fresh runs of doodle-l1-reference-playtest (two devices)
//   chain L9     = l1 → l2-to-5 → l6-to-9 reference runs chained by STATE
// Usage: node scripts/doodle-f0-mix-playtest.mjs <outDir> <l1aState> <l1bState> <chainL9State> <legacyFixture>
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
const [out, A, B, CHAIN, LEGACY] = process.argv.slice(2);
const origin = "http://localhost:5187";
let fails = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`); if (!ok) fails++; };
const readState = (f) => JSON.parse(readFileSync(f, "utf8"));
const store = (st) => JSON.parse(st.origins.flatMap((o) => o.localStorage).find((x) => x.name === "class-lab-v1").value);
const L1 = "doodle-l1-two-jobs", L2 = "doodle-l2-teach-it", L3 = "doodle-l3-tester";
const KINDS = ["cards", "datasetVersions", "modelVersions", "trials", "evidence", "changes", "audits", "tricky", "programs"];
const ids = (d) => KINDS.flatMap((k) => (d?.[k] ?? []).map((r) => r.id));

const sa = readState(A), sb = readState(B), chain = readState(CHAIN);
const la = store(sa).state.projects[L1].doodle, lb = store(sb).state.projects[L1].doodle;
const PACK = /^doodle-l1-two-jobs:[cdm]\.[0-9a-z]+$/;
// the SEED only: cards from L1's seedPack (child taps can add other prepared-pack cards; those are per-device facts)
const SEED = "doodle-l1-teacher";
const prepIds = (d) => [...d.cards.filter((c) => c.pack?.id === SEED).map((c) => c.id),...d.datasetVersions.filter((x) => x.reason === "prepared").map((x) => x.id), ...d.modelVersions.filter((m) => m.source === "prepared").map((m) => m.id)];
check("device A: L1's Concy AI was seeded by the board with pack-derived ids", prepIds(la).length > 0 && prepIds(la).every((i) => PACK.test(i)), prepIds(la).join(" "));
check("device B: the same pack-derived ids", JSON.stringify(prepIds(la)) === JSON.stringify(prepIds(lb)));

const browser = await chromium.launch();
const offline = async (ctx) => { await ctx.route("**/*", (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort())); return ctx; };
const errors = [];
try {
  // 1. merges, computed by the SERVED merge module
  const ctx1 = await offline(await browser.newContext({ viewport: { width: 1024, height: 768 } }));
  const p1 = await ctx1.newPage();
  await p1.goto(origin + "/");
  const legacyRaw = readFileSync(LEGACY, "utf8").replaceAll('"doodle-l2:', `"${L2}:`).replaceAll('"doodle-l2"', `"${L2}"`);
  const chainL2 = store(chain).state.projects[L2].doodle;
  const r = await p1.evaluate(async ({ la, lb, legacy, chainL2, L1, L2 }) => {
    const { mergeDoodleLedger } = await import("/src/lib/doodle/merge.ts");
    const prepared = (d) => d.modelVersions.filter((m) => m.source === "prepared").length;
    const ab = mergeDoodleLedger(la, lb, L1), ba = mergeDoodleLedger(lb, la, L1);
    // an OLD client seeded the same pack: legacy seq ids for the prepared facts
    const map = new Map(); let n = 0;
    const legacyId = (id) => { if (!map.has(id)) map.set(id, `${L1}:${id.split(":")[1][0]}${++n}`); return map.get(id); };
    const old = structuredClone(la);
    for (const c of old.cards) if (c.source === "prepared") c.id = legacyId(c.id);
    for (const d of old.datasetVersions) if (d.reason === "prepared") { d.id = legacyId(d.id); d.cardIds = d.cardIds.map((i) => map.get(i) ?? i); d.labels = Object.fromEntries(Object.entries(d.labels).map(([k, v]) => [map.get(k) ?? k, v])); }
    for (const m of old.modelVersions) if (m.source === "prepared") { m.id = legacyId(m.id); m.datasetId = map.get(m.datasetId) ?? m.datasetId; }
    for (const t of old.trials) t.modelId = map.get(t.modelId) ?? t.modelId;
    const mixed = mergeDoodleLedger(old, lb, L1);
    const legacyL2 = JSON.parse(legacy);
    const l2 = mergeDoodleLedger(legacyL2, chainL2, L2);
    const seedCards = la.cards.filter((c) => c.pack?.id === "doodle-l1-teacher").length;
    return { ab: prepared(ab), ba: prepared(ba), abCards: ab.cards.length, aCards: la.cards.length + lb.cards.length - seedCards,mixed: prepared(mixed), legacyIds: [legacyL2.cards, legacyL2.trials, legacyL2.datasetVersions, legacyL2.modelVersions].flat().map((x) => x.id), l2 };
  }, { la, lb, legacy: legacyRaw, chainL2, L1, L2 });
  check("two fresh devices seeding L1 merge to ONE prepared model (both orders)", r.ab === 1 && r.ba === 1, `a→b ${r.ab}, b→a ${r.ba}`);
  check("…one copy of each seed card, and every child-made card from BOTH devices", r.abCards === r.aCards, `${r.abCards} merged, expected A+B-seed = ${r.aCards}`);
  console.log(`INFO  mixed-version seed (old client legacy ids + new client pack ids): ${r.mixed} prepared models after merge — the disclosed, accepted limit`);
  const legacyKept = r.legacyIds.every((i) => ids(r.l2).includes(i));
  const newKept = ids(chainL2).every((i) => ids(r.l2).includes(i));
  check("legacy L2 ledger + new L2 ledger: the merge keeps every legacy id and every new id", legacyKept && newKept, `${ids(r.l2).length} records`);
  await ctx1.close();

  // 2. load the mixed ledger in the app, reload, carry into L3
  const st = structuredClone(chain);
  const slot = st.origins.flatMap((o) => o.localStorage).find((x) => x.name === "class-lab-v1");
  const v = JSON.parse(slot.value); v.state.projects[L2].doodle = r.l2; slot.value = JSON.stringify(v);
  writeFileSync(`${out}/mixed-l2-browser-state.json`, JSON.stringify(st));
  const ctx2 = await offline(await browser.newContext({ viewport: { width: 1024, height: 768 }, storageState: `${out}/mixed-l2-browser-state.json` }));
  const p2 = await ctx2.newPage(); p2.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
  const saved = async () => (await p2.evaluate(() => JSON.parse(localStorage.getItem("class-lab-v1")).state.projects));
  await p2.goto(`${origin}/projects/${L2}?bypass=on`); await p2.waitForTimeout(3000);
  await p2.screenshot({ path: `${out}/mix-l2-loaded.png` });
  await p2.getByText("Studio", { exact: true }).first().click().catch((e) => console.log("INFO  Studio click: " + e.message.split("\n")[0]));
  // open the first board step in the rail (the 5th rail item at 1024x768), then its bench
  await p2.mouse.click(991, 293); await p2.waitForTimeout(1200);
  await p2.getByText("Teach your AI", { exact: true }).first().click().catch((e) => console.log("INFO  step: " + e.message.split("\n")[0]));
  await p2.waitForTimeout(1500);
  await p2.getByRole("button", { name: /Let.s try/ }).first().click({ timeout: 8000 }).catch((e) => console.log("INFO  Let's try: " + e.message.split("\n")[0]));
  await p2.waitForTimeout(2000);
  await p2.screenshot({ path: `${out}/mix-l2-studio.png` });
  const after1 = ids((await saved())[L2].doodle);
  check("L2 page loads the mixed ledger and keeps every record", ids(r.l2).every((i) => after1.includes(i)) && after1.length === ids(r.l2).length, `${after1.length} records`);
  await p2.reload(); await p2.waitForTimeout(3000);
  const after2 = ids((await saved())[L2].doodle);
  check("after a reload, the same ids, unchanged", JSON.stringify([...after2].sort()) === JSON.stringify([...after1].sort()));
  await p2.goto(`${origin}/projects/${L3}?bypass=on`); await p2.waitForTimeout(3000);
  await p2.screenshot({ path: `${out}/mix-l3-carry.png` });
  const projects = await saved();
  check("L3 (carries L2) opens with the mixed L2 ledger intact", ids(projects[L2].doodle).length === after2.length);
  check("no browser errors", errors.length === 0, errors.join(" | "));
  await ctx2.close();
} finally { await browser.close(); }
console.log(fails ? `${fails} FAIL` : "ALL F0 MIX CHECKS PASS");
process.exit(fails ? 1 : 0);
