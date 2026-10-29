#!/usr/bin/env node
// portfolio-demo-flow.mjs — drives the whole portfolio flow over HTTP against
// `pnpm demo` (http://localhost:5174, the LOCAL fake server; it refuses to run
// against anything else). Every step goes through the same routes the screens
// call. Resets the demo data first.
//
//   pnpm demo        # in another terminal
//   node scripts/portfolio-demo-flow.mjs
//
// Flows:
//   A. Demo child (Aanya, Robo's Rocket): finishes the lesson → sends → teacher
//      approves → parent approves → public wall → hides → shows again.
//   B. Paid child (Kiran, G7): the teacher opens Agent L10; Kiran finishes it
//      and saves the CT-4 wall copy (DEMO FIXTURE: the lesson does not write
//      agent_card_final.json yet) → sends → the teacher sends back → resend →
//      approve → parent approves → updates it → the old version stays up until
//      the parent approves the new one → parent stops sharing.
//   C. Coding demo pieces: World Cup, times-table, comic, and the planner
//      (web-app: refused at send for an outside link or her own name; a
//      classmate's name in the code asks the teacher to confirm).
const BASE = "http://localhost:5174";
if (!/^http:\/\/(localhost|127\.0\.0\.1):5174$/.test(BASE)) throw new Error("local demo only");

let pass = 0;
const ok = (cond, what) => {
  if (!cond) {
    console.error(`  ✗ ${what}`);
    process.exit(1);
  }
  pass++;
  console.log(`  ✓ ${what}`);
};
async function req(method, path, { token, parent, body } = {}) {
  const r = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "X-Student-Token": token } : {}),
      ...(parent ? { "X-Parent-Token": parent } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: r.status, body: json };
}
const roomByName = async (name) => (await req("GET", "/api/rooms")).body.rooms.find((r) => r.name === name);
const studentsOf = async (roomId) => (await req("GET", `/api/rooms/${roomId}`)).body.students;

await req("GET", "/api/__demo/reset");

