// The server's lesson lookups, from the generated extract (P-27). The offer
// and scope rules are the demo server's (client/demo/server/routes/portfolio.ts
// offersFor / isOpenFor / eyebrow / order), which the showcase proved.
import { PORTFOLIO_LESSONS, PORTFOLIO_MODULES, CONCEPT_TITLES, LESSON_PAID_MODULES } from "./lessons.generated.js";
import { asLesson, type LessonForServer } from "./lessonShape.js";
import { wallOfferFor } from "./core/pieces.js";
import type { Lesson } from "./core/lessonTypes.js";
import type { PieceRecord } from "./core/engine.js";
import type { WallOffer } from "./core/types.js";

export const lessonOf = (id: string): LessonForServer | undefined => PORTFOLIO_LESSONS[id];
export const lessonLookup = (id: string): Lesson | undefined => {
  const l = PORTFOLIO_LESSONS[id];
  return l ? asLesson(l) : undefined;
};
export const conceptTitle = (id: string): string | undefined => CONCEPT_TITLES[id];

/** What the offer rules need to know about the child. */
export interface OfferStudent {
  type: "demo" | "paid";
  /** A demo child's one lesson (the play link's project). */
  projectId: string;
  /** Lessons the teacher opened (paid). */
  unlockedProjects: readonly string[];
}

/** The pieces this child may put on the wall: a demo child's demo lesson; a
 *  paid child's capstones of the paid modules they have a lesson open in. */
export function offersFor(s: OfferStudent): WallOffer[] {
  if (s.type === "demo") {
    const o = wallOfferFor(s.projectId, { type: "demo", scopeModules: [] }, lessonLookup);
    return o ? [o] : [];
  }
  const modules = [...new Set(s.unlockedProjects.flatMap((id) => LESSON_PAID_MODULES[id] ?? []))];
  return modules.flatMap((m) =>
    (PORTFOLIO_MODULES[m]?.lessonIds ?? [])
      .map((id) => wallOfferFor(id, { type: "paid", scopeModules: modules }, lessonLookup))
      .filter((o): o is WallOffer => !!o),
  );
}

/** A demo child's lesson is always open; a paid child's only once the teacher
 *  opened it (SPEC §6 row 26). */
export const isOpenFor = (s: OfferStudent) => (projectId: string): boolean =>
  s.type === "demo" || s.unlockedProjects.includes(projectId);

const clean = (t: string) => t.replace(/[\p{Extended_Pictographic}‍️]/gu, "").replace(/\s+/g, " ").trim();

/** The line above a piece's title on the wall: a capstone's module, a demo's lesson. */
export const eyebrow = (p: PieceRecord): string | null =>
  p.role === "capstone"
    ? (PORTFOLIO_MODULES[p.moduleId]?.title ?? null)
    : (PORTFOLIO_LESSONS[p.projectId] ? clean(PORTFOLIO_LESSONS[p.projectId].title) : null);

/** Wall order: the lesson's place in its first module. */
export const order = (projectId: string): number => PORTFOLIO_LESSONS[projectId]?.memberships[0]?.order ?? 0;

/** "What <child> practised" on the parent page. */
export const skillsOf = (projectId: string): string[] => PORTFOLIO_LESSONS[projectId]?.skills ?? [];
