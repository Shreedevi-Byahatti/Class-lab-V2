import { z } from "zod";

/**
 * The module manifest contract (SPEC §8.2, WP2).
 *
 * A manifest is what a module PROMISES: its lessons in story order, including
 * the ones not written yet (`status: "placeholder"`), which the catalog does
 * not list. The catalog (`lib/catalog.ts`) stays the source of truth for what a
 * lesson IS (task count, art, publish status); this file is the source of truth
 * for the module's own words: titles, concepts, summaries and the skills the
 * module page shows under "Skills you'll build".
 *
 * Pure: no glob, no store. `parseManifest` is called by the glob file
 * (`data/modules/index.ts`), by `scripts/validate-lessons.ts` and by the unit
 * tests, so all three read the same rules (E9).
 *
 * Changes from the hand-written type in lib/modules.ts:
 *   - `skills?: {text, lesson}[]` (CT-1), at most 6;
 *   - `lessons[].kind?: "project"` (CT-2): the module's capstone SLOT, named
 *     explicitly. The lesson file's `portfolio` block (portfolio-owned) holds
 *     the piece data; the slot row is what lets "Final lesson coming soon"
 *     render before that file exists (SYNC, layout reply on PIECE-CONTRACT, 1);
 *   - no `finalPiece` (superseded by the PIECE-CONTRACT reply);
 *   - no `wing` (no manifest ever set it).
 */

/** Emoji / pictographs. Manifest skill text is rendered as page chrome, where
 *  emoji are not allowed (SPEC §3, "No emoji"). */
const PICTOGRAPH = /\p{Extended_Pictographic}/u;
const EM_DASH = /—/;
/** "Master" overclaims: a skill line says what a lesson tries, never what a
 *  child has mastered (SPEC §3.2, X3). */
const MASTER = /master/i;

export const ManifestSkillSchema = z
  .object({
    /** Plain words, one short line: "Repeat moves with loops". */
    text: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .refine((s) => !PICTOGRAPH.test(s), "no emoji in a skill line")
      .refine((s) => !EM_DASH.test(s), "no em-dash in a skill line")
      .refine((s) => !MASTER.test(s), 'a skill line never says "master"'),
    /** The manifest row `n` where the skill is first tried. */
    lesson: z.number().int().positive(),
  })
  .strict();

export const ManifestLessonSchema = z
  .object({
    n: z.number().int().positive(),
    title: z.string().min(1),
    concept: z.string().min(1),
    summary: z.string().min(1),
    /** The module page row's one short line (frame 02: "Learn what a command
     *  is and how Tiny follows it."). Fits the row without an ellipsis, so at
     *  most 60 characters. Optional: without it the row shows the summary's
     *  first sentence. Added 2026-10-30, additive. */
    blurb: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .refine((s) => !PICTOGRAPH.test(s), "no emoji in a row blurb")
      .refine((s) => !EM_DASH.test(s), "no em-dash in a row blurb")
      .optional(),
    objectives: z.array(z.string().min(1)).optional(),
    /** open = a lesson file exists and the row may link to it;
     *  placeholder = promised, not written (it may still name a projectId). */
    status: z.enum(["open", "placeholder"]),
    projectId: z.string().min(1).optional(),
    /** The module's capstone slot (at most one per module). */
    kind: z.literal("project").optional(),
  })
  .strict()
  .refine((l) => l.status !== "open" || !!l.projectId, {
    message: 'an "open" lesson row must name its projectId',
    path: ["projectId"],
  });

export const ModuleManifestSchema = z
  .object({
    id: z.string().min(1),
    curriculum: z.string().min(1),
    curriculumTitle: z.string().min(1),
    course: z.string().min(1),
    courseTitle: z.string().min(1),
    title: z.string().min(1),
    /** Teacher-facing marketing line. Ends in an emoji in every manifest, so
     *  `.sd` pages never render it (SPEC §3). */
    subtitle: z.string(),
    ageBand: z.string().min(1),
    world: z.string(),
    hero: z.string(),
    /** Never rendered on `.sd` pages (SPEC §3). */
    emoji: z.string(),
    estimatedWeeks: z.number().int().positive(),
    lessons: z.array(ManifestLessonSchema).min(1),
    /** "Skills you'll build" on the module page. Authored, never derived from
     *  concept chips (SPEC §3.2). The card is hidden when this is absent. */
    skills: z.array(ManifestSkillSchema).max(6).optional(),
  })
  .strict()
  .superRefine((m, ctx) => {
    const ns = m.lessons.map((l) => l.n);
    ns.forEach((n, i) => {
      if (n !== i + 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lessons", i, "n"],
          message: `lesson rows are numbered 1..N in order; row ${i + 1} says n=${n}`,
        });
      }
    });
    const projectRows = m.lessons.filter((l) => l.kind === "project");
    if (projectRows.length > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lessons"],
        message: `at most one kind:"project" (capstone slot) row per module; found ${projectRows.length} (rows ${projectRows.map((l) => l.n).join(", ")})`,
      });
    }
    const pids = m.lessons.map((l) => l.projectId).filter((p): p is string => !!p);
    const dup = pids.find((p, i) => pids.indexOf(p) !== i);
    if (dup) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["lessons"], message: `projectId "${dup}" appears on two rows` });
    }
    (m.skills ?? []).forEach((s, i) => {
      if (!ns.includes(s.lesson)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["skills", i, "lesson"],
          message: `skill "${s.text}" names lesson ${s.lesson}, which is not a row of this module`,
        });
      }
    });
  });

export type ManifestSkill = z.infer<typeof ManifestSkillSchema>;
export type ManifestLesson = z.infer<typeof ManifestLessonSchema>;
export type ModuleManifest = z.infer<typeof ModuleManifestSchema>;

/** Parse one manifest JSON. Throws a ZodError naming the field path on any
 *  violation; the glob file lets it throw so a bad manifest fails
 *  `pnpm validate:lessons` (which parses every file) long before a classroom. */
export function parseManifest(json: unknown): ModuleManifest {
  return ModuleManifestSchema.parse(json);
}
