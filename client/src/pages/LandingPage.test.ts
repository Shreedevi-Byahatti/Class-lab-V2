// A paid student's Home, rendered for real (react-dom in a jsdom window), held
// to the product rule (Suneet, 2026-11-03): every published paid module for the
// classroom's course + grade is AVAILABLE (shown as an outline), a classroom is
// not bound to one module, and every LESSON is locked until the teacher unlocks
// it for the room. So the child may ENTER only unlocked lessons, sees the rest
// locked, keeps every earlier lesson and its progress after a module switch,
// and never sees another course or grade's modules. Synthetic learners shaped
// like the staging QA fixtures; every fetch rejects (no network).
// Run: `node --import tsx --test` with the client tsconfig.
import { test } from "node:test";
import assert from "node:assert/strict";
import { installDom } from "../lib/testDom.mjs";

installDom();
const { createElement, act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { MemoryRouter } = await import("react-router-dom");
const { useStore } = await import("../store");
const { getLesson, setCatalogSnapshot, getCourses, getCurricula, getModules, listLessons, getConcept } = await import("../lib/catalog");
// The generated catalog, read back through its accessor (the only module
// allowed to import the artifact itself, scripts/gen-catalog.mjs import rule).
const generated: Parameters<typeof setCatalogSnapshot>[0] = {
  version: 1,
  courses: getCourses(),
  curricula: getCurricula(),
  modules: getModules(),
  lessons: listLessons(),
  conceptsUsed: Object.fromEntries(
    [...new Set(listLessons().flatMap((l) => l.concepts))].flatMap((id) => {
      const c = getConcept(id);
      return c ? [[id, c]] : [];
    }),
  ),
};
const { LandingPage } = await import("./LandingPage");

type Learner = {
  name: string;
  grade: number;
  type: "paid" | "demo";
  projectId: string;
  unlocked: string[];
  curriculumId?: string | null;
};
const project = (id: string, p: { done?: number; current?: string | null; completedAt?: number; startedAt?: number }) => {
  const total = getLesson(id)!.taskCount;
  return {
    projectId: id,
    completedTaskIds: Array.from({ length: Math.min(p.done ?? 0, total) }, (_, i) => `t${i}`),
    wonTaskIds: [],
    currentTaskId: p.current ?? null,
    totalElapsedMs: p.done ? 60_000 : 0,
    completedAt: p.completedAt ?? null,
    startedAt: p.startedAt ?? 1,
  };
};

type Home = {
  text: string;
  /** Lesson ids a child can open from Home (every /projects/<id> link). */
  enter: Set<string>;
  /** Lesson ids shown locked in the outline (plain text, not links). */
  locked: Set<string>;
  /** Outline module ids, in page order. */
  modules: string[];
  chip: (label: string) => number;
  hero: string;
  /** The waiting-for-teacher card's text, or "" when there is none. */
  waiting: string;
  /** The line under the greeting. */
  sub: string;
  /** What LEADS the page: the first of the waiting card / hero strip in page
   *  order ("waiting" | "hero:<lesson title>" | ""). */
  primary: string;
};
function home(learner: Learner | null, projects: Record<string, unknown> = {}): Home {
  localStorage.clear();
  if (learner) {
    localStorage.setItem("classlab_student_token", "synthetic-test-token-not-real");
    localStorage.setItem("classlab_student_info", JSON.stringify({ id: `stu-${learner.name}`, classId: "room-test", ...learner }));
  }
  useStore.setState({ projects } as never);
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => root.render(createElement(MemoryRouter, null, createElement(LandingPage))));
  const text = el.innerHTML.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
  const out: Home = {
    text,
    enter: new Set([...el.querySelectorAll("a[href^='/projects/']")].map((a) => a.getAttribute("href")!.slice("/projects/".length))),
    locked: new Set([...el.querySelectorAll("[data-locked]")].map((s) => s.getAttribute("data-locked")!)),
    modules: [...el.querySelectorAll("[data-module]")].map((m) => m.getAttribute("data-module")!),
    chip: (label) => Number(new RegExp(`${label} (\\d+)`).exec(text)?.[1]),
    hero: el.querySelector(".rstrip")?.textContent ?? "",
    waiting: el.querySelector('[data-testid="class-waiting"]')?.textContent ?? "",
    sub: el.querySelector(".pg-sub")?.textContent ?? "",
    primary: (() => {
      const first = el.querySelector('[data-testid="class-waiting"], .rstrip');
      if (!first) return "";
      return first.matches(".rstrip") ? `hero:${first.querySelector(".rs-title")?.textContent ?? ""}` : "waiting";
    })(),
  };
  act(() => root.unmount());
  el.remove();
  return out;
}

