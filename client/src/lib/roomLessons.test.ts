/**
 * A classroom's lessons, as the teacher's picker, the room card and a paid
 * child's Home see them. The room's course + grade (curriculumId) comes from
 * the server; everything else is read from the catalog here. The server's
 * allowlist is generated from the same catalog (api/_utils/lessonPolicy.ts),
 * and the parity tests below hold for every paid curriculum and module,
 * including ones published later.
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/roomLessons.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  curriculumModules, moduleLessonChoices, roomPickerGroups, activeOutsideCurriculum,
  curriculumSummary, gradeOutsideCurriculum, paidHomeCurriculum, lessonStatus,
} from "./roomLessons.ts";
import {
  getCourses, getCurricula, getModules, listLessons, isPaidContent, setCatalogSnapshot, type Catalog,
} from "./catalog.ts";
import { selectableModules, setLessonPolicyForTests } from "../../../api/_utils/lessonPolicy.ts";
import { buildPaidPolicy, type PaidPolicy } from "../../../scripts/lib/paid-policy.mjs";

const ids = (moduleId: string) => moduleLessonChoices(moduleId).map((l) => l.projectId);
// The live catalog, rebuilt from the accessor (only catalog.ts may import the artifact).
const CAT: Catalog = { version: 1, courses: getCourses(), curricula: getCurricula(), modules: getModules(), lessons: listLessons(), conceptsUsed: {} };
/** The catalog with some lessons' status changed: a publish or unpublish. */
const catWith = (changes: Record<string, string>): Catalog =>
  ({ ...CAT, lessons: CAT.lessons.map((l) => (l.id in changes ? { ...l, status: changes[l.id] } : l)) });
const policyOf = (cat: Catalog): PaidPolicy => buildPaidPolicy(cat as unknown as Parameters<typeof buildPaidPolicy>[0]);

test("every module in scope with a published lesson is offered; one with only drafts is not", () => {
  assert.deepEqual(curriculumModules("coding-g1-2-paid").map((m) => m.id), ["coding-fundamentals", "teach-the-machine"]);
  assert.deepEqual(curriculumModules("coding-g3-5-paid").map((m) => m.id), ["how-ai-works"]);
  assert.deepEqual(curriculumModules("coding-g6-8-paid").map((m) => m.id), ["build-an-ai-agent"]);
  assert.deepEqual(curriculumModules("no-such-curriculum"), []);
  assert.equal(curriculumModules("coding-g3-5-paid")[0].title, "How AI Actually Works");
});

test("a module lists every published lesson in order, and no draft or teacher-preview lesson", () => {
  const hatch = moduleLessonChoices("how-ai-works");
  assert.equal(hatch.length, 9);
  assert.deepEqual(hatch[0], { n: 1, title: "The Hatch", projectId: "blip-l1-hatch" });
  assert.ok(!ids("teach-the-machine").includes("doodle-l10-expo"), "teacher-preview is held");
  assert.deepEqual(ids("build-an-ai-agent"), ["agent-l1-full-command"], "drafts are held");
  for (const m of ["coding-fundamentals", "how-ai-works", "teach-the-machine", "build-an-ai-agent"]) {
    for (const l of moduleLessonChoices(m)) assert.doesNotMatch(l.title, /^Lesson \d/, "no doubled 'Lesson N ·'");
  }
});

test("the picker shows EVERY module in scope at once, not only the room's own module or L1", () => {
  const ava = roomPickerGroups("coding-g1-2-paid");
  assert.deepEqual(ava.map((g) => g.module.id), ["coding-fundamentals", "teach-the-machine"]);
  assert.equal(ava.flatMap((g) => g.lessons).length, 18);
  assert.equal(roomPickerGroups("coding-g3-5-paid")[0].lessons.length, 9);
  assert.deepEqual(roomPickerGroups(null), []);
});

test("a lesson keeps its catalog number when an earlier one is unpublished", () => {
  try {
    setCatalogSnapshot(catWith({ "blip-l2-feed-it": "draft" }));
    assert.deepEqual(moduleLessonChoices("how-ai-works").slice(0, 2).map((l) => l.n), [1, 3]);
  } finally { setCatalogSnapshot(CAT); }
});

test("D1: an active lesson outside the room's curriculum is flagged, so the teacher is warned", () => {
  assert.equal(activeOutsideCurriculum("coding-g3-5-paid", "tiny-l2-kitchen"), true);
  assert.equal(activeOutsideCurriculum("coding-g3-5-paid", "blip-l1-hatch"), false);
  assert.equal(activeOutsideCurriculum("coding-g1-2-paid", "doodle-l1-two-jobs"), false);
  assert.equal(activeOutsideCurriculum(null, "blip-l1-hatch"), false);
});

test("lesson status: not unlocked is locked, even when it is the room's anchor (a new room)", () => {
  const [hatch1, hatch2] = moduleLessonChoices("how-ai-works");
  const room = (unlocked: string[], completed: string[] = []) => ({ activeId: "blip-l1-hatch", unlocked, completed });
  assert.equal(lessonStatus(hatch1, room([])), "locked", "new room: the anchor is NOT active");
  assert.equal(lessonStatus(hatch1, room(["blip-l1-hatch"])), "active");
  assert.equal(lessonStatus(hatch2, room(["blip-l1-hatch", "blip-l2-feed-it"])), "paused");
  assert.equal(lessonStatus(hatch2, room(["blip-l2-feed-it"], ["blip-l2-feed-it"])), "completed");
});

