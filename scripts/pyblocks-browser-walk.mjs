#!/usr/bin/env node
/**
 * pyblocks-browser-walk — drives The Times-Table Machine (v2, 9 steps) in
 * headless Chromium against a LOCAL dev server, the way a child would: pages
 * each step's slides (answering any question), taps Build it, loads the step's
 * solutionBlocks onto the real canvas (the DEV __pyLoad hook), presses
 * ▶ Run & Check, asserts the homework sheet says "Step done", and moves on with
 * the sheet's Next. Also the Machine v1 rank card and the finale. Pyodide is SHIMMED:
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
const PAGE_URL = process.env.URL ?? `http://127.0.0.1:${process.env.PORT ?? "5190"}/projects/times-table-machine`;
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(new URL("../client/src/data/projects/times-table-machine.json", import.meta.url), "utf8"));
const build = lesson.tasks.filter((t) => t.blockCanvas);

// PW_CHROMIUM overrides the browser (the sandbox this was first written in kept
// it at /opt/pw-browsers/chromium); otherwise Playwright's own install is used.
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
page.setDefaultTimeout(5000);
const errs = [];
page.on("pageerror", (e) => errs.push("PAGEERROR " + e.message.slice(0, 300)));
page.on("console", (m) => { if (m.type() === "error") errs.push(`ERROR ${m.text().slice(0, 200)}`); });
// input() answers, in order: the table, then (step 9+) start and end.
const dialogs = [];
const ANSWERS = ["7", "3", "8"];
let answerIdx = 0;
page.on("dialog", async (d) => { dialogs.push(d.message()); await d.accept(ANSWERS[answerIdx++ % ANSWERS.length]); });
await page.exposeFunction("__nodeRunPy", (code, stdin) => {
  const r = spawnSync("python3", ["-c", code], { input: stdin, encoding: "utf8", timeout: 10000 });
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
});
await page.addInitScript(() => {
  // Mirrors the Pyodide surface pyodide.ts uses: raw `write` stdout (so an
  // input() prompt with no newline reaches the dialog), a fresh per-run
  // namespace from globals.get("dict"), stdin called once per input().
  const files = new Map(); let out = null, err = null, stdin = null; const globals = new Map();
  const enc = new TextEncoder();
  const write = (text) => { if (out) out(enc.encode(text)); };
  const fake = {
    setStdout: (o) => { out = o.write ?? ((b) => o.batched(new TextDecoder().decode(b).replace(/\n$/, ""))); }, setStderr: (o) => { err = o.batched; }, setStdin: (o) => { stdin = o.stdin; },
    setInterruptBuffer: () => {}, loadPackage: async () => {},
    globals: { set: (k, v) => globals.set(k, v), delete: (k) => globals.delete(k), get: (k) => (k === "dict" ? () => ({ set: () => {}, destroy: () => {} }) : globals.get(k)) },
    FS: { readdir: () => [".", "..", ...files.keys()], stat: (p) => (files.has(p.split("/").pop()) ? { mode: 0o100644, mtime: new Date() } : null), readFile: (p) => files.get(p.split("/").pop()), writeFile: (p, b) => files.set(p.split("/").pop(), b), write: () => 0 },
    runPythonAsync: async (code) => {
      if (code.includes("_cl_inspect(__classlab_src)")) {
        const prog = "__classlab_src = " + JSON.stringify(globals.get("__classlab_src") ?? "") + "\n" + code.replace(/_cl_inspect\(__classlab_src\)\s*$/, "print(_cl_inspect(__classlab_src))");
        const r = await window.__nodeRunPy(prog, ""); if (r.status !== 0) throw new Error(r.stderr); return r.stdout.trim();
      }
      // Ask every input() up front, the way the real runtime would one by one.
      const prompts = [...code.matchAll(/input\("([^"]*)"\)/g)].map((m) => m[1]);
      const answers = [];
      for (const q of prompts) { write(q); answers.push(stdin ? String(stdin()) : "7"); }
      const r = await window.__nodeRunPy(code, answers.concat(["7", "3", "8"]).join("\n") + "\n");
      // python3 with piped stdin prints the prompts too (no newline); the
      // runtime already showed them, so drop them from the program's own output.
      let body = r.stdout;
      for (const q of prompts) body = body.replace(q, "");
      if (body) write(body.endsWith("\n") ? body : body + "\n");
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
// The rail (aside) has its own standard nav whose → is ALSO named "Next step"
// (same as SproutSidebar); centre clicks must not hit it, and the rail's main
// "Next step →" pill is clicked explicitly via railNext().
async function click(name, exact = false) {
  const b = page.locator("button:not(aside button)").and(page.getByRole("button", { name, exact })).first();
  try { await b.click(); await page.waitForTimeout(700); return true; } catch { return false; }
}
async function railNext() {
  const b = page.locator("aside").getByRole("button", { name: /Next step\s+→/ }).first();
  try { await b.click(); await page.waitForTimeout(700); return true; } catch { return false; }
}
async function nextStep() { const ok = await click("Next step"); return ok; }
async function load(task) { return page.evaluate((s) => (window.__pyLoad ? window.__pyLoad(s) : -1), task.solutionBlocks); }
async function run() { answerIdx = 0; await click("▶ Run & Check"); await page.waitForTimeout(2000); }
async function answer(label) { return click(label); }
async function ensureCanvas() {
  if (await page.locator(".py-block-lab").count()) return true;
  await click("🧩 Build it →");
  return (await page.locator(".py-block-lab").count()) > 0;
}

await page.goto(PAGE_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(3000);
// Story onboarding (like Hawkeye): open the storyboard, then its CTA starts the lesson.
await click("Begin the story");
await click("Start the game");
const byId = Object.fromEntries(lesson.tasks.map((t) => [t.id, t]));
const sheetStatus = async () => (await page.locator(".pym-lamp").first().locator("xpath=../..").innerText().catch(() => "")).replace(/\s+/g, " ").trim();

/** Page a step's slides: answer each question with its correct option, then
 *  press the slide player's forward button until `until` appears or the step changes. */
