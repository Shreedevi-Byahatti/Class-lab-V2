#!/usr/bin/env node
/**
 * lesson-consistency-check — cross-field comparisons that no other gate
 * makes (A, B, the carry ledger, C: manifest vs lesson file, and C2/C3/C5 +
 * the capstone slot: manifest vs catalog), because each involves two things that must AGREE and were never
 * compared to each other.
 *
 * Both exist because of defects that shipped through typecheck, build,
 * validate:lessons, check:teacher-key, test:client, eval:grader and eval:agent.
 *
 *   A · A CTA label may not name a file that does not exist.
 *       Fifteen of seventeen Module 7 code steps told the child to open
 *       "ask_json.py", "my_agent.py", "prompts.py". For a Python lesson the
 *       editor filename is hardcoded as `${task.id}.py`
 *       (ProjectWorkspacePage.tsx:531-536), so every one of those buttons
 *       opened a differently-named file. Nothing reads the label, so nothing
 *       complained.
 *
 *       COROLLARY, and it is an authoring rule this gate cannot enforce: a task
 *       id IS a child-visible filename. Name ids like files.
 *
 *   B · A declared output must be one the server will actually store.
 *       agent-l10-handover declared outputs.primary = "agent_card.txt". The
 *       code-output route allowlists images and PDF only; text/plain is
 *       excluded deliberately, because the bucket is public-read and a
 *       client-chosen text content type is a hosting surface. So the module's
 *       whole portfolio artifact could never have persisted, and the Output
 *       panel read 0 after a passing run.
 *
 * WHY THIS READS THE ALLOWLIST OUT OF THE API SOURCE INSTEAD OF RESTATING IT.
 * A second copy is a second thing to forget. Exporting a named constant from
 * api/ would be cleaner still, but api/ is deploy-affecting under CLAUDE.md §2
 * and this gate is tooling — widening the blast radius of a checker to tidy a
 * constant is the wrong trade. The anchor here is SEMANTIC, not positional:
 * play.routes.ts holds two mimeType enums and we take the one that allows PDF,
 * which is the code-output route by definition. If that stops being true the
 * gate fails loudly rather than silently reading the wrong list.
 *
 *   node scripts/lesson-consistency-check.mjs
 */
import { readFile, readdir } from "node:fs/promises";
import { checkPortfolioPieces } from "./portfolio-piece-check.mjs";

const PROJ = new URL("../client/src/data/projects/", import.meta.url);
const ROUTES = new URL("../api/_routes/play.routes.ts", import.meta.url);

const problems = [];

