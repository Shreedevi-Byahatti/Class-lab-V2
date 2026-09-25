#!/usr/bin/env node
/**
 * preview-capability-check — does the phone preview's iframe sandbox actually
 * ALLOW what the shipped lessons need it to do?
 *
 * WHY THIS EXISTS (2026-08-20)
 * `Build Your Planner` shipped with `PhonePreview`'s iframe at
 * `sandbox="allow-scripts"`. Per the HTML sandbox spec, omitting `allow-forms`
 * makes the browser BLOCK form submission inside that document. The entire
 * lesson hangs off `form.addEventListener("submit", ...)` fired by a
 * `<button type="submit">`, so a child pressed **Add** and nothing happened:
 * no task row on step 9, no cross-off on step 11, an empty app on step 12.
 *
 * It shipped and survived because grading is SOURCE-based by design (the
 * sandbox has no `allow-same-origin`, so validators read the generated code, not
 * the rendered DOM). Every `✓ Check` matched `js_contains:addEventListener`,
 * `js_contains:appendChild`, … and went green over a completely inert app.
 * typecheck, build and validate:lessons were all green too. A TEACHER found it.
 *
 * That is the repo's recurring failure shape: content drifting away from the
 * code that runs it, with no gate spanning the two. So this script is that gate.
 * It does not render anything — it reads the sandbox token list out of
 * PhonePreview.tsx, reads what each shipped runtime:"web" lesson's OWN
 * solutionBlocks require, and fails if the host cannot deliver.
 *
 * Static and offline: JSON + one .tsx read. Safe anywhere, no DB, no network.
 *
 * Run: node scripts/preview-capability-check.mjs
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECTS_DIR = resolve(HERE, "../client/src/data/projects");
const PREVIEW_TSX = resolve(HERE, "../client/src/components/workspace/PhonePreview.tsx");

const RED = (s) => `\x1b[31m${s}\x1b[0m`;
const GREEN = (s) => `\x1b[32m${s}\x1b[0m`;
const DIM = (s) => `\x1b[2m${s}\x1b[0m`;

/** Block type → the sandbox token its generated code needs at RUNTIME.
 *  Keyed off block type, not generated text, so it survives copy edits.
 *  Add an entry whenever a new block needs a capability the sandbox gates
 *  (allow-modals for alert/confirm, allow-popups for window.open, …). */
const BLOCK_NEEDS = {
  // container: form.addEventListener("submit", …) — dead without allow-forms
  web_on_add: "allow-forms",
  // <button id="add-btn" type="submit"> — the thing that fires that submit
  web_add_button: "allow-forms",
};

/** Every block type in a serialised Blockly workspace, at any nesting depth. */
function blockTypes(node, out = new Set()) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const n of node) blockTypes(n, out);
    return out;
  }
  if (typeof node.type === "string") out.add(node.type);
  for (const v of Object.values(node)) {
    if (v && typeof v === "object") blockTypes(v, out);
  }
  return out;
}

function readSandboxTokens() {
  const src = readFileSync(PREVIEW_TSX, "utf8");
  // The literal on the <iframe>. Deliberately strict: a computed/interpolated
  // sandbox would not match, and failing loudly beats guessing.
  const m = src.match(/sandbox=(?:"([^"]*)"|\{`([^`]*)`\})/);
  if (!m) return null;
  return new Set((m[1] ?? m[2]).trim().split(/\s+/).filter(Boolean));
}

function main() {
  const tokens = readSandboxTokens();
  if (!tokens) {
    console.log(`${RED("✗")} could not find a literal sandbox="…" on the iframe in`);
    console.log(`    ${PREVIEW_TSX}`);
    console.log(`    ${RED("This check cannot verify a computed sandbox. Keep it a literal.")}`);
    return 1;
  }
  // Non-negotiable: reading into the student document is what allow-same-origin
  // would enable, and source-based grading exists BECAUSE we don't have it.
  if (tokens.has("allow-same-origin")) {
    console.log(`${RED("✗")} PhonePreview sandbox contains ${RED("allow-same-origin")}`);
    console.log(`    That breaks student-app isolation. Never add it.`);
    return 1;
  }
  console.log(DIM(`PhonePreview sandbox: ${[...tokens].join(" ")}`));

  // Every OTHER frame that runs a child's app (the grader's hidden behaviour
  // probe, webBehaviour.ts) must use exactly the same sandbox, so a Check
  // never grades an app under different rules than the phone runs it.
  for (const rel of ["../client/src/lib/webBehaviour.ts"]) {
    const src = readFileSync(resolve(HERE, rel), "utf8");
    const m = src.match(/setAttribute\("sandbox",\s*"([^"]*)"\)/);
    const other = m ? new Set(m[1].trim().split(/\s+/).filter(Boolean)) : null;
    const same = other && other.size === tokens.size && [...other].every((t) => tokens.has(t));
    if (!same) {
      console.log(`${RED("✗")} ${rel} sandbox ${other ? `"${[...other].join(" ")}"` : "not found as a literal"} differs from PhonePreview's`);
      return 1;
    }
    console.log(DIM(`${rel.split("/").pop()} sandbox matches`));
  }

  const slugs = JSON.parse(readFileSync(resolve(PROJECTS_DIR, "index.json"), "utf8"));
  let bad = 0;
  let checked = 0;

  for (const slug of slugs) {
    const project = JSON.parse(readFileSync(resolve(PROJECTS_DIR, `${slug}.json`), "utf8"));
    if (project.runtime !== "web") continue;
    checked++;

    // What the lesson's own answer key uses. starterBlocks too: a starter block
    // that needs a capability is just as dead as a solution one.
    const needs = new Map(); // token → [ "task/blockType", … ]
    for (const task of project.tasks ?? []) {
      for (const key of ["starterBlocks", "solutionBlocks"]) {
        for (const type of blockTypes(task[key])) {
          const token = BLOCK_NEEDS[type];
          if (!token) continue;
          if (!needs.has(token)) needs.set(token, []);
          needs.get(token).push(`${task.id}/${type}`);
        }
      }
    }

    const missing = [...needs.keys()].filter((t) => !tokens.has(t));
    if (missing.length) {
      console.log(`${RED("✗")} ${slug}  ${RED(`preview sandbox is missing: ${missing.join(", ")}`)}`);
      for (const t of missing) {
        const uniq = [...new Set(needs.get(t))];
        console.log(`    ${RED("•")} ${t} is required by ${uniq.length} block(s): ${uniq.slice(0, 6).join(", ")}`);
      }
      console.log(
        `    ${RED("Effect:")} the browser blocks that capability, so the child's app is inert`,
      );
      console.log(
        `    ${DIM("while every source-based ✓ Check still passes. Fix PhonePreview.tsx.")}`,
      );
      bad++;
      continue;
    }
    const used = [...needs.keys()];
    console.log(
      `${GREEN("✓")} ${slug}  ${DIM(used.length ? `needs ${used.join(", ")} — all granted` : "needs no gated capability")}`,
    );
  }

  console.log("");
  if (bad) {
    console.log(RED(`FAILED — ${bad} runtime:"web" lesson(s) need capabilities the preview denies`));
    return 1;
  }
  console.log(GREEN(`OK — ${checked} runtime:"web" lesson(s) can actually run in the preview`));
  return 0;
}

process.exit(main());