async function playSlides(task, until) {
  const at = await step();
  for (const beat of task.theory?.beats ?? []) {
    if (beat.type === "question") {
      const right = beat.options.find((o) => o.correct).label;
      await page.getByText(right, { exact: true }).last().click().catch(() => {});
      await page.waitForTimeout(500);
    }
    if (until && (await page.getByRole("button", { name: until }).count())) return true;
    // The slide player's own forward button (its text is "Next →"). NOT the
    // reader header's › arrow, whose aria-label is also "Next": that one
    // BROWSES to the next step and would skip the build.
    const fwd = page.getByRole("button", { name: /^Next part of this step$|^Next question|^Next →$/ }).last();
    if (!(await fwd.count())) break;
    await fwd.click(); await page.waitForTimeout(700);
    if ((await step()) !== at) return false;
  }
  return until ? (await page.getByRole("button", { name: until }).count()) > 0 : true;
}

console.log("start:", await step());
await playSlides(byId["anyas-homework"]); await snap("s1-story");
console.log("s1 →", await step());

for (const [id, tag] of [["say-hello", "s2"], ["let-anya-choose", "s3"], ["ten-lines-in-one", "s4"]]) {
  console.log(`${tag} slides reach Build it:`, await playSlides(byId[id], /Build it/));
  await click(/Build it/); await page.waitForTimeout(1500);
  console.log(`${tag} canvas:`, await ensureCanvas(), "| drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
  console.log(`${tag} load:`, await load(byId[id])); await page.waitForTimeout(1500);
  console.log(`${tag} live sheet:`, JSON.stringify((await sheetStatus()).slice(0, 90)));
  await run();
  console.log(`${tag} after check:`, await step(), "| sheet:", JSON.stringify((await sheetStatus()).slice(0, 120)));
  await snap(`${tag}-done`);
  console.log(`${tag} sheet Next:`, await railNext(), "→", await step());
}

// 5 checkpoint (story panel + 3 questions) → the Machine v1 rank card
for (const b of byId["machine-v1-check"].theory.beats) {
  if (b.options) await page.getByText(b.options.find((o) => o.correct).label, { exact: true }).last().click().catch(() => {});
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /^Next part of this step$|^Next question|^Next →$/ }).last().click().catch(() => {});
  await page.waitForTimeout(700);
}
await page.waitForTimeout(1500);
const rank = await page.getByText("Machine v1", { exact: true }).count();
console.log("s5 rank card shown:", rank > 0); await snap("s5-rank");
console.log("s5 continue:", await click(/Upgrade the Machine/), "→", await step());

for (const [id, tag] of [["build-the-function", "s6"], ["any-part-of-the-table", "s7"], ["keep-the-answers", "s8"]]) {
  console.log(`${tag} slides reach Build it:`, await playSlides(byId[id], /Build it/));
  await click(/Build it/); await page.waitForTimeout(1500);
  console.log(`${tag} canvas:`, await ensureCanvas(), "| drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
  console.log(`${tag} load:`, await load(byId[id])); await page.waitForTimeout(1500);
  await run();
  console.log(`${tag} after check:`, await step(), "| sheet:", JSON.stringify((await sheetStatus()).slice(0, 120)));
  await snap(`${tag}-done`);
  console.log(`${tag} sheet Next:`, await railNext(), "→", await step());
}

// 9 finale
await playSlides(byId["machine-built"], /Finish/); await snap("s9-finale");
console.log("s9 finish:", await click(/Finish/), "→", await step());
await snap("s9-finished");

console.log("\nERRORS:", errs.length); for (const e of [...new Set(errs)].slice(0, 20)) console.log("  " + e);
await browser.close();
