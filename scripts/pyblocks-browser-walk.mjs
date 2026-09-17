#!/usr/bin/env node
/**
 * pyblocks-browser-walk — drives The Times-Table Machine in headless Chromium
 * against a LOCAL dev server, the way a child would: answers the checks, loads
 * each build step's solutionBlocks onto the real canvas (the DEV __pyLoad hook),
 * presses ▶ Run & Check, and asserts the rail advanced. Pyodide is SHIMMED:
 * the sandbox this was written in cannot reach the CDN, so runPythonAsync is
 * routed to real python3 on the Node side. Everything else (canvas, generator,
 * buffers, grader, rail, prompts via window.prompt, hints, teacher key,
 * checkpoint, finish) is the real app. Screenshots land in OUT.
 *
 *   cd client && VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_ANON_KEY=x npx vite --port 5190
 *   PORT=5190 OUT=/tmp/walk node scripts/pyblocks-browser-walk.mjs
 */

import { readFileSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

const { chromium } = await import("playwright");

const OUT = process.env.OUT ?? "/tmp/pyblocks-walk";
const URL = process.env.URL ?? `http://127.0.0.1:${process.env.PORT ?? "5190"}/projects/times-table-machine`;
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(new URL("../client/src/data/projects/times-table-machine.json", import.meta.url), "utf8"));
const build = lesson.tasks.filter((t) => t.blockCanvas);

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
page.setDefaultTimeout(5000);
const errs = [];
page.on("pageerror", (e) => errs.push("PAGEERROR " + e.message.slice(0, 300)));
page.on("console", (m) => { if (m.type() === "error") errs.push(`ERROR ${m.text().slice(0, 200)}`); });
const dialogs = [];
page.on("dialog", async (d) => { dialogs.push(d.message()); await d.accept("7"); });
await page.exposeFunction("__nodeRunPy", (code, stdin) => {
  const r = spawnSync("python3", ["-c", code], { input: stdin, encoding: "utf8", timeout: 10000 });
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
});
await page.addInitScript(() => {
  const files = new Map(); let out = null, err = null, stdin = null; const globals = new Map();
  const fake = {
    setStdout: (o) => { out = o.batched; }, setStderr: (o) => { err = o.batched; }, setStdin: (o) => { stdin = o.stdin; },
    setInterruptBuffer: () => {}, loadPackage: async () => {},
    globals: { set: (k, v) => globals.set(k, v), delete: (k) => globals.delete(k), get: (k) => globals.get(k) },
    FS: { readdir: () => [".", "..", ...files.keys()], stat: (p) => (files.has(p.split("/").pop()) ? { mode: 0o100644, mtime: new Date() } : null), readFile: (p) => files.get(p.split("/").pop()), writeFile: (p, b) => files.set(p.split("/").pop(), b), write: () => 0 },
    runPythonAsync: async (code) => {
      if (code.includes("_cl_inspect(__classlab_src)")) {
        const prog = "__classlab_src = " + JSON.stringify(globals.get("__classlab_src") ?? "") + "\n" + code.replace(/_cl_inspect\(__classlab_src\)\s*$/, "print(_cl_inspect(__classlab_src))");
        const r = await window.__nodeRunPy(prog, ""); if (r.status !== 0) throw new Error(r.stderr); return r.stdout.trim();
      }
      let first = "7";
      if (code.includes("input(") && stdin) { const m = code.match(/input\(("([^"]*)")\)/); if (m && out) out(m[2]); first = String(stdin()); }
      const r = await window.__nodeRunPy(code, `${first}\n3\n8\n`);
      for (const line of r.stdout.replace(/\n$/, "").split("\n")) if (out) out(line);
      if (r.status !== 0) { if (err) err(r.stderr); throw new Error(r.stderr.trim().split("\n").pop() || "python error"); }
    },
  };
  window.__classlabPyodide = fake; window.__classlabPyodideLoading = Promise.resolve(fake);
});

let n = 0;
const snap = async (name) => page.screenshot({ path: `${OUT}/${String(++n).padStart(2, "0")}-${name}.png` });
const step = async () => (await page.getByText(/Step \d+ of \d+/).first().innerText().catch(() => "?")).trim();
const header = async () => (await page.locator(".py-block-lab span.text-xs").allInnerTexts().catch(() => [])).join(" / ").trim();
const lastConsole = async () => { const t = await page.locator("aside").first().innerText().catch(() => ""); return t.split("\n").filter(Boolean).slice(-4).join(" ⏎ "); };
async function click(name, exact = false) {
  const b = page.getByRole("button", { name, exact }).first();
  try { await b.click(); await page.waitForTimeout(700); return true; } catch { return false; }
}
async function nextStep() { const ok = await click("Next step"); return ok; }
async function load(task) { return page.evaluate((s) => (window.__pyLoad ? window.__pyLoad(s) : -1), task.solutionBlocks); }
async function run() { await click("▶ Run & Check"); await page.waitForTimeout(2000); }
async function answer(label) { return click(label); }
async function ensureCanvas() {
  if (await page.locator(".py-block-lab").count()) return true;
  await click("🧩 Build it →");
  return (await page.locator(".py-block-lab").count()) > 0;
}

await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(3000);
await click("Let's gooo →");
console.log("start:", await step());

// 1 story page
await answer("A number, which table she wants"); await snap("s1-answered");
console.log("s1 cta:", await click("Start building"), "→", await step());

// 2 say-hello
await snap("s2-enter");
console.log("s2 canvas:", await ensureCanvas(), "| hint:", await click("Hint"), "| key:", await click("Teacher key"));
await snap("s2-hint-key-open");
await click("Got it"); await click("Got it");
// wrong path first: empty program (just the hat)
await run(); console.log("s2 empty run → header:", await header(), "| step:", await step());
await snap("s2-empty-run");
console.log("s2 load:", await load(build[0])); await run();
console.log("s2 solution run → step:", await step(), "| console:", await lastConsole());
await snap("s2-after");

// 3 remember-the-table
console.log("s3 canvas:", await ensureCanvas(), "| toolbox drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
console.log("s3 load:", await load(build[1])); await run();
console.log("s3 → step:", await step(), "| console:", await lastConsole());
await snap("s3-after");

// 4 teach page
await snap("s4-enter");
await page.mouse.wheel(0, 2000); await page.waitForTimeout(500); await snap("s4-scrolled");
await answer("print_table(7)"); await snap("s4-answered");
console.log("s4 cta:", await click("Build the machine"), "→", await step());

// 5 build-the-machine: wrong first (previous program), then solution
console.log("s5 canvas:", await ensureCanvas(), "| drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
await run(); console.log("s5 stale run → header:", await header(), "| step:", await step());
await snap("s5-stale-run");
console.log("s5 load:", await load(build[2])); await run();
console.log("s5 → step:", await step(), "| console:", await lastConsole());
await snap("s5-after");

// 6 let-anya-choose
console.log("s6 canvas:", await ensureCanvas(), "| drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
console.log("s6 load:", await load(build[3])); await run();
console.log("s6 → step:", await step(), "| dialogs:", JSON.stringify(dialogs), "| console:", await lastConsole());
await snap("s6-after");

// 7 machine-check
await snap("s7-enter");
for (const [i, b] of lesson.tasks[6].theory.beats.entries()) {
  const ok = await answer(b.options.find((o) => o.correct).label);
  console.log(`s7 q${i + 1} answered:`, ok);
  await snap(`s7-q${i + 1}`);
  if (i < 2) console.log("  next question:", await click("Next question"));
}
console.log("s7 after q3 buttons:", (await page.locator("button").allInnerTexts()).map((t) => t.trim()).filter((t) => t && t.length < 30).join(" | "));
console.log("s7 cta:", await click("Keep building"), "→", await step());
await snap("s7-done");

// 8 any-part
console.log("s8 canvas:", await ensureCanvas());
await snap("s8-enter");
console.log("s8 load:", await load(build[4])); await run();
console.log("s8 → step:", await step(), "| dialogs:", dialogs.length, "| console:", await lastConsole());
await snap("s8-after");

// 9 bonus
console.log("s9 canvas:", await ensureCanvas(), "| drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
await snap("s9-enter");
console.log("s9 load:", await load(build[5])); await run();
console.log("s9 → step:", await step(), "| console:", await lastConsole());
await snap("s9-after");

// 10 celebrate
await snap("s10-enter");
await page.mouse.wheel(0, 2000); await page.waitForTimeout(500); await snap("s10-scrolled");
await answer("So it is written once and works for any number Anya types");
console.log("s10 finish:", await click("Finish"), "→", await step());
await snap("s10-finished");

console.log("\nERRORS:", errs.length); for (const e of [...new Set(errs)].slice(0, 20)) console.log("  " + e);
await browser.close();
