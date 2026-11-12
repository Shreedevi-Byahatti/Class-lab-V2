/**
 * The rail's teacher brief (railTeacher.tsx): what a verified teacher reads on a step card, built from the
 * lesson's own data. Pins the picker's rules and the opted-in lessons' data (railTeacherBrief), so a note
 * edit that breaks the brief, or a time that drifts from its note, fails here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { noteSentences, teacherBriefOf } from "./railTeacher";
import type { LessonTask } from "./LessonSidebar";

const task = (o: Record<string, unknown>) => ({ id: "t", title: "T", ...o }) as unknown as LessonTask;

test("a quote is never split into two sentences", () => {
  assert.deepEqual(noteSentences("Sweep across EVERY example: “This one? This one?” It does not skip any."),
    ["Sweep across EVERY example: “This one? This one?”", "It does not skip any."]);
});

test("the time sentence is the time, its short aside is dropped, a real instruction after it is kept", () => {
  assert.deepEqual(teacherBriefOf(task({ estimatedMinutes: 4, teacherNote: "Four minutes, four short pages. Page 1: every child shows a sign first. Page 2: sure is not right." }))?.points,
    ["Page 1: every child shows a sign first.", "Page 2: sure is not right."]);
  assert.deepEqual(teacherBriefOf(task({ teacherNote: "Five minutes, then pairs draw four quick examples on paper together. Swap." }))?.points,
    ["Then pairs draw four quick examples on paper together."]);
});

test("a too-short point is skipped, a counted step is kept, a stray Then is dropped", () => {
  assert.deepEqual(teacherBriefOf(task({ teacherNote: "Three minutes. Cheer first. Then read each big idea aloud." }))?.points, ["Read each big idea aloud."]);
  assert.deepEqual(teacherBriefOf(task({ teacherNote: "Four minutes. One: test some drawings first. Two: press Teach." }))?.points, ["One: test some drawings first.", "Two: press Teach."]);
});

test("two points at most; nothing for a teacher means no brief", () => {
  assert.equal(teacherBriefOf(task({ teacherNote: "Four minutes. Show the first slide slowly. Ask the class to point first. Then read the last line aloud." }))?.points.length, 2);
  assert.equal(teacherBriefOf(task({})), null);
});

// every lesson that opts in to the brief (railTeacherBrief): each step has a brief, its points carry real
// guidance, and the time its note says is the step's time; the steps add up to the lesson's time
const DIR = join(process.cwd(), "../client/src/data/projects");
const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const opted = readdirSync(DIR).filter((f) => f.endsWith(".json") && f !== "index.json")
  .map((f) => JSON.parse(readFileSync(join(DIR, f), "utf8")))
  .filter((p) => p.railTeacherBrief);

test("the lessons that opt in are exactly Teach the Machine Lessons 1-5", () => {
  assert.deepEqual(opted.map((p) => p.id).sort(), ["doodle-l1-meet-ai", "doodle-l2-make-examples", "doodle-l3-how-it-answers", "doodle-l4-find-where", "doodle-l5-make-better"]);
});

for (const p of opted) {
  test(`${p.id}: every step's brief is real and its time is the note's time`, () => {
    let sum = 0;
    for (const t of p.tasks) {
      const b = teacherBriefOf(t);
      assert.ok(b && b.points.length >= 1, `${t.id}: no points`);
      for (const pt of b!.points) assert.ok(pt.length >= 17, `${t.id}: "${pt}" is too short to help`);
      assert.equal(typeof t.estimatedMinutes, "number", `${t.id}: no time`);
      const said = /^(\w+)\s+minutes?/i.exec(t.teacherNote ?? "")?.[1]?.toLowerCase();
      assert.ok(said, `${t.id}: the note does not say its time`);
      assert.equal(WORDS[said!] ?? Number(said), t.estimatedMinutes, `${t.id}: the note says ${said} minutes, the step ${t.estimatedMinutes}`);
      sum += t.estimatedMinutes;
    }
    assert.equal(sum, p.estimatedMinutes, `${p.id}: steps add up to ${sum}, the lesson says ${p.estimatedMinutes}`);
  });
}
