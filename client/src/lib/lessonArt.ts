/**
 * Lesson art helpers shared by the student home and the module page (SPEC §3.1
 * band art, §3.2). Pure: no store, no glob.
 */
import type { Track } from "../data/tracks/schema";

/** The small variant of a lesson cover: scripts/gen-lesson-tiles.mjs writes it
 *  beside the cover, and `pnpm gen:tiles --check` (inside validate:lessons)
 *  fails when one is missing. Keep in lockstep with `tilePath()` there. */
export const tileFor = (src: string): string => src.replace(/\.(webp|jpe?g|png)$/i, "-tile.webp");

/** Curriculum tint for art with no picture (every Grades 6-8 lesson today,
 *  and How AI Works' "Final project" slot). One map for /home and the module
 *  page: before QA3-02 each page had its own and they disagreed for Grades
 *  3-5 and 6-8. Values are app-palette vars, so the tint follows the theme;
 *  pages set it as `--track-color` and the placeholder mixes it with the
 *  page ground (studio-kit.css `.sd-arttile`, the same mix as WP1's
 *  `--sd-art-fallback`). */
export const CURRICULUM_TINT: Readonly<Record<string, string>> = {
  "coding-g1-2-paid": "var(--ctp-green)",
  "coding-g3-5-paid": "var(--ctp-mauve)",
  "coding-g6-8-paid": "var(--ctp-blue)",
};

export const tintOf = (curriculumId: string | null | undefined): string =>
  (curriculumId && CURRICULUM_TINT[curriculumId]) || "var(--ctp-mauve)";

/** The sheet's curriculum-track colours (sheet-04 "Curriculum tracks"), as
 *  app-palette vars so they follow the theme. */
export const TRACK_TINT: Readonly<Record<NonNullable<Track["color"]>, string>> = {
  foundation: "var(--ctp-green)",
  languages: "var(--ctp-blue)",
  "ai-studio": "var(--ctp-mauve)",
  school: "var(--ctp-yellow)",
  genius: "var(--snap-pink)",
};

/** The tint the sheet pages use: the track's own colour when its overlay
 *  names one, else the curriculum tint (tintOf). */
export const tintOfTrack = (
  track: Pick<Track, "color"> | null | undefined,
  curriculumId: string | null | undefined,
): string => (track?.color ? TRACK_TINT[track.color] : tintOf(curriculumId));

/** The placeholder's glyph: code brackets, stroked in a 24x24 box. A
 *  placeholder, not an illustration (Grades 6-8 art is a content task, D30). */
export const PLACEHOLDER_GLYPH: { viewBox: string; paths: readonly string[] } = {
  viewBox: "0 0 24 24",
  paths: ["M8.5 7 3.5 12l5 5", "M15.5 7l5 5-5 5", "M13.6 4.8 10.4 19.2"],
};

/** What the placeholder tile says under its glyph: "Lesson 3", or nothing
 *  for module-level art (the module hero, the next-module card). */
export const placeholderLabel = (lessonN: number | null | undefined): string | null =>
  typeof lessonN === "number" && lessonN > 0 ? `Lesson ${lessonN}` : null;
