#!/usr/bin/env node
/**
 * agent-playtest — plays every Build an AI Agent lesson in the REAL workspace,
 * like a student, and asserts what they would SEE.
 *
 * Not a harness page and not a unit test: it opens /projects/<id>, dismisses the
 * intro overlay, walks every step in order, types each code step's solution into
 * the real CodeMirror editor, presses the real Run button, and checks the step
 * actually completes. eval-agent proves the GRADER; this proves the LESSON is
 * playable, which is a different question and the one that has bitten this repo
 * before (four Grades 3-5 steps shipped that no input could complete).
 *
 *   node .env.local  ->  VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (dummy is fine)
 *   cd client && npx vite --port 5191 --strictPort
 *   node scripts/agent-playtest.mjs [--only agent-l3-prompt-is-code]
 */
import { chromium } from "playwright";
import { readFile, readdir } from "node:fs/promises";

const PORT = process.env.PORT || "5191";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);
const DIR = new URL("../client/src/data/projects/", import.meta.url);

/* The harness assumes every lesson opens UNPLAYED. It does, as long as the API
 * has no CLASSLAB_BYPASS_USER_ID: without an identity /api/state 401s, nothing
 * is saved, and each context starts clean. Point it at a real account and the
 * workspace hydrates that account's saved progress instead — a finished lesson
 * then re-opens on its LAST step and every step assertion fails at once, which
 * reads like fourteen broken steps rather than one wrong env var. Say so. */
try {
  const r = await fetch(`http://localhost:${PORT}/api/state`, { headers: { "X-Classlab-Bypass": "1" } });
  if (r.ok) {
    const { projectStates = [] } = await r.json();
    const saved = projectStates.filter((s) => /^(?:agent|m8)-l\d/.test(s.project_id ?? ""));
    if (saved.length) {
      console.log(
        `\n!!  The API is authenticated and already holds saved progress for ${saved.length} agent lesson(s):\n` +
        `!!  ${saved.map((s) => s.project_id).join(", ")}\n` +
        `!!  Those lessons will RESUME instead of starting clean and their step checks will fail.\n` +
        `!!  Restart the API without CLASSLAB_BYPASS_USER_ID to play them from the top.\n`,
      );
    }
  }
} catch { /* no API at all is the normal, expected case */ }

const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
const SHOTS = process.env.SHOTS;

let fails = 0;
const check = (name, ok, detail = "") => {
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) fails++;
};

const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });

