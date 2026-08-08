/**
 * policySink — the properties a soak gate depends on: writes the right shape
 * to audit_events, AWAITS the insert (so a gate can trust the result), reports
 * true/false honestly, and NEVER throws into the caller's path.
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { supabaseAdmin } from "./supabase.js";
import { logPolicy } from "./policySink.js";

let lastInsert: Record<string, unknown> | null = null;
let mode: "ok" | "error" | "throw" = "ok";

beforeEach(() => { lastInsert = null; mode = "ok"; });

(supabaseAdmin as { from: unknown }).from = (table: string) => {
  assert.equal(table, "audit_events");
  return {
    insert: async (row: Record<string, unknown>) => {
      if (mode === "throw") throw new Error("network down");
      lastInsert = row;
      return { error: mode === "error" ? { message: "boom" } : null };
    },
  };
};

test("writes the audit_events shape with a policy.<kind> action", async () => {
  const ok = await logPolicy({ kind: "projectid.warn", subject: "robo-v9",
    context: { route: "POST /rooms" }, requestId: "req-1" });
  assert.equal(ok, true);
  assert.equal(lastInsert?.action, "policy.projectid.warn");
  assert.equal(lastInsert?.resource_type, "policy");
  assert.equal(lastInsert?.resource_id, "robo-v9");
  assert.deepEqual(lastInsert?.after, { route: "POST /rooms" });
});

test("insert error → returns false (a gate must not count a dropped warn)", async () => {
  mode = "error";
  assert.equal(await logPolicy({ kind: "wipe.warn", subject: "student-x" }), false);
});

test("thrown error is swallowed → returns false, never propagates", async () => {
  mode = "throw";
  await assert.doesNotReject(async () => {
    const r = await logPolicy({ kind: "entitlement.deny_log", subject: "teacher-y" });
    assert.equal(r, false);
  });
});
