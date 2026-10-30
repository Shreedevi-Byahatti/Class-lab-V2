/**
 * lib/concepts.ts newConceptCountFor: the child's TopNav "Concepts" badge
 * counts NEW concepts among the lessons the room opened, not the catalogue.
 *
 *   pnpm test:client
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import conceptIndex from "../data/concept-index.generated.json";
import { newConceptCount, newConceptCountFor } from "./concepts";

const tasksOf = (pid: string): string[] =>
  ((conceptIndex as { id: string; tasks: { id: string }[] }[]).find((p) => p.id === pid)?.tasks ?? []).map((t) => `${pid}::${t.id}`);

test("newConceptCountFor: only the concepts the given lessons teach, and only while NEW", () => {
  const none = new Set<string>();
  const all = newConceptCount(none);
  assert.equal(newConceptCountFor(none, []), 0);
  assert.equal(newConceptCountFor(none, ["no-such-lesson"]), 0);
  const one = newConceptCountFor(none, ["blip-l1-hatch"]);
  assert.ok(one > 0, "a lesson with concepts has some new ones before it is played");
  assert.ok(one < all, `scoped (${one}) is far below the catalogue count (${all})`);
  // Opening more lessons never lowers the count; repeated ids count once.
  const four = ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes"];
  assert.ok(newConceptCountFor(none, four) >= one);
  assert.equal(newConceptCountFor(none, ["blip-l1-hatch", "blip-l1-hatch"]), one);
  // Play every step of the lesson: none of its concepts is new any more.
  const done = new Set(tasksOf("blip-l1-hatch"));
  assert.ok(done.size > 0);
  assert.equal(newConceptCountFor(done, ["blip-l1-hatch"]), 0);
  // The teacher's catalogue-wide count is unchanged by this helper.
  assert.equal(newConceptCount(none), all);
});
