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
  /** Key art for the featured band and the module hero. Never a picture a
   *  lesson row already uses (lib/moduleSheet drops it if it is). */
  art: z.string().optional(),
  /** The module hero's story sentence (frame 02: "Night falls in the giant
   *  garden and Pib is lost. ..."). Story words only: no lesson count, no grade
   *  (the meta row says those), no emoji, no em-dash. Optional; without it the
   *  page falls back to the manifest subtitle. Added 2026-10-30. */
  story: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((s) => !/\p{Extended_Pictographic}/u.test(s), "no emoji in a story sentence")
    .refine((s) => !/—/.test(s), "no em-dash in a story sentence")
    .refine((s) => !/\b\d+[- ]?(lesson|class)/i.test(s), "a story sentence never counts lessons or classes")
    .optional(),
  status: z.enum(["open", "placeholder"]),
});

export const TrackSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  curriculumId: z.string().min(1),
  gradeBand: z.string().min(1),
  /** Full-bleed art behind the home, under the scrim. */
  backdrop: z.string().optional(),
  /** The sheet's curriculum-track colour family (sheet-04 "Curriculum
   *  tracks"): foundation green, languages blue, ai-studio purple, school
   *  amber, genius pink. Keyed by TRACK, not grade band, so the Grades 6-8 AI
   *  Studio track is purple like the Grades 3-5 one. Optional; without it
   *  lib/lessonArt falls back to the curriculum tint. Added 2026-10-30. */
  color: z.enum(["foundation", "languages", "ai-studio", "school", "genius"]).optional(),
  modules: z.array(TrackModuleSchema).min(1),
});

export type TrackModule = z.infer<typeof TrackModuleSchema>;
export type Track = z.infer<typeof TrackSchema>;
