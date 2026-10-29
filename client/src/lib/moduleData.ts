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
 *
 * The marker lookup is the portfolio's browser binding (`lib/portfolio/pieceData.ts`
 * `pieceOf`, over the bundled catalog), never the lesson's `portfolio` block
 * read directly: portfolio owns its shape and its validation (`markerOf`).
 * Today agent-l10-handover and m8-l10-ship-day are ready; how-ai-works (its L10
 * is a placeholder), teach-the-machine (doodle-l10-expo is teacher-preview)
 * and coding-fundamentals (no tiny-l10 file) are coming.
 */
import { MODULE_MANIFESTS, getModuleManifest } from "@/data/modules";
import { finalLessonOfManifest, finalModuleOfManifests, type FinalLesson } from "@/lib/modules";
import { pieceOf } from "@/lib/portfolio/pieceData";

export { MODULE_MANIFESTS, getModuleManifest };

/** The module's final lesson, ready or coming; null for an unknown module or a
 *  manifest without a capstone slot row. Never throws. */
export function finalLessonOf(moduleId: string): FinalLesson | null {
  const manifest = getModuleManifest(moduleId);
  return manifest ? finalLessonOfManifest(manifest, pieceOf) : null;
}

/** The module whose READY final is this lesson, else null. A coming final
 *  (tiny-l10-capstone, doodle-l10-expo today) and any non-slot lesson
 *  (tiny-l9-synthesis, blip-l9-drop-day) give null; agent-l10-handover and
 *  m8-l10-ship-day give their modules. */
export function finalModuleOf(projectId: string): string | null {
  return finalModuleOfManifests(Object.values(MODULE_MANIFESTS), projectId, pieceOf);
}

/** finalModuleOf(projectId) !== null. */
export function isFinalLesson(projectId: string): boolean {
  return finalModuleOf(projectId) !== null;
}
