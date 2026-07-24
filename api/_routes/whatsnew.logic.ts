// Pure request-shape + event-mapping logic for the What's New tracking route,
// split out so it can be unit-tested without importing Express or Supabase
// (see whatsnew.test.ts). The route (whatsnew.routes.ts) imports from here.
import { z } from "zod";

// POST /api/whats-new/track body. `slug` is the bulletin post's slug (lowercase
// kebab, matching the client's POSTS list); `event` is the funnel milestone the
// teacher just hit.
export const TrackBody = z.object({
  slug: z.string().min(1).max(80).regex(/^[a-z0-9-]+$/),
  event: z.enum(["open", "ack", "open_lesson"]),
});
export type TrackEvent = z.infer<typeof TrackBody>["event"];

// Which timestamp column an event stamps. "open" stamps none — it only ensures
// the (teacher, post) row exists, and first_opened_at is set once by the
// table's column default (never overwritten on re-open).
export const MILESTONE_COL: Record<TrackEvent, "acked_at" | "opened_lesson_at" | null> = {
  open: null,
  ack: "acked_at",
  open_lesson: "opened_lesson_at",
};
