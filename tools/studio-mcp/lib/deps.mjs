// A fresh clone has no node_modules and no browser. The tools that need them install once, and studio_start_here says
// in plain words what a computer still lacks (setupCheck).
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { ROOT } from "./paths.mjs";

/** On Windows, pnpm and npx are .cmd files, which only start through a shell. Only those: a shell joins the arguments
 *  without quoting them, so git and gh (real .exe files) must never go through it, or a commit message or PR text with
 *  spaces and new lines breaks apart. */
export const WIN = process.platform === "win32";
export const shellFor = (cmd, win = WIN) => win && (cmd === "pnpm" || cmd === "npx");
export const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], shell: shellFor(cmd), ...opts }).trim();

export function ensureDeps() {
  if (existsSync(join(ROOT, "node_modules/playwright")) && existsSync(join(ROOT, "api/node_modules/tsx"))) return;
  run("pnpm", ["install", "--frozen-lockfile"], { timeout: 600_000 });
}

/** The browser the slide preview uses: the preinstalled one in a cloud session, else Playwright's (downloaded once). */
export function ensureBrowser() {
  const preset = process.env.PW_CHROMIUM || process.env.CHROMIUM || (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : null);
  if (preset) return preset;
  const { chromium } = createRequire(join(ROOT, "package.json"))("playwright");
  if (!existsSync(chromium.executablePath())) run("npx", ["playwright", "install", "chromium"], { timeout: 900_000 });
  return undefined; // Playwright's own
}

/** What this computer still needs before every Studio tool works, each with the fix. Fast: no installs. */
export function setupCheck() {
  const need = [];
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 20) need.push(`Node ${process.versions.node} is too old: install Node 22 (nodejs.org).`);
  try { run("pnpm", ["--version"]); } catch { need.push("pnpm is missing: run `npm install -g pnpm`."); }
  try { run("git", ["--version"]); } catch { need.push("git is missing: install it (git-scm.com)."); }
  try { run("gh", ["api", "user", "--jq", ".login"]); } catch { need.push("The GitHub command line is missing or signed out: install it (cli.github.com), then run `gh auth login`."); }
  if (!existsSync(join(ROOT, "node_modules"))) need.push("This folder has no dependencies yet: run `pnpm install` here (or let the first preview do it).");
  return need.length ? { ready: false, need } : { ready: true };
}
