/**
 * Toolbox config (block palette) for the ClassLab App Lab.
 *
 * Two halves:
 *   1. Custom ClassLab categories (the ones authored in `blocks.ts`)
 *   2. Blockly's standard library (Logic, Loops, Math, Variables, Text,
 *      Functions), imported via opcode references; we don't redefine those.
 *
 * Why kid-friendly emoji + colors per category: K-2 kids can't read category
 * names like "Operators." They CAN read 🎬 "Looks" + the color → they
 * recognize "the pink one is for sounds."
 */

import * as Blockly from "blockly/core";

// PARKED: this is the magic-pet-era generic toolbox. It remains the
// fallback for unlisted projects (toolboxForProject), but no catalog
// project uses it today, Robo uses TOOLBOX_ROBO_BIG_DAY_OUT below.
// See data/projects/PARKED.md before deleting anything here.
export const TOOLBOX = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Events",
      colour: "#FFAB19",
      contents: [
        { kind: "block", type: "event_when_flag_clicked" },
        { kind: "block", type: "event_when_character_tapped" },
      ],
    },
    {
      kind: "category",
      name: "🎬 Looks",
      colour: "#9966FF",
      contents: [
        {
          kind: "block",
          type: "looks_say_for_seconds",
          inputs: {
            TEXT: { shadow: { type: "text", fields: { TEXT: "Hello!" } } },
            DURATION: { shadow: { type: "math_number", fields: { NUM: 2 } } },
          },
        },
        { kind: "block", type: "looks_show_character" },
        { kind: "block", type: "looks_hide_character" },
        {
          kind: "block",
          type: "looks_set_background",
          inputs: {
            URL: { shadow: { type: "text", fields: { TEXT: "lightblue" } } },
          },
        },
      ],
    },
    {
      kind: "category",
      name: "🔊 Sound",
      colour: "#CF63CF",
      contents: [
        {
          kind: "block",
          type: "sound_speak",
          inputs: { TEXT: { shadow: { type: "text", fields: { TEXT: "Hi!" } } } },
        },
      ],
    },
    {
      kind: "category",
      name: "🤖 AI",
      colour: "#0FBD8C",
      contents: [
        { kind: "block", type: "ai_ask_concy_text" },
        { kind: "block", type: "ai_ask_math_problem" },
        {
          kind: "block",
          type: "ai_generate_sticker",
          inputs: {
            PROMPT: { shadow: { type: "text", fields: { TEXT: "a golden trophy" } } },
          },
        },
      ],
    },
    {
      kind: "category",
      name: "🎮 Game",
      colour: "#FF6680",
      contents: [
        { kind: "block", type: "gameui_show_answer_buttons" },
        {
          kind: "block",
          type: "gameui_win_prize",
          inputs: {
            TARGET: { shadow: { type: "math_number", fields: { NUM: 5 } } },
            PROMPT: { shadow: { type: "text", fields: { TEXT: "a giant golden trophy with confetti" } } },
          },
        },
      ],
    },
    {
      kind: "category",
      name: "📁 ClassLab",
      colour: "#5CB1D6",
      contents: [
        { kind: "block", type: "classlab_use_asset" },
        { kind: "block", type: "classlab_mark_task_done" },
      ],
    },
    { kind: "sep" },
    // ── Blockly's standard library, comes free, kids get loops/math/etc. ──
    {
      kind: "category",
      name: "🧮 Math",
      colour: "230",
      contents: [
        { kind: "block", type: "math_number" },
        { kind: "block", type: "math_arithmetic" },
        { kind: "block", type: "math_round" },
        { kind: "block", type: "math_random_int" },
        { kind: "block", type: "math_modulo" },
      ],
    },
    {
      kind: "category",
      name: "🚦 Decisions",
      colour: "210",
      contents: [
        { kind: "block", type: "controls_if" },
        { kind: "block", type: "logic_compare" },
        { kind: "block", type: "logic_operation" },
        { kind: "block", type: "logic_negate" },
        { kind: "block", type: "logic_boolean" },
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "120",
      contents: [
        { kind: "block", type: "controls_repeat_ext" },
        { kind: "block", type: "controls_whileUntil" },
        { kind: "block", type: "controls_for" },
      ],
    },
    {
      kind: "category",
      name: "📦 Variables",
      colour: "330",
      custom: "VARIABLE",
    },
    {
      kind: "category",
      name: "🔤 Text",
      colour: "160",
      contents: [
        { kind: "block", type: "text" },
        { kind: "block", type: "text_join" },
        { kind: "block", type: "text_length" },
      ],
    },
    {
      kind: "category",
      name: "🧱 My Blocks",
      colour: "290",
      custom: "PROCEDURE",
    },
  ],
};

/**
 * Robot Home toolbox, Sprout-tier (UKG / G1 / G2).
 *
 * Deliberately tiny. Just Events (the green-flag hat) + Move (4 cardinal-
 * direction blocks). No loops, no AI, no math, no variables. Adding a
 * single block category before a kid is ready to use it is decision
 * paralysis, the palette gates the lesson, not the other way around.
 */
export const TOOLBOX_ROBOT_HOME = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Start",
      colour: "#FFAB19",
      contents: [
        { kind: "block", type: "event_when_flag_clicked" },
      ],
    },
    {
      kind: "category",
      name: "🏃 Move",
      colour: "#4EA1FF",
      contents: [
        { kind: "block", type: "movement_up" },
        { kind: "block", type: "movement_right" },
        { kind: "block", type: "movement_down" },
        { kind: "block", type: "movement_left" },
        { kind: "block", type: "movement_jump" },
        { kind: "block", type: "tiny_call" },
      ],
    },
  ],
};

