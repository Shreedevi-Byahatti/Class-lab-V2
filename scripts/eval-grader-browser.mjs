#!/usr/bin/env node
/**
 * eval-grader-browser — the comic completion checks against REAL Pillow in REAL
 * Pyodide, through the shipped runPython + gradeSolution, using the lesson's
 * own validator strings and step code straight from hero-comic-studio.json.
 *
 * The node suite (pnpm eval:grader) proves the check logic on synthetic PNGs;
 * this one proves the pipeline: seed strip -> crop -> ImageOps.expand -> paste
 * -> PNG, and load_default(size=N) text on the seed hero, are what the checks
 * expect. One page per scenario: the interpreter's filesystem is never cleared,
 * so a scenario's leftovers would otherwise leak into the next.
 *
 *   PORT=5186 HOST=127.0.0.1 CHROMIUM=<chrome> node scripts/eval-grader-browser.mjs
 */
let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("needs Playwright: pnpm browsers:install"); process.exit(2); }

const PORT = process.env.PORT || "5186";
const HOST = process.env.HOST || "localhost";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT, HOST);
const EXEC = process.env.CHROMIUM || "/opt/pw-browsers/chromium";

const FILL = { "{color}": "#ff8800", "{hero_name}": "Captain Gravity Jr", "{power}": "gravity flips" };
const fill = (code) => Object.entries(FILL).reduce((s, [k, v]) => s.split(k).join(v), code);

// Step-8 variants. `old` is the layout the report called crowded (84/156).
const COVER = {
  starter: null, // the untouched starterCode
  intended: null,
  oldCoords: `from PIL import Image, ImageDraw, ImageFont
cover = Image.open('hero.png').convert('RGB')
draw = ImageDraw.Draw(cover)
label = ImageFont.load_default(size=60); name = ImageFont.load_default(size=92); small = ImageFont.load_default(size=56)
draw.text((40, 40), "THE ORIGIN OF", fill='white', font=label)
draw.text((40, 84), "Captain Gravity Jr", fill='white', font=name)
draw.text((40, 156), "ISSUE #1 - gravity flips", fill='white', font=small)
cover.save('cover_signed.png')`,
  rgbaLoop: `from PIL import Image, ImageDraw, ImageFont
cover = Image.open('hero.png').convert('RGBA')
draw = ImageDraw.Draw(cover)
lines = [(40, "THE ORIGIN OF", 60), (100, "gyp jq Quigley", 92), (220, "ISSUE #1 - jumping", 56)]
for y, words, size in lines:
    draw.text((40, y), words, fill='white', font=ImageFont.load_default(size=size))
cover.save('cover_signed.png')`,
  metrics: `from PIL import Image, ImageDraw, ImageFont
import PIL, json
img = Image.open('hero.png').convert('RGB'); d = ImageDraw.Draw(img)
f = {60: ImageFont.load_default(size=60), 92: ImageFont.load_default(size=92), 56: ImageFont.load_default(size=56)}
print(json.dumps({"pillow": PIL.__version__,
  "label@40": d.textbbox((40, 40), "THE ORIGIN OF", font=f[60]),
  "name@100": d.textbbox((40, 100), "Captain Gravity Jr", font=f[92]),
  "name_desc@100": d.textbbox((40, 100), "gyp jq", font=f[92]),
  "byline@220": d.textbbox((40, 220), "ISSUE #1 - gravity flips", font=f[56]),
  "old_name@84": d.textbbox((40, 84), "Captain Gravity Jr", font=f[92]),
  "old_byline@156": d.textbbox((40, 156), "ISSUE #1 - gravity flips", font=f[56])}))`,
};