const AVA: Learner = { name: "QA Ava", grade: 1, type: "paid", projectId: "doodle-l1-two-jobs", unlocked: ["doodle-l1-two-jobs"], curriculumId: "coding-g1-2-paid" };
const GUS: Learner = { name: "QA Gus", grade: 4, type: "paid", projectId: "blip-l1-hatch", unlocked: ["blip-l1-hatch"], curriculumId: "coding-g3-5-paid" };
// Same grade as Ava, the other Grade 1-2 paid module.
const TIA: Learner = { name: "QA Tia", grade: 1, type: "paid", projectId: "tiny-l2-kitchen", unlocked: ["tiny-l1-signal", "tiny-l2-kitchen"], curriculumId: "coding-g1-2-paid" };
const title = (id: string) => getLesson(id)!.title;

test("Ava: her unlocked lesson leads Home; both Grade 1-2 modules are available; the rest is locked", () => {
  const h = home(AVA);
  assert.ok(h.hero.includes("Your class lesson") && h.hero.includes(title("doodle-l1-two-jobs")), `hero: ${h.hero}`);
  assert.ok(h.enter.has("doodle-l1-two-jobs"));
  assert.deepEqual(h.modules, ["teach-the-machine", "coding-fundamentals"], "both G1-2 paid modules, the room's current one first");
  assert.ok(h.locked.has("doodle-l2-teach-it") && !h.enter.has("doodle-l2-teach-it"), "Lesson 2 is shown locked, not enterable");
  assert.ok(h.locked.has("tiny-l1-signal") && !h.enter.has("tiny-l1-signal"), "the other module is available but locked");
  assert.ok(!h.modules.includes("how-ai-works"), "no Grade 3-5 module");
  assert.ok(!h.locked.has("doodle-l10-expo") && !h.enter.has("doodle-l10-expo"), "a teacher-preview lesson is not listed");
});

test("Ava, mid-lesson: Home resumes Doodle L1 at the right step and counts it in progress", () => {
  const h = home(AVA, { "doodle-l1-two-jobs": project("doodle-l1-two-jobs", { done: 3, current: "t3" }) });
  assert.ok(h.hero.includes("Pick up where you left off"));
  assert.ok(h.hero.includes(`Next up: step 4 of ${getLesson("doodle-l1-two-jobs")!.taskCount}`));
  assert.equal(h.chip("In progress"), 1);
  assert.equal(h.chip("Completed"), 0);
});

test("Ava, after finishing (and the accidental Robo start): Doodle L1 shows as Completed 1", () => {
  const h = home(AVA, {
    "doodle-l1-two-jobs": project("doodle-l1-two-jobs", { done: 13, completedAt: 2, startedAt: 1 }),
    "robo-big-day-out": project("robo-big-day-out", { current: "wake-up", startedAt: 3 }),
  });
  assert.ok(h.enter.has("doodle-l1-two-jobs") && h.text.includes("COMPLETED"));
  // Ava's real staging state: L1 done, L2 still locked. Home says she is
  // waiting for the teacher, ahead of the demo she started by accident.
  assert.ok(h.waiting.includes("Your teacher will open your next lesson soon"), `waiting: ${h.waiting}`);
  assert.equal(h.hero, "", "the accidental demo does not lead a paid child's Home");
  assert.ok(!h.enter.has("robo-big-day-out"), "a paid Home lists no demo card");
  assert.equal(useStore.getState().projects["robo-big-day-out"]?.currentTaskId, "wake-up", "its saved progress is untouched");
  assert.equal(h.chip("Completed"), 1);
  assert.equal(h.chip("In progress"), 0, "only class lessons are counted");
  assert.equal(h.chip("All"), 1);
});