/**
 * L1 progressive-disclosure palettes. Jump (⤴️) and Call (📣) are "new command"
 * reveals in L1, so the early steps must NOT expose them: MOVES = Start + the 4
 * arrows only; JUMP = + ⤴️ Jump. call-for-pib and big-crossing use the full
 * TOOLBOX_ROBOT_HOME (which adds Call). Keep TOOLBOX_ROBOT_HOME untouched, 5
 * other lessons depend on it.
 */
export const TOOLBOX_ROBOT_HOME_MOVES = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🏃 Move", colour: "#4EA1FF", contents: [
      { kind: "block", type: "movement_up" },
      { kind: "block", type: "movement_right" },
      { kind: "block", type: "movement_down" },
      { kind: "block", type: "movement_left" },
    ] },
  ],
};
export const TOOLBOX_ROBOT_HOME_JUMP = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🏃 Move", colour: "#4EA1FF", contents: [
      { kind: "block", type: "movement_up" },
      { kind: "block", type: "movement_right" },
      { kind: "block", type: "movement_down" },
      { kind: "block", type: "movement_left" },
      { kind: "block", type: "movement_jump" },
    ] },
  ],
};

/**
 * Robo's Big Day Out toolbox, Robot Home's Start + Move primitives PLUS
 * a 🔁 Loops category (Blockly's stdlib `controls_repeat_ext`). The loops
 * category unlocks the canonical CS aha moment ("I typed 6 blocks; this
 * one block does the same thing"). Same simple palette feel, just three
 * categories total instead of two.
 */
export const TOOLBOX_ROBO_BIG_DAY_OUT = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Start",
      colour: "#FFAB19",
      contents: [
        { kind: "block", type: "event_when_flag_clicked" },
      ],
    },
    {
      kind: "category",
      name: "🏃 Move",
      colour: "#4EA1FF",
      contents: [
        { kind: "block", type: "movement_up" },
        { kind: "block", type: "movement_right" },
        { kind: "block", type: "movement_down" },
        { kind: "block", type: "movement_left" },
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      contents: [
        {
          kind: "block",
          type: "controls_repeat_ext",
          inputs: {
            TIMES: { shadow: { type: "math_number", fields: { NUM: 5 } } },
          },
        },
      ],
    },
    {
      kind: "category",
      name: "🚦 Decisions",
      colour: "#FF6680",
      contents: [
        { kind: "block", type: "sensor_path_clear" },
        {
          kind: "block",
          type: "controls_if",
        },
      ],
    },
    {
      kind: "category",
      name: "🎨 Workshop",
      colour: "#22D3EE",
      contents: [
        {
          kind: "block",
          type: "workshop_paint_part",
          inputs: {
            PROMPT: {
              shadow: {
                type: "text",
                fields: { TEXT: "a tiger" },
              },
            },
          },
        },
      ],
    },
  ],
};

/**
 * Robot Home + Loops toolbox, Sprout-tier with the 🔁 Loops category unlocked.
 * Used by the climb lesson (Counter Cliffs), where stacking many Move-up blocks
 * is the felt problem and `repeat` is the reveal. Identical to Robot Home plus
 * Blockly's stdlib `controls_repeat_ext`; deliberately NO Decisions/AI/math ,
 * the palette gates the lesson to exactly Commands + Loops.
 */
export const TOOLBOX_ROBOT_HOME_LOOPS = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Start",
      colour: "#FFAB19",
      contents: [
        { kind: "block", type: "event_when_flag_clicked" },
      ],
    },
    {
      kind: "category",
      name: "🏃 Move",
      colour: "#4EA1FF",
      contents: [
        { kind: "block", type: "movement_up" },
        { kind: "block", type: "movement_right" },
        { kind: "block", type: "movement_down" },
        { kind: "block", type: "movement_left" },
        { kind: "block", type: "movement_jump" },
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      contents: [
        {
          kind: "block",
          type: "controls_repeat_ext",
          inputs: {
            TIMES: { shadow: { type: "math_number", fields: { NUM: 5 } } },
          },
        },
      ],
    },
  ],
};

/** robo-junior's OWN loops tray — same as ROBOT_HOME_LOOPS but WITHOUT jump
 *  (a distractor for the K/G1 tap lesson). Kept separate so the shared
 *  TOOLBOX_ROBOT_HOME_LOOPS (used by tiny-l3) is untouched. */
export const TOOLBOX_ROBOT_HOME_LOOPS_JR = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    {
      kind: "category", name: "🏃 Move", colour: "#4EA1FF",
      contents: [
        { kind: "block", type: "movement_up" },
        { kind: "block", type: "movement_right" },
        { kind: "block", type: "movement_down" },
        { kind: "block", type: "movement_left" },
      ],
    },
    {
      kind: "category", name: "🔁 Loops", colour: "#0FBD8C",
      contents: [
        { kind: "block", type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 5 } } } } },
      ],
    },
  ],
};

/**
 * Variables toolbox (L6 "Crumbs for the Road"), Start / Move / Loops PLUS a
 * Variables category with the `🍞 add 1 to Crumbs` counter block. The child
 * builds the count that unlocks the home door (gateCount), so the variable is
 * actually authored, not decorative.
 */
export const TOOLBOX_ROBOT_HOME_VARS = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Start",
      colour: "#FFAB19",
      contents: [{ kind: "block", type: "event_when_flag_clicked" }],
    },
    {
      kind: "category",
      name: "🏃 Move",
      colour: "#4EA1FF",
      contents: [
        { kind: "block", type: "movement_up" },
        { kind: "block", type: "movement_right" },
        { kind: "block", type: "movement_down" },
        { kind: "block", type: "movement_left" },
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      contents: [
        {
          kind: "block",
          type: "controls_repeat_ext",
          inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 5 } } } },
        },
      ],
    },
    {
      kind: "category",
      name: "🍞 Crumbs",
      colour: "#a855f7",
      contents: [{ kind: "block", type: "var_change_crumbs" }],
    },
  ],
};

