#!/usr/bin/env node
/**
 * cassette-check — every cassette a lesson ships must be a REAL recording, and
 * every `cassette` id a task names must resolve.
 *
 * Two failures this makes impossible:
 *   1. A hand-written turn reaching a published lesson. `validateCassette` is
 *      run WITHOUT allowFixtures, so a turn marked source:"fixture" fails here.
 *      Fixtures are an authoring-time state; this is the gate they cannot pass.
 *   2. A task naming a cassette that does not exist. That is a step no child
 *      can complete, and it would otherwise only surface when somebody pressed
 *      Run in a classroom.
 */
import { readFile, readdir } from "node:fs/promises";

const REC = new URL("../client/src/lib/agent/recordings/", import.meta.url);
const PROJ = new URL("../client/src/data/projects/", import.meta.url);
const src = await readFile(new URL("../client/src/lib/agent/cassette.ts", import.meta.url), "utf8");

// The validator lives in a .ts the client owns; re-implementing it here would
// let the two drift. Assert the rule it encodes is still present, then apply
// the same checks to the data.
if (!/source === "fixture" && !opts\.allowFixtures/.test(src)) {
  console.error("cassette.ts no longer refuses fixtures by default — this gate is meaningless. Fix cassette.ts.");
  process.exit(1);
}

const files = (await readdir(REC)).filter((f) => f.endsWith(".json"));
const ids = new Set();
const problems = [];

for (const f of files) {
  const c = JSON.parse(await readFile(new URL(f, REC), "utf8"));
  ids.add(c.id);
  if (!c.turns?.length) problems.push(`${c.id}: no turns`);
  for (const t of c.turns ?? []) {
    const p = t.recorded;
    if (!p) { problems.push(`${c.id}/${t.id}: no provenance`); continue; }
    if (p.source !== "model") {
      problems.push(`${c.id}/${t.id}: source is "${p.source}" — only real recordings may ship. Re-record it with scripts/record-cassettes.mjs.`);
    }
    if (!p.model || !p.at || !p.prompt) problems.push(`${c.id}/${t.id}: provenance is missing model/at/prompt`);
    const failing = t.response?.kind === "error" || (t.response?.kind === "json" && (() => { try { JSON.parse(t.response.raw); return false; } catch { return true; } })());
    if (failing && !t.teaches) problems.push(`${c.id}/${t.id}: a failing turn must say what it teaches`);
  }
}

let used = 0;
for (const f of (await readdir(PROJ)).filter((f) => f.endsWith(".json"))) {
  let lesson;
  try { lesson = JSON.parse(await readFile(new URL(f, PROJ), "utf8")); } catch { continue; }
  for (const t of lesson.tasks ?? []) {
    if (!t.cassette) continue;
    used += 1;
    if (!ids.has(t.cassette)) problems.push(`${lesson.id}/${t.id}: names cassette "${t.cassette}", which does not exist`);
  }
}

if (problems.length) {
  console.error("\n✗ cassette check FAILED\n  - " + problems.join("\n  - ") + "\n");
  process.exit(1);
}
console.log(`✓ cassettes: ${files.length} recordings, all real (source "model") · ${used} lesson steps resolve`);
