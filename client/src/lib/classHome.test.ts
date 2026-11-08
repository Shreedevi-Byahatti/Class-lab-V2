/** A paid child's front door (H-02), headless: `node --import tsx --test`.
 *  paidMayEnter is the rule ProjectWorkspacePage applies to a typed or
 *  bookmarked URL, and the same rule the server applies to every save
 *  (play.routes.ts lessonLocked): paid content the room unlocked, nothing else. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { paidMayEnter, classLessons } from "./classHome";
import { getLesson } from "./catalog";

const AVA_UNLOCKED = ["doodle-l1-two-jobs", "doodle-l2-teach-it"];

test("a paid child may enter the class lessons their room unlocked", () => {
  assert.equal(paidMayEnter("doodle-l1-two-jobs", AVA_UNLOCKED), true, "L1 history");
  assert.equal(paidMayEnter("doodle-l2-teach-it", AVA_UNLOCKED), true, "the live L2");
});

test("a LOCKED class lesson is refused (direct-link lock)", () => {
  assert.equal(paidMayEnter("doodle-l3-tester", AVA_UNLOCKED), false);
  assert.equal(paidMayEnter("doodle-l2-teach-it", []), false, "a new room: nothing unlocked, even L2");
});

test("H-02: a DEMO-only lesson is refused for a paid child, K-2 and non-K-2 alike", () => {
  for (const demo of ["robo-big-day-out", "fix-robos-rocket", "world-cup-penalties"]) {
    if (!getLesson(demo)) continue;
    assert.equal(getLesson(demo)!.memberships.some((m) => m.audience === "paid"), false, `${demo} is demo-only`);
    assert.equal(paidMayEnter(demo, AVA_UNLOCKED), false, demo);
  }
  // Even if a demo id were somehow in the unlock list, it is not paid content.
  assert.equal(paidMayEnter("robo-big-day-out", [...AVA_UNLOCKED, "robo-big-day-out"]), false);
});

test("another course + grade's paid lesson is refused unless this room unlocked it", () => {
  assert.equal(paidMayEnter("blip-l1-hatch", AVA_UNLOCKED), false);
});

test("the door and Home agree: every lesson Home offers a paid child passes paidMayEnter", () => {
  const unlocked = ["doodle-l1-two-jobs", "doodle-l2-teach-it", "tiny-l1-signal"];
  const offered = classLessons({ curriculumId: "coding-g1-2-paid", projectId: "doodle-l2-teach-it", unlocked }).map((c) => c.lesson.id);
  assert.ok(offered.length === 3, offered.join(","));
  for (const id of offered) assert.equal(paidMayEnter(id, unlocked), true, id);
});