test("REGRESSION Ava after L1 + accidental Robo: waiting-for-teacher owns the primary spot, Robo never leads", () => {
  // Ava's exact staging state: Doodle L1 complete (13/13), only L1 unlocked,
  // and a Robo demo entry started by a misrouted tap (S-24), most recent.
  const h = home(AVA, {
    "doodle-l1-two-jobs": project("doodle-l1-two-jobs", { done: 13, completedAt: 2, startedAt: 1 }),
    "robo-big-day-out": project("robo-big-day-out", { current: "wake-up", startedAt: 3 }),
  });
  assert.equal(h.primary, "waiting", `the page must lead with the waiting card, led with: ${h.primary || "nothing"}`);
  assert.equal(h.hero, "", "no hero strip at all: no 'Pick up where you left off · Robo'");
  assert.ok(!h.text.includes("Pick up where you left off"));
  assert.ok(h.waiting.includes("Your teacher will open your next lesson soon"));
  assert.ok(!h.sub.includes("Pick a project"), `the greeting does not contradict waiting: ${h.sub}`);
  assert.ok(!h.enter.has("robo-big-day-out"), "Robo is not offered on a paid Home");
  assert.ok(!h.text.includes("All 1 projects complete"), "no 'all done' banner competing with the waiting card");
});

test("REGRESSION zero-unlock paid child with a demo in progress: waiting leads, greeting agrees", () => {
  const h = home({ ...AVA, unlocked: [] }, { "robo-big-day-out": project("robo-big-day-out", { current: "wake-up", startedAt: 3 }) });
  assert.equal(h.primary, "waiting");
  assert.equal(h.hero, "", "no demo hero strip under the waiting card");
  assert.ok(h.waiting.includes("Your teacher will open your first lesson soon"));
  assert.equal(h.sub, "Your teacher opens your class lessons. Everything you make goes into your portfolio.");
  assert.ok(!h.enter.has("robo-big-day-out"), "no demo card for a paid child");
  assert.ok(!h.text.includes("demos arrive soon"), "and no 'new demos' panel in its place");
});

test("H-02: a new paid learner's Home offers ONLY their class: no demo card from any grade or course", () => {
  const h = home(AVA);
  const demoLinks = [...h.enter].filter((id) => !getLesson(id)?.memberships.some((m) => m.audience === "paid"));
  assert.deepEqual(demoLinks, [], `demo cards on a paid Home: ${demoLinks.join(", ")}`);
  assert.deepEqual([...h.enter], ["doodle-l1-two-jobs"], "only the unlocked class lesson is enterable");
  assert.equal(h.chip("All"), 1);
  // Gus too: Grades 3-5, other course band.
  const g = home(GUS);
  assert.deepEqual([...g.enter], ["blip-l1-hatch"]);
});

test("H-02: the teacher's Home still lists the demo projects", () => {
  const h = home(null);
  assert.ok(h.enter.has("robo-big-day-out") && h.enter.size > 5, `teacher demo links: ${h.enter.size}`);
});

test("when there IS an unlocked class lesson, it leads (not the waiting card, not a demo)", () => {
  const h = home(AVA, { "robo-big-day-out": project("robo-big-day-out", { current: "wake-up", startedAt: 3 }) });
  assert.equal(h.primary, `hero:${title("doodle-l1-two-jobs")}`);
  assert.equal(h.waiting, "");
});

