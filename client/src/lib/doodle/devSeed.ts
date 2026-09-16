/**
 * DEV / harness only: a taught 4+4 Lesson-2 ledger built from the prepared
 * packs, so a later lesson's bench (or a browser test) can start from a
 * taught learner without drawing eight shapes by mouse first. Never used by
 * a real lesson; the child's cards are always their own.
 */
import { emptyLedger, type DoodleLedger } from "./types";
import { addCard, mintDataset, mintModel } from "./ledger";
import { getPack } from "../trainer/packs";
import { rasterize } from "../trainer/raster";
import { packPixels } from "../trainer/pack64";

export function seededL2Ledger(lessonId = "doodle-l2-teach-it"): DoodleLedger {
  let l = emptyLedger(lessonId);
  const ids: string[] = []; const labels: Record<string, string> = {};
  const cards = [...(getPack("doodle-l1-teacher")?.cards ?? []), ...(getPack("doodle-l1-tray")?.cards.filter((c) => !c.tag) ?? [])];
  for (const pc of cards) {
    const r = addCard(l, { source: "child", drawnAs: "train", intendedClassId: pc.classId, b64: packPixels(rasterize(pc.doodle)) });
    if (!r.ok) continue;
    l = r.ledger; ids.push(r.id); labels[r.id] = pc.classId;
  }
  const d = mintDataset(l, { cardIds: ids, labels, classOrder: ["circle", "triangle"], reason: "first-teach", basedOn: null });
  if (!d.ok) return l;
  const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder: ["circle", "triangle"], source: "child" });
  return m.ok ? m.ledger : d.ledger;
}
