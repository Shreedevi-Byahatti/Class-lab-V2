/**
 * doodle-f02-mixed-version-check: what happens to the Lesson 2 card check
 * (QA F-02's `trayChecks` events) when a client built BEFORE them saves the
 * same lesson. That client's sanitizeLedger keeps only the arrays it knows, so
 * its save drops `trayChecks`. This plays the real old code against the new.
 *
 *   OLD=<path to a checkout of the old build's client/src/lib/doodle> \
 *     pnpm -F @class-lab/api exec tsx ../scripts/doodle-f02-mixed-version-check.mts
 *
 * Pure: ledgers in memory, no browser, no API, no database.
 */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { addCard, recordTrayCheck, recordTrayReviewAudit, retireCard } from "../client/src/lib/doodle/ledger";
import { mergeDoodleLedger as mergeNew } from "../client/src/lib/doodle/merge";
import { trayCheckView } from "../client/src/lib/doodle/trayCheck";
import { emptyLedger, type DoodleLedger } from "../client/src/lib/doodle/types";
import { packPixels } from "../client/src/lib/trainer/pack64";
import { rasterize } from "../client/src/lib/trainer/raster";
import { DOODLE_SHAPES } from "../client/src/lib/trainer/packs";

const OLD = process.env.OLD;
if (!OLD) { console.error("set OLD to the old build's client/src/lib/doodle"); process.exit(2); }
const { mergeDoodleLedger: mergeOld, sanitizeLedger: sanitizeOld } = await import(pathToFileURL(`${OLD}/merge.ts`).href).then(async (m) => ({ ...m, ...(await import(pathToFileURL(`${OLD}/fold.ts`).href)) }));

let failures = 0;
const check = (name: string, fn: () => void) => { try { fn(); console.log(`PASS  ${name}`); } catch (e) { failures++; console.log(`FAIL  ${name}: ${(e as Error).message.split("\n")[0]}`); } };
const ok = <T extends { ok: boolean }>(r: T) => { assert.ok(r.ok, JSON.stringify(r)); return r as T & { ok: true; ledger: DoodleLedger; id: string }; };

const TASK = "look-at-your-trays", L2 = "doodle-l2-teach-it";
const circle = packPixels(rasterize(DOODLE_SHAPES.CIRCLE)), triangle = packPixels(rasterize(DOODLE_SHAPES.TRIANGLE));

// S4: 3 circles + a triangle in Circle, 4 triangles in Triangle
let l = emptyLedger(L2); const ids: string[] = [];
for (const [cls, b64] of [["circle", circle], ["circle", circle], ["circle", circle], ["circle", triangle], ["triangle", triangle], ["triangle", triangle], ["triangle", triangle], ["triangle", triangle]] as const) {
  const r = ok(addCard(l, { source: "child", drawnAs: "train", intendedClassId: cls, b64 }, 1000 + ids.length)); l = r.ledger; ids.push(r.id);
}
const beforeStep = l;
// S5 on the NEW client: Circle for the triangle (sent back), then Triangle (moved); the rest kept
let t = 2000;
l = ok(recordTrayCheck(l, { kind: "name", taskId: TASK, cardId: ids[3], tray: "circle", answer: "circle", result: "look-again" }, t++)).ledger;
for (const i of [0, 1, 2]) l = ok(recordTrayCheck(l, { kind: "name", taskId: TASK, cardId: ids[i], tray: "circle", answer: "circle", result: "keep" }, t++)).ledger;
for (const i of [4, 5, 6, 7]) l = ok(recordTrayCheck(l, { kind: "name", taskId: TASK, cardId: ids[i], tray: "triangle", answer: "triangle", result: "keep" }, t++)).ledger;
l = ok(retireCard(l, ids[3], t++)).ledger;
const copy = ok(addCard(l, { source: "child", drawnAs: "train", intendedClassId: "triangle", b64: triangle }, t++)); l = copy.ledger;
l = ok(recordTrayCheck(l, { kind: "name", taskId: TASK, cardId: ids[3], tray: "circle", answer: "triangle", result: "move", copyId: copy.id }, t++)).ledger;
l = ok(recordTrayReviewAudit(l, { taskId: TASK, checked: 8, moved: 1, out: 0 }, t++)).ledger;
const newSaved = l;