/* ── the allowlist, read from the route that stores code outputs ─────────── */
const src = await readFile(ROUTES, "utf8");
const enums = [...src.matchAll(/mimeType:\s*z\.enum\(\[([^\]]+)\]\)/g)]
  .map((m) => m[1].replace(/["'\s]/g, "").split(",").filter(Boolean));
const codeOutputMimes = enums.filter((e) => e.includes("application/pdf"));
if (codeOutputMimes.length !== 1) {
  console.error(
    `✗ cannot identify the code-output mime allowlist in play.routes.ts: ` +
      `${codeOutputMimes.length} of ${enums.length} enums allow application/pdf. ` +
      `This gate anchors on "the enum that allows PDF"; fix the anchor rather than deleting the check.`,
  );
  process.exit(1);
}
const ALLOWED = new Set(codeOutputMimes[0]);
const EXT_MIME = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  webp: "image/webp", gif: "image/gif", pdf: "application/pdf",
  txt: "text/plain", json: "application/json", md: "text/markdown",
  html: "text/html", csv: "text/csv",
};

let labelsChecked = 0;
let outputsChecked = 0;
let carriesChecked = 0;
// Every lesson by id, so a carryFiles reference can be resolved to the lesson
// that is supposed to write the file.
const byId = {};
for (const f of (await readdir(PROJ)).filter((n) => n.endsWith(".json"))) {
  try {
    const l = JSON.parse(await readFile(new URL(f, PROJ), "utf8"));
    if (l && l.id) byId[l.id] = l;
  } catch { /* the per-lesson loop reports unreadable files */ }
}

for (const f of (await readdir(PROJ)).filter((n) => n.endsWith(".json"))) {
  let lesson;
  try { lesson = JSON.parse(await readFile(new URL(f, PROJ), "utf8")); } catch { continue; }
  if (!lesson || !Array.isArray(lesson.tasks)) continue;

  /* ── A · CTA labels ──────────────────────────────────────────────────── */
  const webFiles = new Set((lesson.files ?? []).map((x) => x.name));
  for (const t of lesson.tasks) {
    const label = t.cta?.label;
    if (!label) continue;
    const named = label.match(/([\w.-]+\.(?:py|js|html|css|txt|pdf))/);
    if (!named) continue;
    labelsChecked += 1;
    const file = named[1];
    if (lesson.runtime === "web") {
      // web lessons address files by name; the step declares which one.
      const ok = webFiles.has(file) || t.cta?.openFile === file;
      if (!ok) problems.push(`${lesson.id}/${t.id}: cta label says "${file}", which is not one of this lesson's files`);
      continue;
    }
    if (t.starterCode === undefined) {
      problems.push(`${lesson.id}/${t.id}: cta label names "${file}" but this step has no code file`);
      continue;
    }
    const real = `${t.id}.${(t.language ?? "python") === "python" ? "py" : "js"}`;
    if (file !== real) {
      problems.push(
        `${lesson.id}/${t.id}: cta label says "${file}" but the editor opens "${real}". ` +
          `The filename is derived from the task id, so the label must match it.`,
      );
    }
  }

  /* ── B · the declared artifact, IF the lesson's code produces it ──────── */
  // outputs.primary is DISPLAY COPY ("Ships as robo-big-day-out.app",
  // ProjectBriefPage.tsx:123), not a filename contract — a blockly lesson names
  // a thing, not a file. So gating on it alone is wrong and fires on prod
  // lessons that ship fine.
  //
  // The real signal is a validator FILE ASSERTION: files_exist / file_min_bytes
  // / png_valid / pdf_valid name a file the step must actually write, and the
  // run path then tries to save every produced file with its real mime
  // (ProjectWorkspacePage.tsx:978-984). A produced file whose mime the route
  // refuses is an artifact the child can never keep.
  const produced = new Set();
  for (const t of lesson.tasks) {
    for (const clause of (t.validator ?? "").split(" && ")) {
      const [op, payload = ""] = clause.split(":");
      if (!["files_exist", "file_min_bytes", "png_valid", "pdf_valid", "gif_min_frames"].includes(op)) continue;
      for (const part of payload.split(",")) {
        const name = part.trim();
        if (/\.\w+$/.test(name)) produced.add(name);
      }
    }
  }
    // ── THE LEDGER: every carryFiles.from must name a real lesson, and some
  //    step of it must actually write the file. A typo here is silent: the
  //    carry simply never happens and the child is handed a blank card in a
  //    lesson that says it is finishing last week's work.
  for (const c of lesson.carryFiles ?? []) {
    carriesChecked += 1;
    const src = byId[c.from];
    if (!src) {
      problems.push(`${lesson.id}: carryFiles names "${c.from}", which is not a lesson`);
      continue;
    }
    const writes = (src.tasks ?? []).some(
      (t) => (t.intendedSolution ?? "").includes(c.file) || (t.starterCode ?? "").includes(c.file),
    );
    if (!writes) {
      problems.push(`${lesson.id}: carries "${c.file}" from ${c.from}, but no step there writes it`);
    }
  }

for (const name of produced) {
    outputsChecked += 1;
    const ext = (name.split(".").pop() ?? "").toLowerCase();
    const mime = EXT_MIME[ext];
    const isDeclared = lesson.outputs?.primary === name;
    if (!mime) {
      problems.push(`${lesson.id}: a step produces "${name}" and ".${ext}" maps to no known type`);
    } else if (!ALLOWED.has(mime)) {
      const why = isDeclared
        ? `This lesson DECLARES it as its output, so its portfolio artifact would never arrive.`
        : `It will fail to save on every run.`;
      problems.push(
        `${lesson.id}: a step produces "${name}" (${mime}), which the code-output route will NOT store. ` +
          `Allowed: ${[...ALLOWED].join(", ")}. ${why}`,
      );
    }
  }
}

/* ── C · a module manifest must agree with its lesson files ─────────────── */
// The manifest is what a TEACHER reads on the module page; the lesson file is
// what a child plays. Nothing compared them, so renaming a lesson left the
// module page advertising the old title, concept and summary. Caught only by
// opening the page.
const MODDIR = new URL("../client/src/data/modules/", import.meta.url);
let manifestLessons = 0;
for (const f of (await readdir(MODDIR)).filter((n) => n.endsWith(".json"))) {
  let mod;
  try { mod = JSON.parse(await readFile(new URL(f, MODDIR), "utf8")); } catch { continue; }
  for (const l of mod.lessons ?? []) {
    // A "placeholder" entry is a deliberate coming-soon row; it may name a
    // projectId that does not exist yet (tiny-l10-capstone does).
    if (!l.projectId || l.status === "placeholder") continue;
    manifestLessons += 1;
    let lesson;
    try { lesson = JSON.parse(await readFile(new URL(`${l.projectId}.json`, PROJ), "utf8")); }
    catch { problems.push(`${mod.id}: lesson ${l.n} is not a placeholder but names projectId "${l.projectId}", which has no lesson file`); continue; }
    // Two shipped conventions, neither of them drift: the lesson file may lead
    // with "Lesson N · " (the module page renders the number itself) and may
    // end with an emoji. Strip both, then the names must match.
    const clean = (lesson.title || "")
      .replace(/^\s*Lesson\s+\d+\s*[·:\-]\s*/iu, "")
      .replace(/\s*\p{Extended_Pictographic}[\uFE0F\u200D\p{Extended_Pictographic}]*\s*$/u, "")
      .trim();
    if (l.title && clean && l.title.trim() !== clean) {
      problems.push(`${mod.id}: lesson ${l.n} is "${l.title}" in the module manifest but "${clean}" in the lesson file — the module page would advertise the wrong name`);
    }
  }
}

/* ── C2, C3, C5 + the capstone slot (SPEC §8.2; SYNC "reply on PIECE-CONTRACT" 2) ── */
// The module page and /home read BOTH the manifest (what a module promises,
// in order) and the catalog (what is published). Nothing compared their
// ORDER, so a manifest could advertise lessons the catalog does not have, or
// in a different order, and the "Lesson 4" a child saw would not be the
// fourth lesson they were given. The schema itself (data/modules/schema.ts)
// is parsed by validate-lessons.ts; these are the cross-file rules.
//
//   C2  the catalog module's lessonIds equal, in order, the manifest rows
//       that are open, or that name a lesson the catalog lists (a
//       teacher-preview file under a placeholder row, doodle-l10-expo).
//       Both directions: no catalog lesson missing from the manifest, no open
//       row missing from the catalog.
//   C3  every skills[].lesson names an existing row.
//   C5  when the manifest's last row is open, it is the catalog's last lesson.
//   SLOT (paid modules) at most one kind:"project" row; when its lesson file
//       exists and carries a `portfolio` block, its role is "capstone"; no
//       other lesson of the module carries role "capstone". A slot file with
//       no block yet is a WARNING: finalLessonOf reads it as coming,
//       no-piece-spec, which is honest. The block's own shape is portfolio's
//       check (scripts/portfolio-piece-check.mjs), called once below (PIECES).
const CATALOG = JSON.parse(await readFile(new URL("../client/src/data/catalog.generated.json", import.meta.url), "utf8"));
const catModule = new Map(CATALOG.modules.map((m) => [m.id, m]));
const warnings = [];
let c2Modules = 0;
let slotModules = 0;
let skillsChecked = 0;
for (const f of (await readdir(MODDIR)).filter((n) => n.endsWith(".json"))) {
  let mod;
  try { mod = JSON.parse(await readFile(new URL(f, MODDIR), "utf8")); } catch (e) { problems.push(`${f}: unreadable (${e.message})`); continue; }
  const rows = mod.lessons ?? [];
  const cat = catModule.get(mod.id);

  // C3
  const ns = new Set(rows.map((l) => l.n));
  for (const s of mod.skills ?? []) {
    skillsChecked += 1;
    if (!ns.has(s.lesson)) problems.push(`${mod.id}: skill "${s.text}" names lesson ${s.lesson}, which is not a row (C3)`);
  }

  if (!cat) {
    problems.push(`${mod.id}: manifest has no catalog module of that id (catalog/modules.json)`);
    continue;
  }
  c2Modules += 1;
  const catIds = cat.lessonIds;
  const catSet = new Set(catIds);

  // C2
  const manifestSeq = rows.filter((l) => l.projectId && (l.status === "open" || catSet.has(l.projectId))).map((l) => l.projectId);
  for (const id of catIds) {
    if (!manifestSeq.includes(id)) problems.push(`${mod.id}: catalog lesson "${id}" has no row in the manifest (C2)`);
  }
  for (const l of rows) {
    if (l.status === "open" && l.projectId && !catSet.has(l.projectId)) {
      problems.push(`${mod.id}: row ${l.n} is open with "${l.projectId}", which the catalog module does not list (C2)`);
    }
  }
  if (manifestSeq.length === catIds.length && manifestSeq.some((id, i) => id !== catIds[i])) {
    problems.push(`${mod.id}: manifest order [${manifestSeq.join(", ")}] differs from catalog order [${catIds.join(", ")}] (C2)`);
  }

  // C5
  const last = rows[rows.length - 1];
  if (last && last.status === "open" && last.projectId !== catIds[catIds.length - 1]) {
    problems.push(`${mod.id}: the last row is open with "${last.projectId}" but the catalog's last lesson is "${catIds[catIds.length - 1]}" (C5)`);
  }

  // SLOT
  if (cat.audience !== "paid") continue;
  slotModules += 1;
  const slots = rows.filter((l) => l.kind === "project");
  if (slots.length > 1) problems.push(`${mod.id}: ${slots.length} kind:"project" rows (${slots.map((l) => l.n).join(", ")}); a paid module has one capstone slot`);
  if (slots.length === 0) warnings.push(`${mod.id}: paid module with no kind:"project" (capstone slot) row; it will show no final`);
  const slotId = slots[0]?.projectId;
  if (slotId && byId[slotId]) {
    const role = byId[slotId].portfolio?.role;
    if (byId[slotId].portfolio === undefined) {
      warnings.push(`${mod.id}: slot lesson ${slotId} has no portfolio block yet; its final stays "coming" until the capstone marker lands`);
    } else if (role !== "capstone") {
      problems.push(`${mod.id}: slot lesson ${slotId} has portfolio.role "${role}"; the capstone slot's lesson must be role "capstone"`);
    }
  }
  const members = new Set([...catIds, ...rows.map((l) => l.projectId).filter(Boolean)]);
  for (const id of members) {
    if (id !== slotId && byId[id]?.portfolio?.role === "capstone") {
      problems.push(`${mod.id}: ${id} is marked portfolio.role "capstone" but is not the module's kind:"project" row; one capstone per paid module, on its slot row`);
    }
  }
}

/* ── PIECES: every lesson's `portfolio` block (portfolio-owned rules,
 *  docs/portfolio/PIECE-CONTRACT.md §2; scripts/portfolio-piece-check.mjs). ── */
const pieces = checkPortfolioPieces({ projects: byId, catalog: CATALOG });
const piecesMarked = Object.values(byId).filter((l) => l.portfolio !== undefined).length;
problems.push(...pieces.errors);
warnings.push(...pieces.warnings);

for (const w of warnings) console.warn(`  ! ${w}`);

if (problems.length) {
  console.error("\n✗ lesson consistency FAILED\n  - " + problems.join("\n  - ") + "\n");
  process.exit(1);
}
console.log(
  `✓ lesson consistency: ${labelsChecked} cta label(s) name their real file · ` +
    `${outputsChecked} declared output(s) are storable · ` +
    `${carriesChecked} carried file(s) resolve · ` +
    `${manifestLessons} manifest lesson(s) match their file · ` +
    `${c2Modules} manifest(s) agree with the catalog (C2, C5) · ` +
    `${skillsChecked} skill(s) name a row (C3) · ` +
    `${slotModules} paid module(s) checked for one capstone slot · ` +
    `${piecesMarked} portfolio piece(s) checked` +
    (warnings.length ? ` · ${warnings.length} warning(s)` : ""),
);
