// Curriculum V2 as an authoring session should see it: the CSV export with ADDENDUM entries applied.
import { readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { CURRICULUM, checkModuleId, lessonNumber } from "./paths.mjs";

/** RFC 4180 CSV: quoted fields, doubled quotes, newlines inside quotes. */
export function parseCsv(text) {
  const rows = []; let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.some((v) => v.trim() !== "")).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

const cache = new Map();
/** Rows of one export, parsed once per file change. Callers get copies, so an addendum patch never leaks into the cache. */
const csv = (name) => {
  const p = join(CURRICULUM, name), t = statSync(p).mtimeMs;
  if (cache.get(p)?.t !== t) cache.set(p, { t, rows: parseCsv(readFileSync(p, "utf8")) });
  return cache.get(p).rows.map((r) => ({ ...r }));
};

export function loadAddendum() {
  // STUDIO_ADDENDUM_FILE lets a test read a made-up addendum; real runs read the one in the repo.
  const p = process.env.STUDIO_ADDENDUM_FILE || join(CURRICULUM, "addendum.json");
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")).entries : [];
}

/** The fields a brand-new skill must have before any gate can pass. */
export const NEW_SKILL_FIELDS = ["Skill name", "Observable definition", "Mastery evidence"];

/** The module, its lessons and every skill they use, with the addendum applied and each change marked. `problems`
 *  lists every addendum change that could not be applied. */
export function effectiveModule(moduleId) {
  checkModuleId(moduleId);
  const addendum = loadAddendum();
  const module = csv("curriculum-master.csv").find((r) => r["Module ID"] === moduleId);
  if (!module) throw new Error(`No module ${moduleId} in curriculum-master.csv`);
  const lessons = csv("lesson-master.csv").filter((r) => r["Module ID"] === moduleId);
  const used = new Set(lessons.flatMap((l) => (l["All skills in this lesson"].match(/[A-Z]{2,5}\d{2}-S\d+/g) ?? [])));
  const skills = csv("skill-master.csv").filter((s) => s["Module ID"] === moduleId || used.has(s["Skill ID"]));
  // Every addendum entry that cannot be applied is reported, never dropped: a skill the module would silently lose is
  // the kind of break that passes every check and reaches a lesson. Gates refuse while problems are open (module.mjs).
  const problems = [];
  const mine = (id) => String(id ?? "").startsWith(`${moduleId}-`);
  const addRow = (entry, row) => {
    const id = row["Skill ID"];
    if (skills.some((x) => x["Skill ID"] === id)) { problems.push(`addendum ${entry.id}: adds ${id}, which already exists; change it with "skills" instead`); return; }
    const missing = NEW_SKILL_FIELDS.filter((k) => !String(row[k] ?? "").trim());
    if (missing.length) problems.push(`addendum ${entry.id}: new skill ${id} has no ${missing.join(", ")}`);
    skills.push({ ...row, "Module ID": moduleId, version: "v1", changedBy: `addendum ${entry.id}`, added: true });
  };
  for (const entry of addendum) {
    for (const [skillId, change] of Object.entries(entry.skills ?? {})) {
      const s = skills.find((x) => x["Skill ID"] === skillId);
      const { version, ...fields } = change;
      if (!s) {
        if (!mine(skillId)) continue;
        // A brand-new skill may be written as a change with "version": "new" (as addendum entry 11 writes AI02-S14).
        if (version === "new") addRow(entry, { "Skill ID": skillId, ...fields });
        else problems.push(`addendum ${entry.id}: changes ${skillId}, which is not in skill-master.csv. A new skill needs "version": "new" or an addSkills row`);
        continue;
      }
      // Keep the CSV text as the original when a later entry changes the same skill again (S05.v2, then S05.v3).
      s.original = { ...Object.fromEntries(Object.keys(fields).map((k) => [k, s[k]])), ...s.original };
      Object.assign(s, fields, { version, changedBy: `addendum ${entry.id}` });
    }
    // A brand-new skill as a full skill-master row, added as if it were in the export.
    for (const row of entry.addSkills ?? []) if (mine(row["Skill ID"])) addRow(entry, row);
    for (const t of entry.lessonText ?? []) {
      if (!mine(t.lesson)) continue;
      const l = lessons.find((x) => x["Lesson ID"] === t.lesson);
      if (!l) { problems.push(`addendum ${entry.id}: no lesson ${t.lesson}`); continue; }
      // "column" limits the change to one column of the row (for example "All skills in this lesson"); without it the
      // text is changed wherever it appears in the row.
      if (t.column && !(t.column in l)) { problems.push(`addendum ${entry.id}: lesson rows have no column "${t.column}"`); continue; }
      let hit = false;
      for (const k of t.column ? [t.column] : Object.keys(l)) if (typeof l[k] === "string" && l[k].includes(t.from)) { l[k] = l[k].split(t.from).join(t.to); l.changedBy = `addendum ${entry.id}`; hit = true; }
      if (!hit) problems.push(`addendum ${entry.id}: ${t.lesson} has no text "${String(t.from).slice(0, 70)}"${t.column ? ` in "${t.column}"` : ""} to change (already changed, or the export moved on)`);
    }
  }
  // A skill a lesson names that no row defines, after the addendum (a new skill whose row was never written).
  for (const l of lessons) for (const id of new Set(l["All skills in this lesson"].match(/[A-Z]{2,5}\d{2}-S\d+/g) ?? []))
    if (!skills.some((x) => x["Skill ID"] === id)) problems.push(`${l["Lesson ID"]} uses ${id}, which no skill row defines`);
  return { module, lessons, skills, problems, addendum: addendum.map((e) => ({ id: e.id, date: e.date, why: e.why, inSheet: e.inSheet })) };
}

/** One lesson's contract: its row, and the full definition of every skill it teaches or practises. */
/** "LC" (Grades 1-2), "JC" (3-5) or "SC" (6-8). A module with no V2 row (a test module) counts as LC, the strictest. */
export function bandOf(moduleId) {
  try { return effectiveModule(moduleId).module.Band || "LC"; } catch { return "LC"; }
}

export function lessonContract(moduleId, lesson) {
  const m = effectiveModule(moduleId);
  const n0 = lessonNumber(lesson);
  const row = m.lessons.find((l) => Number(l["Lesson #"]) === n0);
  if (!row) throw new Error(`No lesson ${n0} in ${moduleId}. Lessons: ${m.lessons.map((l) => l["Lesson ID"]).join(", ")}`);
  const ids = row["All skills in this lesson"].match(/[A-Z]{2,5}\d{2}-S\d+/g) ?? [];
  const n = m.lessons.indexOf(row);
  return {
    lesson: row,
    skills: ids.map((sid) => m.skills.find((s) => s["Skill ID"] === sid)).filter(Boolean),
    before: m.lessons[n - 1] ? `${m.lessons[n - 1]["Lesson ID"]} ${m.lessons[n - 1]["Title"]}` : `(first lesson; the module follows: ${m.module["Prerequisites / Entry Check"]})`,
    after: m.lessons[n + 1] ? `${m.lessons[n + 1]["Lesson ID"]} ${m.lessons[n + 1]["Title"]}` : "(last lesson)",
    ...(m.problems.length ? { addendumProblems: m.problems } : {}),
  };
}