test("Ava advances: when the teacher unlocks Lesson 2, Home offers it next and it becomes enterable", () => {
  const h = home({ ...AVA, unlocked: ["doodle-l2-teach-it", "doodle-l1-two-jobs"] }, { "doodle-l1-two-jobs": project("doodle-l1-two-jobs", { done: 13, completedAt: 2 }) });
  assert.ok(h.hero.includes(title("doodle-l2-teach-it")), `hero: ${h.hero}`);
  assert.ok(h.enter.has("doodle-l2-teach-it") && !h.locked.has("doodle-l2-teach-it"));
});

test("a module switch keeps every earlier lesson and its progress", () => {
  // The G6-8 contract: classes.module_id is the FIXED anchor, so the room's
  // curriculumId does not move. The teacher picking Coding Fundamentals moves
  // the ACTIVE lesson (projectId) and unlocks its Lesson 1; Doodle L1 stays unlocked.
  const h = home(
    { ...AVA, curriculumId: "coding-g1-2-paid", projectId: "tiny-l1-signal", unlocked: ["doodle-l1-two-jobs", "tiny-l1-signal"] },
    { "doodle-l1-two-jobs": project("doodle-l1-two-jobs", { done: 13, completedAt: 2 }) },
  );
  assert.ok(h.enter.has("doodle-l1-two-jobs"), "the finished Doodle lesson is still on Home");
  assert.ok(h.text.includes("COMPLETED"), "with its completed badge");
  assert.equal(h.chip("Completed"), 1, "and still counted as completed");
  assert.ok(h.enter.has("tiny-l1-signal"));
  assert.ok(h.hero.includes(title("tiny-l1-signal")), `the new active lesson leads: ${h.hero}`);
  assert.equal(h.modules[0], "coding-fundamentals", "the module holding the active lesson leads the outline");
  assert.ok(h.modules.includes("teach-the-machine"), "the earlier module stays available");
  assert.ok(h.locked.has("doodle-l2-teach-it") && !h.enter.has("doodle-l2-teach-it"), "its locked lessons stay locked");
  assert.ok(!h.modules.includes("how-ai-works"), "the anchor still scopes the cohort to Grade 1-2");
  assert.equal(h.waiting, "", "the new module's unlocked lesson is ready, nothing to wait for");
});

test("a new paid classroom with ZERO unlocked lessons: nothing is enterable, every module is locked", () => {
  const h = home({ ...AVA, unlocked: [] });
  assert.equal([...h.enter].filter((id) => getLesson(id)?.memberships.some((m) => m.audience === "paid")).length, 0, "no paid lesson is a link");
  assert.ok(!h.hero.includes("Your class lesson"));
  assert.deepEqual(h.modules, ["teach-the-machine", "coding-fundamentals"]);
  assert.ok(h.locked.has("doodle-l1-two-jobs"), "even Lesson 1 waits for the teacher");
  assert.ok(h.text.includes("Your teacher opens these lessons"));
  assert.ok(h.waiting.includes("Your teacher will open your first lesson soon"), `waiting: ${h.waiting}`);
});

test("Gus, Grade 4: Hatch L1 is enterable; only how-ai-works is available; no Grade 1-2 module", () => {
  const h = home(GUS);
  assert.ok(h.enter.has("blip-l1-hatch"));
  assert.equal(h.waiting, "", "an unlocked lesson to start: no waiting card");
  assert.ok(h.hero.includes(title("blip-l1-hatch")));
  assert.deepEqual(h.modules, ["how-ai-works"]);
  assert.ok(!h.enter.has("doodle-l1-two-jobs") && !h.locked.has("doodle-l1-two-jobs"));
});

test("the ROOM's course + grade wins over the child's own grade (grade is only checked)", () => {
  // A child recorded as Grade 1 in a Grades 3-5 room still sees that room's modules.
  const h = home({ ...GUS, grade: 1 });
  assert.deepEqual(h.modules, ["how-ai-works"]);
  assert.ok(h.enter.has("blip-l1-hatch"));
  assert.ok(!h.modules.includes("teach-the-machine"));
});

