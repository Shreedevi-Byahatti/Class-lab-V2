/**
 * The paid child's home (`/home`, SPEC §3.1, WP3): which module the featured
 * band shows, what its one primary action is, and the state each module card
 * says. Pure, so `node --import tsx --test` runs it headless: it reads only
 * the ModuleView rows that `lib/modules.ts` `moduleView()` already built.
 *
 * The band's primary CTA, in priority order (SPEC §3.1):
 *   1. the module holding the most recently touched in-progress OPEN lesson: Continue;
 *   2. the first module (scope order) with an open lesson not yet started: Start;
 *   3. portfolio on and a Finished module whose final piece waits: Send my final
 *      piece. NOT built: it needs the piece's state, and lib/portfolio
 *      exports no state helper yet (the child's state labels live inside
 *      pages/portfolio/MyPortfolioPage.tsx). The home shows only the
 *      final-piece chip, behind portfolioEnabled();
 *   4. otherwise a neutral, non-gradient "Replay Lesson {n}" ("Done for now").
 *
 * Then P-29 (Suneet, QA3-05): when the teacher has opened a lesson NEWER than
 * the one 1 or 2 picked, and the child has not finished it, the band leads
 * with that lesson ("New: Lesson 6 is open") and keeps 1/2's lesson as a quiet
 * secondary link ("Finish Lesson 5"). See newlyOpened below for what "newer"
 * means on the data the client really has.
 */
import { canonicalId } from "./catalog";
import type { LessonRowView, ModuleView } from "./modules";

/** The lesson a Continue/Start points at, without the P-29 lead. */
export type BaseCta =
  /** A started, open, not-done lesson: gradient "Continue". */
  | { kind: "continue"; moduleId: string; lesson: LessonRowView }
  /** An open lesson not started yet: gradient "Start". */
  | { kind: "start"; moduleId: string; lesson: LessonRowView };

export type HomeCta =
  | BaseCta
  /** P-29: a lesson the teacher opened after `also`'s, not finished. Gradient
   *  ("Start", or "Continue" once begun); `also` stays a quiet link. */
  | { kind: "new"; moduleId: string; lesson: LessonRowView; also: BaseCta }
  /** Every open lesson is done: neutral "Replay Lesson {n}" (lesson null only
   *  when no open row exists, which a scoped module never has, D12). */
  | { kind: "replay"; moduleId: string; lesson: LessonRowView | null };

/** A card's one state, said once (SPEC §3 rules). */
export type CardState =
  /** the featured module while it has a Continue or Start: "You are here" */
  | "current"
  /** a started, open lesson: "In progress" */
  | "inprogress"
  /** an open lesson not started: "Up next" */
  | "next"
  /** every open lesson done, more published lessons still locked: "Done for now" */
  | "waiting"
  /** every published lesson done: "Finished" (never "Shipped") */
  | "finished";

const isOpenRow = (r: LessonRowView): boolean => r.href !== null;

/** What the room says was opened, as /api/play/hello reports it: the room's
 *  ACTIVE lesson (`projectId`) and `unlocked[]` in append order, which is the
 *  order the teacher opened lessons in (rooms.routes.ts: both "set lesson" and
 *  "unlock" append, and never reorder or remove). */
export type RoomOpened = { active: string | null; unlocked: readonly string[] };

/** The featured module and its action. null only when there are no modules.
 *  `opened` is the room's opening order (paid child only); without it the
 *  P-29 lead never applies. */
export function homeCta(views: readonly ModuleView[], opened?: RoomOpened): HomeCta | null {
  const base = baseCta(views);
  if (!base || base.kind === "replay" || !opened) return base;
  const lead = newlyOpened(views, opened);
  if (!lead || lead.r === base.lesson) return base;
  const order = openingOrder(opened);
  const rank = (r: LessonRowView) => (r.projectId ? (order.get(r.projectId) ?? -1) : -1);
  if (rank(lead.r) <= rank(base.lesson)) return base;
  return { kind: "new", moduleId: lead.v.moduleId, lesson: lead.r, also: base };
}

