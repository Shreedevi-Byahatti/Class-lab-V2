// How many credits a PAID student receives for each lesson shared with them.
//
// Paid credits are granted per lesson, not as a starting wallet: when a
// teacher unlocks a lesson for a paid room, every student in it gets that
// lesson's credits once (studentCredits.ts ensureGrants, key
// "lesson-grant:<lessonId>"). Sharing a whole module therefore grants
// (number of its lessons) × (credits per lesson), for any number of lessons.
//
// Demo students are NOT covered here: they keep the one-off 25-credit
// starter (one demo lesson). Paid students get no starter (Suneet,
// 2026-10-05).
//
// Changing a number later: edit DEFAULT or add an override below. It applies
// to every student whose grant for that lesson has not been written yet; a
// grant already written is never changed or taken back (the key is per
// lesson). To change a whole module, list each of its lessons.

/** Credits per shared lesson unless overridden (Suneet, 2026-10-05: 25 for
 *  now, revisit with production data from real student attempts). */
export const DEFAULT_LESSON_CREDITS = 25;

/** Per-lesson overrides, by lesson id. Empty today. Example:
 *  { "blip-l8-ghost-map": 40 } */
export const LESSON_CREDITS: Readonly<Record<string, number>> = {};

export function creditsForLesson(lessonId: string): number {
  return LESSON_CREDITS[lessonId] ?? DEFAULT_LESSON_CREDITS;
}
