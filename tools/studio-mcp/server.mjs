#!/usr/bin/env node
// Lesson Studio: a local MCP server (stdio, JSON-RPC 2.0, one message per line) with no dependencies.
// It holds the deck stage of the design order: the curriculum contract, the rules, the deck files and their checks,
// the picture AI probe, the critique trail, and publishing for Suneet's review. It never merges and never touches
// production code or data. Started by .mcp.json in any Claude Code session on this repo.
import { createInterface } from "node:readline";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { REVIEW_BASE, ROOT, checkModuleId, inside, lessonKey, moduleDir } from "./lib/paths.mjs";
import { checkStory, storySkeleton } from "./lib/story.mjs";
import { effectiveModule, lessonContract, bandOf } from "./lib/curriculum.mjs";
import { KINDS, NOTES_MAX, benchmarkDeck, checkDeck, removeSlide, setDeck, writeSlides } from "./lib/deck.mjs";
import { previewDeck } from "./lib/preview.mjs";
import { probe } from "./lib/probe.mjs";
import { checkExamples, pinExample } from "./lib/examples.mjs";
import { MODES, checkMode, logEvent, scorecardPath, writeScorecard } from "./lib/log.mjs";
import { LENSES, allModules, isPilot, moduleState, moduleSummary, recordModuleCritique, reopenIfDrifted, requireDocStage, requireOpen } from "./lib/module.mjs";
import { PASSES, approvePass, readyForReview } from "./lib/review.mjs";
import { moduleStatus, recordCritique, lessonState } from "./lib/review.mjs";
import { setupCheck } from "./lib/deps.mjs";
import { appStart, otherLessonsBranch, previewLocal, pushToStaging, stagingLink } from "./lib/app.mjs";
import { currentBranch, getFeedback, publishForReview, publishModule, saveWork, startSync, syncApprovals, syncModuleApproval, workBranch } from "./lib/git.mjs";

const VERSION = "0.2.0";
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
  "module-brief": () => read("docs/curriculum-v2/MODULE-BRIEF.md"),
  "lesson-rules": () => read("docs/LESSON-RULES.md"),
  "examples-brief": (m) => {
    const p = join(moduleDir(m), "EXAMPLES-BRIEF.md");
    return existsSync(p) ? readFileSync(p, "utf8") : `${m} has no EXAMPLES-BRIEF.md yet; this is the benchmark's, written for the old module. Its paths and scripts are the old laptop's: use studio_probe_ai, studio_draw and studio_pin_example instead.\n\n` + read("docs/ai-studio/g1-2/teach-the-machine-decks/EXAMPLES-BRIEF.md");
  },
  "addendum": () => read("docs/curriculum-v2/ADDENDUM.md"),
  "fact-check": () => read("docs/studio/AI02-FACT-CHECK.md"),
  "curriculum-readme": () => read("docs/curriculum-v2/README.md"),
};
const DOCS = ["MODULE-PLAN.md", "MODULE-STORY.md", "OPEN-QUESTIONS.md"];
/** Lesson tools work only for an open module, a lesson in its approved plan (docs/LESSON-RULES.md), and, on a
 *  lesson's own branch (agent/studio-<module>-nNN), only for that lesson: one lesson per branch. */
const gated = (fn) => (args) => {
  const lessons = args.lessons ?? [args.lesson];
  for (const l of lessons) requireOpen(args.module, l);
  for (const l of lessons) { const why = otherLessonsBranch(currentBranch(), args.module, l); if (why) throw new Error(why); }
  return fn(args);
};

