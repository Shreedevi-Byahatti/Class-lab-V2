import { z } from "zod";

/** A TRACK is the Modules home's unit: one curriculum's modules in programme
 *  order, with the two facts a module card needs that no manifest carries yet:
 *  which classes it spans and what the child ships at the end. Modules that
 *  are not written yet are `placeholder` and render locked, with the unlock
 *  condition said in words. Parsed at import time, so a typo fails the build
 *  rather than a classroom. */
export const TrackModuleSchema = z.object({
  /** Programme module number, zero-padded on the card ("07"). */
  n: z.number().int().positive(),
  /** Catalog + manifest id when the module exists (`client/src/data/modules/<id>.json`). */
  moduleId: z.string().optional(),
  title: z.string().min(1),
  /** First and last class of the module in the programme (1 class = 1 lesson). */
  classes: z.tuple([z.number().int().positive(), z.number().int().positive()]).optional(),
  /** The outcome sentence, quoted on the card as "Ships: …". No percentages, no em-dashes. */
  ships: z.string().optional(),
  /** Key art for the featured band and the module hero. */
  art: z.string().optional(),
  status: z.enum(["open", "placeholder"]),
});

export const TrackSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  curriculumId: z.string().min(1),
  gradeBand: z.string().min(1),
  /** Full-bleed art behind the home, under the scrim. */
  backdrop: z.string().optional(),
  modules: z.array(TrackModuleSchema).min(1),
});

export type TrackModule = z.infer<typeof TrackModuleSchema>;
export type Track = z.infer<typeof TrackSchema>;
