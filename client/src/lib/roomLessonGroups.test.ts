/**
 * roomLessonGroups (SPEC §9.1, WP3b acceptance), on today's catalog and manifests.
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/roomLessonGroups.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { roomLessonGroups, type RoomLessonGroup } from "./roomLessonGroups.ts";

const BLIP = [
  "blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it",
  "blip-l6-unfair", "blip-l7-ghosts", "blip-l8-ghost-map", "blip-l9-drop-day",
];
const lessonsOf = (groups: RoomLessonGroup[]) => groups.flatMap((g) => g.lessons);
const find = (groups: RoomLessonGroup[], projectId: string | null, moduleId?: string) =>
  groups
    .filter((g) => !moduleId || g.moduleId === moduleId)
    .flatMap((g) => g.lessons)
    .find((l) => l.projectId === projectId);

test("G4 How AI Works room: one group, blip-l1..l9 all selectable, the L10 placeholder listed but not for students, nothing from Grades 1-2", () => {
  const groups = roomLessonGroups(
    { projectId: "blip-l3-train-test", unlocked: ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test"], modules: ["how-ai-works"] },
    [4, 4, 4, 4],
  );
  assert.deepEqual(groups.map((g) => [g.moduleId, g.gradeBand]), [["how-ai-works", "3-5"]]);
  const ids = lessonsOf(groups).map((l) => l.projectId);
  // The manifest's capstone slot (row 10, "Final project") is a placeholder
  // with no lesson file yet (WP2): listed, never pickable.
  assert.deepEqual(ids, [...BLIP, null]);
  assert.ok(lessonsOf(groups).filter((l) => l.projectId).every((l) => l.selectable), "every blip lesson is selectable");
  const l10 = lessonsOf(groups)[9];
  assert.deepEqual([l10.n, l10.title, l10.selectable, l10.status], [10, "Final project", false, "not-for-students"]);
  assert.deepEqual(lessonsOf(groups).map((l) => l.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  // The Grades 1-2 lessons a teacher must never give this room are not offered at all.
  assert.equal(find(groups, "doodle-l10-expo"), undefined);
  assert.equal(find(groups, "tiny-l1-signal"), undefined);
  assert.ok(!lessonsOf(groups).some((l) => l.title === "Home at Last"), "tiny-l10 placeholder absent");
});

test("statuses: active, opened, not-opened", () => {
  const groups = roomLessonGroups(
    { projectId: "blip-l3-train-test", unlocked: ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test"], modules: ["how-ai-works"] },
    [4],
  );
  assert.equal(find(groups, "blip-l3-train-test")?.status, "active");
  assert.equal(find(groups, "blip-l1-hatch")?.status, "opened");
  assert.equal(find(groups, "blip-l2-feed-it")?.status, "opened");
  assert.equal(find(groups, "blip-l4-new-eyes")?.status, "not-opened");
  assert.equal(groups[0].title, "How AI Actually Works");
});

test("Grades 1-2 room: doodle-l10 (teacher preview) and tiny-l10 (placeholder) are listed but not for students", () => {
  const groups = roomLessonGroups(
    { projectId: "tiny-l2-kitchen", unlocked: ["tiny-l1-signal", "tiny-l2-kitchen"], modules: ["coding-fundamentals"] },
    [1, 2],
  );
  // Both modules of the touched curriculum, in curriculum order.
  assert.deepEqual(groups.map((g) => g.moduleId), ["coding-fundamentals", "teach-the-machine"]);
  assert.ok(groups.every((g) => g.gradeBand === "1-2"));

  const doodle10 = find(groups, "doodle-l10-expo");
  assert.ok(doodle10, "doodle-l10-expo is listed");
  assert.equal(doodle10.selectable, false);
  assert.equal(doodle10.status, "not-for-students");

  const tiny10 = groups[0].lessons.find((l) => l.n === 10);
  assert.ok(tiny10, "tiny L10 row is listed");
  // The manifest names the slot's id, but no lesson file or catalog entry exists.
  assert.equal(tiny10.projectId, "tiny-l10-capstone");
  assert.equal(tiny10.selectable, false);
  assert.equal(tiny10.status, "not-for-students");

  // Every published doodle lesson is pickable even though none is opened yet.
  const doodle = groups[1].lessons.filter((l) => l.n <= 9);
  assert.ok(doodle.every((l) => l.selectable && l.status === "not-opened"));
});

test("teacher-preview lessons are never selectable, in any status", () => {
  // Even if the room somehow sits on it, a teacher-preview lesson stays unpickable.
  const groups = roomLessonGroups({ projectId: "doodle-l10-expo", unlocked: ["doodle-l10-expo"], modules: [] }, []);
  const row = find(groups, "doodle-l10-expo");
  assert.ok(row);
  assert.equal(row.selectable, false);
  for (const l of lessonsOf(groups)) {
    if (l.projectId === null) continue;
    const notForStudents = l.projectId === "doodle-l10-expo" || l.projectId === "tiny-l10-capstone";
    assert.equal(l.selectable, !notForStudents, `${l.projectId} selectable`);
  }
});

test("mixed room (Grade 4 + Grade 7): grouped by module, each with its grade band", () => {
  const groups = roomLessonGroups(
    { projectId: "agent-l2-structure", unlocked: ["blip-l1-hatch", "agent-l1-full-command", "agent-l2-structure"], modules: ["how-ai-works", "build-an-ai-agent"] },
    [4, 7],
  );
  // Active lesson's curriculum first, then the other touched curriculum.
  assert.deepEqual(
    groups.map((g) => [g.moduleId, g.gradeBand]),
    [["build-an-ai-agent", "6-8"], ["ai-inside-your-product", "6-8"], ["how-ai-works", "3-5"]],
  );
  assert.equal(find(groups, "agent-l2-structure")?.status, "active");
  assert.equal(find(groups, "agent-l1-full-command")?.status, "opened");
  assert.equal(find(groups, "blip-l1-hatch")?.status, "opened");
  assert.equal(find(groups, "m8-l1-where-ai-helps")?.status, "not-opened");
  assert.equal(groups.find((g) => g.moduleId === "build-an-ai-agent")?.lessons.length, 10);
  // Every G3-8 lesson that has a file is published and pickable; the only
  // other row is How AI Works' L10 placeholder (no file yet).
  assert.ok(lessonsOf(groups).filter((l) => l.projectId).every((l) => l.selectable), "every G3-8 lesson listed is published");
  assert.deepEqual(lessonsOf(groups).filter((l) => !l.projectId).map((l) => [l.n, l.status]), [[10, "not-for-students"]]);
});

test("roster grades alone pull in their band; K and null add nothing", () => {
  const g7 = roomLessonGroups({ projectId: "blip-l1-hatch", unlocked: ["blip-l1-hatch"], modules: [] }, [7, 0, null]);
  assert.deepEqual(g7.map((g) => g.moduleId), ["how-ai-works", "build-an-ai-agent", "ai-inside-your-product"]);
  const k = roomLessonGroups({ projectId: "blip-l1-hatch", unlocked: [], modules: [] }, [0, null]);
  assert.deepEqual(k.map((g) => g.moduleId), ["how-ai-works"]);
});

test("unknown ids, unknown modules and demo-only lessons are dropped silently", () => {
  const groups = roomLessonGroups(
    { projectId: "robo-big-day-out", unlocked: ["no-such-lesson", "tiny-l3-climb"], modules: ["game-maker", "robo-adventures"] },
    [],
  );
  assert.deepEqual(groups, []);
});

test("tiny-l1-signal (demo AND paid) resolves to its paid module, not coding-taster", () => {
  const groups = roomLessonGroups({ projectId: "tiny-l1-signal", unlocked: ["tiny-l1-signal"], modules: [] }, [4]);
  assert.deepEqual(groups.map((g) => g.moduleId), ["coding-fundamentals", "teach-the-machine", "how-ai-works"]);
  assert.equal(find(groups, "tiny-l1-signal", "coding-fundamentals")?.status, "active");
});
