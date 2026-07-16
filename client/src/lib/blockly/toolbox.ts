/**
 * Toolbox config (block palette) for the ClassLab App Lab.
 *
 * Two halves:
 *   1. Custom ClassLab categories (the ones authored in `blocks.ts`)
 *   2. Blockly's standard library (Logic, Loops, Math, Variables, Text,
 *      Functions) — imported via opcode references; we don't redefine those.
 *
 * Why kid-friendly emoji + colors per category: K-2 kids can't read category
 * names like "Operators." They CAN read 🎬 "Looks" + the color → they
 * recognize "the pink one is for sounds."
 */

// PARKED: this is the magic-pet-era generic toolbox. It remains the
// fallback for unlisted projects (toolboxForProject), but no catalog
// project uses it today — Robo uses TOOLBOX_ROBO_BIG_DAY_OUT below.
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
    // ── Blockly's standard library — comes free, kids get loops/math/etc. ──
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
 * Robot Home toolbox — Sprout-tier (UKG / G1 / G2).
 *
 * Deliberately tiny. Just Events (the green-flag hat) + Move (4 cardinal-
 * direction blocks). No loops, no AI, no math, no variables. Adding a
 * single block category before a kid is ready to use it is decision
 * paralysis — the palette gates the lesson, not the other way around.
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
 * TOOLBOX_ROBOT_HOME (which adds Call). Keep TOOLBOX_ROBOT_HOME untouched — 5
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
 * Robo's Big Day Out toolbox — Robot Home's Start + Move primitives PLUS
 * a 🔁 Loops category (Blockly's stdlib `controls_repeat_ext`). The loops
 * category unlocks the canonical CS aha moment ("I typed 6 blocks; this
 * one block does the same thing"). Same simple palette feel — just three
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
 * Robot Home + Loops toolbox — Sprout-tier with the 🔁 Loops category unlocked.
 * Used by the climb lesson (Counter Cliffs), where stacking many Move-up blocks
 * is the felt problem and `repeat` is the reveal. Identical to Robot Home plus
 * Blockly's stdlib `controls_repeat_ext`; deliberately NO Decisions/AI/math —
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

/**
 * Variables toolbox (L6 "Crumbs for the Road") — Start / Move / Loops PLUS a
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
 * Climb toolbox — for the SkyStage cliff climb, with the blocks a student has
 * EARNED by Lesson 3 that apply to a vertical climb: ⬆️ Move up, ⤴️ Jump over
 * (learned in L1 — now used to clear ledge GAPS), and 🔁 Loops. Horizontal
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
 * Sneak / Stealth toolbox — L5 "Sneak Past the Cat" (conditionals). Everything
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
 * Sneak WEAVE toolbox — the L5 finale ("Free Pib!") and its warm-up. Same
 * stealth palette, but Move gains ⬆️ move up so the sneak becomes a 2-D
 * staircase: `keep going [ if cat looking → hold still, else → move right, move
 * up ]`. No creaky board / jump here — the hazard is purely the watching cat,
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
 * Toy Room / Events toolbox — L4 "The Toy Room" (events). Two hats: 🟢 when
 * green flag (Tiny's walk) and 👆 when toy tapped (the reactive rule), plus
 * Move, 🔁 Loops, and the 🔔 make-a-noise action. This is the palette that
 * makes "when the toy is tapped, make a noise" expressible — the wiring that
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
 * Artist toolbox — L3 "draw with a loop" (TurtleStage). Start + the two pen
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
 * Dodge toolbox — L4 "Dodge the Drips" (events, SinkStage). 🟢 when-flag (the
 * walk) + 💧 when-a-drip / 🪥 when-clutter (the dodge rules) + Move + 🔁 Loops
 * + 🤸 hop-aside / jump. Makes "when a drip → hop aside" expressible — the world
 * fires each hazard and the rule reacts on its own (no tapping, no timing).
 */
export const TOOLBOX_ROBOT_HOME_DODGE = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🏃 Move", colour: "#4EA1FF", contents: [{ kind: "block", type: "tiny_step" }] },
    {
      // World-triggered event hats — the sink fires these; the kid's rule reacts.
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

/**
 * Football toolbox 1 — the G3-5 "pitch" stage, Bronze slice. ⚡ Start (the
 * green-flag hat) + ⚽ Score (the two football verbs, each with a math_number
 * shadow) + 🔁 Loops (bounded `controls_repeat_ext` — the loop is how a kid
 * scores three goals with one rule, exactly the Tiny-L3 loops reveal). No AI /
 * math / variables categories yet: the palette gates the slice to Events +
 * the score VARIABLE + Loops.
 */
export const TOOLBOX_FOOTBALL_1 = {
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
      name: "⚽ Score",
      colour: "#f59f00",
      contents: [
        {
          kind: "block",
          type: "football_set_score",
          inputs: { NUM: { shadow: { type: "math_number", fields: { NUM: 0 } } } },
        },
        {
          kind: "block",
          type: "football_change_score",
          inputs: { NUM: { shadow: { type: "math_number", fields: { NUM: 1 } } } },
        },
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
          inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 3 } } } },
        },
      ],
    },
  ],
};

