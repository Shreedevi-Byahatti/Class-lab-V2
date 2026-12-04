// A fresh clone has no node_modules. The tools that need them (preview: playwright; probe: tsx) install once.
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { ROOT } from "./paths.mjs";

export function ensureDeps() {
  if (existsSync(join(ROOT, "node_modules/playwright")) && existsSync(join(ROOT, "api/node_modules/tsx"))) return;
  execFileSync("pnpm", ["install", "--frozen-lockfile"], { cwd: ROOT, stdio: ["ignore", "ignore", "pipe"], timeout: 600_000 });
}
