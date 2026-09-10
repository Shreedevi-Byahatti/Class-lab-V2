/**
 * gen-tagmap — where every PLANTED card sits, by bucket and index.
 *
 * The cleanup steps hide their tagged card on purpose (that is the lesson), so
 * a playthrough script cannot find it by looking. This derives the positions
 * from packs.ts so scripts/module-7-playthrough.mjs can delete exactly the
 * right thumbnails, and cannot drift when a pack changes.
 */
import { PACKS } from "../client/src/lib/trainer/packs";
const out: Record<string, { classId: string; indexInClass: number; tag: string }[]> = {};
for (const [id, pack] of Object.entries(PACKS)) {
  const tagged = pack.cards.filter((c) => c.tag);
  if (!tagged.length) continue;
  out[id] = tagged.map((c) => {
    const sameClass = pack.cards.filter((x) => x.classId === c.classId);
    return { classId: c.classId, indexInClass: sameClass.findIndex((x) => x.id === c.id), tag: c.tag! };
  });
}
console.log(JSON.stringify(out, null, 1));
