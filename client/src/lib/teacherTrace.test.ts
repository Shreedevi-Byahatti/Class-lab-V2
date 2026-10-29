// Teacher-view traces (lib/teacherTrace): small, honest, and merge-safe.
import { test } from "node:test";
import assert from "node:assert/strict";
import { clampBoard, clampCodeRun, errorLine, mergeLatest } from "./teacherTrace";

test("a run record keeps the END of a long output, one error line, and stays small", () => {
  const out = Array.from({ length: 400 }, (_, i) => `line ${i}`).join("\n");
  const r = clampCodeRun({ n: 3, at: 1, ok: false, out, error: "x".repeat(500), note: "y".repeat(900) });
  assert.ok(r.out!.length <= 600 && r.out!.endsWith("line 399"), "the tail the child saw last");
  assert.ok(r.out!.startsWith("…"));
  assert.ok(r.error!.length <= 160 && r.note!.length <= 320);
  assert.equal(r.n, 3);
  assert.equal(clampCodeRun({ n: 1, at: 1, ok: true, out: "" }).out, undefined, "no empty output kept");
});

test("the error line is the traceback's last line", () => {
  const tb = "Traceback (most recent call last):\n  File \"<exec>\", line 3, in <module>\nNameError: name 'hero' is not defined\n";
  assert.equal(errorLine(tb), "NameError: name 'hero' is not defined");
  assert.equal(errorLine(undefined), undefined);
});

test("a board record keeps at most 12 short, non-empty lines", () => {
  const b = clampBoard({ at: 5, lines: ["", "  Picked: Which shape is it?  ", ...Array.from({ length: 20 }, (_, i) => `row ${i} ${"z".repeat(300)}`)] });
  assert.equal(b.lines.length, 12);
  assert.equal(b.lines[0], "Picked: Which shape is it?");
  assert.ok(b.lines.every((l) => l.length <= 160));
});

test("two copies merge per step, the later record winning", () => {
  const a = { s1: { at: 10, lines: ["old"] }, s2: { at: 50, lines: ["mine"] } };
  const b = { s1: { at: 20, lines: ["new"] }, s3: { at: 1, lines: ["theirs"] } };
  assert.deepEqual(mergeLatest(a, b), { s1: { at: 20, lines: ["new"] }, s2: { at: 50, lines: ["mine"] }, s3: { at: 1, lines: ["theirs"] } });
  assert.deepEqual(mergeLatest(undefined, null), {});
});
