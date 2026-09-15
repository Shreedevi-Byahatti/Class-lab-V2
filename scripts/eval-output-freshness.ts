/**
 * eval-output-freshness — regression proof for task 1 (output freshness and
 * current-run output tracking). Covers T1-T5, R1-R3 (tasks/todo.md,
 * tasks/reconciliation.md) and the two corrections required by
 * tasks/codex-slice1-review.md.
 *
 * Three suites:
 *   A PRODUCED     which files this run made, incl. same-millisecond rewrites
 *   B PERSIST      the gate, as booleans
 *   D DERIVATION   the gate driven from modelled asset records, replicating the
 *                  component's own input-staging precedence -- the coverage
 *                  Codex asked for, because the boolean suite cannot exercise
 *                  how storedPresent/storedHash are DERIVED
 *
 * Every suite also runs the superseded rule it replaced, and the script fails if
 * a superseded rule stops failing -- so a case cannot quietly stop proving its
 * defect.
 *
 *   pnpm eval:outputs
 */
import {
  classifyProduced,
  hashBytes,
  mergeStoredHashes,
  reconcileOutputHashes,
  shouldPersist,
  snapshotEntry,
  type RunSnapshot,
  type PostRunFile,
} from "../client/src/lib/runOutputs";

const enc = (s: string) => new TextEncoder().encode(s);

/* ── suite A: produced ─────────────────────────────────────────────────────── */

/** The originally shipped rule (pyodide.ts, pre-aece121a). */
function legacyProduced(inputNames: string[], after: PostRunFile[]): string[] {
  const inputs = new Set(inputNames);
  return after.filter((f) => !inputs.has(f.name)).map((f) => f.name);
}

type ProducedCase = {
  id: string;
  what: string;
  staged: { name: string; body: string; mtimeMs: number }[];
  inputNames: string[];
  after: { name: string; body: string; mtimeMs: number }[];
  /** basenames the runtime observed being written during execution */
  written: string[];
  expectProduced: string[];
};

const PRODUCED_CASES: ProducedCase[] = [
  {
    id: "T1", what: "corrected rerun replaces the saved artifact",
    staged: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }, { name: "comic_page.png", body: "TWO", mtimeMs: 1000 }],
    inputNames: ["strip.png", "comic_page.png"],
    after: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }, { name: "comic_page.png", body: "FOUR", mtimeMs: 2000 }],
    written: ["comic_page.png"], expectProduced: ["comic_page.png"],
  },
  {
    id: "T2", what: "an untouched input is never re-emitted",
    staged: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }],
    inputNames: ["strip.png"],
    after: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }],
    written: [], expectProduced: [],
  },
  {
    id: "T4", what: "a first-time output is produced",
    staged: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }],
    inputNames: ["strip.png"],
    after: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }, { name: "panel1.png", body: "P1", mtimeMs: 2000 }],
    written: ["panel1.png"], expectProduced: ["panel1.png"],
  },
  {
    id: "T5", what: "a rebound PDF is produced (non-image parity)",
    staged: [{ name: "comic.pdf", body: "PDF-V1", mtimeMs: 1000 }],
    inputNames: ["comic.pdf"],
    after: [{ name: "comic.pdf", body: "PDF-V2", mtimeMs: 2000 }],
    written: ["comic.pdf"], expectProduced: ["comic.pdf"],
  },
  {
    id: "R1", what: "identical correct rerun is still attributed to this run",
    staged: [{ name: "comic_page.png", body: "CORRECT", mtimeMs: 1000 }],
    inputNames: ["comic_page.png"],
    after: [{ name: "comic_page.png", body: "CORRECT", mtimeMs: 2000 }],
    written: ["comic_page.png"], expectProduced: ["comic_page.png"],
  },
  {
    id: "R1ms", what: "identical rewrite in the SAME millisecond is still produced (Codex #2)",
    staged: [{ name: "comic_page.png", body: "CORRECT", mtimeMs: 1000 }],
    inputNames: ["comic_page.png"],
    // byte-identical AND mtime unchanged: only write provenance can see this
    after: [{ name: "comic_page.png", body: "CORRECT", mtimeMs: 1000 }],
    written: ["comic_page.png"], expectProduced: ["comic_page.png"],
  },
  {
    id: "R2", what: "a no-write attempt produces nothing",
    staged: [{ name: "comic_page.png", body: "CORRECT", mtimeMs: 1000 }],
    inputNames: ["comic_page.png"],
    after: [{ name: "comic_page.png", body: "CORRECT", mtimeMs: 1000 }],
    written: [], expectProduced: [],
  },
  {
    id: "R3", what: "a residual file from an earlier run is not claimed",
    staged: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }, { name: "panel4.png", body: "OLD", mtimeMs: 500 }],
    inputNames: ["strip.png"],
    after: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }, { name: "panel4.png", body: "OLD", mtimeMs: 500 }],
    written: [], expectProduced: [],
  },
  {
    id: "R3b", what: "a partial run claims only what it wrote",
    staged: [
      { name: "strip.png", body: "STRIP", mtimeMs: 1000 },
      { name: "panel3.png", body: "OLD3", mtimeMs: 500 },
      { name: "panel4.png", body: "OLD4", mtimeMs: 500 },
    ],
    inputNames: ["strip.png"],
    after: [
      { name: "strip.png", body: "STRIP", mtimeMs: 1000 },
      { name: "panel3.png", body: "NEW3", mtimeMs: 2000 },
      { name: "panel4.png", body: "OLD4", mtimeMs: 500 },
    ],
    written: ["panel3.png"], expectProduced: ["panel3.png"],
  },
];

