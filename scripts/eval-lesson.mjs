#!/usr/bin/env node
/**
 * Lesson eval flow — deep pedagogical + solvability checks beyond `validate:lessons`
 * (which covers Zod schema + conceptId registry). Run this on every new/edited lesson
 * so we never hand-check the same things again.
 *
 *   node scripts/eval-lesson.mjs <lesson-id | all>
 *   pnpm eval:lesson tiny-l3-loops
 *
 * Checks:  concept-registry linkage · coding-step completeness (hints/success/
 * intendedSolution/difficulty/toolbox) · MAZE BFS solvability (start→target) ·
 * time budget ≈ 45 · teacher-note coverage · arc sanity (hook + celebrate + cliffhanger).
 * Exit 1 if any FAIL.
 */
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PROJ = join(ROOT, "client/src/data/projects");
const PUBLIC = join(ROOT, "client/public");
const load = (p) => JSON.parse(readFileSync(p, "utf8"));

const registry = load(join(ROOT, "client/src/data/concepts/registry.json"));
const CONCEPTS = new Set((Array.isArray(registry) ? registry : registry.concepts ?? []).map((c) => c.id));
const FACETS = load(join(ROOT, "client/src/data/concepts/concept-facets.json"));
const coreFacets = (concept) => Object.entries(FACETS[concept] ?? {}).filter(([, v]) => v && v.core).map(([k]) => k);
const allFacets = (concept) => Object.keys(FACETS[concept] ?? {}).filter((k) => k !== "_doc");

const CODING = new Set(["practice", "guided", "debug", "create"]);
const MAZY = new Set(["maze", "scavenge"]);
// Step types allowed to show an empty right rail (no activity stage). The arc
// teach-family steps (unplugged bodies, reflect/discussion) are facilitated, not
// puzzles — they legitimately have no stage.
const EMPTY_RAIL_OK = new Set(["story", "unplugged", "reflect", "checkpoint", "celebrate"]);
// Lessons held to the "content-satisfaction" bar (arc shape · concept forced ·
// 2 checkpoints · art-dressed · Grade-1 copy). Every shipped tiny lesson is held
// to it — L6-L10 are being brought up to the same bar as L1-L5.
const isTiny = (id) => /^tiny-l\d+-/.test(id);
const BAR_LESSONS = new Set(["tiny-l1-signal", "tiny-l2-kitchen", "tiny-l3-loops", "tiny-l4-events", "tiny-l5-conditionals", "tiny-l6-variables", "tiny-l7-nested", "tiny-l8-combine", "tiny-l9-synthesis", "tiny-l10-capstone"]);
// A coding step "declares forcing" if its stageConfig sets any of these (or the
// lesson uses the real-time tap mechanic, which is forced by construction).
const FORCING_FIELDS = ["crashOnWall", "stealth", "gateCount", "maxBlocks", "requireBlockType"];

let hadFail = false;

function bfs(cfg) {
  const { cols, rows } = cfg.gridSize;
  const wall = new Set((cfg.obstacles ?? []).map((o) => `${o.x},${o.y}`));
  const s = cfg.startPos, t = cfg.targetPos;
  const key = (x, y) => `${x},${y}`;
  const seen = new Set([key(s.x, s.y)]);
  let q = [[s.x, s.y, 0]];
  while (q.length) {
    const [x, y, d] = q.shift();
    if (x === t.x && y === t.y) return d;
    // Moves: 4 cardinal steps + a rightward JUMP (+2 x, clears the tile ahead —
    // matches MazeStage.jump). Without the jump, jump-required levels look
    // unsolvable. The intermediate tile may be a wall — that's the point.
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [2, 0]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (wall.has(key(nx, ny)) || seen.has(key(nx, ny))) continue;
      seen.add(key(nx, ny)); q.push([nx, ny, d + 1]);
    }
  }
  return null;
}

