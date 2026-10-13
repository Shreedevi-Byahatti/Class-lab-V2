/**
 * Batch 0 + 1 of the Hatch M7 slice.
 *
 *  Part A, LEGACY: proves the defects in today's Module 7 persistence, either
 *  by running the shipped pure code (mergeBlipCards, mergeTrainerSlots) or,
 *  where the defect lives inside a React component, by pinning the exact
 *  source line and replaying its expression. A pin is weaker than a run and
 *  says so in its name.
 *
 *  Part B, LEDGER: the new owned collection (lib/hatch) against the same
 *  contracts, scored by the kit's own evaluator (scripts/evidence-evals.mjs),
 *  on records that went through a JSON round trip and a server merge: the
 *  same path a reload and a second device take.
 *
 *  Drawings are real rasters of the module's own pack shapes in a seeded
 *  hand, not hand-written pixel arrays. No network, no store, no browser.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { mergeBlipCards, mergeTrainerSlots, BLIP_CARRY_MAX, type BlipCard } from "../blipCarry";
import { getPack } from "../trainer/packs";
import { rasterize, vary } from "../trainer/raster";
import { packPixels, unpackPixels } from "../trainer/pack64";
// @ts-expect-error plain .mjs evaluator vendored from the kit, no types
import { evaluate } from "../../../../scripts/evidence-evals.mjs";

import { emptyHatchLedger, type HatchLedger } from "./types";
import { resolveHatchWorld, modelNumber, lessonTaught } from "./fold";
import { addHatchCard, editHatchCard, teachHatch, reserveHatchTestSet, recordHatchRun, importLegacyHatchCard, recordHatchLab, addHatchNote } from "./ledger";
import { mergeHatchLedger } from "./merge";
import { askModel, runOnTestSet, judgeItem } from "./model";
import { reportEvidence, ownedModelEvidence, hatchReport, distinctRuns, hatchSecondCheckLabel } from "./evidence";
import { evidenceFor, wrapLines, exhibitVisitorSource } from "./recap";

type Verdict = { pass: boolean; reasons: string[] };
const judge = (t: unknown): Verdict => evaluate(t);

const here = dirname(fileURLToPath(import.meta.url));
const src = (p: string) => readFileSync(resolve(here, "..", "..", p), "utf8");

const CLASSES = ["rocket", "robot", "donut"];
const drop = getPack("blip-l6-drop")!.cards;
const shapeOf = (classId: string, n = 0) => drop.filter((c) => c.classId === classId)[n].doodle;
/** A child-like drawing: a pack shape in a fresh seeded hand. */
const draw = (classId: string, seed: number, variant = 0) => packPixels(rasterize(vary(shapeOf(classId, variant), seed, { rot: 0.25, jitter: 0.02, shift: 0.06 })));

const L1 = "blip-l1-hatch", L2 = "blip-l2-feed-it", L3 = "blip-l3-train-test";
type Rows = Record<string, HatchLedger>;
type World = ReturnType<typeof resolveHatchWorld>;
type R<T> = ({ ok: true; ledger: HatchLedger } & T) | { ok: false; reason: string };
const world = (rows: Rows) => resolveHatchWorld(rows, CLASSES);
/** Apply a reducer to one lesson's ledger in `rows`, asserting it was allowed. */
function apply<T extends object>(rows: Rows, lesson: string, fn: (l: HatchLedger, w: World) => R<T>): T {
  const l = rows[lesson] ?? emptyHatchLedger(lesson);
  const r = fn(l, world(rows));
  if (!r.ok) assert.fail(`refused: ${r.reason}`);
  rows[lesson] = r.ledger;
  return r;
}
/** What a reload does: the persisted blob is JSON. */
const reload = (rows: Rows): Rows => JSON.parse(JSON.stringify(rows));

let clock = 1_760_000_000_000;
const tick = () => (clock += 1000);

// ── Part A · legacy defects ──────────────────────────────────────────────

test("LEGACY P04: more than 24 drawings silently evicts the oldest saved examples (mergeBlipCards)", () => {
  const cards: BlipCard[] = Array.from({ length: 30 }, (_, i) => ({ classId: CLASSES[i % 3], b64: draw(CLASSES[i % 3], 1000 + i) }));
  const kept = mergeBlipCards(cards);
  assert.equal(BLIP_CARRY_MAX, 24);
  assert.equal(kept.length, 24);
  const lost = cards.filter((c) => !kept.includes(c));
  assert.equal(lost.length, 6, "six saved drawings are gone with no removal by the child");
  // The same loss through the kit's ownership contract. Legacy cards have no
  // id, so the adapter must invent one from position: itself part of the defect.
  const res = judge({
    kind: "owned-model",
    before: { ownerId: "child", training: cards.map((_, i) => ({ id: `legacy-${i}` })) },
    after: { ownerId: "child", version: "trained-in-memory", training: kept.map((c) => ({ id: `legacy-${cards.indexOf(c)}`, source: "learner" })) },
    exhibit: { modelVersion: "trained-in-memory", claim: "all-learner" },
    explicitlyRemovedIds: [],
  });
  assert.equal(res.pass, false);
  assert.ok(res.reasons.includes("Saved examples silently lost"), res.reasons.join("; "));
});

test("LEGACY P04 (pin): the store slot itself is capped at 24 on every add", () => {
  assert.match(src("store.ts"), /\[\.\.\.\(p\.aiStudioDrawings \?\? \[\]\), \{ classId, b64 \}\]\.slice\(-24\)/);
});

test("LEGACY P02 (pin + replay): staleness is a COUNT, so a relabel at the same count is not detected", () => {
  assert.match(src("lib/blockly/stages/TrainerStage.tsx"), /const dirty = examples\.length !== trainedCount;/);
  // Replaying that exact expression: teach 4 cards, relabel one, nothing else.
  const examples = [{ classId: "rocket" }, { classId: "robot" }, { classId: "rocket" }, { classId: "robot" }];
  const trainedCount = examples.length;
  examples[0] = { classId: "robot" };
  const dirty = examples.length !== trainedCount;
  assert.equal(dirty, false, "the bench says nothing changed, so classify runs on a collection that was never taught");
});

test("LEGACY P01 (pin): examples are component state re-seeded per mount; carried cards get positional ids", () => {
  const stage = src("lib/blockly/stages/TrainerStage.tsx");
  assert.match(stage, /useState<Example\[\]>/);
  assert.match(stage, /carried-\$\{i\}/);
});