// ── A. demo child ────────────────────────────────────────────────────────
console.log("A. Demo child, Robo's Rocket");
{
  const room = await roomByName("Saturday Demo · Robo");
  const aanya = (await studentsOf(room.id)).find((s) => s.name === "Aanya");
  const token = aanya.token;
  let my = await req("GET", "/api/play/portfolio", { token });
  ok(my.status === 200 && my.body.pieces.length === 1 && my.body.pieces[0].projectId === "robo-junior", "Aanya is offered robo-junior");
  let pre = await req("GET", "/api/play/portfolio/pieces/robo-junior/preview", { token });
  ok(pre.body.refused === "not_finished", "preview refuses before the last level");

  // She finishes the lesson. Robo keeps one shared canvas: one program saved.
  const tasks = ["wake-up", "to-the-rocket", "gather-parts", "quick-check", "climb-tall", "climb-loop", "blast-off"];
  const program = { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", next: { block: { type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 5 } } }, DO: { block: { type: "movement_up" } } } } } }] } };
  const saved = await req("PUT", "/api/play/progress", { token, body: { projectId: "robo-junior", state: {
    currentTaskId: "climb-loop", completedTaskIds: tasks, completedAt: Date.now(),
    appLabProjects: { "robo-junior": { blocks: program } },
  } } });
  ok(saved.status === 200, "progress saved");
  pre = await req("GET", "/api/play/portfolio/pieces/robo-junior/preview", { token });
  ok(pre.body.frozen?.kind === "maze-run", "preview freezes a maze-run piece");
  const lv = pre.body.frozen.levels;
  ok(lv.length === 5 && lv.at(-1).taskId === "climb-loop" && lv.at(-1).blocks === 2 && lv.at(-1).loops === 1, "last level counted (2 blocks, 1 loop)");
  ok(lv.slice(0, -1).every((l) => l.blocks === null), "levels without a saved program stay uncounted");

  let send = await req("POST", "/api/play/portfolio/pieces/robo-junior/send", { token, body: { caption: "I fixed the rocket" } });
  ok(send.status === 422 && send.body.error === "no_wall_name", "send needs a wall name first");
  ok((await req("PUT", "/api/play/portfolio/wall", { token, body: { wallName: "Brave Otter" } })).status === 200, "wall name picked");
  send = await req("POST", "/api/play/portfolio/pieces/robo-junior/send", { token, body: { caption: "aanya fixed it" } });
  ok(send.status === 422 && send.body.error === "caption", "her own name is refused, even in lowercase");
  send = await req("POST", "/api/play/portfolio/pieces/robo-junior/send", { token, body: { caption: "I used a loop to climb!" } });
  ok(send.status === 200 && send.body.status === "with_teacher", "sent to the teacher");

  const queue = await req("GET", `/api/rooms/${room.id}/portfolio/queue`);
  ok(queue.body.length === 1 && queue.body[0].studentName === "Aanya", "it is in the teacher's queue");
  const v = queue.body[0].version;
  ok((await req("POST", `/api/rooms/${room.id}/portfolio/versions/${v.id}/review`, { body: { action: "approve", checks: { noPersonalDetails: false }, frozenSha: v.frozenSha } })).status === 422, "approve needs the personal-details tick");
  const approved = await req("POST", `/api/rooms/${room.id}/portfolio/versions/${v.id}/review`, { body: { action: "approve", wallNote: "You found the loop yourself!", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha } });
  ok(approved.body.status === "teacher_approved", "teacher approved; it now waits for the parent");

  const link = await req("POST", `/api/rooms/${room.id}/portfolio/walls/${aanya.id}/parent-link`);
  const code = link.body.code;
  ok(typeof code === "string" && code.length >= 16, "teacher made a parent link");
  ok((await req("GET", "/api/family/portfolio", { token })).status === 401, "the child's play token is not a parent link");
  const fam = await req("GET", "/api/family/portfolio", { parent: code });
  ok(fam.body.childFirstName === "Aanya" && fam.body.awaiting.length === 1 && fam.body.awaiting[0].skills.length > 0, "parent sees it waiting, with what she learned");
  ok(fam.body.linkId === null, "no public link before the parent approves");
  const pub = await req("POST", `/api/family/portfolio/versions/${v.id}/approve`, { parent: code, body: { frozenSha: v.frozenSha } });
  ok(pub.body.status === "published", "parent approved: published");

  my = await req("GET", "/api/play/portfolio", { token });
  const linkId = my.body.linkId;
  ok(/^[1-9A-HJ-NP-Za-km-z]{12}$/.test(linkId ?? ""), "the child now has her public link");
  let wall = await req("GET", `/api/public/wall/${linkId}`);
  ok(wall.status === 200 && wall.body.wallName === "Brave Otter" && wall.body.pieces[0].wallNote === "You found the loop yourself!", "the public wall shows the piece");
  ok(!JSON.stringify(wall.body).includes("Aanya"), "no real name on the public wall");
  ok((await req("GET", `/api/public/piece/${linkId}/robo-junior`)).status === 200, "the piece page answers");

  await req("POST", "/api/play/portfolio/pieces/robo-junior/visibility", { token, body: { hidden: true } });
  wall = await req("GET", `/api/public/wall/${linkId}`);
  ok(wall.status === 404 && wall.body.status === "unavailable", "hidden by the child: gone at once");
  await req("POST", "/api/play/portfolio/pieces/robo-junior/visibility", { token, body: { hidden: false } });
  ok((await req("GET", `/api/public/wall/${linkId}`)).status === 200, "shown again, no new approval needed");
  const miss = await req("GET", "/api/public/wall/111111111111");
  ok(miss.status === 404 && JSON.stringify(miss.body) === '{"status":"unavailable"}', "an unknown link looks like any other miss");
}

// ── B. paid child ─────────────────────────────────────────────────────────
console.log("B. Paid child, Agent Card (G7)");
{
  const room = await roomByName("Grade 7 · Build an AI Agent");
  const kiran = (await studentsOf(room.id)).find((s) => s.name === "Kiran");
  const token = kiran.token;
  let my = await req("GET", "/api/play/portfolio", { token });
  ok(my.body.pieces.length === 1 && my.body.pieces[0].open === false, "the capstone shows, closed, while only L1-L2 are open");
  ok((await req("POST", "/api/play/portfolio/pieces/agent-l10-handover/send", { token, body: { caption: "x" } })).status === 403, "a closed lesson can't be sent");
  await req("POST", `/api/rooms/${room.id}/lesson`, { body: { projectId: "agent-l10-handover" } });
  my = await req("GET", "/api/play/portfolio", { token });
  ok(my.body.pieces.length === 1 && my.body.pieces[0].open === true, "teacher opened L10: the capstone is open");

  await req("PUT", "/api/play/progress", { token, body: { projectId: "agent-l10-handover", state: {
    currentTaskId: "what-you-built", completedTaskIds: ["hands-off", "finish-card", "hand-it-over", "what-you-built"], completedAt: Date.now(),
  } } });
  let pre = await req("GET", "/api/play/portfolio/pieces/agent-l10-handover/preview", { token });
  ok(pre.body.refused === "no_wall_copy", "no wall copy yet: the child is told to run the print step");
  // DEMO FIXTURE: what CT-4 will make the lesson write.
  const card = { "For": "my gran Asha", "Job": "Tells her if she needs an umbrella on Sunday", "Not doing": "It never books anything", "Steps": "Reads the forecast and sends one line" };
  const up = await req("POST", "/api/play/output", { token, body: { projectId: "agent-l10-handover", filename: "agent_card_final.json", mimeType: "application/json", dataBase64: Buffer.from(JSON.stringify(card)).toString("base64") } });
  ok(up.status === 200, "wall copy saved (demo fixture for CT-4)");
  pre = await req("GET", "/api/play/portfolio/pieces/agent-l10-handover/preview", { token });
  ok(pre.body.frozen?.kind === "sheet" && pre.body.frozen.fields[0].hidden === "rule", "sheet frozen, For hidden by rule");

  await req("PUT", "/api/play/portfolio/wall", { token, body: { wallName: "Swift Comet" } });
  ok((await req("PUT", "/api/play/portfolio/wall", { token: (await studentsOf(room.id)).find((s) => s.name === "Tara").token, body: { wallName: "Swift Comet" } })).status === 409, "a classmate can't take the same wall name");
  let v = (await req("POST", "/api/play/portfolio/pieces/agent-l10-handover/send", { token, body: { caption: "My helper tells my gran about rain" } })).body;
  ok(v.status === "with_teacher", "sent");

  const back = await req("POST", `/api/rooms/${room.id}/portfolio/versions/${v.id}/review`, { body: { action: "send_back", returnNote: "Leave out the steps line", frozenSha: v.frozenSha } });
  ok(back.body.status === "sent_back", "teacher sent it back with a note");
  my = await req("GET", "/api/play/portfolio", { token });
  ok(my.body.pieces[0].pending.returnNote === "Leave out the steps line", "the child sees the note");
  v = (await req("POST", "/api/play/portfolio/pieces/agent-l10-handover/send", { token, body: { caption: "My helper tells my gran about rain" } })).body;
  ok(v.n === 2 && v.status === "with_teacher", "resent as version 2");
  await req("POST", `/api/rooms/${room.id}/portfolio/versions/${v.id}/review`, { body: { action: "approve", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha, hiddenFields: ["Steps"] } });
  const code = (await req("POST", `/api/rooms/${room.id}/portfolio/walls/${kiran.id}/parent-link`)).body.code;
  await req("POST", `/api/family/portfolio/versions/${v.id}/approve`, { parent: code, body: { frozenSha: v.frozenSha } });
  const linkId = (await req("GET", "/api/play/portfolio", { token })).body.linkId;
  let wall = await req("GET", `/api/public/wall/${linkId}`);
  const s = JSON.stringify(wall.body);
  ok(wall.status === 200 && !s.includes("Asha") && !s.includes("Reads the forecast"), "public: For and the teacher-hidden line are left out");
  ok(!s.includes("Kiran"), "no real name on the public wall");

  // Update: the old version stays until the parent approves the new one.
  const v3 = (await req("POST", "/api/play/portfolio/pieces/agent-l10-handover/send", { token, body: { caption: "Now it also checks for wind" } })).body;
  await req("POST", `/api/rooms/${room.id}/portfolio/versions/${v3.id}/review`, { body: { action: "approve", checks: { noPersonalDetails: true }, frozenSha: v3.frozenSha } });
  wall = await req("GET", `/api/public/wall/${linkId}`);
  ok(wall.body.pieces[0].caption === "My helper tells my gran about rain", "old version still up while the new one waits for the parent");
  await req("POST", `/api/family/portfolio/versions/${v3.id}/approve`, { parent: code, body: { frozenSha: v3.frozenSha } });
  wall = await req("GET", `/api/public/wall/${linkId}`);
  ok(wall.body.pieces[0].caption === "Now it also checks for wind", "parent approved the update: it replaced the old one");

  const sum = await req("GET", "/api/portfolio/summary");
  ok(sum.status === 200 && sum.body[room.id] !== undefined, "teacher summary per room");
  await req("POST", "/api/family/portfolio/stop", { parent: code });
  ok((await req("GET", `/api/public/wall/${linkId}`)).status === 404, "parent stopped sharing: the old link is dead");
}

// ── C. more coding demos: game-run and python-output ──────────────────────
console.log("C. More coding demos (rooms the teacher creates)");
async function demoKid(projectId, name) {
  const made = await req("POST", "/api/rooms", { body: { name: `Demo · ${projectId}`, projectId, type: "demo", students: [{ name, grade: 6 }] } });
  return { room: made.body.room, kid: made.body.students[0] };
}
async function publish(room, kid, projectId, wallName, caption) {
  await req("PUT", "/api/play/portfolio/wall", { token: kid.token, body: { wallName } });
  const v = (await req("POST", `/api/play/portfolio/pieces/${projectId}/send`, { token: kid.token, body: { caption } })).body;
  await req("POST", `/api/rooms/${room.id}/portfolio/versions/${v.id}/review`, { body: { action: "approve", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha } });
  const code = (await req("POST", `/api/rooms/${room.id}/portfolio/walls/${kid.id}/parent-link`)).body.code;
  await req("POST", `/api/family/portfolio/versions/${v.id}/approve`, { parent: code, body: { frozenSha: v.frozenSha } });
  const linkId = (await req("GET", "/api/play/portfolio", { token: kid.token })).body.linkId;
  return (await req("GET", `/api/public/wall/${linkId}`)).body;
}
{
  const { room, kid } = await demoKid("world-cup-penalties", "Arjun");
  const steps = (await import("../client/src/data/projects/world-cup-penalties.json", { with: { type: "json" } })).default.tasks.map((t) => t.id);
  const prog = { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", next: { block: { type: "controls_repeat_ext", inputs: { DO: { block: { type: "controls_if" } } } } } }] } };
  await req("PUT", "/api/play/progress", { token: kid.token, body: { projectId: "world-cup-penalties", state: { currentTaskId: "the-decider", completedTaskIds: steps.slice(0, -1), appLabProjects: { "world-cup-penalties": { blocks: prog } } } } });
  await req("PUT", "/api/play/progress", { token: kid.token, body: { projectId: "world-cup-penalties", state: { currentTaskId: "world-champions", completedTaskIds: steps, completedAt: Date.now() } } });
  const pre = (await req("GET", "/api/play/portfolio/pieces/world-cup-penalties/preview", { token: kid.token })).body;
  ok(pre.frozen?.kind === "game-run" && pre.frozen.levels.length === 8 && pre.frozen.levels.at(-1).decisions === 1, "World Cup freezes as game-run: 8 shootout rounds, the final one counted");
  const wall = await publish(room, kid, "world-cup-penalties", "Rapid Falcon", "My striker reads the keeper");
  ok(wall.pieces?.[0]?.kind === "game-run" && !JSON.stringify(wall).includes("Arjun"), "World Cup piece public, no real name");
}
{
  const { room, kid } = await demoKid("times-table-machine", "Zoya");
  const steps = (await import("../client/src/data/projects/times-table-machine.json", { with: { type: "json" } })).default.tasks.map((t) => t.id);
  const code = "answers = []\nfor n in range(1, 11):\n    answers.append(n * 7)\nprint(answers)";
  let pre = (await req("PUT", "/api/play/progress", { token: kid.token, body: { projectId: "times-table-machine", state: { currentTaskId: "machine-built", completedTaskIds: steps, completedAt: Date.now(), codeBuffers: { "keep-the-answers": code } } } }));
  pre = (await req("GET", "/api/play/portfolio/pieces/times-table-machine/preview", { token: kid.token })).body;
  ok(pre.refused === "no_wall_copy", "times-table: refused until the machine was run (no invented output)");
  await req("PUT", "/api/play/progress", { token: kid.token, body: { projectId: "times-table-machine", state: { currentTaskId: "machine-built", completedTaskIds: steps, completedAt: Date.now(), codeBuffers: { "keep-the-answers": code }, codeRuns: { "keep-the-answers": { n: 3, at: Date.now(), ok: true, out: "[7, 14, 21, 28, 35, 42, 49, 56, 63, 70]" } } } } });
  pre = (await req("GET", "/api/play/portfolio/pieces/times-table-machine/preview", { token: kid.token })).body;
  ok(pre.frozen?.kind === "python-output" && pre.frozen.output.startsWith("[7, 14") && pre.frozen.passed === true, "times-table freezes the real program and what it printed");
  const wall = await publish(room, kid, "times-table-machine", "Clever Comet", "My machine does any times table");
  ok(wall.pieces?.[0]?.frozen?.code?.includes("answers.append") && !JSON.stringify(wall).includes("Zoya"), "times-table piece public with its code, no real name");
}

{
  // The comic: a real PNG saved as the lesson's comic_page.png output.
  const { room, kid } = await demoKid("hero-comic-studio", "Zoya Khan");
  const other = await demoKid("hero-comic-studio", "Ravi");
  const steps = (await import("../client/src/data/projects/hero-comic-studio.json", { with: { type: "json" } })).default.tasks.map((t) => t.id);
  const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  await req("POST", "/api/play/output", { token: kid.token, body: { projectId: "hero-comic-studio", filename: "comic_page.png", mimeType: "image/png", dataBase64: PNG } });
  await req("PUT", "/api/play/progress", { token: kid.token, body: { projectId: "hero-comic-studio", state: { currentTaskId: "ship-it", completedTaskIds: steps, completedAt: Date.now(), characterSheet: { hero_name: "Captain Zoya", power: "ice" } } } });
  const pre = (await req("GET", "/api/play/portfolio/pieces/hero-comic-studio/preview", { token: kid.token })).body;
  ok(pre.frozen?.kind === "comic" && /^[0-9a-f]{64}$/.test(pre.frozen.image.ref), "comic page frozen into its own file");
  ok(pre.frozen.heroName === null, "the hero named after the child is dropped");
  const ref = pre.frozen.image.ref;
  const mine = await fetch(`${BASE}/api/play/portfolio/frozen/${ref}`, { headers: { "X-Student-Token": kid.token } });
  ok(mine.status === 200 && mine.headers.get("content-type") === "image/png", "the child can load her own frozen page");
  const theirs = await fetch(`${BASE}/api/play/portfolio/frozen/${ref}`, { headers: { "X-Student-Token": other.kid.token } });
  ok(theirs.status === 404, "another child cannot load it");
  const wall = await publish(room, kid, "hero-comic-studio", "Bold Narwhal", "My hero freezes the storm");
  const linkId = (await req("GET", "/api/play/portfolio", { token: kid.token })).body.linkId;
  ok(wall.pieces?.[0]?.kind === "comic" && !JSON.stringify(wall).includes("Zoya"), "comic piece public, no real name");
  const img = await fetch(`${BASE}/api/public/piece/${linkId}/hero-comic-studio/image`);
  ok(img.status === 200 && (await img.arrayBuffer()).byteLength > 0, "the public image route serves the live piece");
  await req("POST", "/api/play/portfolio/pieces/hero-comic-studio/visibility", { token: kid.token, body: { hidden: true } });
  ok((await fetch(`${BASE}/api/public/piece/${linkId}/hero-comic-studio/image`)).status === 404, "hidden: the image is gone too");
}

{
  // The planner (web-app): two children in one demo room; Meera sends hers.
  const made = await req("POST", "/api/rooms", { body: { name: "Demo · planner-blocks", projectId: "planner-blocks", type: "demo", students: [{ name: "Meera", grade: 2 }, { name: "Ravi", grade: 2 }] } });
  const room = made.body.room, kid = made.body.students.find((s) => s.name === "Meera");
  const steps = (await import("../client/src/data/projects/planner-blocks.json", { with: { type: "json" } })).default.tasks.map((t) => t.id);
  const files = (label, extraHtml = "") => ({
    "index.html": `<!doctype html>\n<html>\n<head>\n  <meta charset="utf-8" />\n  <title>{planner_title}</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <header class="topbar"><h1 id="title">{planner_title}</h1></header>\n  <form id="add-form" class="add-row">\n    <input id="new-item" placeholder="Add something to do…" autocomplete="off" />\n    <button id="add-btn" type="submit">${label}</button>\n  </form>\n  <ul id="list"></ul>${extraHtml}\n  <script src="script.js"></script>\n</body>\n</html>\n`,
    "style.css": ":root { --theme: {theme_color}; }\n.topbar { background: var(--theme); color: #fff; padding: 16px; }\n.done { text-decoration: line-through; }\n",
    "script.js": 'const list = document.getElementById("list");\nconst form = document.getElementById("add-form");\nconst box = document.getElementById("new-item");\nform.addEventListener("submit", function (e) {\n  e.preventDefault();\n  const li = document.createElement("li");\n  li.textContent = box.value;\n  list.appendChild(li);\n  box.value = "";\n});\n',
  });
  const save = (codeBuffers) => req("PUT", "/api/play/progress", { token: kid.token, body: { projectId: "planner-blocks", state: { currentTaskId: "ship-it", completedTaskIds: steps, completedAt: Date.now(), characterSheet: { planner_title: "My Homework Tracker", theme_color: "#2F9E44" }, codeBuffers } } });
  const preview = async () => (await req("GET", "/api/play/portfolio/pieces/planner-blocks/preview", { token: kid.token })).body;

  await save(files("Add", '\n  <img src="https://example.com/cat.png" />'));
  const outside = await preview();
  ok(outside.refused === "bad_wall_copy" && /another website/.test(outside.message), "planner: a picture from another website is refused at send");
  await save(files("Add Meera's task"));
  ok((await preview()).refused === "own_name", "planner: her own name in a block is refused at send");
  await save(files("Add for Ravi"));
  const pre = await preview();
  ok(pre.frozen?.kind === "web-app" && pre.frozen.files.map((f) => f.name).join() === "index.html,style.css,script.js", "planner frozen as its three files");
  ok(pre.frozen.files[0].text.includes("<h1 id=\"title\">My Homework Tracker</h1>") && pre.frozen.files[1].text.includes("--theme: #2F9E44"), "the picks are filled into the frozen files");

  await req("PUT", "/api/play/portfolio/wall", { token: kid.token, body: { wallName: "Sunny Otter" } });
  const v = (await req("POST", "/api/play/portfolio/pieces/planner-blocks/send", { token: kid.token, body: { caption: "My planner remembers my homework" } })).body;
  const unconfirmed = await req("POST", `/api/rooms/${room.id}/portfolio/versions/${v.id}/review`, { body: { action: "approve", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha } });
  ok(unconfirmed.status === 422 && unconfirmed.body.error === "names_unconfirmed" && unconfirmed.body.details?.names?.includes("Ravi"), "a classmate's name inside the app's code asks the teacher to confirm");
  const approved = await req("POST", `/api/rooms/${room.id}/portfolio/versions/${v.id}/review`, { body: { action: "approve", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha, namesSeen: ["Ravi"] } });
  ok(approved.status === 200, "approved once the teacher confirms the name");
  const code = (await req("POST", `/api/rooms/${room.id}/portfolio/walls/${kid.id}/parent-link`)).body.code;
  await req("POST", `/api/family/portfolio/versions/${v.id}/approve`, { parent: code, body: { frozenSha: v.frozenSha } });
  const linkId = (await req("GET", "/api/play/portfolio", { token: kid.token })).body.linkId;
  const wall = (await req("GET", `/api/public/wall/${linkId}`)).body;
  ok(wall.pieces?.[0]?.kind === "web-app" && wall.pieces[0].frozen.files.length === 3 && !JSON.stringify(wall).includes("Meera"), "planner piece public as its files, no real name");
}

{
  // Solve-time contract (SYNC "proposed solve-time program contract"): the
  // client stamps the WINNING program in solvedByTask; a later wrong edit of
  // the same level (blocksByTask) must not reach the wall.
  const { kid } = await demoKid("robo-junior", "Leo");
  const steps = (await import("../client/src/data/projects/robo-junior.json", { with: { type: "json" } })).default.tasks.map((t) => t.id);
  const prog = (...types) => { let next; for (const t of [...types].reverse()) next = { block: { type: t, ...(next ? { next } : {}) } }; return { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", ...(next ? { next } : {}) }] } }; };
  const solvedOne = prog("movement_up"), wrongTwo = prog("movement_up", "movement_up");
  await req("PUT", "/api/play/progress", { token: kid.token, body: { projectId: "robo-junior", state: {
    currentTaskId: "blast-off", completedTaskIds: steps, completedAt: Date.now(),
    appLabProjects: { "robo-junior": { blocks: wrongTwo, blocksByTask: { "wake-up": wrongTwo }, solvedByTask: { "wake-up": solvedOne } } },
  } } });
  const lv = (await req("GET", "/api/play/portfolio/pieces/robo-junior/preview", { token: kid.token })).body.frozen.levels[0];
  ok(lv.taskId === "wake-up" && lv.blocks === 1 && lv.replay?.reached && lv.replay.steps.length === 1, "solve, then a wrong later edit: the wall replays the actual solve");
  await req("PUT", "/api/play/progress", { token: kid.token, body: { projectId: "robo-junior", state: {
    currentTaskId: "blast-off", completedTaskIds: steps, completedAt: Date.now(),
    appLabProjects: { "robo-junior": { blocks: wrongTwo, blocksByTask: { "wake-up": wrongTwo } } },
  } } });
  const old = (await req("GET", "/api/play/portfolio/pieces/robo-junior/preview", { token: kid.token })).body.frozen.levels[0];
  ok(old.blocks === null && old.replay === null && !!old.board, "without the stamp, a wrong edit shows the Solved still, never its path");
}

console.log(`\n✓ ${pass} checks passed against ${BASE} (LOCAL DEMO data)`);