/**
 * Climb toolbox, for the SkyStage cliff climb, with the blocks a student has
 * EARNED by Lesson 3 that apply to a vertical climb: ⬆️ Move up, ⤴️ Jump over
 * (learned in L1, now used to clear ledge GAPS), and 🔁 Loops. Horizontal
 * moves / Call are omitted only because a 1-wide cliff has no place for them
 * (they'd be dead blocks); everything cumulative that *can* act here is enabled.
 */
export const TOOLBOX_CLIMB_LOOPS = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Start",
      colour: "#FFAB19",
      contents: [{ kind: "block", type: "event_when_flag_clicked" }],
    },
    {
      kind: "category",
      name: "🧗 Climb",
      colour: "#4EA1FF",
      contents: [
        { kind: "block", type: "movement_up" },
        { kind: "block", type: "movement_jump" },
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      contents: [
        {
          kind: "block",
          type: "controls_repeat_ext",
          inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 5 } } } },
        },
      ],
    },
  ],
};

/**
 * Combine toolbox, L8 "The Great Stairs" (synthesis, combine 2) and reused by
 * L9. The UNION palette of everything earned by L7: Move + 🙈 hold still, Loops
 * (repeat-N + `keep going`), 🍞 Crumbs (add-1 counter), and 🚦 Decisions (the
 * stealth sensor re-skinned as the garden owl + if…else). Each L8 landing forces
 * a specific PAIR via the lesson's `requireBlockType` + snug `maxBlocks`; the
 * palette itself just makes every earned power available to pick from.
 */
export const TOOLBOX_ROBOT_HOME_COMBINE = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Start",
      colour: "#FFAB19",
      contents: [{ kind: "block", type: "event_when_flag_clicked" }],
    },
    {
      kind: "category",
      name: "🏃 Move",
      colour: "#4EA1FF",
      contents: [
        { kind: "block", type: "movement_up" },
        { kind: "block", type: "movement_right" },
        { kind: "block", type: "movement_down" },
        { kind: "block", type: "movement_left" },
        { kind: "block", type: "tiny_wait" }, // 🙈 hold still (freeze, no advance)
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      contents: [
        {
          kind: "block",
          type: "controls_repeat_ext",
          inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 4 } } } },
        },
        { kind: "block", type: "tiny_keep_going" }, // loop the decision until home
      ],
    },
    {
      kind: "category",
      name: "🍞 Crumbs",
      colour: "#a855f7",
      contents: [{ kind: "block", type: "var_change_crumbs" }],
    },
    {
      kind: "category",
      name: "🚦 Decisions",
      colour: "#FF6680",
      contents: [
        { kind: "block", type: "sensor_owl_looking" }, // L8's own owl sensor (L5 keeps sensor_cat_looking)
        { kind: "block", type: "controls_if", extraState: { hasElse: true } },
      ],
    },
  ],
};

/**
 * Sneak / Stealth toolbox, L5 "Sneak Past the Cat" (conditionals). Everything
 * earned by L5 that acts in a stealth maze: Move, Loops, and a 🚦 Decisions
 * category with the stealth sensor (`cat is looking`), `hold still`, `if…else`.
 * This is the palette that makes `if cat looking → hold still, else → move`
 * expressible, and nothing more, so the concept stays in focus.
 */
export const TOOLBOX_ROBOT_HOME_STEALTH = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Start",
      colour: "#FFAB19",
      contents: [{ kind: "block", type: "event_when_flag_clicked" }],
    },
    {
      kind: "category",
      name: "🏃 Move",
      colour: "#4EA1FF",
      contents: [
        { kind: "block", type: "movement_right" },
        { kind: "block", type: "tiny_wait" },     // 🙈 hold still (freeze, no advance)
        { kind: "block", type: "movement_jump" },  // ⤴️ jump over a creaky board
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      // `keep going` (not repeat-N): the random cat can't be pre-counted, so the
      // kid loops the decision until Tiny reaches Pib (the stage halts on arrival).
      contents: [{ kind: "block", type: "tiny_keep_going" }],
    },
    {
      kind: "category",
      name: "🚦 Decisions",
      colour: "#FF6680",
      contents: [
        { kind: "block", type: "sensor_cat_looking" },
        { kind: "block", type: "sensor_board_creaky" },
        // if/else pre-attached (`hasElse`): `if cat looking → hold still, else →
        // move` (freeze does NOT advance, so the decision is genuinely required).
        { kind: "block", type: "controls_if", extraState: { hasElse: true } },
      ],
    },
  ],
};

/**
 * Sneak WEAVE toolbox, the L5 finale ("Free Pib!") and its warm-up. Same
 * stealth palette, but Move gains ⬆️ move up so the sneak becomes a 2-D
 * staircase: `keep going [ if cat looking → hold still, else → move right, move
 * up ]`. No creaky board / jump here, the hazard is purely the watching cat,
 * and the child combines L3's up+right weave with L5's if/else.
 */
export const TOOLBOX_ROBOT_HOME_WEAVE = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Start",
      colour: "#FFAB19",
      contents: [{ kind: "block", type: "event_when_flag_clicked" }],
    },
    {
      kind: "category",
      name: "🏃 Move",
      colour: "#4EA1FF",
      contents: [
        { kind: "block", type: "movement_right" },
        { kind: "block", type: "movement_up" },     // ⬆️ climb the staircase
        { kind: "block", type: "tiny_wait" },        // 🙈 hold still (freeze, no advance)
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      contents: [{ kind: "block", type: "tiny_keep_going" }],
    },
    {
      kind: "category",
      name: "🚦 Decisions",
      colour: "#FF6680",
      contents: [
        { kind: "block", type: "sensor_cat_looking" },
        { kind: "block", type: "controls_if", extraState: { hasElse: true } },
      ],
    },
  ],
};

