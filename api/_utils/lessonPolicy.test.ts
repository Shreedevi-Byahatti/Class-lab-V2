/**
 * The server's lesson policy is GENERATED from the catalog (lesson `status`),
 * never a hand list: publishing or unpublishing a lesson is a status change
 * that scripts/gen-catalog.mjs carries into both the teacher picker's catalog
 * and this policy. Offline: no DB, no network.
 */
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import catalog from "../../client/src/data/catalog.generated.json" with { type: "json" };
import { buildPaidPolicy } from "../../scripts/lib/paid-policy.mjs";
import { PAID_POLICY } from "../_generated/paidPolicy.generated.js";
import {
  curriculumLessons, isPublishedLesson, roomCurriculum, selectableModules, setLessonPolicyForTests,
} from "./lessonPolicy.js";

type Cat = Parameters<typeof buildPaidPolicy>[0];
const CAT = catalog as unknown as Cat;
afterEach(() => setLessonPolicyForTests(null));

/** The real catalog with some lessons' status changed: a publish or unpublish. */
function withStatus(changes: Record<string, string>): Cat {
  return { ...CAT, lessons: CAT.lessons.map((l) => (l.id in changes ? { ...l, status: changes[l.id] } : l)) };
}

test("the committed server policy is exactly what the generator builds from the committed catalog", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(PAID_POLICY)), buildPaidPolicy(CAT));
});

test("gen-catalog --check passes: catalog, id-lock and server policy are all fresh", () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const r = spawnSync(process.execPath, ["scripts/gen-catalog.mjs", "--check"], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /server policy/);
});

test("every paid module of a curriculum is listed; only published lessons are allowed", () => {
  assert.deepEqual(PAID_POLICY.curricula["coding-g1-2-paid"], ["coding-fundamentals", "teach-the-machine"]);
  assert.ok(!PAID_POLICY.modules["teach-the-machine"].published.includes("doodle-l10-expo" as never), "teacher-preview is held");
  assert.deepEqual([...PAID_POLICY.modules["ai-inside-your-product"].published], [], "all drafts: nothing allowed");
  assert.deepEqual(selectableModules("coding-g6-8-paid"), ["build-an-ai-agent"], "a module with no published lesson is not selectable");
  assert.deepEqual(selectableModules("coding-g1-2-paid"), ["coding-fundamentals", "teach-the-machine"]);
});

test("draft -> published: a newly published lesson is allowed with no other edit", () => {
  const before = buildPaidPolicy(CAT);
  assert.ok(!before.modules["build-an-ai-agent"].published.includes("agent-l2-structure"));
  const after = buildPaidPolicy(withStatus({ "agent-l2-structure": "published" }));
  assert.deepEqual(after.modules["build-an-ai-agent"].published, ["agent-l1-full-command", "agent-l2-structure"]);
  assert.ok(after.published.includes("agent-l2-structure"));
  setLessonPolicyForTests(after);
  assert.ok(curriculumLessons("coding-g6-8-paid").includes("agent-l2-structure"));
  assert.equal(isPublishedLesson("agent-l2-structure"), true);
});

test("a module whose first lesson is published becomes selectable", () => {
  setLessonPolicyForTests(buildPaidPolicy(withStatus({ "m8-l1-where-ai-helps": "published" })));
  assert.deepEqual(selectableModules("coding-g6-8-paid"), ["build-an-ai-agent", "ai-inside-your-product"]);
});

test("published -> draft or teacher-preview: the lesson is no longer allowed", () => {
  for (const status of ["draft", "teacher-preview"]) {
    setLessonPolicyForTests(buildPaidPolicy(withStatus({ "blip-l2-feed-it": status })));
    assert.ok(!curriculumLessons("coding-g3-5-paid").includes("blip-l2-feed-it"), status);
    assert.equal(isPublishedLesson("blip-l2-feed-it"), false, status);
    assert.equal(isPublishedLesson("blip-l1-hatch"), true);
  }
});

test("a room's course + grade still resolves when its anchor module has nothing published", () => {
  setLessonPolicyForTests(buildPaidPolicy(withStatus(Object.fromEntries(
    PAID_POLICY.modules["how-ai-works"].published.map((id) => [id, "draft"]),
  ))));
  assert.equal(roomCurriculum({ module_id: "how-ai-works", project_id: "blip-l1-hatch" })?.id, "coding-g3-5-paid");
  assert.deepEqual(curriculumLessons("coding-g3-5-paid"), []);
  assert.deepEqual(selectableModules("coding-g3-5-paid"), []);
});

test("demo-only and non-paid lessons are published for the published check, never paid-allowed", () => {
  assert.equal(isPublishedLesson("candy-shop-combos"), true);
  assert.ok(!Object.values(PAID_POLICY.modules).some((m) => (m.published as readonly string[]).includes("candy-shop-combos")));
  assert.equal(isPublishedLesson("no-such-lesson"), false);
});
