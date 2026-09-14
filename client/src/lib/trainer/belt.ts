/**
 * Which six cards ride the belt.
 *
 * A finale is an inspection: Hatch calls each card, the child says whether the
 * call is right, and agreeing with everything has to LOSE. So every belt
 * carries a card the authored seed model misreads, proven in eval-trainer.
 * Two finales also carry the child's own drawings into the model, and a richer
 * model reads better (that is the module's thesis), so a child whose cards
 * happen to cover the bait would meet a belt with nothing left to catch.
 *
 * So a conveyor pack may carry SPARES: further cards, each misread by the seed
 * on its own, in geometry the bait does not use. The belt is the authored six
 * whenever the child's model still misreads one of them. Only when it reads
 * all six right does the first spare it still misreads take the place of the
 * same-class card authored as bait, so the class balance holds. If no spare is
 * misread either, the authored six ride, and eval-trainer reports how often
 * that happens across the carried space instead of pretending it cannot.
 *
 * Pure and deterministic: same pack, same model, same belt, in the browser
 * bench and in the node proof alike.
 */
import { classify, type Example } from "./engine";
import type { Pack, PackCard } from "./packs";
import { rasterize } from "./raster";

export function pickBelt(pack: Pack, examples: Example[], classOrder: string[], k: number): PackCard[] {
  const main = pack.cards;
  const spare = pack.spare ?? [];
  if (!spare.length || !examples.length) return main;
  const misread = (c: PackCard) => classify(examples, classOrder, rasterize(c.doodle), k)?.classId !== c.classId;
  if (main.some(misread)) return main;
  const sub = spare.find(misread);
  if (!sub) return main;
  let at = main.findIndex((c) => c.bait && c.classId === sub.classId);
  if (at < 0) for (let i = main.length - 1; i >= 0; i--) if (main[i].classId === sub.classId) { at = i; break; }
  if (at < 0) return main;
  const out = main.slice();
  out[at] = sub;
  return out;
}