/* ── suite B: the gate as booleans ─────────────────────────────────────────── */

/** superseded gate #1: "did the bytes change since staging" (commit aece121a). */
function gateContentChangedOnly(a: { producedHash: string; snapshotHash?: string }): boolean {
  return a.snapshotHash !== a.producedHash;
}
/** superseded gate #2: "is there an output with this name" (commit ca562a30). */
function gateFilenameOnly(a: { producedHash: string; snapshotHash?: string; storedPresent: boolean }): boolean {
  return a.snapshotHash !== a.producedHash || !a.storedPresent;
}

/* ── suite D: derivation from modelled records ─────────────────────────────── */

type Asset = { id: string; filename: string; body: string };
type ProjectRec = {
  assetIds: string[];      // source assets (AI-generated / uploaded)
  outputIds: string[];     // code outputs
  outputHashes: Record<string, string>;
  /** filename -> asset id the learner KEPT (lib/artReview.ts) */
  acceptedArt?: Record<string, string>;
  /** asset id -> keep | reject */
  artDecisions?: Record<string, "keep" | "reject">;
};

/** Replicates ProjectWorkspacePage's input staging EXACTLY: the learner's kept
 *  picture first, then source assets newest-first leaving out pictures they set
 *  aside, then those set-aside pictures (stand-ins), then outputs, then seeds.
 *  First-wins by filename throughout. */
function stageInputs(p: ProjectRec, assets: Record<string, Asset>, seeds: { filename: string; body: string }[]) {
  const staged = new Map<string, string>();
  const put = (id: string) => { const a = assets[id]; if (a && !staged.has(a.filename)) staged.set(a.filename, a.body); };
  for (const id of Object.values(p.acceptedArt ?? {})) put(id);
  const newestFirst = [...p.assetIds].reverse();
  const setAside = (id: string) => p.artDecisions?.[id] === "reject";
  for (const id of newestFirst.filter((id) => !setAside(id))) put(id);
  for (const id of newestFirst.filter(setAside)) put(id);
  for (const id of p.outputIds) put(id);
  for (const s of seeds) { if (!staged.has(s.filename)) staged.set(s.filename, s.body); }
  return staged;
}

/** The superseded staging order (oldest source first), kept so the regeneration
 *  case can show it staged the stale strip. */
function stageInputsOldestFirst(p: ProjectRec, assets: Record<string, Asset>): Map<string, string> {
  const staged = new Map<string, string>();
  for (const id of p.assetIds) { const a = assets[id]; if (a && !staged.has(a.filename)) staged.set(a.filename, a.body); }
  return staged;
}

type DerivCase = {
  id: string;
  what: string;
  project: ProjectRec;
  assets: Record<string, Asset>;
  seeds: { filename: string; body: string }[];
  /** filename the program writes, and the bytes it writes */
  writes: { filename: string; body: string };
  expectStagedInput: string;   // what the loader should have staged for that name
  expectPersist: boolean;
};

