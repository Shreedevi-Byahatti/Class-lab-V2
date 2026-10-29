/** Module 8 "Hatch's Voice" Studio boards (batch 8.1: Lesson 1 only). A trainer
 *  step with `stageConfig.buddy` mounts BuddyStage instead of the bench. */
export const BUDDY_BOARDS = ["two-buddies", "check-the-claim", "fix-the-job", "my-buddy", "vague-vs-clear", "clashing-asks", "my-request", "pack-notes", "in-and-out", "conflict-notes", "claim-check", "wrong-proof", "check-mine", "fake-citation", "my-checklist", "rule-card", "wait-or-go", "two-scenarios", "stress-test", "no-wait-card", "repair-release", "learner-test", "version-mixup", "final-buddy"] as const;
export type BuddyBoardId = (typeof BUDDY_BOARDS)[number];

/** Lessons with `preview: "simulation"` (validate-lessons keeps this list and
 *  the JSON in step). A student session may open one ONLY in a dev build: the
 *  buddy route is student-only, and this is how its owned board is exercised
 *  locally. Production builds compile the allowance out. */
export const SIMULATION_PREVIEW_LESSONS: ReadonlySet<string> = new Set(["voice-l1-hatchs-voice", "voice-l2-say-what", "voice-l3-context", "voice-l4-check", "voice-l5-sounds-right", "voice-l6-rules", "voice-l7-break-repair", "voice-l8-learner"]);
export const devPreviewOpensForStudent = (projectId: string): boolean =>
  import.meta.env.DEV && SIMULATION_PREVIEW_LESSONS.has(projectId);
