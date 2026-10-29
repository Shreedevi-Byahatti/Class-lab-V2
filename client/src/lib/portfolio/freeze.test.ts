/**
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/portfolio/freeze.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { countBlocks, freezeComic, freezeMazeRun, freezePythonOutput, freezeSheet, freezeWebApp, offWallReasons, projectSheetForPublic, stripPictographs } from "./freeze.ts";
import type { PortfolioMarker } from "./types.ts";

const robo = JSON.parse(readFileSync(new URL("../../data/projects/robo-big-day-out.json", import.meta.url), "utf8"));
const worldCup = JSON.parse(readFileSync(new URL("../../data/projects/world-cup-penalties.json", import.meta.url), "utf8"));
const ttm = JSON.parse(readFileSync(new URL("../../data/projects/times-table-machine.json", import.meta.url), "utf8"));
const comic = JSON.parse(readFileSync(new URL("../../data/projects/hero-comic-studio.json", import.meta.url), "utf8"));
const planner = JSON.parse(readFileSync(new URL("../../data/projects/planner-blocks.json", import.meta.url), "utf8"));
const agent = JSON.parse(readFileSync(new URL("../../data/projects/agent-l10-handover.json", import.meta.url), "utf8"));
const NOW = "2026-10-29T12:00:00.000Z";
const registry = JSON.parse(readFileSync(new URL("../../data/concepts/registry.json", import.meta.url), "utf8"));
const title = (id: string): string | undefined => registry.concepts.find((c: { id: string }) => c.id === id)?.title;

// A real-shaped Blockly save: flag hat → move → repeat 3 [ if path clear [ move ] ]
const program = {
  blocks: {
    languageVersion: 0,
    blocks: [{
      type: "event_when_flag_clicked",
      next: { block: {
        type: "movement_right",
        next: { block: {
          type: "controls_repeat_ext",
          inputs: {
            TIMES: { shadow: { type: "math_number", shadow: true }, block: { type: "math_number" } },
            DO: { block: { type: "controls_if", inputs: {
              IF0: { block: { type: "sensor_path_clear" } },
              DO0: { block: { type: "movement_up" } },
            } } },
          },
        } },
      } },
    }],
  },
};

test("countBlocks counts placed blocks, loops and decisions, not hats or numbers", () => {
  assert.deepEqual(countBlocks(program), { blocks: 5, loops: 1, decisions: 1 });
  assert.equal(countBlocks(null), null);
  assert.equal(countBlocks({ legacy: "<xml/>" }), null);
});

test("Robo: solved levels only, counts only where a program was saved, never estimated", () => {
  const all = robo.tasks.map((t: { id: string }) => t.id);
  // The lesson's own solution for the last level: a program that really solves it.
  const solution = robo.tasks.find((t: { id: string }) => t.id === "big-party").solutionBlocks;
  const p = freezeMazeRun(robo, robo.portfolio, all, { "big-party": solution }, NOW, title);
  assert.ok(!("refused" in p), JSON.stringify(p));
  if ("refused" in p) return;
  assert.equal(p.kind, "maze-run");
  assert.equal(p.levels.length, 10); // the 10 maze steps; workshop and wrap are not levels
  const { board, replay, ...counts } = p.levels.at(-1)!;
  assert.deepEqual(counts, { taskId: "big-party", title: "The Big Party!", ...countBlocks(solution)! });
  assert.ok(board && board.cols > 0, "the level's real board is frozen with it");
  assert.ok(replay?.reached, "the solving program's replay reaches the goal");
  assert.equal(p.levels[0].replay, null, "no saved program, no replay");
  assert.equal(p.levels[0].blocks, null);
  assert.deepEqual(p.steps, { done: 12, total: 12 });
  assert.equal(p.lessonTitle, "Robo's Big Day Out");
  assert.ok(p.concepts.length > 0);
  assert.ok(p.concepts.every((c) => c.title && !/\p{Extended_Pictographic}/u.test(c.id)));
});

test("a solved level whose save is empty shows no count, never \"0 blocks\" (QA1-02)", () => {
  // The Robo demo lesson, played in order: each level's own program, but the
  // loop level's record was overwritten by an empty canvas (hat only).
  const junior = JSON.parse(readFileSync(new URL("../../data/projects/robo-junior.json", import.meta.url), "utf8"));
  const all = junior.tasks.map((t: { id: string }) => t.id);
  const hatOnly = { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked" }] } };
  const ups = (n: number) => {
    let next: unknown = undefined;
    for (let i = 0; i < n; i++) next = { block: { type: "movement_up", ...(next ? { next } : {}) } };
    return { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", ...(next ? { next } : {}) }] } };
  };
  const p = freezeMazeRun(junior, junior.portfolio, all, { "wake-up": ups(1), "to-the-rocket": ups(4), "climb-loop": hatOnly }, NOW, title);
  assert.ok(!("refused" in p));
  if ("refused" in p) return;
  assert.deepEqual(p.levels.map((l) => [l.taskId, l.blocks]), [
    ["wake-up", 1], ["to-the-rocket", 4], ["gather-parts", null], ["climb-tall", null], ["climb-loop", null],
  ]);
  assert.equal(p.levels[p.levels.length - 1].loops, null);
});

test("Robo: refused until the last level is solved", () => {
  const p = freezeMazeRun(robo, robo.portfolio, ["wake-up"], {}, NOW, title);
  assert.ok("refused" in p && p.refused === "not_finished");
});

test("agent card: allowlisted lines in order, For hidden by rule, values capped", () => {
  const done = agent.tasks.map((t: { id: string }) => t.id);
  const wall = { "For": "my gran Asha", "Job": "Checks the weather", "Secret": "x", "Steps": "a".repeat(400) };
  const p = freezeSheet(agent, agent.portfolio, done, wall, NOW, title);
  assert.ok(!("refused" in p), JSON.stringify(p));
  if ("refused" in p) return;
  assert.deepEqual(p.fields.map((f) => f.label), ["For", "Job", "Steps"]);
  assert.equal(p.fields[0].hidden, "rule");
  assert.equal([...p.fields[2].value].length, 300);
  const pub = projectSheetForPublic(p, ["Job"]);
  assert.equal(pub.fields[0].value, "");
  assert.equal(pub.fields[1].value, "");
  assert.equal(pub.fields[1].hidden, "teacher");
  assert.equal(pub.fields[2].value, p.fields[2].value);
  assert.ok(!JSON.stringify(pub).includes("Asha"));
});

test("agent card: refusals the child can act on", () => {
  const done = agent.tasks.map((t: { id: string }) => t.id);
  const m = agent.portfolio as PortfolioMarker;
  assert.equal((freezeSheet(agent, m, done, null, NOW, title) as { refused: string }).refused, "no_wall_copy");
  assert.equal((freezeSheet(agent, m, done, { Nothing: "here" }, NOW, title) as { refused: string }).refused, "bad_wall_copy");
  assert.equal((freezeSheet(agent, m, ["hands-off"], {}, NOW, title) as { refused: string }).refused, "not_finished");
});

test("stripPictographs", () => {
  assert.equal(stripPictographs("🎉 The Big Party!"), "The Big Party!");
  assert.equal(stripPictographs("Ship Day 🚀"), "Ship Day");
  assert.equal(stripPictographs("Into Sparky 🐉's cave"), "Into Sparky's cave");
});

test("World Cup (game-run): shootout rounds are the levels; the kit workshop is not", () => {
  const all = worldCup.tasks.map((t: { id: string }) => t.id);
  const p = freezeMazeRun(worldCup, worldCup.portfolio, all, { "the-decider": program }, NOW, title);
  assert.ok(!("refused" in p), JSON.stringify(p));
  if ("refused" in p) return;
  assert.equal(p.kind, "game-run");
  assert.equal(p.levels.length, 8);
  assert.ok(p.levels.every((l) => l.taskId !== "design-your-champion-kit"));
  assert.equal(p.levels.at(-1)?.blocks, 5);
});

test("times-table machine (python-output): the program and what it really printed", () => {
  const all = ttm.tasks.map((t: { id: string }) => t.id);
  const saved = {
    codeBuffers: { "keep-the-answers": "answers = []\nfor n in range(1, 11):\n    answers.append(n * 7)\nprint(answers)" },
    codeRuns: { "keep-the-answers": { ok: true, out: "[7, 14, 21, 28, 35, 42, 49, 56, 63, 70]" } },
  };
  const p = freezePythonOutput(ttm, ttm.portfolio, all, saved, NOW, title);
  assert.ok(!("refused" in p), JSON.stringify(p));
  if ("refused" in p) return;
  assert.equal(p.kind, "python-output");
  assert.ok(p.code.startsWith("answers = []"));
  assert.equal(p.output, "[7, 14, 21, 28, 35, 42, 49, 56, 63, 70]");
  assert.equal(p.passed, true);
  assert.equal(p.lessonTitle, "The Times-Table Machine");
});

test("times-table machine: refused until the step was run; long code is capped", () => {
  const all = ttm.tasks.map((t: { id: string }) => t.id);
  const none = freezePythonOutput(ttm, ttm.portfolio, all, { codeBuffers: { "keep-the-answers": "print(1)" } }, NOW, title);
  assert.ok("refused" in none && none.refused === "no_wall_copy");
  const long = freezePythonOutput(ttm, ttm.portfolio, all, {
    codeBuffers: { "keep-the-answers": Array.from({ length: 80 }, (_, i) => `x${i} = ${i}`).join("\n") },
    codeRuns: { "keep-the-answers": { ok: null, out: "y".repeat(900) } },
  }, NOW, title);
  assert.ok(!("refused" in long));
  if ("refused" in long) return;
  assert.equal(long.code.split("\n").length, 61);
  assert.equal(long.output.length, 600);
  assert.equal(long.passed, null);
});

test("comic: the page (never the cover); the hero's name dropped when it is the child's own", () => {
  const all = comic.tasks.map((t: { id: string }) => t.id);
  const page = { ref: "a".repeat(64), mime: "image/png" };
  const a = freezeComic(comic, comic.portfolio, all, { page, heroName: "Captain Comet", ownNames: ["Zoya Khan"] }, NOW, title);
  assert.ok(!("refused" in a) && a.kind === "comic" && a.heroName === "Captain Comet" && a.image.ref === page.ref);
  const b = freezeComic(comic, comic.portfolio, all, { page, heroName: "Captain zoya", ownNames: ["Zoya Khan"] }, NOW, title);
  assert.ok(!("refused" in b) && b.heroName === null);
  const none = freezeComic(comic, comic.portfolio, all, { page: null, ownNames: [] }, NOW, title);
  assert.ok("refused" in none && none.refused === "no_wall_copy");
  const pdf = freezeComic(comic, comic.portfolio, all, { page: { ref: "b".repeat(64), mime: "application/pdf" }, ownNames: [] }, NOW, title);
  assert.ok("refused" in pdf, "only an image is ever a comic piece");
  assert.equal(comic.portfolio.source.output, "comic_page.png");
});

// The planner as the server saves it: codeBuffers by file NAME (runtime:"web").
const plannerSaved = (over: Record<string, string> = {}) => ({
  characterSheet: { planner_title: "My Homework Tracker", theme_color: "#2F9E44", first_item: "Maths worksheet" },
  codeBuffers: {
    "index.html": planner.files[0].starter.replaceAll("{planner_title}", "My Homework Tracker")
      .replace("</header>", '</header>\n<form id="add-form"><input id="new-item" placeholder="Add something to do…" autocomplete="off" />\n<button id="add-btn" type="submit">Add</button></form>\n<ul id="list"></ul>'),
    "style.css": planner.files[1].starter.replace("{theme_color}", "#2F9E44"),
    "script.js": 'const list = document.getElementById("list");\nconst form = document.getElementById("add-form");\nform.addEventListener("submit", function (e) {\n  e.preventDefault();\n  const li = document.createElement("li");\n  li.textContent = document.getElementById("new-item").value;\n  list.appendChild(li);\n});\n',
    ...over,
  },
});
const plannerDone = planner.tasks.map((t: { id: string }) => t.id);

test("planner (web-app): the three saved files, placeholders filled, nothing invented", () => {
  const p = freezeWebApp(planner, planner.portfolio, plannerDone, plannerSaved({ "style.css": ":root { --theme: {theme_color}; }" }), ["Zoya Khan"], NOW, title);
  assert.ok(!("refused" in p), JSON.stringify(p));
  if ("refused" in p) return;
  assert.equal(p.kind, "web-app");
  assert.deepEqual(p.files.map((f) => f.name), ["index.html", "style.css", "script.js"]);
  assert.match(p.files[0].text, /<h1 id="title">My Homework Tracker<\/h1>/);
  assert.equal(p.files[1].text, ":root { --theme: #2F9E44; }", "a placeholder left in a buffer is filled from the pick");
  assert.equal(p.lessonTitle, "Build Your Planner");
});

test("planner: refusals the child can act on", () => {
  const f = (saved: unknown, done = plannerDone) => freezeWebApp(planner, planner.portfolio, done, saved as never, ["Zoya Khan"], NOW, title);
  assert.equal((f(plannerSaved(), ["the-chaos"]) as { refused: string }).refused, "not_finished");
  assert.equal((f(null) as { refused: string }).refused, "no_wall_copy");
  assert.equal((f(plannerSaved({ "index.html": "  " })) as { refused: string }).refused, "no_wall_copy");
  const named = f(plannerSaved({ "script.js": 'li.textContent = "Zoya\'s list";' })) as { refused: string; message: string };
  assert.equal(named.refused, "own_name");
  assert.match(named.message, /real name/);
  const big = f(plannerSaved({ "script.js": "x".repeat(20_001) })) as { refused: string };
  assert.equal(big.refused, "bad_wall_copy");
  const link = f(plannerSaved({ "index.html": '<h1>Hi</h1><img src="https://example.com/x.png">' })) as { refused: string; message: string };
  assert.equal(link.refused, "bad_wall_copy");
  assert.match(link.message, /another website/);
});

test("offWallReasons: catches ways out, not words a child types", () => {
  for (const bad of [
    "https://x.test", '<a href="#top">up</a>', '<img src="//x.test/p.png">', "<iframe></iframe>", '<meta http-equiv="refresh" content="0">',
    "window.location = 'x'", "top.location.href", "window.open('x')", "fetch('/api')", "new WebSocket(u)", "document.write(s)", "eval(s)", "import('x')", "Function('x')()",
  ]) assert.ok(offWallReasons(bad).length, bad);
  for (const ok of [
    planner.files[0].starter, planner.files[1].starter, "My location: the park", "Fetch the dog", "open my book", "form.addEventListener(\"submit\", function (e) {});", '<link rel="stylesheet" href="style.css" />',
  ]) assert.deepEqual(offWallReasons(ok), [], ok);
});