// Simulate a move string ('r'/'l'/'u'/'d' + 'j' = jump +2 right) on a maze.
function mazeReaches(cfg, moves) {
  const { cols, rows } = cfg.gridSize;
  const wall = new Set((cfg.obstacles ?? []).map((o) => `${o.x},${o.y}`));
  let x = cfg.startPos.x, y = cfg.startPos.y; const t = cfg.targetPos;
  const ok = (a, b) => a >= 0 && b >= 0 && a < cols && b < rows && !wall.has(`${a},${b}`);
  for (const m of moves) {
    if (m === "r" && ok(x + 1, y)) x++;
    else if (m === "l" && ok(x - 1, y)) x--;
    else if (m === "u" && ok(x, y - 1)) y--;
    else if (m === "d" && ok(x, y + 1)) y++;
    else if (m === "j" && ok(x + 2, y)) x += 2;
  }
  return x === t.x && y === t.y;
}
// Does a NAIVE single-direction program win? (spam one direction; +jump for right)
function naiveWin(cfg) {
  const n = cfg.gridSize.cols + cfg.gridSize.rows;
  for (const [dir, ch] of [["right", "r"], ["left", "l"], ["up", "u"], ["down", "d"]])
    if (mazeReaches(cfg, ch.repeat(n))) return dir;
  if (mazeReaches(cfg, "rj".repeat(n))) return "right+jump";
  return null;
}
// Does the intended solution imply a TURN (so a straight line SHOULDN'T win)?
// Strict: needs ≥2 DISTINCT movement directions as whole words — so a straight
// stealth corridor ("move right" only) or a generic "the right blocks" is NOT
// mistaken for a turn.
function turnIntent(sol) {
  const s = (sol ?? "").toLowerCase();
  const dirs = new Set(["up", "down", "left", "right"].filter((d) => new RegExp(`\\b${d}\\b`).test(s)));
  return dirs.size >= 2;
}

