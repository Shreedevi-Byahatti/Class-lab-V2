#!/usr/bin/env node
// Generates client/src/data/concept-index.generated.json — the THIN
// {id, tasks:[{id, conceptIds}]} slice that concepts.ts needs to build its
// concept-progress maps.
//
// Why: concepts.ts used to `import.meta.glob("@/data/projects/*.json",
// { eager: true })`, which inlined every FULL lesson JSON (~114 KB gz) into the
// main bundle — it sits on the TopNav path, so it loaded on every page — AND
// defeated the per-lesson dynamic import()s (Vite can't split a module that's
// also eagerly imported). This thin index carries only the ~2 KB concept-count
// needs; the full JSON now code-splits per lesson.
//
// Self-verifying: recomputes the concept maps the OLD way (from the full JSON)
// and the NEW way (from the generated thin index) and asserts they are
// byte-identical, so the swap provably changes nothing the UI sees.
//
//   node scripts/gen-concept-index.mjs          # regenerate + prove equality
//   node scripts/gen-concept-index.mjs --check  # CI: fail if committed file is stale
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJ_DIR = join(HERE, "../client/src/data/projects");
const OUT = join(HERE, "../client/src/data/concept-index.generated.json");

const shipped = new Set(JSON.parse(readFileSync(join(PROJ_DIR, "index.json"), "utf8")));

// Full project data — exactly what the eager glob used to see.
const fullProjects = readdirSync(PROJ_DIR)
  .filter((f) => f.endsWith(".json") && f !== "index.json")
  .map((f) => {
    const p = JSON.parse(readFileSync(join(PROJ_DIR, f), "utf8"));
    return { id: p.id ?? f.replace(/\.json$/, ""), tasks: p.tasks ?? [] };
  });

// Thin index: SHIPPED projects only, tasks that actually teach a concept.
const index = fullProjects
  .filter((p) => shipped.has(p.id))
  .map((p) => ({
    id: p.id,
    tasks: (p.tasks ?? [])
      .map((t) => ({ id: t.id, conceptIds: t.conceptIds ?? [] }))
      .filter((t) => t.conceptIds.length > 0),
  }))
  .filter((p) => p.tasks.length > 0);

// Mirror of the concepts.ts map-building loop, gated to the shipped set.
function buildMaps(projects) {
  const inSystem = new Set();
  const byConcept = {};
  for (const p of projects) {
    if (!shipped.has(p.id)) continue;
    for (const task of p.tasks ?? []) {
      for (const cid of task.conceptIds ?? []) {
        inSystem.add(cid);
        (byConcept[cid] ??= new Set()).add(`${p.id}::${task.id}`);
      }
    }
  }
  return { inSystem, byConcept };
}

// Canonical (order-independent) serialization for a deep-equality check.
const canon = (m) =>
  JSON.stringify({
    inSystem: [...m.inSystem].sort(),
    byConcept: Object.fromEntries(
      Object.entries(m.byConcept).sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, [...v].sort()]),
    ),
  });

const fromFull = canon(buildMaps(fullProjects)); // old eager-glob path
const fromIndex = canon(buildMaps(index));        // new thin-index path

if (fromFull !== fromIndex) {
  console.error("✗ MISMATCH — the thin index does NOT reproduce the concept maps.");
  process.exit(1);
}
const nConcepts = JSON.parse(fromFull).inSystem.length;
console.log(`✓ concept maps identical: thin index ≡ eager glob  (${nConcepts} concepts, ${index.length} shipped projects)`);

const serialized = JSON.stringify(index, null, 2) + "\n";
if (process.argv.includes("--check")) {
  let committed = "";
  try { committed = readFileSync(OUT, "utf8"); } catch { /* missing */ }
  if (committed !== serialized) {
    console.error("✗ concept-index.generated.json is STALE — run: node scripts/gen-concept-index.mjs");
    process.exit(1);
  }
  console.log("✓ committed concept index is up to date");
} else {
  writeFileSync(OUT, serialized);
  console.log(`✓ wrote ${OUT.replace(HERE + "/../", "")}`);
}
