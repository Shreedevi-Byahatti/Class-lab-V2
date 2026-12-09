// node --test tools/studio-mcp/test.mjs   (writes only into a temp folder)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

process.env.STUDIO_MODULES_DIR = mkdtempSync(join(tmpdir(), "studio-test-"));
const { lessonNumber, lessonKey, inside, checkModuleId, ROOT, moduleDir } = await import("./lib/paths.mjs");
const { effectiveModule, lessonContract, bandOf, loadAddendum } = await import("./lib/curriculum.mjs");
const { validateSlide, writeSlide, writeSlides, removeSlide, setDeck, checkDeck } = await import("./lib/deck.mjs");
const { recordCritique, readyForReview, approvePass, lessonState, setLessonState } = await import("./lib/review.mjs");

const slide = (id, body = "<h2 style=\"font-size:80px\">Hello</h2>", kind = "cover", notes = "KEY: one thing.") =>
  `<section id="${id}" data-kind="${kind}" style="position:absolute;inset:0;background:#FFF8EC">${body}<div style="width:200px;height:200px;border-radius:100px;background:#F2A541"></div><svg width="10" height="10"></svg><aside>${notes}</aside></section>`;
const TEACH = `<h2 style="font-size:80px">This machine learned from examples</h2><p style="font-size:44px">An <b>example</b> is a drawing with its right name.</p><p style="font-size:44px">We showed it 3 circles named <b>Go</b>.</p><p style="font-size:44px">We showed it 3 triangles named <b>Stop</b>.</p><p style="font-size:44px">Nobody wrote it a rule. It learned from the examples.</p>`;

test("lesson ids: both numbering styles, one folder name", () => {
  for (const x of ["AI02-N03", "N03", "n3", "PY01-L03", "L3", 3, "03"]) assert.equal(lessonNumber(x), 3);
  assert.equal(lessonKey("AI02-N11"), "11");
  assert.throws(() => lessonNumber("AI02-N21"));
  assert.throws(() => lessonNumber("intro"));
});

test("paths never leave their folder; module ids are checked", () => {
  assert.throws(() => inside("/a/b", "../c"), /outside/);
  assert.throws(() => inside("/a/b", "/etc/passwd"), /outside/);
  assert.equal(inside("/a/b", "c/d.html"), "/a/b/c/d.html");
  assert.throws(() => checkModuleId("../AI02"));
  assert.throws(() => moduleDir("ai02"));
});

test("AI02 contract: 11 lessons, the addendum applied once", () => {
  const m = effectiveModule("AI02");
  assert.equal(m.lessons.length, 11);
  const s05 = m.skills.find((s) => s["Skill ID"] === "AI02-S05");
  assert.equal(s05.version, "v3", "entry 6 (S05.v3) supersedes entry 1 (S05.v2)");
  assert.match(s05.original["Observable definition"], /squashed/, "the original stays the CSV text, not entry 1's");
  assert.doesNotMatch(JSON.stringify(lessonContract("AI02", 8).lesson), /squashed/);
  const versioned = m.skills.filter((s) => s.version).length;
  assert.equal(effectiveModule("AI02").skills.filter((s) => s.version).length, versioned, "a second read must not patch twice");
});

test("PY01 (Grades 3-5) reads too, with L-numbered lessons", () => {
  assert.equal(bandOf("PY01"), "JC");
  const c = lessonContract("PY01", "PY01-L02");
  assert.equal(c.lesson["Lesson ID"], "PY01-L02");
  assert.match(c.before, /PY01-L01/);
});

test("every addendum.json entry is logged in ADDENDUM.md", () => {
  const md = readFileSync(join(ROOT, "docs/curriculum-v2/ADDENDUM.md"), "utf8");
  for (const e of loadAddendum()) {
    assert.match(md, new RegExp(`\\| ${e.id} \\| ${e.date} \\|`), `entry ${e.id} missing from ADDENDUM.md`);
    for (const id of Object.keys(e.skills ?? {})) assert.ok(md.includes(id), `${id} not named in ADDENDUM.md`);
  }
});

test("a teaching slide that carries the teaching passes; the old thin style is refused", () => {
  assert.deepEqual(validateSlide("learned", slide("learned", TEACH, "teach", "KEY: It learned from examples.\nASK: Who wrote its rule? (Nobody.)")).errors, []);
  // The benchmark's style: a thin slide, the teaching in long SAY notes.
  const old = readFileSync(join(ROOT, "docs/ai-studio/g1-2/teach-the-machine-decks/lesson-01/project/slides/ai-learns.html"), "utf8");
  const e = validateSlide("ai-learns", old).errors.join("\n");
  for (const why of ["data-kind", "no SAY lines"]) assert.ok(e.includes(why), `expected "${why}" in:\n${e}`);
  const thin = validateSlide("t", slide("t", "<h2 style=\"font-size:80px\">An AI learns</h2>", "teach")).errors.join("\n");
  for (const why of ["too thin", "bolds every key term"]) assert.ok(thin.includes(why), `expected "${why}" in:\n${thin}`);
  const long = validateSlide("t", slide("t", TEACH, "teach", "KEY: x.\n" + "DO: point. ".repeat(80))).errors.join("\n");
  assert.match(long, /limit is 700/);
});

test("a bad slide gets every reason", () => {
  assert.ok(validateSlide("x", slide("y")).errors.some((m) => m.includes("does not match")));
  const bad = `<p>x</p><section id="y" class="c" style="margin:4px"><p style="font-size:18px">The model learned from data — see</p><svg><text>a</text></svg><x-icon name="Rocket"></x-icon><img src="https://e.com/a.png"><aside>notes</aside></section>`;
  const e = validateSlide("x", bad).errors.join("\n");
  for (const why of ["start with <section", "class=", "margin", "em dash", "under 24px", "banned word on the slide: model", "banned word on the slide: data", "KEY:", "<text>", "Rocket", "only /_blob/"]) assert.ok(e.includes(why), `expected "${why}" in:\n${e}`);
});