const H = async (s: string) => hashBytes(enc(s));

function derivCases(hA: string, hB: string): DerivCase[] {
  return [
    {
      id: "D1",
      what: "source A shadows saved output B; program rewrites A (Codex #1)",
      project: { assetIds: ["s1"], outputIds: ["o1"], outputHashes: { "hero.png": hB } },
      assets: { s1: { id: "s1", filename: "hero.png", body: "A" }, o1: { id: "o1", filename: "hero.png", body: "B" } },
      seeds: [],
      writes: { filename: "hero.png", body: "A" },
      expectStagedInput: "A",
      expectPersist: true,
    },
    {
      id: "D2",
      what: "replacement upload failed; older same-name output still stored",
      project: { assetIds: [], outputIds: ["o1"], outputHashes: { "comic_page.png": hA } },
      assets: { o1: { id: "o1", filename: "comic_page.png", body: "A" } },
      seeds: [],
      writes: { filename: "comic_page.png", body: "B" },
      expectStagedInput: "A",
      expectPersist: true,
    },
    {
      id: "D3",
      what: "identical rerun of genuinely-stored bytes must NOT duplicate (R1)",
      project: { assetIds: [], outputIds: ["o1"], outputHashes: { "comic_page.png": hA } },
      assets: { o1: { id: "o1", filename: "comic_page.png", body: "A" } },
      seeds: [],
      writes: { filename: "comic_page.png", body: "A" },
      expectStagedInput: "A",
      expectPersist: false,
    },
    {
      id: "D4",
      what: "asset deleted from Files panel; hash record is stale",
      project: { assetIds: [], outputIds: [], outputHashes: { "comic_page.png": hA } },
      assets: {},
      seeds: [{ filename: "comic_page.png", body: "A" }],
      writes: { filename: "comic_page.png", body: "A" },
      expectStagedInput: "A",
      expectPersist: true,
    },
    {
      id: "D5",
      what: "Reset project cleared the record; interpreter files survived",
      project: { assetIds: [], outputIds: [], outputHashes: {} },
      assets: {},
      seeds: [],
      writes: { filename: "panel1.png", body: "P1" },
      expectStagedInput: "",
      expectPersist: true,
    },
    {
      id: "D7",
      what: "regeneration appended a NEW same-name source; Python must be handed the NEW one (§3 pipeline)",
      project: { assetIds: ["s-old", "s-new"], outputIds: [], outputHashes: {} },
      assets: { "s-old": { id: "s-old", filename: "strip.png", body: "OLD-5-PANEL" }, "s-new": { id: "s-new", filename: "strip.png", body: "NEW-2x2" } },
      seeds: [],
      writes: { filename: "panel1.png", body: "P1" },
      expectStagedInput: "",           // panel1.png is not an input; the staging assertion below is explicit
      expectPersist: true,
    },
    {
      id: "D6",
      what: "output exists but predates hash recording: unknown equality must save",
      project: { assetIds: [], outputIds: ["o1"], outputHashes: {} },
      assets: { o1: { id: "o1", filename: "comic_page.png", body: "A" } },
      seeds: [],
      writes: { filename: "comic_page.png", body: "A" },
      expectStagedInput: "A",
      expectPersist: true,
    },
  ];
}

const sorted = (a: string[]) => [...a].sort().join(",");
const mark = (ok: boolean) => (ok ? "pass" : "FAIL");

