// Module gates (docs/LESSON-RULES.md, "How a module gets made, then its lessons", Suneet 2026-12-05).
// A module moves learning (G1) -> story (G2) -> stress (G3) -> open. Each gate is a PR that only Suneet's account
// approves by merging. Lesson work is refused until the module is open, and only for lessons in its approved plan.
// If the curriculum's rows for the module change after an approval, the module goes back to G1.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { MODULES, ROOT, checkModuleId, lessonKey, moduleDir } from "./paths.mjs";
import { effectiveModule } from "./curriculum.mjs";
import { checkMode, logEvent } from "./log.mjs";
import { checkStory } from "./story.mjs";

export const OWNER = process.env.STUDIO_OWNER || "loadingpeacefully";
export const GATES = {
  G1: { stage: "learning", next: "story", doc: "MODULE-PLAN.md", what: "module learning plan" },
  G2: { stage: "story", next: "stress", doc: "MODULE-STORY.md", what: "module story and portfolio project" },
  G3: { stage: "stress", next: "open", doc: "MODULE-STORY.md", what: "stress test of the story and project" },
};
/** Suneet, 2026-12-08: approving the learning plan (G1) opens the module for lessons. He designs the portfolio project
 *  himself, so the story (G2) and stress test (G3) gates are off unless STUDIO_FULL_GATES=1 turns them back on. */
export const fullGates = () => process.env.STUDIO_FULL_GATES === "1";
export const nextStage = (gate) => (gate === "G1" && !fullGates() ? "open" : GATES[gate].next);
/** The three critics a stress test needs (G3), each a separate pass. */
export const LENSES = ["teacher", "child", "builder"];

// The module's gate state lives in its own file, apart from the lessons' status.json: module work and lesson work
// happen on different branches, and two branches editing one JSON file would clash on merge.
const moduleFile = (m) => join(moduleDir(m), "module.json");
const today = () => new Date().toISOString().slice(0, 10);

export function moduleState(m) {
  checkModuleId(m);
  const p = moduleFile(m);
  return { stage: "learning", pilot: "01", approvals: [], critiques: [], findings: [], prs: [], ...(existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : {}) };
}
function setModuleState(m, patch) {
  const next = { ...moduleState(m), ...patch, updated: today() };
  mkdirSync(moduleDir(m), { recursive: true });
  writeFileSync(moduleFile(m), JSON.stringify(next, null, 2) + "\n");
  return next;
}
const gateOf = (stage) => Object.keys(GATES).find((g) => GATES[g].stage === stage);

/** A fingerprint of everything the curriculum says about this module, with the addendum applied. */
export function curriculumFingerprint(m) {
  const e = effectiveModule(m);
  const strip = (r) => Object.fromEntries(Object.entries(r).filter(([k]) => !["original", "changedBy"].includes(k)));
  return createHash("sha256").update(JSON.stringify({ module: e.module, lessons: e.lessons.map(strip), skills: e.skills.map(strip) })).digest("hex").slice(0, 16);
}

/** Where the module stands, and whether the curriculum moved under an approval. */
export function moduleSummary(m) {
  const st = moduleState(m);
  const lastApproval = st.approvals.at(-1);
  const drifted = lastApproval && lastApproval.fingerprint !== curriculumFingerprint(m);
  const gate = gateOf(st.stage);
  const problems = effectiveModule(m).problems;
  return {
    ...(problems.length ? { addendumProblems: problems, fixFirst: "addendum.json has changes the tools cannot apply; no gate can be sent to Suneet until they are fixed" } : {}),
    module: m, stage: drifted ? "learning (curriculum changed since approval)" : st.stage, open: st.stage === "open" && !drifted, pilot: st.pilot,
    lessons: st.lessons ?? null, approvals: st.approvals,
    next: drifted ? `The curriculum rows for ${m} changed after Suneet's approval of ${lastApproval.gate}: redo G1 and send it to him again.`
      : st.stage === "open" ? `Open for lessons. Pilot lesson ${st.pilot} is reviewed pass by pass; the others move on checks and the critic.`
      : `Gate ${gate}: ${GATES[gate].what}. Write ${GATES[gate].doc}, critique it${gate === "G3" ? ` (three critics: ${LENSES.join(", ")})` : ""}, then studio_publish_module.`,
  };
}

