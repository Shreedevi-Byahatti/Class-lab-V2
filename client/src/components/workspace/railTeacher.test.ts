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
      // authored, not picked: two short lines a teacher reads mid-class
      assert.equal(t.teacherPoints?.length, 2, `${t.id}: needs its two authored teacherPoints`);
      assert.deepEqual(b?.points, t.teacherPoints, `${t.id}: the brief shows the authored points`);
      for (const pt of t.teacherPoints) assert.ok(pt.length <= 70 && !pt.includes("—"), `${t.id}: "${pt}" is too long or has a dash`);
      for (const pt of b!.points) assert.ok(pt.length >= 17, `${t.id}: "${pt}" is too short to help`);
      assert.equal(typeof t.estimatedMinutes, "number", `${t.id}: no time`);
      const said = /^(\w+)\s+minutes?/i.exec(t.teacherNote ?? "")?.[1]?.toLowerCase();
      assert.ok(said, `${t.id}: the note does not say its time`);
      assert.equal(WORDS[said!] ?? Number(said), t.estimatedMinutes, `${t.id}: the note says ${said} minutes, the step ${t.estimatedMinutes}`);
      sum += t.estimatedMinutes;
    }
    assert.equal(sum, p.estimatedMinutes, `${p.id}: steps add up to ${sum}, the lesson says ${p.estimatedMinutes}`);
  });
  // a lesson reviewed slide by slide (it has its "before class" line): every slide has its own short note, and
  // every teaches line is short enough to read in the rail
  if (p.teacherBeforeClass) test(`${p.id}: every slide has its own teacher line, every teaches line is short`, () => {
    for (const t of p.tasks) {
      for (const [k, b] of (t.theory?.beats ?? []).entries()) {
        assert.ok(b.teacherNote && b.teacherNote.length <= 70, `${t.id} slide ${k + 1}: needs one teacher line of at most 70 characters`);
        assert.notEqual(b.teacherNote, b.say, `${t.id} slide ${k + 1}: the teacher line repeats the slide's own say`);
      }
      const teaches = t.teacherKey?.teaches;
      if (teaches) assert.ok(teaches.split(/\s+/).length <= 12, `${t.id}: teaches is ${teaches.split(/\s+/).length} words`);
    }
  });
}

test("on the step the class is on, the brief follows the slide: now + the watch point", () => {
  const t = task({ teacherKey: { teaches: "It learns from examples." }, teacherPoints: ["Do this first, every time.", "Watch for the mix-up here."],
    theory: { beats: [{ teacherNote: "Take two answers, then reveal." }, { say: "no note on this slide" }] } });
  assert.deepEqual(teacherBriefOf(t, 2, 0), { minutes: undefined, teaches: "It learns from examples.", now: "Take two answers, then reveal.", points: ["Watch for the mix-up here."] });
  assert.deepEqual(teacherBriefOf(t, 2, 1)?.points, ["Do this first, every time.", "Watch for the mix-up here."]);
  assert.equal(teacherBriefOf(t)?.now, undefined);
});

test("the end step shows BOTH points (the Grade 1 and Grade 2 exit checks), even with a slide note", () => {
  const t = task({ stepType: "celebrate", teacherPoints: ["Grade 1 exit: point to it.", "Grade 2 exit: say why."], theory: { beats: [{ teacherNote: "Cheer first." }] } });
  assert.deepEqual(teacherBriefOf(t, 2, 0)?.points, ["Grade 1 exit: point to it.", "Grade 2 exit: say why."]);
});