// Step-7 variants on top of the real step-5 + step-6 intended code.
const PAGE = {
  starter: null, intended: null,
  loop: `from PIL import Image
panels = [Image.open(f'panel{i}_b.png') for i in range(1, 5)]
pw, ph = panels[0].size
page = Image.new('RGB', (pw * 2, ph * 2), "#ff8800")
spots = [(0, 0), (pw, 0), (0, ph), (pw, ph)]
for panel, spot in zip(panels, spots):
    page.paste(panel, spot)
page.save('comic_page.png')`,
  computed: `from PIL import Image
first = Image.open('panel1_b.png'); w, h = first.size
sheet = Image.new('RGBA', (w * 2, h * 2), "#ff8800")
for i in (3, 2, 1, 0):
    sheet.paste(Image.open(f'panel{i + 1}_b.png'), ((i % 2) * w, (i // 2) * h))
sheet.save('comic_page.png')`,
  swapped: `from PIL import Image
p = [Image.open(f'panel{i}_b.png') for i in range(1, 5)]
pw, ph = p[0].size
page = Image.new('RGB', (pw * 2, ph * 2), "#ff8800")
page.paste(p[0], (0, 0)); page.paste(p[1], (pw, 0)); page.paste(p[3], (0, ph)); page.paste(p[2], (pw, ph))
page.save('comic_page.png')`,
  unsealed: `from PIL import Image
p = [Image.open(f'panel{i}.png') for i in range(1, 5)]
pw, ph = p[0].size
page = Image.new('RGB', (pw * 2, ph * 2), "#ff8800")
page.paste(p[0], (0, 0)); page.paste(p[1], (pw, 0)); page.paste(p[2], (0, ph)); page.paste(p[3], (pw, ph))
page.save('comic_page.png')`,
  noWrite: `print('forgot to save anything')`,
};

const browser = await chromium.launch({ executablePath: EXEC, headless: true });
const errs = [];

