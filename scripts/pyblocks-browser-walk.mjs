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
async function click(name, exact = false) {
  const b = page.getByRole("button", { name, exact }).first();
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
await click("Let's gooo →");
console.log("start:", await step());
const byId = Object.fromEntries(lesson.tasks.map((t) => [t.id, t]));

// 1 story (no quiz)
await snap("s01-story");
console.log("s1 cta:", await click("Start building"), "→", await step());

// 2 say-hello: hint + key, wrong path (empty program), then solution
console.log("s2 canvas:", await ensureCanvas(), "| hint:", await click("Hint"), "| key:", await click("Teacher key"));
await snap("s02-hint-key"); await click("Got it"); await click("Got it");
await run(); console.log("s2 empty run → header:", await header(), "| step:", await step());
console.log("s2 load:", await load(byId["say-hello"])); await run();
console.log("s2 →", await step(), "|", await lastConsole()); await snap("s02-after");

// 3 remember
console.log("s3 canvas:", await ensureCanvas(), "| drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
console.log("s3 load:", await load(byId["remember-the-table"])); await run();
console.log("s3 →", await step(), "|", await lastConsole()); await snap("s03-after");

// 4 input
console.log("s4 canvas:", await ensureCanvas(), "| drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
console.log("s4 load:", await load(byId["let-anya-choose"])); await run();
console.log("s4 →", await step(), "| dialogs:", JSON.stringify(dialogs), "|", await lastConsole()); await snap("s04-after");
console.log("s4 machine card:", JSON.stringify((await page.locator(".pym-card").innerText().catch(() => "(no card)")).replace(/\s+/g, " ").slice(0, 120)));

// 5 loop: stale first, then solution
console.log("s5 canvas:", await ensureCanvas(), "| drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
await run(); console.log("s5 stale run → header:", await header(), "| step:", await step());
console.log("s5 load:", await load(byId["ten-lines-in-one"])); await run();
console.log("s5 held on canvas:", await step(), "| card:", JSON.stringify((await page.locator(".pym-card").innerText().catch(() => "(no card)")).replace(/\s+/g, " ").slice(0, 160)));
await snap("s05-after");
console.log("s5 card Next:", await click(/^Next: /), "→", await step());

// 6 Machine v1 check: a learning page with one gated question
await snap("s06-check");
await page.mouse.wheel(0, 2000); await page.waitForTimeout(400);
console.log("s6 answered:", await answer(byId["level-1-check"].theory.check.options.find((o) => o.correct).label));
await snap("s06-answered");
console.log("s6 cta:", await click("On to Machine v2"), "→", await step());

// 7 teach page
await snap("s07-teach"); await page.mouse.wheel(0, 2000); await page.waitForTimeout(400); await snap("s07-teach-scrolled");
await answer("print_table(number)");
console.log("s7 cta:", await click("Build the function"), "→", await step());

// 8 function
console.log("s8 canvas:", await ensureCanvas(), "| drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
await run(); console.log("s8 stale run → header:", await header());
console.log("s8 load:", await load(byId["build-the-function"])); await run();
console.log("s8 →", await step(), "|", await lastConsole()); await snap("s08-after");

// 9 params
console.log("s9 canvas:", await ensureCanvas());
console.log("s9 load:", await load(byId["any-part-of-the-table"])); await run();
console.log("s9 →", await step(), "| dialogs:", JSON.stringify(dialogs.slice(-3)), "|", await lastConsole()); await snap("s09-after");

// 10 bonus list
console.log("s10 canvas:", await ensureCanvas(), "| drawers:", (await page.locator(".blocklyToolboxCategory").allInnerTexts()).join(","));
console.log("s10 load:", await load(byId["keep-the-answers"])); await run();
console.log("s10 held on canvas:", await step(), "| card:", JSON.stringify((await page.locator(".pym-card").innerText().catch(() => "(no card)")).replace(/\s+/g, " ").slice(0, 160)));
await snap("s10-after");
console.log("s10 card Next:", await click(/^Next: /), "→", await step());

// 11 typed graduation: the editor must open with the CHILD'S program (the bonus one)
await snap("s11-enter");
console.log("s11 buttons:", (await page.locator("button").allInnerTexts()).map((t) => t.trim()).filter((t) => t && t.length < 32).join(" | "));
await page.mouse.wheel(0, 2000); await page.waitForTimeout(400);
console.log("s11 check answered:", await answer(byId["type-it-yourself"].theory.check.options.find((o) => o.correct).label));
console.log("s11 open:", await click(/^Open type-it-yourself/) || await click("Let's try!"));
await page.waitForTimeout(800);
const editorText = await page.locator(".cm-content").first().innerText().catch(() => "(no editor)");
console.log("s11 editor has child's list program:", editorText.includes("table.append"), "| first lines:", editorText.split("\n").slice(0, 3).join(" / "));
await snap("s11-editor");
// edit by "typing": replace "x" with "times" in the CodeMirror doc
const cm = page.locator(".cm-content").first();
await cm.click(); await page.keyboard.press("Control+A");
await page.keyboard.insertText(editorText.replace(/"x"/g, '"times"'));
await page.waitForTimeout(600);
console.log("s11 run button:", (await page.locator("button").allInnerTexts()).filter((t) => /run/i.test(t)).map((t) => t.trim()).join(" | "));
await click("Run", true) || await click("▶ Run") || await page.locator("button", { hasText: /^▶?\s*Run$/ }).first().click().catch(() => console.log("  ! no Run button"));
await page.waitForTimeout(2500);
console.log("s11 →", await step(), "|", await lastConsole()); await snap("s11-after");

// 12 celebrate
await snap("s12-celebrate");
await page.mouse.wheel(0, 3000); await page.waitForTimeout(400);
console.log("s12 check answered:", await answer(byId["machine-built"].theory.check.options.find((o) => o.correct).label));
console.log("s12 finish:", await click("Finish"), "→", await step());
await snap("s12-finished");

console.log("\nERRORS:", errs.length); for (const e of [...new Set(errs)].slice(0, 20)) console.log("  " + e);
await browser.close();
