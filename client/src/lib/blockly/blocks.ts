/**
 * Custom Blockly block definitions for the ClassLab App Lab.
 *
 * Design notes:
 * - Standard categories (Logic, Loops, Math, Variables, Text, Functions) come
 *   from Blockly's stdlib, imported in the AppLabPanel's setup, NOT redefined
 *   here. We only define ClassLab-specific blocks: events, looks, sound, AI,
 *   game UI, ecosystem.
 * - Each block has:
 *     1. A visual definition (registered on `Blockly.Blocks[opcode]`)
 *     2. A JS code generator (registered on
 *        `javascriptGenerator.forBlock[opcode]`) that returns the runtime call
 *        the Worker should execute. Calls go through a `rt.*` global that's
 *        injected into the Worker by `worker-runtime.js`.
 * - All "do something visible" blocks (`speak`, `character_says`, `show
 *   answer buttons`, AI calls) emit `await rt.xxx(...)` because they need
 *   to round-trip a message to the main thread.
 *
 * Categories (color):
 * - Events  (#FFAB19), yellow
 * - Looks   (#9966FF), purple
 * - Sound   (#CF63CF), pink
 * - AI      (#0FBD8C), green
 * - Game UI (#FF6680), coral
 * - ClassLab (#5CB1D6), blue
 */

import * as Blockly from "blockly/core";
import { javascriptGenerator, Order } from "blockly/javascript";

/** Default sprite picker option, replaced at runtime by the picked pet. */
export const SPRITES = [
  ["my pet", "MY_PET"],
  ["nothing", "NONE"],
] as [string, string][];

/** Math problem difficulty levels for the math-problem AI block. */
export const MATH_LEVELS = [
  ["easy", "easy"],
  ["medium", "medium"],
  ["hard", "hard"],
] as [string, string][];

/** AI text-prompt suggestions for the "ask Concy" block. */
export const ASK_CONCY_PRESETS = [
  ["a joke", "a short kid-friendly joke"],
  ["a hello", "a friendly hello in one sentence"],
  ["a fun fact", "a fun fact a child would love, one sentence"],
  ["a riddle", "a kid-friendly riddle, one sentence, no answer"],
] as [string, string][];

const COLOR = {
  events: "#FFAB19",
  looks: "#9966FF",
  sound: "#CF63CF",
  ai: "#0FBD8C",
  gameUI: "#FF6680",
  classlab: "#5CB1D6",
} as const;

/* ─────────────────────────────────────────────────────────────────────────────
 * EVENTS
 * ─────────────────────────────────────────────────────────────────────────── */

Blockly.Blocks["event_when_flag_clicked"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🟢  when green flag clicked");
    this.setNextStatement(true, null);
    this.setColour(COLOR.events);
    this.setTooltip("Runs when you click the green flag at the top.");
  },
};
javascriptGenerator.forBlock["event_when_flag_clicked"] = function () {
  // The "hat" is just a marker; the JS that follows is the program body.
  // The Worker calls every hat-stack on green-flag run.
  return "";
};

Blockly.Blocks["event_when_character_tapped"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("👆  when pet tapped");
    this.setNextStatement(true, null);
    this.setColour(COLOR.events);
    this.setTooltip("Runs when you tap your pet on the stage.");
  },
};
javascriptGenerator.forBlock["event_when_character_tapped"] = function () {
  // Registered as a separate handler in the runtime.
  return "";
};

// L4 EVENTS, a real, wired tap hat. Unlike the legacy `_character_tapped`
// (a no-op next-stack hat kept for the Magic Pet toolbox), this is a C-shape
// whose body is captured and registered against the runtime's onTap: tapping
// the toy on the ToyRoomStage fires it. `registerTap` is injected into the
// kid-code scope by worker-runtime. This is the block that makes "when the
// toy is tapped, DO something" actually happen, the whole point of L4.
Blockly.Blocks["event_when_toy_tapped"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("👆  when toy tapped");
    this.appendStatementInput("DO");
    this.setColour(COLOR.events);
    this.setTooltip("Runs the blocks inside whenever you tap the toy on the stage.");
  },
};
javascriptGenerator.forBlock["event_when_toy_tapped"] = function (block) {
  const body = javascriptGenerator.statementToCode(block, "DO");
  // Register the body as the tap handler instead of running it inline.
  return "registerTap(async () => {\n" + body + "});\n";
};

