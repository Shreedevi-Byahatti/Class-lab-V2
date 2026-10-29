#!/usr/bin/env node
// portfolio-demo-showcase.mjs — DEMO FIXTURES for the local team showcase.
// Adds ready-made portfolio stories to a RUNNING `pnpm demo` (the LOCAL fake
// server only; it refuses any other address), through the same routes the
// screens call, so every piece is real frozen work, never a hand-built row.
//
// It does not reset first and does not touch the seed: run it right after
// "Reset demo data" (launcher button or GET /api/__demo/reset). Running it
// twice adds a second copy of each room, so reset in between.
//
//   pnpm demo                                  # in another terminal
//   curl -s http://localhost:5174/api/__demo/reset
//   node scripts/portfolio-demo-showcase.mjs   # prints every link to open
//
// Rooms it adds (all demo rooms, one coding demo lesson each):
//   Showcase · Robo     Leo finished Robo's Rocket; his piece is LIVE on his
//                        public wall (teacher note + parent yes done).
//   Showcase · Planner  Ira finished the planner and SENT it: it waits in the
//                        teacher's Work to check (room pill, Rooms badge).
//   Showcase · Comic    Zoya's comic page is teacher-approved and WAITS FOR
//                        THE PARENT: open the printed parent link to say yes.
//   Showcase · World Cup  Arjun finished and has NOT sent yet: send it live
//                        from his /portfolio.
// Aanya (Saturday Demo · Robo) stays untouched for the fully live story.
import { readFileSync } from "node:fs";

const BASE = "http://localhost:5174", KID = "http://127.0.0.1:5174";
if (!/^http:\/\/(localhost|127\.0\.0\.1):5174$/.test(BASE)) throw new Error("local demo only");