/**
 * Toy Room / Events toolbox, L4 "The Toy Room" (events). Two hats: 🟢 when
 * green flag (Tiny's walk) and 👆 when toy tapped (the reactive rule), plus
 * Move, 🔁 Loops, and the 🔔 make-a-noise action. This is the palette that
 * makes "when the toy is tapped, make a noise" expressible, the wiring that
 * distracts the cat.
 */
export const TOOLBOX_ROBOT_HOME_EVENTS = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Start",
      colour: "#FFAB19",
      contents: [{ kind: "block", type: "event_when_flag_clicked" }],
    },
    {
      kind: "category",
      name: "👆 When Tapped",
      colour: "#FFAB19",
      contents: [{ kind: "block", type: "event_when_toy_tapped" }],
    },
    {
      kind: "category",
      name: "🏃 Move",
      colour: "#4EA1FF",
      contents: [
        { kind: "block", type: "movement_up" },
        { kind: "block", type: "movement_right" },
        { kind: "block", type: "movement_down" },
        { kind: "block", type: "movement_left" },
      ],
    },
    {
      kind: "category",
      name: "🔔 Toy",
      colour: "#CF63CF",
      contents: [{ kind: "block", type: "toy_noise" }],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      contents: [
        {
          kind: "block",
          type: "controls_repeat_ext",
          inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 6 } } } },
        },
      ],
    },
  ],
};

/**
 * Artist toolbox, L3 "draw with a loop" (TurtleStage). Start + the two pen
 * blocks (✏️ draw forward, ↪️ turn) + 🔁 Loops. `repeat 4 [draw forward, turn
 * a corner]` draws a square; `repeat 8 [draw forward, turn a little]` a sun.
 */
export const TOOLBOX_ROBOT_HOME_ARTIST = {
  kind: "categoryToolbox",
  contents: [
    {
      kind: "category",
      name: "⚡ Start",
      colour: "#FFAB19",
      contents: [{ kind: "block", type: "event_when_flag_clicked" }],
    },
    {
      kind: "category",
      name: "✏️ Draw",
      colour: "#9B6DFF",
      contents: [
        { kind: "block", type: "pen_forward" },
        { kind: "block", type: "pen_turn" },
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      contents: [
        {
          kind: "block",
          type: "controls_repeat_ext",
          inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 4 } } } },
        },
      ],
    },
  ],
};

/**
 * Dodge toolbox, L4 "Dodge the Drips" (events, SinkStage). 🟢 when-flag (the
 * walk) + 💧 when-a-drip / 🪥 when-clutter (the dodge rules) + Move + 🔁 Loops
 * + 🤸 hop-aside / jump. Makes "when a drip → hop aside" expressible, the world
 * fires each hazard and the rule reacts on its own (no tapping, no timing).
 */
export const TOOLBOX_ROBOT_HOME_DODGE = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🏃 Move", colour: "#4EA1FF", contents: [{ kind: "block", type: "tiny_step" }] },
    {
      // World-triggered event hats, the sink fires these; the kid's rule reacts.
      kind: "category", name: "💥 Events", colour: "#FFAB19",
      contents: [
        { kind: "block", type: "event_when_drip" },
        { kind: "block", type: "event_when_clutter" },
      ],
    },
    {
      kind: "category", name: "🤸 Do", colour: "#9966FF",
      contents: [
        { kind: "block", type: "tiny_hop" },
        { kind: "block", type: "tiny_jump" },
      ],
    },
  ],
};

/** True for any variant of the Robo's Big Day Out project (v1, v2, …).
 *  All Robo-specific behavior, toolbox, seed, category locking, the
 *  story onboarding overlay, keys off this so experiment clones behave
 *  identically without sprinkling id lists across the codebase. */
export function isRoboProject(projectId: string): boolean {
  return projectId.startsWith("robo-big-day-out");
}

/** Named toolboxes a lesson can request via its `toolbox` JSON field, so a new
 *  project picks its palette from DATA instead of needing a hardcoded id branch
 *  here. Add a key, reference it from the lesson; no code change per project. */
/** Shootout 1 (task `first-firm-shot`) — MAKE a variable, SET it, ONE kick on
 *  an empty goal. The 📦 Variables drawer (SHOOTOUT_VARIABLES custom flyout) is
 *  the whole reveal: the kid clicks "make a variable", names it power, and uses
 *  the REAL Blockly `variables_set` (number shadow). No fixed 💪 set-power block
 *  in this palette — creating the box IS the lesson (the old block stays
 *  defined, so earlier saves still run). Aim is the next step's reveal. */
export const TOOLBOX_SHOOTOUT_1 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "📦 Variables", colour: "#a855f7", custom: "SHOOTOUT_VARIABLES" },
    {
      kind: "category",
      name: "🎯 Shoot",
      colour: "#2f9e44",
      contents: [
        { kind: "block", type: "shootout_shoot" },
      ],
    },
  ],
};

/** Shootout 2 (task `past-the-keeper`) — a SECOND kind of variable: a CHOICE
 *  box. The kid makes an `aim` variable; the SHOOTOUT_VARIABLES flyout gives an
 *  aim-named variable a left/centre/right choice shadow (shootout_aim_value),
 *  so `set aim to ◀ left` is buildable without typing. Same drawer also serves
 *  the power variable (number shadow). */
export const TOOLBOX_SHOOTOUT_2 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "📦 Variables", colour: "#a855f7", custom: "SHOOTOUT_VARIABLES" },
    {
      kind: "category",
      name: "🎯 Shoot",
      colour: "#2f9e44",
      contents: [
        { kind: "block", type: "shootout_shoot" },
      ],
    },
    // no Loops: ONE placed penalty (aim's own rung) — the 🔁 loop debuts in L3.
  ],
};

/** Shootout 3 (L3 · raise-your-game) — CHANGE a number. Adds 💪 change power
 *  (the box remembers). No 🧮 Math (power is Number, reporters GoalCount — math
 *  would only offer dead connections, the reasoning at the football-3 header). */