test("same grade, other module: a Coding Fundamentals child cannot enter a Teach the Machine lesson", () => {
  const h = home(TIA);
  assert.ok(h.enter.has("tiny-l1-signal") && h.enter.has("tiny-l2-kitchen"));
  assert.ok(!h.enter.has("doodle-l1-two-jobs"), "no link into a lesson the room never unlocked");
  assert.ok(h.locked.has("doodle-l1-two-jobs"), "it shows only as locked in the available module");
  assert.equal(h.modules[0], "coding-fundamentals");
  assert.ok(!h.hero.includes(title("doodle-l1-two-jobs")));
});

test("an older session with no curriculumId takes the cohort from the active lesson", () => {
  const { curriculumId: _drop, ...old } = AVA;
  const h = home(old);
  assert.ok(h.enter.has("doodle-l1-two-jobs"));
  assert.deepEqual([...h.modules].sort(), ["coding-fundamentals", "teach-the-machine"]);
});

test("unknown cohort (no module, no paid active lesson, nothing unlocked): no outline at all", () => {
  const h = home({ name: "QA Kim", grade: 1, type: "paid", projectId: "robo-big-day-out", unlocked: [] });
  assert.deepEqual(h.modules, [], "never another course or grade's modules");
  assert.equal(h.locked.size, 0);
});

test("demo mode is unchanged: one linked project, no class lessons, no outline, no grid", () => {
  const h = home({ name: "QA Dee", grade: 1, type: "demo", projectId: "robo-big-day-out", unlocked: [] });
  assert.ok(h.text.includes(title("robo-big-day-out")));
  assert.ok(h.text.includes("Your teacher picked this project for you"));
  assert.deepEqual(h.modules, []);
  assert.ok(!h.text.includes("Not started"), "demo mode has no status chips");
  assert.equal(h.waiting, "", "demo mode never waits for a teacher");
});

test("teacher view: no class outline and no paid lesson links in the grid", () => {
  const h = home(null);
  assert.deepEqual(h.modules, []);
  assert.equal(h.waiting, "");
  assert.ok(!h.enter.has("doodle-l1-two-jobs"));
});

// Publication is a STATUS in each project JSON, copied into the generated
// catalog artifact by scripts/gen-catalog.mjs (`status: p.status ?? "published"`).
// Home reads only that artifact, so a source push that flips a status changes
// Home with no list to edit. These flip statuses on the real generated catalog
// (the catalog's own swap hook) and restore it afterwards.
function withStatus(changes: Record<string, string>, fn: () => void) {
  const next = { ...generated, lessons: generated.lessons.map((l) => (l.id in changes ? { ...l, status: changes[l.id] } : l)) };
  setCatalogSnapshot(next);
  try {
    fn();
  } finally {
    setCatalogSnapshot(generated);
  }
}
const G7: Learner = { name: "QA Zed", grade: 7, type: "paid", projectId: "agent-l1-full-command", unlocked: ["agent-l1-full-command"], curriculumId: "coding-g6-8-paid" };

for (const to of ["draft", "teacher-preview"]) {
  test(`publication: published → ${to} stops new entry to a previously unlocked lesson, history kept`, () => {
    const done = { "doodle-l1-two-jobs": project("doodle-l1-two-jobs", { done: 13, completedAt: 2 }) };
    withStatus({ "doodle-l1-two-jobs": to }, () => {
      const h = home(AVA, done);
      assert.ok(!h.enter.has("doodle-l1-two-jobs"), "no link into an unpublished lesson, unlocked or not");
      assert.ok(!h.locked.has("doodle-l1-two-jobs"), "and not listed in the outline");
      assert.equal(useStore.getState().projects["doodle-l1-two-jobs"]?.completedTaskIds.length, 13, "stored progress untouched");
    });
    // Re-published: the same unlock and history come straight back.
    const back = home(AVA, done);
    assert.ok(back.enter.has("doodle-l1-two-jobs"));
    assert.equal(back.chip("Completed"), 1);
  });
}

