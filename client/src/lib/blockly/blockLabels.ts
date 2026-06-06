/**
 * Human-friendly labels for each block type, shown in the AppLab sidebar
 * accordion. The label is what the kid sees on the colored pill they
 * click to add a block to the workspace.
 *
 * Kept here (not derived from Blockly's block definitions) because:
 *  - Pre-readers benefit from emoji prefixes
 *  - The block definitions in blocks.ts use `appendField` strings that
 *    don't always map cleanly to a one-line accordion label
 *  - We want consistent visual rhythm across the category — every label
 *    starts with an emoji + 1-3 word noun phrase
 */
export const BLOCK_LABELS: Record<string, string> = {
  // ⚡ Events
  event_when_flag_clicked:       "🟢  when green flag clicked",
  event_when_character_tapped:   "👆  when character tapped",

  // 🎬 Looks
  looks_say_for_seconds:         '💬  say "Hello!" for 2 sec',
  looks_show_character:          "👀  show character",
  looks_hide_character:          "🙈  hide character",
  looks_set_background:          "🖼️  set background",

  // 🔊 Sound
  sound_speak:                   "🔊  speak text",

  // 🤖 AI
  ai_ask_concy_text:             "🤖  ask Concy a question",
  ai_ask_math_problem:           "🧮  ask Concy for math problem",
  ai_generate_sticker:           "🎨  generate sticker",

  // 🎮 Game
  gameui_show_answer_buttons:    "🎮  show answer buttons",
  gameui_win_prize:              "🏆  if score reaches target → WIN",

  // 📁 ClassLab
  classlab_use_asset:            "📁  use my asset",
  classlab_mark_task_done:       "✅  mark task done",

  // 🧮 Math (Blockly standard)
  math_number:                   "🔢  number",
  math_arithmetic:               "➕  add / subtract / × / ÷",
  math_round:                    "🔄  round",
  math_random_int:               "🎲  random number",
  math_modulo:                   "÷   remainder",

  // 🚦 Decisions
  controls_if:                   "❓  if … then …",
  logic_compare:                 "=   compare two things",
  logic_operation:               "&   and / or",
  logic_negate:                  "!   not",
  logic_boolean:                 "✓   true / false",

  // 🔁 Loops
  controls_repeat_ext:           "🔁  repeat N times",
  controls_whileUntil:           "🔁  repeat while / until",
  controls_for:                  "🔁  count from … to …",

  // 🔤 Text
  text:                          '"   text "Hello"',
  text_join:                     "+   join text",
  text_length:                   "📏  length of text",
};

/** Fallback for any block type without an explicit label. */
export function labelForBlock(type: string): string {
  return BLOCK_LABELS[type] ?? type.replace(/_/g, " ");
}