export const TOOLBOX_SHOOTOUT_3 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    {
      kind: "category",
      name: "🎯 Shoot",
      colour: "#2f9e44",
      contents: [
        { kind: "block", type: "shootout_set_aim" },
        { kind: "block", type: "shootout_set_power", fields: { POWER: "3" } },
        { kind: "block", type: "shootout_change_power", inputs: { NUM: { shadow: { type: "math_number", fields: { NUM: 1 } } } } },
        { kind: "block", type: "shootout_shoot" },
      ],
    },
    { kind: "category", name: "🔁 Loops", colour: "#0FBD8C", contents: [{ kind: "block", type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 3 } } } } }] },
  ],
};

/** Shootout 4 (L4 · qualify) — COMBINE aim+power in a best-of-5. Same blocks as
 *  shootout-2 with a Loops shadow of 5. No change_power (L4's band is fixed → a
 *  dead block); no Scoreboard/Decide (deferred to P3). */
export const TOOLBOX_SHOOTOUT_4 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    {
      kind: "category",
      name: "🎯 Shoot",
      colour: "#2f9e44",
      contents: [
        { kind: "block", type: "shootout_set_aim" },
        { kind: "block", type: "shootout_set_power", fields: { POWER: "3" } },
        { kind: "block", type: "shootout_shoot" },
      ],
    },
    { kind: "category", name: "🔁 Loops", colour: "#0FBD8C", contents: [{ kind: "block", type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 5 } } } } }] },
  ],
};

/** Shootout 5 (tasks `when-the-whistle-blows` +) — the world fires your handler.
 *  ONE event grammar (C4): the 🔔 whistle C-wrap is the ONLY hat here — the
 *  🟢 green-flag stack-hat is deliberately absent, so "which hat do I start
 *  with?" never comes up in a world-driven step (the whistle drives the rounds
 *  itself; every solution roots on it). The flag stays in the flag-driven
 *  palettes shootout-1..4 + kit, where it IS the driver. */
export const TOOLBOX_SHOOTOUT_5 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "🔔 Match", colour: "#4EA1FF", contents: [{ kind: "block", type: "event_when_whistle" }] },
    { kind: "category", name: "🎯 Shoot", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_set_power", fields: { POWER: "3" } }, { kind: "block", type: "shootout_shoot" }] },
  ],
};

/** Shootout 9 (tasks `shake-the-marker` / `read-the-keeper`) — read the
 *  telegraph keeper + a conditional. Whistle-only palette (C4, see shootout-5). */
export const TOOLBOX_SHOOTOUT_9 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "🔔 Match", colour: "#4EA1FF", contents: [{ kind: "block", type: "event_when_whistle" }] },
    { kind: "category", name: "🧩 Decide", colour: "#FF6680", contents: [{ kind: "block", type: "shootout_keeper_diving" }, { kind: "block", type: "controls_if", extraState: { hasElse: true } }] },
    { kind: "category", name: "🎯 Shoot", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_set_aim" }, { kind: "block", type: "shootout_set_power", fields: { POWER: "3" } }, { kind: "block", type: "shootout_shoot" }] },
  ],
};

/** Shootout 10 (task `the-decider`) — read-and-react in a best-of-5. Same
 *  whistle-only palette (C4, see shootout-5). */
export const TOOLBOX_SHOOTOUT_10 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "🔔 Match", colour: "#4EA1FF", contents: [{ kind: "block", type: "event_when_whistle" }] },
    { kind: "category", name: "🧩 Decide", colour: "#FF6680", contents: [{ kind: "block", type: "shootout_keeper_diving" }, { kind: "block", type: "controls_if", extraState: { hasElse: true } }] },
    { kind: "category", name: "🎯 Shoot", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_set_aim" }, { kind: "block", type: "shootout_set_power", fields: { POWER: "3" } }, { kind: "block", type: "shootout_shoot" }] },
  ],
};

/** P4 — the champion-kit designer (a workshop paint task). Green flag + THREE
 *  drags of the 🎨 paint block (colours / pattern / badge) → one AI kit image. */
export const TOOLBOX_SHOOTOUT_KIT = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    {
      kind: "category",
      name: "🎨 Design",
      colour: "#22D3EE",
      contents: [
        { kind: "block", type: "workshop_paint_kit", inputs: { PROMPT: { shadow: { type: "text", fields: { TEXT: "red and gold" } } } } },
        { kind: "block", type: "workshop_kit_name" },
      ],
    },
  ],
};