// L4 EVENTS, the action a toy makes when tapped: a noise that lures the cat.
Blockly.Blocks["toy_noise"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🔔  make a noise");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.sound);
    this.setTooltip("The toy makes a noise, the cat runs over to look!");
  },
};
javascriptGenerator.forBlock["toy_noise"] = function () {
  return "await rt.noise();\n";
};

// L4 EVENTS, "Dodge the Drips". A generic tap hat (tap TINY to react) + the
// dodge action. Same registerTap plumbing as the toy-tap hat.
Blockly.Blocks["event_when_tapped"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("👆  when tapped");
    this.appendStatementInput("DO");
    this.setColour(COLOR.events);
    this.setTooltip("Runs the blocks inside whenever you tap Tiny on the stage.");
  },
};
javascriptGenerator.forBlock["event_when_tapped"] = function (block) {
  const body = javascriptGenerator.statementToCode(block, "DO");
  return "registerTap(async () => {\n" + body + "});\n";
};

// The dodge action, Tiny hops aside for a moment, safe from a falling drip.
Blockly.Blocks["tiny_dodge"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🤸  hop aside");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.looks);
    this.setTooltip("Tiny hops aside, dodging a drip if one is falling right now!");
  },
};
javascriptGenerator.forBlock["tiny_dodge"] = function () {
  return "await rt.dodge();\n";
};

/* ─────────────────────────────────────────────────────────────────────────────
 * L4 EVENTS v2, "The Sink-Top Dash" (world-triggered)
 * The WORLD fires the events, not the kid: Tiny auto-walks, and when he reaches a
 * hazard the stage looks up the rule the kid REGISTERED for it and plays that
 * reaction. No tapping, no timing. Each `when <hazard>` hat compiles to a
 * `registerHazard(type, action)` that runs once up-front (the flag/walk hat is
 * compiled LAST by runCode), so the stage knows which hazards are handled + how
 * before the walk starts.
 * ─────────────────────────────────────────────────────────────────────────── */

// Tiny's walk across the counter, one action under the green flag.
Blockly.Blocks["tiny_walk"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("➡️  walk");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#4EA1FF");
    this.setTooltip("Tiny walks across the sink to the door, reacting to hazards on the way.");
  },
};
javascriptGenerator.forBlock["tiny_walk"] = function () {
  return "await rt.walk();\n";
};

// One step across the counter. The kid stacks ONE per tile under the green flag,
// so the block count must match the distance to the door (a 6-tile lane needs 6
// moves). Reuses the same coordinate model as the maze `move`, each step reacts
// to whatever hazard sits on the tile it lands on, via the registered rule.
Blockly.Blocks["tiny_step"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("➡️  move");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#4EA1FF");
    this.setTooltip("Tiny takes ONE step toward the door. Stack one for every tile to reach it.");
  },
};
javascriptGenerator.forBlock["tiny_step"] = function () {
  return 'await rt.move("right");\n';
};

// The two reactions. They are MARKERS: the hazard hat reads which one sits inside
// it (to register the reaction), so their own generated code is empty.
Blockly.Blocks["tiny_hop"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🤸  hop aside");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.looks);
    this.setTooltip("Tiny hops aside, over a falling drip.");
  },
};
javascriptGenerator.forBlock["tiny_hop"] = function () { return ""; };

// L10 "Home at Last" party reskin of the hop reaction. Marker block (empty gen);
// the event hat reads any non-jump reaction as "hop" runtime (a safe cross). The
// visible label is "🤸 hop" so the palette matches every kid-facing string AND
// the Quick Check quiz in tiny-l10-capstone.json (the copy all says "hop"). The
// block type stays `tiny_dance` (its only reference is the party-music toolbox),
// kept separate so L4 is untouched.
Blockly.Blocks["tiny_dance"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🤸  hop");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.looks);
    this.setTooltip("Tiny hops to the beat when a music note plays!");
  },
};
javascriptGenerator.forBlock["tiny_dance"] = function () { return ""; };

Blockly.Blocks["tiny_jump"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("⤴️  jump over");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.looks);
    this.setTooltip("Tiny jumps over, clearing clutter in the path.");
  },
};
javascriptGenerator.forBlock["tiny_jump"] = function () { return ""; };

