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
  // Shootout, the referee/give-and-go event hats. They compile to
  // `registerWhen(...)` and (like the tap/hazard hats) sort BEFORE the flag hat,
  // so every handler is registered before `shootout_play` fires the rounds.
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
  // Register event handlers BEFORE the flag body runs. The `when 🟢` hat emits
  // an AWAITED, long-running program; the tap hats emit `registerTap(...)`
  // (instant, non-blocking). If the flag hat is compiled first (it's the seeded
  // block at the top), its walk runs to completion before registerTap ever
  // executes, so a tap DURING the walk (the whole L4 dodge mechanic) hits a
  // null handler and does nothing. Emit the flag hat LAST so onTap is set first.
  const ordered = hats
    .slice()
    .sort((a, b) => (a.type === "event_when_flag_clicked" ? 1 : 0) - (b.type === "event_when_flag_clicked" ? 1 : 0));
  const body = ordered
    .map((b) => {
      const c = javascriptGenerator.blockToCode(b);
      return Array.isArray(c) ? String(c[0]) : String(c);
    })
    .join("");
  return javascriptGenerator.finish(body);
}