// ── Archery ("Hawkeye: The Origin", G5-6) — the 5-concept ladder. Each palette
//    is a strict superset of the previous (progressive disclosure by swap). ──
const ARCH_START = { kind: "category", name: "Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] };
const ARCH_MATH = {
  kind: "category", name: "Numbers", colour: "#5b80a5",
  contents: [{ kind: "block", type: "math_number", fields: { NUM: 0 } }],
};
// Numbers + `pick random` — only the "Clear the Whole Panel" step (S8) unlocks
// it, so the reporter doesn't clutter the earlier fixed-coordinate steps.
// Shadow defaults are -58..58 to MATCH the step's hints + taught solution
// (58·√2 ≈ 82 ≤ 90 keeps every random glide on the board, so no shot misses).
const ARCH_MATH_RND = {
  kind: "category", name: "Numbers", colour: "#5b80a5",
  contents: [
    { kind: "block", type: "math_number", fields: { NUM: 0 } },
    { kind: "block", type: "archery_pick_random", inputs: { MIN: { shadow: { type: "math_number", fields: { NUM: -58 } } }, MAX: { shadow: { type: "math_number", fields: { NUM: 58 } } } } },
  ],
};
const ARCH_AIM = {
  kind: "category", name: "Aim", colour: "#7c3aed",
  contents: [
    { kind: "block", type: "archery_glide", inputs: { X: { shadow: { type: "math_number", fields: { NUM: 0 } } }, Y: { shadow: { type: "math_number", fields: { NUM: 0 } } } } },
    { kind: "block", type: "archery_nudge" },
  ],
};
const ARCH_SCORE = {
  kind: "category", name: "Score", colour: "#ff922b",
  contents: [{ kind: "block", type: "archery_add_score", inputs: { N: { shadow: { type: "math_number", fields: { NUM: 200 } } } } }],
};
const ARCH_SHOOT = {
  kind: "category", name: "Shoot", colour: "#f6c445",
  contents: [
    { kind: "block", type: "archery_when_space" },
    { kind: "block", type: "archery_shoot" },
    { kind: "block", type: "archery_take_shots", fields: { N: "3" } },
  ],
};
const ARCH_DECIDE = {
  kind: "category", name: "Decide", colour: "#22a6b3",
  contents: [
    { kind: "block", type: "controls_if" },
    { kind: "block", type: "archery_touching" },
  ],
};
const ARCH_SIGNAL = {
  kind: "category", name: "Signals", colour: "#e64980",
  contents: [
    { kind: "block", type: "archery_broadcast" },
    { kind: "block", type: "archery_when_get" },
    { kind: "block", type: "archery_light_rooftops" },
  ],
};
export const TOOLBOX_ARCHERY_1 = { kind: "categoryToolbox", contents: [ARCH_START, ARCH_AIM, ARCH_MATH] };
export const TOOLBOX_ARCHERY_2 = { kind: "categoryToolbox", contents: [ARCH_START, ARCH_AIM, ARCH_SCORE, ARCH_MATH] };
// S3 events: shoot on cue, NO Score drawer yet (variables first appear in S4).
export const TOOLBOX_ARCHERY_EVENTS = { kind: "categoryToolbox", contents: [ARCH_START, ARCH_SHOOT, ARCH_AIM, ARCH_MATH] };
export const TOOLBOX_ARCHERY_3 = { kind: "categoryToolbox", contents: [ARCH_START, ARCH_SHOOT, ARCH_AIM, ARCH_SCORE, ARCH_MATH] };
export const TOOLBOX_ARCHERY_4 = { kind: "categoryToolbox", contents: [ARCH_START, ARCH_SHOOT, ARCH_DECIDE, ARCH_AIM, ARCH_SCORE, ARCH_MATH] };
export const TOOLBOX_ARCHERY_5 = { kind: "categoryToolbox", contents: [ARCH_START, ARCH_SHOOT, ARCH_DECIDE, ARCH_SIGNAL, ARCH_AIM, ARCH_SCORE, ARCH_MATH] };
// S8 "Clear the Whole Panel": read-all-rings kit + `pick random` in Numbers.
export const TOOLBOX_ARCHERY_RANDOM = { kind: "categoryToolbox", contents: [ARCH_START, ARCH_SHOOT, ARCH_DECIDE, ARCH_AIM, ARCH_SCORE, ARCH_MATH_RND] };
// DEBUG step ("The Shooter Misfires"): the whole task is to flip the pre-placed
// ring-sensor dropdown blue -> gold. Deliberately NO Aim (glide) and NO Score
// (add) drawers, so the kid can't re-aim onto blue or bare-stack the score to
// bypass the fix — the parked-on-gold `if` is the only path to the target.
export const TOOLBOX_ARCHERY_DEBUG = { kind: "categoryToolbox", contents: [ARCH_START, ARCH_SHOOT, ARCH_DECIDE] };

/**
 * The 📦 Variables drawer for the shootout lessons (custom key
 * "SHOOTOUT_VARIABLES") — REAL Blockly variables, kid-proofed:
 *
 *   • "＋ make a variable" button → Blockly's stock create-variable dialog
 *     (the kid NAMES the box; that act is the lesson).
 *   • one `variables_set` per created variable, with a SMART shadow: a
 *     variable named "aim" gets the left/centre/right choice block
 *     (`shootout_aim_value`), every other variable gets a number shadow —
 *     so `set power to 3` and `set aim to ◀ left` are both one drag, no
 *     typing. (variables_get / math_change are deliberately absent: nothing
 *     in the L2/L3 palettes accepts them, and a dead block is palette noise;
 *     CHANGE gets its own reveal in raise-your-game.)
 *
 * `registerShootoutVariablesFlyout(ws)` wires the button + category callbacks
 * and refreshes the (continuous) toolbox whenever a variable is created,
 * renamed or deleted — the plugin only refreshes on BLOCK events by itself,
 * so without this the freshly-made variable's set-block would never appear.
 */
// The current lesson's sim slots — set by AppLabPanel before it registers the
// drawer, so the shadows only invite what the lesson can actually use (an
// aim-word shadow in a power-only lesson invited a write the sim ignores).
let shootoutVariableSlots: Array<"power" | "aim"> = [];
export function setShootoutVariableSlots(slots: Array<"power" | "aim"> | undefined): void {
  shootoutVariableSlots = slots ?? [];
}

export function buildShootoutVariablesFlyout(ws: Blockly.WorkspaceSvg): Element[] {
  const items: Element[] = [];
  const button = Blockly.utils.xml.createElement("button");
  button.setAttribute("text", "＋ make a variable");
  button.setAttribute("callbackKey", "SHOOTOUT_CREATE_VARIABLE");
  items.push(button);
  const aimInLesson = shootoutVariableSlots.includes("aim");
  for (const v of ws.getVariableMap().getAllVariables()) {
    // Taught path: exactly "aim" gets the side chooser, everything else a
    // number (so a mis-named power box always has a number path). The loose
    // side block appended below covers the other direction: any box can
    // receive an aim WORD by drag, and value-kind routing lands it right.
    const isAim = aimInLesson && v.getName().trim().toLowerCase() === "aim";
    const block = Blockly.utils.xml.createElement("block");
    block.setAttribute("type", "variables_set");
    block.setAttribute("gap", "8");
    // Exactly core's generateVariableFieldDom shape (name/id/variabletype + text).
    const field = Blockly.utils.xml.createElement("field");
    field.setAttribute("name", "VAR");
    field.setAttribute("id", v.getId());
    field.setAttribute("variabletype", v.getType());
    field.textContent = v.getName();
    block.appendChild(field);
    const value = Blockly.utils.xml.createElement("value");
    value.setAttribute("name", "VALUE");
    const shadow = Blockly.utils.xml.createElement("shadow");
    shadow.setAttribute("type", isAim ? "shootout_aim_value" : "math_number");
    const shadowField = Blockly.utils.xml.createElement("field");
    if (isAim) {
      shadowField.setAttribute("name", "AIM");
      shadowField.textContent = "left";
    } else {
      shadowField.setAttribute("name", "NUM");
      shadowField.textContent = "3";
    }
    shadow.appendChild(shadowField);
    value.appendChild(shadow);
    block.appendChild(value);
    items.push(block);
  }
  if (aimInLesson) {
    // Loose side block: without it, a box not named "aim" has no drawer path
    // to a word at all (number shadows only) — the mirror image of the
    // dead-end the shadows above fix. Dropping this into ANY set block works;
    // value-kind routing sends the word to the aim slot whatever the name.
    const loose = Blockly.utils.xml.createElement("block");
    loose.setAttribute("type", "shootout_aim_value");
    loose.setAttribute("gap", "8");
    const looseField = Blockly.utils.xml.createElement("field");
    looseField.setAttribute("name", "AIM");
    looseField.textContent = "left";
    loose.appendChild(looseField);
    items.push(loose);
  }
  return items;
}

export function registerShootoutVariablesFlyout(ws: Blockly.WorkspaceSvg): void {
  ws.registerToolboxCategoryCallback("SHOOTOUT_VARIABLES", (workspace) =>
    buildShootoutVariablesFlyout(workspace as Blockly.WorkspaceSvg),
  );
  ws.registerButtonCallback("SHOOTOUT_CREATE_VARIABLE", (btn) => {
    Blockly.Variables.createVariableButtonHandler(btn.getTargetWorkspace(), undefined, "");
  });
  // The continuous-toolbox plugin rebuilds its always-open flyout only on
  // BLOCK create/delete/change — a variable created via the button (no block
  // yet) would not appear until some other edit. Refresh on VAR events too.
  ws.addChangeListener((e: Blockly.Events.Abstract) => {
    if (
      e.type === Blockly.Events.VAR_CREATE ||
      e.type === Blockly.Events.VAR_DELETE ||
      e.type === Blockly.Events.VAR_RENAME
    ) {
      (ws.getToolbox() as { refreshSelection?: () => void } | null)?.refreshSelection?.();
    }
  });
}

/** Teach the Machine (G1-2) Lessons 7-10: the child's whole contract is one
 *  hat + two statement blocks. Two DIFFERENT worlds are the lesson's rule; the
 *  palette offers every world and action so the choice is the child's. */
export const TOOLBOX_WORLD = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "✅ When", colour: "#FFAB19", contents: [{ kind: "block", type: "doodle_when_checked" }] },
    { kind: "category", name: "🌍 World", colour: "#4EA1FF", contents: [{ kind: "block", type: "world_open" }] },
    { kind: "category", name: "🎬 Play", colour: "#9966FF", contents: [{ kind: "block", type: "world_play" }] },
  ],
};