test("LEGACY P05: the Ghost Map sums repeated runs and different models into one count", () => {
  // noteTrayMisses (store.ts) adds 1 per RUN per card; the map then sums every
  // lesson's counts (GhostMapModal.tsx). Replayed through the shipped merge.
  assert.match(src("store.ts"), /next\[m\.cardId\] = \{ n: \(next\[m\.cardId\]\?\.n \?\? 0\) \+ 1,/);
  assert.match(src("components/workspace/GhostMapModal.tsx"), /\+ m\.n;/);
  const l3 = mergeTrainerSlots(null, { trainerMisses: { "tray-robot-2": { n: 3, gotEmoji: "🚀", expEmoji: "🤖" } } });
  const l5 = mergeTrainerSlots(null, { trainerMisses: { "tray-robot-2": { n: 1, gotEmoji: "🚀", expEmoji: "🤖" } } });
  let pooled = 0;
  for (const x of [l3, l5]) for (const m of Object.values(x.trainerMisses ?? {})) pooled += m.n;
  assert.equal(pooled, 4, "one card misread by two different models reads as four confusions");
  const res = judge({
    kind: "report",
    model: { version: "unknown", training: [] },
    run: { id: "ghost-map", modelVersion: "pooled", testSetId: "pooled", previouslyUsedForTuning: true, items: Array.from({ length: 4 }, () => ({ id: "tray-robot-2", status: "scored", expected: "robot", predicted: "rocket" })) },
    report: { modelVersion: "pooled", testSetId: "pooled", runId: "ghost-map", tested: 4, matched: 0, unclear: 0, noAnswer: 0, claim: "descriptive" },
  });
  assert.equal(res.pass, false);
  assert.ok(res.reasons.includes("Repeated item counted twice"));
  assert.ok(res.reasons.includes("Report/model version mismatch"));
});

test("LEGACY E02: the L8 grid is vary() copies of the v4 teaching cards, with no lineage recorded", () => {
  assert.match(src("lib/trainer/packs.ts"), /gridCard\(`l8grid-rocket-\$\{i \+ 1\}`, L7V4Of\(k\)/);
  const res = judge({
    kind: "report",
    model: { version: "v4", training: [{ id: "v4-robot-1" }] },
    run: { id: "l8", modelVersion: "v4", testSetId: "l8grid", previouslyUsedForTuning: false, items: [{ id: "l8grid-robot-1", status: "scored", expected: "robot", predicted: "robot" }] },
    report: { modelVersion: "v4", testSetId: "l8grid", runId: "l8", tested: 1, matched: 1, unclear: 0, noAnswer: 0, claim: "fresh" },
  });
  assert.equal(res.pass, false);
  assert.ok(res.reasons.includes("Missing provenance; freshness cannot be established"));
});

// ── Part B · the owned ledger ────────────────────────────────────────────

/** L1's owned slice: one rocket, one robot, Teach. */
function playL1(rows: Rows) {
  const rocket = apply(rows, L1, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "rocket", b64: draw("rocket", 11) }, tick()));
  const robot = apply(rows, L1, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "robot", b64: draw("robot", 12) }, tick()));
  const taught = apply(rows, L1, (l, w) => teachHatch(l, w, CLASSES, tick()));
  return { rocket: rocket.id, robot: robot.id, model: taught.modelId };
}

test("P01: an owned model survives reload and a second device, card for card", () => {
  let rows: Rows = {};
  const { rocket, robot, model } = playL1(rows);
  const before = world(rows);
  const serverCopy = rows[L1];
  rows = reload(rows);
  const after = world({ [L1]: mergeHatchLedger(serverCopy, rows[L1], L1)! });

  assert.deepEqual([...after.cards.keys()], [...before.cards.keys()]);
  for (const id of [rocket, robot]) {
    assert.equal(after.cards.get(id)!.b64, before.cards.get(id)!.b64, "exact pixels");
    assert.equal(after.cards.get(id)!.currentLabel, before.cards.get(id)!.currentLabel);
    assert.equal(after.cards.get(id)!.source, "learner");
  }
  assert.equal(after.latestModel!.id, model);
  assert.deepEqual(after.datasets.get(after.latestModel!.datasetId), before.datasets.get(before.latestModel!.datasetId));
  assert.equal(after.stale, false);
  const res = judge(ownedModelEvidence({ ownerId: "child-1", before, beforeModelId: model, after, exhibitModelId: model }));
  assert.ok(res.pass, res.reasons.join("; "));
});

test("P01/E03: a prepared replacement is caught by the ownership contract", () => {
  const rows: Rows = {};
  const { model } = playL1(rows);
  const before = world(rows);
  const fake: Rows = {};
  apply(fake, L1, (l, w) => addHatchCard(l, w, { source: "prepared", intent: "teach", label: "rocket", b64: draw("rocket", 900), pack: { id: "blip-l1-crate", cardId: "x" } }, tick()));
  apply(fake, L1, (l, w) => teachHatch(l, w, CLASSES, tick()));
  const after = world(fake);
  const res = judge(ownedModelEvidence({ ownerId: "child-1", before, beforeModelId: model, after, exhibitModelId: after.latestModel!.id }));
  assert.equal(res.pass, false);
  assert.ok(res.reasons.includes("Saved examples silently lost"));
  assert.ok(res.reasons.includes("Owned exhibit contains no learner examples"));
});

test("sandbox: a practice-copy card never joins My Hatch", () => {
  const rows: Rows = {};
  playL1(rows);
  const s = apply(rows, L1, (l, w) => addHatchCard(l, w, { source: "prepared", collection: "sandbox", intent: "teach", label: "robot", b64: draw("rocket", 31) }, tick()));
  const w = world(rows);
  assert.equal(w.teaching.some((c) => c.id === s.id), false);
  assert.equal(w.stale, false, "a practice card does not touch the owned collection");
  assert.equal(editHatchCard(rows[L1], w, { cardId: s.id, kind: "include" }, tick()).ok, false);
});

test("P02: a relabel at the SAME count makes the model stale, and Teach versions it", () => {
  const rows: Rows = {};
  const { rocket, model } = playL1(rows);
  assert.equal(world(rows).stale, false);

  apply(rows, L1, (l, w) => editHatchCard(l, w, { cardId: rocket, kind: "label", label: "robot" }, tick()));
  const w1 = world(rows);
  assert.equal(w1.teaching.length, 2, "same count");
  assert.equal(w1.stale, true, "but the collection changed");

  // The saved model still answers from its FROZEN dataset, not the bench.
  const probe = unpackPixels(w1.cards.get(rocket)!.b64);
  assert.equal(askModel(w1, model, probe)!.classId, "rocket");

  const v2 = apply(rows, L1, (l, w) => teachHatch(l, w, CLASSES, tick()));
  assert.equal(v2.reused, false);
  const w2 = world(rows);
  assert.equal(modelNumber(w2, v2.modelId), 2);
  assert.equal(askModel(w2, v2.modelId, probe)!.classId, "robot");
  assert.equal(w2.stale, false);

  const again = apply(rows, L1, (l, w) => teachHatch(l, w, CLASSES, tick()));
  assert.equal(again.reused, true, "teaching an unchanged collection mints no version 3");
  assert.equal(world(rows).models.length, 2);
});