/**
 * Football toolbox 2 — the CONDITIONAL step ("win the match"). Everything in
 * football-1 PLUS the ⚽ score + ⚽ goals-to-win REPORTERS + 🏆 win, and a 🧩 Decide
 * category (`if … then`, `compare`). This is the palette that makes
 * `if (⚽ score ≥ ⚽ goals to win) → 🏆 win` expressible — the kid scores goal by
 * goal, READS the gaffer's (hidden, per-match) call, and writes the rule that
 * closes out the match on the right goal. The compare's right side is left EMPTY
 * (no numeric shadow) on purpose, AND the reporters' bespoke "GoalCount" output
 * type (see blocks-football.ts) makes the empty side type-ENFORCED, not just a
 * convention: a hardcoded math_number is a "Number" and won't connect opposite
 * ⚽ score, and neither reporter can feed the "Number"-typed repeat loop count —
 * so the loop-count cheat is unbuildable and the ONLY win is the guarded compare.
 */
export const TOOLBOX_FOOTBALL_2 = {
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
      name: "⚽ Score",
      colour: "#f59f00",
      contents: [
        { kind: "block", type: "football_set_score", inputs: { NUM: { shadow: { type: "math_number", fields: { NUM: 0 } } } } },
        { kind: "block", type: "football_change_score", inputs: { NUM: { shadow: { type: "math_number", fields: { NUM: 1 } } } } },
        { kind: "block", type: "football_score" },
        { kind: "block", type: "football_goals_to_win" },
        { kind: "block", type: "football_win" },
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      contents: [
        { kind: "block", type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 8 } } } } },
      ],
    },
    {
      kind: "category",
      name: "🧩 Decide",
      colour: "#4C97FF",
      contents: [
        { kind: "block", type: "controls_if" },
        {
          kind: "block",
          type: "logic_compare",
          fields: { OP: "GTE" },
        },
      ],
    },
  ],
};

/**
 * Football toolbox 3 — the OPERATOR step ("signature move"). Same blocks as
 * football-2 (score verbs + reporters + 🏆 win + the 🧩 Decide compare/if). The
 * forced concept is the comparison OPERATOR (≥): the kid reads the gaffer's
 * (hidden, per-match) call and composes their own `if (⚽ score ≥ ⚽ goals to win)
 * → 🏆 win`. The compare's right side is empty on purpose and the reporters'
 * "GoalCount" type makes ⚽ goals to win the ONLY thing that fits opposite ⚽ score
 * (a hardcoded number won't connect) — so the operator can't be hardcoded away.
 *
 * NO 🧮 Math category: with the reporters typed "GoalCount" (not "Number"),
 * math_number / math_arithmetic can neither feed the score-vs-target compare nor
 * usefully drive the win, so a Math palette here would only offer dead,
 * unconnectable blocks. The taught operator is the comparison, which lives in
 * 🧩 Decide — so football-3 is football-2's blocks over a harder hidden pool.
 */
export const TOOLBOX_FOOTBALL_3 = {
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
      name: "⚽ Score",
      colour: "#f59f00",
      contents: [
        { kind: "block", type: "football_set_score", inputs: { NUM: { shadow: { type: "math_number", fields: { NUM: 0 } } } } },
        { kind: "block", type: "football_change_score", inputs: { NUM: { shadow: { type: "math_number", fields: { NUM: 1 } } } } },
        { kind: "block", type: "football_score" },
        { kind: "block", type: "football_goals_to_win" },
        { kind: "block", type: "football_win" },
      ],
    },
    {
      kind: "category",
      name: "🔁 Loops",
      colour: "#0FBD8C",
      contents: [
        { kind: "block", type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 9 } } } } },
      ],
    },
    {
      kind: "category",
      name: "🧩 Decide",
      colour: "#4C97FF",
      contents: [
        { kind: "block", type: "controls_if" },
        {
          kind: "block",
          type: "logic_compare",
          fields: { OP: "GTE" },
        },
      ],
    },
  ],
};

