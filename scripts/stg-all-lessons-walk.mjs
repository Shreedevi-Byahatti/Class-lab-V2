// Every lesson, every step: the old build (:5245, a clean copy of the branch point) against the new one
// (:5244), offline, teacher view, 1920x907. Per step it records the page errors and the words on screen
// (the demo user's random number removed), and reports any step whose words differ or that throws a NEW
// error. Lessons that set "quizLook": "play" are expected to differ on quiz steps (the play look).
// node scripts/stg-all-lessons-walk.mjs <outDir> [lessonId ...]
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const out = process.argv[2] ?? "/tmp/all-lessons-walk";
const only = process.argv.slice(3);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = new URL("../client/src/data/projects/", import.meta.url);
const lessons = readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "index.json")
  .map((f) => { try { return JSON.parse(readFileSync(new URL(f, dir), "utf8")); } catch { return null; } })
  .filter((d) => d && Array.isArray(d.tasks) && (!only.length || only.includes(d.id)));
const browser = await launchChromium();

async function walk(origin, lesson) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 907 } });
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  let errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  const steps = [];
  try {
    await page.goto(`${origin}/projects/${lesson.id}?bypass=on`); await sleep(4000);
    const skip = page.getByText(/skip story/i).first(); if (await skip.isVisible().catch(() => false)) { await skip.click(); await sleep(1000); }
    // let the app save a FULL project first: a bare { currentTaskId } crashed Doodle lessons on both builds
    // (they read other saved fields by step id), so those lessons were never really compared
    await page.waitForFunction((id) => { try { return !!JSON.parse(localStorage.getItem("class-lab-v1")).state.projects[id]?.completedTaskIds; } catch { return false; } }, lesson.id, { timeout: 30000 }).catch(() => {});
    for (const t of lesson.tasks) {
      // open the lesson AT this step, the same way for every lesson type (a block lesson has no step
      // rail to click): leave the app (a non-app URL, so it cannot flush its own state over ours), write
      // the step into the saved store, and open the lesson again
      await page.goto(`${origin}/src/index.css`); await sleep(200);
      await page.evaluate(([id, step]) => {
        const s = JSON.parse(localStorage.getItem("class-lab-v1") ?? '{"state":{"projects":{}},"version":0}');
        s.state.projects = s.state.projects ?? {};
        s.state.projects[id] = { ...(s.state.projects[id] ?? {}), currentTaskId: step };
        localStorage.setItem("class-lab-v1", JSON.stringify(s));
      }, [lesson.id, t.id]);
      errors = [];
      await page.goto(`${origin}/projects/${lesson.id}?bypass=on`); await sleep(2000);
      const skip = page.getByText(/skip story/i).first(); if (await skip.isVisible().catch(() => false)) { await skip.click(); await sleep(1200); }
      // wait until the step is on screen (a freshly started dev server compiles a page on its first
      // visit, so a fixed wait read some steps before they had loaded), then let it settle
      const stepLine = `Step ${lesson.tasks.indexOf(t) + 1} of ${lesson.tasks.length}`;
      await page.waitForFunction(([a, b]) => document.body.innerText.includes(a) || document.body.innerText.includes(b), [t.title, stepLine], { timeout: 15000 }).catch(() => {});
      await sleep(1500);
      // the demo user's random number and clock times (a chat line's "04:11:19 PM") differ on every run
      const words = await page.evaluate(() => document.body.innerText.replace(/#\d{3,5}/g, "#").replace(/\d{1,2}:\d{2}:\d{2}\s?[AP]M/g, "T").replace(/\s+/g, " ").trim()).catch(() => "");
      // reached = the screen names this step (its title, or "Step N of M" with the right N)
      const n = lesson.tasks.indexOf(t) + 1;
      const reached = words.includes(t.title) || words.includes(`Step ${n} of ${lesson.tasks.length}`);
      steps.push({ id: t.id, reached, words, errors: [...errors], shot: await page.screenshot({ type: "jpeg", quality: 60 }) });
    }
  } catch (e) { steps.push({ id: "(load)", reached: false, words: "", errors: [String(e).slice(0, 160)] }); }
  await ctx.close();
  return steps;
}

const rows = [];
const queue = [...lessons];
async function worker() {
  for (let l = queue.shift(); l; l = queue.shift()) {
    const [a, b] = await Promise.all([walk("http://localhost:5245", l), walk("http://localhost:5244", l)]);
    for (let k = 0; k < Math.max(a.length, b.length); k++) {
      const o = a[k] ?? {}, n = b[k] ?? {};
      const fresh = (n.errors ?? []).filter((e) => !(o.errors ?? []).includes(e));
      const same = o.words === n.words;
      const row = { lesson: l.id, play: l.quizLook === "play", step: n.id ?? o.id, reached: `${o.reached}/${n.reached}`, same, fresh };
      if (!same || fresh.length) {
        row.oldWords = o.words; row.newWords = n.words;
        if (o.shot) writeFileSync(`${out}/${l.id}--${row.step}--old.jpg`, o.shot);
        if (n.shot) writeFileSync(`${out}/${l.id}--${row.step}--new.jpg`, n.shot);
      }
      rows.push(row);
    }
    const mine = rows.filter((r) => r.lesson === l.id);
    const bad = mine.filter((r) => !r.same || r.fresh.length || r.reached !== "true/true");
    console.log(`${bad.length ? (l.quizLook === "play" ? "CHANGED" : "CHECK  ") : "SAME   "} ${l.id.padEnd(32)} ${mine.length} steps${bad.length ? "  " + bad.map((r) => `${r.step}${r.same ? "" : "[words]"}${r.fresh.length ? "[err]" : ""}${r.reached !== "true/true" ? "[reach " + r.reached + "]" : ""}`).join(" ") : ""}`);
  }
}
await Promise.all([worker(), worker(), worker()]);
writeFileSync(`${out}/result.json`, JSON.stringify(rows, null, 1));
const bad = rows.filter((r) => !r.play && (!r.same || r.fresh.length || r.reached !== "true/true"));
console.log(`${lessons.length} lessons, ${rows.length} steps; classic steps to look at: ${bad.length}; new errors anywhere: ${rows.filter((r) => r.fresh.length).length}`);
await browser.close();
