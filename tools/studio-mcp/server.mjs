#!/usr/bin/env node
// Lesson Studio: a local MCP server (stdio, JSON-RPC 2.0, one message per line) with no dependencies.
// It holds the deck stage of the design order: the curriculum contract, the rules, the deck files and their checks,
// the picture AI probe, the critique trail, and publishing for Suneet's review. It never merges and never touches
// production code or data. Started by .mcp.json in any Claude Code session on this repo.
import { createInterface } from "node:readline";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { REVIEW_BASE, ROOT, checkModuleId, inside, lessonKey, moduleDir } from "./lib/paths.mjs";
import { effectiveModule, lessonContract, bandOf } from "./lib/curriculum.mjs";
import { KINDS, NOTES_MAX, benchmarkDeck, checkDeck, removeSlide, setDeck, writeSlides } from "./lib/deck.mjs";
import { previewDeck } from "./lib/preview.mjs";
import { probe } from "./lib/probe.mjs";
import { moduleStatus, recordCritique, lessonState } from "./lib/review.mjs";
import { currentBranch, getFeedback, publishForReview, saveWork, startSync, syncApprovals, workBranch } from "./lib/git.mjs";

const VERSION = "0.1.0";
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const M = { type: "string", description: "Curriculum V2 module id, e.g. AI02 or PY01" };
const L = { description: "Lesson: a number, or an id like AI02-N01 / PY01-L01", type: ["string", "number"] };

const RULES = {
  "deck-brief": (m) => {
    const p = join(moduleDir(m), "DECK-BRIEF.md");
    if (existsSync(p)) return readFileSync(p, "utf8");
    return `${m} has no DECK-BRIEF.md yet. Only AI02 has one (docs/curriculum-v2/modules/AI02/DECK-BRIEF.md), and it is written for Grades 1-2 and the picture AI. ` +
      `Before any ${m} slide: draft docs/curriculum-v2/modules/${m}/DECK-BRIEF.md from it (keep the format and process sections, rewrite the audience, words and truth rules for ${bandOf(m)}), and get Suneet's OK on it.`;
  },
  "lesson-rules": () => read("docs/LESSON-RULES.md"),
  "examples-brief": () => read("docs/ai-studio/g1-2/teach-the-machine-decks/EXAMPLES-BRIEF.md"),
  "addendum": () => read("docs/curriculum-v2/ADDENDUM.md"),
  "fact-check": () => read("docs/studio/AI02-FACT-CHECK.md"),
  "curriculum-readme": () => read("docs/curriculum-v2/README.md"),
};
const DOCS = ["MODULE-PLAN.md", "OPEN-QUESTIONS.md"];

