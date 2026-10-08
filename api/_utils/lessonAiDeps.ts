/**
 * The server-side pieces handleLessonAi needs, kept out of lessonAi.ts so that
 * file stays pure and unit-testable (no Supabase import there).
 */
import { supabaseAdmin } from "./supabase.js";
import { flag } from "./platformFlags.js";
import { rateLimit } from "./limits.js";
import { openAiProvider, type Deps, type LessonAiLog, type Provider } from "./lessonAi.js";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export function serverDeps(apiKey: string | undefined): Deps {
  const provider: Provider | null = apiKey ? openAiProvider(apiKey) : null;
  return {
    provider,
    liveFlag: () => flag("LESSON_AI_LIVE"),
    // classes.live_ai_off arrives with migration 022. Until it is applied the
    // select errors, and that MUST read as "not off" (expand-only rollout).
    roomLiveOff: async (classId) => {
      const { data, error } = await supabaseAdmin.from("classes").select("live_ai_off").eq("id", classId).maybeSingle();
      if (error) return false;
      return !!(data as { live_ai_off?: boolean } | null)?.live_ai_off;
    },
    dailyCount: async (studentId) => {
      const since = new Date(Date.now() - DAY).toISOString();
      const { count, error } = await supabaseAdmin
        .from("student_events")
        .select("id", { count: "exact", head: true })
        .eq("student_id", studentId)
        .eq("type", "lesson_ai")
        // Only calls that reached the model count. A refused press (live off,
        // over budget, blocked before the call) must never extend a lock-out.
        .eq("payload->>billable", "true")
        .gte("created_at", since);
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
    hourly: (key, max) => rateLimit(key, max, HOUR),
    now: () => Date.now(),
  };
}

/** Server-only event type: "lesson_ai" is NOT in POST /play/event's enum, so a
 *  student cannot write one. Fire-and-forget, like the ai_call log. */
export function logStudentLessonAi(studentId: string, log: LessonAiLog): void {
  void supabaseAdmin
    .from("student_events")
    .insert({ student_id: studentId, type: "lesson_ai", payload: log })
    .then(({ error }) => { if (error) console.warn("[lesson-ai] event insert failed:", error.message); });
}

/** Teachers have no student_events row; a structured line is their log. */
export function logTeacherLessonAi(userId: string, log: LessonAiLog): void {
  console.info(JSON.stringify({ evt: "lesson_ai_teacher", userId, ...log, prompt: undefined, reply: undefined }));
}
