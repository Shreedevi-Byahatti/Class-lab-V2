/**
 * eval-output-freshness — regression proof for task 1 (output freshness and
 * current-run output tracking). Covers T1-T5 and R1-R3 from tasks/todo.md and
 * tasks/reconciliation.md.
 *
 * Runs every case against BOTH rules:
 *   legacy  the shipped rule, "emit every post-run file that is not an input"
 *   current classifyProduced() from client/src/lib/runOutputs.ts
 *
 * The legacy column is kept deliberately: it is the demonstration that these
 * cases fail today, and it keeps failing if anyone reverts the mechanism.
 *
 *   pnpm eval:outputs
 */
import {
  classifyProduced,
  shouldPersist,
  snapshotEntry,
  type RunSnapshot,
  type PostRunFile,
} from "../client/src/lib/runOutputs";

const enc = (s: string) => new TextEncoder().encode(s);

/** The shipped rule, reproduced exactly (pyodide.ts:211). */
function legacyProduced(inputNames: string[], after: PostRunFile[]): string[] {
  const inputs = new Set(inputNames);
  return after.filter((f) => !inputs.has(f.name)).map((f) => f.name);
}

type Case = {
  id: string;
  what: string;
  /** files on the FS after inputs are staged, before user code runs */
  staged: { name: string; body: string; mtimeMs: number }[];
  /** which of those were staged as this run's inputs */
  inputNames: string[];
  /** files on the FS after user code ran */
  after: { name: string; body: string; mtimeMs: number }[];
  /** names that MUST be attributed to this run */
  expectProduced: string[];
  /** names that must be stored again (subset of expectProduced) */
  expectStored: string[];
};

const CASES: Case[] = [
  {
    id: "T1",
    what: "corrected rerun replaces the saved artifact",
    staged: [
      { name: "strip.png", body: "STRIP", mtimeMs: 1000 },
      { name: "comic_page.png", body: "TWO-PANEL", mtimeMs: 1000 },
    ],
    inputNames: ["strip.png", "comic_page.png"],
    after: [
      { name: "strip.png", body: "STRIP", mtimeMs: 1000 },
      { name: "comic_page.png", body: "FOUR-PANEL", mtimeMs: 2000 },
    ],
    expectProduced: ["comic_page.png"],
    expectStored: ["comic_page.png"],
  },
  {
    id: "T2",
    what: "an untouched input is never re-emitted or duplicated",
    staged: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }],
    inputNames: ["strip.png"],
    after: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }],
    expectProduced: [],
    expectStored: [],
  },
  {
    id: "T4",
    what: "a first-time output is produced and stored",
    staged: [{ name: "strip.png", body: "STRIP", mtimeMs: 1000 }],
    inputNames: ["strip.png"],
    after: [
      { name: "strip.png", body: "STRIP", mtimeMs: 1000 },
      { name: "panel1.png", body: "P1", mtimeMs: 2000 },
    ],
    expectProduced: ["panel1.png"],
    expectStored: ["panel1.png"],
  },
  {
    id: "T5",
    what: "a rebound PDF replaces the prior one (non-image parity)",
    staged: [{ name: "comic.pdf", body: "PDF-V1", mtimeMs: 1000 }],
    inputNames: ["comic.pdf"],
    after: [{ name: "comic.pdf", body: "PDF-V2", mtimeMs: 2000 }],
    expectProduced: ["comic.pdf"],
    expectStored: ["comic.pdf"],
  },
  {
    id: "R1",
    what: "identical correct rerun still passes, without storing a duplicate",
    staged: [
      { name: "panel1_b.png", body: "P1B", mtimeMs: 1000 },
      { name: "comic_page.png", body: "CORRECT", mtimeMs: 1000 },
    ],
    inputNames: ["panel1_b.png", "comic_page.png"],
    after: [
      { name: "panel1_b.png", body: "P1B", mtimeMs: 1000 },
      // same bytes written again; only mtime moves
      { name: "comic_page.png", body: "CORRECT", mtimeMs: 2000 },
    ],
    expectProduced: ["comic_page.png"],
    expectStored: [],
  },
  {
    id: "R2",
    what: "a no-write attempt earns nothing from a previously correct artifact",
    staged: [
      { name: "panel1_b.png", body: "P1B", mtimeMs: 1000 },
      { name: "comic_page.png", body: "CORRECT", mtimeMs: 1000 },
    ],
    inputNames: ["panel1_b.png", "comic_page.png"],
    after: [
      { name: "panel1_b.png", body: "P1B", mtimeMs: 1000 },
      { name: "comic_page.png", body: "CORRECT", mtimeMs: 1000 },
    ],
    expectProduced: [],
    expectStored: [],
  },
  {
    id: "R3",
    what: "a residual file from an earlier run is not claimed by this one",
    staged: [
      { name: "strip.png", body: "STRIP", mtimeMs: 1000 },
      // left behind by an earlier run; the FS is a session-wide singleton
      { name: "panel4.png", body: "OLD-P4", mtimeMs: 500 },
    ],
    inputNames: ["strip.png"],
    after: [
      { name: "strip.png", body: "STRIP", mtimeMs: 1000 },
      { name: "panel4.png", body: "OLD-P4", mtimeMs: 500 },
    ],
    expectProduced: [],
    expectStored: [],
  },
  {
    id: "R3b",
    what: "a partial run claims only what it actually wrote",
    staged: [
      { name: "strip.png", body: "STRIP", mtimeMs: 1000 },
      { name: "panel3.png", body: "OLD-P3", mtimeMs: 500 },
      { name: "panel4.png", body: "OLD-P4", mtimeMs: 500 },
    ],
    inputNames: ["strip.png"],
    after: [
      { name: "strip.png", body: "STRIP", mtimeMs: 1000 },
      { name: "panel3.png", body: "NEW-P3", mtimeMs: 2000 },
      { name: "panel4.png", body: "OLD-P4", mtimeMs: 500 },
    ],
    expectProduced: ["panel3.png"],
    expectStored: ["panel3.png"],
  },
];

