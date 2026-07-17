/* ── footballScene — flat-vector sprite helpers for the ShootoutStage (G1).
 *  The keeper + striker are packed sprite sheets (green-screened + sliced by
 *  scratchpad/slice_sheet.py). A <FootballSprite> renders ONE pose cell by
 *  (col,row) via CSS background-position — the same technique as pizzaScene's
 *  Sprite, but pose-indexed (no walk cycle). Geometry is from packed.json. */

type FbSheet = { src: string; cols: number; rows: number; cellW: number; cellH: number };

const FB_SHEETS = {
  // keeper.png sliced → 3×2 (6 poses): row0 [set, dive-left, gloves-up], row1 [arms-up, dive-right, caught].
  keeper: { src: "/tiny/footballsheet/keeper_packed.png", cols: 3, rows: 2, cellW: 314, cellH: 388 },
  // striker.png (6-pose regen) sliced → 3×2: row0 [plant/idle, run, stride], row1 [kick, follow, celebrate].
  striker: { src: "/tiny/footballsheet/striker_packed.png", cols: 3, rows: 2, cellW: 270, cellH: 343 },
  // defender.png (red rival kit) sliced → 4×1: [ready, shuffle-left, shuffle-right, jump].
  defender: { src: "/tiny/footballsheet/defender_packed.png", cols: 4, rows: 1, cellW: 253, cellH: 323 },
  // keeper-mira.png — MIRA, the mind-reader: a GIRL keeper (ponytail, black kit,
  // teal trim + gloves, matching her story art) sliced → 5×1:
  // [set, dive-left, gloves-up, dive-right, caught].
  keeperMira: { src: "/tiny/footballsheet/keeper-mira_packed.png", cols: 5, rows: 1, cellW: 265, cellH: 359 },
  // defender2.png — the SECOND rival (taller, red kit with white sleeves) so a
  // two-man wall isn't identical twins; sliced → 3×2, we use ready + jump.
  // NOTE figure fills 0.87 of the cell (his jump pose stretched it) vs the
  // original defender's 0.96 — render sites compensate ×1.10 so standing
  // figures match. Measured: keeper .80, keeperMira .79, striker .99.
  defender2: { src: "/tiny/footballsheet/defender2_packed.png", cols: 3, rows: 2, cellW: 340, cellH: 426 },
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

/** The second rival defender (white sleeves), 3×2 — ready + jump used. */
export const DEFENDER2_POSE = {
  ready: [0, 0],
  jump: [2, 1],
} as const;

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
        backgroundImage: `url(${s.src})`,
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
