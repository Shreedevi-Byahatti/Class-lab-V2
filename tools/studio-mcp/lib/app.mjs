// The lesson inside the app: work on your own computer, see it offline, then push it to staging for a teacher to try.
//
//   studio_app_start      a folder next to this repo on the lesson's app branch (agent/ai02-nNN-app), cut from production
//   studio_preview_local  the app in that folder, OFFLINE: a fake database address, so nothing reaches production or
//                         staging, nothing is saved, no AI is called. Opens at http://localhost:<port>/projects/<id>?bypass=on
//   studio_push_to_staging  every check first; then commit, push the branch and open or update ONE draft PR to production
//                         marked "do not merge". Vercel then builds the branch on the staging app (staging database).
//   studio_staging_link   the staging link to send a teacher, read from the Vercel bot's comment on that PR
//
// Why not the `staging` branch: it is shared and far from production (1835 commits apart on 2026-12-08), so two
// lessons would collide there. Every pushed branch already gets its own link on the staging app.
// Why only the class-lab-staging link: Vercel ALSO builds every branch on the production project
// (classlab-brightchamps), and that link uses the live classroom database. It is never shared.
// Nothing here merges. Suneet reviews the staging link and merges the PR; that merge is the only way to production.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync, chmodSync, openSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { PROTECTED_BRANCHES, ROOT, checkModuleId, lessonKey, lessonNumber } from "./paths.mjs";
import { shellFor } from "./deps.mjs";

export const PRODUCTION = "claude/relaxed-galileo-vspgn";
export const STAGING_PROJECT = "class-lab-staging";
export const LIVE_PROJECT = "classlab-brightchamps";

/** Why a session on `branch` must not work on this lesson, or null. A lesson's own branch (agent/studio-<module>-nNN)
 *  holds that lesson only; other branches (the module plan, agent/studio-mcp) are not tied to one lesson. */
export function otherLessonsBranch(branch, module, lesson) {
  const m = String(branch).match(/^agent\/studio-([a-z0-9]+)-n(\d\d)$/);
  if (!m || lesson === undefined) return null;
  if (m[1] === checkModuleId(module).toLowerCase() && m[2] === lessonKey(lesson)) return null;
  return `This session is on ${branch} (${m[1].toUpperCase()} lesson ${m[2]}). ${checkModuleId(module)} lesson ${lessonKey(lesson)} has its own branch, agent/studio-${module.toLowerCase()}-n${lessonKey(lesson)}: start a session there. One lesson per branch.`;
}
export const appBranch = (module, lesson) => `agent/${checkModuleId(module).toLowerCase()}-n${lessonKey(lesson)}-app`;
export const appDir = (module, lesson) => resolve(ROOT, "..", `${basename(ROOT)}-${checkModuleId(module).toLowerCase()}-n${lessonKey(lesson)}-app`);
const WIN = process.platform === "win32";
// only pnpm and npx (.cmd files on Windows) go through a shell: git and gh carry messages with spaces and new lines
const sh = (cmd, args, cwd, opts = {}) => execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20, shell: shellFor(cmd), ...opts }).trim();
const gh = (cwd, ...args) => JSON.parse(sh("gh", ["api", ...args], cwd) || "null");
const tail = (s, n = 12) => String(s ?? "").trim().split("\n").slice(-n).join("\n");

/** The lesson's id in the app: the project file whose id starts with "<module>-nNN-" (e.g. ai02-n01-guessing-machine). */
export function lessonId(dir, module, lesson) {
  const prefix = `${checkModuleId(module).toLowerCase()}-n${lessonKey(lesson)}-`;
  const ids = JSON.parse(readFileSync(join(dir, "client/src/data/projects/index.json"), "utf8"));
  const list = Array.isArray(ids) ? ids : ids.projects ?? Object.keys(ids);
  return list.map((x) => (typeof x === "string" ? x : x.id)).find((id) => id?.startsWith(prefix)) ?? null;
}