// an OLD tab (opened before the deploy, holding the pre-step copy) saves the lesson
const oldSave = mergeOld(newSaved, beforeStep, L2) as DoodleLedger & { trayChecks?: unknown[] };
const live = (x: DoodleLedger) => x.cards.filter((c) => c.drawnAs === "train" && !c.retiredAt);

check("old client: the new ledger is valid to it (nothing rejected)", () => {
  const rejected: unknown[] = []; assert.ok(sanitizeOld(newSaved, L2, rejected)); assert.deepEqual(rejected, []);
});
check("old client save DROPS trayChecks (the risk is real)", () => assert.equal(oldSave.trayChecks, undefined));
check("old client save keeps the Triangle copy", () => assert.equal(oldSave.cards.find((c) => c.id === copy.id)?.intendedClassId, "triangle"));
check("old client save with a stale pre-step copy UN-RETIRES the moved card (old merge: local card wins)", () => {
  // a known limit of the old build, recorded rather than hidden: the triangle is back in Circle on the server
  assert.equal(oldSave.cards.find((c) => c.id === ids[3])?.retiredAt, undefined);
  assert.equal(live(oldSave).filter((c) => c.intendedClassId === "circle").length, 4);
});
check("new merge: a retire is sticky, whichever side is stale", () => {
  for (const [server, local] of [[oldSave, newSaved], [newSaved, oldSave], [oldSave, beforeStep], [beforeStep, newSaved]] as const) {
    const m = mergeNew(server, local, L2)!;
    if ([server, local].some((x) => x.cards.find((c) => c.id === ids[3])?.retiredAt)) assert.ok(m.cards.find((c) => c.id === ids[3])?.retiredAt, "retire lost");
  }
});
check("same device returns on the new client: the retire comes back", () => {
  const back = mergeNew(oldSave, newSaved, L2)!;
  assert.ok(back.cards.find((c) => c.id === ids[3])?.retiredAt);
  assert.equal(live(back).filter((c) => c.intendedClassId === "circle").length, 3);
});
check("old client save KEEPS the old-shape audit row (counts survive)", () => {
  const a = oldSave.audits.find((x) => x.taskId === TASK); assert.ok(a); assert.equal(a!.moved, 1); assert.equal(a!.datasetId, null);
});
check("same device returns on the new client: its local events merge back in full", () => {
  const back = mergeNew(oldSave, newSaved, L2)!;
  assert.deepEqual(back.trayChecks.map((e) => e.id), newSaved.trayChecks.map((e) => e.id));
  const v = trayCheckView(back.trayChecks, TASK, back.cards, live(back));
  assert.equal(v.stories.find((s) => s.root === ids[3])?.picks.join(","), "circle,triangle", "first wrong name kept");
});
check("a NEW device after the old save: per-card events are gone, the audit marks the step checked earlier", () => {
  const fresh = mergeNew(oldSave, undefined, L2)!;
  assert.equal(fresh.trayChecks.length, 0);
  const v = trayCheckView(fresh.trayChecks, TASK, fresh.cards, live(fresh));
  assert.equal(v.started, false);
  assert.ok(fresh.audits.some((x) => x.taskId === TASK), "the board shows 'checked earlier' from this row");
  // and the un-retired triangle is back in Circle: the board's earlier mode
  // leaves a card whose clear shape contradicts its tray to be named again
  // (played in scripts/doodle-f02-tray-check-replay.mjs)
  assert.equal(live(fresh).filter((c) => c.intendedClassId === "circle").length, 4);
});
check("new client after an old save: re-merging with the server never duplicates or reorders events", () => {
  const once = mergeNew(oldSave, newSaved, L2)!; const twice = mergeNew(once, newSaved, L2)!;
  assert.deepEqual(twice.trayChecks, once.trayChecks);
});

console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
process.exit(failures ? 1 : 0);