const tools = [
  { name: "studio_start_here", description: "Call first in every session. Says what the Studio is for, how a deck goes from draft to Suneet's approval, and where every lesson of the module stands now (approvals are synced from GitHub).", inputSchema: { type: "object", properties: { module: M }, required: ["module"] },
    run: ({ module }) => {
      checkModuleId(module);
      let synced = [];
      try { const caught = startSync(module); if (caught) synced.push(caught); } catch (e) { synced.push(`git: ${String(e.message).slice(0, 120)}`); }
      try { synced.push(...syncApprovals(module)); } catch (e) { synced.push(`could not reach GitHub to sync approvals: ${String(e.message).slice(0, 120)}`); }
      const m = effectiveModule(module);
      const st = moduleStatus(module);
      return {
        studio: `Lesson Studio ${VERSION}. You plan the learning of ${module} (${m.module.Module}, ${m.lessons.length} lessons, band ${m.module.Band}) as teaching decks, one lesson at a time, for Suneet to review. Pass 1 is the learning deck; pass 2 (examples) starts only after Suneet merges pass 1.`,
        branch: currentBranch(), workBranch: workBranch(module), reviewBase: REVIEW_BASE,
        ...(currentBranch() === REVIEW_BASE ? { warning: `This session started on the review base (${REVIEW_BASE}). Studio work belongs on ${workBranch(module)}: the tools move it there when they save or publish, but a cloud session may only be allowed to push the branch it started on. If that push is refused, tell Suneet to start the next session on ${workBranch(module)}.` } : {}),
        steps: [
          "1. studio_get_rules deck-brief: read it whole, once per session.",
          "2. First time in the module: studio_write_doc MODULE-PLAN.md (the brief says what it holds).",
          "3. studio_get_curriculum for the lesson (the contract), and studio_get_benchmark_deck for format and pacing.",
          "4. studio_write_slides (several slides per call), studio_set_deck, studio_check_deck until no errors.",
          "5. studio_probe_ai for every AI answer you mention (picture AI modules).",
          "6. studio_preview_deck, then Read all-slides.jpg (and single shots where needed) and fix what you see.",
          "7. A fresh sub-agent critiques; studio_record_critique; fix and re-check until the verdict is pass.",
          "8. studio_publish_for_review, give Suneet the link, stop. Next session: studio_get_feedback first.",
          "Any time, and always before you stop: studio_save_work (commits and pushes the work branch; no PR).",
        ],
        lessons: m.lessons.map((l) => {
          const k = lessonKey(l["Lesson #"]);
          const s = st.lessons[k];
          return `${l["Lesson ID"]} ${l.Title}: ${s ? `${s.pass} pass, ${s.state}` : "not started"}`;
        }),
        synced, rulesOfTheHouse: "Never push or merge production (claude/relaxed-galileo-vspgn) or main. Only Suneet merges. No .env files, no keys. Pictures are listed, not generated, unless Suneet says so.",
      };
    } },
  { name: "studio_get_rules", description: "Read a rule document: deck-brief (the module's deck rules; read first), lesson-rules (docs/LESSON-RULES.md), examples-brief (pass 2), addendum (curriculum changes log), fact-check (AI02 vs the old module), curriculum-readme.", inputSchema: { type: "object", properties: { which: { type: "string", enum: Object.keys(RULES) }, module: M }, required: ["which"] },
    run: ({ which, module = "AI02" }) => ({ text: RULES[which](checkModuleId(module)) }) },
  { name: "studio_get_curriculum", description: "The curriculum contract, with the addendum applied (a changed skill shows changedBy and its original). With a lesson: that lesson's row, the full definition of each skill it uses, and the lessons before and after. Without: the module row and all lessons.", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module"] },
    run: ({ module, lesson }) => {
      if (lesson !== undefined) return lessonContract(module, lesson);
      const m = effectiveModule(module);
      return { module: m.module, lessons: m.lessons.map((l) => ({ id: l["Lesson ID"], title: l.Title, goal: l["Lesson goal"], newSkills: l["Skills taught for the first time"], piece: l["Project piece"] })), addendum: m.addendum };
    } },
  { name: "studio_get_benchmark_deck", description: "The old Teach the Machine decks (Module 8, lessons 1-10): the model for format, tone and pacing. Without slide: an outline (id, eyebrow, title, KEY line). With slide: that slide's full HTML. Not AI02's content.", inputSchema: { type: "object", properties: { lesson: { type: "number", minimum: 1, maximum: 10 }, slide: { type: "string" } }, required: ["lesson"] },
    run: ({ lesson, slide }) => benchmarkDeck(lesson, slide) },
  { name: "studio_write_doc", description: `Write a module document: ${DOCS.join(" or ")}. DECK-BRIEF.md is Suneet's and is not written here.`, inputSchema: { type: "object", properties: { module: M, name: { type: "string", enum: DOCS }, content: { type: "string" } }, required: ["module", "name", "content"] },
    run: ({ module, name, content }) => {
      if (!DOCS.includes(name)) throw new Error(`name must be one of ${DOCS.join(", ")}`);
      if (/—/.test(content)) throw new Error("em dash found: use a comma, colon or full stop");
      mkdirSync(moduleDir(module), { recursive: true });
      const p = inside(moduleDir(module), name);
      writeFileSync(p, content.trim() + "\n");
      return { written: relative(ROOT, p) };
    } },
  { name: "studio_write_slides", description: `Write (or replace) slides, several per call. Each html is exactly one <section id="<id>" data-kind="<kind>" ...> (kind: ${KINDS.join(", ")}) with the teacher notes <aside> (first line KEY: ...) as its last child. The teaching goes ON the slide: a teach slide shows the term, a short definition, one example and a figure, key words bold; the notes keep only the teacher's moves (ASK, DO, WATCH FOR, STRETCH, MINUTES; no SAY lines; at most ${NOTES_MAX} characters). A slide that breaks a rule is refused with the reasons; the others are written.`, inputSchema: { type: "object", properties: { module: M, lesson: L, slides: { type: "array", items: { type: "object", properties: { id: { type: "string" }, html: { type: "string" } }, required: ["id", "html"] } } }, required: ["module", "lesson", "slides"] },
    run: ({ module, lesson, slides }) => writeSlides(module, lesson, slides) },
  { name: "studio_remove_slide", description: "Delete one slide file (and take it out of the order with studio_set_deck).", inputSchema: { type: "object", properties: { module: M, lesson: L, id: { type: "string" } }, required: ["module", "lesson", "id"] },
    run: ({ module, lesson, id }) => removeSlide(module, lesson, id) },
  { name: "studio_set_deck", description: "Write deck.json: the title, the slide order, and the sections ({sN: {description, start}}; the first starts at the cover). Fonts and format come from the benchmark template.", inputSchema: { type: "object", properties: { module: M, lesson: L, title: { type: "string" }, order: { type: "array", items: { type: "string" } }, sections: { type: "object" } }, required: ["module", "lesson", "title", "order"] },
    run: ({ module, lesson, title, order, sections }) => setDeck(module, lesson, title, order, sections) },
  { name: "studio_check_deck", description: "Check the whole deck: every slide, the order, the shape the brief asks for. Errors must be fixed before review; warnings are for judgment.", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module", "lesson"] },
    run: ({ module, lesson }) => checkDeck(module, lesson) },
  { name: "studio_preview_deck", description: "Build the deck's viewer (index.html, slides with notes) and a screenshot of every slide, and list anything that leaves the slide. Then Read each shot. Installs dependencies on first use (about a minute).", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module", "lesson"] },
    run: ({ module, lesson }) => previewDeck(module, lesson) },
  { name: "studio_probe_ai", description: "Ask the real picture AI (the engine the lessons run). drawings: \"pack/card\" ids or {id, doodle: strokes of [x,y] in 0..1}. transforms: as drawn, turned right, upside down, turned left, tilted, mirrored, squashed flat, squashed thin, tiny, wobbly, very wobbly. ai: prepared AIs (pack ids; default doodle-l1-teacher and doodle-practice). Returns what it says, the example it was most like, and nearTie. {list: true} lists every pack and its cards.", inputSchema: { type: "object", properties: { list: { type: "boolean" }, ai: { type: "array", items: { type: "string" } }, classes: { type: "array", items: { type: "string" } }, drawings: { type: "array" }, transforms: { type: "array", items: { type: "string" } } } },
    run: (args) => probe(args) },
  { name: "studio_record_critique", description: "Record a critique of the lesson's current pass. verdict: pass | fix and recheck | rework. findings: [{severity: P0|P1|P2, slide, finding, fix}]. resolves: ids of earlier findings this re-check confirms fixed. Writes critiques/<lesson>-<pass>-<n>.md. Publishing needs a last verdict of pass with no P0/P1 open.", inputSchema: { type: "object", properties: { module: M, lesson: L, reviewer: { type: "string" }, verdict: { type: "string", enum: ["pass", "fix and recheck", "rework"] }, summary: { type: "string" }, findings: { type: "array", items: { type: "object" } }, resolves: { type: "array", items: { type: "string" } } }, required: ["module", "lesson", "reviewer", "verdict"] },
    run: ({ module, lesson, ...c }) => recordCritique(module, lesson, c) },
  { name: "studio_status", description: "Where each lesson of the module stands: pass, state, open findings, critiques, PRs, approvals.", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module"] },
    run: ({ module, lesson }) => (lesson !== undefined ? lessonState(module, lesson) : moduleStatus(module)) },
  { name: "studio_publish_for_review", description: `Commit this module's studio files, push the work branch (agent/studio-<module>) and open or update a PR to ${REVIEW_BASE} for Suneet. Refuses protected branches, decks with errors, decks not previewed, and lessons without a passing critique. Never merges. message: the commit message, ending with your session's commit attribution lines. footer: your session's PR attribution lines. notes: your report (see the brief, step 7).`, inputSchema: { type: "object", properties: { module: M, lessons: { type: "array", items: L }, message: { type: "string" }, title: { type: "string" }, notes: { type: "string" }, footer: { type: "string" }, dry_run: { type: "boolean", description: "Run every check and show the PR body without committing or pushing" } }, required: ["module", "lessons", "message", "notes"] },
    run: (args) => publishForReview(args) },
  { name: "studio_save_work", description: "Save unfinished work to GitHub: commit this module's studio files and push the work branch (agent/studio-<module>). No PR, nothing goes to Suneet. Use it before you stop and whenever the session asks you to push.", inputSchema: { type: "object", properties: { module: M, message: { type: "string", description: "Start with WIP; end with your session's commit attribution lines" } }, required: ["module", "message"] },
    run: (args) => saveWork(args) },
  { name: "studio_get_feedback", description: "Suneet's review of a studio PR: its state, reviews, line comments and thread. A merged PR approves the pass of its lessons. Without pr: the PR of the current branch.", inputSchema: { type: "object", properties: { module: M, pr: { type: "number" } }, required: ["module"] },
    run: (args) => getFeedback(args) },
];