/** A pre-push hook that refuses production, main and staging, in this clone's shared hooks folder (never replaces one). */
function guardPushes(dir) {
  const hooks = resolve(dir, sh("git", ["rev-parse", "--git-common-dir"], dir), "hooks");
  const hook = join(hooks, "pre-push");
  if (existsSync(hook)) return "kept the existing pre-push hook";
  mkdirSync(hooks, { recursive: true });
  writeFileSync(hook, `#!/bin/sh\n# studio: never push production, main or staging (only Suneet merges)\nwhile read local_ref local_sha remote_ref remote_sha; do\n  case "$remote_ref" in refs/heads/${PRODUCTION}|refs/heads/main|refs/heads/staging) echo "studio: pushing $remote_ref is not allowed. Push your agent/ branch; Suneet merges." >&2; exit 1;; esac\ndone\nexit 0\n`);
  chmodSync(hook, 0o755);
  return "installed a pre-push hook that refuses production, main and staging";
}

/** Where a lesson's app branch starts: the previous lesson's app branch while it is not merged yet (the module and the
 *  earlier lessons' parts live there until Suneet merges them), else production. */
export function appBase(module, lesson) {
  sh("git", ["fetch", "-q", "origin", PRODUCTION], ROOT);
  for (let n = lessonNumber(lesson) - 1; n >= 1; n--) {
    const prev = appBranch(module, n);
    if (sh("git", ["ls-remote", "--heads", "origin", prev], ROOT) === "") continue;
    sh("git", ["fetch", "-q", "origin", prev], ROOT);
    let merged = false;
    try { sh("git", ["merge-base", "--is-ancestor", `origin/${prev}`, `origin/${PRODUCTION}`], ROOT); merged = true; } catch { /* not merged */ }
    return merged ? `origin/${PRODUCTION}` : `origin/${prev}`;
  }
  return `origin/${PRODUCTION}`;
}