/** The curriculum moved under an approval: send the module back to G1 (called at the start of a session). */
export function reopenIfDrifted(m) {
  const st = moduleState(m);
  const last = st.approvals.at(-1);
  if (!last || last.fingerprint === curriculumFingerprint(m)) return null;
  setModuleState(m, { stage: "learning", reopened: { at: today(), after: last.gate } });
  logEvent(m, { event: "reopened", target: "module", note: `curriculum rows changed after ${last.gate} was approved` });
  return `${m} went back to G1: its curriculum rows changed after Suneet approved ${last.gate}.`;
}

/** Every module that has Studio work, with its stage. */
export function allModules() {
  if (!existsSync(MODULES)) return [];
  return readdirSync(MODULES).filter((d) => /^[A-Z]{2,5}\d{2}$/.test(d)).map((m) => { try { const s = moduleSummary(m); return { module: m, stage: s.stage, open: s.open }; } catch { return { module: m, stage: "?" }; } });
}

/** The gate every lesson tool passes through. */
export function requireOpen(m, lesson) {
  const s = moduleSummary(m);
  if (!s.open) throw new Error(`${m} is not open for lessons yet (stage: ${s.stage}). Lessons start only after Suneet approves the module's learning plan (docs/LESSON-RULES.md). ${s.next}`);
  if (lesson !== undefined && s.lessons && !s.lessons.includes(lessonKey(lesson))) throw new Error(`Lesson ${lessonKey(lesson)} is not in ${m}'s approved plan (${s.lessons.join(", ")}).`);
  return s;
}
export const isPilot = (m, lesson) => moduleState(m).pilot === lessonKey(lesson);

/** Which module docs may be written now: the plan only in G1, the story only in G2-G3. Approved docs are frozen. */
export function requireDocStage(m, name) {
  const st = moduleState(m);
  const allowed = { "MODULE-PLAN.md": ["learning"], "MODULE-STORY.md": ["story", "stress"], "OPEN-QUESTIONS.md": ["learning", "story", "stress", "open"] }[name];
  if (!allowed) throw new Error(`Not a module document: ${name}`);
  if (!allowed.includes(st.stage)) throw new Error(`${name} cannot change now: ${m} is at stage "${st.stage}". An approved document changes only by sending the module back to review (ask Suneet).`);
}

/** A critique of the module's current gate. lens (G3): teacher, child or builder. */
export function recordModuleCritique(m, { reviewer, lens, verdict, summary, findings = [], resolves = [] }) {
  const st = moduleState(m);
  const gate = gateOf(st.stage);
  if (!gate) throw new Error(`${m} is open; module critiques are for gates G1-G3.`);
  if (!["pass", "fix and recheck", "rework"].includes(verdict)) throw new Error(`verdict must be "pass", "fix and recheck" or "rework"`);
  if (gate === "G3" && !LENSES.includes(lens)) throw new Error(`a stress-test critique needs lens: ${LENSES.join(", ")}`);
  for (const f of findings) if (!["P0", "P1", "P2"].includes(f.severity) || !f.finding) throw new Error("each finding needs severity (P0, P1 or P2) and finding");
  const known = new Set(st.findings.map((f) => f.id));
  for (const id of resolves) if (!known.has(id)) throw new Error(`resolves names ${id}, which is not an open finding of this module`);
  const n = st.critiques.filter((c) => c.gate === gate).length + 1;
  const fresh = findings.map((f, i) => ({ id: `${gate}.${n}.${i + 1}`, severity: f.severity, mode: checkMode(f.mode), lesson: f.lesson ?? "", finding: f.finding, fix: f.fix ?? "", resolved: false }));
  const dir = join(moduleDir(m), "critiques");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `module-${gate}-${n}${lens ? `-${lens}` : ""}.md`);
  const cell = (s) => String(s).replace(/\|/g, "/").replace(/\n/g, " ");
  writeFileSync(file, [
    `# ${m} module, ${gate} (${GATES[gate].what}), critique ${n}${lens ? `, lens: ${lens}` : ""}`, "",
    `- **Reviewer:** ${reviewer || "(not given)"}`, `- **Date:** ${today()}`, `- **Verdict:** ${verdict}`, ...(resolves.length ? [`- **Resolves:** ${resolves.join(", ")}`] : []), "",
    ...(summary ? [summary, ""] : []),
    "| Id | Severity | Type | Lesson | Finding | Fix |", "| --- | --- | --- | --- | --- | --- |",
    ...(fresh.length ? fresh.map((f) => `| ${f.id} | ${f.severity} | ${f.mode} | ${cell(f.lesson)} | ${cell(f.finding)} | ${cell(f.fix)} |`) : ["| | | | | No findings | |"]),
  ].join("\n") + "\n");
  const all = [...st.findings.map((f) => (resolves.includes(f.id) ? { ...f, resolved: today() } : f)), ...fresh];
  setModuleState(m, { findings: all, critiques: [...st.critiques, { gate, n, lens: lens ?? "", reviewer, verdict, file: relative(ROOT, file) }] });
  const counts = { P0: 0, P1: 0, P2: 0 }, modes = {};
  for (const f of fresh) { counts[f.severity]++; modes[f.mode] = (modes[f.mode] ?? 0) + 1; }
  logEvent(m, { event: "critique", target: "module", gate, lens, n, reviewer, verdict, counts, modes });
  return { file: relative(ROOT, file), blocking: all.filter((f) => !f.resolved && f.severity !== "P2") };
}