test("P02: a redraw (pixels change, count and labels do not) is detected too", () => {
  const rows: Rows = {};
  const { rocket } = playL1(rows);
  apply(rows, L1, (l, w) => editHatchCard(l, w, { cardId: rocket, kind: "remove" }, tick()));
  apply(rows, L1, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "rocket", b64: draw("rocket", 99, 1) }, tick()));
  const w = world(rows);
  assert.equal(w.teaching.length, 2);
  assert.equal(w.stale, true);
});

test("L2: owned L1 cards carry into L2; exclusions persist separately and are never taught", () => {
  const rows: Rows = {};
  const l1 = playL1(rows);
  const carried = reload(rows); // L2 on another device sees only the server's L1 row
  const donut = apply(carried, L2, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "donut", b64: draw("donut", 21) }, tick()));
  const unclear = apply(carried, L2, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "robot", b64: draw("robot", 22, 1) }, tick()));
  apply(carried, L2, (l, w) => editHatchCard(l, w, { cardId: unclear.id, kind: "exclude", reason: "too messy to tell" }, tick()));
  const w = world(carried);
  assert.deepEqual(w.teaching.map((c) => c.id).sort(), [l1.rocket, l1.robot, donut.id].sort());
  assert.equal(w.excluded[0].id, unclear.id);
  assert.equal(w.excluded[0].excludeReason, "too messy to tell");
  assert.equal(w.stale, true);
  const v2 = apply(carried, L2, (l, ww) => teachHatch(l, ww, CLASSES, tick()));
  const after = world(carried);
  const ds = after.datasets.get(after.latestModel!.datasetId)!;
  assert.equal(ds.cardIds.includes(unclear.id), false);
  assert.equal(ds.basedOn, world(rows).latestModel!.datasetId, "v2 is based on the L1 version");
  assert.notEqual(v2.modelId, l1.model);
  assert.deepEqual(carried[L1], reload(rows)[L1], "L2 writes only its own ledger");
});

/** L3: reserve 6 learner drawings (2 per class) outside teaching. */
function reserveSix(rows: Rows) {
  const ids: string[] = [];
  CLASSES.forEach((cls, ci) => [0, 1].forEach((k) => {
    ids.push(apply(rows, L3, (l, w) => addHatchCard(l, w, { source: "learner", intent: "test", label: cls, b64: draw(cls, 300 + ci * 10 + k, k) }, tick())).id);
  }));
  return apply(rows, L3, (l, w) => reserveHatchTestSet(l, w, { name: "My check", cardIds: ids }, tick())).id;
}
function judgeAll(rows: Rows, modelId: string, setId: string) {
  return runOnTestSet(world(rows), modelId, setId).map((it) => judgeItem(it, it.predicted === it.expected ? "matches" : "different"));
}

test("E01/P07: a run must report every reserved drawing; the denominator is honest", () => {
  const rows: Rows = {};
  playL1(rows);
  apply(rows, L1, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "donut", b64: draw("donut", 40) }, tick()));
  const model = apply(rows, L1, (l, w) => teachHatch(l, w, CLASSES, tick())).modelId;
  const setId = reserveSix(rows);
  const items = judgeAll(rows, model, setId);
  assert.equal(items.length, 6);

  const dropped = recordHatchRun(rows[L3], world(rows), { taskId: "t", modelId: model, testSetId: setId, items: items.slice(0, 4) }, tick());
  assert.equal(dropped.ok, false, "dropping rows is refused at the source");
  const dup = recordHatchRun(rows[L3], world(rows), { taskId: "t", modelId: model, testSetId: setId, items: [...items.slice(0, 5), items[0]] }, tick());
  assert.equal(dup.ok, false);

  const run = apply(rows, L3, (l, w) => recordHatchRun(l, w, { taskId: "my-check", modelId: model, testSetId: setId, items }, tick()));
  const rep = hatchReport(world(rows), run.id)!;
  assert.equal(rep.tested, 6);
  assert.equal(rep.matched, items.filter((i) => i.predicted === i.expected).length);
  const res = judge(reportEvidence(world(rows), run.id));
  assert.ok(res.pass, res.reasons.join("; "));

  const items2 = items.map((x, i) => (i === 0 ? judgeItem(x, "unclear") : x));
  const run2 = apply(rows, L3, (l, w) => recordHatchRun(l, w, { taskId: "my-check", modelId: model, testSetId: setId, items: items2 }, tick()));
  const rep2 = hatchReport(world(rows), run2.id)!;
  assert.equal(rep2.tested, 5);
  assert.equal(rep2.unclear, 1);
  assert.ok(judge(reportEvidence(world(rows), run2.id)).pass);
});

test("E02: fresh before tuning; repair-check after a Teach guided by the results; prepared = descriptive", () => {
  const rows: Rows = {};
  const { model } = playL1(rows);
  const setId = reserveSix(rows);
  const first = apply(rows, L3, (l, w) => recordHatchRun(l, w, { taskId: "check", modelId: model, testSetId: setId, items: judgeAll(rows, model, setId) }, tick()));
  assert.equal(hatchReport(world(rows), first.id)!.claim, "fresh");
  assert.ok(judge(reportEvidence(world(rows), first.id)).pass);

  // The child sees a donut miss and teaches a donut: the six are now familiar.
  apply(rows, L3, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "donut", b64: draw("donut", 77) }, tick()));
  const v2 = apply(rows, L3, (l, w) => teachHatch(l, w, CLASSES, tick())).modelId;
  const second = apply(rows, L3, (l, w) => recordHatchRun(l, w, { taskId: "compare", modelId: v2, testSetId: setId, items: judgeAll(rows, v2, setId) }, tick()));
  const w = world(rows);
  assert.equal(hatchReport(w, first.id)!.claim, "fresh", "the earlier run stays what it was when it ran");
  assert.equal(hatchReport(w, second.id)!.claim, "repair-check");
  assert.ok(judge(reportEvidence(w, second.id)).pass);
  const forged = reportEvidence(w, second.id) as { report: { claim: string } };
  forged.report.claim = "fresh";
  assert.equal(judge(forged).pass, false, "forcing 'fresh' onto the tuned run fails the contract");

  const prep = ["rocket", "robot"].map((cls, i) => apply(rows, L3, (l, ww) => addHatchCard(l, ww, { source: "prepared", intent: "test", label: cls, b64: draw(cls, 5000 + i), pack: { id: "blip-l3-tray", cardId: `p${i}` } }, tick())).id);
  const tray = apply(rows, L3, (l, ww) => reserveHatchTestSet(l, ww, { name: "Lab tray", cardIds: prep }, tick())).id;
  const pr = apply(rows, L3, (l, ww) => recordHatchRun(l, ww, { taskId: "lab", modelId: v2, testSetId: tray, items: judgeAll(rows, v2, tray) }, tick()));
  assert.equal(hatchReport(world(rows), pr.id)!.claim, "descriptive");
});

