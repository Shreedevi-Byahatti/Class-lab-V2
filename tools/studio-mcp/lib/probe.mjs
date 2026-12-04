// Runs probe-engine.mts in a child process with tsx (from api/node_modules), so the server itself has no dependencies.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { ROOT } from "./paths.mjs";
import { ensureDeps } from "./deps.mjs";

export function probe(request) {
  ensureDeps();
  const out = execFileSync(process.execPath, ["--import", "tsx", join(ROOT, "tools/studio-mcp/probe-engine.mts"), JSON.stringify(request ?? {})], {
    cwd: join(ROOT, "api"), encoding: "utf8", timeout: 120_000, maxBuffer: 32 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"],
  });
  return JSON.parse(out.trim().split("\n").pop());
}
