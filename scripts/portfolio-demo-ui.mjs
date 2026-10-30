#!/usr/bin/env node
// portfolio-demo-ui.mjs — the portfolio flow CLICKED in a real browser against
// `pnpm demo` (LOCAL fake server only), one browser context per role:
//   child (127.0.0.1) → teacher (localhost: Rooms badge, room card pill, the
//   room's Portfolio tab) → parent (parent link) → public wall → child hides
//   and shows again; plus the end-of-lesson card's offer.
// Resets the demo data. Screenshots go to the folder given as the first arg.
//
//   pnpm demo     # in another terminal
//   node scripts/portfolio-demo-ui.mjs [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = "http://localhost:5174", KID = "http://127.0.0.1:5174";
const out = process.argv[2] ?? "/tmp/portfolio-demo-ui";
mkdirSync(out, { recursive: true });
let pass = 0, n = 0;
const ok = (c, what) => { if (!c) { console.error(`  ✗ ${what}`); process.exit(1); } pass++; console.log(`  ✓ ${what}`); };
const j = async (m, p, o = {}) => {
  const r = await fetch(BASE + p, { method: m, headers: { "Content-Type": "application/json", ...(o.token ? { "X-Student-Token": o.token } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined });
  return r.json().catch(() => null);
};
const shot = async (p, name) => { await p.waitForTimeout(400); await p.screenshot({ path: `${out}/${String(++n).padStart(2, "0")}-${name}.png`, fullPage: true }); };

await j("GET", "/api/__demo/reset");
const room = (await j("GET", "/api/rooms")).rooms.find((r) => r.name.startsWith("Saturday Demo"));
const aanya = (await j("GET", `/api/rooms/${room.id}`)).students.find((s) => s.name === "Aanya");
// She has played Robo's Rocket (driving the maze itself is not this test).
const tasks = ["wake-up", "to-the-rocket", "gather-parts", "quick-check", "climb-tall", "climb-loop", "blast-off"];
const program = { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", next: { block: { type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 5 } } }, DO: { block: { type: "movement_up" } } } } } }] } };
// As in real play: the save made while she is on the last maze level stamps
// its program there; the final save on the closing step finishes the lesson.
await j("PUT", "/api/play/progress", { token: aanya.token, body: { projectId: "robo-junior", state: { currentTaskId: "climb-loop", completedTaskIds: tasks.slice(0, 5), appLabProjects: { "robo-junior": { blocks: program } } } } });
await j("PUT", "/api/play/progress", { token: aanya.token, body: { projectId: "robo-junior", state: { currentTaskId: "blast-off", completedTaskIds: tasks, completedAt: Date.now() } } });

const b = await chromium.launch();
const errs = [];
const page = async (label) => {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  p.on("pageerror", (e) => errs.push(`${label}: ${e.message}`));
  return p;
};

console.log("Child: end-of-lesson card → portfolio → send");
const kid = await page("child");
await kid.goto(`${KID}/play/${aanya.token}`); await kid.waitForTimeout(2500);
await kid.goto(`${KID}/projects/robo-junior`);
// Wait for the card itself: right after `pnpm demo` starts, Vite compiles the
// lesson page on first load, which can take longer than a fixed sleep.
const offered = await kid.getByRole("button", { name: "Send to my teacher" }).waitFor({ timeout: 30000 }).then(() => true, () => false);
ok(offered, "the finished-lesson card offers Send to my teacher");
await shot(kid, "child-completion-card");
await kid.waitForTimeout(7000);
ok(await kid.getByRole("button", { name: "Send to my teacher" }).count() === 1, "the card waits for her (no auto-close)");
await kid.getByRole("button", { name: "Send to my teacher" }).click(); await kid.waitForTimeout(2500);
ok(kid.url().endsWith("/portfolio?send=robo-junior"), "it opens her portfolio");
await kid.locator(".pf-starters button.sd-btn").first().click(); await kid.waitForTimeout(1500);
ok(await kid.locator(".pf-sheet-panel").count() === 1, "after she picks a wall name, the send sheet opens");
await kid.fill("#pf-caption", "aanya fixed it");
ok(await kid.locator(".pf-sheet-panel button.primary").isDisabled(), "her own name keeps Send disabled");
await kid.fill("#pf-caption", "I made a rocket that climbs with a loop");
await shot(kid, "child-send-sheet");
await kid.locator(".pf-sheet-panel button.primary").click(); await kid.waitForTimeout(1000);
await kid.getByRole("button", { name: "Back to my portfolio" }).click(); await kid.waitForTimeout(1000);
ok((await kid.locator(".pf-state").first().innerText()) === "With my teacher", "her card says With my teacher");

console.log("Teacher: Rooms badge and room pill → check and approve, make the parent link");
const t = await page("teacher");
const pill = t.locator('[data-testid="room-waiting-pill"]');
const roomsBadge = async () => { const l = t.locator('a.nav-link[href="/rooms"] span').nth(1); return (await l.count()) ? l.innerText() : ""; };
// The teacher's Portfolio item (nav restored, P-35) never opens a child's wall.
// Where it goes: Rooms today (App.tsx route guard); the legacy teacher project
// list once layout's 290614bf lands (SYNC d9030afc). Either passes; the child
// wall never does.
await t.goto(`${BASE}/portfolio`); await t.waitForTimeout(2500);
{
  const path = new URL(t.url()).pathname;
  const h1 = (await t.locator("h1").first().innerText().catch(() => "")).trim();
  const childWall = (await t.locator(".pf-mcard, .pf-onwall, .pf-page").count()) > 0 || h1 === "My wall";
  const where = path === "/rooms" ? "Rooms" : path === "/portfolio" && h1 === "Portfolio" ? "the teacher project list" : null;
  ok(!childWall && where !== null, `a teacher at /portfolio lands on ${where ?? `?? (${path}, "${h1}")`}, never a child's wall`);
}
await t.goto(`${BASE}/rooms`);
await pill.waitFor({ timeout: 30000 });
ok((await pill.innerText()) === "1 to check", "the room card pill says 1 to check");
ok((await roomsBadge()) === "1", "the Rooms nav badge says 1");
await shot(t, "teacher-rooms-pill");
await pill.click(); await t.waitForTimeout(2500);
ok(t.url().endsWith(`/rooms/${room.id}?tab=check`), "the pill opens the room's Work to check");
const pf = t.locator(".pf-embed");
ok((await pf.getByRole("tab").first().innerText()) === "Work to check · 1", "Work to check · 1");
ok(await pf.locator("button.primary").isDisabled(), "Approve is off until the tick");
await t.fill("#pf-wallnote", "You found the loop yourself!");
await t.locator(".pf-check input").check();
await t.getByRole("button", { name: "See it as the public will" }).click();
const prev = await t.locator(".pf-public-preview").innerText();
ok(prev.includes("You found the loop yourself!") && !prev.includes("Aanya"), "the teacher's public preview shows the note and no real name");
await shot(t, "teacher-check");
await pf.locator("button.primary").click(); await t.waitForTimeout(1200);
{
  const banners = await pf.locator(".pf-banner").allInnerTexts();
  ok(banners.includes("Nothing to check right now."), "approved; the queue is empty");
  ok(banners.some((b) => b.startsWith("Approved ") && b.includes("goes to the parent next")), "approve says where the piece went (QA1-04)");
}
await t.waitForTimeout(600);
ok((await roomsBadge()) === "", "the Rooms badge clears once nothing is left to check");
await pf.getByRole("tab", { name: /Walls/ }).click(); await t.waitForTimeout(600);
await t.getByRole("button", { name: "Make parent link" }).first().click(); await t.waitForTimeout(800);
const parentUrl = await t.locator(".pf-linkbox input").first().inputValue();
ok(/\/public-wall\.html#f=/.test(parentUrl), "the parent link carries its code after #");
await shot(t, "teacher-walls");
await t.goto(`${BASE}/rooms`); await pill.waitFor({ timeout: 10000 });
ok((await pill.innerText()) === "1 waiting for a parent", "the pill now says 1 waiting for a parent");

console.log("Parent: approve on the parent link");
const par = await page("parent");
await par.goto(parentUrl); await par.waitForTimeout(1500);
ok((await par.locator("h1").innerText()) === "Aanya's ClassLab wall", "the parent sees the child's first name (private page)");
await shot(par, "parent-waiting");
await par.getByRole("button", { name: "Yes, put it on the wall" }).click(); await par.waitForTimeout(1200);
ok((await par.locator(".pf-banner").first().innerText()) === "It's on the wall now.", "parent approved");
const pubUrl = await par.locator('a[href*="?l="]').first().getAttribute("href");

console.log("Public wall");
const pub = await page("public");
await pub.goto(pubUrl); await pub.waitForTimeout(1500);
const txt = await pub.locator("body").innerText();
ok(/^Hi, I'm [A-Z][a-z]+ [A-Z][a-z]+!$/.test(await pub.locator("h1").innerText()), "the wall shows the wall name");
ok(!txt.includes("Aanya") && txt.includes("You found the loop yourself!"), "no real name; the teacher's note is there");
ok((await pub.locator(".pf-wcard .pf-hero-badge").first().innerText()) === "2 blocks", "the card's picture carries the last level's real count");
ok((await pub.locator(".pf-wcard .pf-maze-stage").count()) === 1, "a picture-first card: the lesson's scene with the board on it");
ok((await pub.locator(".pf-wcard .pf-eyebrow").first().innerText()).length > 0, "the card names its lesson above the title");
await shot(pub, "public-wall");
await pub.getByRole("link", { name: "See all of it" }).click(); await pub.waitForTimeout(1500);
ok((await pub.locator("body").innerText()).includes("Final program: 2 blocks · 1 loop"), "See all of it: the piece page has every level and the final program");
await pub.goBack(); await pub.waitForTimeout(1200);

console.log("Child: It's on your wall, favourite, then hides and shows");
await kid.reload(); await kid.waitForTimeout(1500);
ok((await kid.locator(".pf-onwall h2").innerText()) === "It's on your wall!", "the first visit after the grown-up's yes: It's on your wall!");
await kid.getByRole("button", { name: "See my wall" }).click(); await kid.waitForTimeout(600);
await kid.reload(); await kid.waitForTimeout(1500);
ok((await kid.locator(".pf-onwall").count()) === 0, "it shows once, not on every visit");
ok((await kid.locator(".pf-mcard .pf-bar").count()) === 1 && /of \d+ steps done$/.test(await kid.locator(".pf-mcard-count").first().innerText()), "her card has its progress bar");
await kid.getByRole("button", { name: "☆ Make it my favourite" }).click(); await kid.waitForTimeout(800);
await pub.reload(); await pub.waitForTimeout(1500);
ok((await pub.locator(".pf-fav-tag").innerText()).toLowerCase() === "my favourite", "her favourite is tagged on the public wall");
ok((await kid.locator(".pf-state").first().innerText()) === "On my wall" && (await kid.locator(".pf-share").count()) === 1, "On my wall, with her share link");
ok((await kid.locator(".pf-card .pf-teacher-v").first().innerText()) === "You found the loop yourself!", "her own card shows her teacher's note (QA3-04)");
await shot(kid, "child-on-wall");
await kid.getByRole("button", { name: "Hide it" }).click(); await kid.waitForTimeout(800);
await pub.reload(); await pub.waitForTimeout(1200);
ok((await pub.locator("h1").innerText()) === "There's nothing to see at this link.", "hidden: the public page shows nothing");
await kid.getByRole("button", { name: "Show it on my wall" }).click(); await kid.waitForTimeout(800);
await pub.reload(); await pub.waitForTimeout(1200);
ok((await pub.locator("h1").innerText()).startsWith("Hi, I'm"), "shown again without a new approval");

console.log("A report reaches the teacher");
await pub.getByRole("button", { name: "Report a problem" }).click(); await pub.waitForTimeout(400);
await pub.locator('input[name="reason"]').first().check();
await pub.getByRole("button", { name: "Send", exact: true }).click(); await pub.waitForTimeout(1000);
await t.goto(`${BASE}/rooms`); await pill.waitFor({ timeout: 10000 });
ok((await pill.innerText()) === "1 reported", "the pill says 1 reported");
ok((await roomsBadge()) === "1", "a report counts on the Rooms badge");
await pill.click(); await t.waitForTimeout(2500);
ok(t.url().endsWith(`/rooms/${room.id}?tab=walls`), "a report opens Walls");

ok(errs.length === 0, `no page errors${errs.length ? `: ${errs.join(" | ")}` : ""}`);
await b.close();
console.log(`\n✓ ${pass} checks passed, clicked in a browser against ${BASE} (LOCAL DEMO data). Screenshots: ${out}`);