test("E02: a test drawing identical to a teaching card cannot be reserved; a reserved one cannot be taught", () => {
  const rows: Rows = {};
  const { rocket } = playL1(rows);
  const copy = addHatchCard(emptyHatchLedger(L3), world(rows), { source: "learner", intent: "test", label: "rocket", b64: world(rows).cards.get(rocket)!.b64 }, tick());
  assert.equal(copy.ok, false);
  const t = apply(rows, L3, (l, w) => addHatchCard(l, w, { source: "learner", intent: "test", label: "robot", b64: draw("robot", 66) }, tick()));
  assert.equal(editHatchCard(rows[L3], world(rows), { cardId: t.id, kind: "include" }, tick()).ok, false);
});

test("E02 (observed in play): a fresh check cannot reuse a drawing from an earlier test set", () => {
  const rows: Rows = {};
  const { model } = playL1(rows);
  const setId = reserveSix(rows);
  apply(rows, L3, (l, w) => recordHatchRun(l, w, { taskId: "check", modelId: model, testSetId: setId, items: judgeAll(rows, model, setId) }, tick()));
  // The child traces one of the six again for the "fresh" check.
  const traced = world(rows).cards.get(world(rows).testSets[0].cardIds[2])!;
  const copy = apply(rows, L3, (l, w) => addHatchCard(l, w, { source: "learner", intent: "test", label: traced.currentLabel, b64: traced.b64 }, tick()));
  const refused = reserveHatchTestSet(rows[L3], world(rows), { name: "fresh check", cardIds: [copy.id], role: "fresh" }, tick());
  assert.equal(refused.ok, false, "the ledger refuses it");
  // Even reserved as a plain check, a run on it is never reported as fresh.
  const plain = apply(rows, L3, (l, w) => reserveHatchTestSet(l, w, { name: "again", cardIds: [copy.id] }, tick()));
  const run = apply(rows, L3, (l, w) => recordHatchRun(l, w, { taskId: "again", modelId: model, testSetId: plain.id, items: judgeAll(rows, model, plain.id) }, tick()));
  assert.equal(hatchReport(world(rows), run.id)!.claim, "descriptive");
});

test("P03 (observed in play): a later lesson's newer version never re-locks an earlier lesson", () => {
  const rows: Rows = {};
  playL1(rows);
  assert.equal(lessonTaught(world(rows), L1).covered, true);
  // L2 adds a card: L1's own cards are still covered by L1's model.
  apply(rows, L2, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "donut", b64: draw("donut", 5) }, tick()));
  assert.equal(world(rows).stale, true, "the module-wide collection changed");
  assert.equal(lessonTaught(world(rows), L1).covered, true, "but L1's step is not re-opened");
  assert.equal(lessonTaught(world(rows), L2).covered, false, "L2's own untaught card does count against L2");
  apply(rows, L2, (l, w) => teachHatch(l, w, CLASSES, tick()));
  assert.equal(lessonTaught(world(rows), L2).covered, true);
  assert.equal(lessonTaught(world(rows), L1).covered, true);
  // An L1 card added AFTER L2 taught is not covered until something teaches it.
  apply(rows, L1, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "robot", b64: draw("robot", 6, 1) }, tick()));
  assert.equal(lessonTaught(world(rows), L1).covered, false);
});

// ── Review 998bc29e, P1-a: an untaught edit must re-open the CURRENT lesson ──
test("P02/P10 (review P1): a relabel after Teach re-opens the lesson until it is taught again", () => {
  const rows: Rows = {};
  const { rocket, model } = playL1(rows);
  assert.equal(lessonTaught(world(rows), L1).covered, true);
  apply(rows, L1, (l, w) => editHatchCard(l, w, { cardId: rocket, kind: "label", label: "robot" }, tick()));
  const w = world(rows);
  assert.equal(w.stale, true);
  assert.equal(lessonTaught(w, L1).covered, false, "the old model does not cover the relabelled card");
  assert.equal(lessonTaught(w, L1).coveringIds.has(model), false, "and old run evidence on it no longer counts");
  apply(rows, L1, (l, ww) => teachHatch(l, ww, CLASSES, tick()));
  assert.equal(lessonTaught(world(rows), L1).covered, true);
});

test("P02/P10 (review P1): exclude, include and redraw each re-open the lesson", () => {
  const rows: Rows = {};
  const { robot } = playL1(rows);
  const extra = apply(rows, L1, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "robot", b64: draw("robot", 70, 1) }, tick())).id;
  apply(rows, L1, (l, w) => teachHatch(l, w, CLASSES, tick()));
  assert.equal(lessonTaught(world(rows), L1).covered, true);
  apply(rows, L1, (l, w) => editHatchCard(l, w, { cardId: extra, kind: "exclude", reason: "It repeats another card" }, tick()));
  assert.equal(lessonTaught(world(rows), L1).covered, false, "exclude");
  apply(rows, L1, (l, w) => editHatchCard(l, w, { cardId: extra, kind: "include", reason: "It is a new style" }, tick()));
  assert.equal(lessonTaught(world(rows), L1).covered, true, "include restores exactly the taught collection");
  apply(rows, L1, (l, w) => editHatchCard(l, w, { cardId: robot, kind: "remove" }, tick()));
  apply(rows, L1, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "robot", b64: draw("robot", 71) }, tick()));
  assert.equal(lessonTaught(world(rows), L1).covered, false, "redraw");
});