/** Teach the Machine (G1-2) Lesson 3's code step, the Sorting Yard: the standard Start hat and Loops block (the
 *  same ones as Robo's Big Day Out) and the yard's two blocks (blocks-yard.ts). Each lesson's palette holds only
 *  that lesson's blocks: yard-l1, yard-l3, yard-l4, yard-l5 (docs/ai-studio/g1-2/ttm-coding-yard.md). */
export const TOOLBOX_YARD_L3 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🧺 Yard", colour: "#4EA1FF", contents: [{ kind: "block", type: "yard_ask" }, { kind: "block", type: "yard_put" }] },
    {
      kind: "category", name: "🔁 Loops", colour: "#0FBD8C",
      // starts at 2, not 3: the number IS the lesson (the instruction says "all 3 drawings"), so the child sets it
      contents: [{ kind: "block", type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 2 } } } } }],
    },
  ],
};

/** Lesson 1's code step, the child's FIRST BlockLab: sequence only, so the palette has the Start hat and the yard's two
 *  blocks and NO repeat block. */
export const TOOLBOX_YARD_L1 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🧺 Yard", colour: "#4EA1FF", contents: [{ kind: "block", type: "yard_ask" }, { kind: "block", type: "yard_put" }] },
  ],
};

/** Lesson 4: the Lesson 3 program plus the event and the pocket. */
export const TOOLBOX_YARD_L4 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }, { kind: "block", type: "yard_when_fooled" }] },
    { kind: "category", name: "🧺 Yard", colour: "#4EA1FF", contents: [{ kind: "block", type: "yard_ask" }, { kind: "block", type: "yard_put" }, { kind: "block", type: "yard_keep" }] },
    {
      kind: "category", name: "🔁 Loops", colour: "#0FBD8C",
      contents: [{ kind: "block", type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 2 } } } } }],
    },
  ],
};

/** Lesson 5: test, Teach, test again (the same test block twice: the order is the lesson). */
export const TOOLBOX_YARD_L5 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🧪 Test", colour: "#4EA1FF", contents: [{ kind: "block", type: "yard_test_all" }, { kind: "block", type: "yard_teach" }] },
  ],
};