test("publication: draft/teacher-preview → published makes an unlocked lesson enterable", () => {
  const before = home({ ...AVA, unlocked: ["doodle-l1-two-jobs", "doodle-l10-expo"] });
  assert.ok(!before.enter.has("doodle-l10-expo") && !before.locked.has("doodle-l10-expo"), "teacher-preview today: hidden");
  withStatus({ "doodle-l10-expo": "published" }, () => {
    const h = home({ ...AVA, unlocked: ["doodle-l1-two-jobs", "doodle-l10-expo"] });
    assert.ok(h.enter.has("doodle-l10-expo"), "published + unlocked: enterable");
  });
});

test("publication: a module with no published lesson is not shown; publishing one lesson makes it appear", () => {
  // Grades 6-8 today: build-an-ai-agent has 1 published lesson, ai-inside-your-product has none.
  const today = home(G7);
  assert.deepEqual(today.modules, ["build-an-ai-agent"]);
  withStatus({ "m8-l1-where-ai-helps": "published" }, () => {
    const h = home(G7);
    assert.deepEqual(h.modules, ["build-an-ai-agent", "ai-inside-your-product"]);
    assert.ok(h.locked.has("m8-l1-where-ai-helps") && !h.enter.has("m8-l1-where-ai-helps"), "available, but locked until unlocked");
  });
});

// The play/hello contract (G6-8: hello returns the room's `curriculumId`,
// decided from classes.module_id; string, or null when it cannot be told).
// Home re-hellos on every visit and REWRITES the stored session, so it must
// carry the field through, or the room's course + grade is lost.
async function rehello(payload: Record<string, unknown>, stored: Learner) {
  localStorage.clear();
  localStorage.setItem("classlab_student_token", "synthetic-test-token-not-real");
  localStorage.setItem("classlab_student_info", JSON.stringify({ id: "stu-x", classId: "room-test", ...stored }));
  useStore.setState({ projects: {} } as never);
  const offline = globalThis.fetch;
  globalThis.fetch = (async (url: string) =>
    url === "/api/play/hello"
      ? ({ ok: true, status: 200, text: async () => JSON.stringify(payload) } as Response)
      : Promise.reject(new Error("offline test: no network"))) as typeof fetch;
  const el = document.createElement("div");
  const root = createRoot(el);
  try {
    await act(async () => {
      root.render(createElement(MemoryRouter, null, createElement(LandingPage)));
      for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
    });
  } finally {
    act(() => root.unmount());
    globalThis.fetch = offline;
  }
  return JSON.parse(localStorage.getItem("classlab_student_info")!) as Learner;
}
const hello = (over: Record<string, unknown>) => ({
  student: { id: "stu-x", name: "QA Ava" },
  classId: "room-test",
  grade: 1,
  roomName: "Room",
  teacher: null,
  members: [],
  projectId: "doodle-l1-two-jobs",
  studentType: "paid",
  unlocked: ["doodle-l1-two-jobs"],
  progress: null,
  ...over,
});

test("session contract: Home's re-hello stores the room's curriculumId from the server", async () => {
  const { curriculumId: _none, ...old } = AVA;
  const s = await rehello(hello({ curriculumId: "coding-g1-2-paid", projectId: "tiny-l1-signal", unlocked: ["doodle-l1-two-jobs", "tiny-l1-signal"] }), old);
  assert.equal(s.curriculumId, "coding-g1-2-paid");
  assert.equal(s.projectId, "tiny-l1-signal", "the active lesson moves, the anchor does not");
  assert.deepEqual(s.unlocked, ["doodle-l1-two-jobs", "tiny-l1-signal"]);
});

test("session contract: a room the server cannot place (curriculumId null) is stored as null, not as the old value", async () => {
  const s = await rehello(hello({ curriculumId: null }), AVA);
  assert.equal(s.curriculumId, null);
});

test("session contract: an older server that omits curriculumId keeps the stored one", async () => {
  const s = await rehello(hello({}), AVA);
  assert.equal(s.curriculumId, "coding-g1-2-paid");
});
