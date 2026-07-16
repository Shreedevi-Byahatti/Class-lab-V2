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
  event_when_toy_tapped:         "👆  when toy tapped",
  toy_noise:                     "🔔  make a noise",
  event_when_tapped:             "👆  when tapped",
  tiny_dodge:                    "🤸  hop aside",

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
  sensor_cat_looking:            "👀  cat is looking",
  tiny_wait:                     "🙈  hold still",

  // 🔁 Loops
  controls_repeat_ext:           "🔁  repeat N times",
  controls_whileUntil:           "🔁  repeat while / until",
  controls_for:                  "🔁  count from … to …",

  // 🔤 Text
  text:                          '"   text "Hello"',
  text_join:                     "+   join text",
  text_length:                   "📏  length of text",

  // ⚽ Football (pitch stage)
  football_set_score:            "⚽  set score to 0",
  football_change_score:         "⚽  change score by 1",
  football_score:                "⚽  score",
  football_win:                  "🏆  win the match",
  // ⚽ Penalty Shootout (shootout stage) — P1 variables + P2 events
  shootout_set_aim:              "🎯  set aim to left",
  shootout_set_power:            "💪  set power to 3",
  shootout_change_power:         "💪  change power by 1",
  shootout_shoot:                "⚽  shoot!",
  shootout_play:                 "⚽  take your penalties",
  shootout_feint:                "👀  sell the dummy",
  shootout_broadcast:            "📣  pass to your winger!",
  event_when_whistle:            "🕭  when the whistle blows",
  event_when_receive:            "📨  when I get the pass",
  event_when_saved:              "🧤  when the keeper saves",
  event_when_goal:               "⚽  when I score",
  shootout_keeper_diving:        "🧤  is the keeper on the left?",
  shootout_defender_blocking:    "🛡️  is a defender on the left?",
  // The compare-Final (read + compare two score variables → claim the cup)
  shootout_my_score:             "⚽  my score",
  shootout_rival_score:          "🧤  rival score",
  shootout_lift_cup:             "🏆  lift the cup!",
};

/** Fallback for any block type without an explicit label. */
export function labelForBlock(type: string): string {
  return BLOCK_LABELS[type] ?? type.replace(/_/g, " ");
}