async function main() {
  let fails = 0;
  let supersededFails = 0;

  // ---- suite A ----
  console.log("\nA · produced-this-run\n");
  console.log("  case  legacy now   behaviour");
  console.log("  " + "-".repeat(76));
  for (const c of PRODUCED_CASES) {
    const snapshot: RunSnapshot = new Map();
    for (const f of c.staged) snapshot.set(f.name, await snapshotEntry(enc(f.body), f.mtimeMs));
    const after: PostRunFile[] = c.after.map((f) => ({ name: f.name, bytes: enc(f.body), mtimeMs: f.mtimeMs }));
    const produced = await classifyProduced(snapshot, after, new Set(c.written));
    const okNow = sorted(produced.map((p) => p.name)) === sorted(c.expectProduced);
    const okOld = sorted(legacyProduced(c.inputNames, after)) === sorted(c.expectProduced);
    if (!okNow) fails++;
    if (!okOld) supersededFails++;
    console.log(`  ${c.id.padEnd(5)} ${mark(okOld).padEnd(6)} ${mark(okNow).padEnd(5)} ${c.what}`);
    if (!okNow) console.log(`         expected [${sorted(c.expectProduced)}] got [${sorted(produced.map((p) => p.name))}]`);
  }

  // ---- suite B ----
  const hA = await H("A"), hB = await H("B");
  const BOOL_CASES = [
    { id: "P1", what: "upload failed; identical rerun must retry", producedHash: hA, snapshotHash: hA, storedHash: undefined as string | undefined, storedPresent: false, expect: true },
    { id: "P2", what: "asset deleted; identical rerun must recreate", producedHash: hA, snapshotHash: hA, storedHash: hA, storedPresent: false, expect: true },
    { id: "P3", what: "reset project; identical rerun must persist", producedHash: hA, snapshotHash: hA, storedHash: undefined, storedPresent: false, expect: true },
    { id: "P4", what: "identical rerun of stored bytes must NOT duplicate", producedHash: hA, snapshotHash: hA, storedHash: hA, storedPresent: true, expect: false },
    { id: "P5", what: "corrected rerun must persist the new version", producedHash: hB, snapshotHash: hA, storedHash: hA, storedPresent: true, expect: true },
    { id: "P6", what: "brand new output must persist", producedHash: hA, snapshotHash: undefined, storedHash: undefined, storedPresent: false, expect: true },
    { id: "P7", what: "stored bytes differ from produced despite same name", producedHash: hA, snapshotHash: hA, storedHash: hB, storedPresent: true, expect: true },
  ];
  console.log("\nB · persistence gate\n");
  console.log("  case  g1    g2    now   behaviour");
  console.log("  " + "-".repeat(76));
  for (const c of BOOL_CASES) {
    const now = shouldPersist({ producedHash: c.producedHash, storedHash: c.storedHash, storedPresent: c.storedPresent });
    const g1 = gateContentChangedOnly(c);
    const g2 = gateFilenameOnly(c);
    const okNow = now === c.expect;
    if (!okNow) fails++;
    if (g1 !== c.expect || g2 !== c.expect) supersededFails++;
    console.log(`  ${c.id.padEnd(5)} ${mark(g1 === c.expect).padEnd(5)} ${mark(g2 === c.expect).padEnd(5)} ${mark(okNow).padEnd(5)} ${c.what}`);
    if (!okNow) console.log(`         expected persist=${c.expect} got ${now}`);
  }

  // ---- suite D ----
  console.log("\nD · gate derived from asset records (staging precedence replicated)\n");
  console.log("  case  g2    now   behaviour");
  console.log("  " + "-".repeat(76));
  for (const c of derivCases(hA, hB)) {
    const staged = stageInputs(c.project, c.assets, c.seeds);
    const stagedBody = staged.get(c.writes.filename) ?? "";
    if (stagedBody !== c.expectStagedInput) {
      fails++;
      console.log(`  ${c.id.padEnd(5)} staging mismatch: expected "${c.expectStagedInput}" got "${stagedBody}"`);
      continue;
    }
    const producedHash = await H(c.writes.body);
    const storedPresent = c.project.outputIds.some((id) => c.assets[id]?.filename === c.writes.filename);
    const storedHash = c.project.outputHashes[c.writes.filename];
    const now = shouldPersist({ producedHash, storedHash, storedPresent });
    const snapshotHash = stagedBody ? await H(stagedBody) : undefined;
    const g2 = gateFilenameOnly({ producedHash, snapshotHash, storedPresent });
    const okNow = now === c.expectPersist;
    if (!okNow) fails++;
    if (g2 !== c.expectPersist) supersededFails++;
    console.log(`  ${c.id.padEnd(5)} ${mark(g2 === c.expectPersist).padEnd(5)} ${mark(okNow).padEnd(5)} ${c.what}`);
    if (!okNow) console.log(`         expected persist=${c.expectPersist} got ${now}`);
  }

  // ---- suite E: lifecycle transitions ----
  // Sequences, not preassembled maps. Each step applies the SAME expression the
  // corresponding store reducer applies, and hydration uses the real
  // reconcileOutputHashes export.
  type World = { outputIds: string[]; hashes: Record<string, string>; assets: Record<string, { filename: string }> };
  const saveOk = (w: World, id: string, filename: string, hash: string): World => ({
    outputIds: [...w.outputIds, id],
    assets: { ...w.assets, [id]: { filename } },
    hashes: { ...w.hashes, [filename]: hash },           // noteOutputHash, only after success
  });
  const saveFailed = (w: World, filename: string): World => {
    const h = { ...w.hashes }; delete h[filename];        // forgetOutputHash
    return { ...w, hashes: h };
  };
  const removeAsset = (w: World, id: string): World => {  // store.removeAsset
    const name = w.assets[id]?.filename;
    const outputIds = w.outputIds.filter((x) => x !== id);
    const assets = { ...w.assets }; delete assets[id];
    const hashes = { ...w.hashes };
    if (name && outputIds.length !== w.outputIds.length) delete hashes[name];
    return { outputIds, assets, hashes };
  };
  const hydrate = (local: World | null, server: World): World => {
    const l = local ?? { outputIds: [], hashes: {}, assets: {} };
    const outputIds = Array.from(new Set([...l.outputIds, ...server.outputIds]));
    const assets = { ...server.assets, ...l.assets };
    return {
      outputIds, assets,
      hashes: reconcileOutputHashes(
        mergeStoredHashes(l.hashes, server.hashes, local !== null),
        outputIds, assets,
      ) ?? {},
    };
  };
  const gate = (w: World, filename: string, producedHash: string) =>
    shouldPersist({
      producedHash,
      storedHash: w.hashes[filename],
      storedPresent: w.outputIds.some((id) => w.assets[id]?.filename === filename),
    });

  const EMPTY: World = { outputIds: [], hashes: {}, assets: {} };
  const F = "comic_page.png";
  const E: { id: string; what: string; run: () => boolean; expect: boolean }[] = [
    { id: "E1", what: "save, then delete the output: identical rerun must re-save",
      run: () => gate(removeAsset(saveOk(EMPTY, "o1", F, hA), "o1"), F, hA), expect: true },
    { id: "E2", what: "save A, save B (duplicate row), delete one: rerun of B must re-save",
      run: () => gate(removeAsset(saveOk(saveOk(EMPTY, "o1", F, hA), "o2", F, hB), "o2"), F, hB), expect: true },
    { id: "E3", what: "failed save invalidates evidence: rerun must save",
      run: () => gate(saveFailed(saveOk(EMPTY, "o1", F, hA), F), F, hA), expect: true },
    { id: "E4", what: "steady state: identical rerun of a genuinely stored artifact must NOT duplicate",
      run: () => gate(saveOk(EMPTY, "o1", F, hA), F, hA), expect: false },
    { id: "E5", what: "hydration keeps evidence whose output survived (no duplicate on reload)",
      run: () => gate(hydrate(saveOk(EMPTY, "o1", F, hA), EMPTY), F, hA), expect: false },
    { id: "E6", what: "hydration drops evidence for an output another device deleted",
      run: () => gate(hydrate({ outputIds: [], hashes: {}, assets: {} },
                              { outputIds: [], hashes: { [F]: hA }, assets: {} }), F, hA), expect: true },
    { id: "E8", what: "deletion invalidation then hydration: older server hash must NOT resurrect",
      run: () => {
        const afterDelete = removeAsset(saveOk(saveOk(EMPTY, "old", F, hA), "deleted", F, hB), "deleted");
        const staleServer: World = { outputIds: ["old", "deleted"], hashes: { [F]: hB }, assets: { old: { filename: F }, deleted: { filename: F } } };
        return gate(hydrate(afterDelete, staleServer), F, hB);
      }, expect: true },
    { id: "E9", what: "failed-save invalidation then hydration: older server hash must NOT resurrect",
      run: () => {
        const afterFail = saveFailed(saveOk(EMPTY, "o1", F, hA), F);
        const staleServer: World = { outputIds: ["o1"], hashes: { [F]: hA }, assets: { o1: { filename: F } } };
        return gate(hydrate(afterFail, staleServer), F, hA);
      }, expect: true },
    { id: "E10", what: "fresh device with NO local state still adopts server evidence (no duplicate storm)",
      run: () => {
        const server: World = { outputIds: ["o1"], hashes: { [F]: hA }, assets: { o1: { filename: F } } };
        return gate(hydrate(null, server), F, hA);
      }, expect: false },
    { id: "E7", what: "hydration keeps evidence it cannot yet evaluate (asset cache cold)",
      run: () => gate(hydrate({ outputIds: ["o1"], hashes: { [F]: hA }, assets: {} },
                              { outputIds: ["o1"], hashes: {}, assets: {} }), F, hA), expect: true },
  ];
  console.log("\nE · lifecycle transitions (sequences through the reducers' own expressions)\n");
  console.log("  case  now   behaviour");
  console.log("  " + "-".repeat(76));
  for (const c of E) {
    const got = c.run();
    const ok = got === c.expect;
    if (!ok) fails++;
    console.log(`  ${c.id.padEnd(5)} ${mark(ok).padEnd(5)} ${c.what}`);
    if (!ok) console.log(`         expected persist=${c.expect} got ${got}`);
  }

  // D7 staging assertions: current order hands Python the NEW strip; the
  // superseded oldest-first order handed it the OLD one.
  {
    const d7 = derivCases(hA, hB).find((c) => c.id === "D7")!;
    const now = stageInputs(d7.project, d7.assets, d7.seeds).get("strip.png");
    const old = stageInputsOldestFirst(d7.project, d7.assets).get("strip.png");
    const okNow = now === "NEW-2x2", okOld = old === "OLD-5-PANEL";
    if (!okNow) fails++;
    if (okOld) supersededFails++;
    console.log(`\n  D7s   ${mark(!okOld).padEnd(5)} ${mark(okNow).padEnd(5)} strip.png staged for Python: newest-first="${now}", oldest-first(superseded)="${old}"`);
  }

  // D8/D9 staging assertions: the learner's decisions outrank recency. A kept
  // older picture beats a newer unreviewed one (a late regeneration must not
  // swap the picture they built on); a set-aside picture yields to any other
  // candidate and only stands in when it is all there is.
  {
    const assets = {
      "h-old": { id: "h-old", filename: "hero.png", body: "KEPT-OLD" },
      "h-new": { id: "h-new", filename: "hero.png", body: "NEW-UNREVIEWED" },
    };
    const kept = { assetIds: ["h-old", "h-new"], outputIds: [], outputHashes: {}, acceptedArt: { "hero.png": "h-old" }, artDecisions: { "h-old": "keep" as const } };
    const gotKept = stageInputs(kept, assets, []).get("hero.png");
    const okKept = gotKept === "KEPT-OLD";
    if (!okKept) fails++;
    console.log(`  D8s   ${"".padEnd(5)} ${mark(okKept).padEnd(5)} kept older hero.png beats the newer unreviewed one: staged="${gotKept}"`);

    const setAside = { assetIds: ["h-old", "h-new"], outputIds: [], outputHashes: {}, artDecisions: { "h-new": "reject" as const } };
    const gotAside = stageInputs(setAside, assets, []).get("hero.png");
    const alone = { assetIds: ["h-new"], outputIds: [], outputHashes: {}, artDecisions: { "h-new": "reject" as const } };
    const gotAlone = stageInputs(alone, assets, []).get("hero.png");
    const okAside = gotAside === "KEPT-OLD" && gotAlone === "NEW-UNREVIEWED";
    if (!okAside) fails++;
    console.log(`  D9s   ${"".padEnd(5)} ${mark(okAside).padEnd(5)} a set-aside newer hero.png yields to the other one ("${gotAside}"), stands in when alone ("${gotAlone}")`);
  }

  console.log(`\n  superseded rules fail ${supersededFails} case(s) — the defects being fixed`);
  console.log(`  current rules fail ${fails} case(s)\n`);
  if (fails > 0) { console.error("OUTPUT-FRESHNESS FAILED"); process.exit(1); }
  if (supersededFails === 0) {
    console.error("SUSPICIOUS: no superseded rule fails any case; these no longer prove the defects");
    process.exit(1);
  }
  console.log("ALL OUTPUT-FRESHNESS CASES PASS");
}

main();