test("P03 (review P1): a later lesson's edit to an earlier lesson's card never erases the earlier lesson's credit", () => {
  const rows: Rows = {};
  const { rocket } = playL1(rows);
  apply(rows, L2, (l, w) => editHatchCard(l, w, { cardId: rocket, kind: "label", label: "robot" }, tick()));
  assert.equal(lessonTaught(world(rows), L2).covered, false, "L2 changed the collection and must teach");
  assert.equal(lessonTaught(world(rows), L1).covered, true, "L1's own record is unchanged");
  apply(rows, L2, (l, w) => teachHatch(l, w, CLASSES, tick()));
  assert.equal(lessonTaught(world(rows), L2).covered, true);
  assert.equal(lessonTaught(world(rows), L1).covered, true);
});

// ── Review 998bc29e, P1-b: two devices, same sequence, same millisecond ──
test("merge (review P1): same seq + same ms on two devices keeps BOTH drawings, in either merge order", () => {
  const now = 1_760_000_500_000;
  const a: Rows = {}, b: Rows = {};
  apply(a, L2, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "rocket", b64: draw("rocket", 81) }, now));
  apply(b, L2, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "robot", b64: draw("robot", 82) }, now));
  const ab = mergeHatchLedger(a[L2], b[L2], L2)!;
  const ba = mergeHatchLedger(b[L2], a[L2], L2)!;
  assert.equal(ab.cards.length, 2, "A then B");
  assert.equal(ba.cards.length, 2, "B then A");
  assert.deepEqual(ab, ba, "merge is commutative, byte for byte");
  const reloaded = JSON.parse(JSON.stringify(ab));
  assert.deepEqual(world({ [L2]: reloaded }).teaching.map((c) => c.currentLabel).sort(), ["robot", "rocket"]);
});

test("merge (review P1): a same-card relabel from two devices at the same ms resolves the same way in both orders", () => {
  const rows: Rows = {};
  const { rocket } = playL1(rows);
  const base = reload(rows);
  const now = 1_760_000_900_000;
  const a = reload(base), b = reload(base);
  apply(a, L1, (l, w) => editHatchCard(l, w, { cardId: rocket, kind: "label", label: "robot" }, now));
  apply(b, L1, (l, w) => editHatchCard(l, w, { cardId: rocket, kind: "label", label: "donut" }, now));
  const ab = mergeHatchLedger(a[L1], b[L1], L1)!;
  const ba = mergeHatchLedger(b[L1], a[L1], L1)!;
  assert.equal(ab.edits.length, 2, "both edits are kept as history");
  const la = world({ [L1]: ab }).cards.get(rocket)!.currentLabel;
  const lb = world({ [L1]: ba }).cards.get(rocket)!.currentLabel;
  assert.equal(la, lb, "both devices fold to the same current label");
});

test("P05: repeating the same run is not more evidence", () => {
  const rows: Rows = {};
  const { model } = playL1(rows);
  const setId = reserveSix(rows);
  for (let i = 0; i < 3; i++) apply(rows, L3, (l, w) => recordHatchRun(l, w, { taskId: "check", modelId: model, testSetId: setId, items: judgeAll(rows, model, setId) }, tick()));
  const w = world(rows);
  assert.equal(w.runs.length, 3, "every run is kept as history");
  assert.equal(distinctRuns(w).length, 1, "but it is one piece of evidence");
});

test("P09: legacy drawings import only by explicit choice, marked legacy, never twice", () => {
  const rows: Rows = {};
  playL1(rows);
  const legacy = { classId: "robot", b64: draw("robot", 4242) };
  assert.equal([...world(rows).cards.values()].some((c) => c.legacy), false, "nothing imports on its own");
  const imp = apply(rows, L1, (l, w) => importLegacyHatchCard(l, w, legacy, tick()));
  const card = world(rows).cards.get(imp.id)!;
  assert.equal(card.legacy, true);
  assert.match(card.originId, /^legacy:px-/);
  assert.equal(importLegacyHatchCard(rows[L1], world(rows), legacy, tick()).ok, false);
});

test("merge: union by id is idempotent and commutative; two devices never collide ids", () => {
  const a: Rows = {}, b: Rows = {};
  apply(a, L2, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "donut", b64: draw("donut", 1) }, 1_760_000_100_000));
  apply(b, L2, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "donut", b64: draw("donut", 2) }, 1_760_000_200_000));
  assert.equal(a[L2].seq, b[L2].seq, "both devices minted seq 1");
  assert.notEqual(a[L2].cards[0].id, b[L2].cards[0].id);
  const ab = mergeHatchLedger(a[L2], b[L2], L2)!;
  const ba = mergeHatchLedger(b[L2], a[L2], L2)!;
  assert.equal(ab.cards.length, 2);
  assert.deepEqual(ab.cards.map((c) => c.id), ba.cards.map((c) => c.id));
  assert.deepEqual(mergeHatchLedger(ab, ab, L2), ab);
  assert.equal(mergeHatchLedger(undefined, undefined, L2), undefined);
  assert.equal(mergeHatchLedger({ v: 99 }, null, L2), undefined, "an unknown version is dropped, not guessed");
});

test("labs: prepared Lab experiments live apart from My Hatch", () => {
  const rows: Rows = {};
  apply(rows, L1, (l) => recordHatchLab(l, { taskId: "try-it", kind: "lab-predict", data: { predicted: "robot", nearest: "lab-robot-2", added: "lab-rocket-3" } }, tick()));
  const w = world(rows);
  assert.equal(w.labs.length, 1);
  assert.equal(w.myHatch.length, 0);
  assert.equal(w.latestModel, null);
});

test("R2-01: revisit L1 after L2/L3, edit and Teach the full owned collection", () => {
  const rows: Rows = {};
  const { rocket } = playL1(rows);
  const donut = apply(rows, L2, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "donut", b64: draw("donut", 921) }, tick())).id;
  apply(rows, L2, (l, w) => teachHatch(l, w, CLASSES, tick()));
  reserveSix(rows);
  apply(rows, L1, (l, w) => editHatchCard(l, w, { cardId: rocket, kind: "label", label: "robot" }, tick()));
  assert.equal(lessonTaught(world(rows), L1).covered, false);
  apply(rows, L1, (l, w) => teachHatch(l, w, CLASSES, tick()));
  assert.equal(lessonTaught(world(reload(rows)), L1).covered, true);
  assert.ok(world(rows).teaching.some(c => c.id === donut));
  const again = apply(rows, L1, (l, w) => teachHatch(l, w, CLASSES, tick()));
  assert.equal(again.reused, true);
  assert.equal(lessonTaught(world(rows), L1).covered, true);
});

