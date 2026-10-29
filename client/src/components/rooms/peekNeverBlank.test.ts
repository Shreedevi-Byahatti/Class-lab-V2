// The teacher's preview must never be blank (docs/teacher-preview/PLAN.md). When a
// step has no saved work to draw, the panel shows the step's own words; this
// proves every step of every lesson HAS words to show, and a kind label.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { answersForStep, lookingAtOf, stepKind, stepSnapshot } from "./PeekWorkViews.tsx";

const dir = join(dirname(fileURLToPath(import.meta.url)), "../../data/projects");
const lessons = readdirSync(dir)
  .filter((f) => f.endsWith(".json") && f !== "index.json")
  .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as { id: string; sidebarMode?: string; tasks?: Record<string, any>[] });

test("every step of every lesson has words for the teacher's fallback view", () => {
  const empty: string[] = [];
  let steps = 0;
  for (const l of lessons) {
    for (const t of l.tasks ?? []) {
      steps += 1;
      const look = lookingAtOf(t);
      const heading = look?.heading ?? t.title;
      const body = look?.text ?? (typeof t.instructions === "string" ? t.instructions : undefined);
      if (!heading?.trim() || !body?.trim()) empty.push(`${l.id}/${t.id}`);
    }
  }
  assert.ok(steps > 500, `read ${steps} steps`);
  assert.deepEqual(empty, [], `steps with nothing to show: ${empty.join(", ")}`);
});

test("every step gets a plain kind label, never empty", () => {
  for (const l of lessons) {
    for (const t of l.tasks ?? []) {
      const kind = stepKind({ id: t.id, title: t.title, stepType: t.stepType, stageType: t.stageType }, {
        codeLab: l.sidebarMode === "codeLab",
        hasBlocks: false,
        quiz: t.stepType === "checkpoint",
      });
      assert.ok(kind.trim().length > 0, `${l.id}/${t.id}`);
    }
  }
});

test("the fallback reads both lesson shapes: theory title/body, and a first beat", () => {
  assert.deepEqual(lookingAtOf({ theory: { title: "Every **hero**", body: "A  pipeline" } }), { heading: "Every hero", text: "A pipeline" });
  assert.deepEqual(lookingAtOf({ theory: { beats: [{ explainer: { term: "Make a variable", text: "A **box**" } }] } }), { heading: "Make a variable", text: "A box" });
  assert.equal(lookingAtOf({}), undefined);
});

test("the step's first words and its task are shown once when they say the same thing", async () => {
  const { sameWords } = await import("./PeekWorkViews.tsx");
  assert.equal(sameWords("Sort the Lab queue: name each card.", "**Sort the Lab queue**: name each card!"), true);
  assert.equal(sameWords("A variable is a box you name.", "Make one named power, then shoot."), false);
  assert.equal(sameWords(undefined, "x"), false);
});

// ── False data (G1-5 blocks stress test, 2026-10-29) ──────────────────────

test("a quiz answer from one lesson never shows on another lesson's step with the same id", () => {
  // tiny lessons all call their checks "quick-check"; the child took L1's, not L2's
  const ids = lessons.flatMap((l) => (l.tasks ?? []).map((t) => `${l.id}/${t.id}`));
  const shared = ids.filter((x) => x.endsWith("/quick-check")).length;
  assert.ok(shared > 1, `${shared} lessons share the step id quick-check`);
  const events = [
    { payload: { projectId: "tiny-l1-signal", taskId: "quick-check", beatIndex: 0, correct: true, optionLabel: "A" } },
    { payload: { projectId: "tiny-l1-signal", taskId: "quick-check", beatIndex: 0, correct: false, optionLabel: "B" } },
    { payload: { projectId: "tiny-l1-signal", taskId: "quick-check", beatIndex: 1, correct: true, optionLabel: "C" } },
  ];
  assert.deepEqual(answersForStep(events, "tiny-l2-kitchen", "quick-check"), [], "L2's untaken check stays empty");
  const l1 = answersForStep(events, "tiny-l1-signal", "quick-check");
  assert.deepEqual(l1.map((a) => [a.beatIndex, a.optionLabel]), [[0, "B"], [1, "C"]], "last answer per question wins");
  assert.deepEqual(answersForStep([{ payload: { taskId: "quick-check", beatIndex: 0 } }], "tiny-l1-signal", "quick-check"), [], "an answer with no lesson is not guessed");
  assert.deepEqual(answersForStep(events, null, "quick-check"), [], "no lesson known yet, nothing shown");
});