/* ---- persistence gate -------------------------------------------------------
 * classifyProduced says what the RUN produced; it cannot say what is STORED.
 * An adversarial review of the first cut of this change found that gating the
 * upload on contentChanged alone silently loses a learner's artifact in three
 * reachable ways, all of which the pre-change rule accidentally self-healed.
 * `gateWasContentChangedOnly` is that first cut, kept so these cases keep
 * proving the regression. */
function gateWasContentChangedOnly(a: { contentChanged: boolean; alreadyStored: boolean }): boolean {
  return a.contentChanged;
}

type PersistCase = {
  id: string;
  what: string;
  contentChanged: boolean;
  alreadyStored: boolean;
  expectPersist: boolean;
};

const PERSIST_CASES: PersistCase[] = [
  {
    id: "P1",
    what: "run 1's upload failed; identical rerun must retry, not skip forever",
    contentChanged: false,
    alreadyStored: false,
    expectPersist: true,
  },
  {
    id: "P2",
    what: "learner deleted the saved asset; identical rerun must recreate it",
    contentChanged: false,
    alreadyStored: false,
    expectPersist: true,
  },
  {
    id: "P3",
    what: "Reset project emptied outputIds without reloading; identical rerun must persist",
    contentChanged: false,
    alreadyStored: false,
    expectPersist: true,
  },
  {
    id: "P4",
    what: "R1 proper: identical rerun of already-stored bytes must NOT duplicate",
    contentChanged: false,
    alreadyStored: true,
    expectPersist: false,
  },
  {
    id: "P5",
    what: "corrected rerun of stored bytes must persist the new version",
    contentChanged: true,
    alreadyStored: true,
    expectPersist: true,
  },
  {
    id: "P6",
    what: "brand new output must persist",
    contentChanged: true,
    alreadyStored: false,
    expectPersist: true,
  },
];

const sorted = (a: string[]) => [...a].sort().join(",");

