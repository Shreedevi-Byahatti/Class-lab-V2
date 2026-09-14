#!/usr/bin/env node
/**
 * eval-run-provenance — exercise the REAL write-provenance wrapper against the
 * REAL Pyodide, through the actual runPython export.
 *
 * The helper suite (pnpm eval:outputs) supplies `written` sets by hand, so it
 * cannot catch a defect in the wrapper itself. Codex's re-review of d96eaadf
 * found three that way: truncation and os.replace bypass FS.write entirely, and
 * a write that THROWS was being recorded as a successful mutation. This script
 * is the regression that would have caught them.
 *
 * It imports client/src/lib/pyodide.ts straight off the Vite dev server, so it
 * runs the shipped code path, not a copy.
 *
 *   pnpm -C <worktree> -F @class-lab/client dev --port 5186 &
 *   PORT=5186 CHROMIUM=<chrome> node scripts/eval-run-provenance.mjs
 */
let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("needs Playwright: pnpm browsers:install"); process.exit(2); }

const PORT = process.env.PORT || "5186";
// Vite may bind IPv6-only, where `localhost` can resolve to 127.0.0.1 and refuse.
// HOST=127.0.0.1 (or ::1) pins it; default keeps existing behaviour.
const HOST = process.env.HOST || "localhost";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT, HOST);
const EXEC = process.env.CHROMIUM || "/opt/pw-browsers/chromium";

// name -> { setup, program, expectProduced, expectTiny }
const CASES = [
  { name: "identical write is still attributed to this run",
    setup: `f=open('tiny.txt','w')\nf.write('SAME')\nf.close()`,
    program: `open('tiny.txt','w').write('SAME')`,
    expectProduced: ["tiny.txt"], expectTiny: "SAME" },
  { name: "read-only run claims nothing",
    setup: `f=open('tiny.txt','w')\nf.write('SAME')\nf.close()`,
    program: `_ = open('tiny.txt').read()`,
    expectProduced: [], expectTiny: "SAME" },
  { name: "truncation via open(w).close() bypasses FS.write but IS a mutation",
    setup: `f=open('tiny.txt','w')\nf.write('OLD')\nf.close()`,
    program: `open('tiny.txt','w').close()`,
    expectProduced: ["tiny.txt"], expectTiny: "" },
  { name: "os.replace bypasses FS.write but IS a mutation",
    setup: `f=open('tiny.txt','w')\nf.write('OLD')\nf.close()\ng=open('replacement.txt','w')\ng.write('NEW')\ng.close()`,
    program: `import os\nos.replace('replacement.txt','tiny.txt')`,
    expectProduced: ["tiny.txt"], expectTiny: "NEW" },
  { name: "a write that throws is NOT a successful mutation",
    setup: `f=open('tiny.txt','w')\nf.write('OLD')\nf.close()`,
    program: `import os\nfd=os.open('tiny.txt', os.O_RDONLY)\ntry:\n    os.write(fd,b'NEW')\nexcept OSError:\n    pass\nos.close(fd)`,
    expectProduced: [], expectTiny: "OLD" },
];

const browser = await chromium.launch({ executablePath: EXEC, headless: true });
const errs = [];

// One PAGE per case. The interpreter is a process-wide singleton with a
// filesystem nothing ever clears, so cases run in sequence contaminate each
// other -- os.replace in one left the next case's freshly written file absent
// from readdir. Isolating per page is the only way these assertions mean what
// they say.
const results = [];
for (const c of CASES) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errs.push(e.message.slice(0, 120)));
  await page.goto(`http://${HOST}:${PORT}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1200);
  const r = await page.evaluate(async (cc) => {
    const { runPython } = await import("/src/lib/pyodide.ts");
    const names = (x) => (x.newFiles || []).map((f) => f.name).sort();
    const tiny = (x) => {
      const f = (x.allFiles || []).find((y) => y.name === "tiny.txt");
      return f ? new TextDecoder().decode(f.bytes) : null;
    };
    const setup = await runPython(cc.setup);
    const run = await runPython(cc.program);
    return {
      ok: run.ok, produced: names(run), tiny: tiny(run),
      stderr: (run.stderr || "").slice(0, 120),
      diag: { setupOk: setup.ok, setupSaw: (setup.allFiles || []).map((f) => f.name) },
    };
  }, c);
  results.push({ name: c.name, ...r });
  await page.close();
}

await browser.close();

let fails = 0;
const eq = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
console.log("\nrun provenance — real Pyodide, real runPython\n");
console.log("  res  produced            tiny   case");
console.log("  " + "-".repeat(84));
for (let i = 0; i < CASES.length; i++) {
  const c = CASES[i], r = results[i];
  const okProduced = eq(r.produced, c.expectProduced);
  const okTiny = r.tiny === c.expectTiny;
  const ok = okProduced && okTiny && r.ok;
  if (!ok) fails++;
  console.log(
    `  ${(ok ? "pass" : "FAIL").padEnd(4)} ${JSON.stringify(r.produced).padEnd(19)} ${JSON.stringify(r.tiny).padEnd(6)} ${c.name}`,
  );
  if (!ok) {
    console.log(`        expected produced ${JSON.stringify(c.expectProduced)} tiny ${JSON.stringify(c.expectTiny)}`);
    console.log(`        diag ${JSON.stringify(r.diag)}  stderr=${JSON.stringify(r.stderr)}`);
  }
}
if (errs.length) console.log("\n  page errors:", errs.slice(0, 3));
console.log(`\n  ${fails} of ${CASES.length} cases fail\n`);
if (fails > 0) { console.error("RUN-PROVENANCE FAILED"); process.exit(1); }
console.log("ALL RUN-PROVENANCE CASES PASS");
