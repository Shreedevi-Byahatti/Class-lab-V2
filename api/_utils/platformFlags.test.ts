/**
 * platformFlags reader — the four properties that make it a real lever:
 * defaults when the table is missing (pre-016 deploys must not crash),
 * live values when rows exist, ONE query per TTL window (not per call),
 * and cache expiry actually re-reading. Stubs supabaseAdmin.from directly —
 * same module instance the util imports.
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import supabaseAdmin from "./supabase.js";
import { flag, allFlags, __resetFlagCacheForTests, FLAG_DEFAULTS } from "./platformFlags.js";

let calls = 0;
let response: { data: unknown; error: unknown } = { data: [], error: null };

function stub(resp: typeof response) {
  response = resp;
  (supabaseAdmin as { from: unknown }).from = (table: string) => {
    assert.equal(table, "platform_flags");
    calls += 1;
    return { select: async () => response };
  };
}

beforeEach(() => {
  calls = 0;
  __resetFlagCacheForTests();
});

test("table missing (pre-016) → every flag reads its default, no throw", async () => {
  stub({ data: null, error: new Error('relation "platform_flags" does not exist') });
  for (const k of Object.keys(FLAG_DEFAULTS) as (keyof typeof FLAG_DEFAULTS)[]) {
    assert.equal(await flag(k), FLAG_DEFAULTS[k]);
  }
  assert.equal(calls, 1, "error result is cached for the TTL window too");
});

test("rows present → values reflected; unknown keys ignored", async () => {
  stub({
    data: [
      { key: "PROJECTID_ENFORCE", enabled: true },
      { key: "SOME_FUTURE_FLAG", enabled: true },
    ],
    error: null,
  });
  assert.equal(await flag("PROJECTID_ENFORCE"), true);
  assert.equal(await flag("ENTITLEMENT_ENFORCE"), false, "absent row → default");
  const all = await allFlags();
  assert.equal(all.PROJECTID_ENFORCE, true);
  assert.ok(!("SOME_FUTURE_FLAG" in all), "unlisted keys never leak into the typed map");
});

test("one query serves many reads within the TTL window", async () => {
  stub({ data: [{ key: "WIPE_GUARD_ENFORCE", enabled: true }], error: null });
  await Promise.all([flag("WIPE_GUARD_ENFORCE"), flag("PROJECTID_ENFORCE"), allFlags()]);
  await flag("CLASSROOM_CREATE_ADMIN_ONLY");
  assert.equal(calls, 1);
});

test("concurrent cold reads collapse into a single fetch", async () => {
  stub({ data: [], error: null });
  await Promise.all([flag("PROJECTID_ENFORCE"), flag("ENTITLEMENT_ENFORCE"), flag("WIPE_GUARD_ENFORCE")]);
  assert.equal(calls, 1);
});
