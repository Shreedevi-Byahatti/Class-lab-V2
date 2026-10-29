// LOCAL DEMO ONLY. The fake /api server behind `pnpm demo`.
//
// Runs inside the Vite dev process (client/demo/server/plugin.ts adds it as
// connect middleware). It is Node code: client/src never imports it, and the
// production build never sees it (the plugin is serve-only and the demo
// config refuses `vite build`).
//
// ADDING ROUTES (another session): write client/demo/server/routes/<area>.ts
// exporting `register<Area>(r: Router)`, then add ONE line to ROUTE_MODULES
// below. Match the real route's path and response shape in api/_routes/.
// Anything not registered answers 501 {error:"demo: not implemented", path}
// and logs a warning, so a missing route is visible instead of faked.
import type { IncomingMessage, ServerResponse } from "node:http";
import { DemoStore } from "./store";
import { Router, type Ctx, type Reply } from "./router";
import { registerDemoAdmin } from "./routes/demo";
import { registerPlay } from "./routes/play";
import { registerRooms } from "./routes/rooms";
import { registerTeacher } from "./routes/teacher";
import { registerPortfolio } from "./routes/portfolio";

/** One line per route module. Order does not matter (paths are exact). */
const ROUTE_MODULES: [string, (r: Router) => void][] = [
  ["play", registerPlay],
  ["rooms", registerRooms],
  ["teacher", registerTeacher],
  ["portfolio", registerPortfolio], // owned by the portfolio session
];

export type DemoServerOptions = {
  stateFile: string;
  filesDir: string;
  dataDir: string;
  teacherOrigin: string;
  childOrigin: string;
  log?: (msg: string) => void;
};

type LogEntry = { at: string; method: string; path: string; status: number; who: string; ms: number };

const MAX_BODY = 8 * 1024 * 1024;

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error("request entity too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

/** True when the calling page lives on `origin` (Origin header, else Referer). */
function isFromOrigin(req: IncomingMessage, origin: string): boolean {
  const h = req.headers.origin ?? req.headers.referer;
  if (typeof h !== "string" || !h) return false;
  try {
    return new URL(h).origin === new URL(origin).origin;
  } catch {
    return false;
  }
}

function send(res: ServerResponse, reply: Reply): void {
  const status = reply.status ?? 200;
  res.statusCode = status;
  res.setHeader("X-ClassLab-Demo", "1");
  res.setHeader("Cache-Control", "no-store");
  for (const [k, v] of Object.entries(reply.headers ?? {})) res.setHeader(k, v);
  if (reply.raw !== undefined) {
    res.end(reply.raw);
    return;
  }
  if (status === 204) {
    res.end();
    return;
  }
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(reply.body ?? null));
}

export function createDemoServer(opts: DemoServerOptions) {
  const log = opts.log ?? ((m: string) => console.log(`[demo-api] ${m}`));
  const store = new DemoStore({ stateFile: opts.stateFile, filesDir: opts.filesDir, dataDir: opts.dataDir, log });
  const requests: LogEntry[] = [];

  const router = new Router();
  router.owner = "demo";
  registerDemoAdmin(router, {
    teacherOrigin: opts.teacherOrigin,
    childOrigin: opts.childOrigin,
    requestLog: () => requests,
    routes: () => router.list(),
  });
  for (const [name, register] of ROUTE_MODULES) {
    router.owner = name;
    register(router);
  }

  async function handle(req: IncomingMessage, res: ServerResponse, next: () => void): Promise<void> {
    const url = new URL(req.url ?? "/", "http://demo.local");
    const path = url.pathname;

    // Stored files (uploads, placeholder pictures, outputs)
    if (path.startsWith("/demo-files/")) {
      const id = decodeURIComponent(path.slice("/demo-files/".length));
      const f = store.readFile(id);
      if (!f) return send(res, { status: 404, body: { error: "demo: no such file", path } });
      return send(res, { raw: f.data, headers: { "Content-Type": f.row.mime } });
    }
    if (path !== "/api" && !path.startsWith("/api/")) return next();

    const started = Date.now();
    const method = (req.method ?? "GET").toUpperCase();
    const token = typeof req.headers["x-student-token"] === "string" && req.headers["x-student-token"] ? req.headers["x-student-token"] : null;
    const fromChildPage = isFromOrigin(req, opts.childOrigin);
    let reply: Reply;
    try {
      const raw = method === "GET" || method === "HEAD" ? Buffer.alloc(0) : await readBody(req);
      let body: unknown = undefined;
      if (raw.length) {
        try {
          body = JSON.parse(raw.toString("utf8"));
        } catch {
          body = undefined;
        }
      }
      const m = router.match(method, path);
      if (!m || "allow" in m) {
        log(`WARNING not implemented: ${method} ${path}${m && "allow" in m ? ` (only ${m.allow.join(", ")} exists)` : ""}`);
        reply = { status: 501, body: { error: "demo: not implemented", path, method } };
      } else {
        const ctx: Ctx = {
          method,
          path,
          params: m.params,
          query: url.searchParams,
          body,
          headers: req.headers,
          token,
          fromChildPage,
          store,
          db: store.state,
          log,
        };
        reply = await m.route.handler(ctx);
      }
    } catch (e) {
      const status = (e as { status?: number }).status ?? 500;
      log(`ERROR ${method} ${path}: ${(e as Error).stack ?? e}`);
      reply = { status, body: { error: `demo: ${(e as Error).message}` } };
    }
    send(res, reply);

    const status = reply.status ?? 200;
    const who = token
      ? (store.state.students.find((s) => s.token === token)?.name ?? "unknown child")
      : fromChildPage ? "child page, no token" : "teacher";
    const entry: LogEntry = { at: new Date().toISOString(), method, path, status, who, ms: Date.now() - started };
    if (!path.startsWith("/api/__demo/log")) {
      requests.push(entry);
      if (requests.length > 500) requests.splice(0, requests.length - 500);
    }
    // Pings every 15s and the log endpoint itself would drown the terminal.
    if (path !== "/api/play/ping" && !path.startsWith("/api/__demo/log")) {
      log(`${method} ${path}${url.search} ${status} (${who}, ${entry.ms}ms)`);
    }
  }

  return {
    store,
    router,
    middleware: (req: IncomingMessage, res: ServerResponse, next: () => void) => {
      void handle(req, res, next);
    },
    /** Write pending state now (server shutdown). */
    flush: () => store.flush(),
  };
}