/** True for any variant of the Robo's Big Day Out project (v1, v2, …).
 *  All Robo-specific behavior — toolbox, seed, category locking, the
 *  story onboarding overlay — keys off this so experiment clones behave
 *  identically without sprinkling id lists across the codebase. */
export function isRoboProject(projectId: string): boolean {
  return projectId.startsWith("robo-big-day-out");
}

/** Named toolboxes a lesson can request via its `toolbox` JSON field — so a new
 *  project picks its palette from DATA instead of needing a hardcoded id branch
 *  here. Add a key, reference it from the lesson; no code change per project. */
/**
 * Combine toolbox — L8 "The Great Stairs" + L9 "The Last Stretch" (synthesis).
 * The UNION of every power a child has earned by L7: Move (4 dirs) + Wait,
 * Repeat-N + Keep going, the 🍞 Crumbs variable, and Decisions (sense the owl +
 * if/else). No new block, no functions, the child chooses which tools to snap
 * for each stretch. Event/block set is expandable per-lesson if a puzzle needs more.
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
        { kind: "block", type: "sensor_cat_looking" }, // re-skinned as the garden owl
        { kind: "block", type: "controls_if", extraState: { hasElse: true } },
      ],
    },
  ],
};

// ── "World Cup: Penalty Shootout" (variables, G3-5) — progressive reveal, one
// new block per playable step; byte-pattern-identical to the football toolboxes.
// ⚡ Start (green-flag hat) + 🎯 Shoot (the aim/power verbs) + 🔁 Loops.

/** Shootout 1 (L1 · first-firm-shot) — SET a number. 💪 set power + ⚽ shoot!.
 *  Aim is L2's reveal, so no set_aim yet. */
export const TOOLBOX_SHOOTOUT_1 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    {
      kind: "category",
      name: "🎯 Shoot",
      colour: "#2f9e44",
      contents: [
        { kind: "block", type: "shootout_set_power", fields: { POWER: "3" } },
        { kind: "block", type: "shootout_shoot" },
      ],
    },
    { kind: "category", name: "🔁 Loops", colour: "#0FBD8C", contents: [{ kind: "block", type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 3 } } } } }] },
  ],
};

/** Shootout 2 (L2 · place-it-past-the-keeper) — SET an enum. Adds 🎯 set aim
 *  (the choice box) ahead of set power. */
export const TOOLBOX_SHOOTOUT_2 = {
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
    { kind: "category", name: "🔁 Loops", colour: "#0FBD8C", contents: [{ kind: "block", type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 3 } } } } }] },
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

// ── Penalty Shootout Act 2 "The Knockouts" (P2, events). The kid REGISTERS
// handlers the referee fires each round (no bare shoot-under-flag win path). No
// 🔁 Loops — the driver (⚽ take your penalties) loops the rounds. Blocks are
// inlined (not shared consts) so the static toolbox-check can grep each palette. ──

/** Shootout 5 (L5 · when-the-whistle-blows) — the world fires your handler. */
export const TOOLBOX_SHOOTOUT_5 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🕭 Match", colour: "#4EA1FF", contents: [{ kind: "block", type: "shootout_play" }, { kind: "block", type: "event_when_whistle" }] },
    { kind: "category", name: "🎯 Shoot", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_set_power", fields: { POWER: "3" } }, { kind: "block", type: "shootout_shoot" }] },
  ],
};

/** Shootout 6 (L6 · sell-the-dummy) — adds 👀 feint (the reader keeper reads it). */
export const TOOLBOX_SHOOTOUT_6 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🕭 Match", colour: "#4EA1FF", contents: [{ kind: "block", type: "shootout_play" }, { kind: "block", type: "event_when_whistle" }] },
    { kind: "category", name: "🎯 Shoot", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_feint" }, { kind: "block", type: "shootout_set_power", fields: { POWER: "3" } }, { kind: "block", type: "shootout_shoot" }] },
  ],
};

