/**
 * Seed Blockly workspaces for App Lab projects. AppLabPanel loads the matching
 * seed on first-open, when a project has nothing saved yet.
 *
 * (Legacy filename: this module once carried the parked `magic-pet` seed too;
 * today it holds the shared green-flag-hat seed for the Robo and Tiny modules.)
 */

/**
 * Robot Home seed, just the green-flag hat block, sitting empty. The kid
 * adds movement blocks under it. "Modify, don't build from scratch" doesn't
 * apply here: this lesson IS the build-from-scratch one (5 blocks total),
 * and giving them a pre-filled program would defeat the whole point of
 * Level 1 ("drag UP twice").
 */
export const ROBOT_HOME_SEED = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: "event_when_flag_clicked",
        id: "robot_seed_hat",
        x: 24,
        y: 24,
      },
    ],
  },
};

/**
 * Map projectId → its seed workspace JSON. AppLabPanel loads this on
 * first-open when nothing is saved yet.
 */
export const SEED_BY_PROJECT: Record<string, unknown> = {
  "robot-home": ROBOT_HOME_SEED,
  // Robo's Big Day Out uses the same empty-canvas seed as Robot Home ,
  // a fresh green-flag hat per level so the kid builds from scratch.
  "robo-big-day-out": ROBOT_HOME_SEED,
  // Tiny (L1-L10), every coding step opens on a lone green-flag hat so the
  // child drags blocks UNDER the flag (steps with `starterBlocks` overwrite this
  // via the starterBlocks effect). Without this, a hatless step opens blank and
  // Reset wipes to blank; strict hat semantics then make the canvas un-winnable.
  "tiny-l1-signal": ROBOT_HOME_SEED,
  "tiny-l2-kitchen": ROBOT_HOME_SEED,
  "tiny-l3-loops": ROBOT_HOME_SEED,
  "tiny-l4-events": ROBOT_HOME_SEED,
  "tiny-l5-conditionals": ROBOT_HOME_SEED,
  "tiny-l6-variables": ROBOT_HOME_SEED,
  "tiny-l7-nested": ROBOT_HOME_SEED,
  "tiny-l8-combine": ROBOT_HOME_SEED,
  "tiny-l9-synthesis": ROBOT_HOME_SEED,
  "tiny-l10-capstone": ROBOT_HOME_SEED,
  // Archery ("Hawkeye: The Origin"). Practice steps carry their own richer
  // `starterBlocks` (driver + hat pre-placed); this lone green-flag hat is the
  // first-open / post-Reset fallback so a step never opens blank and strict hat
  // semantics can't make the canvas un-winnable.
  "archery-game": ROBOT_HOME_SEED,
};