/* ── phase 0: the JOURNEY, before any lesson ─────────────────────────────────
 * Every track of this module's QA deep-linked to /projects/<id>, so the path a
 * person actually takes — projects list, module card, module page, Play — was
 * never loaded once. Two bugs shipped to staging in that gap: the module page
 * redirected to /projects because ModulePage held a hand-written map of
 * manifests, and lesson 5's name in the module manifest was the one it had
 * before it was rewritten. Both are invisible from inside a lesson.
 *
 * So the harness now enters the way a teacher does, and "ALL PLAYED" means the
 * lessons were reached, not just opened by URL. */
{
  const modPath = new URL("../client/src/data/modules/build-an-ai-agent.json", import.meta.url);
  const mod = JSON.parse(await readFile(modPath, "utf8"));
  console.log(`\n=== the journey in ===`);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await ctx.newPage();
  const jErrors = [];
  page.on("pageerror", (e) => { if (!/supabaseUrl/i.test(e.message)) jErrors.push(e.message.slice(0, 90)); });

  await page.goto(`http://localhost:${PORT}/projects?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(5000);
  check("the projects page lists the module", (await page.locator("body").innerText()).includes(mod.title));

  const card = page.locator("a,button").filter({ hasText: mod.title }).first();
  check("the module card is clickable", (await card.count()) > 0);
  if (await card.count()) { await card.click({ force: true }); await page.waitForTimeout(4000); }
  check(`it reaches /modules/${mod.id}`, page.url().includes(`/modules/${mod.id}`), page.url());

  const modBody = await page.locator("body").innerText();
  for (const l of mod.lessons) {
    if (!l.projectId) continue;
    check(`lesson ${l.n} is advertised as "${l.title}"`, modBody.includes(l.title));
  }
  const first = mod.lessons.find((l) => l.projectId);
  const play = page.locator("a,button").filter({ hasText: /Play/ }).first();
  if (await play.count()) { await play.click({ force: true }); await page.waitForTimeout(4500); }
  check(`Play opens ${first.projectId}`, page.url().includes(`/projects/${first.projectId}`), page.url());
  check("no page errors on the way in", jErrors.length === 0, jErrors.slice(0, 2).join(" | "));
  await ctx.close();
}
// One report is enough to prove the path; ten would just be noise in the table.
let reportSent = false;
const files = (await readdir(DIR)).filter((f) => /^(?:agent|m8)-l\d.*\.json$/.test(f)).sort(
  // module first, then lesson number inside it
  (a, b) => a.slice(0, 2).localeCompare(b.slice(0, 2)) || (+a.match(/l(\d+)/)[1]) - (+b.match(/l(\d+)/)[1]),
);

for (const f of files) {
  const lesson = JSON.parse(await readFile(new URL(f, DIR), "utf8"));
  if (only && lesson.id !== only) continue;
  console.log(`\n=== ${lesson.id} · ${lesson.title} ===`);

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message.slice(0, 160)));

  await page.goto(`http://localhost:${PORT}/projects/${lesson.id}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1500);
  // A reload happens when ?bypass=on persists the flag; wait for the real thing.
  await page.getByText(lesson.title.replace(/\s*\p{Extended_Pictographic}.*$/u, "").trim()).first()
    .waitFor({ timeout: 30000 }).catch(() => {});

  // THE LEDGER. This lesson may expect a file an EARLIER lesson's program
  // wrote; the app stages those from storage at run time (carryFiles), which
  // needs an authenticated session and a previous save, and this harness has
  // neither. So seed the same file straight into the page's Pyodide FS — the
  // singleton the Run button will use — by running the producing lesson's own
  // solution. Without it lesson 10 opens a card that was never written and
  // fails a step that is fine in a classroom.
  // Transitive: module 8's chain is lesson 3 -> lesson 9 -> lesson 10, so
  // seeding only the direct source would run lesson 9 without ITS input.
  const seedCarry = async (les, seen = new Set()) => {
    for (const c of les.carryFiles ?? []) {
      let src = null;
      try { src = JSON.parse(await readFile(new URL(`${c.from}.json`, DIR), "utf8")); } catch { /* reported */ }
      const producer = src && (src.tasks ?? []).find((t) => t.intendedSolution?.includes(c.file))?.intendedSolution;
      check(`carries ${c.file} from ${c.from}`, !!producer, producer ? "" : "no step there writes it");
      if (!producer) continue;
      if (!seen.has(c.from)) { seen.add(c.from); await seedCarry(src, seen); }
      await page.evaluate(async (code) => {
        const { getPyodide, runPython } = await import("/src/lib/pyodide.ts");
        await getPyodide();
        await runPython(code);
      }, producer);
    }
  };
  await seedCarry(lesson);

  // The intro overlay is what a student meets first.
  // Scope to the overlay. A page-wide lookup matched the rail's "I understand,
  // let's go" button sitting BEHIND the overlay, so the click was intercepted
  // and every later step timed out on an overlay that never closed.
  const intro = page.locator("div.fixed.inset-0").first();
  if (await intro.count()) {
    const start = intro.getByRole("button").last();
    check("intro overlay has a way in", await start.count() > 0);
    if (await start.count()) await start.click();
    await page.waitForTimeout(1500);
    check("intro overlay closes", (await page.locator("div.fixed.inset-0").count()) === 0);
  }

  // Report-a-problem is teacher/admin only (lib/roles.ts), so it must be there
  // for the session this runs as.
  const reportBtn = page.locator('button[aria-label="Report a problem"]');
  check("Report a problem is reachable from the lesson", (await reportBtn.count()) > 0);

  // Walk the lesson SEQUENTIALLY, the way a student does: each step is reached
  // by finishing the one before it. The steps rail is a collapsed accordion and
  // the editor only exists while a code step is current, so there is no way to
  // jump around, and a test that jumped would not be testing the real path.
  /** The rail renders the step's primary CTA prefixed with a sparkle, and the
   *  centre panel carries a plain-text twin of the same label. Only the rail one
   *  advances the step, so prefer it; clicking the twin looked like a working
   *  button that silently did nothing. */
  const clickByText = async (needle, exact = false) => {
    const n = await page.locator("button").evaluateAll((bs, { needle, exact }) => {
      const norm = (x) => (x.innerText || "").replace(/\s+/g, " ").trim();
      const match = (x) => (exact ? norm(x) === needle : norm(x).includes(needle));
      const starred = bs.findIndex((x) => match(x) && norm(x).startsWith("✨"));
      return starred >= 0 ? starred : bs.findIndex(match);
    }, { needle, exact });
    if (n < 0) return false;
    await page.locator("button").nth(n).click({ force: true }).catch(() => {});
    return true;
  };
  /** The rail has two layouts. Without `outputInRail` it heads the panel
   *  "THIS STEP"; with it (which every agent lesson now sets, so the child can
   *  actually SEE what their code printed) it heads "Step N of M" and the title
   *  is the next line. Reading only the first form reported all 39 steps as
   *  failures the moment the lessons gained an output panel. */
  const currentStep = async () => {
    const t = await page.locator("aside").last().innerText().catch(() => "");
    const m = t.match(/Step\s+\d+\s+of\s+\d+\s*\n([^\n]+)/) || t.match(/THIS STEP\s*\n([^\n]+)/);
    if (m) return m[1].trim();
    const b = await page.locator("body").innerText();
    const m2 = b.match(/Step\s+\d+\s+of\s+\d+\s*\n([^\n]+)/) || b.match(/THIS STEP\s*\n([^\n]+)/);
    return (m2 ? m2[1] : "").trim();
  };
  /** Completion read from the STORE, not the screen. The console drawer is not
   *  rendered on these lessons, so "Step complete" never appears in the DOM and
   *  a text probe reports every passing step as a failure. completedTaskIds is
   *  what the product itself treats as done. */
  const completed = async () => page.evaluate((id) => {
    try {
      const s = JSON.parse(localStorage.getItem("class-lab-v1") || "{}");
      return s?.state?.projects?.[id]?.completedTaskIds ?? [];
    } catch { return []; }
  }, lesson.id);

  for (const [i, task] of lesson.tasks.entries()) {
    const label = `step ${i + 1} ${task.id}`;
    const heading = task.title.replace(/\s*\p{Extended_Pictographic}.*$/u, "").trim();

    const cur = await currentStep();
    check(`${label}: is the current step`, cur.startsWith(heading.slice(0, 16)), `rail says "${cur}"`);

    const body = await page.locator("body").innerText();
    check(`${label}: its teaching text is on screen`, body.includes(heading.slice(0, 16)));

    if (!task.starterCode) {
      const ctaLabel = (task.cta?.label ?? "Continue").replace(/\s*→\s*$/, "");
      // A GATED quick check (lesson.quickCheck "gate", schema.ts) must hold the
      // way forward until it is answered, and then let go. Played like a child:
      // prove the lock, answer the question, prove the unlock.
      if (lesson.quickCheck === "gate" && task.theory?.check) {
        const lock = page.locator("aside").last().getByRole("button", { name: /Answer the quick check first/ }).first();
        check(`${label}: its quick check locks the way forward`, (await lock.count()) > 0 && (await lock.isDisabled()));
        const right = task.theory.check.options.find((o) => o.correct)?.label ?? "";
        await page.getByText(right, { exact: true }).first().click({ force: true }).catch(() => {});
        await page.waitForTimeout(300);
        const submit = page.getByRole("button", { name: /^(Check|Submit|Lock it in|Check answer)/i }).first();
        if (await submit.count()) await submit.click({ force: true }).catch(() => {});
        await page.waitForTimeout(900);
        check(`${label}: answering it unlocks the way forward`, (await lock.count()) === 0);
      }
      const clicked = await clickByText(ctaLabel);
      check(`${label}: has a way forward ("${ctaLabel}")`, clicked);
      // Poll: a step that follows a code step can still be settling when the
      // click lands, and a single fixed wait reported a working button as broken.
      let marked = false;
      for (let k = 0; k < 12; k++) {
        await page.waitForTimeout(700);
        if ((await completed()).includes(task.id)) { marked = true; break; }
        if (k === 5) await clickByText(ctaLabel);   // one retry, then give up
      }
      check(`${label}: marks itself done`, marked);
      continue;
    }

    // A code step does not open its own editor; the student clicks the step's
    // CTA. That button names the file, so this also proves the label points at
    // a file that exists.
    const openLabel = (task.cta?.label ?? `Open ${task.id}.py`).replace(/\s*→\s*$/, "");
    const opened = await clickByText(openLabel);
    check(`${label}: its "${openLabel}" button exists`, opened);

    // WAIT FOR the editor, do not sleep at it. CodeMirror is a lazily-loaded
    // chunk (CodeEditorPane.tsx), so how long it takes to appear depends on
    // what else the page is fetching — and a fixed 1.5s reported a perfectly
    // working editor as broken whenever the machine was busy. It surfaced as
    // one failed lesson in a ten-lesson run that passed on its own, which is
    // the most expensive kind of red: it looks like a content bug.
    const editor = page.locator(".cm-content").first();
    const hasEditor = await editor.waitFor({ state: "visible", timeout: 20000 })
      .then(() => true).catch(() => false);
    check(`${label}: the editor opens`, hasEditor);
    if (!hasEditor) continue;

    await editor.click();
    await page.keyboard.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
    // insertText, not type(): CodeMirror auto-indent mangles Python blocks.
    await page.keyboard.insertText(task.intendedSolution);
    await page.waitForTimeout(500);

    // WAIT FOR Run, the same way we wait for the editor. The button belongs to
    // the editor pane, which is a lazily-loaded chunk, so on a busy machine the
    // click can land before it exists — it surfaced as "Run button present"
    // failing on a step that plays perfectly by hand, which reads like a broken
    // lesson and is not one.
    let clickedRun = false;
    for (let k = 0; k < 20 && !clickedRun; k++) {
      clickedRun = await clickByText("Run", true);
      if (!clickedRun) await page.waitForTimeout(500);
    }
    check(`${label}: Run button present`, clickedRun);

    let done = false;
    for (let t = 0; t < 75; t++) {
      await page.waitForTimeout(1000);
      if ((await completed()).includes(task.id)) { done = true; break; }
    }
    check(`${label}: the solution COMPLETES the step`, done);

    // File one report from a solved code step, so it carries code the child
    // actually typed. Assert the RESPONSE, not the confirmation: submit is
    // fire-and-forget, so the modal says "Thanks, sent!" even when the POST
    // failed, and the happy message on its own proves nothing.
    if (!reportSent && done) {
      reportSent = true;
      let status = 0;
      page.on("response", (r) => { if (r.url().includes("/api/report")) status = r.status(); });
      await page.locator('button[aria-label="Report a problem"]').click({ force: true });
      await page.waitForTimeout(800);
      const area = page.locator("button").filter({ hasText: "Lesson text" }).first();
      check(`${label}: the report modal offers an area to pick`, (await area.count()) > 0);
      if (await area.count()) {
        await area.click();
        await page.waitForTimeout(300);
        await page.locator("button").filter({ hasText: "Send report" }).first().click({ force: true });
        for (let k = 0; k < 12 && !status; k++) await page.waitForTimeout(500);
        check(`${label}: the report reaches the API`, status === 200, `POST /api/report -> ${status || "no request"}`);
        check(`${label}: and the modal confirms it`, (await page.locator("body").innerText()).includes("Thanks, sent!"));
        await page.keyboard.press("Escape");
        await page.waitForTimeout(400);
      }
    }

    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${lesson.id}-${task.id}.png` });

    // Advance past a finished code step.
    await clickByText("Next");
    await page.waitForTimeout(1200);
  }

  const realErrors = pageErrors.filter((e) => !/supabaseUrl/i.test(e));
  check("no page errors", realErrors.length === 0, realErrors.slice(0, 2).join(" | "));

  /* ── phase 2: the way OUT ────────────────────────────────────────────────
   * A lesson does not end on its last step. The work is supposed to land in
   * the portfolio, and a teacher who hits a problem reaches for Report. Like
   * the journey in, neither surface was opened once while this module was
   * built, so neither was known to work for it. Both are checked here, in the
   * context that just finished the lesson, so they cost no extra playthrough. */
  const shipped = await page.evaluate((id) => {
    try {
      const s = JSON.parse(localStorage.getItem("class-lab-v1") || "{}");
      return s?.state?.projects?.[id]?.completedAt ?? null;
    } catch { return null; }
  }, lesson.id);
  check("finishing the last step SHIPS the lesson", !!shipped);

  // The portfolio is where the finished lesson is supposed to appear.
  await page.goto(`http://localhost:${PORT}/portfolio`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2500);
  const card = page.locator(`a[href="/projects/${lesson.id}"]`).first();
  check("the portfolio has a card for the lesson", (await card.count()) > 0);
  if (await card.count()) {
    // innerText applies text-transform, so the status reads COMPLETED here.
    const txt = (await card.innerText()).replace(/\s+/g, " ").trim();
    const plain = lesson.title.replace(/\s*\p{Extended_Pictographic}.*$/u, "").trim();
    check("the card names the lesson, not its id", new RegExp(plain.slice(0, 18).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(txt), txt.slice(0, 90));
    check("the card says the lesson is shipped", /completed/i.test(txt) && /shipped/i.test(txt), txt.slice(0, 90));
  }

  await ctx.close();
}

await browser.close();
console.log(`\n${fails === 0 ? "ALL PLAYED" : `${fails} FAILURE(S)`}`);
process.exit(fails ? 1 : 0);