import { comparisonEvidence } from "./comparison";
test("R2-02: comparison and control cannot certify a newly taught version", () => {
  const rows: Rows = {};
  const { model } = playL1(rows);
  const setId = reserveSix(rows);
  apply(rows, L3, (l,w) => recordHatchRun(l,w,{ taskId: "fair-test", modelId: model, testSetId: setId, items: judgeAll(rows,model,setId) },tick()));
  const taskId = "two-versions";
  const binding = comparisonEvidence(world(rows),L3,taskId).binding;
  apply(rows,L3,l => recordHatchLab(l,{taskId,kind:"keep-unchanged",data:binding},tick()));
  const run = apply(rows,L3,(l,w) => recordHatchRun(l,w,{taskId,modelId:model,testSetId:setId,items:judgeAll(rows,model,setId)},tick()));
  apply(rows,L3,l => recordHatchLab(l,{taskId,kind:"control",data:{...binding,runId:run.id,cardId:world(rows).runs.find(r => r.id === run.id)!.items.find(i => i.status === "scored" && i.predicted === i.expected)!.cardId}},tick()));
  assert.equal(comparisonEvidence(world(rows),L3,taskId).compared,true);
  assert.ok(comparisonEvidence(world(rows),L3,taskId).control);
  const freshIds = CLASSES.map((label,i) => apply(rows,L3,(l,w) => addHatchCard(l,w,{source:"learner",intent:"test",label,b64:draw(label,951+i)},tick())).id);
  const freshSet = apply(rows,L3,(l,w) => reserveHatchTestSet(l,w,{name:"fresh",cardIds:freshIds,role:"fresh"},tick())).id;
  const fresh = apply(rows,L3,(l,w) => recordHatchRun(l,w,{taskId,modelId:model,testSetId:freshSet,items:judgeAll(rows,model,freshSet)},tick())).id;
  assert.equal(comparisonEvidence(world(rows),L3,taskId).freshRun?.id,fresh);

  apply(rows,L1,(l,w) => addHatchCard(l,w,{source:"learner",intent:"teach",label:"donut",b64:draw("donut",931)},tick()));
  apply(rows,L1,(l,w) => teachHatch(l,w,CLASSES,tick()));
  const after = comparisonEvidence(world(reload(rows)),L3,taskId);
  assert.equal(after.compared,false);
  assert.equal(after.control,undefined);
  assert.equal(after.keep,undefined);
  assert.equal(after.freshRun,undefined);
  assert.equal(world(rows).runs.length,3,"history is retained");
  const nextModel = world(rows).latestModel!.id;
  const rerun = apply(rows,L3,(l,w) => recordHatchRun(l,w,{taskId,modelId:nextModel,testSetId:setId,items:judgeAll(rows,nextModel,setId)},tick()));
  assert.equal(comparisonEvidence(world(rows),L3,taskId).compared,true);
  assert.equal(comparisonEvidence(world(rows),L3,taskId).control,undefined,"the old control does not certify this new comparison");
  apply(rows,L3,(l,w) => recordHatchRun(l,w,{taskId,modelId:nextModel,testSetId:freshSet,items:judgeAll(rows,nextModel,freshSet)},tick()));
  assert.equal(comparisonEvidence(world(rows),L3,taskId).freshRun,undefined,"reusing the old fresh tray is a repair check");
  assert.ok(rerun.ok);
});

test("R2-02: unclear results cannot masquerade as successful controls", () => {
  const rows: Rows = {};
  const { model } = playL1(rows);
  const testSetId = reserveSix(rows);
  const taskId = "two-versions";
  const items = runOnTestSet(world(rows),model,testSetId).map(i => judgeItem(i,"unclear"));
  apply(rows,L3,(l,w) => recordHatchRun(l,w,{taskId:"fair-test",modelId:model,testSetId,items},tick()));
  const binding = comparisonEvidence(world(rows),L3,taskId).binding;
  apply(rows,L3,l => recordHatchLab(l,{taskId,kind:"keep-unchanged",data:binding},tick()));
  const runId = apply(rows,L3,(l,w) => recordHatchRun(l,w,{taskId,modelId:model,testSetId,items},tick())).id;
  assert.deepEqual(comparisonEvidence(world(rows),L3,taskId).sharedMatches,[]);
  apply(rows,L3,l => recordHatchLab(l,{taskId,kind:"control",data:{...binding,runId,cardId:items[0].cardId}},tick()));
  assert.equal(comparisonEvidence(world(rows),L3,taskId).control,undefined);
  apply(rows,L3,l => recordHatchLab(l,{taskId,kind:"control",data:{...binding,runId,noSharedMatch:true}},tick()));
  assert.ok(comparisonEvidence(world(reload(rows)),L3,taskId).control);
});

// ── Batch 3 · L4 artist / L6 style on cards ──────────────────────────────
const L4 = "blip-l4-new-eyes";
test("L4: a test card keeps its artist pseudonym and L6 style through reload and merge", () => {
  const rows: Rows = {};
  const { id } = apply(rows, L4, (l, w) => addHatchCard(l, w, { source: "learner", intent: "test", label: "robot", b64: draw("robot", 41), artist: "partner-1", style: "boxy" }, tick()));
  const back = world(reload(rows)).cards.get(id)!;
  assert.equal(back.artist, "partner-1");
  assert.equal(back.style, "boxy");
  const merged = mergeHatchLedger(rows[L4], reload(rows)[L4]);
  assert.equal(merged.cards.find((c) => c.id === id)?.artist, "partner-1");
});
test("L4: an artist must be a fixed pseudonym, never free text (no real names)", () => {
  const rows: Rows = {};
  const r = addHatchCard(emptyHatchLedger(L4), world(rows), { source: "learner", intent: "test", label: "rocket", b64: draw("rocket", 42), artist: "Aarav Sharma" as never }, tick());
  assert.equal(r.ok, false);
  const s = addHatchCard(emptyHatchLedger(L4), world(rows), { source: "learner", intent: "test", label: "rocket", b64: draw("rocket", 43), style: "Drawn by Aarav!" }, tick());
  assert.equal(s.ok, false);
});
test("L4: a ledger written before artist/style existed folds unchanged", () => {
  const rows: Rows = {};
  const { id } = apply(rows, L1, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "rocket", b64: draw("rocket", 44) }, tick()));
  const c = world(reload(rows)).cards.get(id)!;
  assert.equal(c.artist, undefined);
  assert.equal(c.style, undefined);
});