/** Shootout 7 (L7 · the-give-and-go) — adds 📨 Team talk (broadcast + receive). */
export const TOOLBOX_SHOOTOUT_7 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🕭 Match", colour: "#4EA1FF", contents: [{ kind: "block", type: "shootout_play" }, { kind: "block", type: "event_when_whistle" }] },
    { kind: "category", name: "📨 Team talk", colour: "#FFAB19", contents: [{ kind: "block", type: "shootout_broadcast" }, { kind: "block", type: "event_when_receive" }] },
    { kind: "category", name: "🎯 Shoot", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_set_power", fields: { POWER: "3" } }, { kind: "block", type: "shootout_shoot" }] },
  ],
};

/** Shootout 8 (L8 · the-final) — the give-and-go across a best-of-5. Same palette
 *  as shootout-7 (open goal, no feint); the kid fills the pre-wired skeleton. */
export const TOOLBOX_SHOOTOUT_8 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🕭 Match", colour: "#4EA1FF", contents: [{ kind: "block", type: "shootout_play" }, { kind: "block", type: "event_when_whistle" }] },
    { kind: "category", name: "📨 Team talk", colour: "#FFAB19", contents: [{ kind: "block", type: "shootout_broadcast" }, { kind: "block", type: "event_when_receive" }] },
    { kind: "category", name: "🎯 Shoot", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_set_power", fields: { POWER: "3" } }, { kind: "block", type: "shootout_shoot" }] },
  ],
};

// ── Act 3 "The Mind-Reader" (read-and-react conditionals). Adds the first 🧩
// Decide category: the keeper sensor + an if/else. NO reporters / logic_compare
// (single-oracle: the only per-round-varying input must be the keeper sensor). ──

/** Shootout 9 (L9 · read-the-keeper) — read the mirror keeper + a conditional. */
export const TOOLBOX_SHOOTOUT_9 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🕭 Match", colour: "#4EA1FF", contents: [{ kind: "block", type: "shootout_play" }, { kind: "block", type: "event_when_whistle" }] },
    { kind: "category", name: "🧩 Decide", colour: "#FF6680", contents: [{ kind: "block", type: "shootout_keeper_diving" }, { kind: "block", type: "controls_if", extraState: { hasElse: true } }] },
    { kind: "category", name: "🎯 Shoot", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_set_aim" }, { kind: "block", type: "shootout_set_power", fields: { POWER: "3" } }, { kind: "block", type: "shootout_shoot" }] },
  ],
};

/** Shootout 10 (L10 · the-decider) — read-and-react in a best-of-5. Same palette. */
export const TOOLBOX_SHOOTOUT_10 = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🕭 Match", colour: "#4EA1FF", contents: [{ kind: "block", type: "shootout_play" }, { kind: "block", type: "event_when_whistle" }] },
    { kind: "category", name: "🧩 Decide", colour: "#FF6680", contents: [{ kind: "block", type: "shootout_keeper_diving" }, { kind: "block", type: "controls_if", extraState: { hasElse: true } }] },
    { kind: "category", name: "🎯 Shoot", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_set_aim" }, { kind: "block", type: "shootout_set_power", fields: { POWER: "3" } }, { kind: "block", type: "shootout_shoot" }] },
  ],
};

/** Shootout MARKER (the moving-defender read) — a defender who MIRRORS your last
 *  aim patrols the box; the 🛡️ sensor + if/else is the only way past (a constant
 *  aim is always blocked). The defender twin of the mirror-keeper palette. */
export const TOOLBOX_SHOOTOUT_MARKER = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "🕭 Match", colour: "#4EA1FF", contents: [{ kind: "block", type: "shootout_play" }, { kind: "block", type: "event_when_whistle" }] },
    { kind: "category", name: "🧩 Decide", colour: "#FF6680", contents: [{ kind: "block", type: "shootout_defender_blocking" }, { kind: "block", type: "controls_if", extraState: { hasElse: true } }] },
    { kind: "category", name: "🎯 Shoot", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_set_aim" }, { kind: "block", type: "shootout_set_power", fields: { POWER: "3" } }, { kind: "block", type: "shootout_shoot" }] },
  ],
};

