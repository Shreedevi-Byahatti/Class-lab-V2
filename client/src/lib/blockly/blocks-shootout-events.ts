/**
 * Shootout EVENT blocks (P2, Act 2 "The Knockouts") — the rich Scratch-style
 * event palette: when-hats that REGISTER a handler the world fires, plus the
 * give-and-go broadcast/receive pair and the keeper-feint.
 *
 * The when-* hats do NOT run inline. Each compiles to `registerWhen("<msg>",
 * async () => { <body> })` — the identical body-capture as `event_when_toy_tapped`
 * → `registerTap(async () => {…})` (blocks.ts:98-110). `registerWhen` is injected
 * into kid-code scope by worker-runtime (the 3rd Function param, beside
 * `registerTap`). A world driver (`shootout_play` → `rt.playShootout()`) then
 * fires the registered handlers each round.
 *
 * The broadcast/receive pair is the marquee concept: `📣 pass` (broadcast "pass")
 * ↔ `📨 when I get the pass` (registerWhen "pass"). Because the shot must sit
 * INSIDE the receiver body (the sim's receiver-dispatch window is the forcing
 * gate, not a persistent flag), the kid genuinely wires a message round-trip.
 *
 * There is deliberately NO score mutator (myScore stays sim-owned — the P1 anti-
 * cheat). `event_when_saved` / `event_when_goal` are DEFINED here but surfaced in
 * NO P2 toolbox (they get a forced debut in P3), exactly as P1 defines-but-hides
 * its reporters.
 */

import * as Blockly from "blockly/core";
import { javascriptGenerator } from "blockly/javascript";

const COLOR_EVENTS = "#FFAB19"; // amber (matches blocks.ts COLOR.events)
const COLOR_DRIVER = "#4EA1FF"; // driver blue
const COLOR_SHOOT = "#2f9e44"; // pitch green (matches blocks-shootout.ts)
const COLOR_DECISIONS = "#FF6680"; // decisions pink (matches blocks-movement.ts sensors)

// A `when-*` hat: a top block with a statement input DO, whose body is captured
// (not run inline) and registered under a message the world driver fires.
function whenHat(opcode: string, label: string, msg: string, tooltip: string, drivesRounds = false) {
  Blockly.Blocks[opcode] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(label);
      this.appendStatementInput("DO");
      this.setColour(COLOR_EVENTS);
      this.setTooltip(tooltip);
    },
  };
  javascriptGenerator.forBlock[opcode] = function (block) {
    const body = javascriptGenerator.statementToCode(block, "DO");
    // A `drivesRounds` hat (the whistle) is the ONLY event block the kid places:
    // it registers its per-round rule AND runs the shootout, so there is no
    // separate "start the shootout" driver to confuse a G3-4 kid (one cohesive
    // event block). `registerWhen` runs first, then the driver fires the rounds.
    const drive = drivesRounds ? "await rt.playShootout();\n" : "";
    return `registerWhen("${msg}", async () => {\n${body}});\n${drive}`;
  };
}

// ── The driver (under the flag) ─────────────────────────────────────────────
Blockly.Blocks["shootout_play"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🏁  start the shootout");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_DRIVER);
    this.setTooltip("The referee runs the shootout. Each round, your when-blocks fire.");
  },
};
javascriptGenerator.forBlock["shootout_play"] = function () {
  return "await rt.playShootout();\n";
};

// ── The event hats ──────────────────────────────────────────────────────────
whenHat("event_when_whistle", "🔔  when the whistle blows", "whistle", "The referee runs the blocks inside every round of the shootout, each time the whistle blows.", true);
whenHat("event_when_receive", "📨  when I get the pass", "pass", "Runs the blocks inside when your winger passes the ball back to you.");
// Defined for P3, surfaced in NO P2 toolbox (no forced non-scoring job yet):
whenHat("event_when_saved", "🧤  when the keeper saves", "saved", "Runs the blocks inside whenever the keeper stops your shot.");
whenHat("event_when_goal", "⚽  when I score", "goal", "Runs the blocks inside whenever you score a goal.");

// ── The feint (a striker action the reader keeper reads) ────────────────────
Blockly.Blocks["shootout_feint"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("👀  sell the dummy, look")
      .appendField(
        new Blockly.FieldDropdown([
          ["◀ left", "left"],
          ["⏺ centre", "centre"],
          ["right ▶", "right"],
        ]),
        "DIR",
      );
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_SHOOT);
    this.setTooltip("Look one way to trick the keeper. A reading keeper dives where you look and opens the other side.");
  },
};
javascriptGenerator.forBlock["shootout_feint"] = function (block) {
  const dir = block.getFieldValue("DIR") || "centre";
  return `await rt.feint("${dir}");\n`;
};

// ── Broadcast (the give-and-go send) ────────────────────────────────────────
Blockly.Blocks["shootout_broadcast"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("📣  pass to your winger!");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_EVENTS);
    this.setTooltip("Shout to your winger. Every 📨 when I get the pass block hears it and runs.");
  },
};
javascriptGenerator.forBlock["shootout_broadcast"] = function () {
  return 'await rt.broadcast("pass");\n';
};

// ── (Act 3) The read-and-react sensor — a BOOLEAN that only feeds an `if` ────
// Typed `"Boolean"` (not GoalCount/Number) so Blockly's checker lets it snap into
// controls_if's IF0 (check:"Boolean") but REJECTS it from set-power's Number NUM
// input or a loop's TIMES — the anti-bypass lock. Binary left/right: the mirror
// keeper is always on a side once the read matters. Clones the movement sensors.
Blockly.Blocks["shootout_keeper_diving"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("🧤  is the keeper on the")
      .appendField(
        new Blockly.FieldDropdown([
          ["◀ left", "left"],
          ["right ▶", "right"],
        ]),
        "LANE",
      )
      .appendField("?");
    this.setOutput(true, "Boolean");
    this.setColour(COLOR_DECISIONS);
    this.setTooltip("The keeper is on that side right now. Kick the OTHER way.");
  },
};
// (game) The DEFENDER read sensor — the twin of keeper_diving for the outfield
// blockers. Same Boolean-only typing (feeds an `if`, never a number input), so a
// moving defender is beatable ONLY by reading it and aiming away.
Blockly.Blocks["shootout_defender_blocking"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("🛡️  is a defender on the")
      .appendField(
        new Blockly.FieldDropdown([
          ["◀ left", "left"],
          ["right ▶", "right"],
        ]),
        "LANE",
      )
      .appendField("?");
    this.setOutput(true, "Boolean");
    this.setColour(COLOR_DECISIONS);
    this.setTooltip("A defender blocks that lane this round. Aim where they AREN'T.");
  },
};
javascriptGenerator.forBlock["shootout_defender_blocking"] = function (block) {
  const lane = block.getFieldValue("LANE") || "left";
  return [`(await rt.defenderBlocking("${lane}"))`, 1 /* Order.ATOMIC */];
};

javascriptGenerator.forBlock["shootout_keeper_diving"] = function (block) {
  const lane = block.getFieldValue("LANE") || "left";
  return [`(await rt.keeperDiving("${lane}"))`, 1 /* Order.ATOMIC */];
};

export {}; // side-effect module (registers blocks + generators on import)
