/**
 * Every lesson's Hatch ledger, freshest copy each: this device's row merged
 * with the carried server row (store.blipCarry). The fold then unions them,
 * so a device that never opened L1 still shows the L1 cards.
 */
import { BLIP_LESSON_IDS, type BlipSlots } from "../blipCarry";
import { mergeHatchLedger } from "./merge";
import type { HatchLedger } from "./types";

export function hatchRows(
  projects: Record<string, { hatch?: HatchLedger } | undefined>,
  carry: Record<string, BlipSlots | undefined>,
): Record<string, HatchLedger> {
  const out: Record<string, HatchLedger> = {};
  const ids = new Set([...BLIP_LESSON_IDS, ...Object.keys(projects).filter((id) => id.startsWith("blip-"))]);
  for (const id of ids) {
    const l = mergeHatchLedger(carry[id]?.hatch, projects[id]?.hatch, id);
    if (l) out[id] = l;
  }
  return out;
}