/** What the picker offers, by module, for every paid curriculum in the catalog. */
const offered = () => Object.fromEntries(getCurricula().filter((c) => c.audience === "paid").map((c) => [
  c.id, Object.fromEntries(roomPickerGroups(c.id).map((g) => [g.module.id, g.lessons.map((l) => l.projectId)])),
]));
/** What the server accepts, by module, from a policy. */
const accepted = (policy: PaidPolicy) => Object.fromEntries(Object.keys(policy.curricula).map((c) => [
  c, Object.fromEntries(selectableModules(c).map((m) => [m, [...policy.modules[m].published]])),
]));

test("picker == server for every paid curriculum and module (both generated from the catalog)", () => {
  assert.deepEqual(offered(), accepted(policyOf(CAT)));
});

test("picker == server after a publish and an unpublish (both read the same status)", () => {
  const changed = catWith({ "agent-l2-structure": "published", "m8-l1-where-ai-helps": "published", "blip-l3-train-test": "draft" });
  const policy = policyOf(changed);
  try {
    setCatalogSnapshot(changed);
    setLessonPolicyForTests(policy);
    assert.deepEqual(offered(), accepted(policy));
    assert.deepEqual(roomPickerGroups("coding-g6-8-paid").map((g) => g.module.id), ["build-an-ai-agent", "ai-inside-your-product"]);
    assert.ok(ids("build-an-ai-agent").includes("agent-l2-structure"));
    assert.ok(!ids("how-ai-works").includes("blip-l3-train-test"));
  } finally { setCatalogSnapshot(CAT); setLessonPolicyForTests(null); }
});

test("every allowed lesson is paid content, so the workspace turns a child away until it is unlocked", () => {
  for (const m of Object.values(policyOf(CAT).modules)) for (const id of m.published) assert.ok(isPaidContent(id), id);
});

test("room card: the course + grade title and n/N unlocked over that curriculum only", () => {
  assert.deepEqual(curriculumSummary("coding-g3-5-paid", ["blip-l1-hatch"]),
    { title: "AI Studio · Grades 3-5", total: 9, unlocked: 1 });
  // an old Tiny unlock in a Hatch room is history, not Hatch progress
  assert.equal(curriculumSummary("coding-g3-5-paid", ["blip-l1-hatch", "tiny-l2-kitchen"])?.unlocked, 1);
  // Grades 1-2 counts both modules
  assert.deepEqual(curriculumSummary("coding-g1-2-paid", ["doodle-l1-two-jobs", "tiny-l1-signal"]),
    { title: "Coding Fundamentals · Grades 1-2", total: 18, unlocked: 2 });
  assert.equal(curriculumSummary("coding-g1-2-paid", undefined)?.unlocked, 0, "a new room: nothing unlocked");
  assert.equal(curriculumSummary(null, ["blip-l1-hatch"]), null);
});

test("D2: a paid child's Home uses the ROOM's curriculum; the grade is only checked", () => {
  // Gus, grade 4, Hatch room: Grades 3-5 (the grade alone used to find no paid curriculum)
  assert.equal(paidHomeCurriculum("coding-g3-5-paid", 4)?.id, "coding-g3-5-paid");
  // Ava, grade 1, Doodle room
  assert.equal(paidHomeCurriculum("coding-g1-2-paid", 1)?.id, "coding-g1-2-paid");
  // a grade outside the band never picks another curriculum
  assert.equal(paidHomeCurriculum("coding-g3-5-paid", 1)?.id, "coding-g3-5-paid");
  assert.equal(gradeOutsideCurriculum(1, "coding-g3-5-paid"), true);
  assert.equal(gradeOutsideCurriculum(4, "coding-g3-5-paid"), false);
  assert.equal(gradeOutsideCurriculum(null, "coding-g3-5-paid"), false);
  assert.equal(gradeOutsideCurriculum(7, "coding-g6-8-paid"), false);
});

test("D2: a session saved before the room's curriculum was sent behaves exactly as before", () => {
  assert.equal(paidHomeCurriculum(undefined, 1)?.id, "coding-g1-2-paid");
  assert.equal(paidHomeCurriculum(undefined, 4), undefined);
  assert.equal(paidHomeCurriculum(undefined, null)?.id, "coding-g1-2-paid");
  assert.equal(paidHomeCurriculum("not-a-curriculum", 1)?.id, "coding-g1-2-paid");
});

test("teacher pages read the room's curriculum, not a hard-coded Coding Fundamentals list", () => {
  const detail = readFileSync(new URL("../pages/RoomDetailPage.tsx", import.meta.url), "utf8");
  const list = readFileSync(new URL("../pages/RoomsListPage.tsx", import.meta.url), "utf8");
  const has = (src: string, re: RegExp) => re.test(src);
  assert.ok(!has(detail, /data\/modules\/coding-fundamentals\.json/), "RoomDetailPage still imports coding-fundamentals.json");
  assert.ok(!has(list, /data\/modules\/coding-fundamentals\.json/), "RoomsListPage still imports coding-fundamentals.json");
  assert.ok(has(detail, /roomPickerGroups\(/), "RoomDetailPage picker does not list roomPickerGroups");
  assert.ok(has(list, /curriculumSummary\(/), "RoomsListPage card does not read curriculumSummary");
  assert.ok(has(list, /unlocked`/), "RoomsListPage card does not say 'unlocked'");
});
