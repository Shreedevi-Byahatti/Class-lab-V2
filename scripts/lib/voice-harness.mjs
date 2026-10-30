// Shared Playwright helpers for the Module 8 lesson playtests (L2 onward).
// Lifted from scripts/voice-playtest.mjs (L1, reviewed), which keeps its own
// copy unchanged. Same discipline: explicit waits, the live store confirms the
// open step, every check is logged PASS/FAIL, screenshots numbered per viewport.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function makeChecker() {
  let fails = 0;
  const log = [];
  const check = (name, got, want) => {
    const ok = JSON.stringify(got) === JSON.stringify(want);
    if (!ok) fails++;
    const line = `${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`;
    log.push(line); console.log(line);
  };
  return { check, log, fails: () => fails, write: (out) => writeFileSync(join(out, "playtest.log"), log.join("\n") + "\n") };
}

/** Fresh staging students for this run (plaintext tokens: keep out of shared evidence). */
export function freshStudents(root, file, count) {
  const mk = spawnSync("node", [join(root, "scripts/buddy-sql/staging-preview-student.mjs"), file, String(count)], { encoding: "utf8" });
  if (mk.status !== 0) throw new Error(mk.stderr);
  return JSON.parse(readFileSync(file, "utf8")).students;
}

export async function session(page, origin, token) {
  // A refused sign-in shows the link-error card and never navigates. On
  // 2026-10-15 that was the hello rate limit (120/IP/hour), which repeated
  // runs from one machine reach: say so instead of a bare 30s timeout.
  await page.goto(`${origin}/play/${token}`, { waitUntil: "domcontentloaded" });
  const refused = page.getByText(/This link doesn't work anymore/);
  await Promise.race([
    page.waitForURL((u) => !u.pathname.startsWith("/play/"), { timeout: 30000 }),
    refused.waitFor({ timeout: 30000 }).then(() => { throw new Error("sign-in refused: /api/play/hello failed (often the 120/IP/hour limit; restart the local api with PLAY_HELLO_PER_IP_PER_HOUR raised)"); }),
  ]);
  await page.waitForTimeout(800);
}
export async function openLesson(page, origin, lessonId) {
  await page.goto(`${origin}/projects/${lessonId}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.locator('[data-testid="simulation-preview-banner"]').waitFor({ state: "attached", timeout: 30000 });
  await page.getByRole("button", { name: /Begin the story/ }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
}
/** A recap that reads the buddy says "Reading your buddy…" until it has; wait
 *  for that before reading its text (the L2 replay raced it, 2026-10-15). */
export const settled = (page) => page.waitForFunction(() => !(document.querySelector("main")?.textContent ?? "").includes("Reading your buddy"), null, { timeout: 15000 }).catch(() => {});
export async function dismissStory(page) {
  const skip = page.getByText(/skip story/i).first();
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator("div.fixed.inset-0.z-\\[150\\]").first().waitFor({ state: "detached", timeout: 10000 }).catch(() => {});
}
/** SVG text past its own viewBox, measured with getBBox ([] = all fits). */
export async function svgOverflowIn(page) {
  return page.locator("main").first().evaluate((root) => {
    const bad = [];
    for (const svg of root.querySelectorAll("svg[viewBox]")) {
      const [, , vw] = svg.getAttribute("viewBox").split(/\s+/).map(Number);
      for (const t of svg.querySelectorAll("text")) {
        // on-screen box scaled to the viewBox: getBBox() ignores a parent transform
        const sr = svg.getBoundingClientRect(), tr = t.getBoundingClientRect(), k = vw / sr.width;
        const b = { x: (tr.left - sr.left) * k, width: tr.width * k };
        if (b.width && (b.x < -1 || b.x + b.width > vw + 1)) bad.push(`${(t.textContent ?? "").slice(0, 40)} (${Math.round(b.x)}..${Math.round(b.x + b.width)} of ${vw})`);
      }
    }
    return bad;
  });
}

/** Per-viewport helpers bound to one page. */
export function bind({ page, vp, touch, out, lessonId, lesson, check }) {
  let n = 0;
  const shot = async (name) => { n++; await page.waitForTimeout(300); await page.screenshot({ path: join(out, `${vp}-${String(n).padStart(2, "0")}-${name}.png`) }); };
  const tap = async (loc) => { if (touch) await loc.tap({ timeout: 8000 }); else await loc.click({ timeout: 8000 }); await page.waitForTimeout(350); };
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const main = page.locator("main").first();
  const currentTask = () => page.evaluate(async (lid) => {
    // Vite serves a module that was hot-updated as /src/store.ts?t=<stamp>; an
    // unversioned import would be a SECOND store (the step never seems to move).
    const url = performance.getEntriesByType("resource").map((e) => new URL(e.name).pathname + new URL(e.name).search).find((n) => /^\/src\/store\.ts(\?|$)/.test(n)) ?? "/src/store.ts";
    const { useStore } = await import(/* @vite-ignore */ url);
    return useStore.getState().projects?.[lid]?.currentTaskId ?? null;
  }, lessonId);
  const step = async (id) => {
    for (let i = 0; i < 6; i++) {
      await page.evaluate((x) => window.__selectTask(x), id);
      await page.waitForTimeout(250);
      if ((await currentTask()) !== id) continue;
      await page.waitForTimeout(500);
      if ((await currentTask()) === id) return;
    }
    await shot(`STOPPED-step-${id}`);
    throw new Error(`could not open step ${id} (current: ${await currentTask()})`);
  };
  const afterReload = async () => {
    await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
    await tid("simulation-preview-banner").waitFor({ state: "attached", timeout: 30000 });
    await page.waitForTimeout(400);
  };
  const concepts = async () => {
    const tab = page.getByText("LabConcepts", { exact: true }).first();
    if (await tab.count()) await tap(tab);
  };
  const board = async (id) => {
    await step(id);
    // the story overlay can mount late (seen once in L3 run 3, after a lesson
    // switch); clear it before tapping through to the board
    await dismissStory(page);
    const train = page.getByRole("button", { name: /Train time/ }).first();
    if (await train.count()) await tap(train);
    await tid("buddy-stage").waitFor({ state: "visible", timeout: 10000 });
  };
  const nextBtn = () => main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
  /** Every beat of a teaching step; checks each picture fits its canvas. */
  const beatsThrough = async (id) => {
    const want = lesson.tasks.find((x) => x.id === id).theory.beats.length;
    let seen = 1;
    await page.waitForTimeout(900);
    await shot(`${id}-b1`);
    check(`${vp} ${id} beat 1 · its picture fits its canvas`, await svgOverflowIn(page), []);
    for (; seen < want; seen++) {
      const next = nextBtn();
      if (!(await next.count()) || !(await next.isEnabled())) break;
      await tap(next);
      await page.waitForTimeout(900);
      await shot(`${id}-b${seen + 1}`);
      check(`${vp} ${id} beat ${seen + 1} · its picture fits its canvas`, await svgOverflowIn(page), []);
    }
    check(`${vp} ${id} · every beat shown (${want})`, seen, want);
  };
  const quiz = async (id) => {
    await step(id);
    await concepts();
    const t = lesson.tasks.find((x) => x.id === id);
    let q = 0;
    for (const b of t.theory.beats.filter((x) => x.type === "question")) {
      q++;
      const wrong = b.options.find((o) => !o.correct), right = b.options.find((o) => o.correct);
      await page.getByRole("button", { name: wrong.label, exact: true }).first().waitFor({ state: "visible", timeout: 15000 })
        .catch(async (e) => { await shot(`STOPPED-${id}-q${q}`); throw e; });
      await tap(page.getByRole("button", { name: wrong.label, exact: true }).first());
      check(`${vp} ${id} Q${q} · a wrong pick shows its own feedback`, (await main.innerText()).includes(wrong.feedback.slice(0, 40)), true);
      if (q === 1) await shot(`${id}-q1-wrong`);
      await tap(page.getByRole("button", { name: right.label, exact: true }).first());
      check(`${vp} ${id} Q${q} · the key is accepted`, (await main.innerText()).includes(right.feedback.slice(0, 40)), true);
      const nq = page.getByRole("button", { name: /Next question/ }).first();
      if (await nq.count()) await tap(nq);
    }
  };
  const progress = () => page.evaluate((id) => {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("class-lab-v1"));
    const st = keys.map((k) => { try { return JSON.parse(localStorage.getItem(k) || "{}").state; } catch { return null; } }).find((s) => s?.projects?.[id]) ?? {};
    const p = st.projects?.[id] ?? {};
    return { xp: st.profile?.xp ?? 0, done: p.completedTaskIds ?? [], won: p.wonTaskIds ?? [], concepts: Object.keys(st.profile?.concepts ?? {}).length, completedAt: p.completedAt ?? null };
  }, lessonId);
  /** The story slides: each picture must load. */
  const story = async () => {
    const begin = page.getByRole("button", { name: /Begin the story/ });
    if (!(await begin.count())) return;
    await shot("intro");
    await tap(begin);
    for (let i = 0; i < 6; i++) { // L6 has 5 story slides
      const o = page.locator("div.fixed.inset-0.z-\\[150\\]").first();
      if (!(await o.count())) break;
      await o.locator("img").first().waitFor({ state: "attached", timeout: 10000 }).catch(() => {});
      await o.locator("img").first().evaluate((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; }))).catch(() => {});
      const broken = await o.locator("img").evaluateAll((xs) => xs.filter((x) => !x.naturalWidth).length);
      check(`${vp} story slide ${i + 1} · its picture loads`, broken, 0);
      await shot(`story-${i + 1}`);
      await tap(o.locator("button").filter({ hasNotText: /skip|jump/i }).last());
      await page.waitForTimeout(500);
    }
    await dismissStory(page);
  };
  return { shot, tap, tid, main, step, afterReload, concepts, board, beatsThrough, quiz, progress, story, settle: () => settled(page) };
}