/** Shootout FINAL (the compare step) — the child READS the two score variables
 *  and COMPARES them to lift the cup: `if my score > rival score → 🏆 lift`.
 *  This is where the GoalCount reporters finally surface (they're typed so they
 *  can ONLY feed logic_compare — never a loop count or power input) and where
 *  Operators become distinct. No shoot verbs: the shootout is already over. */
export const TOOLBOX_SHOOTOUT_FINAL = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "⚡ Start", colour: "#FFAB19", contents: [{ kind: "block", type: "event_when_flag_clicked" }] },
    { kind: "category", name: "📦 Scores", colour: "#FF8C1A", contents: [{ kind: "block", type: "shootout_my_score" }, { kind: "block", type: "shootout_rival_score" }] },
    { kind: "category", name: "🧩 Decide", colour: "#FF6680", contents: [{ kind: "block", type: "logic_compare" }, { kind: "block", type: "controls_if" }] },
    { kind: "category", name: "🏆 Win", colour: "#2f9e44", contents: [{ kind: "block", type: "shootout_lift_cup" }] },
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

const TOOLBOXES_BY_NAME: Record<string, { kind: string; contents: unknown[] }> = {
  "robot-home": TOOLBOX_ROBOT_HOME,
  "robot-home-moves": TOOLBOX_ROBOT_HOME_MOVES,
  "robot-home-jump": TOOLBOX_ROBOT_HOME_JUMP,
  "robot-home-loops": TOOLBOX_ROBOT_HOME_LOOPS,
  "robot-home-vars": TOOLBOX_ROBOT_HOME_VARS,
  "robot-home-stealth": TOOLBOX_ROBOT_HOME_STEALTH,
  "robot-home-weave": TOOLBOX_ROBOT_HOME_WEAVE,
  "robot-home-events": TOOLBOX_ROBOT_HOME_EVENTS,
  "robot-home-dodge": TOOLBOX_ROBOT_HOME_DODGE,
  "robot-home-artist": TOOLBOX_ROBOT_HOME_ARTIST,
  "robot-home-combine": TOOLBOX_ROBOT_HOME_COMBINE,
  "climb-loops": TOOLBOX_CLIMB_LOOPS,
  "robo-big-day-out": TOOLBOX_ROBO_BIG_DAY_OUT,
  "football-1": TOOLBOX_FOOTBALL_1,
  "football-2": TOOLBOX_FOOTBALL_2,
  "football-3": TOOLBOX_FOOTBALL_3,
  "shootout-1": TOOLBOX_SHOOTOUT_1,
  "shootout-2": TOOLBOX_SHOOTOUT_2,
  "shootout-3": TOOLBOX_SHOOTOUT_3,
  "shootout-4": TOOLBOX_SHOOTOUT_4,
  "shootout-5": TOOLBOX_SHOOTOUT_5,
  "shootout-6": TOOLBOX_SHOOTOUT_6,
  "shootout-7": TOOLBOX_SHOOTOUT_7,
  "shootout-8": TOOLBOX_SHOOTOUT_8,
  "shootout-9": TOOLBOX_SHOOTOUT_9,
  "shootout-10": TOOLBOX_SHOOTOUT_10,
  "shootout-marker": TOOLBOX_SHOOTOUT_MARKER,
  "shootout-final": TOOLBOX_SHOOTOUT_FINAL,
  "shootout-kit": TOOLBOX_SHOOTOUT_KIT,
  "generic": TOOLBOX,
};

/** Pick the toolbox for a given project. A lesson's declared `toolbox` name
 *  wins (data-driven); otherwise fall back to the legacy id mapping so Robo /
 *  robot-home stay byte-for-byte unchanged. Magic-Pet toolbox is the default. */
export function toolboxForProject(projectId: string, toolboxName?: string) {
  if (toolboxName && TOOLBOXES_BY_NAME[toolboxName]) return TOOLBOXES_BY_NAME[toolboxName];
  if (projectId === "robot-home") return TOOLBOX_ROBOT_HOME;
  if (isRoboProject(projectId)) return TOOLBOX_ROBO_BIG_DAY_OUT;
  return TOOLBOX;
}

/**
 * Robo palette UNLOCK model.
 *
 * The kid sees ALL categories at all times (so they can see what's coming),
 * but categories LOCK until the step that introduces them. Once a category
 * unlocks it stays unlocked — we gray + disable the locked ones via the DOM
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
 * further along — so it stays unlocked when navigating back).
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
