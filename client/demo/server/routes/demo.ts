// LOCAL DEMO ONLY. /api/__demo/* — controls for the demo itself (no real
// route has this prefix): reset, a state dump, the persona list the launcher
// reads, the request log and the route table.
import { Router, json, type Ctx } from "../router";

export type DemoInfo = {
  teacherOrigin: string;
  childOrigin: string;
  requestLog: () => unknown[];
  routes: () => unknown[];
};

export function registerDemoAdmin(r: Router, info: DemoInfo): void {
  r.get("/api/__demo/reset", (ctx) => {
    ctx.store.reseed();
    ctx.log("demo data reset to the seed");
    return json({ ok: true, seededAt: ctx.store.state.seededAt });
  });

  r.get("/api/__demo/state", (ctx) => json(ctx.store.state));

  r.get("/api/__demo/log", () => json({ requests: info.requestLog() }));

  r.get("/api/__demo/routes", () => json({ routes: info.routes() }));

  r.get("/api/__demo/personas", (ctx: Ctx) => {
    const db = ctx.store.state;
    const rooms = db.rooms.filter((x) => !x.archived_at);
    return json({
      seededAt: db.seededAt,
      teacher: { name: db.teacher.display_name, url: `${info.teacherOrigin}/rooms` },
      rooms: rooms.map((room) => ({
        id: room.id,
        name: room.name,
        type: room.type === "classroom" ? "paid" : "demo",
        moduleId: room.module_id,
        activeLesson: room.project_id,
        unlocked: room.unlocked_projects,
        teacherUrl: `${info.teacherOrigin}/rooms/${room.id}`,
        children: db.students
          .filter((s) => s.class_id === room.id && !s.deleted_at)
          .map((s) => ({
            id: s.id,
            name: s.name,
            grade: s.grade,
            type: s.type,
            url: `${info.childOrigin}/play/${s.token}`,
          })),
      })),
    });
  });
}