export function appStart({ module, lesson, dir = appDir(module, lesson) }) {
  const branch = appBranch(module, lesson);
  const base = appBase(module, lesson);
  const remote = sh("git", ["ls-remote", "--heads", "origin", branch], ROOT) !== "";
  if (remote) sh("git", ["fetch", "-q", "origin", branch], ROOT);
  let made = "reused";
  if (existsSync(dir) && !existsSync(join(dir, ".git"))) throw new Error(`${dir} exists but is not a lesson folder (no .git). Move or delete it, then run studio_app_start again.`);
  if (!existsSync(dir)) {
    sh("git", ["worktree", "add", "-q", ...(remote ? ["-B", branch, dir, `origin/${branch}`] : ["-b", branch, dir, base])], ROOT);
    made = remote ? "made from the pushed branch" : `made from ${base.replace("origin/", "")}`;
  } else if (remote) {
    try { sh("git", ["merge", "--ff-only", "-q", `origin/${branch}`], dir); } catch { /* local work ahead: keep it */ }
  }
  // bring in the earlier lesson's latest (its fixes, the module list) while it is not merged
  let stacked = null;
  if (base !== `origin/${PRODUCTION}`) {
    try { sh("git", ["merge", "--no-edit", "-q", base], dir); stacked = `includes ${base.replace("origin/", "")} (merge that lesson first)`; }
    catch { try { sh("git", ["merge", "--abort"], dir); } catch { /* nothing to abort */ } stacked = `could not bring in ${base.replace("origin/", "")} automatically (a conflict): ask the session to merge it and resolve`; }
  }
  const guard = guardPushes(dir);
  let install = "dependencies already installed";
  if (!existsSync(join(dir, "node_modules"))) { sh("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], dir, { timeout: 600000 }); install = "installed dependencies"; }
  return {
    dir, branch, folder: made, ...(stacked ? { stacked } : {}), guard, install, lessonId: lessonId(dir, module, lesson),
    next: [
      `Work ONLY in ${dir}: write the lesson there (client/src/data/projects/<id>.json, add the id to index.json, boards and pictures if new ones are needed).`,
      `Put the lesson in its module and nowhere else: add the id to the "${checkModuleId(module).toLowerCase()}" entry's lessonIds in client/src/data/catalog/modules.json, and in client/src/data/modules/${checkModuleId(module).toLowerCase()}.json turn lesson ${lessonNumber(lesson)}'s row from "placeholder" to "open" with its projectId. Its "status" is "teacher-preview" until Suneet launches the module. Then run node scripts/gen-catalog.mjs.`,
      "The reference is AI02 N01 on its app branch: client/src/data/projects/ai02-n01-guessing-machine.json, components/concepts/Ai02N01*.tsx, lib/doodle/ai02n01.ts(+test). Reuse its parts before making new ones.",
      "See it: studio_preview_local. Then send it: studio_push_to_staging. Then the link for the teacher: studio_staging_link.",
      "Never copy a .env file into this folder: the preview needs none and must never reach a real database.",
    ],
  };
}

const PREVIEW_PID = ".studio-preview.json";
export function previewLocal({ module, lesson, port = 5243, stop = false, dir = appDir(module, lesson) }) {
  if (!existsSync(dir)) throw new Error(`No app folder yet: run studio_app_start for lesson ${lessonKey(lesson)} first.`);
  const pidFile = join(dir, PREVIEW_PID);
  // the preview runs in its own process group (detached): stop the whole group, or vite outlives npx
  if (existsSync(pidFile)) {
    const { pid } = JSON.parse(readFileSync(pidFile, "utf8"));
    if (WIN) { try { sh("taskkill", ["/pid", String(pid), "/T", "/F"], dir); } catch { /* already gone */ } }
    else { try { process.kill(-pid, "SIGTERM"); } catch { try { process.kill(pid, "SIGTERM"); } catch { /* already gone */ } } }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 800);
  }
  if (stop) return { stopped: true };
  const id = lessonId(dir, module, lesson);
  // a fake database address beats any .env (Vite: values already in the environment win), so this preview cannot reach
  // production or staging; /api has no server behind it, so nothing is saved and no AI is called
  const env = { ...process.env, VITE_SUPABASE_URL: "http://localhost:9", VITE_SUPABASE_ANON_KEY: "offline-preview" };
  const log = openSync(join(dir, ".studio-preview.log"), "w");
  const child = spawn("npx", ["vite", "--port", String(port), "--strictPort"], { cwd: join(dir, "client"), env, detached: !WIN, shell: WIN, stdio: ["ignore", log, log] });
  child.unref();
  writeFileSync(pidFile, JSON.stringify({ pid: child.pid, port }));
  const base = `http://localhost:${port}`;
  let up = false;
  for (let i = 0; i < 60 && !up; i++) {
    try { up = sh("curl", ["-s", "--noproxy", "*", "-o", WIN ? "NUL" : "/dev/null", "-w", "%{http_code}", base], dir) === "200"; } catch { /* not up yet */ }
    if (!up) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  }
  if (!up) throw new Error(`The preview did not start on port ${port}: see ${join(dir, ".studio-preview.log")}. Another preview on that port? Pass a different port.`);
  return {
    url: id ? `${base}/projects/${id}?bypass=on` : `${base}/?bypass=on`,
    lessonId: id, offline: "No database, no saving, no AI: the lesson plays in the browser only. Pictures and boards are real.",
    note: id ? undefined : "No lesson file with this lesson's id yet; the link opens the app's home page.",
    stop: "studio_preview_local with stop: true",
  };
}

/** Words that must never reach a child's or a teacher's screen in a Curriculum V2 lesson (LESSON-RULES section 7). */
export function lessonWordProblems(project) {
  const out = [];
  const SKIP = new Set(["imageDescription", "image", "thumbnail", "diagram", "interaction", "activity", "id", "ref", "revision"]);
  const walk = (v, path) => {
    if (typeof v === "string") {
      const where = path.join(".");
      if (/—/.test(v)) out.push(`${where}: an em dash`);
      if (/\b(?:she|he|her|hers|his|him)\b/i.test(v)) out.push(`${where}: "${v.match(/\b(?:she|he|her|hers|his|him)\b/i)[0]}" (never he or she: say "your teacher")`);
      if (/\bConcy\b/.test(v)) out.push(`${where}: Concy (no Concy on these lessons' screens)`);
      if (/\bGrades?\s*\d/i.test(v) && !/teacherNote|teacherPoints|teacherKey/.test(where)) out.push(`${where}: a grade name`);
      const mod = v.match(/\b(?:SAFE|CT|AI|DATA|PY|CAP|SCI|SPC|PROD)\d{2}\b/);
      if (mod) out.push(`${where}: names a module (${mod[0]})`);
      if (/\b(?:your|the|our) maze\b/i.test(v)) out.push(`${where}: names another module's maze`);
      return;
    }
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, [...path, i]));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) walk(x, [...path, k]);
  };
  walk(project, []);
  return out;
}

