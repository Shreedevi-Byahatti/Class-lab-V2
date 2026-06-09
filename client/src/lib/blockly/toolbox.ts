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
      ],
    },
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
                fields: { TEXT: "a tiger with sunglasses" },
              },
            },
          },
        },
      ],
    },
  ],
};

/** Pick the toolbox for a given project. Defaults to the Magic-Pet toolbox
 *  for any project we haven't explicitly mapped. */
export function toolboxForProject(projectId: string) {
  if (projectId === "robot-home") return TOOLBOX_ROBOT_HOME;
  if (projectId === "robo-big-day-out") return TOOLBOX_ROBO_BIG_DAY_OUT;
  return TOOLBOX;
}

/**
 * Robo toolbox PROGRESSION — returns a trimmed slice of the full Robo
 * toolbox based on which step the kid is on. Categories only appear when
 * the step actually uses them. Removes the "I see Workshop blocks on
 * step 1 — am I supposed to use those?" decision paralysis.
 *
 * Step gating (matches the Robo curriculum):
 *   1-3   → Start + Move
 *   4-5   → Start + Move + Loops
 *   6-8   → Start + Move + Loops + Decisions
 *   9     → Start + Move + Loops + Decisions + Workshop  (AI paint step)
 *   10    → Start + Move + Loops                          (cockpit — needs ⬆️/⬇️ + loop)
 *   11-12 → Start + Move + Loops + Decisions             (big-party uses everything they've learned)
 */
export function toolboxForRoboStep(stepId: string | undefined) {
  const full = TOOLBOX_ROBO_BIG_DAY_OUT.contents;
  // Convenience lookup of categories by emoji prefix in the name. Avoids
  // duplicating the category definitions here — they live above as the
  // single source of truth.
  const cat = (prefix: string) =>
    full.find((c) => "name" in c && typeof c.name === "string" && c.name.startsWith(prefix));
  const start = cat("⚡");
  const move = cat("🏃");
  const loops = cat("🔁");
  const decisions = cat("🚦");
  const workshop = cat("🎨");
  const pick = (cs: (typeof full[number] | undefined)[]) =>
    ({ kind: "categoryToolbox", contents: cs.filter(Boolean) as typeof full });

  switch (stepId) {
    case "wake-up":
    case "front-door":
    case "save-whiskers":
    case "park-pain":
      return pick([start, move]);
    case "beeps-spring":
      return pick([start, move, loops]);
    case "sparkys-cave":
      return pick([start, move, loops]);
    case "sparkys-flashlight":
    case "save-glimmer":
      return pick([start, move, loops, decisions]);
    case "paint-rocket":
      // AI workshop step — kid only needs Start + Workshop. Hiding Move/
      // Loops/Decisions keeps the focus on prompting.
      return pick([start, workshop]);
    case "launch":
      // Cockpit step — kid needs ⬆️ / ⬇️ + a loop. Decisions would be
      // out of place here.
      return pick([start, move, loops]);
    case "big-party":
      return pick([start, move, loops, decisions]);
    default:
      // Wrap step + any unknown id → full toolbox so a kid revisiting
      // gets the complete palette.
      return TOOLBOX_ROBO_BIG_DAY_OUT;
  }
}
