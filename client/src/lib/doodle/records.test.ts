/**
 * doodleRecords: the paid Lesson 1 puzzle evidence. These tests prove the two
 * things the build contract asks of it (rev 13 §"Model and data prerequisites"):
 * it survives save/reload and an older client, and the teacher can read it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { RECORDS_CAP, evidenceForLesson, evidenceForTask, mergeDoodleRecords, nextRefused, sanitizeRecords, toRecord, upsertRecord, type DoodleRecord } from "./records";
import { recordView } from "./recordView";
import { mergeDoodleLedger } from "./merge";
import { emptyLedger } from "./types";

// the shape G1-5's L1Run carries (contract: matched card captured at run time)
const run = (over: Record<string, unknown> = {}) => ({
  runId: "r1", inputId: "doodle-l1-tray/l1tray-oval-1", inputSource: "fixture", modelId: "doodle-l1-teacher",
  modelVersion: "1", lessonVersion: "1", returned: "circle", matchedCardId: "l1teach-circle-2", at: 10, ...over,
});
const compare = { id: "ev-compare-1", at: 20, kind: "compare", runs: [run(), run({ runId: "r2", inputId: "doodle-l1-tray/l1tray-circle-1", matchedCardId: "l1teach-circle-1" })], judgments: ["fits", "not sure"], moreAlike: "r2" };

test("a record keeps its evidence whole, including fields and kinds this client does not know", () => {
  const rec = toRecord("compare-two", { ...compare, kind: "a-kind-from-a-later-lesson", futureField: { x: 1 } });
  assert.ok(!("error" in rec));
  const [kept] = sanitizeRecords([rec]);
  assert.deepEqual((kept.evidence as Record<string, unknown>).futureField, { x: 1 });
  assert.equal(kept.kind, "a-kind-from-a-later-lesson");
});

test("size cap: a Puzzle D pair at its contract bound (12 strokes x 48 points, 3 dp) is stored; a bloated one is refused, not truncated", () => {
  const stroke = Array.from({ length: 48 }, (_, i) => [+(0.123 + i / 100).toFixed(3), +(0.456 + i / 200).toFixed(3)]);
  const drawing = Array.from({ length: 12 }, () => stroke);
  const pair = { id: "ev-pair-1", at: 30, kind: "pair", intent: "circle", runs: [run(), run({ runId: "r2" })], drawings: [drawing, drawing], judgments: ["fits", "fits"] };
  const ok = toRecord("same-name", pair);
  assert.ok(!("error" in ok), `the contract-size pair must fit (${JSON.stringify(pair).length} chars)`);
  const bloated = { ...pair, drawings: [drawing, drawing, drawing, drawing] };
  assert.match((toRecord("same-name", bloated) as { error: string }).error, /larger than/);
  assert.equal(sanitizeRecords([{ ...(ok as DoodleRecord), evidence: bloated }]).length, 0, "a hand-built oversize record never enters the list");
});

test("junk is dropped, never a whole list", () => {
  const good = toRecord("t", compare) as DoodleRecord;
  assert.deepEqual(sanitizeRecords([null, 3, { id: "", at: 1, taskId: "t", kind: "k" }, { id: "x", at: "soon", taskId: "t", kind: "k" }, good]).map((r) => r.id), ["ev-compare-1"]);
  assert.deepEqual(sanitizeRecords("not a list"), []);
  assert.ok("error" in toRecord("t", { at: 1, kind: "namer" }), "no id → refused, not stored half-made");
});

test("server ⇄ local merge: union by id, a re-saved action (later at) wins, a tie keeps local", () => {
  const a = { id: "A", at: 1, taskId: "t", kind: "namer", evidence: { v: "server" } };
  const aLater = { ...a, at: 2, evidence: { v: "local-later" } };
  const b = { id: "B", at: 3, taskId: "t", kind: "pair", evidence: {} };
  assert.deepEqual(mergeDoodleRecords([a], [aLater, b])!.map((r) => [r.id, (r.evidence as { v?: string }).v]), [["A", "local-later"], ["B", undefined]]);
  assert.equal((mergeDoodleRecords([aLater], [a])![0].evidence as { v: string }).v, "local-later", "an older local copy does not overwrite the newer server one");
  assert.equal((mergeDoodleRecords([{ ...a, evidence: { v: "s" } }], [{ ...a, evidence: { v: "l" } }])![0].evidence as { v: string }).v, "l");
  assert.equal(mergeDoodleRecords(undefined, undefined), undefined);
});

test("WHY A SIDECAR: a new field on a ledger trial is dropped by today's strict ledger merge", () => {
  // what an older client does with a trial written by a newer one
  const ledger = { ...emptyLedger("doodle-l1-name-check"), seq: 1, trials: [{
    id: "doodle-l1-name-check:t1", lessonId: "doodle-l1-name-check", at: 1, modelId: "m", cardId: "c",
    returned: "circle", judgment: "matches", role: "new-test", matchedCardId: "l1teach-circle-2",
  }] };
  const merged = mergeDoodleLedger(ledger, undefined, "doodle-l1-name-check")!;
  assert.equal(merged.trials.length, 0, "the whole trial is lost, so the matched card cannot live on the trial");
});

test("an OLDER client keeps doodleRecords: its hydrate spreads the server row and saves it back", () => {
  // store.ts student/room hydrate as it was BEFORE this change: `...serverState`
  // then only the keys it knows. doodleRecords is not one of them.
  const server = { projectId: "p", doodle: undefined, doodleRecords: [toRecord("t", compare)] };
  const local = { projectId: "p", currentTaskId: "t" };
  const oldClientMerged = { ...local, ...server, doodle: mergeDoodleLedger(server.doodle, undefined, "p") };
  const savedBack = JSON.parse(JSON.stringify({ ...oldClientMerged })); // serverSafe spreads the project
  assert.equal(sanitizeRecords(savedBack.doodleRecords).length, 1);
  assert.equal(sanitizeRecords(savedBack.doodleRecords)[0].id, "ev-compare-1");
});

test("upsert replaces the same action and refuses past the cap instead of evicting", () => {
  const rec = toRecord("t", compare) as DoodleRecord;
  const r1 = upsertRecord(undefined, rec);
  assert.ok(r1.ok);
  const r2 = upsertRecord(r1.ok ? r1.list : [], { ...rec, at: 99 });
  assert.ok(r2.ok && r2.list.length === 1 && r2.list[0].at === 99);
  const full = Array.from({ length: RECORDS_CAP }, (_, i) => ({ ...rec, id: `x${i}` }));
  const r3 = upsertRecord(full, { ...rec, id: "one-more" });
  assert.deepEqual(r3, { ok: false, reason: "records_full" });
});

test("a refused save keeps the step open until the SAME action saves", () => {
  let open = nextRefused(new Set(), { id: "a" }, "records_full");
  assert.deepEqual([...open], ["a"]);
  open = nextRefused(open, { id: "b" }, null);
  assert.deepEqual([...open], ["a"], "another action saving does not clear it");
  open = nextRefused(open, { id: "a" }, null);
  assert.equal(open.size, 0);
  assert.deepEqual([...nextRefused(new Set(), { at: 1 }, "no id")], ["(no id)"]);
});

test("the recap gets every task's evidence for the lesson, oldest first", () => {
  const list = [
    { id: "2", at: 2, taskId: "pair", kind: "pair", evidence: { n: 2 } },
    { id: "1", at: 1, taskId: "inspect", kind: "inspect", evidence: { n: 1 } },
  ];
  assert.deepEqual(evidenceForLesson(list), [{ n: 1 }, { n: 2 }]);
  assert.deepEqual(evidenceForLesson(undefined), []);
});

test("a puzzle gets back only its own evidence, oldest first", () => {
  const list = [
    { id: "2", at: 2, taskId: "inspect", kind: "inspect", evidence: { n: 2 } },
    { id: "1", at: 1, taskId: "inspect", kind: "inspect", evidence: { n: 1 } },
    { id: "3", at: 3, taskId: "pair", kind: "pair", evidence: { n: 3 } },
  ];
  assert.deepEqual(evidenceForTask(list, "inspect"), [{ n: 1 }, { n: 2 }]);
  assert.deepEqual(evidenceForTask(undefined, "inspect"), []);
});

test("the teacher sees each run's drawing, Concy's name and the ACTUAL matched card", () => {
  const v = recordView(toRecord("compare-two", compare) as DoodleRecord);
  assert.equal(v.title, "Compared drawings", "an old-shape compare (no goal) keeps a neutral title");
  assert.deepEqual(v.runs.map((r) => [r.input, r.returned, r.matched]), [
    [{ pack: "doodle-l1-tray", cardId: "l1tray-oval-1" }, "circle", { pack: "doodle-l1-teacher", cardId: "l1teach-circle-2" }],
    [{ pack: "doodle-l1-tray", cardId: "l1tray-circle-1" }, "circle", { pack: "doodle-l1-teacher", cardId: "l1teach-circle-1" }],
  ]);
  assert.deepEqual(v.lines, ["Check 1: fits", "Check 2: not sure", "More alike: r2"]);
});

test("G1-5's real field names read correctly: namer's picture, clue object, numeric revisions, judgment words", () => {
  const namer = { id: "n1", at: 1, kind: "namer", pictureId: "doodle-l1-name-check/l1n-namer-between", name: "unsure", clue: { kind: "edge", x: 0.4, y: 0.2 }, contradiction: true, revisions: 2, revisedFrom: "circle" };
  const v = recordView(toRecord("namer", namer) as DoodleRecord);
  assert.deepEqual(v.pictures, [{ pack: "doodle-l1-name-check", cardId: "l1n-namer-between" }]);
  assert.equal(v.runs.length, 0, "Puzzle A runs no model, so no 'Concy said' row");
  assert.deepEqual(v.lines, ["Named it: not sure", "First said: circle", "Their clue and their name disagree", "Clue: edge", "Changed their mind 2×"]);
  const debug = { id: "d1", at: 2, kind: "debug", fixtureId: "doodle-l1-name-check/l1n-debug-lumpy-circle", seededTick: "doesnt-fit", correctedTick: "fits", run: run(), rerun: run({ runId: "r9" }), sameResult: true };
  assert.deepEqual(recordView(toRecord("debug", debug) as DoodleRecord).lines, ["Checker said: doesn't fit", "They corrected it to: fits", "Same result on rerun: yes"]);
});

test("the redesigned puzzles (G1-5 N3 field list): A's pin placement, B's offered choice, C's Find the Triangle tries", () => {
  const namer = { id: "n2", at: 1, kind: "namer", pictureId: "doodle-l1-name-check/l1n-namer-circle", name: "circle", clue: { kind: "edge", x: 0.5, y: 0.1 }, snapped: true, onFeature: true, revisions: 0 };
  assert.deepEqual(recordView(toRecord("namer", namer) as DoodleRecord).lines, ["Named it: circle", "Clue: edge", "Their clue was moved onto the nearest corner or edge"]);
  const offPin = { ...namer, id: "n3", snapped: false, onFeature: false };
  assert.ok(recordView(toRecord("namer", offPin) as DoodleRecord).lines.includes("Their mark is not on a round edge"));
  const inspect = { id: "b1", at: 2, kind: "inspect", offeredIds: ["a", "b", "c"], predictedName: "triangle", run: run({ inputId: "doodle-l1-tray/l1tray-triangle-1", returned: "triangle", matchedCardId: "l1teach-triangle-1" }), judgment: "fits" };
  const vb = recordView(toRecord("inspect", inspect) as DoodleRecord);
  assert.deepEqual(vb.lines, ["Predicted: triangle", "Chose 1 of 3 drawings offered", "Their check: fits"]);
  assert.deepEqual(vb.runs[0].matched, { pack: "doodle-l1-teacher", cardId: "l1teach-triangle-1" }, "the matched card the run recorded");
  // C is "Find the Triangle" (G1-5, c278a6bf): one run per try, in order
  const findC = { id: "c1", at: 3, kind: "compare", goal: "triangle", offeredIds: ["a", "b", "c", "d"], found: true, tries: [
    { inputId: "doodle-l1-name-check/l1n-c-oval", run: run({ returned: "circle", matchedCardId: "l1teach-circle-2" }), judgment: "fits", revisedFrom: null },
    { inputId: "doodle-l1-name-check/l1n-c-tri", run: run({ runId: "r2", returned: "triangle", matchedCardId: "l1teach-triangle-1" }), judgment: "fits", revisedFrom: "doesnt-fit" },
  ] };
  const vc = recordView(toRecord("compare-two", findC) as DoodleRecord);
  assert.equal(vc.title, "Looked for a triangle");
  assert.deepEqual(vc.lines, ["Looking for: triangle", "Tried 2 of 4 drawings offered", "Try 1 check: fits", "Try 2 check: fits (first said doesn't fit)", "Found a triangle"]);
  assert.deepEqual(vc.runs.map((r) => [r.returned, r.matched?.cardId]), [["circle", "l1teach-circle-2"], ["triangle", "l1teach-triangle-1"]], "every try's actual matched card");
  const notFound = recordView(toRecord("compare-two", { ...findC, id: "c2", found: false, tries: findC.tries.slice(0, 1) }) as DoodleRecord);
  assert.ok(notFound.lines.includes("Did not find a triangle"));
});

test("a child's own drawing is shown from its packed pixels; a missing field is left out, not invented", () => {
  const pair = { id: "p1", at: 5, kind: "pair", intent: "triangle", runs: [run({ inputSource: "child", inputId: "child/1", inputB64: "AAAA" })] };
  const v = recordView(toRecord("same-name", pair) as DoodleRecord);
  assert.deepEqual(v.runs[0].input, { b64: "AAAA" });
  assert.deepEqual(v.lines, ["Intended: triangle"]);
  assert.equal(recordView({ id: "u", at: 1, taskId: "t", kind: "mystery", evidence: null }).title, "Recorded: mystery");
});
