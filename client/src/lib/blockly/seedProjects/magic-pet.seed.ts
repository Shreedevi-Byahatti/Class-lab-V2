/**
 * Pre-loaded Blockly workspace for the `magic-pet` lesson.
 *
 * Encodes the game template the kid sees the first time they open App Lab
 * for this project. They can hit ▶ right away and play; tasks 3 + 4 ask
 * them to TWEAK one block and ADD one block respectively (not build from
 * scratch, way too much for Grade 1 in 30 min).
 *
 * The shape mirrors `Blockly.serialization.workspaces.save()` output so we
 * can feed it straight to `Blockly.serialization.workspaces.load(seed, ws)`.
 *
 * The game loop (read top-to-bottom in the Blockly UI):
 *   when 🟢 clicked
 *     set [score] to 0
 *     repeat 5 times:
 *       if (show_answer_buttons (ask_math_problem easy))
 *         change [score] by 1
 *         character says "Yes!" for 1 sec
 *       else
 *         character says "Try again!" for 1 sec
 *
 * Task 3 ("make it harder") asks the kid to change the math-problem
 * dropdown from "easy" to "medium". Task 4 ("add a prize") asks them to
 * drop in an `if score = 5 → generate sticker → set background` chain.
 */

export const MAGIC_PET_SEED = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: "event_when_flag_clicked",
        id: "seed_hat",
        x: 24,
        y: 24,
        next: {
          block: {
            type: "variables_set",
            id: "seed_init_score",
            fields: { VAR: { id: "var_score", name: "score" } },
            inputs: {
              VALUE: {
                shadow: { type: "math_number", id: "seed_zero", fields: { NUM: 0 } },
              },
            },
            next: {
              block: {
                type: "controls_repeat_ext",
                id: "seed_loop",
                inputs: {
                  TIMES: {
                    shadow: { type: "math_number", id: "seed_five", fields: { NUM: 5 } },
                  },
                  DO: {
                    block: {
                      type: "controls_if",
                      id: "seed_if_correct",
                      inputs: {
                        IF0: {
                          block: {
                            type: "gameui_show_answer_buttons",
                            id: "seed_buttons",
                            inputs: {
                              PROBLEM: {
                                block: {
                                  type: "ai_ask_math_problem",
                                  id: "seed_math",
                                  fields: { LEVEL: "easy" },
                                },
                              },
                            },
                          },
                        },
                        DO0: {
                          block: {
                            type: "math_change",
                            id: "seed_incr_score",
                            fields: { VAR: { id: "var_score", name: "score" } },
                            inputs: {
                              DELTA: {
                                shadow: { type: "math_number", id: "seed_one", fields: { NUM: 1 } },
                              },
                            },
                            next: {
                              block: {
                                type: "looks_say_for_seconds",
                                id: "seed_say_yes",
                                inputs: {
                                  TEXT: {
                                    shadow: { type: "text", id: "seed_yes_t", fields: { TEXT: "Yes!" } },
                                  },
                                  DURATION: {
                                    shadow: { type: "math_number", id: "seed_say_yes_d", fields: { NUM: 1 } },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    ],
  },
  variables: [
    { name: "score", id: "var_score" },
  ],
};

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
  // PARKED: magic-pet, project hidden from the catalog (see
  // data/projects/PARKED.md). Restore this entry to re-enable its seed.
  // "magic-pet": MAGIC_PET_SEED,
  "robot-home": ROBOT_HOME_SEED,
  // Robo's Big Day Out uses the same empty-canvas seed as Robot Home ,
  // a fresh green-flag hat per level so the kid builds from scratch.
  "robo-big-day-out": ROBOT_HOME_SEED,
  // Robo & the Lost Friends (youngest, tap-to-connect) opens on the same lone
  // green-flag hat; the child TAPS Move blocks that auto-connect under it.
  "robo-lost-friends": ROBOT_HOME_SEED,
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

// Keep TS happy while the entry above is parked, MAGIC_PET_SEED stays
// exported for the day magic-pet returns to the catalog.
void MAGIC_PET_SEED;
