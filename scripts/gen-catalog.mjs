#!/usr/bin/env node
// Generates client/src/data/catalog.generated.json — the frozen catalog ARTIFACT
// (courses › curricula › modules › lessons) that client/src/lib/catalog.ts reads —
// and, from the SAME artifact, the server's paid lesson policy
// api/_generated/paidPolicy.generated.ts (scripts/lib/paid-policy.mjs). A lesson's
// `status` in its project JSON is the one switch: publishing or unpublishing it and
// regenerating moves the teacher picker and the server's authorization together.
// Mirrors gen-concept-index.mjs: run to regenerate, --check to fail CI on drift.
//
//   node scripts/gen-catalog.mjs          # regenerate the artifact + id-lock
//   node scripts/gen-catalog.mjs --check  # CI: fail if committed artifact/lock is stale or a rule is broken
//
// Enforces (ADR-001 / ADR-002):
//   • id grammar (kebab), no dangling course→curriculum→module→lesson refs
//   • every live lesson (projects/index.json) is placed in ≥1 module
//   • no dangling concept id (vs concepts/registry.json)
//   • the tombstone rule — no published id may disappear (one-way door #1)
//   • the import-rule — only client/src/lib/catalog.ts may import catalog.generated,
//     and only api/_utils/lessonPolicy.ts may import paidPolicy.generated
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPaidPolicy, renderPaidPolicy } from "./lib/paid-policy.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const DATA = join(ROOT, "client/src/data");
const CAT = join(DATA, "catalog");
const PROJ = join(DATA, "projects");
const OUT = join(DATA, "catalog.generated.json");
const LOCK = join(DATA, "catalog-ids.lock.json");
const POLICY = join(ROOT, "api/_generated/paidPolicy.generated.ts");
const CHECK = process.argv.includes("--check");
const ID_RE = /^[a-z0-9-]+$/;

const rd = (p) => JSON.parse(readFileSync(p, "utf8"));
const fail = (m) => { console.error("✗ " + m); process.exit(1); };

// ---- sources
const courses = rd(join(CAT, "courses.json"));
const curricula = rd(join(CAT, "curricula.json"));
const modules = rd(join(CAT, "modules.json"));
const shipped = rd(join(PROJ, "index.json"));           // ordered live lesson ids
const shippedSet = new Set(shipped);
const registry = rd(join(DATA, "concepts/registry.json"));
const conceptById = new Map(registry.concepts.map((c) => [c.id, c]));

const projects = {};
for (const f of readdirSync(PROJ)) {
  if (!f.endsWith(".json") || f === "index.json") continue;
  const p = rd(join(PROJ, f));
  projects[p.id ?? f.replace(/\.json$/, "")] = p;
}

// ---- integrity
const courseIds = new Set(courses.map((c) => c.id));
const currById = new Map(curricula.map((c) => [c.id, c]));
const modById = new Map(modules.map((m) => [m.id, m]));

for (const c of courses) {
  if (!ID_RE.test(c.id)) fail(`course id not kebab: ${c.id}`);
  for (const cur of c.curriculumIds) if (!currById.has(cur)) fail(`course ${c.id} → unknown curriculum ${cur}`);
}
for (const cur of curricula) {
  if (!ID_RE.test(cur.id)) fail(`curriculum id not kebab: ${cur.id}`);
  if (!courseIds.has(cur.course)) fail(`curriculum ${cur.id} → unknown course ${cur.course}`);
  if (!["demo", "paid"].includes(cur.audience)) fail(`curriculum ${cur.id} audience must be demo|paid`);
  for (const m of cur.moduleIds) if (!modById.has(m)) fail(`curriculum ${cur.id} → unknown module ${m}`);
}
for (const m of modules) {
  if (!ID_RE.test(m.id)) fail(`module id not kebab: ${m.id}`);
  if (!currById.has(m.curriculum)) fail(`module ${m.id} → unknown curriculum ${m.curriculum}`);
  for (const l of m.lessonIds) if (!shippedSet.has(l)) fail(`module ${m.id} → lesson ${l} not in projects/index.json`);
}
const placed = new Set(modules.flatMap((m) => m.lessonIds));
// Module 8 batch 8.1: a developer-only simulation preview is in index.json (so
// it loads) but in NO module (so no catalog lists it). It must stay a draft.
const previews = new Set([...(/SIMULATION_PREVIEW_LESSONS[^=]*=\s*new Set\(\[([^\]]*)\]/.exec(readFileSync(join(ROOT, "client/src/lib/buddy/boards.ts"), "utf8"))?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]));
for (const l of previews) {
  if (placed.has(l)) fail(`simulation preview ${l} must not be placed in a module`);
  if (projects[l]?.status !== "draft" || projects[l]?.preview !== "simulation") fail(`simulation preview ${l} must be status "draft" with preview "simulation"`);
}
for (const l of shipped) if (!placed.has(l) && !previews.has(l)) fail(`live lesson ${l} is not placed in any module`);
for (const id of shipped) {
  for (const t of projects[id]?.tasks ?? []) {
    for (const cid of t.conceptIds ?? []) if (!conceptById.has(cid)) fail(`lesson ${id} · task ${t.id} → unknown concept ${cid}`);
    if (t.introducesConcept && !conceptById.has(t.introducesConcept)) fail(`lesson ${id} · task ${t.id} → unknown introducesConcept ${t.introducesConcept}`);
  }
}