// ---- JSON-RPC over stdio ----
const send = (msg) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...msg }) + "\n");
const asText = (v) => (typeof v === "string" ? v : JSON.stringify(v, null, 1));

async function handle(msg) {
  const { id, method, params } = msg;
  if (method === "initialize") {
    return send({ id, result: {
      protocolVersion: params?.protocolVersion || "2025-06-18",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "lesson-studio", version: VERSION },
      instructions: "Lesson Studio plans Codebr{AI}ns lessons as teaching decks for Suneet's review. Call studio_start_here with the module first. Never merge; never push production.",
    } });
  }
  if (method === "ping") return send({ id, result: {} });
  if (method === "tools/list") return send({ id, result: { tools: tools.map(({ run, ...t }) => t) } });
  if (method === "tools/call") {
    const tool = tools.find((t) => t.name === params?.name);
    if (!tool) return send({ id, error: { code: -32602, message: `Unknown tool ${params?.name}` } });
    try {
      const out = await tool.run(params.arguments ?? {});
      return send({ id, result: { content: [{ type: "text", text: asText(out) }] } });
    } catch (e) {
      return send({ id, result: { isError: true, content: [{ type: "text", text: String(e?.stderr || e?.message || e).slice(0, 4000) }] } });
    }
  }
  if (id !== undefined) send({ id, error: { code: -32601, message: `Method not found: ${method}` } });
}

const rl = createInterface({ input: process.stdin });
let queue = Promise.resolve();
rl.on("line", (line) => {
  if (!line.trim()) return;
  let msg;
  try { msg = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: "Parse error" } }); }
  queue = queue.then(() => handle(msg)).catch((e) => send({ id: msg.id ?? null, error: { code: -32603, message: String(e?.message || e) } }));
});