/** Can the current gate go to Suneet? */
export function moduleReady(m) {
  const st = moduleState(m);
  const gate = gateOf(st.stage);
  const why = [];
  if (!gate) return { ready: false, why: ["the module is already open"] };
  if (!existsSync(join(moduleDir(m), GATES[gate].doc))) why.push(`no ${GATES[gate].doc} yet (studio_write_doc)`);
  const mine = st.critiques.filter((c) => c.gate === gate);
  if (gate === "G3") {
    for (const lens of LENSES) { const last = mine.filter((c) => c.lens === lens).at(-1); if (!last) why.push(`no ${lens} critique yet`); else if (last.verdict !== "pass") why.push(`the ${lens} critic's last verdict is "${last.verdict}"`); }
  } else if (!mine.length) why.push("no critique recorded yet (studio_record_module_critique)");
  else if (mine.at(-1).verdict !== "pass") why.push(`the last critique says "${mine.at(-1).verdict}"`);
  for (const p of effectiveModule(m).problems) why.push(`the addendum cannot be applied: ${p}`);
  // G2 and G3 judge the story: its house rules are checked before any critic's pass counts (lib/story.mjs).
  if (gate !== "G1" && existsSync(join(moduleDir(m), GATES[gate].doc))) for (const e of checkStory(m, { lessons: st.lessons ?? undefined }).errors) why.push(`story check: ${e}`);
  const open = st.findings.filter((f) => !f.resolved && f.severity !== "P2" && f.id.startsWith(gate));
  if (open.length) why.push(`open P0/P1 findings: ${open.map((f) => f.id).join(", ")}`);
  return { ready: why.length === 0, why, gate };
}

export function markModuleInReview(m, pr) {
  const st = moduleState(m);
  return setModuleState(m, { prs: [...new Set([...st.prs, pr])], inReview: { gate: gateOf(st.stage), pr } });
}

/** Suneet merged a module PR: the gate is approved and the module moves to the next stage. Others' merges never count. */
export function approveGate(m, pr, mergedBy, mergedAt) {
  const st = moduleState(m);
  if (mergedBy !== OWNER) return { approved: false, why: `PR ${pr} was merged by ${mergedBy}, not ${OWNER}: it does not count as approval` };
  if (st.approvals.some((a) => a.pr === pr)) return { approved: false, why: "already counted" };
  const gate = gateOf(st.stage);
  if (!gate || st.inReview?.pr !== pr) return { approved: false, why: `PR ${pr} is not the module's open gate PR` };
  const lessons = gate === "G1" ? effectiveModule(m).lessons.map((l) => lessonKey(l["Lesson #"])) : st.lessons;
  const approvals = [...st.approvals, { gate, pr, by: mergedBy, at: String(mergedAt ?? today()).slice(0, 10), fingerprint: curriculumFingerprint(m) }];
  const next = setModuleState(m, { stage: nextStage(gate), approvals, lessons, inReview: null });
  logEvent(m, { event: "review", target: "module", gate, pr, outcome: "approved", by: "Suneet" });
  return { approved: true, gate, stage: next.stage };
}
