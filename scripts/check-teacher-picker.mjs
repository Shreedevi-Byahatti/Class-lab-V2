#!/usr/bin/env node
// WP3b check: the teacher lesson picker on RoomDetailPage, against a Vite dev
// server YOU started with dummy env (this script does not start one), using the
// in-tab dev rooms mock (client/src/lib/devRoomsMock.ts) and the DEV auth bypass.
//
//   node scripts/check-teacher-picker.mjs --port 5185 [--shots <dir>]
//
// Every request that is not to the local Vite server is answered 204 with an
// empty body, so nothing reaches Supabase, OpenAI, fal or Anthropic.
//
// Asserts (SPEC §10.3 WP3b):
//   - G4 How AI Works room: one group "Grades 3-5", blip-l1..l9 selectable;
//     no Grades 1-2 lesson (doodle-l10, tiny-l10) offered;
//   - mixed G4 + G7 room: groups for every Grades 3-5 and 6-8 module, each
//     with its grade tag;
//   - no "Completed" badge anywhere;
//   - counts render "N of M finished";
//   - picking a not-opened lesson confirms, then makes it the room's active
//     lesson (apiSetRoomLesson via the mock); picking an opened one switches
//     at once.
//   - Grades 1-2 room: doodle-l10 and tiny-l10 listed but disabled.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const arg = (name, dflt) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : dflt;
};
const port = Number(arg("--port", "5185"));
const shots = arg("--shots", null);
const base = `http://127.0.0.1:${port}`;
if (shots) mkdirSync(shots, { recursive: true });

