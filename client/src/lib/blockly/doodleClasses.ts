/**
 * The two group names a Teach-the-Machine step is teaching, shared between the
 * step's stageConfig (read in AppLabPanel) and the `when a checked drawing is`
 * dropdown (built in blocks-world).
 *
 * WHY THIS IS ITS OWN MODULE, with no Blockly import.
 *
 * AppLabPanel imports every other block set for SIDE EFFECTS only
 * (`import "@/lib/blockly/blocks-archery"`). blocks-world was imported for a
 * NAMED binding instead (`import { setDoodleClasses } from ".../blocks-world"`),
 * which gives Rollup a live-binding edge and moves the module — and the
 * `blockly/core` + `blockly/javascript` it pulls in — into a different chunk
 * from the other block sets. In the built output that made Blockly's
 * `Css.register()` run AFTER a workspace had already been injected, and Blockly
 * throws `CSS already injected`. It reached the app ErrorBoundary as
 * "Something didn't load", and because every block lesson mounts AppLabPanel it
 * took out archery/robo/world-cup as well as the doodle lessons.
 *
 * It only reproduces in a production build (dev serves unbundled ESM) and only
 * on a COLD load with BlockLab as the active tab — mount order is what decides
 * it. Keeping the setter here lets AppLabPanel use the side-effect form for
 * blocks-world, which is what the other five do.
 */
export type DoodleClass = { id: string; label: string; emoji: string };

let doodleClasses: DoodleClass[] = [
  { id: "circle", label: "circle", emoji: "⭕" },
  { id: "triangle", label: "triangle", emoji: "🔺" },
];

/** Set by AppLabPanel from the step's stageConfig (the setShootoutVariableSlots
 *  pattern). Ignored unless it names at least two groups, so a step that omits
 *  them keeps the circle/triangle default rather than an empty dropdown —
 *  Blockly throws on a FieldDropdown with no options. */
export function setDoodleClasses(classes?: DoodleClass[]) {
  if (classes && classes.length >= 2) doodleClasses = classes;
}

/** Read through a getter, never a re-exported binding: the dropdown options are
 *  a function so a workspace re-render after a set picks up the new groups. */
export function getDoodleClasses(): DoodleClass[] {
  return doodleClasses;
}