function evalLesson(id) {
  const lesson = load(join(PROJ, `${id}.json`));
  const out = [];
  const add = (lvl, msg) => { out.push({ lvl, msg }); if (lvl === "FAIL") hadFail = true; };
  const tasks = lesson.tasks ?? [];

  // time budget
  const times = tasks.map((t) => t.estimatedMinutes).filter((x) => typeof x === "number");
  const total = times.reduce((a, b) => a + b, 0);
  if (times.length !== tasks.length) add("WARN", `${tasks.length - times.length} step(s) missing estimatedMinutes`);
  if (total < 40 || total > 55) add("WARN", `time budget ${total}m (want ~45)`); else add("PASS", `time budget ${total}m`);

  // arc sanity
  if (tasks[0]?.stepType !== "story") add("WARN", "first step is not a `story` hook");
  if (tasks.at(-1)?.stepType !== "celebrate") add("WARN", "last step is not a `celebrate`");
  const hasCliff = tasks.some((t) => (t.theory?.beats ?? []).some((b) => b.type === "cliffhanger"));
  if (!hasCliff) add("WARN", "no `cliffhanger` beat (hook into next lesson)");

  // difficulty ramp (core coding steps)
  const ramp = tasks.filter((t) => t.track !== "bonus" && CODING.has(t.stepType) && t.difficulty).map((t) => t.difficulty);
  if (ramp.length && !ramp.includes("hard")) add("WARN", "no `hard` core step — is there a real challenge peak?");

  // ── CONTENT-SATISFACTION BAR (all tiny lessons) ──────────────────────────
  if (BAR_LESSONS.has(id)) {
    const bardCoding = tasks.filter((t) => CODING.has(t.stepType));
    // A lesson that INTRODUCES a new concept (L1-L7) is held to the full
    // teaching shape (unplugged warm-up · create finish · forced concept).
    // Apply / synthesis / capstone lessons (L8-L10, no introducesConcept) reuse
    // prior concepts, so those concept-teaching artifacts are not required.
    const introducesNew = tasks.some((t) => t.introducesConcept);
    // Count guards against a reskin GRIND; a lesson with genuinely distinct
    // skill-arcs (e.g. L1 = commands + signal-drawing) may run higher. The
    // `variety` check above is the real reskin detector; keep this as a loose
    // ceiling (~8) so distinct puzzles aren't punished by count alone.
    if (bardCoding.length > 8) add("WARN", `bar: ${bardCoding.length} coding puzzles (that's a lot — make sure each is a DISTINCT skill, not a reskin)`);
    if (introducesNew && !tasks.some((t) => t.stepType === "unplugged")) add("WARN", "bar: no `unplugged` step (off-screen warm-up missing)");
    if (introducesNew && !tasks.some((t) => t.stepType === "create")) add("WARN", "bar: no `create` step (creative finish missing)");
    const hasReflect = tasks.some((t) => t.stepType === "reflect")
      || tasks.some((t) => (t.theory?.beats ?? []).some((b) => b.type === "recap"));
    if (!hasReflect) add("WARN", "bar: no `reflect` step / recap beat (no wrap-up)");
    // TWO checkpoints (quick-check mid + big-check late) for a concept lesson or
    // a long apply lesson; a short create-dominant capstone needs just one.
    const checkpoints = tasks.filter((t) => t.stepType === "checkpoint").length;
    const wantCheckpoints = introducesNew || tasks.length >= 9 ? 2 : 1;
    if (checkpoints < wantCheckpoints) add("WARN", `bar: only ${checkpoints} checkpoint(s) (want ${wantCheckpoints}${wantCheckpoints === 2 ? " — a mid quick-check + a late big-check" : ""})`);
    const forced = bardCoding.some((t) => FORCING_FIELDS.some((f) => (t.stageConfig ?? {})[f] != null))
      || tasks.some((t) => t.stageType === "sink");
    // Forcing only applies to a lesson that INTRODUCES a new concept (see above).
    if (introducesNew && !forced) add("WARN", "bar: concept NOT forced — no coding step sets crashOnWall/stealth/gateCount/maxBlocks/requireBlockType (a brute-force solution bypasses the concept)");
  }

  // ── L1-L5 REGRESSION GUARDS (the problem classes the multi-agent QA caught) ──
  if (isTiny(id)) {
    // kid-facing strings only (NOT author-facing teacherNote/intendedSolution).
    const kidText = [];
    for (const t of tasks) {
      if (t.instructions) kidText.push(t.instructions);
      if (t.success) kidText.push(t.success);
      for (const h of t.hints ?? []) kidText.push(h);
      for (const b of t.theory?.beats ?? []) {
        if (b.say) kidText.push(b.say);
        if (b.caption) kidText.push(b.caption);
        for (const o of b.options ?? []) { if (o.label) kidText.push(o.label); if (o.feedback) kidText.push(o.feedback); }
        for (const p of b.explainer?.points ?? []) kidText.push(p);
      }
    }
    // 1. Em-dashes in kid copy are banned (bundled-font / house consistency rule).
    const emd = kidText.filter((s) => s.includes("—")).length;
    if (emd) add("FAIL", `${emd} kid-facing string(s) contain an em-dash "—" (banned — use a comma or period)`);
    // 2. Referenced story images must exist on disk (no 404 placeholder on a shipped beat).
    for (const t of tasks) for (const b of t.theory?.beats ?? [])
      if (typeof b.image === "string" && b.image.startsWith("/") && !existsSync(join(PUBLIC, b.image)))
        add("WARN", `${t.id}: image ${b.image} missing on disk (404 placeholder) — add the PNG or switch the beat to a \`scene\``);
    // 3. Checkpoint answer-keys: exactly ONE correct option, every option has feedback
    //    (the L1 "every option correct:true" bug + empty-feedback gaps).
    for (const t of tasks) for (const b of t.theory?.beats ?? []) {
      const opts = Array.isArray(b.options) ? b.options : null;
      if (!opts || !opts.length) continue;
      const nCorrect = opts.filter((o) => o.correct === true).length;
      if (nCorrect !== 1) add("FAIL", `${t.id}: a question has ${nCorrect} \`correct:true\` option(s) (want exactly 1)`);
      for (const o of opts) if (!o.feedback) add("WARN", `${t.id}: option "${(o.label ?? "").slice(0, 24)}" has no feedback`);
    }
  }

  // ── COPY LENGTH (all lessons): kid-facing questions + options must stay short so
  //    they never wrap/overflow the card on small devices (the fluid font has a
  //    floor). Caps chosen above current content; a hard cap for new authoring. ──
  const stripMd = (s) => (s ?? "").replace(/\*\*/g, "").replace(/[*_`]/g, "").trim();
  const MAX_Q = 100, MAX_OPT = 60;
  for (const t of tasks) for (const b of t.theory?.beats ?? []) {
    if (!Array.isArray(b.options) || !b.options.length) continue;
    const qlen = stripMd(b.caption).length;
    if (qlen > MAX_Q) add("FAIL", `${t.id}: question is ${qlen} chars (max ${MAX_Q}) — too long, it wraps/overflows on small screens: "${stripMd(b.caption).slice(0, 48)}…"`);
    for (const o of b.options) {
      const olen = stripMd(o.label).length;
      if (olen > MAX_OPT) add("FAIL", `${t.id}: option is ${olen} chars (max ${MAX_OPT}) — too long for the option box: "${stripMd(o.label).slice(0, 48)}…"`);
    }
  }

  // ── CONCEPT-DEPTH: coverage + variety (catches "shallow/repetitive" lessons) ──
  const headline = tasks.find((t) => t.introducesConcept)?.introducesConcept;
  const coding = tasks.filter((t) => CODING.has(t.stepType));
  const coreCoding = coding.filter((t) => t.track !== "bonus");
  const covered = new Set(tasks.flatMap((t) => t.facets ?? []));
  if (headline && FACETS[headline]) {
    // COVERAGE — every core facet of the headline concept must be taught somewhere.
    for (const f of coreFacets(headline))
      if (!covered.has(f)) add("FAIL", `coverage: "${headline}" core facet "${f}" is never taught (shallow lesson)`);
    if (coding.length && ![...covered].some((f) => allFacets(headline).includes(f)))
      add("WARN", `no coding step declares a "${headline}" facet — add \`facets\` tags`);
    // unknown facet tags
    for (const t of tasks) for (const f of t.facets ?? [])
      if (!allFacets(headline).includes(f) && FACETS[headline]) add("WARN", `${t.id}: facet "${f}" not in "${headline}"'s facet list`);
  }
  // VARIETY — no single facet drilled to death; no near-identical solutions repeated.
  const facetCount = {};
  for (const t of coreCoding) for (const f of t.facets ?? []) facetCount[f] = (facetCount[f] ?? 0) + 1;
  for (const [f, n] of Object.entries(facetCount))
    if (n > 3) add("WARN", `variety: facet "${f}" is drilled in ${n} core steps (repetitive — vary it)`);
  const norm = (s) => (s ?? "").toLowerCase().replace(/\d+/g, "N").replace(/\s+/g, " ").trim();
  const solShapes = {};
  for (const t of coreCoding) { const k = norm(t.intendedSolution); if (k) solShapes[k] = (solShapes[k] ?? 0) + 1; }
  for (const [k, n] of Object.entries(solShapes))
    if (n > 2) add("WARN", `variety: ${n} core steps share the same solution shape "${k}" (too samey)`);

  for (const t of tasks) {
    const where = `${t.id}`;
    // concept linkage
    for (const c of t.conceptIds ?? []) if (!CONCEPTS.has(c)) add("FAIL", `${where}: conceptId "${c}" not in registry`);
    if (t.introducesConcept && !(t.conceptIds ?? []).includes(t.introducesConcept))
      add("WARN", `${where}: introducesConcept "${t.introducesConcept}" not in its conceptIds`);

    // EMPTY RIGHT RAIL — only story / checkpoint(mcq) / celebrate may have no
    // activity. A concept step must END on a guided demo the child then
    // attempts, so it needs a real stage. `stageType: "teach"` = no puzzle =
    // empty rail. (See CLAUDE.md content rules / L3 whats-a-loop.)
    // MATH worlds (pizza, cookie) run a living ambient scene in the rail on
    // EVERY step, including teach steps — the rail is never empty there, so
    // this check does not apply. See SproutSidebar's math-stage branches.
    const MATH_WORLD = new Set(["pizza", "cookie"]);
    if (t.stepType && !EMPTY_RAIL_OK.has(t.stepType) && !MATH_WORLD.has(lesson.stage)
        && (!t.stageType || t.stageType === "teach"))
      add("FAIL", `${where}: a "${t.stepType}" step has an EMPTY right rail (stageType "${t.stageType ?? "none"}") — only story/checkpoint/celebrate may. It must end on a guided demo the child then attempts.`);

    // INTERACTIVE DEMO — a step that INTRODUCES a concept must show the
    // "Let's try!" guided demonstration: at least one theory beat with a
    // `scene` (an interactive ConceptBeats animation) OR an `interaction`
    // (a V2 hands-on try-it panel — the child DOES the concept, which is a
    // stronger demonstration than watching a scene). Without either, the
    // concept panel falls back to a floating-placeholder + talking slide —
    // NOT a demonstration. Ideally the LAST such scene is a "-your-turn"
    // bridge that mirrors the child's first block before they attempt.
    if (t.introducesConcept && (t.theory?.beats?.length)) {
      const scenes = (t.theory.beats).map((b) => b.scene).filter(Boolean);
      const interactions = (t.theory.beats).map((b) => b.interaction).filter(Boolean);
      // V2.1: an `explainer.diagram` is a coded, animated teaching visual —
      // the concept debuts through it, not through a placeholder slide.
      const diagrams = (t.theory.beats).map((b) => b.explainer?.diagram).filter(Boolean);
      // A coded `figure` on a concept/question beat (ten-frame, number line,
      // equal-parts) is the same kind of artefact as an explainer diagram: the
      // concept debuts through a drawn visual, not a floating placeholder. It
      // is how a pre-reader lesson demonstrates at all, since it cannot use a
      // talking slide.
      const figures = (t.theory.beats).map((b) => b.figure).filter(Boolean);
      if (scenes.length === 0 && interactions.length === 0 && diagrams.length === 0 && figures.length === 0)
        add("FAIL", `${where}: introduces "${t.introducesConcept}" but has NO visual demo beat (scene / interaction / diagram) — renders as a placeholder, not a "Let's try" demonstration.`);
      else if (interactions.length === 0 && scenes.length > 0 && !scenes.some((s) => /your-turn|-demo$|^tiny-your-turn$/.test(s)))
        add("WARN", `${where}: has scene demos but none is a "-your-turn" handover — add the bridge that mirrors the child's first block.`);
    }

    // coding-step completeness
    if (CODING.has(t.stepType)) {
      if (!(t.hints?.length)) add("WARN", `${where}: coding step has no hints`);
      if (!t.success) add("WARN", `${where}: missing \`success\``);
      if (!t.intendedSolution) add("WARN", `${where}: missing \`intendedSolution\``);
      if (!t.difficulty) add("WARN", `${where}: missing \`difficulty\``);
      if (!t.toolbox && !lesson.toolbox) add("WARN", `${where}: no toolbox (task or lesson)`);
      if (!t.teacherNote) add("WARN", `${where}: coding step missing teacherNote`);
    }
    // teacher-note coverage on teaching beats
    for (const b of t.theory?.beats ?? []) {
      const teachy = ["story", "concept", "example", "unplugged", "demo", "question", "recap", "celebrate", "cliffhanger"];
      if ((b.type ? teachy.includes(b.type) : true) && !b.teacherNote)
        add("WARN", `${where}: a ${b.type ?? "beat"} beat has no teacherNote`);
    }

    // MAZE solvability
    if (MAZY.has(t.stageType) && t.stageConfig?.gridSize) {
      const d = bfs(t.stageConfig);
      if (d == null) add("FAIL", `${where}: maze UNSOLVABLE (start → target unreachable)`);
      else add("PASS", `${where}: maze solvable, shortest ${d} moves`);
      // The "order-again" class: solution intends a turn, but a naive straight
      // line still wins → the path isn't really forced.
      // (skip DRAW puzzles: winning = tracing the target shape, not reaching a
      //  target tile, so "a naive line reaches the target" is a false positive.)
      if (turnIntent(t.intendedSolution) && !t.stageConfig.drawTarget && !t.stageConfig.drawFree) {
        const nw = naiveWin(t.stageConfig);
        if (nw) add("WARN", `${where}: winnable by a naive "${nw}" line, but the solution intends a turn — is the path forced?`);
      }
    }

    // SINK solvability (L4 "Sink-Top Dash", world-triggered events): `walk`
    // takes Tiny to the exit tile (length-1); each hazard (drip / clutter) auto-
    // fires the rule the kid registered. Proves the walk + hazard placement.
    if (t.stageType === "sink" && t.stageConfig) {
      const cfg = t.stageConfig;
      const len = cfg.length ?? 0, exit = len - 1;
      const hazards = [...(cfg.drips ?? []), ...(cfg.clutter ?? [])].sort((a, b) => a - b);
      if (len < 2) add("FAIL", `${where}: sink length ${len} too short to cross`);
      else
        add("PASS", `${where}: sink solvable, walk reaches exit ${exit}, ${(cfg.drips ?? []).length} drip + ${(cfg.clutter ?? []).length} clutter to auto-react`);
      // hazards must sit on a middle tile (never on the start or the exit)
      for (const x of hazards)
        if (x <= 0 || x >= exit) add("WARN", `${where}: hazard at tile ${x} is on the start/exit (put it on tiles 1..${exit - 1})`);
    }
  }

  // report
  const fails = out.filter((o) => o.lvl === "FAIL"), warns = out.filter((o) => o.lvl === "WARN");
  const mark = fails.length ? "✗ FAIL" : warns.length ? "⚠ WARN" : "✓ PASS";
  console.log(`\n${mark}  ${id}  (${tasks.length} steps · ${fails.length} fail · ${warns.length} warn)`);
  for (const o of out) if (o.lvl !== "PASS") console.log(`   ${o.lvl === "FAIL" ? "✗" : "⚠"} ${o.msg}`);
  const passes = out.filter((o) => o.lvl === "PASS");
  if (passes.length) console.log(`   ✓ ${passes.map((p) => p.msg).join(" · ")}`);
}

const arg = process.argv[2] ?? "all";
const ids = arg === "all" ? load(join(PROJ, "index.json")) : [arg];
console.log(`Evaluating ${ids.length} lesson(s)…`);
for (const id of ids) { try { evalLesson(id); } catch (e) { hadFail = true; console.log(`\n✗ FAIL  ${id}: ${e.message}`); } }
console.log(hadFail ? "\n✗ eval FAILED\n" : "\n✓ eval passed (warnings are advisory)\n");
process.exit(hadFail ? 1 : 0);
