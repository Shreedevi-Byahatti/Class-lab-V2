/**
 * validate-lessons — static validation for every shipped lesson JSON.
 *
 * Run with: `pnpm validate:lessons` (from the repo root).
 *
 * Loads each project listed in client/src/data/projects/index.json, validates it
 * against the Zod schema (client/src/data/projects/schema.ts), and reports precise
 * errors (with the exact field path). Exits non-zero on any failure so it can gate
 * CI. Purely static — reads JSON files only; never touches the database, AI, or the
 * network. Safe to run anywhere, including against prod env vars.
 *
 * Also emits non-blocking WARNINGS for things that aren't structural errors but are
 * almost always mistakes: a project id that doesn't match its filename/registry slug,
 * and conceptIds that don't exist in the concept registry.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { ProjectSchema } from "../client/src/data/projects/schema.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECTS_DIR = resolve(HERE, "../client/src/data/projects");
const CONCEPTS_PATH = resolve(HERE, "../client/src/data/concepts/registry.json");

const RED = (s: string) => `\x1b[31m${s}\x1b[0m`;
const GREEN = (s: string) => `\x1b[32m${s}\x1b[0m`;
const YELLOW = (s: string) => `\x1b[33m${s}\x1b[0m`;
const DIM = (s: string) => `\x1b[2m${s}\x1b[0m`;

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"));
}

/** Set of valid concept ids from the concept registry, for soft warnings. */
function loadConceptIds(): Set<string> {
  try {
    const raw = readJson(CONCEPTS_PATH);
    const list = Array.isArray(raw) ? raw : (raw as { concepts?: unknown[] }).concepts;
    const ids = new Set<string>();
    for (const c of (list as Array<{ id?: string }>) ?? []) {
      if (c && typeof c.id === "string") ids.add(c.id);
    }
    return ids;
  } catch {
    return new Set();
  }
}

function main(): number {
  const slugs = readJson(resolve(PROJECTS_DIR, "index.json")) as string[];
  const conceptIds = loadConceptIds();

  let errorCount = 0;
  let warnCount = 0;

  console.log(DIM(`Validating ${slugs.length} project(s) from index.json…\n`));

  for (const slug of slugs) {
    const file = resolve(PROJECTS_DIR, `${slug}.json`);
    let data: unknown;
    try {
      data = readJson(file);
    } catch (e) {
      console.log(`${RED("✗")} ${slug}  ${RED("could not read/parse")} ${file}`);
      console.log(`    ${RED(String((e as Error).message))}\n`);
      errorCount++;
      continue;
    }

    const result = ProjectSchema.safeParse(data);
    if (!result.success) {
      console.log(`${RED("✗")} ${slug}  ${RED(`${result.error.issues.length} error(s)`)}`);
      for (const issue of result.error.issues) {
        const path = issue.path.length ? issue.path.join(".") : "(root)";
        console.log(`    ${RED("•")} ${path}: ${issue.message}`);
      }
      console.log("");
      errorCount++;
      continue;
    }

    // ---- soft warnings (do not fail the build) ----
    const project = result.data;
    const warnings: string[] = [];
    if (project.id !== slug) {
      warnings.push(`project id "${project.id}" != registry slug "${slug}"`);
    }
    if (conceptIds.size > 0) {
      const unknown = new Set<string>();
      for (const task of project.tasks) {
        for (const c of task.conceptIds ?? []) {
          if (!conceptIds.has(c)) unknown.add(c);
        }
      }
      if (unknown.size) {
        warnings.push(`conceptIds not in registry: ${[...unknown].join(", ")}`);
      }
    }

    if (warnings.length) {
      console.log(`${YELLOW("⚠")} ${slug}  ${DIM(`${project.tasks.length} tasks, ok with warnings`)}`);
      for (const w of warnings) console.log(`    ${YELLOW("•")} ${w}`);
      console.log("");
      warnCount += warnings.length;
    } else {
      console.log(`${GREEN("✓")} ${slug}  ${DIM(`${project.tasks.length} tasks`)}`);
    }
  }

  console.log("");
  if (errorCount > 0) {
    console.log(RED(`FAILED — ${errorCount} project(s) with errors` + (warnCount ? `, ${warnCount} warning(s)` : "")));
    return 1;
  }
  console.log(GREEN(`OK — all ${slugs.length} project(s) valid` + (warnCount ? ` (${warnCount} warning(s))` : "")));
  return 0;
}

process.exit(main());