/** Every board a lesson uses must tell the teacher what the child did. A board reports through `boardNote`
 *  (lib/doodle/noteBoardPart): its facts are saved as the step's boardRecords and the teacher's classroom view
 *  shows them on the step's "work" tab (components/rooms/PeekPanel.tsx). A board that never calls it leaves the
 *  teacher with only the step's words. Quiz answers need nothing: every question beat sends a quiz_answer event.
 *  Static: finds the board's registration ("<key>": ...) in components/concepts, then its component, then a call. */
export function teacherViewProblems(dir, project) {
  const conceptsDir = join(dir, "client/src/components/concepts");
  const files = readdirSync(conceptsDir).filter((f) => f.endsWith(".tsx")).map((f) => ({ f, src: readFileSync(join(conceptsDir, f), "utf8") }));
  const boards = [];
  for (const task of project.tasks ?? []) {
    const sc = task.stageConfig ?? {};
    if (sc.mode === "activity" && sc.activity) boards.push({ key: sc.activity, step: task.id });
    for (const b of task.theory?.beats ?? []) if (b.interaction) boards.push({ key: b.interaction, step: task.id });
  }
  const out = [];
  // a board reports when it hands boardNote to a call: boardNote(...), boardNote?.(...), or a helper such as
  // tell(boardNote, ...), note(boardNote, ...), safeNote(boardNote, ...)
  const CALLS = /\b\w+\(\s*boardNote\b|\bboardNote\s*(?:\?\.)?\(/;
  for (const { key, step } of boards) {
    // the same key may be registered as a picture too (a diagram registry): try every registration, a board in any
    const regs = files.flatMap(({ f, src }) => src.split("\n").filter((l) => l.trim().startsWith(`"${key}":`)).map((line) => ({ f, src, line })));
    if (!regs.length) { out.push(`step ${step}: board "${key}" is not registered in components/concepts`); continue; }
    const seen = regs.map(({ f, src, line }) => {
      const rhs = line.slice(line.indexOf(":") + 1);
      const name = (rhs.match(/<([A-Z][A-Za-z0-9]+)/) ?? rhs.match(/\b(?!Props\b)([A-Z][A-Za-z0-9]+)\b/))?.[1];
      const start = name ? src.search(new RegExp(`\\nfunction ${name}\\b`)) : -1;
      if (start < 0) return { f, name, reports: false, found: false };
      const rest = src.slice(start + 1);
      const end = rest.slice(1).search(/\n(?:export )?(?:function|const) [A-Za-z]/);
      return { f, name, reports: CALLS.test(end < 0 ? rest : rest.slice(0, end + 1)), found: true };
    });
    if (seen.some((s) => s.reports)) continue;
    const where = seen.filter((s) => s.found).map((s) => `${s.name} in ${s.f}`).join(", ") || regs.map((r) => r.f).join(", ");
    out.push(`step ${step}: board "${key}" (${where}) never calls boardNote, so the teacher's classroom view shows only the step's words. Report what the child picked and their wrong tries, like the Lesson 1-5 boards do.`);
  }
  return out;
}

/** The lesson sits in its own module only (Suneet 2026-12-08: AI02 is module "ai02", unpublished until launch; the
 *  old Teach the Machine stays as it is), its module page lists it, and it is teacher-only while the module is not live. */
export function placementProblems(dir, module, lesson, id, project) {
  const want = checkModuleId(module).toLowerCase();
  const out = [];
  const mods = JSON.parse(readFileSync(join(dir, "client/src/data/catalog/modules.json"), "utf8"));
  const mine = mods.find((m) => m.id === want);
  if (!mine) return [`there is no "${want}" module in client/src/data/catalog/modules.json`];
  if (!mine.lessonIds.includes(id)) out.push(`"${id}" is not in the "${want}" module's lessonIds (client/src/data/catalog/modules.json)`);
  for (const m of mods) if (m.id !== want && m.lessonIds.includes(id)) out.push(`"${id}" is also in the "${m.id}" module: a lesson belongs to its own module only`);
  const page = join(dir, `client/src/data/modules/${want}.json`);
  const row = existsSync(page) ? (JSON.parse(readFileSync(page, "utf8")).lessons ?? []).find((l) => l.n === lessonNumber(lesson)) : null;
  if (!row) out.push(`client/src/data/modules/${want}.json has no row for lesson ${lessonNumber(lesson)}`);
  else if (row.status !== "open" || row.projectId !== id) out.push(`lesson ${lessonNumber(lesson)}'s row in client/src/data/modules/${want}.json must be "open" with projectId "${id}"`);
  if (mine.status === "unpublished" && (project.status ?? "published") === "published") out.push(`"${id}" is published while the "${want}" module is not live: make its "status" "teacher-preview" (students must not open it before Suneet launches the module)`);
  return out;
}

const CHECKS = [["typecheck", ["typecheck"]], ["validate:lessons", ["validate:lessons"]], ["test:client", ["test:client"]], ["build", ["build"]]];
export function pushToStaging({ module, lesson, message, title, footer = "", dry_run = false, dir = appDir(module, lesson) }) {
  if (!existsSync(dir)) throw new Error(`No app folder yet: run studio_app_start for lesson ${lessonKey(lesson)} first.`);
  const branch = sh("git", ["rev-parse", "--abbrev-ref", "HEAD"], dir);
  if (PROTECTED_BRANCHES.includes(branch) || !branch.startsWith("agent/")) throw new Error(`Refused: ${branch} is not a lesson branch. Only agent/ branches go to staging; production changes only through Suneet's merge.`);
  const changed = sh("git", ["status", "--porcelain"], dir);
  const secret = changed.split("\n").filter((l) => /(^|\/)\.env/.test(l.slice(3)));
  if (secret.length) throw new Error(`Refused: a .env file would be committed (${secret.map((l) => l.slice(3)).join(", ")}). Delete it from this folder; the lesson needs none.`);
  const id = lessonId(dir, module, lesson);
  if (!id) throw new Error(`No lesson file for ${checkModuleId(module)} lesson ${lessonKey(lesson)}: its id must start with "${checkModuleId(module).toLowerCase()}-n${lessonKey(lesson)}-" and be listed in index.json.`);
  const words = lessonWordProblems(JSON.parse(readFileSync(join(dir, `client/src/data/projects/${id}.json`), "utf8")));
  const results = [];
  results.push(words.length ? { check: "lesson words", ok: false, output: words.slice(0, 20).join("\n") } : { check: "lesson words", ok: true, output: "no em dash, no he or she, no Concy, no grade, no other module" });
  const project = JSON.parse(readFileSync(join(dir, `client/src/data/projects/${id}.json`), "utf8"));
  const place = placementProblems(dir, module, lesson, id, project);
  results.push(place.length ? { check: "module placement", ok: false, output: place.join("\n") } : { check: "module placement", ok: true, output: `in the ${checkModuleId(module).toLowerCase()} module only, on its module page, teacher-only until launch` });
  const teacher = teacherViewProblems(dir, project);
  results.push(teacher.length ? { check: "teacher view", ok: false, output: teacher.join("\n") } : { check: "teacher view", ok: true, output: "every board tells the teacher what the child did; quiz answers reach the teacher by themselves" });
  for (const [name, args] of CHECKS) {
    if (results.some((r) => !r.ok)) break; // stop at the first failure: fix it, then push again
    try { results.push({ check: name, ok: true, output: tail(sh("pnpm", args, dir, { timeout: 900000 }), 4) }); }
    catch (e) { results.push({ check: name, ok: false, output: tail(`${e.stdout ?? ""}\n${e.stderr ?? ""}`, 25) }); }
  }
  const failed = results.filter((r) => !r.ok);
  if (failed.length) return { pushed: false, why: "A check failed. Fix it, look again with studio_preview_local, then push again.", results };
  if (dry_run) return { pushed: false, dry_run: true, results };
  if (changed) {
    sh("git", ["add", "-A"], dir);
    sh("git", ["commit", "-q", "-m", message || `${checkModuleId(module)} N${lessonKey(lesson)}: lesson for staging review`], dir);
  }
  sh("git", ["push", "-q", "-u", "origin", branch], dir, { timeout: 120000 });
  const repo = repoSlug(dir);
  const body = prBody(module, lesson, id, footer);
  const open = gh(dir, `repos/${repo}/pulls?head=${repo.split("/")[0]}:${branch}&state=open`) ?? [];
  let pr = open[0];
  const prTitle = title || `${checkModuleId(module)} N${lessonKey(lesson)} in the app: draft for staging review (do not merge)`;
  if (pr) gh(dir, `repos/${repo}/pulls/${pr.number}`, "-X", "PATCH", "-f", `body=${body}`);
  else pr = gh(dir, `repos/${repo}/pulls`, "-X", "POST", "-f", `head=${branch}`, "-f", `base=${PRODUCTION}`, "-f", `title=${prTitle}`, "-f", `body=${body}`, "-F", "draft=true");
  return { pushed: true, branch, pr: pr.html_url, results, next: "The staging link is ready about 2 minutes after a push: studio_staging_link." };
}

function repoSlug(dir) {
  if (process.env.STUDIO_REPO) return process.env.STUDIO_REPO;
  const url = sh("git", ["remote", "get-url", "origin"], dir);
  const m = url.match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?$/) || url.match(/\/git\/([^/]+\/[^/]+?)(?:\.git)?$/);
  if (!m) throw new Error("Cannot tell the GitHub repo from origin; set STUDIO_REPO=owner/name");
  return m[1];
}

function prBody(module, lesson, id, footer) {
  return [
    `**Draft for staging review. Do not merge:** Suneet reviews the staging link and merges. Use **Squash and merge**.`,
    "",
    `Lesson: \`${id}\` (${checkModuleId(module)} lesson ${lessonKey(lesson)}).`,
    "",
    `It lives in the **${checkModuleId(module).toLowerCase()}** module, which is unpublished until launch: merging it changes nothing a classroom sees. If it was started from an earlier lesson's branch, its diff includes that lesson until that one is merged: **merge the lessons in order.**`,
    "",
    "**The link for the teacher** is the **class-lab-staging** row in the Vercel comment below (the studio tool `studio_staging_link` gives it with the lesson's path). It uses the staging database.",
    "**Never share the classlab-brightchamps row:** that build uses the live classroom database.",
    "",
    "Every push to this branch runs the studio checks first (lesson words, module placement, teacher view, typecheck, validate:lessons, test:client, build) and updates the same staging link.",
    "",
    "Teacher feedback: write it here as a comment, or send it to the lesson's author, who pastes it into the session.",
    footer ? `\n${footer}` : "",
  ].join("\n");
}

/** Read the staging link from the Vercel bot's PR comment: "[vc]: #<id>:<base64 JSON with projects[]>". */
export function parseVercelComment(body) {
  const m = String(body ?? "").match(/^\[vc\]: #[^:]*:([A-Za-z0-9+/=_-]+)/m);
  if (!m) return null;
  const s = m[1].replace(/-/g, "+").replace(/_/g, "/");
  const data = JSON.parse(Buffer.from(s + "=".repeat((4 - (s.length % 4)) % 4), "base64").toString("utf8"));
  return (data.projects ?? []).map((p) => ({ name: p.name, previewUrl: p.previewUrl, status: p.nextCommitStatus }));
}

const BLOCKED_WHY = "Vercel blocked the build: the GitHub account that pushed is not on Suneet's Vercel team, or its Vercel account is not connected to GitHub (Vercel, Account Settings, Authentication: connect GitHub). Joining the team by email alone is not enough. Only Suneet can add someone to the team. Until then there is no staging link: keep working on the next step, and note it in the draft PR.";

/** Why there is no teacher link yet: still building, blocked by Vercel, or failed. */
export function stagingWait({ botBody = "", status = "", prCreatedAt = null, now = Date.now() }) {
  if (/authoriz|blocked|not a member/i.test(botBody) || /BLOCK|AUTH/i.test(status)) return BLOCKED_WHY;
  if (/FAIL|ERROR/i.test(status)) return "The staging build failed. Open the class-lab-staging row in the Vercel comment on the draft PR to see why, fix it, and push again.";
  const mins = prCreatedAt && !botBody ? (now - Date.parse(prCreatedAt)) / 60000 : 0;
  if (mins > 10) return `No staging build ${Math.round(mins)} minutes after the first push. The usual cause: ${BLOCKED_WHY}`;
  return "Vercel is still building the staging app. Try again in a minute.";
}

export function stagingLink({ module, lesson, dir = appDir(module, lesson) }) {
  const cwd = existsSync(dir) ? dir : ROOT;
  const branch = appBranch(module, lesson);
  const repo = repoSlug(cwd);
  const pr = (gh(cwd, `repos/${repo}/pulls?head=${repo.split("/")[0]}:${branch}&state=open`) ?? [])[0];
  if (!pr) return { ready: false, why: `No open PR for ${branch} yet: studio_push_to_staging opens it.` };
  const bot = (gh(cwd, `repos/${repo}/issues/${pr.number}/comments?per_page=100`) ?? []).filter((c) => c.user?.login === "vercel[bot]").pop();
  const projects = bot ? parseVercelComment(bot.body) : null;
  const staging = projects?.find((p) => p.name === STAGING_PROJECT);
  if (!staging?.previewUrl) return { ready: false, pr: pr.html_url, why: stagingWait({ botBody: bot?.body ?? "", status: staging?.status ?? "", prCreatedAt: pr.created_at }) };
  // the lesson's id: from its folder on this computer, else from the PR body ("Lesson: `<id>`"), which the push wrote
  const id = (existsSync(dir) ? lessonId(dir, module, lesson) : null) ?? (String(pr.body ?? "").match(/Lesson: `([a-z0-9-]+)`/) ?? [])[1] ?? null;
  const url = `https://${staging.previewUrl}${id ? `/projects/${id}` : ""}?bypass=on`;
  return {
    ready: staging.status === "DEPLOYED", status: staging.status, pr: pr.html_url,
    ...(staging.status === "DEPLOYED" ? {} : { why: stagingWait({ botBody: bot.body, status: staging.status }) }),
    teacherLink: url,
    tell: "Send the teacher this link exactly as it is (it ends in ?bypass=on; a link copied from the browser's address bar has lost that ending and shows a sign-in page). It opens the lesson on the staging app (staging database) with no app login, and saves nothing. After a push the teacher reloads it; if this tool ever gives a different link, send that one.",
    never: `Never send the ${LIVE_PROJECT} link from the same comment: it uses the live classroom database.`,
  };
}
