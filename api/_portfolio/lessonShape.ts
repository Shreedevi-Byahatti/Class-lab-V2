// What the server keeps of a marked lesson (written by
// scripts/gen-api-portfolio.mjs into lessons.generated.ts). Hand-written: the
// generated extract is typed against it, and `asLesson` widens it to the
// catalog's Lesson for the engine's offer rules.
import type { Lesson, Membership } from "./core/lessonTypes.js";
import type { PortfolioMarker } from "./core/types.js";
import type { LessonForFreeze } from "./core/freeze.js";

export interface LessonForServer extends LessonForFreeze {
  status: string;
  thumbnail: string | null;
  memberships: Membership[];
  portfolio: PortfolioMarker;
  /** The lesson's outcome concepts, at most 6 (the parent page's "practised"). */
  skills: string[];
}

export interface ModuleForServer {
  id: string;
  title: string;
  audience: "demo" | "paid";
  lessonIds: string[];
}

/** The catalog's Lesson shape the engine's offer rules read (status,
 *  memberships, portfolio); the fields the server has no use for are empty. */
export function asLesson(l: LessonForServer): Lesson {
  return {
    id: l.id, title: l.title, subtitle: null, ageBand: null, estimatedMinutes: null, thumbnail: l.thumbnail,
    stage: null, sidebarMode: null, status: l.status, taskCount: l.tasks.length, concepts: [],
    memberships: l.memberships, portfolio: l.portfolio,
  };
}