// Read which reaction sits inside a hazard hat (empty rule → unregistered → fail).
function hazardAction(block: Blockly.Block): "hop" | "jump" | null {
  const inner = block.getInputTargetBlock("DO");
  if (!inner) return null;
  return inner.type === "tiny_jump" ? "jump" : "hop";
}

// when 💧 a drip → <reaction>
Blockly.Blocks["event_when_drip"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("💧  when a drip");
    this.appendStatementInput("DO");
    this.setColour(COLOR.events);
    this.setTooltip("When Tiny reaches a falling drip, do this, every drip, on its own.");
  },
};
javascriptGenerator.forBlock["event_when_drip"] = function (block) {
  const a = hazardAction(block);
  return a ? `await rt.registerHazard("drip", "${a}");\n` : "";
};

// L10 "Home at Last" party reskin: when 🎵 a note plays → <reaction>. Same "drip"
// hazard runtime as event_when_drip (the sink beat renders the hazard as a music
// note via dripEmoji/asset override), party label only. Kept separate so L4 is
// untouched.
Blockly.Blocks["event_when_note"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🎵  when a note plays");
    this.appendStatementInput("DO");
    this.setColour(COLOR.events);
    this.setTooltip("When a music note plays, do this, every note, on its own.");
  },
};
javascriptGenerator.forBlock["event_when_note"] = function (block) {
  const a = hazardAction(block);
  return a ? `await rt.registerHazard("drip", "${a}");\n` : "";
};

// when 🪥 clutter → <reaction>
Blockly.Blocks["event_when_clutter"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🪥  when clutter");
    this.appendStatementInput("DO");
    this.setColour(COLOR.events);
    this.setTooltip("When Tiny reaches clutter in the path, do this, every time.");
  },
};
javascriptGenerator.forBlock["event_when_clutter"] = function (block) {
  const a = hazardAction(block);
  return a ? `await rt.registerHazard("clutter", "${a}");\n` : "";
};

// L6 VARIABLES, "Crumbs for the Road". A child-authored counter: each block
// adds 1 to the Crumbs value the stage tracks. The home door only opens once
// the value reaches the level's gateCount, so the child MUST place these, the
// variable's value is load-bearing, not decorative.
Blockly.Blocks["var_change_crumbs"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🍞  add 1 to Crumbs");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#a855f7");
    this.setTooltip("Add one to your Crumbs count. The door home opens when you have enough!");
  },
};
javascriptGenerator.forBlock["var_change_crumbs"] = function () {
  return "await rt.changeVar(1);\n";
};

// CAPSTONE Connected-Build (L10 "Home at Last"). Each block adds ONE permanent
// piece to the persistent artifact scene the CapstoneStage renders. Unlike a
// maze move (throwaway), these accumulate across steps (derived from wonTaskIds)
// and never reset between build steps, that's the whole point of the category.

// Step 1 (loop → lights): hang ONE light. The lesson forces a Repeat loop
// (`requireBlockType: ["controls_repeat_ext"]`), so the child strings the whole
// garland with `repeat N → hang a light`, not N stacked blocks.
Blockly.Blocks["capstone_string_light"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("💡  hang a light");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#f59e0b");
    this.setTooltip("Hang one light on the house. Put it in a Repeat loop to string them all up!");
  },
};
javascriptGenerator.forBlock["capstone_string_light"] = function () {
  return "await rt.stringLight();\n";
};

// Step 2 (count → cheese): add ONE cheese wedge to the table. The lesson gates
// the win on a target count (`gateCount`), so the child must actually build the
// feast up to the number, the count is load-bearing, not decorative.
Blockly.Blocks["capstone_place_cheese"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🧀  add cheese");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#eab308");
    this.setTooltip("Add one cheese wedge to the feast. Keep adding until the table is full!");
  },
};
javascriptGenerator.forBlock["capstone_place_cheese"] = function () {
  return "await rt.placeCheese(1);\n";
};