// ── Batch 4 · L7 Something Else and the child's own notes ────────────────
const L7 = "blip-l7-ghosts", L8 = "blip-l8-ghost-map";
const ghostTray = getPack("blip-l7-ghost-tray")!.cards;
/** A real outside-object drawing (a mailbox, a ball) in a fresh hand. */
const outside = (n: number, seed: number) => packPixels(rasterize(vary(ghostTray.filter((c) => c.classId === "else")[n].doodle, seed, { rot: 0.25, jitter: 0.02, shift: 0.06 })));
function threeClassHatch(rows: Rows) {
  for (const [i, c] of CLASSES.entries()) for (const k of [0, 1]) apply(rows, L1, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: c, b64: draw(c, 700 + i * 10 + k, k) }, tick()));
  return apply(rows, L1, (l, w) => teachHatch(l, w, CLASSES, tick())).modelId;
}

test("L7: a three-class collection fingerprints exactly as before Something Else existed", () => {
  const rows: Rows = {};
  threeClassHatch(rows);
  const w = world(rows);
  const ds = w.datasets.get(w.latestModel!.datasetId)!;
  assert.deepEqual(ds.classOrder, CLASSES, "no Something Else class until one is taught");
  assert.equal(w.stale, false, "an unchanged three-class Hatch does not read as changed");
  assert.equal(w.latestModel!.classOrder.length, 3);
});
test("L7: teaching one Something Else card makes a new version with four classes that can answer it", () => {
  const rows: Rows = {};
  const v1 = threeClassHatch(rows);
  const mailbox = outside(0, 7100);
  assert.equal(askModel(world(rows), v1, unpackPixels(mailbox))?.classId !== "else", true, "a three-class Hatch can only pick one of its three");
  for (const [n, seed] of [[0, 7101], [1, 7102]] as const) apply(rows, L7, (l, w) => addHatchCard(l, w, { source: "prepared", intent: "teach", label: "else", b64: outside(n, seed) }, tick()));
  assert.equal(world(rows).stale, true, "the collection changed");
  const { modelId: v2, reused } = apply(rows, L7, (l, w) => teachHatch(l, w, CLASSES, tick()));
  assert.equal(reused, false);
  const w = world(rows);
  assert.deepEqual(w.models.find((m) => m.id === v2)!.classOrder, [...CLASSES, "else"]);
  assert.equal(w.stale, false, "taught with four classes, fingerprinted with four classes");
  assert.equal(askModel(w, v2, unpackPixels(outside(0, 7103)))?.classId, "else");
});
test("L7: a mailbox reserved as 'else' stays in the same denominator on both versions", () => {
  const rows: Rows = {};
  const v1 = threeClassHatch(rows);
  const { id: m } = apply(rows, L7, (l, w) => addHatchCard(l, w, { source: "prepared", intent: "test", label: "else", b64: outside(0, 7200) }, tick()));
  const { id: r } = apply(rows, L7, (l, w) => addHatchCard(l, w, { source: "prepared", intent: "test", label: "robot", b64: draw("robot", 7201) }, tick()));
  const { id: set } = apply(rows, L7, (l, w) => reserveHatchTestSet(l, w, { name: "visitor objects", cardIds: [m, r] }, tick()));
  const run = (modelId: string) => {
    const items = runOnTestSet(world(rows), modelId, set).map((it) => judgeItem(it, it.predicted === it.expected ? "matches" : "different"));
    return apply(rows, L7, (l, w) => recordHatchRun(l, w, { taskId: "my-ghosts", modelId, testSetId: set, items }, tick())).id;
  };
  const r1 = run(v1);
  const before = hatchReport(world(rows), r1)!;
  assert.equal(before.tested, 2);
  assert.equal(world(rows).runs.at(-1)!.items.find((i) => i.cardId === m)!.status, "scored", "a wrong name on an outside object is a scored miss, not hidden");
  apply(rows, L7, (l, w) => addHatchCard(l, w, { source: "prepared", intent: "teach", label: "else", b64: outside(1, 7202) }, tick()));
  const v2 = apply(rows, L7, (l, w) => teachHatch(l, w, CLASSES, tick())).modelId;
  const r2 = run(v2);
  assert.equal(hatchReport(world(rows), r2)!.tested, 2, "same items, same denominator");
});
test("L7/L8: notes must point at real records, and a report needs its version, tray and run", () => {
  const rows: Rows = {};
  const v1 = threeClassHatch(rows);
  const { id: a } = apply(rows, L8, (l, w) => addHatchCard(l, w, { source: "prepared", intent: "test", label: "rocket", b64: draw("rocket", 7300) }, tick()));
  const { id: set } = apply(rows, L8, (l, w) => reserveHatchTestSet(l, w, { name: "Ghost Map tray", cardIds: [a] }, tick()));
  const items = runOnTestSet(world(rows), v1, set).map((it) => judgeItem(it, it.predicted === it.expected ? "matches" : "different"));
  const { id: run } = apply(rows, L8, (l, w) => recordHatchRun(l, w, { taskId: "grid-run", modelId: v1, testSetId: set, items }, tick()));
  const w = world(rows);
  const refuse = (n: Parameters<typeof addHatchNote>[2]) => assert.equal(addHatchNote(emptyHatchLedger(L8), w, n, tick()).ok, false, JSON.stringify(n));
  refuse({ taskId: "my-report", kind: "report", modelId: v1, testSetId: set });
  refuse({ taskId: "my-ghosts", kind: "journal", runId: "nope", cardId: a, choice: "close-not-same" });
  refuse({ taskId: "my-ghosts", kind: "journal", runId: run, cardId: "not-in-run", choice: "close-not-same" });
  refuse({ taskId: "my-report", kind: "report", modelId: v1, testSetId: "other-tray", runId: run });
  const { id } = apply(rows, L8, (l, ww) => addHatchNote(l, ww, { taskId: "my-report", kind: "report", modelId: v1, testSetId: set, runId: run, choices: ["outside-objects", "small-tray"] }, tick()));
  const back = world(reload(rows)).notes.find((n) => n.id === id)!;
  assert.deepEqual(back.choices, ["outside-objects", "small-tray"]);
  const merged = mergeHatchLedger(rows[L8], reload(rows)[L8], L8)!;
  assert.equal(merged.notes.filter((n) => n.id === id).length, 1, "merge keeps one copy of a note");
});
test("L7: a ledger written before notes existed folds with no notes", () => {
  const old = JSON.parse(JSON.stringify(emptyHatchLedger(L1)));
  delete old.notes;
  const w = resolveHatchWorld({ [L1]: old }, CLASSES);
  assert.deepEqual(w.notes, []);
  assert.deepEqual(mergeHatchLedger(old, old, L1)!.notes, []);
});

