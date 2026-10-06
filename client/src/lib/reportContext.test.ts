/**
 * The code a report carries. Pure function over plain objects, so it runs
 * headless under `node --import tsx --test` like the rest of the client tests.
 *
 * A report used to carry the Blockly `program` and nothing else, so every
 * Python lesson reported `program: null` and no source at all. These lock in
 * what a report now carries, and what it refuses to carry.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildCodeSnapshot, getReportContext, setRunOutput } from "./reportContext.ts";

describe("buildCodeSnapshot", () => {
  const tabs = [
    { id: "first-call", filename: "first-call.py" },
    { id: "three-times", filename: "three-times.py" },
  ];

  it("names files the way the tab strip names them", () => {
    const snap = buildCodeSnapshot(
      { "first-call": "print('hi')", "three-times": "for i in range(3): pass" },
      tabs,
      "first-call",
    );
    assert.deepEqual(snap?.files, {
      "first-call.py": "print('hi')",
      "three-times.py": "for i in range(3): pass",
    });
    assert.equal(snap?.active, "first-call.py");
  });

  it("falls back to the buffer key when no tab claims it", () => {
    const snap = buildCodeSnapshot({ "made-up.py": "x = 1" }, tabs, null);
    assert.deepEqual(Object.keys(snap?.files ?? {}), ["made-up.py"]);
  });

  it("returns null when there is nothing to send", () => {
    assert.equal(buildCodeSnapshot({}, tabs, "first-call"), null);
    assert.equal(buildCodeSnapshot(undefined, tabs, null), null);
    // Whitespace is not code.
    assert.equal(buildCodeSnapshot({ "first-call": "   \n " }, tabs, "first-call"), null);
  });

  it("names no file when the reporter was on a pseudo-tab", () => {
    const snap = buildCodeSnapshot({ "first-call": "print(1)" }, tabs, "__concepts__");
    assert.equal(snap?.active, null);
    assert.equal(snap?.files["first-call.py"], "print(1)");
  });

  it("keeps the file they were on when a cap bites", () => {
    // 20 files of 3 KB each is well past both the file count and the total cap.
    const buffers: Record<string, string> = {};
    for (let i = 0; i < 20; i++) buffers[`f${i}`] = "#".repeat(3000);
    const snap = buildCodeSnapshot(buffers, [], "f19");
    assert.ok(Object.keys(snap!.files).includes("f19"), "the active file survives the cap");
    assert.ok(snap!.omitted!.files > 0, "and the report admits the list is partial");
    const total = Object.values(snap!.files).join("").length;
    assert.ok(total <= 20_000, `total ${total} must respect the cap`);
  });

  it("truncates one oversized file rather than dropping it", () => {
    const snap = buildCodeSnapshot({ big: "x".repeat(9000) }, [], "big");
    assert.ok(snap!.files.big.length <= 4_000, "per-file cap holds with the note inside it");
    assert.ok(snap!.files.big.includes("truncated for this report"));
  });

  it("says nothing about omissions when nothing was omitted", () => {
    const snap = buildCodeSnapshot({ "first-call": "print(1)" }, tabs, "first-call");
    assert.equal(snap?.omitted, undefined);
  });
});

describe("setRunOutput", () => {
  const run = (entries: unknown[]) => {
    setRunOutput(entries);
    return getReportContext().run_output;
  };

  it("carries what the program printed", () => {
    const out = run([
      { kind: "info", text: "▶️ Running…", ts: 1 },
      { kind: "stdout", text: "ANSWER: mustard", ts: 2 },
      { kind: "stderr", text: "TypeError: not a string", ts: 3 },
    ]);
    assert.deepEqual(out, [
      { kind: "info", text: "▶️ Running…" },
      { kind: "stdout", text: "ANSWER: mustard" },
      { kind: "stderr", text: "TypeError: not a string" },
    ]);
  });

  it("NEVER carries an image or pdf dataUrl", () => {
    const dataUrl = "data:image/png;base64," + "A".repeat(500_000);
    const out = run([{ kind: "image", name: "card.png", dataUrl, ts: 1 }]);
    const blob = JSON.stringify(out);
    assert.ok(!blob.includes("AAAA"), "the base64 payload must not appear anywhere");
    assert.ok(blob.length < 200, `marker only, got ${blob.length} chars`);
    assert.ok(out![0].text.includes("card.png"));
    assert.ok(out![0].text.includes("base64 chars"), "size is the useful part");
  });

  it("keeps the END of a long run, which is where the failure is", () => {
    const entries = Array.from({ length: 200 }, (_, i) => ({ kind: "stdout", text: `line ${i}`, ts: i }));
    const out = run(entries);
    assert.ok(out!.length <= 40);
    assert.equal(out![out!.length - 1].text, "line 199");
  });

  it("truncates one enormous line instead of dropping it", () => {
    const out = run([{ kind: "stdout", text: "z".repeat(5000), ts: 1 }]);
    assert.ok(out![0].text.length <= 601);
    assert.ok(out![0].text.endsWith("…"));
  });

  it("respects the total budget across many big lines", () => {
    const entries = Array.from({ length: 40 }, (_, i) => ({ kind: "stdout", text: "y".repeat(600), ts: i }));
    const out = run(entries);
    const total = out!.reduce((n, l) => n + l.text.length, 0);
    assert.ok(total <= 8_000, `total ${total} must respect the cap`);
  });

  it("reports nothing when nothing ran", () => {
    assert.equal(run([]), null);
    // A blank line is not output.
    assert.equal(run([{ kind: "stdout", text: "", ts: 1 }]), null);
  });
});
