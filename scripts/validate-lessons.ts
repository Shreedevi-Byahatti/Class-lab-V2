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
 * Concept-registry integrity is a HARD error: any conceptIds / introducesConcept that
 * isn't a real id in client/src/data/concepts/registry.json fails the build. A typo or
 * a phantom "concept" (e.g. a game command masquerading as one) can't ship silently.
 *
 * Also emits non-blocking WARNINGS for things that aren't structural errors but are
 * almost always mistakes: a project id that doesn't match its filename/registry slug.
 */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { ProjectSchema } from "../client/src/data/projects/schema.ts";
import { BOXED_BLIP_SCENES } from "../client/src/components/concepts/scenes/blipScenes.tsx";
import { liveKeyProblem } from "../client/src/lib/doodle/liveMatch.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECTS_DIR = resolve(HERE, "../client/src/data/projects");
const CONCEPTS_PATH = resolve(HERE, "../client/src/data/concepts/registry.json");

/** Every diagram key ConceptBeats can render, read out of the three registry
 *  source files. Importing them is not possible here — LessonDiagrams reaches
 *  through the "@/" alias, which no script resolves — so the keys are lifted
 *  from `export const X_DIAGRAMS = { "key": … }` textually. A registry whose
 *  file moves simply yields no keys, and the check below turns itself off
 *  rather than failing every lesson. */
function readDiagramKeys(root: string): Set<string> {
  const files = [
    "client/src/components/concepts/LessonDiagrams.tsx",
    "client/src/components/concepts/ProbabilityDiagrams.tsx",
    "client/src/components/concepts/BlipDiagrams.tsx",
    "client/src/components/concepts/HatchDiagrams.tsx",
    "client/src/components/concepts/VoiceDiagrams.tsx",
    "client/src/components/concepts/VoiceDiagramsL2.tsx",
    "client/src/components/concepts/VoiceDiagramsL3.tsx",
    "client/src/components/concepts/VoiceDiagramsL4.tsx",
    "client/src/components/concepts/VoiceDiagramsL5.tsx",
    "client/src/components/concepts/VoiceDiagramsL6.tsx",
    "client/src/components/concepts/VoiceDiagramsL7.tsx",
    "client/src/components/concepts/VoiceDiagramsL8.tsx",
    "client/src/components/concepts/LinearDiagrams.tsx",
    "client/src/components/concepts/DoodleDiagrams.tsx",
  "client/src/components/concepts/DoodleStoryDiagrams.tsx",
    "client/src/components/concepts/AgentDiagrams.tsx",
    "client/src/components/concepts/ProductDiagrams.tsx",
    "client/src/components/concepts/TtmDiagrams.tsx",
    "client/src/components/concepts/QuizMasterDiagrams.tsx",
    "client/src/components/concepts/DoodleRecordDiagrams.tsx",
    "client/src/components/concepts/DoodlePictureRegistry.tsx",
    "client/src/components/concepts/DoodleCollectionTeaching.tsx",
    "client/src/components/concepts/DoodleM8L2Diagrams.tsx",
    "client/src/components/concepts/DoodleM8L3Diagrams.tsx",
    "client/src/components/concepts/DoodleM8L4Diagrams.tsx",
    "client/src/components/concepts/DoodleM8L5Diagrams.tsx",
    "client/src/components/concepts/DoodleM8L1Diagrams.tsx",
    "client/src/components/concepts/DoodleM8L1Scenes.tsx",
    "client/src/components/concepts/DoodleM8L1Better.tsx", "client/src/components/concepts/DoodleM8L2Better.tsx", "client/src/components/concepts/DoodleM8L3Better.tsx", "client/src/components/concepts/DoodleM8L4Better.tsx", "client/src/components/concepts/DoodleM8L5Better.tsx",
  ];
  const referenceScenes = JSON.parse(readFileSync(resolve(root, "client/src/data/doodle-reference-scenes.json"), "utf8"));
  const keys = new Set<string>(Object.keys(referenceScenes.scenes));
  // Where each key was defined, so a key claimed by two registries is a hard
  // error rather than a silent last-wins overwrite. ALL_DIAGRAMS spreads the
  // maps in order (ConceptBeats.tsx), so a collision would replace a shipped
  // lesson's figure with a new module's and nothing would say so.
  const seenIn = new Map<string, string>();
  const collisions: string[] = [];
  for (const f of files) {
    const path = resolve(root, f);
    if (!existsSync(path)) continue;
    const src = readFileSync(path, "utf8");
    const start = src.search(/export const [A-Z0-9_]*DIAGRAMS[^=]*=\s*\{/); // digits allowed: VOICE_L2_DIAGRAMS
    if (start < 0) continue;
    const body = src.slice(start);
    const end = body.indexOf("\n};");
    for (const m of body.slice(0, end < 0 ? undefined : end).matchAll(/^\s{2}"([^"]+)":/gm)) {
      const prior = seenIn.get(m[1]);
      if (prior && prior !== f) collisions.push(`"${m[1]}" is defined in BOTH ${prior} and ${f}`);
      seenIn.set(m[1], f);
      keys.add(m[1]);
    }
  }
  if (collisions.length) {
    console.log(RED("✗ two diagram registries claim the same key — one lesson's figure would silently replace another's:"));
    for (const c of collisions) console.log(`    · ${c}`);
    process.exit(1);
  }
  return keys;
}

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

