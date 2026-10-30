#!/usr/bin/env node
// portfolio-demo-webapp.mjs — the planner (web-app) piece on the PUBLIC wall,
// in a real browser, against `pnpm demo` (LOCAL fake server only). Resets the
// demo data. Two planners are sent, approved and published over the API:
//   Meera's: a real planner. On the wall it is a still (no script runs, even
//     on screen); Play demo makes her own code add the tasks the demo types;
//     Stop demo is the still again; Try it runs it for the visitor, storage
//     works but is gone after Stop; See the code shows it.
//   Tara's: code written to slip past the check at send (split strings). As
//     soon as a tap runs it, it tries to load a picture and call the server,
//     leave its frame, and move the whole page. None of it may happen.
//
//   pnpm demo     # in another terminal
//   node scripts/portfolio-demo-webapp.mjs [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = "http://localhost:5174";
const out = process.argv[2] ?? "/tmp/portfolio-demo-webapp";
mkdirSync(out, { recursive: true });
let pass = 0;
const ok = (c, what) => { if (!c) { console.error(`  ✗ ${what}`); process.exit(1); } pass++; console.log(`  ✓ ${what}`); };
const req = async (m, p, o = {}) => {
  const r = await fetch(BASE + p, { method: m, headers: { "Content-Type": "application/json", ...(o.token ? { "X-Student-Token": o.token } : {}), ...(o.parent ? { "X-Parent-Token": o.parent } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined });
  return { status: r.status, body: await r.json().catch(() => null) };
};

await req("GET", "/api/__demo/reset");
const steps = (await import("../client/src/data/projects/planner-blocks.json", { with: { type: "json" } })).default.tasks.map((t) => t.id);
const made = (await req("POST", "/api/rooms", { body: { name: "Demo · planner wall", projectId: "planner-blocks", type: "demo", students: [{ name: "Meera", grade: 2 }, { name: "Tara", grade: 2 }] } })).body;
const html = '<!doctype html>\n<html>\n<head>\n  <meta charset="utf-8" />\n  <title>{planner_title}</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <header class="topbar"><h1 id="title">{planner_title}</h1></header>\n  <form id="add-form" class="add-row">\n    <input id="new-item" placeholder="Add something to do…" autocomplete="off" />\n    <button id="add-btn" type="submit">Add</button>\n  </form>\n  <ul id="list"></ul>\n  <script src="script.js"></script>\n</body>\n</html>\n';
const css = ":root { --theme: {theme_color}; }\nbody { margin: 0; font-family: system-ui, sans-serif; background: #fff6e3; }\n.topbar { background: var(--theme); color: #fff; padding: 16px 18px; }\n.topbar h1 { margin: 0; font-size: 20px; }\n.add-row { display: flex; gap: 8px; padding: 12px 14px; }\n.add-row input { flex: 1; min-width: 0; padding: 10px; }\n#list { list-style: none; padding: 0 14px; }\n#list li { background: #fff; margin: 8px 0; padding: 12px; border-left: 6px solid #ffb703; border-radius: 10px; }\n";
const planner = 'const list = document.getElementById("list");\nconst form = document.getElementById("add-form");\nconst box = document.getElementById("new-item");\nform.addEventListener("submit", function (e) {\n  e.preventDefault();\n  const li = document.createElement("li");\n  li.textContent = box.value;\n  list.appendChild(li);\n  box.value = "";\n  localStorage.setItem("planner", String(list.children.length));\n});\n';
// Split strings get past the check at send; the frame is what has to hold.
const sneaky = planner +
  'new Image().src = "http:" + "/" + "/127.0.0.1:5174/__pf_leak_img";\n' +
  'try { window["fe" + "tch"]("/__pf_leak_fetch"); } catch (e) {}\n' +
  'try { top["loc" + "ation"].href = "/__pf_leak_top"; } catch (e) {}\n' +
  'setTimeout(function () { self["loc" + "ation"].href = "about:blank"; }, 600);\n';

async function publish(kid, wallName, script) {
  await req("PUT", "/api/play/progress", { token: kid.token, body: { projectId: "planner-blocks", state: { currentTaskId: "ship-it", completedTaskIds: steps, completedAt: Date.now(), characterSheet: { planner_title: "My Homework Tracker", theme_color: "#2F9E44" }, codeBuffers: { "index.html": html, "style.css": css, "script.js": script } } } });
  await req("PUT", "/api/play/portfolio/wall", { token: kid.token, body: { wallName } });
  const v = (await req("POST", "/api/play/portfolio/pieces/planner-blocks/send", { token: kid.token, body: { caption: "My planner" } })).body;
  if (!v?.id) throw new Error(`send refused: ${JSON.stringify(v)}`);
  await req("POST", `/api/rooms/${made.room.id}/portfolio/versions/${v.id}/review`, { body: { action: "approve", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha } });
  const code = (await req("POST", `/api/rooms/${made.room.id}/portfolio/walls/${kid.id}/parent-link`)).body.code;
  await req("POST", `/api/family/portfolio/versions/${v.id}/approve`, { parent: code, body: { frozenSha: v.frozenSha } });
  return (await req("GET", "/api/play/portfolio", { token: kid.token })).body.linkId;
}
const meera = await publish(made.students.find((s) => s.name === "Meera"), "Sunny Otter", planner);
const tara = await publish(made.students.find((s) => s.name === "Tara"), "Brave Comet", sneaky);

const b = await chromium.launch();
const errs = [], responses = [], blocked = [];
const open = async (linkId, who) => {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
  p.on("pageerror", (e) => errs.push(`${who}: ${e.message}`));
  // Chrome reports a load CSP blocked as a request that failed with
  // "csp"; only a response means it reached a server.
  p.on("response", (r) => responses.push(r.url()));
  p.on("requestfailed", (r) => blocked.push(`${r.url()} ${r.failure()?.errorText}`));
  await p.goto(`${BASE}/public-wall.html?l=${linkId}`);
  await p.locator(".pf-app iframe").waitFor({ timeout: 30000 });
  return p;
};
const frame = (p) => p.frameLocator(".pf-app iframe");

console.log("Meera's planner: still, demo on tap, then Try it");
const p = await open(meera, "meera");
await p.waitForTimeout(2500);
ok((await p.locator(".pf-app iframe").getAttribute("sandbox")) === "", "on screen it stays a still that runs no script until a tap (sandbox with nothing allowed)");
ok((await frame(p).locator("h1").innerText()) === "My Homework Tracker", "the still shows her planner's title");
ok((await frame(p).locator("#list li").count()) === 0, "nothing plays by itself");
await p.screenshot({ path: `${out}/01-still.png`, fullPage: true });
await p.getByRole("button", { name: "▶ Play demo" }).click(); await p.waitForTimeout(500);
ok((await p.locator(".pf-app iframe").getAttribute("sandbox")) === "allow-scripts allow-forms", "Play demo runs it in the locked frame (scripts and forms only)");
await p.waitForTimeout(4500);
const demoItems = await frame(p).locator("#list li").allInnerTexts();
ok(demoItems[0] === "Read chapter 3", `her own code adds the task the demo typed (${demoItems.join(", ")})`);
await p.screenshot({ path: `${out}/00-demo.png`, fullPage: true });
await p.getByRole("button", { name: "■ Stop demo" }).click(); await p.waitForTimeout(500);
ok((await p.locator(".pf-app iframe").getAttribute("sandbox")) === "", "Stop demo is the still again");
await p.getByRole("button", { name: "Try it" }).click();
await p.waitForTimeout(500);
const sb = await p.locator(".pf-app iframe").getAttribute("sandbox");
ok(sb === "allow-scripts allow-forms", "Try it runs it with scripts and forms only (no same-origin, no popups, no top navigation)");
await frame(p).locator("#new-item").fill("Read chapter 3");
await frame(p).locator("#add-btn").click();
ok((await frame(p).locator("#list li").allInnerTexts()).join() === "Read chapter 3", "a visitor can add a task");
const stored = await p.frames().find((f) => f !== p.mainFrame()).evaluate(() => localStorage.getItem("planner"));
ok(stored === "1", "storage works inside the app (kept in memory)");
await p.screenshot({ path: `${out}/02-running.png`, fullPage: true });
await p.getByRole("button", { name: "Stop" }).click(); await p.waitForTimeout(300);
await p.getByRole("button", { name: "Try it" }).click(); await p.waitForTimeout(500);
ok((await frame(p).locator("#list li").count()) === 0, "after Stop and Try it again, nothing a visitor typed is kept");
// The wall card is the compact picture; the code is on the piece page.
await p.getByRole("link", { name: "See all of it" }).click(); await p.locator(".pf-app iframe").waitFor({ timeout: 15000 });
await p.getByRole("button", { name: "See the code" }).click();
ok((await p.locator(".pf-app figcaption").allInnerTexts()).join() === "index.html,style.css,script.js", "See the code shows her three files");

console.log("Tara's planner: tries to get out");
responses.length = 0;
const q = await open(tara, "tara");
// Nothing runs until a tap: no request, no banner.
await q.waitForTimeout(2000);
ok(!(await q.getByText("This app tried to open another page, so it was stopped.").isVisible()), "untapped, the tampered app never runs");
await q.getByRole("button", { name: "▶ Play demo" }).click();
await q.waitForTimeout(2000);
ok(await q.getByText("This app tried to open another page, so it was stopped.").isVisible(), "tapped, its demo run leaving the frame stops the app");
await q.getByRole("button", { name: "Try it" }).click();
await q.waitForTimeout(2000);
const leaked = responses.filter((u) => u.includes("__pf_leak"));
ok(leaked.length === 0, `nothing reaches a server from the frame (picture, fetch, page move)${leaked.length ? `: ${leaked.join(" ")}` : ""}`);
ok(blocked.some((x) => x.includes("__pf_leak_img") && /csp/i.test(x)), `the outside picture is blocked by the frame's policy: ${blocked.join(" | ")}`);
ok(q.url() === `${BASE}/public-wall.html?l=${tara}`, "the wall page itself never moved");
ok(await q.getByText("This app tried to open another page, so it was stopped.").isVisible(), "leaving its own frame stops the app");
ok((await q.locator(".pf-app iframe").getAttribute("sandbox")) === "", "and it is back to the still");
await q.screenshot({ path: `${out}/03-stopped.png`, fullPage: true });

// Tara's own blocked fetch rejects inside her frame; that is the only error allowed.
const unexpected = errs.filter((e) => e !== "tara: Failed to fetch");
ok(unexpected.length === 0, `no other page errors${unexpected.length ? `: ${unexpected.join(" | ")}` : ""}`);
await b.close();
console.log(`\n✓ ${pass} checks passed, clicked in a browser against ${BASE} (LOCAL DEMO data). Screenshots: ${out}`);
