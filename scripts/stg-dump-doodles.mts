// Prints the stroke data of pack cards (for a contact sheet). cd api && node --import tsx ../scripts/stg-dump-doodles.mts <pack/card>...
import { packCardRef } from "../client/src/lib/doodle/liveMatch";
import { askAI, practicePictureAI } from "../client/src/lib/doodle/m8l3Activities";
import { rasterize, type Doodle } from "../client/src/lib/trainer/raster";
const ai = practicePictureAI();
const out: Record<string, { doodle: unknown; says: string | undefined; examples?: string[] }> = {};
for (const ref of process.argv.slice(2)) {
  const c = packCardRef(ref);
  if (!c) continue;
  out[ref] = { doodle: c.doodle, says: askAI(ai, rasterize(c.doodle as Doodle))?.says };
}
console.log(JSON.stringify({ practiceExamples: ai.examples.map((e) => e.id), cards: out }));