/** The concept registry's OWN shape. Nothing checked this before: loadConceptIds
 *  reads only `c.id`, so `category` and `level` could be anything and still ship
 *  green. That is exactly how 2026-08-16 happened -- three maths concepts went
 *  out with category "math" (never defined in registry.categories, which crashed
 *  /concepts for every viewer) and numeric level 1/2 against a
 *  "basic"|"intermediate"|"advanced" union (which rendered "Maths · 1" on the
 *  tile and made the sort comparator return NaN).
 *
 *  TypeScript cannot catch either: the registry is imported with an `as` cast,
 *  so the compiler takes the declared types on faith. This check is the only
 *  thing standing between a content typo and a live outage. */
function validateConceptRegistry(): number {
  const LEVELS = new Set(["basic", "intermediate", "advanced"]);
  let bad = 0;
  let raw: any;
  try {
    raw = readJson(CONCEPTS_PATH);
  } catch (e) {
    console.log(`${RED("✗")} concepts/registry.json  ${RED("could not read/parse")}`);
    console.log(`    ${RED(String((e as Error).message))}\n`);
    return 1;
  }
  const categories = Object.keys(raw?.categories ?? {});
  const known = new Set(categories);
  if (!categories.length) {
    console.log(`${RED("✗")} concepts/registry.json  ${RED("has no `categories` map")}\n`);
    return 1;
  }
  for (const c of (raw?.concepts ?? []) as any[]) {
    if (!known.has(c?.category)) {
      console.log(
        `${RED("✗")} concept ${c?.id}  category ${JSON.stringify(c?.category)} ` +
          `${RED("is not defined in registry.categories")} (have: ${categories.join(", ")})`,
      );
      bad++;
    }
    if (!LEVELS.has(c?.level)) {
      console.log(
        `${RED("✗")} concept ${c?.id}  level ${JSON.stringify(c?.level)} ` +
          `${RED("must be basic | intermediate | advanced")}`,
      );
      bad++;
    }
  }
  if (bad) console.log("");
  else console.log(`${DIM(`concepts/registry.json: ${raw.concepts.length} concept(s), ${categories.length} categories — OK`)}\n`);
  return bad;
}