test("banned words depend on the band: Grades 3-5 may say data", () => {
  const s = slide("d", "<p style=\"font-size:40px\">Your data is safe</p>");
  assert.ok(validateSlide("d", s, { band: "LC" }).errors.some((x) => x.includes("data")));
  assert.deepEqual(validateSlide("d", s, { band: "JC" }).errors, []);
});

test("deck: write, order, check, remove", () => {
  assert.equal(writeSlide("ZZ99", 1, "cover", slide("cover")).written, true);
  assert.equal(writeSlide("ZZ99", 1, "today", slide("today")).written, true);
  assert.equal(writeSlide("ZZ99", 1, "bad", "<section id=\"bad\"></section>").written, false);
  assert.equal(existsSync(join(moduleDir("ZZ99"), "decks/01/project/slides/bad.html")), false);
  setDeck("ZZ99", 1, "Test", ["cover", "today", "missing"]);
  const c = checkDeck("ZZ99", 1);
  assert.equal(c.ok, false);
  assert.ok(c.errors.some((x) => x.includes("missing")));
  setDeck("ZZ99", 1, "Test", ["cover", "today"]);
  assert.equal(checkDeck("ZZ99", 1).ok, true);
  assert.equal(removeSlide("ZZ99", 1, "today").removed, true);
  assert.equal(checkDeck("ZZ99", 1).ok, false);
  assert.throws(() => removeSlide("ZZ99", 1, "../../x"));
  const batch = writeSlides("ZZ99", 3, [{ id: "cover", html: slide("cover") }, { id: "learned", html: slide("learned", TEACH, "teach") }, { id: "thin", html: slide("thin", "<h2 style=\"font-size:80px\">x</h2>", "teach") }]);
  assert.deepEqual(batch.written, ["cover", "learned"]);
  assert.equal(batch.refused[0].id, "thin");
});

test("review gate: findings block until a re-check resolves them; a merge approves the pass", () => {
  assert.equal(readyForReview("ZZ99", 2).ready, false);
  const r1 = recordCritique("ZZ99", 2, { reviewer: "critic", verdict: "fix and recheck", findings: [{ severity: "P1", slide: "cover", finding: "too many words" }, { severity: "P2", finding: "color" }] });
  assert.equal(r1.state, "fix");
  assert.equal(readyForReview("ZZ99", 2).ready, false);
  assert.throws(() => recordCritique("ZZ99", 2, { reviewer: "critic", verdict: "pass", resolves: ["nope"] }), /not an open finding/);
  const p1 = r1.blocking[0].id;
  const r2 = recordCritique("ZZ99", 2, { reviewer: "critic", verdict: "pass", resolves: [p1] });
  assert.equal(r2.state, "critiqued");
  assert.equal(readyForReview("ZZ99", 2).ready, true, "an open P2 does not block");
  assert.match(readFileSync(join(ROOT, r2.file), "utf8"), /Verdict:\*\* pass[\s\S]*Resolves:\*\* 02l1\.1/);
  setLessonState("ZZ99", 2, { state: "in review", prs: [7] });
  const after = approvePass("ZZ99", 2, 7);
  assert.equal(after.pass, "examples");
  assert.equal(after.state, "draft");
  assert.deepEqual(after.prs, [], "an old merged PR must not approve the next pass");
  assert.equal(lessonState("ZZ99", 2).approved[0].pass, "learning");
});