async function scenario(fn) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errs.push(e.message.slice(0, 120)));
  await page.goto(`http://${HOST}:${PORT}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1200);
  try { return await page.evaluate(fn.body, fn.arg); }
  finally { await page.close(); }
}

// Runs inside the page. `plan` = { pre: [code...], run: code, rule: the step's validator }
const inPage = async (plan) => {
  const { runPython, gradeSolution } = await import("/src/lib/pyodide.ts");
  const fetchBytes = async (u) => new Uint8Array(await (await fetch(u)).arrayBuffer());
  const inputs = [
    { name: "strip.png", bytes: await fetchBytes("/demo/comic/strip.png") },
    { name: "hero.png", bytes: await fetchBytes("/demo/comic/hero.png") },
  ];
  let first = true;
  for (const code of plan.pre) {
    const r = await runPython(code, first ? inputs : []);
    first = false;
    if (!r.ok) return { setupFailed: (r.stderr || r.traceback || "").slice(-300) };
  }
  const run = await runPython(plan.run, first ? inputs : []);
  if (!run.ok) return { runFailed: (run.stderr || run.traceback || "").slice(-300), stdout: run.stdout };
  const verdict = await gradeSolution(plan.rule, {
    stdout: run.stdout, code: plan.run, files: run.allFiles,
    producedNames: run.newFiles.map((f) => f.name),
  });
  return { verdict, produced: run.newFiles.map((f) => f.name), stdout: run.stdout.slice(0, 400) };
};

// The lesson's own validators and step code, read from the source of truth.
const lesson = JSON.parse(await (await import("node:fs/promises")).readFile(new URL("../client/src/data/projects/hero-comic-studio.json", import.meta.url), "utf8"));
const step = (id) => lesson.tasks.find((t) => t.id === id);
const PRE_PAGE = [fill(step("cut-panels").intendedSolution), fill(step("loop-seal").intendedSolution)];
PAGE.starter = fill(step("assemble-page").starterCode);
PAGE.intended = fill(step("assemble-page").intendedSolution);
COVER.starter = fill(step("sign-cover").starterCode);
COVER.intended = fill(step("sign-cover").intendedSolution);

const CASES = [
  // step 7
  { id: "P1", step: "assemble-page", what: "untouched starter (p1/p2 only) FAILS naming the blank quarters", pre: PRE_PAGE, run: PAGE.starter, expectOk: false, msg: [/bottom-left quarter is still blank/, /bottom-right quarter is still blank/] },
  { id: "P2", step: "assemble-page", what: "intended solution passes", pre: PRE_PAGE, run: PAGE.intended, expectOk: true },
  { id: "P3", step: "assemble-page", what: "zip-loop over a list of panels passes (equivalent solution)", pre: PRE_PAGE, run: PAGE.loop, expectOk: true },
  { id: "P4", step: "assemble-page", what: "computed corners, reverse order, RGBA sheet, renamed variables pass", pre: PRE_PAGE, run: PAGE.computed, expectOk: true },
  { id: "P5", step: "assemble-page", what: "p3/p4 swapped FAILS saying which panel sits where", pre: PRE_PAGE, run: PAGE.swapped, expectOk: false, msg: [/holds panel 4 instead of panel 3/] },
  { id: "P6", step: "assemble-page", what: "page built from UNSEALED panels FAILS on geometry", pre: PRE_PAGE, run: PAGE.unsealed, expectOk: false, msg: [/1024×1024/, /1120×1120/] },
  { id: "P7", step: "assemble-page", what: "stale correct page + a run that writes nothing FAILS", pre: [...PRE_PAGE, PAGE.intended], run: PAGE.noWrite, expectOk: false, msg: [/wasn't written by this Run/] },
  { id: "P8", step: "assemble-page", what: "stale correct page, then the half-empty starter rerun FAILS (rewritten bytes graded)", pre: [...PRE_PAGE, PAGE.intended], run: PAGE.starter, expectOk: false, msg: [/still blank/] },
  // step 8
  { id: "C1", step: "sign-cover", what: "untouched starter (label only) FAILS: 1 line", pre: [], run: COVER.starter, expectOk: false, msg: [/has 1 line of text/] },
  { id: "C2", step: "sign-cover", what: "intended solution at the new coordinates (40/100/220) passes", pre: [], run: COVER.intended, expectOk: true },
  { id: "C3", step: "sign-cover", what: "the OLD crowded layout (84/156) FAILS as overlapping lines", pre: [], run: COVER.oldCoords, expectOk: false, msg: [/count as one/] },
  { id: "C4", step: "sign-cover", what: "RGBA cover, loop-drawn lines, descender-heavy name passes", pre: [], run: COVER.rgbaLoop, expectOk: true },
];

const results = [];
for (const c of CASES) {
  const r = await scenario({ body: inPage, arg: { pre: c.pre, run: c.run, rule: step(c.step).validator } });
  results.push({ c, r });
}
// Font metrics in the real interpreter (evidence for the spacing change).
const metrics = await scenario({ body: inPage, arg: { pre: [], run: COVER.metrics, rule: "stdout_contains_all:pillow" } });
await browser.close();

let fails = 0;
console.log("\ncomic grader — real Pillow in real Pyodide, the lesson's own validators\n");
for (const { c, r } of results) {
  let ok = false, detail = "";
  if (r.setupFailed) detail = `SETUP FAILED ${r.setupFailed}`;
  else if (r.runFailed) detail = `RUN FAILED ${r.runFailed}`;
  else {
    ok = r.verdict.ok === c.expectOk && (!c.msg || c.msg.every((re) => re.test(r.verdict.message ?? "")));
    detail = r.verdict.ok ? `ok · produced ${JSON.stringify(r.produced)}` : r.verdict.message;
  }
  if (!ok) fails++;
  console.log(`  ${(ok ? "pass" : "FAIL").padEnd(4)} ${c.id.padEnd(3)} ${c.what}`);
  console.log(`       ${detail}`);
}
console.log(`\n  font metrics (Pyodide): ${metrics.stdout ? metrics.stdout.trim() : JSON.stringify(metrics)}`);
if (errs.length) console.log("\n  page errors:", errs.slice(0, 3));
console.log(`\n  ${fails} of ${CASES.length} cases fail\n`);
if (fails > 0) { console.error("GRADER-BROWSER FAILED"); process.exit(1); }
console.log("ALL GRADER-BROWSER CASES PASS");