async function main() {
  let currentFails = 0;
  let legacyFails = 0;
  const rows: string[] = [];

  for (const c of CASES) {
    const snapshot: RunSnapshot = new Map();
    for (const f of c.staged) {
      snapshot.set(f.name, await snapshotEntry(enc(f.body), f.mtimeMs));
    }
    const after: PostRunFile[] = c.after.map((f) => ({
      name: f.name,
      bytes: enc(f.body),
      mtimeMs: f.mtimeMs,
    }));

    const produced = await classifyProduced(snapshot, after);
    const producedNames = produced.map((p) => p.name);
    const storedNames = produced.filter((p) => p.contentChanged).map((p) => p.name);

    const okProduced = sorted(producedNames) === sorted(c.expectProduced);
    const okStored = sorted(storedNames) === sorted(c.expectStored);
    const okCurrent = okProduced && okStored;
    if (!okCurrent) currentFails++;

    const legacyNames = legacyProduced(c.inputNames, after);
    const okLegacy = sorted(legacyNames) === sorted(c.expectProduced);
    if (!okLegacy) legacyFails++;

    rows.push(
      `  ${c.id.padEnd(4)} ${(okLegacy ? "pass" : "FAIL").padEnd(5)} ${(okCurrent ? "pass" : "FAIL").padEnd(5)} ${c.what}`,
    );
    if (!okCurrent) {
      rows.push(`        produced expected [${sorted(c.expectProduced)}] got [${sorted(producedNames)}]`);
      rows.push(`        stored   expected [${sorted(c.expectStored)}] got [${sorted(storedNames)}]`);
    }
    if (!okLegacy) {
      rows.push(`        legacy produced [${sorted(legacyNames)}]`);
    }
  }

  console.log("\noutput-freshness regression\n");
  console.log("  case legacy current  behaviour");
  console.log("  " + "-".repeat(74));
  console.log(rows.join("\n"));
  console.log(
    `\n  legacy rule: ${legacyFails} of ${CASES.length} cases fail (this is the defect being fixed)`,
  );
  console.log(`  current rule: ${currentFails} of ${CASES.length} cases fail\n`);

  // ---- persistence gate ----
  let persistFails = 0;
  let oldGateFails = 0;
  const prows: string[] = [];
  for (const c of PERSIST_CASES) {
    const got = shouldPersist({ contentChanged: c.contentChanged, alreadyStored: c.alreadyStored });
    const old = gateWasContentChangedOnly({ contentChanged: c.contentChanged, alreadyStored: c.alreadyStored });
    const okNow = got === c.expectPersist;
    const okOld = old === c.expectPersist;
    if (!okNow) persistFails++;
    if (!okOld) oldGateFails++;
    prows.push(
      `  ${c.id.padEnd(4)} ${(okOld ? "pass" : "FAIL").padEnd(5)} ${(okNow ? "pass" : "FAIL").padEnd(5)} ${c.what}`,
    );
    if (!okNow) prows.push(`        expected persist=${c.expectPersist} got ${got}`);
  }
  console.log("persistence gate\n");
  console.log("  case old   now    behaviour");
  console.log("  " + "-".repeat(74));
  console.log(prows.join("\n"));
  console.log(
    `\n  contentChanged-only gate: ${oldGateFails} of ${PERSIST_CASES.length} cases fail (the regression an adversarial review caught)`,
  );
  console.log(`  current gate: ${persistFails} of ${PERSIST_CASES.length} cases fail\n`);

  if (currentFails > 0 || persistFails > 0) {
    console.error("OUTPUT-FRESHNESS FAILED");
    process.exit(1);
  }
  if (oldGateFails === 0) {
    console.error("SUSPICIOUS: the contentChanged-only gate passes every case; these no longer prove the regression");
    process.exit(1);
  }
  if (legacyFails === 0) {
    console.error(
      "SUSPICIOUS: the legacy rule passes every case, so these cases no longer demonstrate the defect",
    );
    process.exit(1);
  }
  console.log("ALL OUTPUT-FRESHNESS CASES PASS");
}

main();
