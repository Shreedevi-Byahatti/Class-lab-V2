// Plays one lesson in the real app as a child, with no database (CI: the "playtest" job in .github/workflows/ci.yml).
//   Start the client only, never `pnpm dev`:
//     cd client && VITE_SUPABASE_URL=http://127.0.0.1:9 VITE_SUPABASE_ANON_KEY=dummy npx vite --port 5243 --strictPort
//   node scripts/playtest-lesson.cjs <lessonId> <outDir> [WxH] [solutions.json]
// Exit code 1 when the page throws, or when a code step that has a solution does not count as done.
// Offline lesson player: plays a ClassLab lesson the way a child would, in the real app, with no database.
// Client-only Vite server (dummy Supabase env); every /api call and every other origin is blocked.
// For each step: selects it, pages every LabConcepts beat, answers questions (one wrong first, then right),
// and on coding steps puts a solution on the real Blockly canvas and presses Play, then reads the app's own
// saved progress (completedTaskIds) to see whether the step counted as done.
//   node play.cjs <lessonId> <outDir> [WxH] [solutions.json]
const ROOT = require("path").resolve(__dirname, ".."); // the repo root
const { launchChromium } = require("./lib/browser.cjs");
const fs = require("fs");
const path = require("path");
const [, , id, out, size = "1470x695", solFile] = process.argv;
const [W, H] = size.split("x").map(Number);
const ORIGIN = process.env.ORIGIN || "http://localhost:5243";
const lesson = JSON.parse(fs.readFileSync(`${ROOT}/client/src/data/projects/${id}.json`, "utf8"));
const sols = solFile ? JSON.parse(fs.readFileSync(solFile, "utf8")) : {};
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await launchChromium();
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  const blocked = new Set();
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin === ORIGIN && !u.pathname.startsWith("/api/")) return r.continue(); blocked.add(u.origin === ORIGIN ? u.pathname : u.origin); return r.abort(); });
  await ctx.addInitScript(() => performance.setResourceTimingBufferSize(20000));
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
  let n = 0;
  const shot = async (label) => { n++; await page.screenshot({ path: path.join(out, `${String(n).padStart(3, "0")}-${label.replace(/[^a-z0-9-]+/gi, "_").slice(0, 50)}.png`) }); };
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const optBtn = (lab) => page.locator("button:visible").filter({ hasText: new RegExp("^[\\s○●◯⭕️]*" + esc(lab.trim()) + "\\s*$") }).first();
  const clickText = async (re) => { const b = page.locator("button:visible", { hasText: re }).first(); if (await b.count()) { await b.click({ timeout: 2000 }).catch(() => {}); return true; } return false; };
  // no story card or "getting ready" cover over the lesson: it can reopen after the (blocked) state load
  const clearOverlay = async () => {
    let quiet = 0;
    for (let i = 0; i < 40 && quiet < 4; i++) {
      const b = page.locator('[aria-label="Start the game"]:visible, button:visible:has-text("SKIP STORY"), button:visible:has-text("SKIP →"), button:visible:has-text("Keep going"), button:visible:has-text("Let\'s go")').first();
      // a milestone card ("Part one complete"): its continue button sits just before "Stop here for today"
      const stop = page.locator('button:visible:has-text("Stop here for today")').first();
      if (await stop.count()) { await stop.locator("xpath=preceding-sibling::button[1]").click({ timeout: 1500 }).catch(() => {}); quiet = 0; await sleep(400); continue; }
      const hold = await page.locator("[data-onboarding-hold]").count();
      if (await b.count()) { await b.click({ timeout: 1500 }).catch(() => {}); quiet = 0; } else if (hold) quiet = 0; else quiet++;
      await sleep(400);
    }
  };
  const done = () => page.evaluate((lid) => { try { const s = JSON.parse(localStorage.getItem("class-lab-v1")); return s.state.projects[lid].completedTaskIds || []; } catch { return []; } }, id);

  await page.goto(`${ORIGIN}/projects/${id}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForSelector('[aria-label="Next step"], [aria-label^="Step 1"], button:has-text("Begin")', { timeout: 60000 }).catch(() => {});
  await sleep(1500);
  // the opening story (RoboOnboardingOverlay): the cover, every slide, then start
  const story = [];
  const begin = page.locator('[aria-label="Begin the story"]:visible').first();
  if (await begin.count()) { await shot("story-cover"); await begin.click().catch(() => {}); await sleep(900); }
  const jumps = await page.locator('[aria-label^="Jump to slide"]:visible').count();
  for (let i = 1; i <= jumps; i++) { await page.locator(`[aria-label="Jump to slide ${i}"]`).first().click().catch(() => {}); await sleep(600); await shot(`story-${i}`); story.push(i); }
  for (let k = 0; k < 14; k++) { const nx = page.locator('[aria-label="Next part of the story"]:visible').first(); if (!(await nx.count())) break; await nx.click().catch(() => {}); await sleep(500); }
  const startBtn = page.locator('[aria-label="Start the game"]:visible').first();
  if (await startBtn.count()) { await startBtn.click().catch(() => {}); await sleep(1500); }
  // the story has been seen: record it through the app's own store, as closing it does, so it doesn't reopen
  const marked = await page.evaluate(async (lid) => { try { const m = await import("/src/store.ts"); m.useStore.getState().markIntroSeen(lid); return true; } catch (e) { return String(e).slice(0, 80); } }, id);
  await clearOverlay();
  const report = { id, size, story: story.length, introMarked: marked, steps: [] };
  for (let i = 0; i < lesson.tasks.length; i++) {
    const t = lesson.tasks[i];
    const rec = { n: i + 1, id: t.id, title: t.title, stepType: t.stepType, stage: t.stageType || "", beats: (t.theory?.beats || []).length, paged: 0, questions: 0, solved: null };
    await clearOverlay();
    await page.evaluate((tid) => window.__selectTask && window.__selectTask(tid), t.id);
    await sleep(1200);
    await shot(`s${i + 1}-${t.id}`);
    // LabConcepts: page every beat; answer questions (first wrong, then right)
    const right = (t.theory?.beats || []).flatMap((b) => (b.options || []).filter((o) => o.correct).map((o) => o.label));
    const wrong = (t.theory?.beats || []).flatMap((b) => (b.options || []).filter((o) => !o.correct).map((o) => o.label));
    if (rec.beats) {
      const tab = page.getByText(/^LabConcepts$/).first();
      if (await tab.count()) { await tab.click().catch(() => {}); await sleep(500); }
      for (let k = 0; k < 14; k++) {
        let answered = false;
        for (const lab of right) {
          const opt = optBtn(lab);
          if (await opt.count() && !(await opt.isDisabled().catch(() => true))) {
            if (rec.questions === 0) { const w = wrong.find(Boolean); const wb = w && optBtn(w); if (wb && (await wb.count())) { await wb.click({ timeout: 3000 }).catch(() => {}); await sleep(600); await shot(`s${i + 1}-wrong`); } }
            await opt.click({ timeout: 3000 }).catch(() => {}); await sleep(700); rec.questions++; answered = true; await shot(`s${i + 1}-answered`); break;
          }
        }
        const nxt = page.locator('button[aria-label="Next part of this step"]:visible, button:visible:has-text("Next question"), button:visible:has-text("Start")').first();
        if ((await nxt.count()) && !(await nxt.isDisabled().catch(() => true))) { await nxt.click({ timeout: 3000 }).catch(async () => { await clearOverlay(); }); rec.paged++; await sleep(650); await shot(`s${i + 1}-b${k + 1}`); }
        else if (!answered) break;
      }
    }
    // coding step: put the solution on the real canvas and press Play
    const sol = sols[t.id] || t.solutionBlocks;
    // web-page block steps (WebBlockLab): load through the lab's own dev hook, then press its Check button
    if (!t.stageType && t.blockCanvas && sol && typeof sol === "object") {
      const tab = page.getByText(/^(BlockLab|Lab)$/).first();
      if (await tab.count()) { await tab.click().catch(() => {}); await sleep(900); }
      rec.loaded = await page.evaluate((state) => { const w = window; const f = w.__webLoad || w.__pyLoad; return f ? f(state) : "no lab hook"; }, sol).catch((e) => "error " + e.message.slice(0, 80));
      await sleep(600); await shot(`s${i + 1}-solution`);
      const before = (await done()).includes(t.id);
      const chk = page.locator("button:visible", { hasText: /Check$/ }).first();
      if (await chk.count()) await chk.click().catch(() => {});
      for (let w = 0; w < 30 && !(await done()).includes(t.id); w++) await sleep(500);
      await sleep(800); await shot(`s${i + 1}-after-check`);
      rec.solved = (await done()).includes(t.id) ? (before ? "already" : "yes") : "no";
    }
    if (t.stageType && sol && typeof sol === "object") {
      // as a child does: the "Let's try!" button at the end of the concept beats, else the BlockLab tab
      const lt = page.locator("button:visible", { hasText: "Let's try" }).first();
      if (await lt.count()) { await lt.click().catch(() => {}); await sleep(900); rec.letsTry = true; }
      const tab = page.getByText(/^(BlockLab|Lab)$/).first();
      if (await tab.count()) { await tab.click().catch(() => {}); await sleep(900); }
      const loaded = await page.evaluate(async (state) => {
        const all = performance.getEntriesByType("resource").map((e) => e.name);
        let url = all.find((u) => /\.vite\/deps\/blockly_core/.test(u));
        if (!url) { const v = (all.find((u) => /\.vite\/deps\/react\.js\?v=/.test(u)) || "").split("?v=")[1]; if (v) url = `/node_modules/.vite/deps/blockly_core.js?v=${v}`; }
        if (!url) return "no blockly module";
        const B = await import(url); const ws = B.getMainWorkspace();
        if (!ws) return "no workspace";
        ws.clear(); B.serialization.workspaces.load(state, ws); return ws.getAllBlocks(false).length;
      }, sol).catch((e) => "error " + e.message.slice(0, 80));
      rec.loaded = loaded;
      await shot(`s${i + 1}-solution`);
      await clearOverlay();
      const before = (await done()).includes(t.id);
      const play = page.locator('button:visible[aria-label="Play"]').first();
      if (await play.count()) await play.click().catch(() => {});
      // event steps wait for the child: tap the stage's own fire button (SHOOT / KICK) or press Space, as a child would
      const waitTicks = t.stageType === "archery" || t.stageType === "shootout" ? 150 : 40; // a 3-round duel takes about a minute
      for (let w = 0; w < waitTicks && !(await done()).includes(t.id); w++) {
        if (w % 3 === 2 && (t.stageType === "archery" || t.stageType === "shootout")) { const fire = page.locator('button:visible:text-matches("^\\W*(SHOOT|KICK|FIRE)\\W*$", "i")').first(); if (await fire.count()) { await fire.click({ timeout: 1000 }).catch(() => {}); rec.fired = (rec.fired || 0) + 1; } else { await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press("Space").catch(() => {}); } }
        await sleep(500);
      }
      await sleep(800); await shot(`s${i + 1}-after-play`);
      rec.solved = (await done()).includes(t.id) ? (before ? "already" : "yes") : "no";
    }
    report.steps.push(rec);
  }
  report.completed = (await done()).length;
  report.errors = errors; report.blocked = [...blocked];
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2));
  console.log(`${id} ${size}: ${report.steps.length} steps, story ${report.story}, completed ${report.completed}, solved ${report.steps.filter((s) => s.solved === "yes").length}/${report.steps.filter((s) => s.solved !== null).length}, errors ${errors.length}`);
  for (const s of report.steps) if (s.solved === "no" || (typeof s.loaded === "string")) console.log(`  step ${s.n} ${s.id}: solved=${s.solved} loaded=${s.loaded}`);
  await browser.close();
  const unsolved = report.steps.filter((s) => s.solved === "no");
  if (errors.length || unsolved.length) {
    console.error(`FAIL ${id}: ${errors.length} page errors, ${unsolved.length} code steps not done`);
    process.exitCode = 1;
  }
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
