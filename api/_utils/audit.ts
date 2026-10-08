// Fire-and-forget audit log for every write that touches student/teacher
// PII or money. Reads are NOT logged (storage grows linearly with PII
// edits, which is the right shape for forensics + support).
//
// Failure mode: a failed audit write never blocks the response. The
// server logs the error to console and moves on. The audit table is a
// useful complement to console logs, not a replacement.
import { supabaseAdmin } from "./supabase.js";

export type AuditAction =
  | "state.upsert"
  | "play.progress.upsert"
  | "rooms.teacher_progress.upsert"
  | "rooms.create"
  | "rooms.students.add"
  | "rooms.students.regenerate_token"
  | "rooms.archive"
  | "rooms.lesson.set"
  | "rooms.lesson.unlock"
  | "rooms.live_ai.set";

export type AuditOpts = {
  actorUserId: string | null;
  action: AuditAction;
  resourceType: string;
  resourceId: string;
  before?: unknown;
  after?: unknown;
  requestId?: string | null;
};

export function audit(opts: AuditOpts): void {
  void supabaseAdmin
    .from("audit_events")
    .insert({
      actor_user_id: opts.actorUserId,
      action: opts.action,
      resource_type: opts.resourceType,
      resource_id: opts.resourceId,
      before: opts.before ?? null,
      after: opts.after ?? null,
      request_id: opts.requestId ?? null,
    })
    .then(({ error }) => {
      if (error) console.warn("[audit] insert failed:", opts.action, error.message);
    });
}
