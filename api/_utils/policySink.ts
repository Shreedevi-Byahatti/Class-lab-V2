/**
 * policySink — the durable log that makes safety-soaks readable. (P0.4, amendment A5)
 *
 * THE PROBLEM IT SOLVES: the whole plan's "warn before enforce" discipline
 * (projectId checks, entitlements, wipe-guard) is worthless if the warnings
 * land somewhere unreadable. They land in bare console.warn today, and Vercel
 * runtime logs retain ~hours. "Zero warns over a 5-day soak" cannot be read
 * off logs that don't survive the soak. So policy events go to a DURABLE
 * sink — the existing audit_events table (which, per the envelope measurement,
 * is 89% of the DB and had ZERO readers; we become its first reader, and P1
 * silences its noisy autosave writers + adds retention so it stays queryable).
 *
 * SHAPE: a policy event is just an audit_events row with action='policy.<kind>'.
 * No schema change — audit_events.action is free text (verified: no CHECK).
 *   resource_type = 'policy'
 *   resource_id   = the subject (projectId / teacherId / 'heartbeat' / …)
 *   after         = arbitrary context jsonb
 *
 * DIFFERENCE FROM audit(): audit() is fire-and-forget (a lost forensic row is
 * acceptable). A policy warn is EVIDENCE FOR A GATE, so logPolicy() AWAITS its
 * insert and reports success — a soak that silently dropped its warns would
 * pass vacuously (the exact failure A5 exists to prevent). It still never
 * THROWS into a request path: a sink failure returns false + one warn, so a
 * child's request is never harmed by a logging problem.
 *
 * Not a hot path: warns fire only on the rare off-nominal case (unknown id,
 * unentitled teacher), so the awaited insert costs nothing in the common case.
 */
import { supabaseAdmin } from "./supabase.js";

export type PolicyKind =
  | "projectid.warn"      // P4: an unknown/legacy project id seen at a write route
  | "entitlement.deny_log" // P6: a teacher acted on a course they are not entitled to
  | "wipe.warn"           // P1: an un-hydrated clearing write that WOULD be refused
  | "classroom.admin_gate" // P1: a non-admin attempted to create a type=classroom room (CF-8, D4)
  | "flag.flip"           // P0: a platform_flags change (from flip.mjs)
  | "heartbeat";          // P0: soak liveness proof (see scripts/policy-log.mjs)

export type PolicyEvent = {
  kind: PolicyKind;
  subject: string;            // resource_id: the id/thing the event is about
  context?: Record<string, unknown>;
  actorUserId?: string | null;
  requestId?: string | null;
};

/** Write one policy event to the durable sink. Awaited; never throws.
 *  Returns true iff the row landed — callers that gate on it (soak tooling)
 *  can trust a true, and a false is a loud, logged signal the sink is down. */
export async function logPolicy(ev: PolicyEvent): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin.from("audit_events").insert({
      actor_user_id: ev.actorUserId ?? null,
      action: `policy.${ev.kind}`,
      resource_type: "policy",
      resource_id: ev.subject,
      after: ev.context ?? null,
      request_id: ev.requestId ?? null,
    });
    if (error) {
      console.warn("[policySink] insert failed:", ev.kind, error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.warn("[policySink] threw (swallowed):", (e as Error)?.message ?? e);
    return false;
  }
}