const tools = [
  { name: "studio_start_here", description: "Call first in every session. Says which modules exist and their stage (G1 learning plan, G2 story and project, G3 stress test, open for lessons), syncs Suneet's approvals from GitHub, and gives the next steps for this module.", inputSchema: { type: "object", properties: { module: M }, required: ["module"] },
    run: ({ module }) => {
      checkModuleId(module);
      const synced = [];
      const note = (f, label) => { try { const r = f(); if (r) synced.push(...[].concat(r)); } catch (e) { synced.push(`${label}: ${String(e.message).slice(0, 140)}`); } };
      note(() => startSync(module), "git");
      note(() => syncModuleApproval(module), "module approval");
      note(() => syncApprovals(module), "lesson approvals");
      note(() => reopenIfDrifted(module), "curriculum");
      const m = effectiveModule(module);
      const sum = moduleSummary(module);
      const st = moduleStatus(module);
      const moduleSteps = [
        "1. studio_get_rules module-brief: read it whole. It says what each gate must contain and how it is checked.",
        "2. studio_get_curriculum (the module, then each lesson), the addendum and the fact check: the evidence.",
        "3. Write the gate's document with studio_write_doc (G1: MODULE-PLAN.md; G2 and G3: MODULE-STORY.md, starting from studio_check_story skeleton: true; every write returns the story check, and its errors block publishing).",
        `4. Fresh critic sub-agents critique it: studio_record_module_critique (G3 needs three: ${LENSES.join(", ")}). Fix until each passes.`,
        "5. studio_publish_module, give Suneet the link, stop. His merge approves the gate.",
      ];
      const lessonSteps = [
        "1. studio_get_rules deck-brief: read it whole, once per session.",
        `2. studio_get_curriculum for the lesson, and the approved MODULE-PLAN.md: its section 5 block for this lesson is the lesson's plan, and it wins where the curriculum row differs.${existsSync(join(moduleDir(module), "MODULE-STORY.md")) ? " Also the approved MODULE-STORY.md." : ""} The lessons Suneet has already approved (decks/NN/ in this module) are the standard: read them before writing.`,
        "3. studio_write_slides (several slides per call), studio_set_deck, studio_check_deck until no errors.",
        "4. studio_probe_ai for every AI answer you mention (picture AI modules).",
        "5. studio_preview_deck, then Read all-slides.jpg (and single shots where needed) and fix what you see.",
        "6. A fresh sub-agent critiques; studio_record_critique; fix and re-check until the verdict is pass.",
        `7. studio_advance through every pass, the last one too: then the slides are done. Nobody approves slides (Suneet, 2026-12-08): the checks and the critic are their review. studio_save_work. (The pilot, ${sum.pilot}, was reviewed pass by pass.)`,
        "Pass 2 (examples): studio_get_rules examples-brief; studio_draw real drawings; studio_pin_example every answer a slide prints.",
        "8. The lesson in the app: studio_app_start, then build the lesson in the folder it gives (AI02 N01 is the reference). studio_preview_local and play it yourself, every step, with wrong answers too. The child's work must be saved for the portfolio piece the plan names (MODULE-PLAN section 2); the portfolio pages themselves are Suneet's.",
        "9. studio_push_to_staging (it runs every check first, then pushes and opens one draft PR), then studio_staging_link: send that link to the teacher. Teacher feedback: fix it in the same folder, preview, push again, send the new link. When the teacher is happy, stop: Suneet reviews the staging link and merges.",
      ];
      return {
        studio: `Lesson Studio ${VERSION}. ${module} is ${m.module.Module} (${m.lessons.length} lessons, band ${m.module.Band}).`,
        modules: allModules(), module: sum,
        branch: currentBranch(), branches: `one per lesson: ${workBranch(module)}-nNN (e.g. ${workBranch(module)}-n03); the module plan: ${workBranch(module)}-module`, reviewBase: REVIEW_BASE,
        ...(currentBranch() === REVIEW_BASE ? { warning: `This session started on the review base (${REVIEW_BASE}). Studio work belongs on a lesson's own branch (${workBranch(module)}-nNN): the tools move it to ${workBranch(module)} when they save or publish, but a cloud session may only be allowed to push the branch it started on. If that push is refused, tell Suneet to start the next session on ${workBranch(module)}.` } : {}),
        steps: [...(sum.open ? lessonSteps : moduleSteps), "Any time, and always before you stop: studio_save_work (commits and pushes the work branch; no PR)."],
        lessons: sum.open ? m.lessons.map((l) => {
          const k = lessonKey(l["Lesson #"]);
          const s = st.lessons[k];
          return `${l["Lesson ID"]} ${l.Title}${k === sum.pilot ? " (pilot)" : ""}: ${s ? `${s.pass} pass, ${s.state}` : "not started"}`;
        }) : `Lessons wait until ${module} is open.`,
        synced, scorecard: scorecardPath(module), setup: setupCheck(),
        rulesOfTheHouse: "Never push or merge production (claude/relaxed-galileo-vspgn) or main. Only Suneet merges, and only his merges count as approval. No .env files, no keys. Pictures are listed, not generated, unless Suneet says so.",
      };
    } },
  { name: "studio_get_rules", description: "Read a rule document: deck-brief (the module's deck rules; read first), lesson-rules (docs/LESSON-RULES.md), examples-brief (pass 2), addendum (curriculum changes log), fact-check (AI02 vs the old module), curriculum-readme.", inputSchema: { type: "object", properties: { which: { type: "string", enum: Object.keys(RULES) }, module: M }, required: ["which"] },
    run: ({ which, module = "AI02" }) => ({ text: RULES[which](checkModuleId(module)) }) },
  { name: "studio_get_curriculum", description: "The curriculum contract, with the addendum applied (a changed skill shows changedBy and its original). With a lesson: that lesson's row, the full definition of each skill it uses, and the lessons before and after. Without: the module row and all lessons.", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module"] },
    run: ({ module, lesson }) => {
      if (lesson !== undefined) return lessonContract(module, lesson);
      const m = effectiveModule(module);
      return { ...(m.problems.length ? { addendumProblems: m.problems } : {}), module: m.module, lessons: m.lessons.map((l) => ({ id: l["Lesson ID"], title: l.Title, goal: l["Lesson goal"], newSkills: l["Skills taught for the first time"], piece: l["Project piece"] })), skills: m.skills.filter((s) => s["Module ID"] === module).map((s) => ({ id: s["Skill ID"], name: s["Skill name"], version: s.version, ...(s.added ? { added: true } : {}) })), addendum: m.addendum };
    } },
  { name: "studio_get_benchmark_deck", description: "The old Teach the Machine decks (Module 8, lessons 1-10): the model for format, tone and pacing. Without slide: an outline (id, eyebrow, title, KEY line). With slide: that slide's full HTML. Not AI02's content.", inputSchema: { type: "object", properties: { lesson: { type: "number", minimum: 1, maximum: 10 }, slide: { type: "string" } }, required: ["lesson"] },
    run: ({ lesson, slide }) => benchmarkDeck(lesson, slide) },
  { name: "studio_write_doc", description: `Write a module document: ${DOCS.join(" or ")}. DECK-BRIEF.md is Suneet's and is not written here.`, inputSchema: { type: "object", properties: { module: M, name: { type: "string", enum: DOCS }, content: { type: "string" } }, required: ["module", "name", "content"] },
    run: ({ module, name, content }) => {
      if (!DOCS.includes(name)) throw new Error(`name must be one of ${DOCS.join(", ")}`);
      requireDocStage(module, name);
      if (/—/.test(content)) throw new Error("em dash found: use a comma, colon or full stop");
      mkdirSync(moduleDir(module), { recursive: true });
      const p = inside(moduleDir(module), name);
      writeFileSync(p, content.trim() + "\n");
      // The story is checked on every write; a draft may have errors, but no gate can be sent to Suneet over them.
      return { written: relative(ROOT, p), ...(name === "MODULE-STORY.md" ? { storyCheck: checkStory(module) } : {}) };
    } },
  { name: "studio_check_story", description: "Check MODULE-STORY.md (G2 and G3) against the house rules in MODULE-BRIEF.md: the sections, the portfolio project's four lines, one block per lesson in the approved plan (a question card that asks, numbered captions of at most 10 words, the closing beat, next time, a piece added to the project that no other lesson adds), the variety table with no gaps, no Concy in AI02's lessons, no grade names, the banned words in child-facing lines. Errors block studio_publish_module; warnings are for the critics. With skeleton: true, returns an empty story in the shape the check reads.", inputSchema: { type: "object", properties: { module: M, skeleton: { type: "boolean" } }, required: ["module"] },
    run: ({ module, skeleton }) => (skeleton ? { text: storySkeleton(checkModuleId(module)) } : checkStory(checkModuleId(module), { lessons: moduleState(module).lessons ?? undefined })) },
  { name: "studio_write_slides", description: `Write (or replace) slides, several per call. Each html is exactly one <section id="<id>" data-kind="<kind>" ...> (kind: ${KINDS.join(", ")}) with the teacher notes <aside> (first line KEY: ...) as its last child. The teaching goes ON the slide: a teach slide shows the term, a short definition, one example and a figure, key words bold; the notes keep only the teacher's moves (ASK, DO, WATCH FOR, STRETCH, MINUTES; no SAY lines; at most ${NOTES_MAX} characters). A slide that breaks a rule is refused with the reasons; the others are written.`, inputSchema: { type: "object", properties: { module: M, lesson: L, slides: { type: "array", items: { type: "object", properties: { id: { type: "string" }, html: { type: "string" } }, required: ["id", "html"] } } }, required: ["module", "lesson", "slides"] },
    run: gated(({ module, lesson, slides }) => writeSlides(module, lesson, slides)) },
  { name: "studio_remove_slide", description: "Delete one slide file (and take it out of the order with studio_set_deck).", inputSchema: { type: "object", properties: { module: M, lesson: L, id: { type: "string" } }, required: ["module", "lesson", "id"] },
    run: gated(({ module, lesson, id }) => removeSlide(module, lesson, id)) },
  { name: "studio_set_deck", description: "Write deck.json: the title, the slide order, and the sections ({sN: {description, start}}; the first starts at the cover). Fonts and format come from the benchmark template.", inputSchema: { type: "object", properties: { module: M, lesson: L, title: { type: "string" }, order: { type: "array", items: { type: "string" } }, sections: { type: "object" } }, required: ["module", "lesson", "title", "order"] },
    run: gated(({ module, lesson, title, order, sections }) => setDeck(module, lesson, title, order, sections)) },
  { name: "studio_check_deck", description: "Check the whole deck: every slide, the order, the shape the brief asks for. Errors must be fixed before review; warnings are for judgment.", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module", "lesson"] },
    run: ({ module, lesson }) => checkDeck(module, lesson) },
  { name: "studio_preview_deck", description: "Build the deck's viewer (index.html, slides with notes) and a screenshot of every slide, and list anything that leaves the slide. Then Read each shot. Installs dependencies on first use (about a minute).", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module", "lesson"] },
    run: ({ module, lesson }) => previewDeck(module, lesson) },
  { name: "studio_probe_ai", description: "Ask the real picture AI (the engine the lessons run). drawings: \"pack/card\" ids or {id, doodle: strokes of [x,y] in 0..1}. transforms: as drawn, turned right, upside down, turned left, tilted, mirrored, squashed flat, squashed thin, tiny, wobbly, very wobbly. ai: prepared AIs (pack ids; default doodle-l1-teacher and doodle-practice). rename: show its names differently, e.g. {\"circle\":\"Go\",\"triangle\":\"Stop\"} (the answer does not change, only its name). Returns what it says, the example it was most like, and nearTie (gap under 0.05). teach: extra examples taught on top of each AI, like a child's fix ([{drawing, name, transform}]). pen: stroke thickness of the drawings tested and taught (the child's pen is 1.9; default 1.4). {list: true} lists every pack and its cards.", inputSchema: { type: "object", properties: { list: { type: "boolean" }, ai: { type: "array", items: { type: "string" } }, classes: { type: "array", items: { type: "string" } }, drawings: { type: "array" }, transforms: { type: "array", items: { type: "string" } }, rename: { type: "object" }, teach: { type: "array", items: { type: "object" } }, pen: { type: "number" } } },
    run: (args) => probe(args) },
  { name: "studio_draw", description: "The <svg> of a real drawing (a pack card), with the same transform the probe uses, ready to paste into a slide: the picture on the slide is exactly the drawing that was tested. Carries data-drawing=\"pack/card\" so the deck knows which drawing it is. size: px, default 200 (at least about 180 for a drawing children must read).", inputSchema: { type: "object", properties: { drawing: { type: "string" }, transform: { type: "string" }, size: { type: "number" } }, required: ["drawing"] },
    run: ({ drawing, transform, size }) => probe({ draw: { drawing, transform, size } }) },
  { name: "studio_pin_example", description: "Probe one drawing and pin its answer to the slide that prints it (decks/NN/examples.json). Refused when it is a near tie, when the AI was taught that exact drawing, or when expect is given and the AI says something else. Returns the TEACHER-ONLY truth line for the slide's notes. Every AI answer a slide prints must be pinned; publishing re-runs every pin.", inputSchema: { type: "object", properties: { module: M, lesson: L, slide: { type: "string" }, drawing: { type: "string" }, transform: { type: "string" }, ai: { type: "string" }, rename: { type: "object" }, expect: { type: "string" } }, required: ["module", "lesson", "slide", "drawing"] },
    run: gated(({ module, lesson, ...pin }) => pinExample(module, lesson, pin)) },
  { name: "studio_check_examples", description: "Re-run every pinned answer of a deck on the real engine. Fails when any answer changed or became a near tie.", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module", "lesson"] },
    run: ({ module, lesson }) => checkExamples(module, lesson) },
  { name: "studio_record_critique", description: `Record a critique of the lesson's current pass. verdict: pass | fix and recheck | rework. findings: [{severity: P0|P1|P2, mode, slide, finding, fix}], where mode is the problem type: ${Object.entries(MODES).map(([k, v]) => `${k} ${v}`).join("; ")}. resolves: ids of earlier findings this re-check confirms fixed. Writes critiques/<lesson>-<pass>-<n>.md. Publishing needs a last verdict of pass with no P0/P1 open.`, inputSchema: { type: "object", properties: { module: M, lesson: L, reviewer: { type: "string" }, verdict: { type: "string", enum: ["pass", "fix and recheck", "rework"] }, summary: { type: "string" }, findings: { type: "array", items: { type: "object" } }, resolves: { type: "array", items: { type: "string" } } }, required: ["module", "lesson", "reviewer", "verdict"] },
    run: gated(({ module, lesson, ...c }) => recordCritique(module, lesson, c)) },
  { name: "studio_label_review", description: `Turn Suneet's review comments into labeled problems: one label per problem he raised, with its type (mode: ${Object.keys(MODES).join(", ")}) and severity. These labels are the right answers the critic is measured against on the scorecard, so label what he said, not what you think. by is "Suneet" for his comments, "builder" for a review from the Studio builder.`, inputSchema: { type: "object", properties: { module: M, lesson: L, pr: { type: "number" }, by: { type: "string" }, labels: { type: "array", items: { type: "object", properties: { mode: { type: "string" }, severity: { type: "string" }, note: { type: "string" } }, required: ["mode", "note"] } } }, required: ["module", "lesson", "pr", "labels"] },
    run: ({ module, lesson, pr, by = "Suneet", labels }) => ({ logged: labels.map((l) => logEvent(module, { event: "label", lesson, pr, by, mode: checkMode(l.mode), severity: l.severity ?? "P1", note: String(l.note).slice(0, 300) })).length, scorecard: scorecardPath(module) }) },
  { name: "studio_scorecard", description: "The module's scorecard (SCORECARD.md, rebuilt from runs.jsonl): every lesson's versions, words on slides and in notes, teacher-talk minutes, critic rounds and findings, Suneet's verdicts, whether the critic agreed with him, problems by type, and cost.", inputSchema: { type: "object", properties: { module: M }, required: ["module"] },
    run: ({ module }) => ({ path: scorecardPath(module), text: writeScorecard(checkModuleId(module)) }) },
  { name: "studio_status", description: "Where each lesson of the module stands: pass, state, open findings, critiques, PRs, approvals.", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module"] },
    run: ({ module, lesson }) => (lesson !== undefined ? lessonState(module, lesson) : moduleStatus(module)) },
  { name: "studio_publish_for_review", description: `Commit this module's studio files, push the work branch (agent/studio-<module>) and open or update a PR to ${REVIEW_BASE} for Suneet. Refuses protected branches, decks with errors, decks not previewed, and lessons without a passing critique. Never merges. message: the commit message, ending with your session's commit attribution lines. footer: your session's PR attribution lines. notes: your report (see the brief, step 7).`, inputSchema: { type: "object", properties: { module: M, lessons: { type: "array", items: L }, message: { type: "string" }, title: { type: "string" }, notes: { type: "string" }, footer: { type: "string" }, dry_run: { type: "boolean", description: "Run every check and show the PR body without committing or pushing" } }, required: ["module", "lessons", "message", "notes"] },
    run: gated((args) => publishForReview(args)) },
  { name: "studio_record_module_critique", description: `Record a critique of the module's current gate (G1 learning plan, G2 story and project, G3 stress test). G3 needs three critiques, one per lens: ${LENSES.join(", ")}. findings: [{severity: P0|P1|P2, mode, lesson, finding, fix}]. resolves: ids of earlier findings now fixed.`, inputSchema: { type: "object", properties: { module: M, reviewer: { type: "string" }, lens: { type: "string", enum: LENSES }, verdict: { type: "string", enum: ["pass", "fix and recheck", "rework"] }, summary: { type: "string" }, findings: { type: "array", items: { type: "object" } }, resolves: { type: "array", items: { type: "string" } } }, required: ["module", "reviewer", "verdict"] },
    run: ({ module, ...c }) => recordModuleCritique(module, c) },
  { name: "studio_publish_module", description: "Send the module's current gate to Suneet as one PR (to agent/studio-mcp). Refused until the gate's document exists and its critiques pass. Only Suneet's merge approves it; G3's merge opens the module for lessons. Never merges.", inputSchema: { type: "object", properties: { module: M, message: { type: "string" }, title: { type: "string" }, notes: { type: "string" }, footer: { type: "string" }, dry_run: { type: "boolean" } }, required: ["module", "message", "notes"] },
    run: (args) => publishModule(args) },
  { name: "studio_advance", description: "Move a lesson that is not the pilot to its next pass, once its deck checks are clean, its pinned answers hold and its last critique passed with no P0/P1 open. No PR: nobody approves slides (Suneet, 2026-12-08). At the last pass it finishes the slides; then the lesson is built in the app (studio_app_start). ", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module", "lesson"] },
    run: gated(({ module, lesson }) => {
      if (isPilot(module, lesson)) throw new Error(`Lesson ${lessonKey(lesson)} is the pilot: it goes to Suneet pass by pass (studio_publish_for_review).`);
      const why = [];
      const c = checkDeck(module, lesson);
      if (!c.ok) why.push(`check_deck: ${c.errors[0]}`);
      const ex = checkExamples(module, lesson);
      if (!ex.ok) why.push(`pins: ${ex.problems[0]}`);
      const r = readyForReview(module, lesson);
      if (!r.ready) why.push(...r.why);
      if (why.length) return { advanced: false, why };
      const from = r.state.pass;
      const now = approvePass(module, lesson, `checks+critic ${new Date().toISOString().slice(0, 10)}`);
      logEvent(module, { event: "advanced", lesson, pass: from, by: "checks and critic" });
      if (now.state === "done") return { advanced: true, from, slides: "done", next: "Save them (studio_save_work), then build the lesson in the app: studio_app_start (step 8). Nobody approves slides: the checks and the critic were their review." };
      return { advanced: true, from, now: now.pass, state: now.state };
    }) },
  { name: "studio_save_work", description: "Save unfinished work to GitHub: commit this module's studio files and push the work branch (agent/studio-<module>). No PR, nothing goes to Suneet. Use it before you stop and whenever the session asks you to push.", inputSchema: { type: "object", properties: { module: M, message: { type: "string", description: "Start with WIP; end with your session's commit attribution lines" } }, required: ["module", "message"] },
    run: (args) => saveWork(args) },
  { name: "studio_get_feedback", description: "Suneet's review of a studio PR: its state, reviews, line comments and thread. A merged PR approves the pass of its lessons. Without pr: the PR of the current branch.", inputSchema: { type: "object", properties: { module: M, pr: { type: "number" } }, required: ["module"] },
    run: (args) => getFeedback(args) },
  { name: "studio_app_start", description: "Start (or reopen) the lesson inside the app: a folder next to this repo on the lesson's app branch (agent/<module>-nNN-app), made from production, with dependencies installed and a pre-push guard that refuses production, main and staging. Build the lesson in that folder only.", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module", "lesson"] },
    run: gated((a) => appStart(a)) },
  { name: "studio_preview_local", description: "Open the lesson on this computer, OFFLINE: a fake database address (it can never reach production or staging), nothing saved, no AI. Returns http://localhost:<port>/projects/<id>?bypass=on. stop: true stops it.", inputSchema: { type: "object", properties: { module: M, lesson: L, port: { type: "number" }, stop: { type: "boolean" } }, required: ["module", "lesson"] },
    run: gated((a) => previewLocal(a)) },
  { name: "studio_push_to_staging", description: "Send the lesson to staging: runs the lesson-word check (no em dash, no he or she, no Concy, no grade, no other module), the module placement check (in its own module only, open on the module page, teacher-only while the module is unpublished), the teacher view check (every board records what the child did), typecheck, validate:lessons, test:client and build, and stops at the first failure. Then commits, pushes the lesson's agent/ branch and opens or updates ONE draft PR to production marked do-not-merge. Never pushes production, main or staging; never merges. message: the commit message, ending with your session's commit attribution lines. footer: your PR attribution lines. dry_run: checks only.", inputSchema: { type: "object", properties: { module: M, lesson: L, message: { type: "string" }, title: { type: "string" }, footer: { type: "string" }, dry_run: { type: "boolean" } }, required: ["module", "lesson"] },
    run: gated((a) => pushToStaging(a)) },
  { name: "studio_staging_link", description: "The link to send the teacher: the lesson on the staging app (staging database), read from the Vercel bot's comment on the lesson's draft PR. Never the classlab-brightchamps link: that build uses the live classroom database.", inputSchema: { type: "object", properties: { module: M, lesson: L }, required: ["module", "lesson"] },
    run: gated((a) => stagingLink(a)) },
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
