/**
 * Browser bindings over the globbed module manifests (SPEC §9.1). Tests never
 * import this file (it reaches `import.meta.glob` through data/modules/index.ts);
 * they call the pure functions in lib/modules.ts with static JSON imports.
 *
 * The capstone (final lesson) resolver follows the layout reply on
 * PIECE-CONTRACT.md (SYNC.md, 2026-10-29): the module's final is its manifest
 * row with `kind: "project"` (the SLOT), and it is "ready" only when that
 * lesson file exists, is catalog "published", and the lesson's portfolio
 * marker says `role: "capstone"`. Paid capstones only: a demo piece is never a
 * final (portfolio's `wallOfferFor` decides demo offers).
 */
import { MODULE_MANIFESTS, getModuleManifest } from "@/data/modules";
import { finalLessonOfManifest, finalModuleOfManifests, type FinalLesson, type PieceOf } from "@/lib/modules";

export { MODULE_MANIFESTS, getModuleManifest };

/** Default marker lookup: no lesson is a capstone yet, so every final reads
 *  "coming" (no-piece-spec at worst), which is the honest state until the
 *  portfolio session's resolver is wired in.
 *
 *  TODO(portfolio): replace with the portfolio-owned pure resolver in
 *  `lib/portfolio/pieces.ts` (its `markerOf(getLesson(id))`, PIECE-CONTRACT.md),
 *  either by importing it here once that file is on this branch or by calling
 *  `setPieceOf` from the portfolio bootstrap. Do not read the lesson's
 *  `portfolio` block directly in layout code: portfolio owns its shape. */
const NO_PIECES: PieceOf = () => null;
let pieceOf: PieceOf = NO_PIECES;

/** Inject the portfolio marker lookup (or reset it with null). Returns the
 *  previous lookup so a caller (a preview, a test harness) can restore it. */
export function setPieceOf(fn: PieceOf | null): PieceOf {
  const prev = pieceOf;
  pieceOf = fn ?? NO_PIECES;
  return prev;
}

/** The module's final lesson, ready or coming; null for an unknown module or a
 *  manifest without a capstone slot row. Never throws. */
export function finalLessonOf(moduleId: string): FinalLesson | null {
  const manifest = getModuleManifest(moduleId);
  return manifest ? finalLessonOfManifest(manifest, pieceOf) : null;
}

/** The module whose READY final is this lesson, else null. A coming final
 *  (tiny-l10-capstone, doodle-l10-expo today) and any non-slot lesson
 *  (tiny-l9-synthesis, blip-l9-drop-day) give null. */
export function finalModuleOf(projectId: string): string | null {
  return finalModuleOfManifests(Object.values(MODULE_MANIFESTS), projectId, pieceOf);
}

/** finalModuleOf(projectId) !== null. */
export function isFinalLesson(projectId: string): boolean {
  return finalModuleOf(projectId) !== null;
}
