#!/usr/bin/env node
// portfolio-piece-check.mjs — checks every lesson's `portfolio` block against
// docs/portfolio/PIECE-CONTRACT.md §2. Owned by the portfolio session; layout
// calls checkPortfolioPieces() from lesson-consistency-check.mjs (one line), so
// it runs inside `pnpm validate:lessons`. Also runnable alone:
//
//   node scripts/portfolio-piece-check.mjs
//
// Errors fail the run; warnings are printed and pass.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { checkApiPortfolioCopy } from "./gen-api-portfolio.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PIECE_KINDS = ["hatch-exhibit", "sheet", "maze-run", "game-run", "python-output", "comic", "web-app", "doodle-exhibit"];
const ROLES = ["capstone", "demo"];
const EMOJI = /\p{Extended_Pictographic}/u;
const KEYS = new Set(["role", "piece", "title", "summary", "fixStep", "source", "art"]);
const ART_KEYS = new Set(["image", "moment", "motion"]);

/** @param {{ projects: Record<string, any>, catalog: any }} data */
export function checkPortfolioPieces({ projects, catalog }) {
  const errors = [];
  const warnings = [];
  const lessonById = new Map(catalog.lessons.map((l) => [l.id, l]));
  const capstonesByModule = new Map();

  for (const [id, p] of Object.entries(projects)) {
    const m = p.portfolio;
    if (m === undefined) continue;
    const at = `${id}.json portfolio`;
    if (!m || typeof m !== "object" || Array.isArray(m)) { errors.push(`${at}: must be an object`); continue; }
    for (const k of Object.keys(m)) if (!KEYS.has(k)) errors.push(`${at}: unknown key "${k}"`);
    if (!ROLES.includes(m.role)) errors.push(`${at}.role: "${m.role}" is not one of ${ROLES.join(", ")}`);
    if (!PIECE_KINDS.includes(m.piece)) errors.push(`${at}.piece: "${m.piece}" is not a piece kind`);
    for (const [k, max] of [["title", 32], ["summary", 120]]) {
      const v = m[k];
      if (typeof v !== "string" || !v.trim()) errors.push(`${at}.${k}: required`);
      else {
        if ([...v].length > max) errors.push(`${at}.${k}: ${[...v].length} characters, at most ${max}`);
        if (EMOJI.test(v)) errors.push(`${at}.${k}: no emoji`);
      }
    }
    const taskIds = new Set((p.tasks ?? []).map((t) => t.id));
    if (!taskIds.has(m.fixStep)) errors.push(`${at}.fixStep: "${m.fixStep}" is not a task id in this lesson`);
    if (m.source !== undefined && (typeof m.source !== "object" || (m.source.output !== undefined && typeof m.source.output !== "string"))) {
      errors.push(`${at}.source: must be { output?: string }`);
    }

    if (m.art !== undefined) {
      if (!m.art || typeof m.art !== "object" || Array.isArray(m.art)) errors.push(`${at}.art: must be an object`);
      else {
        for (const k of Object.keys(m.art)) if (!ART_KEYS.has(k)) errors.push(`${at}.art: unknown key "${k}"`);
        for (const k of ["image", "moment"]) {
          const v = m.art[k];
          if (v === undefined) continue;
          if (typeof v !== "string" || !/^\/[\w./-]+\.(png|webp|jpe?g|svg)$/i.test(v)) errors.push(`${at}.art.${k}: a path like /folder/file.webp`);
          else if (!existsSync(join(ROOT, "client/public", v))) errors.push(`${at}.art.${k}: ${v} is not in client/public`);
        }
        if (m.art.motion !== undefined && !["goal", "arrow"].includes(m.art.motion)) errors.push(`${at}.art.motion: "goal" or "arrow"`);
      }
    }

    const lesson = lessonById.get(id);
    const memberships = lesson?.memberships ?? [];
    if (!lesson) { warnings.push(`${at}: lesson is not in the catalog yet`); continue; }

    if (m.role === "demo") {
      const codingDemo = memberships.some((x) => x.audience === "demo" && x.curriculum.startsWith("coding-"));
      if (!codingDemo) errors.push(`${at}: role "demo" needs a coding demo curriculum membership (maths demos are never wall pieces)`);
    }
    if (m.role === "capstone") {
      const paid = memberships.filter((x) => x.audience === "paid");
      if (!paid.length) errors.push(`${at}: role "capstone" needs a paid module membership`);
      for (const x of paid) {
        (capstonesByModule.get(x.module) ?? capstonesByModule.set(x.module, []).get(x.module)).push(id);
        const mod = catalog.modules.find((mm) => mm.id === x.module);
        const last = mod?.lessonIds[mod.lessonIds.length - 1];
        if (last && last !== id) warnings.push(`${at}: capstone is not the last lesson of ${x.module} (last is ${last})`);
      }
    }
  }
  for (const [mod, ids] of capstonesByModule) {
    if (ids.length > 1) errors.push(`module ${mod}: ${ids.length} capstones (${ids.join(", ")}); at most one`);
  }
  // The API's generated engine and lesson extract must match the sources (P-27).
  errors.push(...checkApiPortfolioCopy());
  return { errors, warnings };
}

function loadData() {
  const dir = join(ROOT, "client/src/data/projects");
  const projects = {};
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json") || f === "index.json") continue;
    projects[f.slice(0, -5)] = JSON.parse(readFileSync(join(dir, f), "utf8"));
  }
  const catalog = JSON.parse(readFileSync(join(ROOT, "client/src/data/catalog.generated.json"), "utf8"));
  return { projects, catalog };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { errors, warnings } = checkPortfolioPieces(loadData());
  for (const w of warnings) console.log(`  ! ${w}`);
  for (const e of errors) console.log(`  ✗ ${e}`);
  const n = Object.values(loadData().projects).filter((p) => p.portfolio).length;
  if (errors.length) { console.log(`✗ portfolio pieces: ${errors.length} error(s)`); process.exit(1); }
  console.log(`✓ portfolio pieces: ${n} marked lesson(s) OK${warnings.length ? `, ${warnings.length} warning(s)` : ""}`);
}