// ── Part C · 2026-10-13 release fixes: recaps say only what was recorded ──

const L5 = "blip-l5-break-it", L9 = "blip-l9-drop-day";
/** A fixed-width measure: every character is 0.6 em, so tests do not depend on fonts. */
const mono = (t: string, fs: number) => t.length * fs * 0.6;
const words = (ls: readonly string[]) => ls.join(" ").split(/\s+/).filter(Boolean);
const exhibitData = (over: Record<string, unknown>) => ({
  version: 1, matched: 4, tested: 9, tray: "exhibit tray", watchOuts: ["Rocket drawings can be named robot"],
  visitor: "practice drawings (solo): 0 of 3 matched on version 1", visitorSource: "solo-practice", repairCheck: null,
  decision: "kept My Hatch as it is", observation: "In solo practice, a drawing marked Rocket was named Robot by version 1.",
  explanation: "It matched 4 of 9 on the exhibit tray, and it can still get some drawings wrong.", ...over,
});
function exhibitRecap(data: Record<string, unknown>) {
  const rows: Rows = {};
  const { model } = playL1(rows);
  apply(rows, L9, (l, w) => addHatchNote(l, w, { taskId: "my-exhibit", kind: "exhibit", modelId: model, choice: "bounded", data }, tick()));
  return evidenceFor(world(rows), L9);
}

test("R1: the L9 recap names a SOLO visitor test as solo, read from the saved source, not the sentence's first word", () => {
  // The saved observation starts "In solo practice…", which the old check
  // (`observation.startsWith("Solo")`) read as a partner's drawings.
  const ev = exhibitRecap(exhibitData({}));
  const text = ev.lines.join(" ");
  assert.match(text, /Visitor test: solo practice with prepared drawings/);
  assert.doesNotMatch(text, /partner/i);
  // The parent line claims only what was recorded: nothing was said "out loud".
  assert.doesNotMatch(ev.parent.join(" "), /out loud/);
  assert.match(ev.parent.join(" "), /alone on prepared practice drawings/);
  // An exhibit saved before the source field existed still reads as solo.
  const legacy = exhibitRecap(exhibitData({ visitorSource: undefined }));
  assert.match(legacy.lines.join(" "), /solo practice/);
  assert.equal(exhibitVisitorSource({ visitor: "Partner 2: 3 of 3 matched on version 1" }), "partner");
});

test("R1: a partner's visitor test is named as a partner's, and a rerun after a change stays a repair check", () => {
  const partner = exhibitRecap(exhibitData({ visitorSource: "partner", visitor: "Partner 2: 1 of 3 matched on version 1" }));
  assert.match(partner.lines.join(" "), /a partner's drawings \(Partner 2: 1 of 3/);
  assert.match(partner.parent.join(" "), /A partner tested it with new drawings/);
  const changed = exhibitRecap(exhibitData({
    decision: "changed: added two rocket examples, then checked again",
    repairCheck: "the same visitor drawings on version 2: 2 of 3 matched (seen before the change, not a fresh test)",
  }));
  const text = changed.lines.join(" ");
  assert.match(text, /Visitor test: solo practice/, "the first run is the visitor test");
  assert.match(text, /Repair check: the same visitor drawings on version 2.*not a fresh test/, "the rerun keeps its provenance");
});

test("R3: recap lines wrap to the card and never lose a word, however long the chosen watch-out", () => {
  const rows: Rows = {};
  playL1(rows);
  const long = "Change one thing at a time, then check, and write down which drawing moved and why it moved";
  apply(rows, L5, (l) => recordHatchLab(l, { taskId: "sabotage", kind: "sabotage", data: { damaged: { from: "rocket", to: "donut" }, before: [{ got: "rocket" }], after: [{ got: "rocket" }] } }, tick()));
  apply(rows, L5, (l) => recordHatchLab(l, { taskId: "report", kind: "sabotage-report", data: { reason: "x", copyFate: "discard", watchOut: long, myHatch: { sameAsCopy: true } } }, tick()));
  const ev = evidenceFor(world(rows), L5);
  for (const [src, maxW, fs] of [[ev.parent, 440, 14.5], [ev.lines, 460, 15]] as const) {
    const out = wrapLines([...src], fs, maxW, mono);
    assert.ok(out.every((l) => mono(l, fs) <= maxW), `a wrapped line is wider than ${maxW}`);
    assert.deepEqual(words(out), words(src), "no word was dropped or cut");
  }
  assert.ok(ev.parent.join(" ").includes(long), "the whole watch-out is in the parent line");
  // A single word wider than the card is broken, not dropped.
  const huge = wrapLines(["x".repeat(200)], 14.5, 100, mono);
  assert.equal(huge.join(""), "x".repeat(200));
  assert.ok(huge.every((l) => mono(l, 14.5) <= 100));
});

test("R4: the L4 town set is never called a fresh check: one label for board, report and recap", () => {
  assert.equal(hatchSecondCheckLabel("fresh", false), "Fresh other-hands check");
  for (const claim of ["descriptive", "repair-check"] as const) {
    assert.doesNotMatch(hatchSecondCheckLabel(claim, true), /^Fresh/);
    assert.match(hatchSecondCheckLabel(claim, true), /not (a )?fresh/);
  }
  const rows: Rows = {};
  const { model } = playL1(rows);
  const town = (pack: string, role: "check" | "fresh", name: string) => {
    const ids = getPack(pack)!.cards.map((c) => apply(rows, L4, (l, w) => addHatchCard(l, w, { source: "prepared", intent: "test", label: c.classId, b64: packPixels(rasterize(c.doodle)), pack: { id: pack, cardId: c.id }, artist: "town-set" }, tick())).id);
    const setId = apply(rows, L4, (l, w) => reserveHatchTestSet(l, w, { name, cardIds: ids, role }, tick())).id;
    apply(rows, L4, (l, w) => recordHatchRun(l, w, { taskId: "t", modelId: model, testSetId: setId, items: judgeAll(rows, model, setId) }, tick()));
  };
  town("hatch-l4-town", "check", "other hands: the town set");
  town("hatch-l4-town-fresh", "fresh", "fresh other hands: the town set");
  const ev = evidenceFor(world(rows), L4);
  const text = ev.lines.join(" ");
  assert.match(text, /More town-set drawings \(prepared practice, not a fresh test\)/);
  assert.doesNotMatch(text, /Fresh other-hands check/);
  assert.match(ev.parent.join(" "), /more prepared drawings \(practice, not a fresh test\)/);
});
