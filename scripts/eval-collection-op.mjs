#!/usr/bin/env node
/**
 * eval-collection-op — proves `require_collection_min` against REAL Pyodide,
 * through the shipped astInspect + gradeSolution, before any lesson depends
 * on it.
 *
 * It exists because this op is the one gate module 8's whole spine rests on:
 * "at least N real eval cases exist". If it can be satisfied by printing a
 * number or by `[{}] * 10`, the module's central claim is decoration. Each
 * case below is a way a child could try to get past it.
 *
 *   cd client && npx vite --port 5191 --strictPort
 *   node scripts/eval-collection-op.mjs
 */
import { chromium } from "playwright";
const PORT = process.env.PORT || "5191";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);

const CASES = [
  { name: "ten real cases pass",
    want: true, rule: "require_collection_min:CASES,10",
    code: "CASES = [\n" + Array.from({ length: 10 }, (_, i) => `    {"input": "q${i}", "good": "a${i}"},`).join("\n") + "\n]\nprint(len(CASES))" },
  { name: "three cases fail a ten-case gate",
    want: false, rule: "require_collection_min:CASES,10",
    code: 'CASES = [{"input": "a"}, {"input": "b"}, {"input": "c"}]\nprint(len(CASES))' },
  { name: "multiplying an empty dict does NOT count",
    want: false, rule: "require_collection_min:CASES,10",
    code: 'CASES = [{}] * 10\nprint(len(CASES))' },
  { name: "printing the number does NOT count",
    want: false, rule: "require_collection_min:CASES,10",
    code: 'print("10 cases")' },
  { name: "a dict literal counts its keys",
    want: true, rule: "require_collection_min:GRADERS,4",
    code: 'GRADERS = {"exact": 1, "contains": 2, "rubric": 3, "judge": 4}\nprint(GRADERS)' },
  { name: "a tuple counts too",
    want: true, rule: "require_collection_min:MODELS,2",
    code: 'MODELS = ("small", "large")\nprint(MODELS)' },
  { name: "the wrong name is not silently accepted",
    want: false, rule: "require_collection_min:CASES,2",
    code: 'OTHER = [1, 2, 3]\nprint(OTHER)' },
  { name: "a later, bigger literal wins",
    want: true, rule: "require_collection_min:CASES,4",
    code: 'CASES = [1]\nCASES = [1, 2, 3, 4]\nprint(CASES)' },
];

const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
const page = await (await browser.newContext()).newPage();
page.on("pageerror", (e) => { if (!/supabaseUrl/i.test(e.message)) console.log("  page error:", e.message.slice(0, 120)); });
await page.goto(`http://localhost:${PORT}/`, { waitUntil: "domcontentloaded", timeout: 60000 });

let fails = 0;
for (const c of CASES) {
  const v = await page.evaluate(async ({ code, rule }) => {
    const { runPython, gradeSolution } = await import("/src/lib/pyodide.ts");
    const r = await runPython(code);
    if (!r.ok) return { ok: false, message: `run failed: ${r.error ?? "?"}` };
    return gradeSolution(rule, { stdout: r.stdout ?? "", files: [], code, producedNames: [] });
  }, { code: c.code, rule: c.rule });
  const pass = v.ok === c.want;
  if (!pass) fails++;
  console.log(`  ${pass ? "PASS" : "FAIL"}  ${c.name}${v.ok ? "" : `  — "${(v.message ?? "").slice(0, 88)}"`}`);
}
await browser.close();
console.log(`\n${fails === 0 ? `require_collection_min holds (${CASES.length}/${CASES.length})` : `${fails} FAILURE(S)`}`);
process.exit(fails ? 1 : 0);
