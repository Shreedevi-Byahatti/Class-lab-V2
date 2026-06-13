// Slug aliases. The Robo project was renamed from `robo-big-day-out-v2`
// (an internal redesign suffix) to the canonical `robo-big-day-out`. Any
// rooms / student_progress rows created before the rename still carry
// the old slug; we translate on the way IN (so a query for the new slug
// hits old rows) and on the way OUT (so the client never sees the old
// suffix). The persistent fix is the data migration in 002_slug_rename.sql.

const SLUG_ALIASES: Record<string, string> = {
  "robo-big-day-out-v2": "robo-big-day-out",
};

/** Translate any legacy slug to its canonical form. Pass-through for
 *  slugs that aren't aliased. Used both at API boundaries and inside
 *  routes that accept a projectId from the client. */
export function canonicalProjectId(slug: string | null | undefined): string {
  if (!slug) return "";
  return SLUG_ALIASES[slug] ?? slug;
}
