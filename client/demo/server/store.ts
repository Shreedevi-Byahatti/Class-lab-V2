// LOCAL DEMO ONLY. The demo database: one in-memory DemoState shared by every
// tab (teacher on localhost, child on 127.0.0.1), saved to
// client/demo/.state.json with a debounce so it survives a restart.
import fs from "node:fs";
import path from "node:path";
import { DEMO_STATE_VERSION, type DemoFile, type DemoState } from "./types";
import { buildSeed, checkSeed, seedFiles } from "./seed";

export type StoreOptions = {
  /** client/demo/.state.json */
  stateFile: string;
  /** client/demo/.files (uploaded bytes) */
  filesDir: string;
  /** client/src/data (catalog + lesson JSON, read to check the seed) */
  dataDir: string;
  log: (msg: string) => void;
};

export class DemoStore {
  state: DemoState;
  private timer: NodeJS.Timeout | null = null;

  constructor(readonly opts: StoreOptions) {
    this.state = this.load();
  }

  private load(): DemoState {
    try {
      const raw = fs.readFileSync(this.opts.stateFile, "utf8");
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed?.version === DEMO_STATE_VERSION) {
        this.opts.log(`loaded ${path.basename(this.opts.stateFile)} (seeded ${parsed.seededAt})`);
        return parsed;
      }
      this.opts.log(`state file is version ${parsed?.version}, expected ${DEMO_STATE_VERSION}: reseeding`);
    } catch {
      /* no file yet (or unreadable): seed */
    }
    return this.reseed();
  }

  /** Fresh seed, written immediately. Uploaded files are deleted. */
  reseed(): DemoState {
    const seed = buildSeed(Date.now());
    for (const w of checkSeed(seed, this.opts.dataDir)) this.opts.log(`SEED WARNING: ${w}`);
    this.state = seed;
    fs.rmSync(this.opts.filesDir, { recursive: true, force: true });
    for (const f of seedFiles(seed)) this.putFile(f.id, f.path, f.mime, f.data);
    this.flush();
    this.opts.log("seeded fresh demo data");
    return seed;
  }

  /** Something changed: write within ~400ms (coalesces autosave bursts). */
  dirty(): void {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.flush();
    }, 400);
  }

  flush(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    fs.mkdirSync(path.dirname(this.opts.stateFile), { recursive: true });
    const tmp = `${this.opts.stateFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.state, null, 1));
    fs.renameSync(tmp, this.opts.stateFile);
  }

  // ── files ──────────────────────────────────────────────────────────────
  putFile(id: string, filePath: string, mime: string, data: Buffer): DemoFile {
    fs.mkdirSync(this.opts.filesDir, { recursive: true });
    fs.writeFileSync(path.join(this.opts.filesDir, safeId(id)), data);
    const now = new Date().toISOString();
    const existing = this.state.files.find((f) => f.id === id);
    if (existing) {
      Object.assign(existing, { path: filePath, mime, bytes: data.length, updated_at: now });
      this.dirty();
      return existing;
    }
    const row: DemoFile = { id, path: filePath, mime, bytes: data.length, created_at: now, updated_at: now };
    this.state.files.push(row);
    this.dirty();
    return row;
  }

  readFile(id: string): { row: DemoFile; data: Buffer } | null {
    const row = this.state.files.find((f) => f.id === id);
    if (!row) return null;
    try {
      return { row, data: fs.readFileSync(path.join(this.opts.filesDir, safeId(id))) };
    } catch {
      return null;
    }
  }

  removeFile(id: string): void {
    this.state.files = this.state.files.filter((f) => f.id !== id);
    fs.rmSync(path.join(this.opts.filesDir, safeId(id)), { force: true });
    this.dirty();
  }
}

/** File ids become file names on disk: keep them to one safe segment. */
function safeId(id: string): string {
  return id.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "_");
}

/** URL the browser fetches a stored file from (served by the middleware). */
export const fileUrl = (id: string) => `/demo-files/${encodeURIComponent(id)}`;