// Step (nested loop → lanterns): hang ONE lantern. The lesson forces a Repeat
// loop (`requireBlockType: ["controls_repeat_ext"]`) and gates on a lantern
// count, so the tidy solution is a loop inside a loop, `repeat 2 [ repeat 3 →
// hang a lantern ]`, decking every wall.
Blockly.Blocks["capstone_hang_lantern"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🏮  hang a lantern");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#e11d48");
    this.setTooltip("Hang one lantern on the wall. Loop inside a loop to deck every wall!");
  },
};
javascriptGenerator.forBlock["capstone_hang_lantern"] = function () {
  return "await rt.hangLantern();\n";
};

// Step (if-else → plates): lay ONE place setting. The child sets a plate on the
// safe branch of an if/else (`requireBlockType: ["controls_if"]`), so the
// conditional is load-bearing, not decorative.
Blockly.Blocks["capstone_set_plate"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🍽️  set a plate");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#0ea5e9");
    this.setTooltip("Lay one place setting on the table. Set one on every safe step!");
  },
};
javascriptGenerator.forBlock["capstone_set_plate"] = function () {
  return "await rt.setPlate();\n";
};

// Step (music piece): turn the party music on. A boolean piece, one block does
// it. (The events CONCEPT is taught + forced by the separate sink event steps;
// here the music simply switches on to join the finished home.)
Blockly.Blocks["capstone_start_music"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🎶  start the music");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#a855f7");
    this.setTooltip("Turn on the party music so it plays all through the home.");
  },
};
javascriptGenerator.forBlock["capstone_start_music"] = function () {
  return "await rt.startMusic();\n";
};

// STRUCTURED lanterns (nested loop): step to the NEXT wall. The home has real
// geometry now, walls with hooks and a cursor, so `hangLantern` fills one hook
// and refuses past the last ("that wall is full!"). `nextWall` resets the hook
// and moves to the next wall. The tidy win is a loop inside a loop:
// `repeat 2 [ repeat 3 [ hang a lantern ] next wall ]`.
Blockly.Blocks["capstone_next_wall"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🧱  go to the next wall");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#b45309");
    this.setTooltip("Move to the next wall to start hanging lanterns up it. One wall fills, then the next!");
  },
};
javascriptGenerator.forBlock["capstone_next_wall"] = function () {
  return "await rt.nextWall();\n";
};

// STRUCTURED plates (if-else): SKIP the current table spot without setting a
// plate. Some spots are already taken; `setPlate` on a taken spot fails
// ("something's there!"), so the child checks `if the spot is taken` and skips
// it, ELSE sets a plate. `skipSpot` is the freeze/hold partner in that if/else.
Blockly.Blocks["capstone_skip_spot"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("⏭️  skip this spot");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#64748b");
    this.setTooltip("Step past this spot without setting a plate. Skip the spots that are already taken!");
  },
};
javascriptGenerator.forBlock["capstone_skip_spot"] = function () {
  return "await rt.skipSpot();\n";
};

/* ─────────────────────────────────────────────────────────────────────────────
 * LOOKS
 * ─────────────────────────────────────────────────────────────────────────── */

Blockly.Blocks["looks_say_for_seconds"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("TEXT").setCheck("String").appendField("pet says");
    this.appendValueInput("DURATION").setCheck("Number").appendField("for");
    this.appendDummyInput().appendField("seconds");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.looks);
    this.setTooltip("Show a speech bubble above your pet.");
  },
};
javascriptGenerator.forBlock["looks_say_for_seconds"] = function (block) {
  const text = javascriptGenerator.valueToCode(block, "TEXT", Order.NONE) || '""';
  const dur = javascriptGenerator.valueToCode(block, "DURATION", Order.NONE) || "2";
  return `await rt.say(${text}, ${dur});\n`;
};

Blockly.Blocks["looks_show_character"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("show")
      .appendField(new Blockly.FieldDropdown(SPRITES), "WHICH");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.looks);
    this.setTooltip("Show your pet on the stage.");
  },
};
javascriptGenerator.forBlock["looks_show_character"] = function (block) {
  const which = block.getFieldValue("WHICH") || "MY_PET";
  return `await rt.showCharacter(${JSON.stringify(which)});\n`;
};

Blockly.Blocks["looks_hide_character"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("hide pet");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.looks);
  },
};
javascriptGenerator.forBlock["looks_hide_character"] = function () {
  return `await rt.hideCharacter();\n`;
};

