// Browser bindings for pieces.ts over the bundled catalog. Tests import
// pieces.ts with fixtures, never this file.
import { getLesson, getModule } from "../catalog";
import { capstoneOfModule, markerOf, wallOfferFor, type WallStudent } from "./pieces";
import type { PortfolioMarker, WallOffer } from "./types";

export const pieceOf = (projectId: string): PortfolioMarker | null => markerOf(getLesson(projectId));

export const wallOfferForStudent = (projectId: string, student: WallStudent): WallOffer | null =>
  wallOfferFor(projectId, student, getLesson);

export const capstoneOf = (moduleId: string): string | null =>
  capstoneOfModule(moduleId, getModule(moduleId)?.lessonIds ?? [], getLesson);
