/**
 * Where a Teach-the-Machine block step STARTS (redesign Lesson 8; the played
 * audit's M-05: "Build your SECOND rule" used to open on an empty hat, so a
 * child who did everything right had to rebuild rule one from memory).
 *
 *   carried   the blocks the child left on an earlier step (kept exactly)
 *   add       a new `✅ when <shape>` hat for this step, unless one is there,
 *             with that shape's `🌍 open world` and `🎬 play` from the child's
 *             saved plan lying loose beside it, ready to snap in
 *
 * Pure: Blockly-serialisation JSON in, JSON out, no Blockly import, so the
 * shape is testable headless (worldSeed.test.ts). AppLabPanel uses it only
 * when the step has no saved blocks of its own.
 */
import type { WorldPlan } from "./types";

type Block = { type: string; x?: number; y?: number; fields?: Record<string, string>; inputs?: Record<string, { block: Block }>; next?: { block: Block } };
export type WorkspaceJson = { blocks?: { languageVersion?: number; blocks: Block[] } };

const HAT = "doodle_when_checked";
const ROW = 230; // room for a filled two-row hat

/** Every top-level block of a saved workspace (empty for null). */
const tops = (ws: WorkspaceJson | null | undefined): Block[] => ws?.blocks?.blocks ?? [];

export function hasHatFor(ws: WorkspaceJson | null | undefined, classId: string): boolean {
  return tops(ws).some((b) => b.type === HAT && b.fields?.LABEL === classId);
}

export function worldSeed(o: { carried?: WorkspaceJson | null; add?: string; plan?: WorldPlan | null }): WorkspaceJson {
  const blocks: Block[] = tops(o.carried).map((b) => structuredClone(b));
  if (o.add && !hasHatFor(o.carried, o.add)) {
    const y = blocks.length ? Math.max(...blocks.map((b) => b.y ?? 0)) + ROW : 20;
    blocks.push({ type: HAT, x: 20, y, fields: { LABEL: o.add } });
    const side = o.plan ? [o.plan.a, o.plan.b].find((s) => s.classId === o.add) : undefined;
    if (side) {
      // loose, NOT snapped in: snapping them into the hat is the child's job
      blocks.push({ type: "world_open", x: 40, y: y + 120, fields: { WORLD: side.world } });
      blocks.push({ type: "world_play", x: 40, y: y + 175, fields: { ACTION: side.action } });
    }
  }
  return { blocks: { languageVersion: 0, blocks } };
}
