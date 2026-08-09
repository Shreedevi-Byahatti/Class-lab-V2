/**
 * wipe-guard decision logic (P1.1). Pure Set membership, so it runs headless
 * under `node --import tsx --test` with no DOM/Blockly/store. Excluded from the
 * client tsconfig (see client/tsconfig.json) so it never enters the app build.
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  mayPersist,
  markHydrated,
  beginResetIntent,
  endResetIntent,
  noteBlocked,
  takePendingFlush,
  wipeGuardBlockedCount,
  __resetWipeGuardForTests,
} from "./wipeGuard";

beforeEach(() => __resetWipeGuardForTests());

test("blocks a save before the project is hydrated — the clobber window", () => {
  // Fresh ensureProject'd row, loadProject not yet settled: a save here would
  // write the empty placeholder over good server state.
  assert.equal(mayPersist("p1"), false);
});

test("allows saves once hydrated (loadProject settled)", () => {
  markHydrated("p1");
  assert.equal(mayPersist("p1"), true);
});

test("hydration is per-project (opening p1 does not unlock p2's saves)", () => {
  markHydrated("p1");
  assert.equal(mayPersist("p1"), true);
  assert.equal(mayPersist("p2"), false);
});

test("reset intent lets resetProject clear an un-hydrated row", () => {
  assert.equal(mayPersist("p1"), false);
  beginResetIntent("p1");
  assert.equal(mayPersist("p1"), true); // the deliberate empty-clear is allowed
  endResetIntent("p1");
  assert.equal(mayPersist("p1"), true); // beginResetIntent also marks hydrated → stays saveable
});

test("noteBlocked increments the observability counter", () => {
  assert.equal(wipeGuardBlockedCount(), 0);
  noteBlocked("p1");
  noteBlocked("p1");
  assert.equal(wipeGuardBlockedCount(), 2);
});

test("takePendingFlush replays a blocked save exactly once after hydration (W1)", () => {
  noteBlocked("p1");       // a save was blocked while un-hydrated
  markHydrated("p1");      // loadProject then settles
  assert.equal(takePendingFlush("p1"), true);  // flush it once
  assert.equal(takePendingFlush("p1"), false); // ...and only once
});

test("takePendingFlush is false when nothing was blocked (no extra write on the common path)", () => {
  markHydrated("p1");
  assert.equal(takePendingFlush("p1"), false);
});
