/* ── footballScene — flat-vector sprite helpers for the ShootoutStage (G1).
 *  The keeper + striker are packed sprite sheets (green-screened + sliced by
 *  scratchpad/slice_sheet.py). A <FootballSprite> renders ONE pose cell by
 *  (col,row) via CSS background-position — the same technique as pizzaScene's
 *  Sprite, but pose-indexed (no walk cycle). Geometry is from packed.json. */

import { bgUrl } from "@/components/shared/OptImage";

type FbSheet = { src: string; cols: number; rows: number; cellW: number; cellH: number };

const FB_SHEETS = {
  // keeper.png sliced → 3×2 (6 poses): row0 [set, dive-left, gloves-up], row1 [arms-up, dive-right, caught].
  keeper: { src: "/tiny/footballsheet/keeper_packed.png", cols: 3, rows: 2, cellW: 314, cellH: 388 },
  // striker.png (6-pose regen) sliced → 3×2: row0 [plant/idle, run, stride], row1 [kick, follow, celebrate].
  striker: { src: "/tiny/footballsheet/striker_packed.png", cols: 3, rows: 2, cellW: 270, cellH: 343 },
  // The SAME striker in a special GOLD champion kit (offline hue-remap of the
  // blue sheet: gold jersey+shorts, navy socks/boots + star badge kept). Worn
  // only in the final, after the child designs a shirt "for the final" the step
  // before. Identical geometry — it's a recolor, so every pose maps 1:1.
  strikerChampion: { src: "/tiny/footballsheet/striker-champion_packed.png", cols: 3, rows: 2, cellW: 270, cellH: 343 },
  // striker-girl.png — the GIRL penalty taker (dark ponytail + red tie, same
  // blue star kit; field ask: "a girl character shooting the goal in few
  // steps"). Same 3×2 grid + pose cells as `striker`, generated from that
  // sheet as the edit reference so the kick cinematics animate identically.
  // Steps opt in via stageConfig.strikerSheet: "strikerGirl".
  strikerGirl: { src: "/tiny/footballsheet/striker-girl_packed.png", cols: 3, rows: 2, cellW: 270, cellH: 343 },
  // The GIRL striker in the GOLD champion kit — the girl-picker's counterpart to
  // strikerChampion (same offline blue→gold hue-remap of striker-girl_packed, so
  // pose geometry maps 1:1). The final resolves the authored champion sheet to
  // this when the child picked the girl, so the reward look matches their player.
  strikerGirlChampion: { src: "/tiny/footballsheet/striker-girl-champion_packed.png", cols: 3, rows: 2, cellW: 270, cellH: 343 },
  // defender.png (red rival kit) sliced → 4×1: [ready, shuffle-left, shuffle-right, jump].
  // The SAME sheet renders EVERY defender — a two-man wall is twins by design.
  // (A second AI-generated look drifted in size + kit and read as a different
  // team; one consistent rival beats variety. Reported: "new defender looks
  // minute… jersey looks different — use the old one, twice if required".)
  defender: { src: "/tiny/footballsheet/defender_packed.png", cols: 4, rows: 1, cellW: 253, cellH: 323 },
  // keeper-mira.png — MIRA, the mind-reader: a GIRL keeper (ponytail, black kit,
  // teal trim + gloves, matching her story art) sliced → 5×1:
  // [set, dive-left, gloves-up, dive-right, caught].
  keeperMira: { src: "/tiny/footballsheet/keeper-mira_packed.png", cols: 5, rows: 1, cellW: 265, cellH: 359 },
  // The child's OWN CLUB keeper (the build-your-club pick, C1) — two looks, both
  // 5×1 in the SAME pose order as Mira's sheet [set, dive-left, gloves-up,
  // dive-right, caught], so CLUB_KEEPER_POSE maps onto either. Shown answering
  // the RIVAL's kicks (never replaces Kova/Mira, who are the story's opponents).
  keeperFox: { src: "/tiny/footballsheet/keeper-fox_packed.png", cols: 5, rows: 1, cellW: 275, cellH: 365 },
  keeperBolt: { src: "/tiny/footballsheet/keeper-bolt_packed.png", cols: 5, rows: 1, cellW: 275, cellH: 365 },
} satisfies Record<string, FbSheet>;

export type FbSheetKey = keyof typeof FB_SHEETS;

/** Named pose → [col, row] in the packed sheet. */
export const KEEPER_POSE = {
  set: [0, 0],
  diveLeft: [1, 0],
  centre: [2, 0],
  diveRight: [1, 1],
  caught: [2, 1],
} as const;

export const STRIKER_POSE = {
  idle: [0, 0],
  run: [1, 0],
  stride: [2, 0],
  kick: [0, 1],
  follow: [1, 1],
  celebrate: [2, 1],
} as const;

/** Rival defender poses (red kit) — lane-blockers for the game escalation. */
export const DEFENDER_POSE = {
  ready: [0, 0],
  shuffleLeft: [1, 0],
  shuffleRight: [2, 0],
  jump: [3, 0],
} as const;

/** Mira's poses (the girl keeper sheet, 5×1). */
export const KEEPER_MIRA_POSE = {
  set: [0, 0],
  diveLeft: [1, 0],
  centre: [2, 0],
  diveRight: [3, 0],
  caught: [4, 0],
} as const;

/** The child's club-keeper looks share Mira's 5×1 pose order. */
export const CLUB_KEEPER_POSE = KEEPER_MIRA_POSE;

export function FootballSprite({
  sheet,
  pose,
  height,
  flip = false,
}: {
  sheet: FbSheetKey;
  pose: readonly [number, number];
  height: number;
  flip?: boolean;
}) {
  const s = FB_SHEETS[sheet];
  const width = (height * s.cellW) / s.cellH;
  const [col, row] = pose;
  return (
    <div
      aria-hidden
      style={{
        width,
        height,
        backgroundImage: `url(${bgUrl(s.src)})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${s.cols * width}px ${s.rows * height}px`,
        backgroundPosition: `${-col * width}px ${-row * height}px`,
        transform: `scaleX(${flip ? -1 : 1})`,
        filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.35))",
        // NO background-position transition: a sprite SHEET must SNAP between
        // cells. Tweening slides across neighbouring frames, which reads as a
        // fast garbage flipbook during the kick sequence (reported bug).
      }}
    />
  );
}