let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`);
  if (!cond) failures += 1;
};

const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM ?? "/opt/pw-browsers/chromium",
});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const blocked = [];
await ctx.route("**/*", (route) => {
  const url = route.request().url();
  if (url.startsWith(base) && !new URL(url).pathname.startsWith("/api/")) return route.continue();
  blocked.push(url);
  return route.fulfill({ status: 204, body: "" });
});
const page = await ctx.newPage();
const consoleErrors = [];
let dummyRealtime = 0;
page.on("console", (m) => {
  if (m.type() !== "error") return;
  const t = m.text();
  if (/Failed to load resource/.test(t)) return; // only blocked URLs fail to load
  // Supabase realtime (RoomDetailPage's subscribeRoomProgress) dials the dummy
  // VITE_SUPABASE_URL host; that refusal is the dummy env working, not a bug.
  if (/WebSocket connection to 'ws:\/\/127\.0\.0\.1:9\//.test(t)) { dummyRealtime += 1; return; }
  consoleErrors.push(t);
});
page.on("pageerror", (e) => consoleErrors.push(String(e)));

const shot = async (name) => {
  if (!shots) return;
  const file = path.join(shots, `${name}.png`);
  await page.screenshot({ path: file });
  console.log(`      shot ${file}`);
};

// The mock lives in the tab's memory, so every visit starts from the seed and
// in-app navigation keeps the mock's state.
async function openRoom(id) {
  await page.goto(`${base}/rooms/${id}`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("lesson-selector").waitFor({ timeout: 30_000 });
}
async function openPicker() {
  await page.getByTestId("lesson-selector").click();
  await page.getByTestId("lesson-picker").waitFor();
}
const rows = () =>
  page.$$eval("[data-lesson-row]", (els) =>
    els.map((e) => ({
      id: e.getAttribute("data-lesson-row"),
      status: e.getAttribute("data-status"),
      disabled: e.hasAttribute("disabled"),
      group: e.closest("[data-module-group]")?.getAttribute("data-module-group") ?? null,
      text: e.textContent ?? "",
    })),
  );
const groupTags = () =>
  page.$$eval("[data-module-group]", (els) =>
    els.map((e) => ({ id: e.getAttribute("data-module-group"), tag: e.querySelector("[data-grade-tag]")?.textContent ?? "" })),
  );

// ── G4 How AI Works ────────────────────────────────────────────────────
await openRoom("room-g4-how-ai-works");
ok((await page.getByTestId("lesson-selector").textContent())?.includes("Lesson 3 · A Fair Test"), "G4 room button shows the active lesson (Lesson 3 · A Fair Test)");
await openPicker();
await shot("g4-picker");
{
  const r = await rows();
  const blip = r.filter((x) => x.id?.startsWith("blip-l"));
  ok(blip.length === 9 && blip.every((x) => !x.disabled), `G4: blip-l1..l9 listed and selectable (${blip.length})`);
  ok(!r.some((x) => /^(doodle|tiny)-/.test(x.id ?? "")), "G4: no Grades 1-2 lesson offered (doodle-l10, tiny-l10 absent)");
  ok(JSON.stringify(await groupTags()) === JSON.stringify([{ id: "how-ai-works", tag: "Grades 3-5" }]), "G4: one group, How AI Works, tagged Grades 3-5");
  const pickerText = await page.getByTestId("lesson-picker").textContent();
  ok(!/Completed/i.test(pickerText ?? ""), 'G4: no "Completed" badge');
  ok(/4 of 4 finished/.test(pickerText ?? "") && /3 of 4 finished/.test(pickerText ?? ""), 'G4: counts render "4 of 4 finished" and "3 of 4 finished"');
  ok(r.find((x) => x.id === "blip-l3-train-test")?.status === "active", "G4: blip-l3 is the active lesson");
}

// Pick a not-opened lesson: confirm, then it becomes the active lesson.
await page.click('[data-lesson-row="blip-l4-new-eyes"]');
await page.getByTestId("lesson-confirm").waitFor();
await shot("g4-confirm");
await page.getByRole("button", { name: "Unlock & make live" }).click();
await page.getByTestId("lesson-confirm").waitFor({ state: "detached" });
await page.waitForFunction(() => document.querySelector('[data-testid="lesson-selector"]')?.textContent?.includes("Lesson 4 · New Eyes"), null, { timeout: 15_000 });
ok(true, "G4: picking Lesson 4 (confirm) makes it the room's active lesson");
await openPicker();
{
  const r = await rows();
  ok(r.find((x) => x.id === "blip-l4-new-eyes")?.status === "active" && r.find((x) => x.id === "blip-l3-train-test")?.status === "opened", "G4: L4 active, L3 now opened");
}
await shot("g4-after-pick");
// Switch back to an opened lesson: no confirm.
await page.click('[data-lesson-row="blip-l2-feed-it"]');
await page.waitForFunction(() => document.querySelector('[data-testid="lesson-selector"]')?.textContent?.includes("Lesson 2 · Build My Dataset"), null, { timeout: 15_000 });
ok((await page.getByTestId("lesson-confirm").count()) === 0, "G4: switching to an opened lesson needs no confirm");

// ── Mixed 1:1s (G4 + G7) ──────────────────────────────────────────────
await openRoom("room-mixed-1to1s");
await openPicker();
await shot("mixed-picker");
{
  const tags = await groupTags();
  ok(
    JSON.stringify(tags) === JSON.stringify([
      { id: "build-an-ai-agent", tag: "Grades 6-8" },
      { id: "ai-inside-your-product", tag: "Grades 6-8" },
      { id: "how-ai-works", tag: "Grades 3-5" },
    ]),
    `mixed: grouped by module with grade tags ${JSON.stringify(tags)}`,
  );
  const r = await rows();
  ok(r.every((x) => !x.disabled), `mixed: all ${r.length} listed lessons are selectable`);
  ok(r.find((x) => x.id === "agent-l2-structure")?.status === "active", "mixed: agent-l2 active");
  ok(/2 of 2 finished/.test((await page.getByTestId("lesson-picker").textContent()) ?? ""), 'mixed: "2 of 2 finished" on agent-l1');
}
await page.$eval('[data-module-group="how-ai-works"]', (e) => e.scrollIntoView());
await shot("mixed-picker-scrolled");

// ── A Grades 1-2 room: the not-for-students rows ──────────────────────
// Its mock id is generated, so reach it through the Classrooms tab of /rooms.
await page.goto(`${base}/rooms`, { waitUntil: "domcontentloaded" });
await page.getByText(/Classrooms ·/).first().click();
const myraHref = await page.$$eval("a[href^='/rooms/']", (links) => {
  for (const a of links) {
    let card = a.parentElement;
    while (card && card.querySelectorAll("a[href^='/rooms/']").length === 1) {
      if (card.textContent?.includes("Myra · 1:1")) return a.getAttribute("href");
      card = card.parentElement;
    }
  }
  return null;
});
ok(!!myraHref, `found the Grades 1-2 room "Myra · 1:1" (${myraHref})`);
await page.click(`a[href="${myraHref}"]`);
await page.getByTestId("lesson-selector").waitFor({ timeout: 30_000 });
await openPicker();
{
  const r = await rows();
  const d10 = r.find((x) => x.id === "doodle-l10-expo");
  const t10 = r.find((x) => x.id === "tiny-l10-capstone");
  ok(!!d10 && d10.disabled && d10.status === "not-for-students", "G1-2: doodle-l10-expo disabled, not for students");
  ok(!!t10 && t10.disabled && t10.status === "not-for-students", "G1-2: tiny-l10-capstone disabled, not for students");
  ok(/Not open to students yet/.test(d10?.text ?? ""), 'G1-2: label "Not open to students yet"');
  ok(r.find((x) => x.id === "doodle-l1-two-jobs")?.disabled === false, "G1-2: Teach the Machine L1 is pickable");
}
await page.$eval('[data-lesson-row="doodle-l10-expo"]', (e) => e.scrollIntoView());
await shot("g12-picker");

ok(consoleErrors.length === 0, `no console errors${consoleErrors.length ? `: ${consoleErrors.slice(0, 3).join(" | ")}` : ""}`);
console.log(`      ignored ${dummyRealtime} realtime websocket error(s) to the dummy 127.0.0.1:9 host`);
const external = blocked.filter((u) => !u.startsWith(base));
console.log(`      blocked ${blocked.length} request(s) (${external.length} external): ${[...new Set(blocked.map((u) => new URL(u).host + new URL(u).pathname))].slice(0, 6).join(", ")}`);

await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
process.exit(failures ? 1 : 0);