Blockly.Blocks["looks_set_background"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("URL")
      .setCheck("String")
      .appendField("set background to");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.looks);
    this.setTooltip("Change the stage background. Accepts a color name, hex, or an image URL.");
  },
};
javascriptGenerator.forBlock["looks_set_background"] = function (block) {
  const url = javascriptGenerator.valueToCode(block, "URL", Order.NONE) || '"white"';
  return `await rt.setBackground(${url});\n`;
};

/* ─────────────────────────────────────────────────────────────────────────────
 * SOUND
 * ─────────────────────────────────────────────────────────────────────────── */

Blockly.Blocks["sound_speak"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("TEXT").setCheck("String").appendField("🔊  speak");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.sound);
    this.setTooltip("Concy speaks the text out loud.");
  },
};
javascriptGenerator.forBlock["sound_speak"] = function (block) {
  const text = javascriptGenerator.valueToCode(block, "TEXT", Order.NONE) || '""';
  return `await rt.speak(${text});\n`;
};

/* ─────────────────────────────────────────────────────────────────────────────
 * AI (calls main thread; Worker awaits)
 * ─────────────────────────────────────────────────────────────────────────── */

Blockly.Blocks["ai_ask_concy_text"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("🤖  ask Concy for")
      .appendField(new Blockly.FieldDropdown(ASK_CONCY_PRESETS), "PRESET");
    this.setOutput(true, "String");
    this.setColour(COLOR.ai);
    this.setTooltip("Get text from Concy AI, a joke, hello, fun fact, etc.");
  },
};
javascriptGenerator.forBlock["ai_ask_concy_text"] = function (block) {
  const prompt = block.getFieldValue("PRESET") || "a short kid-friendly joke";
  return [
    `(await rt.askConcyText(${JSON.stringify(prompt)}))`,
    Order.AWAIT,
  ];
};

Blockly.Blocks["ai_ask_math_problem"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("🤖  ask Concy for math problem")
      .appendField(new Blockly.FieldDropdown(MATH_LEVELS), "LEVEL");
    this.setOutput(true, "MathProblem");
    this.setColour(COLOR.ai);
    this.setTooltip("Concy returns a math question with 3 choices. Drop into 'show answer buttons'.");
  },
};
javascriptGenerator.forBlock["ai_ask_math_problem"] = function (block) {
  const level = block.getFieldValue("LEVEL") || "easy";
  return [
    `(await rt.askMathProblem(${JSON.stringify(level)}))`,
    Order.AWAIT,
  ];
};

Blockly.Blocks["ai_generate_sticker"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("PROMPT")
      .setCheck("String")
      .appendField("🤖  generate sticker from");
    this.setInputsInline(true);
    this.setOutput(true, "String"); // returns the image URL
    this.setColour(COLOR.ai);
    this.setTooltip("AI draws a sticker and returns its URL, use with 'set background'.");
  },
};
javascriptGenerator.forBlock["ai_generate_sticker"] = function (block) {
  const prompt = javascriptGenerator.valueToCode(block, "PROMPT", Order.NONE) || '""';
  return [
    `(await rt.generateSticker(${prompt}))`,
    Order.AWAIT,
  ];
};

/* ─────────────────────────────────────────────────────────────────────────────
 * GAME UI
 * ─────────────────────────────────────────────────────────────────────────── */

Blockly.Blocks["gameui_show_answer_buttons"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("PROBLEM")
      .setCheck("MathProblem")
      .appendField("🎮  show answer buttons for");
    this.appendDummyInput().appendField("and wait");
    this.setInputsInline(true);
    this.setOutput(true, "Boolean"); // true if correct
    this.setColour(COLOR.gameUI);
    this.setTooltip("Show 3 tappable answer bubbles. Returns true if kid taps the right one.");
  },
};
javascriptGenerator.forBlock["gameui_show_answer_buttons"] = function (block) {
  const problem = javascriptGenerator.valueToCode(block, "PROBLEM", Order.NONE) || "null";
  return [
    `(await rt.showAnswerButtons(${problem}))`,
    Order.AWAIT,
  ];
};

