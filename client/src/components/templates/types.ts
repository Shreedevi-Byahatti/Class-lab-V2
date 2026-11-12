/**
 * Play templates: ClassLab's library of board templates for Grades 1-2 (Suneet 2026-11-12: "start adding
 * more templates to our library"). The SET and the DATA SHAPES follow Adhyayan, BrightChamps' template
 * platform (Figma "All Templates", learning-dashboard-fe), so an author sees the same structure: an option
 * is { id, contents: [{ type, value }], isCorrect, feedback }. The components are ClassLab's own, on the
 * play design system (PLAY-DESIGN-RULES.md), with instant feedback and a retry instead of Adhyayan's
 * Submit-then-check, and every interaction a TAP (no drag).
 *
 *   ChoiceTiles   Adhyayan activity-mcq-tiles (Figma "Single Choice - image", "Multiple Choice - image")
 *   MatchLinks    Adhyayan activity-linking   (Figma "Match the following"), tap-to-link
 *   RevealTiles   Adhyayan hover / card-flip  (Figma "Hovering on Image"), tap to reveal
 *   RoundChoice   Adhyayan activity-pick-items, one item a round, the answers as boxes that collect it
 *   RunStage      the run-demo layout: an input → the machine → what it says (its examples beside it)
 *
 * Variants: ChoiceTiles single / check / multi; RoundChoice and MatchLinks `drag` (dragCore, tap still works).
 */
import type { Doodle } from "@/lib/trainer/raster";

/** One piece of an option's content. `drawing` is a pack card ("doodle-l1-teacher/l1teach-circle-3");
 *  `doodle` is live ink, for boards built in code (a child's own drawing). */
export type TemplateContent =
  | { type: "text"; value: string }
  | { type: "image"; value: string; alt?: string }
  | { type: "drawing"; ref: string; alt?: string }
  | { type: "doodle"; value: Doodle; alt?: string };

export type TemplateOption = {
  id: string;
  contents: TemplateContent[];
  isCorrect?: boolean;
  /** the strip's sentence when this option is tapped (right or wrong) */
  feedback?: string;
};

/** What a template reports back to the board that hosts it. */
export type TemplateDone = () => void;

/** The tile sizes (the drawing inside): like things are the same size on a board, and fewer things are
 *  bigger (Figma: about a seventh of the card). Chosen by count unless a board sets it. */
export type TileSize = "lg" | "md" | "sm";
export const TILE_PX: Record<TileSize, number> = { lg: 96, md: 72, sm: 56 };
export const sizeFor = (count: number): TileSize => (count <= 3 ? "lg" : count === 4 ? "md" : "sm");
/** One row when it fits a laptop panel (up to 6), else two even rows: two rows of pictures do not fit a
 *  short panel (478px) under the 3-line question slot. */
export const columnsFor = (count: number) => (count <= 6 ? count : Math.ceil(count / 2));
