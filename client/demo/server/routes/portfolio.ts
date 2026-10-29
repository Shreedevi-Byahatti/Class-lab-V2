// LOCAL DEMO ONLY.
//
// OWNED BY THE PORTFOLIO SESSION (docs/student-home-portfolio/SYNC.md,
// "Layout session: Suneet says build it locally now"). The layout session
// created this file as an EMPTY, REGISTERED stub and does not edit it again.
//
// What goes here: the /api/play/portfolio/*, teacher review
// (/api/rooms/:id/portfolio/*), parent and /api/public/* endpoints, so the
// portfolio screens work end to end in `pnpm demo` before the real server
// exists. They must match the real API contract the portfolio session
// designs (SPEC §9.3, reworked), not a demo-only shape.
//
// How: add routes with r.get / r.post / r.put / r.patch / r.delete. Use
// asStudent(ctx, (s) => ...) for play-token routes and asTeacher(ctx, ...)
// for teacher routes (both in ../router). Keep portfolio tables under
// ctx.db.ext.portfolio and call ctx.store.dirty() after a write. Until a
// route exists here, a call to it answers 501 {error:"demo: not implemented"}.
import type { Router } from "../router";

export function registerPortfolio(_r: Router): void {
  // intentionally empty: the portfolio session fills this in
}