/**
 * 🏆 Win-Prize macro, one block that bundles the entire victory sequence.
 *
 * Authored as a single block (not a 3-block compose) because Grade 1-3 kids
 * struggle with nested drag-drop. They just drag this ONE block into the
 * loop and the lesson works. When score hits the target:
 *   1. AI generates a celebratory image (`generateSticker`)
 *   2. Image becomes the stage background
 *   3. Pet says "YOU WIN!"
 *   4. Confetti + fanfare sound fires (handled in stage handler)
 *   5. Program ends (the runtime sees the implicit stop via a marker error)
 *
 * Inputs:
 *   - SCORE: the variable to watch (kid wires their `score` var in)
 *   - TARGET: the threshold number (default 5)
 *   - PROMPT: what AI should draw (default "a golden trophy")
 */
Blockly.Blocks["gameui_win_prize"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("SCORE")
      .setCheck("Number")
      .appendField("🏆  if");
    this.appendValueInput("TARGET")
      .setCheck("Number")
      .appendField("reaches");
    this.appendValueInput("PROMPT")
      .setCheck("String")
      .appendField("then WIN with prize");
    // Multi-line, was setInputsInline(true) but with 3 value inputs the
    // single-row layout balloons to ~700px wide. With the new continuous-
    // toolbox palette (always-open, sized to the widest block), one wide
    // block was squeezing the whole workspace out of view. Stacking the
    // inputs vertically keeps the block at a sane ~280px width.
    this.setInputsInline(false);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.gameUI);
    this.setTooltip(
      "When the score reaches the target, AI draws a prize, " +
      "sets it as the background, pet says YOU WIN, confetti fires, game ends.",
    );
  },
};
javascriptGenerator.forBlock["gameui_win_prize"] = function (block) {
  const score = javascriptGenerator.valueToCode(block, "SCORE", Order.NONE) || "0";
  const target = javascriptGenerator.valueToCode(block, "TARGET", Order.NONE) || "5";
  const prompt = javascriptGenerator.valueToCode(block, "PROMPT", Order.NONE) || '"a golden trophy"';
  return `await rt.winPrize(${score}, ${target}, ${prompt});\n`;
};

/* ─────────────────────────────────────────────────────────────────────────────
 * CLASSLAB ECOSYSTEM
 * ─────────────────────────────────────────────────────────────────────────── */

Blockly.Blocks["classlab_use_asset"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("📁  use my asset")
      .appendField(new Blockly.FieldDropdown([["(none)", ""]]), "FILENAME");
    this.setOutput(true, "String"); // returns the asset's public URL
    this.setColour(COLOR.classlab);
    this.setTooltip("Returns the public URL of an asset in your project's Assets folder.");
  },
};
javascriptGenerator.forBlock["classlab_use_asset"] = function (block) {
  const fname = block.getFieldValue("FILENAME") || "";
  return [
    `(await rt.useAsset(${JSON.stringify(fname)}))`,
    Order.AWAIT,
  ];
};

Blockly.Blocks["classlab_mark_task_done"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("✅  mark this task done");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.classlab);
    this.setTooltip("Marks the current ClassLab task complete (auto-advances the lesson).");
  },
};
javascriptGenerator.forBlock["classlab_mark_task_done"] = function () {
  return `await rt.markTaskDone();\n`;
};

/**
 * Refresh the asset-picker dropdown for `classlab_use_asset` based on the
 * current project's Assets folder. Call when AppLabPanel mounts / assets
 * change. The picker stays empty when no images exist; the block still
 * appears in the toolbox (kid can add it, then pick after generating).
 */
export function refreshAssetPicker(assetFilenames: string[]): void {
  // Blockly dropdowns are populated lazily via the validator, easiest hook
  // is to redefine the block. For the small block-counts here this is cheap.
  const opts: [string, string][] = assetFilenames.length === 0
    ? [["(none yet)", ""]]
    : assetFilenames.map((f) => [f, f]);
  // Patch the next-call init to use the fresh options. Existing workspace
  // blocks keep their old dropdown values; new ones see the new list.
  const prior = Blockly.Blocks["classlab_use_asset"];
  Blockly.Blocks["classlab_use_asset"] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField("📁  use my asset")
        .appendField(new Blockly.FieldDropdown(opts), "FILENAME");
      this.setOutput(true, "String");
      this.setColour(COLOR.classlab);
      this.setTooltip("Returns the public URL of an asset in your project's Assets folder.");
    },
  };
  // Suppress unused-var warning, `prior` retained in case we ever want to
  // restore the unfiltered list.
  void prior;
}