async function req(method, path, { token, parent, body } = {}) {
  const r = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { "X-Student-Token": token } : {}), ...(parent ? { "X-Parent-Token": parent } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${text.slice(0, 200)}`);
  return json;
}
const lesson = (id) => JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));
const stepsOf = (id) => lesson(id).tasks.map((t) => t.id);

async function room(projectId, title, kid, grade) {
  const made = await req("POST", "/api/rooms", { body: { name: `Showcase · ${title} (DEMO FIXTURE)`, projectId, type: "demo", students: [{ name: kid, grade }] } });
  return { room: made.room, kid: made.students[0] };
}
const save = (kid, projectId, state) => req("PUT", "/api/play/progress", { token: kid.token, body: { projectId, state } });
async function send(kid, projectId, wallName, caption) {
  await req("PUT", "/api/play/portfolio/wall", { token: kid.token, body: { wallName } });
  return req("POST", `/api/play/portfolio/pieces/${projectId}/send`, { token: kid.token, body: { caption } });
}
const approve = (r, v, wallNote) =>
  req("POST", `/api/rooms/${r.id}/portfolio/versions/${v.id}/review`, { body: { action: "approve", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha, ...(wallNote ? { wallNote } : {}) } });
const parentLink = async (r, kid) => (await req("POST", `/api/rooms/${r.id}/portfolio/walls/${kid.id}/parent-link`)).code;
const publicLink = async (kid) => (await req("GET", "/api/play/portfolio", { token: kid.token })).linkId;

// A Blockly save: flag hat, then `body` chained.
const prog = (...types) => {
  let next;
  for (const t of [...types].reverse()) next = { block: { ...(typeof t === "string" ? { type: t } : t), ...(next ? { next } : {}) } };
  return { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", ...(next ? { next } : {}) }] } };
};
const loop = (inner, n = 5) => ({ type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: n } } }, DO: { block: { type: inner } } } });

const out = [];

// ── Robo: live on the public wall ──────────────────────────────────────────
{
  const { room: r, kid } = await room("robo-junior", "Robo", "Leo", 1);
  const steps = stepsOf("robo-junior");
  const blocksByTask = {
    "wake-up": prog("movement_up"),
    "to-the-rocket": prog("movement_up", "movement_up", "movement_up", "movement_up"),
    "gather-parts": prog("movement_up", "movement_up", "movement_up", "movement_right", "movement_right"),
    "climb-tall": prog("movement_up", "movement_up", "movement_up", "movement_up", "movement_up"),
    "climb-loop": prog(loop("movement_up")),
  };
  await save(kid, "robo-junior", { currentTaskId: "blast-off", completedTaskIds: steps, completedAt: Date.now(),
    appLabProjects: { "robo-junior": { blocks: blocksByTask["climb-loop"], blocksByTask } } });
  const v = await send(kid, "robo-junior", "Brave Otter", "I fixed the rocket with one loop");
  await approve(r, v, "You found the loop all by yourself!");
  const code = await parentLink(r, kid);
  await req("POST", `/api/family/portfolio/versions/${v.id}/approve`, { parent: code, body: { frozenSha: v.frozenSha } });
  out.push(["Robo · LIVE", r, kid, code, await publicLink(kid)]);
}

// ── Planner: waiting in Work to check ──────────────────────────────────────
{
  const { room: r, kid } = await room("planner-blocks", "Planner", "Ira", 2);
  const html = '<!doctype html>\n<html>\n<head>\n  <meta charset="utf-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1" />\n  <title>{planner_title}</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <header class="topbar"><h1 id="title">{planner_title}</h1></header>\n  <form id="add-form" class="add-row">\n    <input id="new-item" placeholder="Add something to do…" autocomplete="off" />\n    <button id="add-btn" type="submit">Add</button>\n  </form>\n  <ul id="list"></ul>\n  <script src="script.js"></script>\n</body>\n</html>\n';
  const css = ':root { --theme: {theme_color}; }\n* { box-sizing: border-box; }\nbody { margin: 0; background: #e9f9f1; font-family: Georgia, "Times New Roman", serif; color: #1e2233; }\n.topbar { background: var(--theme); color: #fff; padding: 16px 18px; }\n.topbar h1 { margin: 0; font-size: 20px; }\n.add-row { display: flex; gap: 8px; padding: 12px 14px; }\n.add-row input { flex: 1; min-width: 0; padding: 10px 12px; border: 2px solid #cfe9dc; border-radius: 10px; font-size: 15px; }\n.add-row button { padding: 10px 16px; border: 0; border-radius: 10px; background: var(--theme); color: #fff; font-weight: 700; }\n#list { list-style: none; margin: 0; padding: 0 14px 16px; }\n#list li { background: #fff; margin: 8px 0; padding: 12px 14px; border-radius: 10px; border-left: 6px solid #2f9e44; cursor: pointer; }\n.done { text-decoration: line-through; opacity: 0.6; }\n';
  const js = 'const list = document.getElementById("list");\nconst form = document.getElementById("add-form");\nconst box = document.getElementById("new-item");\n\n// remember(): save the list in this browser, and put it back next time.\nfunction remember() {\n  const KEY = "planner:{planner_title}";\n  try {\n    JSON.parse(localStorage.getItem(KEY) || "[]").forEach(function (task) {\n      const li = document.createElement("li");\n      li.textContent = task.text;\n      if (task.done) li.className = "done";\n      list.appendChild(li);\n    });\n    new MutationObserver(function () {\n      const tasks = Array.from(list.children).map(function (li) {\n        return { text: li.textContent, done: li.classList.contains("done") };\n      });\n      localStorage.setItem(KEY, JSON.stringify(tasks));\n    }).observe(list, { childList: true, subtree: true, attributes: true });\n  } catch (e) {}\n}\n\nform.addEventListener("submit", function (e) {\n  e.preventDefault();\n  if (!box.value.trim()) return;\n  const li = document.createElement("li");\n  li.textContent = box.value;\n  list.appendChild(li);\n  box.value = "";\n});\nlist.addEventListener("click", function (e) {\n  if (e.target.tagName === "LI") e.target.classList.toggle("done");\n});\nremember();\n';
  await save(kid, "planner-blocks", { currentTaskId: "ship-it", completedTaskIds: stepsOf("planner-blocks"), completedAt: Date.now(),
    characterSheet: { planner_title: "My Homework Tracker", theme_color: "#2F9E44", first_item: "Maths worksheet" },
    codeBuffers: { "index.html": html, "style.css": css, "script.js": js } });
  await send(kid, "planner-blocks", "Sunny Comet", "My planner remembers my homework");
  out.push(["Planner · TO CHECK", r, kid, null, null]);
}

// ── Comic: teacher said yes, waiting for the parent ────────────────────────
{
  const { room: r, kid } = await room("hero-comic-studio", "Comic", "Zoya", 7);
  const png = readFileSync(new URL("../client/public/demo/comic/strip.png", import.meta.url)).toString("base64");
  await req("POST", "/api/play/output", { token: kid.token, body: { projectId: "hero-comic-studio", filename: "comic_page.png", mimeType: "image/png", dataBase64: png } });
  await save(kid, "hero-comic-studio", { currentTaskId: "ship-it", completedTaskIds: stepsOf("hero-comic-studio"), completedAt: Date.now(),
    characterSheet: { hero_name: "Captain Frost", power: "ice" } });
  const v = await send(kid, "hero-comic-studio", "Bold Narwhal", "My hero freezes the storm");
  await approve(r, v, "Great four-panel story!");
  out.push(["Comic · WAITING FOR PARENT", r, kid, await parentLink(r, kid), null]);
}

// ── World Cup: finished, not sent ──────────────────────────────────────────
{
  const { room: r, kid } = await room("world-cup-penalties", "World Cup", "Arjun", 4);
  const steps = stepsOf("world-cup-penalties");
  const shot = prog(loop("controls_if"));
  await save(kid, "world-cup-penalties", { currentTaskId: steps.at(-2), completedTaskIds: steps.slice(0, -1), appLabProjects: { "world-cup-penalties": { blocks: shot } } });
  await save(kid, "world-cup-penalties", { currentTaskId: steps.at(-1), completedTaskIds: steps, completedAt: Date.now() });
  out.push(["World Cup · NOT SENT", r, kid, null, null]);
}

console.log("\nDEMO FIXTURES added (LOCAL DEMO data). Open:\n");
for (const [what, r, kid, code, linkId] of out) {
  console.log(`${what}`);
  console.log(`  teacher  ${BASE}/rooms/${r.id}?tab=check`);
  console.log(`  child    ${KID}/play/${kid.token}   (then /portfolio)`);
  if (code) console.log(`  parent   ${BASE}/public-wall.html#f=${code}`);
  if (linkId) console.log(`  public   ${BASE}/public-wall.html?l=${linkId}`);
}
console.log("\nThe parent links are shown once (only their hash is stored): copy them now, or remake one in the room's Walls tab.");
