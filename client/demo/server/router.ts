// LOCAL DEMO ONLY. A tiny method + path router for the fake /api server.
// Route modules call `r.get("/api/rooms/:id", handler)`; handlers return a
// Reply instead of writing to the response, so they stay small and testable.
import type { DemoStore } from "./store";
import type { DemoState, DemoStudent, DemoRoom } from "./types";

/** The play-token caller, resolved the way api/_utils/playAuth.ts does. */
export type StudentCtx = {
  id: string;
  name: string;
  classId: string;
  teacherId: string;
  projectId: string;
  type: "demo" | "paid";
  classType: "demo" | "classroom";
  unlockedProjects: string[];
  grade: number | null;
  row: DemoStudent;
  room: DemoRoom;
};

export type Ctx = {
  method: string;
  path: string;
  params: Record<string, string>;
  query: URLSearchParams;
  body: any;
  headers: Record<string, string | string[] | undefined>;
  /** X-Student-Token header, if any. */
  token: string | null;
  /** The request came from a page on the child address (127.0.0.1), judged by
   *  its Origin or Referer. A child's browser has no teacher login in prod, so
   *  teacher routes refuse it here too. Node scripts send neither header. */
  fromChildPage: boolean;
  store: DemoStore;
  db: DemoState;
  log: (msg: string) => void;
};

export type Reply = {
  status?: number;
  /** JSON body (ignored when `raw` is set). */
  body?: unknown;
  raw?: Buffer | string;
  headers?: Record<string, string>;
};

export type Handler = (ctx: Ctx) => Reply | Promise<Reply>;

type Route = { method: string; pattern: string; re: RegExp; keys: string[]; handler: Handler; owner: string };

export class Router {
  private routes: Route[] = [];
  /** Name of the module currently registering (shown in the route list). */
  owner = "?";

  add(method: string, pattern: string, handler: Handler): void {
    const keys: string[] = [];
    const re = new RegExp(
      "^" +
        pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/:(\w+)/g, (_m, k: string) => {
          keys.push(k);
          return "([^/]+)";
        }) +
        "/?$",
    );
    this.routes.push({ method: method.toUpperCase(), pattern, re, keys, handler, owner: this.owner });
  }
  get(p: string, h: Handler) { this.add("GET", p, h); }
  post(p: string, h: Handler) { this.add("POST", p, h); }
  put(p: string, h: Handler) { this.add("PUT", p, h); }
  patch(p: string, h: Handler) { this.add("PATCH", p, h); }
  delete(p: string, h: Handler) { this.add("DELETE", p, h); }

  match(method: string, path: string): { route: Route; params: Record<string, string> } | { allow: string[] } | null {
    const allow: string[] = [];
    for (const route of this.routes) {
      const m = route.re.exec(path);
      if (!m) continue;
      if (route.method !== method) {
        allow.push(route.method);
        continue;
      }
      const params: Record<string, string> = {};
      route.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      return { route, params };
    }
    return allow.length ? { allow } : null;
  }

  list(): { method: string; pattern: string; owner: string }[] {
    return this.routes.map(({ method, pattern, owner }) => ({ method, pattern, owner }));
  }
}

// ── reply helpers ─────────────────────────────────────────────────────────
export const json = (body: unknown, status = 200): Reply => ({ status, body });
export const err = (status: number, error: string, extra: Record<string, unknown> = {}): Reply => ({
  status,
  body: { error, ...extra },
});

/** playAuth.resolveStudentToken against the demo db. */
export function resolveStudent(db: DemoState, token: string | null): StudentCtx | null {
  if (!token || token.length < 16) return null;
  const row = db.students.find((s) => s.token === token);
  if (!row || row.deleted_at) return null;
  const room = db.rooms.find((r) => r.id === row.class_id);
  if (!room || room.archived_at) return null;
  return {
    id: row.id,
    name: row.name,
    classId: row.class_id,
    teacherId: room.teacher_id,
    projectId: room.project_id,
    type: row.type === "paid" ? "paid" : "demo",
    classType: room.type === "classroom" ? "classroom" : "demo",
    unlockedProjects: [...room.unlocked_projects],
    grade: row.grade,
    row,
    room,
  };
}

/** requireStudent: resolve the token or answer 401 exactly like the real one
 *  (playAuth.ts), and stamp last_seen_at (touchLastSeen). */
export function asStudent(ctx: Ctx, fn: (s: StudentCtx) => Reply | Promise<Reply>): Reply | Promise<Reply> {
  const s = resolveStudent(ctx.db, ctx.token);
  if (!s) return err(401, "invalid_student_token");
  s.row.last_seen_at = new Date().toISOString();
  ctx.store.dirty();
  return fn(s);
}

/** requireAuth for teacher routes. The client's DEV auth bypass sends no JWT,
 *  so in the demo every caller WITHOUT a play token is the demo teacher. A
 *  play-token caller has no JWT either, and the real requireAuth refuses it.
 *  So does a page on the child address: in prod a child's browser has no
 *  teacher session, so e.g. /api/settings/me 401s and Settings shows no
 *  account card (it used to show the teacher's email to the child). */
export function asTeacher(ctx: Ctx, fn: (teacherId: string) => Reply | Promise<Reply>): Reply | Promise<Reply> {
  if (ctx.token || ctx.fromChildPage) return err(401, "missing or invalid auth token");
  return fn(ctx.db.teacher.id);
}

/** api/_utils/projectAlias.ts canonicalProjectId */
const SLUG_ALIASES: Record<string, string> = { "robo-big-day-out-v2": "robo-big-day-out" };
export const canonical = (slug: string | null | undefined): string => (slug ? (SLUG_ALIASES[slug] ?? slug) : "");