// ---- import-rule lint (ADR-002:50): only lib/catalog.ts may import catalog.generated
{
  const offenders = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      if (f.name === "node_modules") continue;
      const full = join(dir, f.name);
      if (f.isDirectory()) { walk(full); continue; }
      if (!/\.(ts|tsx|js|jsx|mjs)$/.test(f.name)) continue;
      const rel = relative(ROOT, full).replaceAll("\\", "/");
      if (rel === "client/src/lib/catalog.ts") continue;
      if (/catalog\.generated/.test(readFileSync(full, "utf8"))) offenders.push(rel);
    }
  };
  walk(join(ROOT, "client/src"));
  if (offenders.length) fail(`catalog.generated may only be imported by client/src/lib/catalog.ts — offenders:\n   ${offenders.join("\n   ")}`);
}
// The server policy has one reader too (tests may check it against the generator).
{
  const offenders = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      if (f.name === "node_modules" || f.name === "_generated") continue;
      const full = join(dir, f.name);
      if (f.isDirectory()) { walk(full); continue; }
      if (!/\.(ts|js|mjs)$/.test(f.name) || /\.test\.ts$/.test(f.name)) continue;
      const rel = relative(ROOT, full).replaceAll("\\", "/");
      if (rel === "api/_utils/lessonPolicy.ts") continue;
      if (/paidPolicy\.generated/.test(readFileSync(full, "utf8"))) offenders.push(rel);
    }
  };
  walk(join(ROOT, "api"));
  if (offenders.length) fail(`paidPolicy.generated may only be imported by api/_utils/lessonPolicy.ts — offenders:\n   ${offenders.join("\n   ")}`);
}

// ---- denormalized artifact
const modOut = modules.map((m) => {
  const c = currById.get(m.curriculum);
  return { id: m.id, curriculum: m.curriculum, course: c.course, gradeBand: c.gradeBand, audience: c.audience, title: m.title, lessonIds: m.lessonIds };
});
const membershipsByLesson = {};
for (const m of modules) {
  const c = currById.get(m.curriculum);
  m.lessonIds.forEach((lid, i) => {
    (membershipsByLesson[lid] ??= []).push({ course: c.course, curriculum: c.id, module: m.id, audience: c.audience, gradeBand: c.gradeBand, order: i + 1 });
  });
}
const usedConcepts = new Set();
const lessons = shipped.map((id) => {
  const p = projects[id] ?? {};
  const cs = new Set();
  for (const t of p.tasks ?? []) {
    for (const cid of t.conceptIds ?? []) cs.add(cid);
    if (t.introducesConcept) cs.add(t.introducesConcept);
  }
  cs.forEach((c) => usedConcepts.add(c));
  return {
    id,
    title: p.title ?? id,
    subtitle: p.subtitle ?? null,
    ageBand: p.ageBand ?? null,
    estimatedMinutes: p.estimatedMinutes ?? null,
    thumbnail: p.thumbnail ?? null,
    ...(p.thumbnailFocus ? { thumbnailFocus: p.thumbnailFocus } : {}), // only when set (keeps the catalog diff to the lessons that use it)
    stage: p.stage ?? null,
    sidebarMode: p.sidebarMode ?? null,
    status: p.status ?? "published",
    taskCount: (p.tasks ?? []).length,
    concepts: [...cs].sort(),
    memberships: membershipsByLesson[id] ?? [],
  };
});
const conceptsUsed = Object.fromEntries(
  [...usedConcepts].sort().map((cid) => {
    const c = conceptById.get(cid);
    return [cid, { title: c.title, category: c.category, level: c.level }];
  }),
);

const artifact = { version: 1, courses, curricula, modules: modOut, lessons, conceptsUsed };
const serialized = JSON.stringify(artifact, null, 2) + "\n";
// The server's paid policy, from this same artifact (no second lesson list).
const policySerialized = renderPaidPolicy(buildPaidPolicy(artifact));

// ---- tombstone rule (ADR-001 one-way door #1): no published id may disappear
const currentIds = [
  ...courses.map((c) => c.id),
  ...curricula.map((c) => c.id),
  ...modules.map((m) => m.id),
  ...shipped,
].sort();
const lockIds = existsSync(LOCK) ? (rd(LOCK).ids ?? []) : [];
const missing = lockIds.filter((id) => !currentIds.includes(id));
if (missing.length) fail(`TOMBSTONE VIOLATION — published ids may never disappear (flip status + alias instead):\n   ${missing.join("\n   ")}`);
const lockSerialized = JSON.stringify({
  note: "Published catalog ids — an id may never disappear (ADR-001 one-way door #1). Additions OK; retirement = status flip + alias, never delete. Regenerate via scripts/gen-catalog.mjs.",
  ids: currentIds,
}, null, 2) + "\n";

// ---- emit or check
const counts = `${courses.length} courses · ${curricula.length} curricula · ${modules.length} modules · ${shipped.length} lessons · ${usedConcepts.size} concepts`;
if (CHECK) {
  if ((existsSync(OUT) ? readFileSync(OUT, "utf8") : "") !== serialized) fail("catalog.generated.json is STALE — run: node scripts/gen-catalog.mjs");
  if ((existsSync(LOCK) ? readFileSync(LOCK, "utf8") : "") !== lockSerialized) fail("catalog-ids.lock.json is STALE — run: node scripts/gen-catalog.mjs");
  if ((existsSync(POLICY) ? readFileSync(POLICY, "utf8") : "") !== policySerialized) fail("api/_generated/paidPolicy.generated.ts is STALE — run: node scripts/gen-catalog.mjs");
  console.log(`✓ catalog artifact + id-lock + server policy up to date  (${counts})`);
} else {
  writeFileSync(OUT, serialized);
  writeFileSync(LOCK, lockSerialized);
  mkdirSync(dirname(POLICY), { recursive: true });
  writeFileSync(POLICY, policySerialized);
  console.log(`✓ wrote catalog.generated.json + catalog-ids.lock.json + server policy  (${counts})`);
}
