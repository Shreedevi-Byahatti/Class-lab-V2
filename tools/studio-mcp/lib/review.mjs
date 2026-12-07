// The review trail. A lesson's pass moves: draft -> fix / critiqued -> in review (PR open) -> approved (PR merged).
// The next pass starts only after Suneet approves this one (docs/LESSON-RULES.md, design order).
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { ROOT, lessonKey, moduleDir } from "./paths.mjs";
import { checkMode, logEvent } from "./log.mjs";

export const PASSES = ["learning", "examples"];
// One status file per lesson (decks/NN/status.json), so lessons made on separate branches (one branch per lesson,
// Suneet 2026-12-08) never clash when their pull requests merge. The old module-wide status.json is read as a fallback.
const lessonStatusFile = (m, k) => join(moduleDir(m), "decks", k, "status.json");
const legacyStatusFile = (m) => join(moduleDir(m), "status.json");
const today = () => new Date().toISOString().slice(0, 10);

export function readStatus(moduleId) {
  const legacy = existsSync(legacyStatusFile(moduleId)) ? JSON.parse(readFileSync(legacyStatusFile(moduleId), "utf8")).lessons ?? {} : {};
  const lessons = { ...legacy };
  const decks = join(moduleDir(moduleId), "decks");
  if (existsSync(decks)) for (const k of readdirSync(decks)) {
    const p = lessonStatusFile(moduleId, k);
    if (existsSync(p)) lessons[k] = JSON.parse(readFileSync(p, "utf8"));
  }
  return { module: moduleId, lessons };
}
export function lessonState(moduleId, lesson) {
  return readStatus(moduleId).lessons[lessonKey(lesson)] ?? { pass: "learning", state: "draft", findings: [], critiques: [], approved: [] };
}
export function setLessonState(moduleId, lesson, patch) {
  const k = lessonKey(lesson);
  const next = { ...lessonState(moduleId, lesson), ...patch, updated: today() };
  mkdirSync(join(moduleDir(moduleId), "decks", k), { recursive: true });
  writeFileSync(lessonStatusFile(moduleId, k), JSON.stringify(next, null, 2) + "\n");
  return next;
}

/** Write a critique file and fold its findings into the status. resolves: ids of earlier findings now fixed. */
export function recordCritique(moduleId, lesson, { reviewer, verdict, summary, findings = [], resolves = [] }) {
  const cur = lessonState(moduleId, lesson);
  if (!["pass", "fix and recheck", "rework"].includes(verdict)) throw new Error(`verdict must be "pass", "fix and recheck" or "rework"`);
  for (const f of findings) if (!["P0", "P1", "P2"].includes(f.severity) || !f.finding) throw new Error("each finding needs severity (P0, P1 or P2) and finding");
  const known = new Set((cur.findings ?? []).map((f) => f.id));
  for (const id of resolves) if (!known.has(id)) throw new Error(`resolves names ${id}, which is not an open finding of this lesson`);
  const k = lessonKey(lesson);
  const n = (cur.critiques?.length ?? 0) + 1;
  const earlier = (cur.findings ?? []).map((f) => (resolves.includes(f.id) ? { ...f, resolved: today() } : f));
  const fresh = findings.map((f, i) => ({ id: `${k}${cur.pass[0]}${n}.${i + 1}`, severity: f.severity, mode: checkMode(f.mode), slide: f.slide ?? "", finding: f.finding, fix: f.fix ?? "", resolved: false }));
  const dir = join(moduleDir(moduleId), "critiques");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${k}-${cur.pass}-${n}.md`);
  const cell = (s) => String(s).replace(/\|/g, "/").replace(/\n/g, " ");
  const lines = [
    `# ${moduleId} lesson ${k}: ${cur.pass} pass, critique ${n}`, "",
    `- **Reviewer:** ${reviewer || "(not given)"}`, `- **Date:** ${today()}`, `- **Verdict:** ${verdict}`,
    ...(resolves.length ? [`- **Resolves:** ${resolves.join(", ")}`] : []), "",
    ...(summary ? [summary, ""] : []),
    "| Id | Severity | Type | Slide | Finding | Fix |", "| --- | --- | --- | --- | --- | --- |",
    ...(fresh.length ? fresh.map((f) => `| ${f.id} | ${f.severity} | ${f.mode} | ${cell(f.slide)} | ${cell(f.finding)} | ${cell(f.fix)} |`) : ["| | | | | No findings | |"]),
  ];
  writeFileSync(file, lines.join("\n") + "\n");
  const all = [...earlier, ...fresh];
  const blocking = all.filter((f) => !f.resolved && f.severity !== "P2");
  const st = setLessonState(moduleId, lesson, {
    findings: all, critiques: [...(cur.critiques ?? []), { n, reviewer, verdict, file: relative(ROOT, file) }],
    state: blocking.length || verdict !== "pass" ? "fix" : "critiqued",
  });
  const counts = { P0: 0, P1: 0, P2: 0 }, modes = {};
  for (const f of fresh) { counts[f.severity]++; modes[f.mode] = (modes[f.mode] ?? 0) + 1; }
  logEvent(moduleId, { event: "critique", lesson: k, pass: cur.pass, n, reviewer, verdict, counts, modes, resolved: resolves.length });
  return { file: relative(ROOT, file), state: st.state, blocking };
}

/** Can this lesson go to Suneet? Its last critique is a pass and nothing P0/P1 is open. */
export function readyForReview(moduleId, lesson) {
  const st = lessonState(moduleId, lesson);
  const why = [];
  if (!st.critiques?.length) why.push("no critique recorded yet (studio_record_critique)");
  else if (st.critiques.at(-1).verdict !== "pass") why.push(`the last critique says "${st.critiques.at(-1).verdict}"`);
  const open = (st.findings ?? []).filter((f) => !f.resolved && f.severity !== "P2");
  if (open.length) why.push(`open P0/P1 findings: ${open.map((f) => f.id).join(", ")}`);
  return { ready: why.length === 0, why, state: st };
}

/** Suneet merged the PR: this pass is approved and the next one may start. */
export function approvePass(moduleId, lesson, pr) {
  const st = lessonState(moduleId, lesson);
  if ((st.approved ?? []).some((a) => a.pr === pr && a.pass === st.pass)) return st;
  const next = PASSES[PASSES.indexOf(st.pass) + 1];
  return setLessonState(moduleId, lesson, {
    approved: [...(st.approved ?? []), { pass: st.pass, pr, date: today() }],
    pass: next ?? st.pass, state: next ? "draft" : "done", findings: [], critiques: [], prs: [],
  });
}

export function moduleStatus(moduleId) {
  const s = readStatus(moduleId);
  const d = join(moduleDir(moduleId), "decks");
  return { module: moduleId, lessons: s.lessons, decksStarted: existsSync(d) ? readdirSync(d) : [] };
}
