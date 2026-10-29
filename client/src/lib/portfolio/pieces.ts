// Which lessons can go on a child's wall, and whether THIS child is offered one.
// Pure: the catalog lookup is passed in, so node:test runs it with fixtures.
// The browser binding is pieceData.ts.
//
// The rule (PIECE-CONTRACT.md §1, SYNC "five points" ACK #3): the lesson's
// `portfolio` marker says what it is, and the child decides what is offered.
// tiny-l1-signal is in a demo module and in a paid one, so a paid Grade 1 child
// finishing it must not be offered a demo piece.

import type { Lesson } from "../catalog";
import {
  FREEZABLE_KINDS,
  PIECE_KINDS,
  type PieceKind,
  type PortfolioMarker,
  type StudentType,
  type WallOffer,
} from "./types";

const ROLES = new Set(["capstone", "demo"]);

/** The lesson's marker, or null when it has none or it is malformed. The
 *  validator (scripts/portfolio-piece-check.mjs) reports malformed markers; at
 *  runtime a bad one simply means "not a portfolio lesson". */
export function markerOf(lesson: Pick<Lesson, "portfolio"> | undefined): PortfolioMarker | null {
  const m = lesson?.portfolio as Partial<PortfolioMarker> | undefined;
  if (!m || typeof m !== "object") return null;
  if (!ROLES.has(m.role as string)) return null;
  if (!(PIECE_KINDS as readonly string[]).includes(m.piece as string)) return null;
  if (typeof m.title !== "string" || typeof m.summary !== "string" || typeof m.fixStep !== "string") return null;
  return m as PortfolioMarker;
}

export interface WallStudent {
  type: StudentType;
  /** studentScope().modules for a paid child; ignored for a demo child. */
  scopeModules: readonly string[];
}

/** The piece this child is offered for this lesson, or null.
 *  - published lessons only;
 *  - only kinds that have a freezer (FREEZABLE_KINDS), so nothing fake is offered;
 *  - a demo child: only `demo` markers, through a coding demo membership;
 *  - a paid child: only `capstone` markers, through a paid membership whose
 *    module is in the child's scope. */
export function wallOfferFor(
  projectId: string,
  student: WallStudent,
  lookup: (id: string) => Lesson | undefined,
  freezable: ReadonlySet<PieceKind> = FREEZABLE_KINDS,
): WallOffer | null {
  const lesson = lookup(projectId);
  const marker = markerOf(lesson);
  if (!lesson || !marker) return null;
  if (lesson.status !== "published") return null;
  if (!freezable.has(marker.piece)) return null;

  let moduleId: string | undefined;
  if (student.type === "demo") {
    if (marker.role !== "demo") return null;
    moduleId = lesson.memberships.find((m) => m.audience === "demo" && m.curriculum.startsWith("coding-"))?.module;
  } else {
    if (marker.role !== "capstone") return null;
    moduleId = lesson.memberships.find((m) => m.audience === "paid" && student.scopeModules.includes(m.module))?.module;
  }
  if (!moduleId) return null;

  return {
    projectId: lesson.id,
    role: marker.role,
    piece: marker.piece,
    title: marker.title,
    summary: marker.summary,
    fixStep: marker.fixStep,
    moduleId,
  };
}

/** The paid module's capstone lesson id, read from the markers (not from a
 *  lesson's position). Layout's finalLessonOf combines this with the manifest's
 *  slot row (SYNC point 2). */
export function capstoneOfModule(
  moduleId: string,
  lessonIds: readonly string[],
  lookup: (id: string) => Lesson | undefined,
): string | null {
  for (const id of lessonIds) {
    const l = lookup(id);
    if (markerOf(l)?.role === "capstone" && l?.memberships.some((m) => m.module === moduleId && m.audience === "paid")) {
      return l.id;
    }
  }
  return null;
}
