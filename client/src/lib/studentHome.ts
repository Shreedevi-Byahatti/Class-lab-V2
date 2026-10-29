/**
 * The paid child's home (`/home`, SPEC §3.1, WP3): which module the featured
 * band shows, what its one primary action is, the state each module card
 * says, and (below) how sheet frame 01 words its numbers. Pure, so
 * `node --import tsx --test` runs it headless: it reads only the ModuleView
 * rows that `lib/modules.ts` `moduleView()` already built.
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

/** One scoped module's state, from its ModuleView alone. `featured` is homeCta's
 *  module. Since the sheet rebuild (2026-10-29) /home's grid shows the whole
 *  track and says lib/moduleSheet `TrackCard.state` (trackPill below), which
 *  also covers modules the room has not opened; this stays for callers that
 *  only have scoped views. */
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

// ── Sheet frame 01 copy (Suneet 2026-10-29: "match the design exactly") ──
// Pure presentation helpers for StudentHomePage. The numbers come from
// lib/moduleSheet `studentTrackView` (track overlay, catalog, progress); these
// only say them the way the sheet does (sheet-text.txt:21-65).

const COUNT_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** "four" (1-12 spelled out, the sheet's "Four modules ... four things"), else digits. */
export function countWord(n: number, o: { capital?: boolean } = {}): string {
  const w = Number.isInteger(n) && n >= 0 && n < COUNT_WORDS.length ? COUNT_WORDS[n] : String(n);
  return o.capital ? w.charAt(0).toUpperCase() + w.slice(1) : w;
}

/** The header sub-line: "Four modules, 35 classes, four things you ship."
 *  `modules` = every module in the track, `classes` = the track's class total,
 *  `products` = products the track ships (one per module). null with no modules. */
export function homeSubline(t: { modules: number; classes: number; products: number }): string | null {
  if (t.modules <= 0) return null;
  const parts = [
    `${countWord(t.modules, { capital: true })} ${t.modules === 1 ? "module" : "modules"}`,
    `${t.classes} ${t.classes === 1 ? "class" : "classes"}`,
  ];
  if (t.products > 0) parts.push(`${countWord(t.products)} ${t.products === 1 ? "thing" : "things"} you ship`);
  return `${parts.join(", ")}.`;
}

/** Straight double quotes to curly pairs, the way the sheet sets them. */
export function curlyQuotes(s: string): string {
  let open = true;
  return s.replace(/"/g, () => {
    const q = open ? "“" : "”";
    open = !open;
    return q;
  });
}

/** An overlay Ships line, set the way the sheet sets it in each place:
 *  band = lower-case lead word (unless it is an acronym such as "AI") and a
 *  full stop ("Ships: an AI trained ... report."); card = capital lead and no
 *  closing full stop ("Ships: An AI trained ... report"). Words are verbatim. */
export function shipsLine(ships: string, where: "band" | "card"): string {
  let s = curlyQuotes(ships.trim());
  if (!s) return s;
  if (where === "band") {
    const first = s.split(/\s/, 1)[0];
    const acronym = first.length > 1 && first === first.toUpperCase();
    if (!acronym) s = s.charAt(0).toLowerCase() + s.slice(1);
    if (!/[.!?]$/.test(s)) s += ".";
  } else {
    s = s.charAt(0).toUpperCase() + s.slice(1);
    s = s.replace(/\.$/, "");
  }
  return s;
}

/** The sheet's lesson reference: "Class 68" when the module has a class range,
 *  else "Lesson 3". `classNumber` is moduleSheet `lessonClassNumber`. */
export const lessonRef = (n: number, classNumber: number | null): string =>
  classNumber != null ? `Class ${classNumber}` : `Lesson ${n}`;

/** Module-card state pill (sheet STATUSPILL row). One state, said once. */
export type TrackPill = {
  label: string;
  tone: "current" | "next" | "done" | "progress" | "todo" | "locked" | "new";
  /** Leading glyph: dot ("● YOU ARE HERE"), tick ("✓ SHIPPED"), lock, ring ("○ NOT STARTED"). */
  mark: "dot" | "tick" | "lock" | "ring" | null;
};

type PillInput = { state: "current" | "up-next" | "shipped" | "done" | "available" | "locked"; started: boolean };

export function trackPill(c: PillInput): TrackPill {
  switch (c.state) {
    case "current": return { label: "You are here", tone: "current", mark: "dot" };
    case "up-next": return { label: "Up next", tone: "next", mark: null };
    case "shipped": return { label: "Shipped", tone: "done", mark: "tick" };
    case "done": return { label: "Completed", tone: "done", mark: "tick" };
    case "available":
      return c.started
        ? { label: "In progress", tone: "progress", mark: "dot" }
        : { label: "Not started", tone: "todo", mark: "ring" };
    case "locked": return { label: "Locked", tone: "locked", mark: "lock" };
  }
}

/** Module-card button (sheet STATES table): current = primary gradient,
 *  up next = amber outline ("Preview" / "Start"), shipped/done = neutral
 *  "Open", available = purple outline, locked = none (the unlock sentence). */
export type TrackButton = { label: string; tone: "primary" | "amber" | "purple" | "neutral" };

export function trackButton(c: { state: PillInput["state"]; action: "continue" | "start" | "preview" | "open" | null }): TrackButton | null {
  if (!c.action) return null;
  const label = c.action === "continue" ? "Continue" : c.action === "start" ? "Start" : c.action === "preview" ? "Preview" : "Open";
  const tone: TrackButton["tone"] =
    c.state === "current" ? "primary" : c.state === "up-next" ? "amber" : c.state === "available" ? "purple" : "neutral";
  return { label, tone };
}

/** The band's "Next: ..." line (sheet: "Next: making the data — the child
 *  creates the training set"): the lesson after the one the band points at,
 *  as "{title} — {concept}"; after the module's last lesson (or with no
 *  lesson, "Done for now"), the next module in the track, "Module 8 · Directing AI". */
export function bandNextLine(
  lessons: readonly { n: number; title: string; concept: string }[],
  currentN: number | null,
  nextModule: { n: number | null; title: string } | null,
): string | null {
  const after = currentN == null ? undefined : lessons.find((l) => l.n === currentN + 1);
  if (after) return `Next: ${after.concept && after.concept !== after.title ? `${after.title} — ${after.concept}` : after.title}`;
  if (nextModule) return `Next: ${nextModule.n != null ? `Module ${nextModule.n} · ` : ""}${nextModule.title}`;
  return null;
}