/** Each opened lesson's position in the opening order (canonical ids). */
function openingOrder(opened: RoomOpened): Map<string, number> {
  const order = new Map<string, number>();
  opened.unlocked.forEach((id, k) => {
    const c = canonicalId(id);
    if (!order.has(c)) order.set(c, k);
  });
  return order;
}

/** P-29: the lesson the teacher opened most recently that the child can open
 *  and has not finished. The room's active lesson wins when it qualifies (it
 *  is where the teacher sent the class); otherwise the latest qualifying entry
 *  of `unlocked[]`. homeCta leads with it only when it was opened AFTER the
 *  lesson Continue/Start would pick, so a teacher sending the class back to an
 *  older lesson never pulls the child off a newer one. */
export function newlyOpened(views: readonly ModuleView[], opened: RoomOpened): { v: ModuleView; r: LessonRowView } | null {
  const order = openingOrder(opened);
  const active = opened.active ? canonicalId(opened.active) : null;
  let best: { v: ModuleView; r: LessonRowView; rank: number } | null = null;
  for (const v of views) {
    for (const r of v.lessons) {
      if (!isOpenRow(r) || r.state === "done" || !r.projectId) continue;
      const k = order.get(r.projectId);
      if (k === undefined) continue;
      const rank = r.projectId === active ? Number.POSITIVE_INFINITY : k;
      if (!best || rank > best.rank) best = { v, r, rank };
    }
  }
  return best ? { v: best.v, r: best.r } : null;
}

function baseCta(views: readonly ModuleView[]): BaseCta | Extract<HomeCta, { kind: "replay" }> | null {
  if (views.length === 0) return null;

  // 1. Newest in-progress open lesson, across every module.
  let best: { v: ModuleView; r: LessonRowView } | null = null;
  for (const v of views) {
    for (const r of v.lessons) {
      if (r.state !== "inprogress" || !isOpenRow(r)) continue;
      if (!best || r.lastTouch > best.r.lastTouch) best = { v, r };
    }
  }
  if (best) return { kind: "continue", moduleId: best.v.moduleId, lesson: best.r };

  // 2. The first open lesson not started, in scope order.
  for (const v of views) {
    const r = v.lessons.find((l) => (l.state === "next" || l.state === "todo") && isOpenRow(l));
    if (r) return { kind: "start", moduleId: v.moduleId, lesson: r };
  }

  // 4. Nothing left to do: the module touched last, its newest done lesson.
  const featured = views.reduce((a, b) => (b.lastTouch > a.lastTouch ? b : a), views[0]);
  const done = featured.lessons.filter((l) => l.state === "done" && isOpenRow(l));
  const lesson = done.reduce<LessonRowView | null>((a, b) => (!a || b.lastTouch >= a.lastTouch ? b : a), null);
  return { kind: "replay", moduleId: featured.moduleId, lesson };
}

/** One module card's state. `featured` is homeCta's module. */
export function cardState(v: ModuleView, cta: HomeCta | null): CardState {
  if (v.finished) return "finished";
  if (cta && cta.moduleId === v.moduleId && cta.kind !== "replay") return "current";
  if (v.lessons.some((l) => l.state === "inprogress" && isOpenRow(l))) return "inprogress";
  if (v.lessons.some((l) => (l.state === "next" || l.state === "todo") && isOpenRow(l))) return "next";
  return "waiting";
}

/** Lesson totals across the child's modules ("{d} of {L} lessons"). */
export function homeTotals(views: readonly ModuleView[]): { done: number; total: number } {
  return views.reduce((t, v) => ({ done: t.done + v.counts.done, total: t.total + v.counts.total }), { done: 0, total: 0 });
}

/** "1 module", "2 modules". */
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
