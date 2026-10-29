/**
 * Lesson art helpers shared by the student home and the module page (SPEC §3.1
 * band art, §3.2). Pure: no store, no glob.
 */

/** The small variant of a lesson cover: scripts/gen-lesson-tiles.mjs writes it
 *  beside the cover, and `pnpm gen:tiles --check` (inside validate:lessons)
 *  fails when one is missing. Keep in lockstep with `tilePath()` there. */
export const tileFor = (src: string): string => src.replace(/\.(webp|jpe?g|png)$/i, "-tile.webp");
