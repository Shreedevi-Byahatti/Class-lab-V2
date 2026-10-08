/**
 * DEV / harness only: a taught 4+4 Lesson-2 ledger built from the prepared
 * packs, so a later lesson's bench (or a browser test) can start from a
 * taught learner without drawing eight shapes by mouse first. Never used by
 * a real lesson; the child's cards are always their own.
 */
import { emptyLedger, type DoodleLedger } from "./types";
import { addCard, mintDataset, mintModel, setPlan } from "./ledger";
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

/**
 * DEV / harness only: the world plan (picked in Lesson 8's first step since the
 * redesign; stored here in the L7 record, which the fold reads like any other),
 * so the block steps can be opened in a test without picking worlds by hand.
 *
 * This exists because L10's brief and repair steps USED to invent a plan when
 * none was in the ledger — which is how the world playtest passed while the
 * capstone was quietly grading children against work they had never done. With
 * the fabrication removed, those steps correctly refuse without a real plan, so
 * a harness that wants to reach them has to seed one, exactly as a child who
 * played Lesson 7 would have.
 */
export function seededL7Plan(lessonId = "doodle-l7-make-it-do"): DoodleLedger {
  const l = emptyLedger(lessonId);
  const r = setPlan(l, {
    a: { classId: "circle", world: "ocean", action: "fish-swim" },
    b: { classId: "triangle", world: "space", action: "rocket-launch" },
  });
  return r.ok ? r.ledger : l;
}