function main(): number {
  const diagramKeys = readDiagramKeys(resolve(HERE, ".."));
  const slugs = readJson(resolve(PROJECTS_DIR, "index.json")) as string[];
  const conceptIds = loadConceptIds();

  let errorCount = validateConceptRegistry();

  // ---- the banned name, EVERYWHERE a child can read it (HARD error) ----
  // Every blocker the QA pass found had cleared all nine gates, because the
  // gates read lesson JSON and bench behaviour. The name leaked back in through
  // four files none of them scan: the onboarding slides, the concept bodies a
  // child opens from the NEW-CONCEPT card, the module page (its route is not
  // behind a student check), and copy rendered from components. So scan those
  // too, for the one product fact this module cannot get wrong.
  {
    const OLD = /\b(Blips?|Blorp)\b|\{[bB]lipName\}/;
    const files = [
      "client/src/data/projects/blip-l1-hatch-slides.ts",
      "client/src/data/projects/blip-l2-feed-it-slides.ts",
      "client/src/data/projects/blip-l3-train-test-slides.ts",
      "client/src/data/projects/blip-l4-new-eyes-slides.ts",
      "client/src/data/projects/blip-l5-break-it-slides.ts",
      "client/src/data/projects/blip-l6-unfair-slides.ts",
      "client/src/data/projects/blip-l7-ghosts-slides.ts",
      "client/src/data/projects/blip-l8-ghost-map-slides.ts",
      "client/src/data/projects/blip-l9-drop-day-slides.ts",
      "client/src/data/concepts/registry.json",
      "client/src/data/modules/how-ai-works.json",
      "client/src/components/concepts/BlipDiagrams.tsx",
      "client/src/components/concepts/scenes/blipScenes.tsx",
      "client/src/components/concepts/LessonInteractions.tsx",
      "client/src/lib/blockly/stages/TrainerStage.tsx",
      "client/src/lib/blockly/stages/HatchStage.tsx",
      "client/src/components/concepts/HatchDiagrams.tsx",
    ];
    const leaks: string[] = [];
    for (const f of files) {
      const path = resolve(HERE, "..", f);
      if (!existsSync(path)) continue;
      readFileSync(path, "utf8").split("\n").forEach((line, i) => {
        // A comment explaining the rename is not a leak; a rendered string is.
        // Only what a child could READ: the contents of a string literal.
        // An identifier or a component named Blip is machinery, like the ids.
        const code = line.replace(/\/\/.*$/, "").replace(/^\s*\*.*$/, "");
        const strings = code.match(/"[^"]*"|'[^']*'|`[^`]*`/g) ?? [];
        if (strings.some((str) => OLD.test(str))) leaks.push(`${f}:${i + 1}  ${line.trim().slice(0, 76)}`);
      });
    }
    if (leaks.length) {
      console.log(`${RED("✗")} the bot is called Hatch, but these reach a child as "Blip"/"Blorp":`);
      for (const l of leaks) console.log(`    · ${l}`);
      console.log("");
      errorCount++;
    }
  }

  // ---- Module 8 batch 8.1: a simulation preview stays developer-only (HARD error) ----
  // `preview: "simulation"` turns off completion and XP; it must never ship to
  // a child. So: draft only, named in SIMULATION_PREVIEW_LESSONS (the dev-build
  // student allowance reads that list), and in no module. A Studio board
  // (`stageConfig.buddy`) appears only in such a lesson until 8.2 certifies it.
  {
    const boardsSrc = readFileSync(resolve(HERE, "../client/src/lib/buddy/boards.ts"), "utf8");
    const listed = new Set([...(/SIMULATION_PREVIEW_LESSONS[^=]*=\s*new Set\(\[([^\]]*)\]/.exec(boardsSrc)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]));
    const modulesDir = resolve(HERE, "../client/src/data/modules");
    const moduleText = existsSync(modulesDir) ? readdirSync(modulesDir).filter((f) => f.endsWith(".json")).map((f) => readFileSync(resolve(modulesDir, f), "utf8")).join("\n") : "";
    const problems: string[] = [];
    for (const slug of slugs) {
      const l = readJson(resolve(PROJECTS_DIR, `${slug}.json`)) as { preview?: string; status?: string; tasks?: { id: string; stageConfig?: { buddy?: string } }[] };
      const boards = (l.tasks ?? []).filter((t) => t.stageConfig?.buddy).map((t) => t.id);
      type Beat = { type?: string; say?: string; caption?: string; options?: { label: string; correct?: boolean }[]; explainer?: { term?: string; text?: string; points?: string[] } };
      const tasksFull = (l.tasks ?? []) as unknown as { id: string; stepType?: string; theory?: { beats?: Beat[] } }[];
      // Codex 8.1 review: a child could jump straight to the recap and read
      // "Three things you did" with green ticks. A preview's recap claims nothing.
      if (l.preview === "simulation") {
        const CLAIM = /\b(you did|you can now|today you|you have done|now you have|well done|you've (?:learned|made|built))\b/i;
        for (const t of tasksFull.filter((x) => x.stepType === "reflect")) {
          (t.theory?.beats ?? []).forEach((b, i) => {
            for (const txt of [b.say, b.caption, b.explainer?.term, b.explainer?.text, ...(b.explainer?.points ?? [])]) {
              if (txt && CLAIM.test(txt)) problems.push(`${slug}/${t.id} beat ${i}: a simulation preview's recap may not claim work ("${txt.slice(0, 60)}")`);
            }
          });
        }
      }
      // Codex 8.1 review: four keys were the uniquely longest option, which gives
      // the answer away. Held for every preview (Module 8) lesson from day one.
      if (l.preview === "simulation") {
        for (const t of tasksFull) {
          (t.theory?.beats ?? []).forEach((b, i) => {
            const ops = b.options ?? [];
            const key = ops.find((o) => o.correct);
            if (!key || ops.length < 3) return;
            const longest = Math.max(...ops.map((o) => o.label.length));
            if (key.label.length === longest && ops.filter((o) => o.label.length === longest).length === 1) {
              problems.push(`${slug}/${t.id} beat ${i}: the key "${key.label}" is the uniquely longest option`);
            }
          });
        }
      }
      if (l.preview === "simulation") {
        if (l.status !== "draft") problems.push(`${slug}: preview "simulation" needs status "draft" (is ${l.status ?? "published"})`);
        if (!listed.has(slug)) problems.push(`${slug}: preview lesson missing from SIMULATION_PREVIEW_LESSONS (client/src/lib/buddy/boards.ts)`);
        if (moduleText.includes(`"${slug}"`)) problems.push(`${slug}: a simulation preview must not be in any module`);
      } else if (boards.length) problems.push(`${slug}: Module 8 Studio boards (${boards.join(", ")}) outside a simulation preview`);
    }
    for (const id of listed) if (!slugs.includes(id)) problems.push(`SIMULATION_PREVIEW_LESSONS names ${id}, which is not in index.json`);
    if (problems.length) {
      console.log(`${RED("✗")} simulation preview rules:`);
      for (const p of problems) console.log(`    · ${p}`);
      console.log("");
      errorCount++;
    }
  }

  // ---- no em-dashes in anything a child reads, EVERYWHERE (HARD error) ----
  // The copy convention (no em-dashes in kid copy) was enforced on lesson JSON
  // and then leaked through the same door the name did: strings rendered from
  // components, the module page and the rail. A child met "empty — feed it
  // examples" on the bench and "Sorted — hide my rule" in the game while every
  // lesson file was clean. So the rule scans the rendered sources too. Comments
  // are stripped first (a comment is not copy), and the bare "—" glyph the wall
  // shows in an empty score slot is a placeholder, not prose, so it is allowed.
  {
    const files = [
      "client/src/data/projects/blip-l1-hatch-slides.ts",
      "client/src/data/projects/blip-l2-feed-it-slides.ts",
      "client/src/data/projects/blip-l3-train-test-slides.ts",
      "client/src/data/projects/blip-l4-new-eyes-slides.ts",
      "client/src/data/projects/blip-l5-break-it-slides.ts",
      "client/src/data/projects/blip-l6-unfair-slides.ts",
      "client/src/data/projects/blip-l7-ghosts-slides.ts",
      "client/src/data/projects/blip-l8-ghost-map-slides.ts",
      "client/src/data/projects/blip-l9-drop-day-slides.ts",
      "client/src/data/concepts/registry.json",
      "client/src/data/modules/how-ai-works.json",
      "client/src/components/concepts/BlipDiagrams.tsx",
      "client/src/components/concepts/scenes/blipScenes.tsx",
      "client/src/components/concepts/LessonInteractions.tsx",
      "client/src/lib/blockly/stages/TrainerStage.tsx",
      "client/src/lib/blockly/stages/HatchStage.tsx",
      "client/src/components/concepts/HatchDiagrams.tsx",
      "client/src/components/workspace/SproutSidebar.tsx",
      "client/src/data/projects/voice-l1-hatchs-voice-slides.ts",
      "client/src/lib/blockly/stages/BuddyStage.tsx",
      "client/src/components/concepts/VoiceDiagrams.tsx",
      "client/src/components/concepts/VoiceDiagramsL2.tsx",
      "client/src/components/concepts/VoiceDiagramsL3.tsx",
      "client/src/components/concepts/VoiceDiagramsL4.tsx",
      "client/src/components/concepts/VoiceDiagramsL5.tsx",
      "client/src/components/concepts/VoiceDiagramsL6.tsx",
      "client/src/components/concepts/VoiceDiagramsL7.tsx",
      "client/src/components/concepts/VoiceDiagramsL8.tsx",
    "client/src/components/concepts/VoiceDiagramsL7.tsx",
    "client/src/components/concepts/VoiceDiagramsL8.tsx",
      "client/src/lib/blockly/stages/BuddyBoardsL3.tsx",
      "client/src/data/projects/voice-l3-context-slides.ts",
      "client/src/lib/blockly/stages/BuddyBoardsL2.tsx",
      "client/src/lib/blockly/stages/buddyParts.tsx",
      "client/src/data/projects/voice-l2-say-what-slides.ts",
      "client/src/pages/ProjectWorkspacePage.tsx",
    ];
    const dashes: string[] = [];
    // The concept registry is shared with every live module, and their authors
    // keep their own punctuation: only the concepts a Module 7 lesson credits
    // (its `conceptIds`) are this module's copy.
    const blipConceptIds = new Set<string>();
    for (const slug of slugs) {
      if (!slug.startsWith("blip-")) continue;
      const lesson = readJson(resolve(PROJECTS_DIR, `${slug}.json`)) as { tasks?: { conceptIds?: string[] }[] };
      for (const t of lesson.tasks ?? []) for (const c of t.conceptIds ?? []) blipConceptIds.add(c);
    }
    for (const f of files) {
      const path = resolve(HERE, "..", f);
      if (!existsSync(path)) continue;
      if (f.endsWith("registry.json")) {
        const reg = readJson(path) as { concepts?: ({ id: string } & Record<string, unknown>)[] };
        for (const c of reg.concepts ?? []) {
          if (!blipConceptIds.has(c.id)) continue;
          for (const [k, v] of Object.entries(c)) {
            if (typeof v === "string" && /[—–]/.test(v)) dashes.push(`${f} ${c.id}.${k}  ${v.slice(0, 76)}`);
            if (Array.isArray(v)) v.forEach((x, i) => { if (typeof x === "string" && /[—–]/.test(x)) dashes.push(`${f} ${c.id}.${k}[${i}]  ${x.slice(0, 76)}`); });
          }
        }
        continue;
      }
      const src = readFileSync(path, "utf8");
      const noBlock = f.endsWith(".json") ? src : src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
      noBlock.split("\n").forEach((line, i) => {
        const code = f.endsWith(".json") ? line : line.replace(/\/\/.*$/, "");
        const copy = code.replace(/["'\`]—["'\`]/g, "");
        if (/[—–]/.test(copy)) dashes.push(`${f}:${i + 1}  ${line.trim().slice(0, 76)}`);
      });
    }
    if (dashes.length) {
      console.log(`${RED("✗")} no em-dashes in kid copy, but these rendered strings carry one:`);
      for (const l of dashes) console.log(`    · ${l}`);
      console.log("");
      errorCount++;
    }
  }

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

    const project = result.data;

    // ---- concept-registry integrity (HARD error) ----
    // Every conceptIds / introducesConcept reference must resolve to a real id
    // in the registry. Skip only if the registry itself failed to load (size 0),
    // so a broken registry read doesn't mask every lesson at once.
    if (conceptIds.size > 0) {
      const unknown = new Set<string>();
      for (const task of project.tasks) {
        for (const c of task.conceptIds ?? []) {
          if (!conceptIds.has(c)) unknown.add(c);
        }
        if (task.introducesConcept && !conceptIds.has(task.introducesConcept)) {
          unknown.add(task.introducesConcept);
        }
      }
      if (unknown.size) {
        console.log(`${RED("✗")} ${slug}  ${RED(`${unknown.size} unknown concept id(s)`)}`);
        console.log(`    ${RED("•")} not in concept registry: ${[...unknown].join(", ")}`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- every explainer.diagram must name a real diagram (HARD error) ----
    // ConceptBeats looks the key up in ALL_DIAGRAMS and renders NOTHING when it
    // misses — a typo'd key is a blank slot on a child's screen that typecheck,
    // build and the schema all pass clean.
    if (diagramKeys.size) {
      const unknown: string[] = [];
      for (const task of project.tasks) {
        (task.theory?.beats ?? []).forEach((beat: Record<string, unknown>, bi: number) => {
          const ex = beat.explainer as { diagram?: string; reveal?: { diagram?: string } } | undefined;
          // a held reveal's diagram is a slide too, so it is held to the same rule
          for (const key of [ex?.diagram, ex?.reveal?.diagram]) {
            if (!key) continue;
            // live keys (paid L1) are not in a registry file: they resolve only
            // if the pack card exists and the real prepared model answers for it
            const live = liveKeyProblem(key);
            if (live === null) continue;
            if (live !== undefined) unknown.push(`${task.id} beat ${bi}: "${key}" (${live})`);
            else if (!diagramKeys.has(key)) unknown.push(`${task.id} beat ${bi}: "${key}"`);
          }
        });
      }
      if (unknown.length) {
        console.log(`${RED("✗")} ${slug}`);
        console.log(RED("  explainer.diagram names a diagram that does not exist — the slide renders BLANK:"));
        for (const u of unknown) console.log(`    · ${u}`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- a slide a child can actually read (HARD error, Module 7) ----
    // Grades 3-5. The module shipped with eighteen slides over 45 words, the
    // worst at 66, several of them describing a procedure the activity was
    // about to walk the child through anyway. 45 is roughly the point where a
    // narration stops being read and starts being skipped; the module now
    // averages 25. Scoped to blip-* so it does not retro-fail other lessons.
    if (slug.startsWith("blip-") || slug.startsWith("doodle-")) {
      // Teach the Machine is Grades 1-2: a six-year-old's attention is shorter
      // still, so the doodle family caps a read-aloud at 32 words.
      const SAY_MAX = slug.startsWith("doodle-") ? 32 : 45;
      const wordy: string[] = [];
      for (const task of project.tasks) {
        (task.theory?.beats ?? []).forEach((beat: Record<string, unknown>, bi: number) => {
          const say = typeof beat.say === "string" ? beat.say : "";
          const n = say.split(/\s+/).filter(Boolean).length;
          if (n > SAY_MAX) wordy.push(`${task.id} beat ${bi}: ${n} words`);
        });
      }
      if (wordy.length) {
        console.log(`${RED("✗")} ${slug}`);
        console.log(RED(`  a slide is too long to read aloud (max ${SAY_MAX} words for this family):`));
        for (const w of wordy) console.log(`    · ${w}`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- a teacher key only where an answer can be right or wrong ----
    // .claude/skills/teacher-key/SKILL.md: the key is what a teacher opens
    // one-handed mid-class. It belongs on a step with a solution or a quiz, and
    // NEVER on a story, a celebration or a recap - there is nothing to be right
    // about, so the card opens on a bare line. hasTeacherKey
    // (TeacherKeyCard.tsx:88) suppresses only `create`, so nine of these really
    // rendered, three of them cliffhanger teasers rather than teaches lines.
    // Unplugged steps keep theirs: the partner activity has a right answer in
    // the room, and the line is a teacher's only guide to an off-screen task.
    // Scoped to Module 7. One live lesson (probability-claims-g7) has three of
    // these too; retiring a key on a lesson already in front of teachers is a
    // separate call for its author, not a side effect of this module's work.
    if (slug.startsWith("blip-") || slug.startsWith("doodle-")) {
      const NEVER = new Set(["intro", "story", "reflect", "celebrate", "create"]);
      const stray: string[] = [];
      for (const task of project.tasks) {
        const t = task as { id: string; stepType?: string; teacherKey?: unknown };
        if (t.teacherKey && NEVER.has(t.stepType ?? "")) stray.push(`${t.id} (${t.stepType})`);
      }
      if (stray.length) {
        console.log(`${RED("✗")} ${slug}`);
        console.log(RED("  a teacher key on a step with nothing to be right about:"));
        for (const x of stray) console.log(`    · ${x}`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- no em-dashes anywhere in a Module 7 lesson (HARD error) ----
    // Same convention as above, on the lesson file itself: every string, the
    // teacher's read-aloud included, because `say` is spoken to the room.
    // Scoped to blip-* so a live lesson keeps its own author's punctuation.
    if (slug.startsWith("blip-") || slug.startsWith("doodle-")) {
      const hits: string[] = [];
      const scanDash = (v: unknown, where: string): void => {
        if (typeof v === "string") { if (/[—–]/.test(v)) hits.push(`${where}: "${v.slice(0, 60)}"`); return; }
        if (Array.isArray(v)) { v.forEach((x, i) => scanDash(x, `${where}[${i}]`)); return; }
        if (v && typeof v === "object") for (const [k, x] of Object.entries(v as Record<string, unknown>)) scanDash(x, where ? `${where}.${k}` : k);
      };
      scanDash(project, "");
      if (hits.length) {
        console.log(`${RED("✗")} ${slug}`);
        console.log(RED("  em-dashes in the lesson file:"));
        for (const h of hits.slice(0, 8)) console.log(`    · ${h}`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- Teach the Machine (G1-2): the mentor has ONE name, in copy only ----
    // lib/doodleWorld.ts MENTOR_NAME is the single source. Any other mentor or
    // world name in a doodle lesson's strings is a hard error, so a rename is
    // a one-line change caught here rather than a Blip→Hatch hunt.
    if (slug.startsWith("doodle-")) {
      const OTHER = /\b(Hatch|Blips?|Blorp|Tiny|Pib|Junior|Robo)\b/;
      const hits: string[] = [];
      const scanName = (v: unknown, where: string): void => {
        if (typeof v === "string") { if (OTHER.test(v)) hits.push(`${where}: "${v.slice(0, 60)}"`); return; }
        if (Array.isArray(v)) { v.forEach((x, i) => scanName(x, `${where}[${i}]`)); return; }
        if (v && typeof v === "object") for (const [k, x] of Object.entries(v as Record<string, unknown>)) { if (k === "id" || k === "interaction" || k === "scene" || k === "image" || k === "diagram" || k.endsWith("Id") || k.endsWith("Ids")) continue; scanName(x, where ? `${where}.${k}` : k); }
      };
      scanName(project, "");
      if (hits.length) {
        console.log(`${RED("✗")} ${slug}`);
        console.log(RED("  another mentor or world name in a Teach the Machine lesson (the mentor is lib/doodleWorld MENTOR_NAME):"));
        for (const h of hits.slice(0, 8)) console.log(`    · ${h}`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- the bot has ONE name (HARD error) ----
    // Children used to name the bot themselves, and the name then had to be
    // threaded through 93 copy sites, three components and two devices. It was
    // not: a child who called it Bolt met "your Blip" a step later and an alien
    // called "Blorp" a step after that. One fixed name, everywhere, and the
    // old ones cannot come back. Ids (blip-l1-hatch, blip-blorp-game) are not
    // copy and no child sees them, so only child-facing strings are checked.
    {
      const OLD = /\b(Blips?|Blorp)\b|\{[bB]lipName\}/;
      const stale: string[] = [];
      const scan = (v: unknown, where: string): void => {
        if (typeof v === "string") { if (OLD.test(v)) stale.push(`${where}: "${v.slice(0, 60)}"`); return; }
        if (Array.isArray(v)) { v.forEach((x, i) => scan(x, `${where}[${i}]`)); return; }
        if (v && typeof v === "object") {
          for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
            // ids and asset paths are machinery, not words a child reads
            if (k === "id" || k === "interaction" || k === "scene" || k === "image" || k === "diagram") continue;
            scan(x, where ? `${where}.${k}` : k);
          }
        }
      };
      scan(project, "");
      if (stale.length) {
        console.log(`${RED("✗")} ${slug}`);
        console.log(RED("  the bot is called Hatch — this copy still says Blip/Blorp:"));
        for (const t of stale.slice(0, 8)) console.log(`    · ${t}`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- the module's promise is in every lesson (HARD error) ----
    // "How AI Actually Works" is a claim about the AI a child meets outside
    // class. Five lessons taught the mechanism on Hatch and mentioned the
    // chatbot, the picture-maker or the face filter once each, in the last
    // beat, each under a different drawing, so nothing accumulated and a
    // child could finish without knowing Hatch is the same kind of machine as
    // the one on their tablet. Two rules make the bridge a contract L6-L9
    // inherit: one same-machine picture per lesson (the recurring map, that
    // lesson's row lit), and one transfer question per big check (asked about
    // a real AI, not Hatch), so the transfer is tested rather than hoped for.
    if (slug.startsWith("blip-")) {
      const tasks = project.tasks as { id: string; theory?: { beats?: Record<string, unknown>[] } }[];
      const beatsOf = (t: (typeof tasks)[number]) => t.theory?.beats ?? [];
      const diagramOf = (b: Record<string, unknown>) => String((b.explainer as { diagram?: string } | undefined)?.diagram ?? "");
      const hasMap = tasks.some((t) => beatsOf(t).some((b) => diagramOf(b).startsWith("blip-same-machine")));
      const big = tasks.find((t) => t.id === "big-check");
      const transfer = big ? beatsOf(big).filter((b) => b.transfer === true && Array.isArray(b.options)) : [];
      const problems: string[] = [];
      for (const t of tasks) beatsOf(t).forEach((b, i) => { if (b.transfer === true && !Array.isArray(b.options)) problems.push(`transfer: true on a beat that is not a question: ${t.id} beat ${i + 1}`); });
      if (!hasMap) problems.push("no beat carries a blip-same-machine diagram (the promise: Hatch is the same kind of machine as the chatbot, the photo app and the video feed)");
      if (!big) problems.push("no big-check step");
      else if (!transfer.length) problems.push("the big check has no question flagged transfer: true (one must ask about a real AI, not Hatch)");
      if (problems.length) {
        console.log(`${RED("✗")} ${slug}`);
        console.log(RED("  the same-machine bridge is a contract on every Module 7 lesson:"));
        for (const x of problems) console.log(`    · ${x}`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- every beat needs a visual (HARD error) ----
    // A beat with no image / scene / interaction / figure / explainer / recipe
    // and no options is not a plain caption slide: ConceptBeats.tsx:558 falls
    // through to a 96px floating DRAGON with the caption underneath. It is an
    // on-brand placeholder for an unfinished beat, and it validates, typechecks
    // and builds clean — so nothing caught it until somebody looked at the
    // slide. Twenty-seven of them nearly shipped inside Module 7.
    {
      const bare: string[] = [];
      for (const task of project.tasks) {
        const beats = task.theory?.beats ?? [];
        beats.forEach((beat: Record<string, unknown>, i: number) => {
          const hasVisual =
            beat.image || beat.scene || beat.interaction || beat.figure ||
            beat.explainer || beat.recipe || beat.options;
          if (!hasVisual) bare.push(`${task.id}.beats.${i}`);
        });
      }
      if (bare.length) {
        console.log(`${RED("✗")} ${slug}  ${RED(`${bare.length} beat(s) with no visual`)}`);
        console.log(`    ${RED("•")} renders the 🐲 placeholder: ${bare.join(", ")}`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- no tinted-cabinet placeholder on a teaching beat (HARD error) ----
    // <Frame> scenes are the module's stand-in for art that does not exist yet.
    // blipScenes.tsx says a teach diagram wrapped in one "reads as an empty
    // panel with a small picture in it — the box that has no business on a
    // lesson slide", and then ten of them shipped onto concept beats anyway.
    // Allowed on story / celebrate / cliffhanger, where they stand in for a
    // photograph until one exists.
    {
      const boxed = new Set<string>(BOXED_BLIP_SCENES);
      const OK_TYPES = new Set(["story", "celebrate", "cliffhanger"]);
      const offenders: string[] = [];
      for (const task of project.tasks) {
        (task.theory?.beats ?? []).forEach((beat: Record<string, unknown>, i: number) => {
          const scene = typeof beat.scene === "string" ? beat.scene : null;
          if (scene && boxed.has(scene) && !OK_TYPES.has(String(beat.type))) {
            offenders.push(`${task.id}.beats.${i} (${scene}, type=${String(beat.type)})`);
          }
        });
      }
      if (offenders.length) {
        console.log(`${RED("✗")} ${slug}  ${RED(`${offenders.length} boxed scene(s) on a teaching beat`)}`);
        console.log(`    ${RED("•")} use an explainer or real art: ${offenders.join(", ")}`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- every beat image must exist, with its .webp twin (HARD error) ----
    // Two ways a wired story beat silently shows nothing, both of which have
    // now happened here:
    //   1. The file is not there at all. art:optimize converts PNG -> JPEG and
    //      DELETES the PNG, but its repointing step was hardcoded to L1 while
    //      the generator wired five lessons — so 11 beats were left aimed at
    //      PNGs that no longer existed.
    //   2. The file is there but the .webp twin is not. OptImage.tsx:24 assumes
    //      a twin for ANY absolute path without checking, and its own comment
    //      says a <picture> whose .webp <source> 404s "does NOT fall back to
    //      the <img>" — so the beat renders blank. bridge-builder shipped that
    //      way on /tiny/bridge/span-build.jpg.
    {
      const publicDir = resolve(HERE, "..", "client", "public");
      const gone: string[] = [];
      const twinless: string[] = [];
      const checkSrcs = (where: string, srcs: unknown[]) => {
        for (const src of srcs.filter((s): s is string => typeof s === "string" && s.startsWith("/"))) {
          const onDisk = resolve(publicDir, "." + src);
          if (!existsSync(onDisk)) { gone.push(`${where} → ${src}`); continue; }
          if (/\.(png|jpe?g)$/i.test(src)) {
            const twin = onDisk.replace(/\.(png|jpe?g)$/i, ".webp");
            if (!existsSync(twin)) twinless.push(`${where} → ${src}`);
          }
        }
      };
      const optionImages = (opts: unknown) => (Array.isArray(opts) ? (opts as Record<string, unknown>[]).map((o) => o?.image) : []);
      for (const task of project.tasks) {
        // the beat's own picture, and any picture ANSWER (schema TheoryOption.image)
        (task.theory?.beats ?? []).forEach((beat: Record<string, unknown>, i: number) => checkSrcs(`${task.id}.beats.${i}`, [beat.image, ...optionImages(beat.options)]));
        // a learning page's end-check renders its options through the same QuestionPanel
        checkSrcs(`${task.id}.check`, optionImages((task.theory as { check?: { options?: unknown } } | undefined)?.check?.options));
      }
      // The Grade 1 quiz flags (schema `submit`, `readAloud`) belong on graded
      // questions only: on a slide they do nothing, and on a commit beat a
      // Check button would grade a prediction.
      const misflagged: string[] = [];
      for (const task of project.tasks) {
        (task.theory?.beats ?? []).forEach((beat: Record<string, unknown>, i: number) => {
          if (beat.submit === undefined && beat.readAloud === undefined) return;
          if (!Array.isArray(beat.options) || beat.commit === true) misflagged.push(`${task.id}.beats.${i}`);
        });
      }
      if (misflagged.length) {
        console.log(`${RED("✗")} ${slug}  ${RED("submit/readAloud on a beat that is not a graded question")}`);
        for (const m of misflagged) console.log(`    ${RED("•")} ${m}`);
        console.log("");
        // reported, and the image report below still runs for this lesson
        if (!gone.length && !twinless.length) { errorCount++; continue; }
      }
      if (gone.length || twinless.length) {
        console.log(`${RED("✗")} ${slug}  ${RED(`${gone.length + twinless.length} broken beat image(s)`)}`);
        for (const g of gone) console.log(`    ${RED("•")} file missing: ${g}`);
        for (const t of twinless) console.log(`    ${RED("•")} no .webp twin (renders blank): ${t} — run: python3 scripts/gen-webp.py`);
        console.log("");
        errorCount++;
        continue;
      }
    }

    // ---- soft warnings (do not fail the build) ----
    const warnings: string[] = [];
    if (project.id !== slug) {
      warnings.push(`project id "${project.id}" != registry slug "${slug}"`);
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
