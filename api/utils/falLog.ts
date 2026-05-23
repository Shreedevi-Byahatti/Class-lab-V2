// Apply the session learning: log every fal.ai request_id to disk BEFORE polling,
// so a polling timeout doesn't lose a paid request.
import fs from "node:fs/promises";
import path from "node:path";

const LOG_DIR = process.env.FAL_LOG_DIR ?? "/tmp/class-lab-logs";
const LOG_FILE = path.join(LOG_DIR, "fal_requests.jsonl");

export async function logFalRequest(entry: Record<string, unknown>): Promise<void> {
  try {
    await fs.mkdir(LOG_DIR, { recursive: true });
    const line = JSON.stringify({ ts: Date.now(), ...entry }) + "\n";
    await fs.appendFile(LOG_FILE, line);
  } catch {
    // Best-effort — never throw from logging
  }
}