const ws = (...blocks: Record<string, unknown>[]) => ({ blocks: { languageVersion: 0, blocks } });

test("a step the child only arrowed past does not show an earlier step's program", () => {
  // world-cup-penalties: worked step 3, arrowed 4 -> 11; every save stamped step 3's blocks
  const step3 = ws({ type: "event_when_flag_clicked", id: "a1", x: 40, y: 40, next: { block: { type: "kick_left", id: "a2" } } });
  const order = ["s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10"];
  const blocksByTask: Record<string, unknown> = { s3: step3, s5: step3, s6: step3, s7: step3, s8: step3, s10: step3 };
  const p = { blocksByTask, attempts: { s3: 2 }, won: new Set(["s3"]), done: new Set<string>(), order };
  assert.equal(stepSnapshot("s3", p), step3, "the worked step keeps its snapshot");
  for (const id of ["s5", "s6", "s7", "s8", "s10"]) assert.equal(stepSnapshot(id, p), null, `${id} shows its words, not step 3's program`);
  // the same program saved again with fresh block ids and a new position is still a copy
  const moved = ws({ type: "event_when_flag_clicked", id: "zz", x: 300, y: 9, next: { block: { type: "kick_left", id: "yy" } } });
  assert.equal(stepSnapshot("s5", { ...p, blocksByTask: { ...blocksByTask, s5: moved } }), null, "ids and positions don't make it new work");
  assert.equal(stepSnapshot("s5", { ...p, attempts: { s5: 1 } }), step3, "once they run a step, its blocks are theirs");
  assert.equal(stepSnapshot("s6", { ...p, done: new Set(["s6"]) }), step3, "a finished step keeps its snapshot");
  assert.equal(stepSnapshot("s9", p), null, "no snapshot at all, nothing shown");
});

test("work the child built but never ran IS shown (workshop boards cost money to play)", () => {
  const prev = ws({ type: "event_when_flag_clicked", next: { block: { type: "move_right" } } });
  const built = ws({ type: "event_when_flag_clicked", next: { block: { type: "move_right", next: { block: { type: "jump" } } } } });
  const order = ["s4", "s5"];
  const p = { blocksByTask: { s4: prev, s5: built }, attempts: {}, won: new Set<string>(), done: new Set<string>(), order };
  assert.equal(stepSnapshot("s5", p), built, "half-built, never-run program on step 5 stays visible");
  assert.equal(stepSnapshot("s4", p), prev, "the first saved step has nothing before it to copy");
});

test("an untouched step (its starter, or a bare start block) shows the step's words", () => {
  const hat = ws({ type: "event_when_flag_clicked", id: "h", x: 40, y: 40 });
  const starter = ws({ type: "event_when_whistle", x: 40, y: 40, next: { block: { type: "aim_left" } } });
  const p = { attempts: {}, won: new Set<string>(), done: new Set<string>(), order: ["s1", "s2"] };
  assert.equal(stepSnapshot("s1", { ...p, blocksByTask: { s1: hat } }), null, "only 'when green flag clicked'");
  const webSeed = ws({ type: "web_page", fields: { TITLE: "My planner" } }, { type: "web_style" }, { type: "web_script" });
  assert.equal(stepSnapshot("s1", { ...p, blocksByTask: { s1: webSeed } }), null, "the web canvas's empty page, style and script");
  assert.equal(stepSnapshot("s2", { ...p, blocksByTask: { s2: { ...starter } }, starter }), null, "the step's own starter blocks");
  const changed = ws({ type: "event_when_whistle", next: { block: { type: "aim_right" } } });
  assert.equal(stepSnapshot("s2", { ...p, blocksByTask: { s2: changed }, starter }), changed, "a changed starter is their work");
});
