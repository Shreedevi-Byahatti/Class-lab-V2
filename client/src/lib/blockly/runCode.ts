import * as Blockly from "blockly/core";
import { javascriptGenerator } from "blockly/javascript";

/** Hat blocks that start/receive a program: the green flag + the tap hats
 *  (incl. Magic-Pet's legacy `event_when_character_tapped`, so it isn't seen
 *  as a loose block). */
const HAT_BLOCKS = [
  "event_when_flag_clicked",
  "event_when_character_tapped",
  "event_when_toy_tapped",
  "event_when_tapped",
  // Events v2 (L4 "Sink-Top Dash"), world-triggered hazard hats. They compile
  // to `registerHazard(...)` and (like the tap hats) sort BEFORE the flag hat,
  // so the stage knows the handlers before the `walk` under the flag runs.
  "event_when_drip",
  "event_when_clutter",
  // Shootout, the referee/give-and-go event hats. `event_when_receive/saved/goal`
  // compile to `registerWhen(...)` and sort BEFORE the drivers so their handlers
  // register first. `event_when_whistle` DRIVES the rounds itself (it emits
  // `registerWhen(...)` + an awaited `rt.playShootout()`), so it sorts LAST with
  // the flag hat, ensuring a sibling receive handler is registered before the
  // rounds run.
  "event_when_whistle",
  "event_when_receive",
  "event_when_saved",
  "event_when_goal",
  // Archery ("Hawkeye: The Origin"), the SPACE-key + broadcast hats. They compile
  // to `registerWhen("key:space", …)` / `registerWhen(msg, …)` and (like the other
  // event hats) sort BEFORE the flag hat, so the handler is registered before the
  // flag body's `aimRound` waits for key presses. Omitting these dropped the hat
  // entirely, so SPACE did nothing and every event step was unwinnable.
  "archery_when_space",
  "archery_when_get",
  // Teach the Machine (G1-2): `when a checked drawing is …`. Compiles to
  // `registerWhen("checked:<id>", …)` + the shared `await rt.awaitChecks()`
  // driver, so it sorts LAST with the other drivers (see isDriverHat).
  "doodle_when_checked",
  // Teach the Machine, the Sorting Yard (Lesson 4): `😮 when it's fooled` compiles to `registerWhen("yard:fooled", …)`,
  // so (like the other event hats) it sorts BEFORE the flag hat.
  "yard_when_fooled",
];

/**
 * Generate the kid's code with HAT semantics: run only the stack under the
 * `when green flag clicked` hat (+ any tap handlers) and IGNORE loose /
 * disconnected top-level blocks.
 *
 * Blockly's `workspaceToCode` runs EVERY top block, which caused live bugs:
 * a stray disconnected stack executed, and a program with no flag ran anyway
 * (the green flag was cosmetic). This makes the flag load-bearing.
 *
 * `strict` (default true): with NO hat present, run nothing, the flag is
 * required. Pass `strict:false` for Robo, whose live programs may predate the
 * flag and must keep running via `workspaceToCode`.
 */
export function generateRunCode(
  ws: Blockly.Workspace | null | undefined,
  { strict = true }: { strict?: boolean } = {},
): string {
  if (!ws) return "";
  const hats = ws.getTopBlocks(true).filter((b) => HAT_BLOCKS.includes(b.type));
  if (hats.length === 0) return strict ? "" : javascriptGenerator.workspaceToCode(ws);
  javascriptGenerator.init(ws);
  // Register event handlers BEFORE the long-running program runs. The `when 🟢`
  // hat and the `when 🔔 whistle` DRIVER hat both emit an AWAITED, long-running
  // program (the flag body's walk; the whistle hat's `rt.playShootout()`); the
  // tap/receive hats emit instant `registerTap/registerWhen(...)`. If a driver
  // hat compiles first, its run finishes before those handlers register, so a
  // tap/receive DURING the run hits a null handler (the L4 dodge; a future
  // give-and-go). Emit BOTH driver hats LAST so every handler is set first.
  const isDriverHat = (t: string) => t === "event_when_flag_clicked" || t === "event_when_whistle" || t === "doodle_when_checked";
  const ordered = hats
    .slice()
    .sort((a, b) => (isDriverHat(a.type) ? 1 : 0) - (isDriverHat(b.type) ? 1 : 0));
  const body = ordered
    .map((b) => {
      const c = javascriptGenerator.blockToCode(b);
      return Array.isArray(c) ? String(c[0]) : String(c);
    })
    .join("");
  return javascriptGenerator.finish(body);
}