/** Lesson 6: the Lesson 3 program plus the tally (⚡ Start, 🔁 Loops, 🧺 Yard (ask, put), 📊 Tally). */
export const TOOLBOX_YARD_L6 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    {
      kind: "category", name: "🔁 Loops", colour: "#0FBD8C",
      contents: [{ kind: "block", type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 2 } } } } }],
    },
    { kind: "category", name: "🧺 Yard", colour: "#4EA1FF", contents: [{ kind: "block", type: "yard_ask" }, { kind: "block", type: "yard_put" }] },
    { kind: "category", name: "📊 Tally", colour: "#17A58E", contents: [{ kind: "block", type: "yard_tally" }] },
  ],
};

const TOOLBOXES_BY_NAME: Record<string, { kind: string; contents: unknown[] }> = {
  "world-l7": TOOLBOX_WORLD,
  "yard-l4": TOOLBOX_YARD_L4,
  "yard-l5": TOOLBOX_YARD_L5,
  "yard-l6": TOOLBOX_YARD_L6,
  "yard-l1": TOOLBOX_YARD_L1,
  "yard-l3": TOOLBOX_YARD_L3,
  "archery-1": TOOLBOX_ARCHERY_1,
  "archery-2": TOOLBOX_ARCHERY_2,
  "archery-events": TOOLBOX_ARCHERY_EVENTS,
  "archery-3": TOOLBOX_ARCHERY_3,
  "archery-4": TOOLBOX_ARCHERY_4,
  "archery-5": TOOLBOX_ARCHERY_5,
  "archery-random": TOOLBOX_ARCHERY_RANDOM,
  "archery-debug": TOOLBOX_ARCHERY_DEBUG,
  "shootout-1": TOOLBOX_SHOOTOUT_1,
  "shootout-2": TOOLBOX_SHOOTOUT_2,
  "shootout-3": TOOLBOX_SHOOTOUT_3,
  "shootout-4": TOOLBOX_SHOOTOUT_4,
  "shootout-5": TOOLBOX_SHOOTOUT_5,
  "shootout-9": TOOLBOX_SHOOTOUT_9,
  "shootout-10": TOOLBOX_SHOOTOUT_10,
  "shootout-kit": TOOLBOX_SHOOTOUT_KIT,
  "robot-home": TOOLBOX_ROBOT_HOME,
  "robot-home-moves": TOOLBOX_ROBOT_HOME_MOVES,
  "robot-home-jump": TOOLBOX_ROBOT_HOME_JUMP,
  "robot-home-loops": TOOLBOX_ROBOT_HOME_LOOPS,
  "robot-home-loops-jr": TOOLBOX_ROBOT_HOME_LOOPS_JR,
  "robot-home-vars": TOOLBOX_ROBOT_HOME_VARS,
  "robot-home-stealth": TOOLBOX_ROBOT_HOME_STEALTH,
  "robot-home-weave": TOOLBOX_ROBOT_HOME_WEAVE,
  "robot-home-events": TOOLBOX_ROBOT_HOME_EVENTS,
  "robot-home-dodge": TOOLBOX_ROBOT_HOME_DODGE,
  "robot-home-artist": TOOLBOX_ROBOT_HOME_ARTIST,
  "robot-home-combine": TOOLBOX_ROBOT_HOME_COMBINE,
  "climb-loops": TOOLBOX_CLIMB_LOOPS,
  "robo-big-day-out": TOOLBOX_ROBO_BIG_DAY_OUT,
  "generic": TOOLBOX,
};

/** Pick the toolbox for a given project. A lesson's declared `toolbox` name
 *  wins (data-driven); otherwise fall back to the legacy id mapping so Robo
 *  stays byte-for-byte unchanged. The default toolbox covers the rest. */
export function toolboxForProject(projectId: string, toolboxName?: string) {
  if (toolboxName && TOOLBOXES_BY_NAME[toolboxName]) return TOOLBOXES_BY_NAME[toolboxName];
  if (isRoboProject(projectId)) return TOOLBOX_ROBO_BIG_DAY_OUT;
  return TOOLBOX;
}

/**
 * Robo palette UNLOCK model.
 *
 * The kid sees ALL categories at all times (so they can see what's coming),
 * but categories LOCK until the step that introduces them. Once a category
 * unlocks it stays unlocked, we gray + disable the locked ones via the DOM
 * (AppLabPanel) rather than trimming the toolbox, so the rail never reshuffles.
 *
 * Order of the Robo steps + which category each unlocks:
 */
export const ROBO_STEP_ORDER = [
  "wake-up",
  "front-door",
  "save-whiskers",
  "park-pain",
  "beeps-spring",       // 🔁 Loops unlock here
  "sparkys-cave",
  "sparkys-flashlight", // 🚦 Decisions unlock here
  "paint-rocket",       // 🎨 Workshop unlocks here
  "save-glimmer",
  "launch",
  "big-party",
  "wrap",
];

/** Category label (exact `name` in the toolbox) → the step id that unlocks it. */
const ROBO_CATEGORY_UNLOCK_STEP: Record<string, string> = {
  "⚡ Start": "wake-up",
  "🏃 Move": "wake-up",
  "🔁 Loops": "beeps-spring",
  "🚦 Decisions": "sparkys-flashlight",
  "🎨 Workshop": "paint-rocket",
};

/**
 * Given the current step + the set of completed steps, return the category
 * labels that are still LOCKED. A category is unlocked once the kid has
 * REACHED the step that introduces it (current step or any completed step
 * further along, so it stays unlocked when navigating back).
 */
export function roboLockedCategoryLabels(
  currentTaskId: string | undefined,
  completedTaskIds: string[] = [],
): string[] {
  const idx = (id: string | undefined) =>
    id ? ROBO_STEP_ORDER.indexOf(id) : -1;
  const reached = Math.max(
    idx(currentTaskId),
    ...completedTaskIds.map(idx),
    0,
  );
  return Object.entries(ROBO_CATEGORY_UNLOCK_STEP)
    .filter(([, stepId]) => idx(stepId) > reached)
    .map(([label]) => label);
}