test("server: initialize, list, call, refuse", async () => {
  const srv = spawn(process.execPath, [join(ROOT, "tools/studio-mcp/server.mjs")], { stdio: ["pipe", "pipe", "inherit"], env: process.env });
  let buf = ""; const got = new Map();
  srv.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); got.get(m.id)?.(m); } });
  let n = 0;
  const call = (method, params) => new Promise((res) => { const id = ++n; got.set(id, res); srv.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n"); });
  try {
    const init = await call("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } });
    assert.equal(init.result.serverInfo.name, "lesson-studio");
    const list = await call("tools/list", {});
    assert.equal(list.result.tools.length, 29);
    const shut = await call("tools/call", { name: "studio_write_slides", arguments: { module: "AI02", lesson: 1, slides: [{ id: "cover", html: "x" }] } });
    assert.equal(shut.result.isError, true);
    assert.match(shut.result.content[0].text, /not open for lessons/);
    for (const t of list.result.tools) assert.match(t.name, /^studio_/);
    const ok = await call("tools/call", { name: "studio_get_curriculum", arguments: { module: "AI02", lesson: 1 } });
    assert.match(ok.result.content[0].text, /Meet the guessing machine/);
    const bad = await call("tools/call", { name: "studio_write_doc", arguments: { module: "AI02", name: "../x.md", content: "x" } });
    assert.equal(bad.result.isError, true);
    const none = await call("nope/nope", {});
    assert.equal(none.error.code, -32601);
  } finally { srv.kill(); }
});

const hasTsx = existsSync(join(ROOT, "api/node_modules/tsx"));
test("probe: the real engine, as the pinned trick-card test says", { skip: !hasTsx && "api/node_modules not installed" }, async () => {
  const { probe } = await import("./lib/probe.mjs");
  const r = probe({ drawings: ["doodle-l4-tricks/trick-upside-down", "doodle-l4-tricks/trick-tall-thin"] });
  for (const x of r.results) assert.equal(x.says, x.drawing.endsWith("upside-down") ? "circle" : "triangle", `${x.ai} ${x.drawing}`);
  assert.ok(r.results.every((x) => typeof x.nearTie === "boolean" && x.learnedThisOne === false));
});

test("probe: renamed answers and real-drawing SVGs", { skip: !hasTsx && "api/node_modules not installed" }, async () => {
  const { probe } = await import("./lib/probe.mjs");
  const go = probe({ ai: ["doodle-l1-teacher"], drawings: ["doodle-l1-tray/l1tray-circle-1"], rename: { circle: "Go", triangle: "Stop" } }).results[0];
  const stop = probe({ ai: ["doodle-l1-teacher"], drawings: ["doodle-l1-tray/l1tray-circle-1"], rename: { circle: "Stop", triangle: "Go" } }).results[0];
  assert.equal(go.says, "Go");
  assert.equal(stop.says, "Stop");
  assert.equal(go.becauseMostLike, stop.becauseMostLike, "a swap changes the name, not the most alike example");
  const d = probe({ draw: { drawing: "doodle-l4-tricks/trick-upside-down", size: 200 } });
  assert.match(d.svg, /^<svg [^>]*data-drawing="doodle-l4-tricks\/trick-upside-down"/);
  assert.match(d.svg, /<path d="M[\d.]+ [\d.]+ L/);
  assert.equal(validateSlide("x", slide("x", d.svg)).errors.filter((e) => /svg|text/.test(e)).length, 0, "the drawing passes the slide format");
});

test("pins: refuse near ties and wrong expectations; publishing re-checks them", { skip: !hasTsx && "api/node_modules not installed" }, async () => {
  const { pinExample, checkExamples, readPins } = await import("./lib/examples.mjs");
  const { deckDir } = await import("./lib/deck.mjs");
  const near = pinExample("ZZ99", 5, { slide: "check-2", drawing: "doodle-l4-tricks/trick-pointing-left" });
  assert.equal(near.pinned, false);
  assert.match(near.why, /near tie/);
  const wrong = pinExample("ZZ99", 5, { slide: "check-2", drawing: "doodle-l4-tricks/trick-upside-down", expect: "triangle" });
  assert.equal(wrong.pinned, false);
  const ok = pinExample("ZZ99", 5, { slide: "check-2", drawing: "doodle-l4-tricks/trick-upside-down", expect: "circle" });
  assert.equal(ok.pinned, true);
  assert.match(ok.teacherOnly, /^TEACHER-ONLY: .* says circle/);
  assert.ok(ok.teacherOnly.length < 140, "the truth line fits the notes limit");
  const taught = pinExample("ZZ99", 5, { slide: "n03", drawing: "doodle-l1-teacher/l1teach-circle-1" });
  assert.match(taught.warning, /taught this exact drawing/);
  assert.deepEqual(checkExamples("ZZ99", 5), { ok: true, pins: 2, problems: [] });
  // A slide that prints an answer the engine no longer gives is caught.
  const file = join(deckDir("ZZ99", 5), "examples.json");
  const j = JSON.parse(readFileSync(file, "utf8"));
  j.pins[0].says = "triangle";
  writeFileSync(file, JSON.stringify(j));
  const bad = checkExamples("ZZ99", 5);
  assert.equal(bad.ok, false);
  assert.match(bad.problems[0], /now says circle, the slide prints triangle/);
  assert.equal(readPins("ZZ99", 5).length, 2);
});

test("the run log and the scorecard: critic findings, versions, Suneet's verdicts, agreement", async () => {
  const { logEvent, readLog, writeScorecard } = await import("./lib/log.mjs");
  // A critique is logged with its counts and problem types.
  recordCritique("ZZ98", 1, { reviewer: "critic", verdict: "pass", findings: [{ severity: "P2", mode: "F4", finding: "empty bottom" }] });
  assert.throws(() => recordCritique("ZZ98", 1, { reviewer: "critic", verdict: "pass", findings: [{ severity: "P1", mode: "F99", finding: "x" }] }), /mode must be one of/);
  const c = readLog("ZZ98").find((e) => e.event === "critique");
  assert.deepEqual([c.lesson, c.counts.P2, c.modes.F4], ["01", 1, 1]);
  // Version 1: sent, rejected by Suneet for learning in the notes. Version 2: sent, approved as sent.
  logEvent("ZZ98", { event: "published", lesson: 1, pass: "learning", pr: 186, version: 1, slides: 19, slideWords: 632, notesWords: 3756, talkMinutes: 32 });
  logEvent("ZZ98", { event: "label", lesson: 1, pr: 186, by: "Suneet", mode: "F1", note: "slides empty, learning in the notes" });
  logEvent("ZZ98", { event: "review", lesson: 1, pr: 186, outcome: "rejected", by: "Suneet" });
  logEvent("ZZ98", { event: "published", lesson: 1, pass: "learning", pr: 187, version: 2, slides: 21, slideWords: 1025, notesWords: 851, talkMinutes: 35 });
  logEvent("ZZ98", { event: "review", lesson: 1, pr: 187, outcome: "approved", by: "Suneet" });
  logEvent("ZZ98", { event: "cost", lesson: 1, usd: 5.79, minutes: 11 });
  const sc = writeScorecard("ZZ98");
  assert.match(sc, /\| 01 \| learning \| 2 \| 21 \| 1025 \/ 851 \| 35 \|/);
  assert.match(sc, /\*\*1 of 2\*\* reviewed versions were approved as sent/);
  assert.match(sc, /\| 01 \| 1 \| 186 \| rejected \| F1 learning in the notes/);
  assert.match(sc, /\| F1 \| learning in the notes; thin slides \| 0 \| 1 \| 0 \|/, "the critic missed F1; Suneet found it");
  assert.match(sc, /\$5\.79 \/ 11 min/);
  assert.ok(existsSync(join(process.env.STUDIO_MODULES_DIR, "ZZ98", "SCORECARD.md")));
});

test("teacher-talk minutes are summed from the notes", () => {
  // Written the ways real decks write them: a full stop after the number, and "about".
  writeSlide("ZZ97", 1, "cover", slide("cover", undefined, "cover", "KEY: hi.\nMINUTES: 1.5."));
  writeSlide("ZZ97", 1, "learned", slide("learned", TEACH, "teach", "KEY: it learned.\nMINUTES: 2."));
  writeSlide("ZZ97", 1, "next", slide("next", undefined, "next", "KEY: next.\nMINUTES: about 3. The deck is about 32."));
  setDeck("ZZ97", 1, "t", ["cover", "learned", "next"]);
  assert.equal(checkDeck("ZZ97", 1).talkMinutes, 6.5);
});

/** A story in the shape lib/story.mjs reads, for these lesson keys; over[key] replaces a lesson's lines. */
function story(keys, over = {}) {
  const block = (k, i) => {
    const o = over[k] ?? {};
    return o.drop ? [] : [`### N${k}: Lesson ${i + 1}`, "", `- **Question card:** ${o.q ?? `What will it say about drawing ${i + 1}?`}`, "- **Captions:**",
      ...(o.captions ?? ["The art fair opens on Friday.", "Our sorting machine is new.", `Mia draws shape number ${i + 1}.`, "Will the machine sort it?"]).map((c, j) => `  ${j + 1}. ${c}`),
      `- **Closing beat:** ${o.closing ?? "The board has one more card."}`, "- **Next time:** We try a brand new drawing.", `- **Adds to the project:** ${o.piece ?? `page piece ${i + 1}`}`, ""];
  };
  const row = (k, i) => (over[k]?.row ?? `| N${k} | hook ${i} | centerpiece ${i} | predict | partner | paper sort | a twist | pick one | new color | a page |`);
  return ["# AI02 story", "", "## Premise", "", "Our class teaches a picture AI to sort the art fair.", "", "## Cast and places", "", "The child and their class.", "",
    "## The visible thread", "", "The art fair board fills up.", "", "## The portfolio project", "",
    "- **What it is:** My Picture AI, a five-page book the child builds.", "- **Where the app saves and shows it:** the Portfolio page.",
    "- **Who sees it at the end:** family, at the class expo.", "- **What the child takes home:** the file and a printed poster.", "",
    "## Lessons", "", ...keys.flatMap(block), ...(over.extra ?? []),
    "## Variety table", "", "| Lesson | Hook | Centerpiece | Thinking type | Who with | Off-screen moment | Surprise | Choice | New look | Payoff |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |", ...keys.map(row), "",
    "## Picture list", "", "Four opening pictures and four inside, per lesson.", "", "## What the app cannot do yet", "", "The expo page.", ""].join("\n");
}
const AI02_KEYS = Array.from({ length: 11 }, (_, i) => String(i + 1).padStart(2, "0"));

test("story check (G2): the house rules are errors, taste is a warning, and errors block the gate", async () => {
  const { checkStory, storySkeleton } = await import("./lib/story.mjs");
  const good = checkStory("AI02", { text: story(AI02_KEYS), lessons: AI02_KEYS });
  assert.deepEqual(good.errors, []);
  assert.equal(good.lessons.length, 11);
  const bad = checkStory("AI02", { lessons: AI02_KEYS, text: story(AI02_KEYS, {
    "01": { captions: ["The whole class runs to the big art fair before lunch today."] },
    "02": { closing: "Concy waves goodbye." },
    "03": { q: "Draw a circle." },
    "04": { piece: "none" },
    "05": { piece: "page piece 7" },
    "06": { drop: true },
    "07": { row: "| N07 | hook | | predict | partner | paper | twist | pick | color | page |" },
    "08": { captions: ["We train the machine.", "Ready?"] },
    "09": { captions: ["It is wrong because it never saw one."] },
    extra: ["### N12: Bonus", "", "- **Question card:** More?", ""],
  }) + "\nMade for Grade 1.\n" });
  const e = bad.errors.join("\n");
  for (const re of [/N01: caption .* has 12 words/, /N02: Concy appears/, /N03: the question card must be a question/, /N04: adds nothing to the project/,
    /N07: adds the same piece as N05/, /lesson 06 has no "### N06/, /N07 row has gaps: Centerpiece/, /N08: banned word in a child-facing line: train/,
    /"### N12: Bonus" is not a lesson in the approved plan/, /grade name "Grade 1"/]) assert.match(e, re);
  assert.match(bad.warnings.join("\n"), /N09: caption .* gives a reason/);
  assert.match(bad.warnings.join("\n"), /N08: 2 opening captions/);
  // The skeleton has every heading and line the check reads; only its blanks fail.
  const sk = checkStory("AI02", { text: storySkeleton("AI02"), lessons: AI02_KEYS });
  assert.ok(sk.errors.length > 0, "an empty skeleton does not pass");
  assert.ok(sk.errors.every((x) => /is empty|has gaps|must be a numbered list/.test(x)), sk.errors.filter((x) => !/is empty|has gaps|must be a numbered list/.test(x)).slice(0, 3).join("; "));
});

test("module gates: G1 -> G2 -> G3 -> open, approval only by Suneet's merge, lessons only in the plan, curriculum drift reopens", async () => {
  const M = await import("./lib/module.mjs");
  process.env.STUDIO_FULL_GATES = "1"; // the story and stress gates, off by default since 2026-12-08
  try {
  const AI = "AI02";
  assert.throws(() => M.requireOpen(AI, 1), /not open for lessons/);
  M.requireDocStage(AI, "MODULE-PLAN.md");
  assert.throws(() => M.requireDocStage(AI, "MODULE-STORY.md"), /cannot change now/);
  mkdirSync(join(process.env.STUDIO_MODULES_DIR, AI), { recursive: true });
  writeFileSync(join(process.env.STUDIO_MODULES_DIR, AI, "MODULE-PLAN.md"), "# plan\n");
  assert.equal(M.moduleReady(AI).ready, false);
  M.recordModuleCritique(AI, { reviewer: "critic", verdict: "pass" });
  assert.equal(M.moduleReady(AI).ready, true);
  M.markModuleInReview(AI, 900);
  assert.equal(M.approveGate(AI, 900, "someone-else").approved, false, "anyone else's merge is not approval");
  assert.deepEqual([M.approveGate(AI, 900, M.OWNER).approved, M.moduleState(AI).stage], [true, "story"]);
  assert.throws(() => M.requireDocStage(AI, "MODULE-PLAN.md"), /cannot change now/, "an approved plan is frozen");
  writeFileSync(join(process.env.STUDIO_MODULES_DIR, AI, "MODULE-STORY.md"), "# story\n");
  M.recordModuleCritique(AI, { reviewer: "critic", verdict: "pass" });
  assert.match(M.moduleReady(AI).why.join(" "), /story check: no "## Premise" section/, "a critic's pass does not cover a story that breaks the house rules");
  writeFileSync(join(process.env.STUDIO_MODULES_DIR, AI, "MODULE-STORY.md"), story(M.moduleState(AI).lessons));
  assert.equal(M.moduleReady(AI).ready, true, M.moduleReady(AI).why.join("; "));
  M.markModuleInReview(AI, 901);
  assert.equal(M.approveGate(AI, 901, M.OWNER).stage, "stress");
  assert.throws(() => M.recordModuleCritique(AI, { reviewer: "c", verdict: "pass" }), /needs lens/);
  for (const lens of ["teacher", "child"]) M.recordModuleCritique(AI, { reviewer: "c", lens, verdict: "pass" });
  M.recordModuleCritique(AI, { reviewer: "c", lens: "builder", verdict: "fix and recheck", findings: [{ severity: "P1", finding: "no board for the rule machine", lesson: "01" }] });
  assert.match(M.moduleReady(AI).why.join(" "), /builder critic/);
  const open = M.moduleState(AI).findings.find((f) => !f.resolved).id;
  M.recordModuleCritique(AI, { reviewer: "c", lens: "builder", verdict: "pass", resolves: [open] });
  assert.equal(M.moduleReady(AI).ready, true);
  M.markModuleInReview(AI, 902);
  assert.equal(M.approveGate(AI, 902, M.OWNER).stage, "open");
  assert.equal(M.requireOpen(AI, 1).open, true);
  assert.throws(() => M.requireOpen(AI, 12), /not in AI02's approved plan|Not a lesson/);
  assert.equal(M.isPilot(AI, 1), true);
  // The curriculum moves after approval: the module is no longer open, and goes back to G1.
  const f = join(process.env.STUDIO_MODULES_DIR, AI, "module.json");
  const j = JSON.parse(readFileSync(f, "utf8"));
  j.approvals.at(-1).fingerprint = "0000000000000000";
  writeFileSync(f, JSON.stringify(j));
  assert.equal(M.moduleSummary(AI).open, false);
  assert.match(M.reopenIfDrifted(AI), /went back to G1/);
  assert.equal(M.moduleState(AI).stage, "learning");
  const sc = (await import("./lib/log.mjs")).writeScorecard(AI);
  assert.match(sc, /## The module/);
  assert.match(sc, /G1 on .* \(PR 900\)/);
  } finally { delete process.env.STUDIO_FULL_GATES; }
});

test("probe: a child's fix (taught examples, the child's pen)", { skip: !hasTsx && "api/node_modules not installed" }, async () => {
  const { probe } = await import("./lib/probe.mjs");
  const d = ["doodle-practice/practice-triangle-1", "doodle-practice/practice-triangle-2"];
  const before = probe({ ai: ["doodle-l1-teacher"], drawings: d, transforms: ["upside down"], pen: 1.9 }).results;
  const after = probe({ ai: ["doodle-l1-teacher"], drawings: d, transforms: ["upside down"], pen: 1.9, teach: [{ drawing: "doodle-l1-tray/l1tray-triangle-1", name: "triangle", transform: "upside down" }] }).results;
  assert.deepEqual(before.map((r) => r.says), ["circle", "circle"]);
  assert.deepEqual(after.map((r) => r.says), ["triangle", "triangle"]);
  assert.ok(after.every((r) => r.becauseMostLike === "taught-1"));
  assert.throws(() => probe({ ai: ["doodle-l1-teacher"], drawings: d, teach: [{ drawing: d[0], name: "square" }] }));
});

test("addendum: new skills are added, and every change that cannot be applied is reported and blocks the gate", async () => {
  const { effectiveModule, lessonContract } = await import("./lib/curriculum.mjs");
  const { moduleReady } = await import("./lib/module.mjs");
  const file = join(process.env.STUDIO_MODULES_DIR, "addendum-test.json");
  const n04 = "AI02-S05 Tricky examples that fool an AI\nAI02-S04 Testing an AI with new examples";
  const write = (entries) => writeFileSync(file, JSON.stringify({ entries }));
  process.env.STUDIO_ADDENDUM_FILE = file;
  try {
    // 1. A new skill written as a change with "version": "new" (how entry 11 writes AI02-S14), used by a lesson.
    write([{ id: 1, skills: { "AI02-S14": { version: "new", "Skill name": "Explaining an AI answer from its examples", "Observable definition": "says which example an answer came from", "Mastery evidence": "predicts the example, then explains the answer" } },
      lessonText: [{ lesson: "AI02-N04", from: n04, to: `${n04}\nAI02-S14 Explaining an AI answer from its examples` }] }]);
    let m = effectiveModule("AI02");
    assert.deepEqual(m.problems, []);
    const s14 = m.skills.find((s) => s["Skill ID"] === "AI02-S14");
    assert.ok(s14?.added && s14.version === "v1" && s14["Module ID"] === "AI02");
    assert.ok(lessonContract("AI02", 4).skills.some((s) => s["Skill ID"] === "AI02-S14"), "the lesson's contract serves the new skill");
    // 2. The same skill as an addSkills row works too; adding it twice is a problem.
    write([{ id: 1, addSkills: [{ "Skill ID": "AI02-S14", "Skill name": "x", "Observable definition": "y", "Mastery evidence": "z" }] }, { id: 2, addSkills: [{ "Skill ID": "AI02-S14", "Skill name": "x", "Observable definition": "y", "Mastery evidence": "z" }] }]);
    assert.match(effectiveModule("AI02").problems.join(), /addendum 2: adds AI02-S14, which already exists/);
    // 3. The silent drops that used to happen: an unknown skill changed without "new", a new skill with no mastery,
    //    lesson text that is not there, and a lesson naming a skill no row defines.
    write([{ id: 7, skills: { "AI02-S15": { version: "v2", "Skill name": "x" }, "AI02-S16": { version: "new", "Skill name": "x", "Observable definition": "y" } },
      lessonText: [{ lesson: "AI02-N04", from: "text that is not in the export", to: "z" }, { lesson: "AI02-N05", from: "AI02-S05", to: "AI02-S17" }] }]);
    m = effectiveModule("AI02");
    const p = m.problems.join("\n");
    assert.match(p, /addendum 7: changes AI02-S15, which is not in skill-master.csv/);
    assert.match(p, /new skill AI02-S16 has no Mastery evidence/);
    assert.match(p, /AI02-N04 has no text "text that is not in the export"/);
    assert.match(p, /AI02-N05 uses AI02-S17, which no skill row defines/);
    assert.ok(moduleReady("AI02").why.some((w) => /the addendum cannot be applied/.test(w)), "no gate can be published over them");
    // 4. "column" changes one column only: N03 lists S13 in its skills without touching any other column.
    const n03 = effectiveModule("AI02").lessons.find((l) => l["Lesson ID"] === "AI02-N03");
    const all = n03["All skills in this lesson"];
    write([{ id: 9, lessonText: [{ lesson: "AI02-N03", column: "All skills in this lesson", from: all, to: `${all}\nAI02-S13 Predict and check an AI` }, { lesson: "AI02-N03", column: "No such column", from: "x", to: "y" }] }]);
    m = effectiveModule("AI02");
    const n03b = m.lessons.find((l) => l["Lesson ID"] === "AI02-N03");
    assert.match(n03b["All skills in this lesson"], /AI02-S13/);
    assert.equal(n03b["Skills taught for the first time"], n03["Skills taught for the first time"], "other columns keep their text");
    assert.ok(lessonContract("AI02", 3).skills.some((s) => s["Skill ID"] === "AI02-S13"), "the contract now serves S13 for N03");
    assert.match(m.problems.join(), /no column "No such column"/);
  } finally { delete process.env.STUDIO_ADDENDUM_FILE; }
  assert.deepEqual(effectiveModule("AI02").problems, [], "the repo's own addendum applies cleanly");
});

test("gate PR body: the last critic per lens and their P2s up front, older rounds folded away", async () => {
  const { critiqueLines } = await import("./lib/git.mjs");
  const st = {
    critiques: [{ gate: "G1", n: 1, verdict: "fix and recheck", file: "c1.md" }, { gate: "G1", n: 2, lens: "teacher", verdict: "fix and recheck", file: "c2.md" },
      { gate: "G1", n: 3, verdict: "pass", file: "c3.md" }, { gate: "G1", n: 4, lens: "teacher", verdict: "pass", file: "c4.md" }],
    findings: [{ id: "G1.1.1", severity: "P2", finding: "old note" }, { id: "G1.2.1", severity: "P1", finding: "fixed", resolved: true }, { id: "G1.3.1", severity: "P2", finding: "new note" }],
  };
  const body = critiqueLines(st, "G1").join("\n");
  const [top, folded] = body.split("<details>");
  assert.match(top, /4 critiques; the last from each critic/);
  assert.match(top, /Critique 3 by \?: \*\*pass\*\*/);
  assert.match(top, /Critique 4 \(teacher\)/);
  assert.match(top, /G1\.3\.1: new note/);
  assert.doesNotMatch(top, /old note|Critique 1 /);
  assert.match(folded, /1 older P2 suggestions/);
  assert.match(folded, /Critique 1 /);
  assert.match(folded, /G1\.1\.1 \(P2\): old note/);
  assert.doesNotMatch(body, /fixed/);
});

test("default flow (Suneet, 2026-12-08): approving the learning plan opens the module for lessons", async () => {
  const M = await import("./lib/module.mjs");
  const f = join(process.env.STUDIO_MODULES_DIR, "AI02", "module.json");
  writeFileSync(f, JSON.stringify({ stage: "learning", inReview: { gate: "G1", pr: 950 } }));
  assert.equal(M.approveGate("AI02", 950, M.OWNER).stage, "open");
  assert.equal(M.requireOpen("AI02", 3).open, true, "lesson 3 can start once the plan is approved");
});

test("one branch per lesson: a lesson's events, status and critique live in its own files; module events stay apart", async () => {
  const L = await import("./lib/log.mjs");
  const R = await import("./lib/review.mjs");
  const M = "ZZ96";
  L.logEvent(M, { event: "critique", lesson: 3, verdict: "pass" });
  L.logEvent(M, { event: "critique", lesson: 4, verdict: "pass" });
  L.logEvent(M, { event: "critique", target: "module", gate: "G1", verdict: "pass" });
  R.setLessonState(M, 3, { state: "critiqued" });
  const dir = join(process.env.STUDIO_MODULES_DIR, M);
  assert.ok(existsSync(join(dir, "decks", "03", "runs.jsonl")) && existsSync(join(dir, "decks", "04", "runs.jsonl")));
  assert.ok(existsSync(join(dir, "decks", "03", "status.json")));
  assert.equal(readFileSync(join(dir, "runs.jsonl"), "utf8").trim().split("\n").length, 1, "only the module's own event in the module log");
  assert.deepEqual([...new Set(L.readLog(M).map((e) => e.lesson).filter(Boolean))].sort(), ["03", "04"]);
  assert.match(L.writeScorecard(M), /\| 03 \|[\s\S]*\| 04 \|/);
});

test("a slide never says he or she for a teacher, child or parent", () => {
  const bad = validateSlide("p1", slide("p1", "<h2 style=\"font-size:80px\">Does it fool her picture AI?</h2>"));
  assert.ok(bad.errors.some((e) => /never he or she/.test(e)), JSON.stringify(bad.errors));
  const good = validateSlide("p2", slide("p2", "<h2 style=\"font-size:80px\">Does it fool your teacher's picture AI?</h2>"));
  assert.ok(!good.errors.some((e) => /never he or she/.test(e)), JSON.stringify(good.errors));
  // a word that only contains "he" is fine
  const word = validateSlide("p3", slide("p3", "<h2 style=\"font-size:80px\">The machine helps there</h2>"));
  assert.ok(!word.errors.some((e) => /never he or she/.test(e)), JSON.stringify(word.errors));
});

test("app stage: branch and folder names, and the staging link read from the Vercel bot (never the live project)", async () => {
  const { appBranch, parseVercelComment, STAGING_PROJECT, LIVE_PROJECT } = await import("./lib/app.mjs");
  assert.equal(appBranch("AI02", 3), "agent/ai02-n03-app");
  // the real first line of the Vercel bot's comment on PR 189 (2026-12-08)
  const projects = parseVercelComment("[vc]: #UCpxkR5KoMc5blWEFGz6dnkDuxNOvVm9AYtqtPygY9k=:eyJpc01vbm9yZXBvIjp0cnVlLCJ0eXBlIjoiZ2l0aHViIiwicHJvamVjdHMiOlt7Im5hbWUiOiJjbGFzc2xhYi1icmlnaHRjaGFtcHMiLCJwcm9qZWN0SWQiOiJwcmpfMHFmS3BhSWM3WUY4MFdnc3JxcXN1RFV5Sm02ciIsInJvb3REaXJlY3RvcnkiOm51bGwsImluc3BlY3RvclVybCI6Imh0dHBzOi8vdmVyY2VsLmNvbS9sb2FkaW5ncGVhY2VmdWxseXMtcHJvamVjdHMvY2xhc3NsYWItYnJpZ2h0Y2hhbXBzL0NOcTVrUkpaM3pXOUd4QnFqbVBUZ3RGbUt1WkUiLCJwcmV2aWV3VXJsIjoiY2xhc3NsYWItYnJpZ2h0Y2hhbXBzLWdpdC1hZy01OTdhNTAtbG9hZGluZ3BlYWNlZnVsbHlzLXByb2plY3RzLnZlcmNlbC5hcHAiLCJuZXh0Q29tbWl0U3RhdHVzIjoiREVQTE9ZRUQiLCJsaXZlRmVlZGJhY2siOnsicmVzb2x2ZWQiOjAsInVucmVzb2x2ZWQiOjAsInRvdGFsIjowLCJsaW5rIjoiY2xhc3NsYWItYnJpZ2h0Y2hhbXBzLWdpdC1hZy01OTdhNTAtbG9hZGluZ3BlYWNlZnVsbHlzLXByb2plY3RzLnZlcmNlbC5hcHAifX0seyJuYW1lIjoiY2xhc3MtbGFiLXN0YWdpbmciLCJwcm9qZWN0SWQiOiJwcmpfdFVnY2p0THNoc2Y2UlNPOXBJM0VJa1hXanpmQSIsInJvb3REaXJlY3RvcnkiOm51bGwsImluc3BlY3RvclVybCI6Imh0dHBzOi8vdmVyY2VsLmNvbS9sb2FkaW5ncGVhY2VmdWxseXMtcHJvamVjdHMvY2xhc3MtbGFiLXN0YWdpbmcvQUJUZmVVNTVCSzFZNjk5TFd5b1BvOGdQN29KayIsInByZXZpZXdVcmwiOiJjbGFzcy1sYWItc3RhZ2luZy0yazUyZm95Z2ktbG9hZGluZ3BlYWNlZnVsbHlzLXByb2plY3RzLnZlcmNlbC5hcHAiLCJuZXh0Q29tbWl0U3RhdHVzIjoiREVQTE9ZRUQiLCJsaXZlRmVlZGJhY2siOnsicmVzb2x2ZWQiOjAsInVucmVzb2x2ZWQiOjAsInRvdGFsIjowLCJsaW5rIjoiY2xhc3MtbGFiLXN0YWdpbmctMms1MmZveWdpLWxvYWRpbmdwZWFjZWZ1bGx5cy1wcm9qZWN0cy52ZXJjZWwuYXBwIn19XSwicmVxdWVzdFJldmlld1VybCI6Imh0dHBzOi8vdmVyY2VsLmNvbS92ZXJjZWwtYWdlbnQvcmVxdWVzdC1yZXZpZXc/b3duZXI9bG9hZGluZ3BlYWNlZnVsbHkmcmVwbz1jbGFzcy1sYWImcHI9MTg5In0=");
  const names = projects.map((p) => p.name).sort();
  assert.deepEqual(names, [STAGING_PROJECT, LIVE_PROJECT].sort());
  assert.match(projects.find((p) => p.name === STAGING_PROJECT).previewUrl, /^class-lab-staging-/);
  assert.equal(parseVercelComment("no metadata here"), null);
  const { shellFor } = await import("./lib/deps.mjs");
  assert.equal(shellFor("pnpm", true), true, "Windows: pnpm is a .cmd file and needs a shell");
  assert.equal(shellFor("npx", true), true);
  assert.equal(shellFor("git", true), false, "Windows: git never goes through a shell (a commit message would break apart)");
  assert.equal(shellFor("gh", true), false, "Windows: gh never goes through a shell (PR text would break apart)");
  assert.equal(shellFor("pnpm", false), false, "Mac and Linux: no shell");
  const { stagingWait } = await import("./lib/app.mjs");
  const now = Date.parse("2026-12-09T10:30:00Z");
  assert.match(stagingWait({ botBody: "", prCreatedAt: "2026-12-09T10:28:00Z", now }), /still building/, "two minutes in: wait");
  assert.match(stagingWait({ botBody: "", prCreatedAt: "2026-12-09T10:00:00Z", now }), /30 minutes.*not on Suneet's Vercel team/, "no build after 30 minutes: name the usual cause");
  assert.match(stagingWait({ botBody: "Authorization required to deploy." }), /not connected to GitHub.*connect GitHub/);
  assert.match(stagingWait({ botBody: "x", status: "BLOCKED" }), /Vercel blocked the build/);
  assert.match(stagingWait({ botBody: "x", status: "FAILED" }), /build failed/);
  assert.match(stagingWait({ botBody: "x", status: "PENDING", prCreatedAt: "2026-12-01T00:00:00Z", now }), /still building/, "a later push to an old PR is not called blocked");
});

test("app stage: the lesson-word check catches what must never reach the screen", async () => {
  const { lessonWordProblems } = await import("./lib/app.mjs");
  const bad = { tasks: [{ title: "Step — one", theory: { beats: [{ explainer: { text: "Does it fool her picture AI?" } }, { say: "Concy says hi" }, { caption: "In your maze you did it" }, { text: "Like in AI01" }] }, instructions: "Grade 2 only" }] };
  const p = lessonWordProblems(bad).join("\n");
  for (const what of ["em dash", "never he or she", "Concy", "grade name", "AI01", "maze"]) assert.match(p, new RegExp(what), what);
  // a picture's description may say "a girl and her drawing"; a teacher's note may name a grade
  assert.deepEqual(lessonWordProblems({ imageDescription: "a girl holds her drawing", teacherNote: "Grades 1-2 sit on the rug" }), []);
});

test("one lesson per branch: a lesson's branch refuses another lesson; other branches are not tied to one", async () => {
  const { otherLessonsBranch } = await import("./lib/app.mjs");
  assert.equal(otherLessonsBranch("agent/studio-ai02-n03", "AI02", 3), null);
  assert.match(otherLessonsBranch("agent/studio-ai02-n03", "AI02", 5), /agent\/studio-ai02-n05/);
  assert.match(otherLessonsBranch("agent/studio-ai02-n03", "PY05", 3), /own branch/);
  assert.equal(otherLessonsBranch("agent/studio-mcp", "AI02", 5), null);
  assert.equal(otherLessonsBranch("agent/studio-ai02-module", "AI02", 5), null);
});

test("teacher view: every board a lesson uses must report to the teacher (boardNote); a missing board is refused", async () => {
  const { teacherViewProblems } = await import("./lib/app.mjs");
  const lesson = JSON.parse(readFileSync(join(ROOT, "client/src/data/projects/doodle-l1-meet-ai.json"), "utf8"));
  assert.deepEqual(teacherViewProblems(ROOT, lesson), [], "Teach the Machine lesson 1's boards all report");
  const lesson4 = JSON.parse(readFileSync(join(ROOT, "client/src/data/projects/doodle-l4-find-where.json"), "utf8"));
  assert.deepEqual(teacherViewProblems(ROOT, lesson4), [], "boards that report through a helper (safeNote) count");
  const fake = { tasks: [{ id: "x", theory: { beats: [{ interaction: "no-such-board" }] } }] };
  assert.match(teacherViewProblems(ROOT, fake)[0], /not registered/);
});

test("module placement: a lesson sits in its own module only, open on its module page, teacher-only until launch", async () => {
  const { placementProblems } = await import("./lib/app.mjs");
  const dir = mkdtempSync(join(tmpdir(), "place-"));
  mkdirSync(join(dir, "client/src/data/catalog"), { recursive: true });
  mkdirSync(join(dir, "client/src/data/modules"), { recursive: true });
  const write = (mods, rows) => {
    writeFileSync(join(dir, "client/src/data/catalog/modules.json"), JSON.stringify(mods));
    writeFileSync(join(dir, "client/src/data/modules/ai02.json"), JSON.stringify({ id: "ai02", lessons: rows }));
  };
  const id = "ai02-n02-teach-it";
  write([{ id: "teach-the-machine", lessonIds: ["doodle-l1-meet-ai"] }, { id: "ai02", status: "unpublished", lessonIds: [id] }], [{ n: 2, status: "open", projectId: id }]);
  assert.deepEqual(placementProblems(dir, "AI02", 2, id, { status: "teacher-preview" }), []);
  assert.match(placementProblems(dir, "AI02", 2, id, { status: "published" }).join(), /teacher-preview/);
  write([{ id: "teach-the-machine", lessonIds: [id] }, { id: "ai02", status: "unpublished", lessonIds: [] }], [{ n: 2, status: "placeholder" }]);
  const p = placementProblems(dir, "AI02", 2, id, { status: "teacher-preview" }).join("\n");
  assert.match(p, /not in the "ai02" module/);
  assert.match(p, /also in the "teach-the-machine" module/);
  assert.match(p, /must be "open"/);
});
