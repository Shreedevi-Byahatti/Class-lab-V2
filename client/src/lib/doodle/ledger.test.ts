/**
 * Ledger reducers + fold + merge, headless: `node --import tsx --test`.
 * Excluded from the client tsconfig (see client/tsconfig.json).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { addCard, addEvidence, mintDataset, mintModel, recordTrial, seedPrepared, setDoodleNonce, setPlan, artifactEvent } from "./ledger";
import { resolveDoodleWorld, roleForNewTrial, supportedMatchCount } from "./fold";
import { mergeDoodleLedger } from "./merge";
import { emptyLedger, CAPS, type DoodleLedger } from "./types";
import { packPixels } from "../trainer/pack64";

const B64 = packPixels(new Float32Array(1024).fill(0.5));
const ORDER = ["circle", "triangle"];
const LESSONS = ["doodle-l1", "doodle-l2", "doodle-l3"];

function must<T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> {
  if (!r.ok) throw new Error(`refused: ${(r as { reason: string }).reason}`);
  return r as Extract<T, { ok: true }>;
}

function l2WithModel(): { ledger: DoodleLedger; cardIds: string[]; modelId: string } {
  let l = emptyLedger("doodle-l2");
  const cardIds: string[] = [];
  const labels: Record<string, string> = {};
  for (let i = 0; i < 4; i++) for (const cls of ORDER) {
    const r = must(addCard(l, { source: "child", drawnAs: "train", intendedClassId: cls, b64: B64 }, 1000 + i));
    l = r.ledger; cardIds.push(r.id); labels[r.id] = cls;
  }
  const d = must(mintDataset(l, { cardIds, labels, classOrder: ORDER, reason: "first-teach", basedOn: null }, 2000));
  l = d.ledger;
  const m = must(mintModel(l, { datasetId: d.id, k: 1, classOrder: ORDER, source: "child" }, 2001));
  return { ledger: m.ledger, cardIds, modelId: m.id };
}

test("ids are unique and survive eviction (seq, not count)", () => {
  let l = emptyLedger("doodle-l1");
  const a = must(addCard(l, { source: "child", drawnAs: "practice", intendedClassId: null, b64: B64 }));
  l = a.ledger;
  const b = must(addCard(l, { source: "child", drawnAs: "practice", intendedClassId: null, b64: B64 }));
  assert.notEqual(a.id, b.id);
  // `${lessonId}:c${seq}` then the minting millisecond and a nonce
  assert.match(a.id, /^doodle-l1:c1\.[0-9a-z]+\.[0-9a-f]{16}$/);
  assert.match(b.id, /^doodle-l1:c2\.[0-9a-z]+\.[0-9a-f]{16}$/);
});

test("teach twice on the same tray mints ONE dataset and ONE model", () => {
  const { ledger, cardIds, modelId } = l2WithModel();
  const labels: Record<string, string> = {};
  cardIds.forEach((id, i) => { labels[id] = ORDER[i % 2]; });
  const again = must(mintDataset(ledger, { cardIds, labels, classOrder: ORDER, reason: "add-examples", basedOn: null }, 3000));
  assert.equal(again.reused, true);
  assert.equal(ledger.datasetVersions.length, 1);
  const m2 = must(mintModel(ledger, { datasetId: again.id, k: 1, classOrder: ORDER, source: "child" }));
  assert.equal(m2.reused, true);
  assert.equal(m2.id, modelId);
});

test("a relabel is a NEW dataset version, the old one is untouched", () => {
  const { ledger, cardIds } = l2WithModel();
  const labels: Record<string, string> = {};
  cardIds.forEach((id, i) => { labels[id] = ORDER[i % 2]; });
  labels[cardIds[0]] = "triangle";
  const v2 = must(mintDataset(ledger, { cardIds, labels, classOrder: ORDER, reason: "relabel", basedOn: ledger.datasetVersions[0].id }, 4000));
  assert.equal(v2.reused, false);
  assert.equal(v2.ledger.datasetVersions.length, 2);
  assert.equal(v2.ledger.datasetVersions[0].labels[cardIds[0]], "circle");
  assert.equal(v2.ledger.datasetVersions[1].labels[cardIds[0]], "triangle");
});

test("training cap refuses, never evicts", () => {
  const l = emptyLedger("doodle-l2");
  const ids = Array.from({ length: CAPS.trainingCards + 1 }, (_, i) => `doodle-l2:c${i}`);
  const labels: Record<string, string> = {};
  ids.forEach((id) => { labels[id] = "circle"; });
  const r = mintDataset(l, { cardIds: ids, labels, classOrder: ORDER, reason: "add-examples", basedOn: null });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.reason, "training_full");
});

test("a card that was EVER trained can never be a new test again — across lessons and a reload", () => {
  const { ledger: l2, cardIds } = l2WithModel();
  // L3: draws a fresh test card, runs it
  let l3 = emptyLedger("doodle-l3");
  const fresh = must(addCard(l3, { source: "child", drawnAs: "test", intendedClassId: "circle", b64: B64 }));
  l3 = fresh.ledger;
  let world = resolveDoodleWorld({ "doodle-l2": { doodle: l2 }, "doodle-l3": { doodle: l3 } }, LESSONS);
  assert.equal(roleForNewTrial(world, world.cards.get(fresh.id)!, ORDER), "new-test");
  assert.equal(roleForNewTrial(world, world.cards.get(cardIds[0])!, ORDER), "tried-before", "a training card is never a fresh test");
  // L3 later moves the fresh card INTO training (new version referencing an L3 card + L2 cards)
  const labels: Record<string, string> = {};
  cardIds.forEach((id, i) => { labels[id] = ORDER[i % 2]; });
  labels[fresh.id] = "circle";
  const v2 = must(mintDataset(l3, { cardIds: [...cardIds, fresh.id], labels, classOrder: ORDER, reason: "move-test-to-train", basedOn: l2.datasetVersions[0].id }));
  l3 = v2.ledger;
  // "reload": round-trip both ledgers through JSON, fold again
  world = resolveDoodleWorld(JSON.parse(JSON.stringify({ "doodle-l2": { doodle: l2 }, "doodle-l3": { doodle: l3 } })), LESSONS);
  assert.equal(world.everTrained.has(fresh.id), true);
  assert.equal(roleForNewTrial(world, world.cards.get(fresh.id)!, ORDER), "tried-before");
  assert.equal(world.rejected.length, 0);
});

test("trials never group across models; unclear/outside never enter the count", () => {
  const { ledger, cardIds, modelId } = l2WithModel();
  let l = ledger;
  const t1 = must(recordTrial(l, { modelId, cardId: cardIds[0], returned: "circle", judgment: "matches", role: "new-test" })); l = t1.ledger;
  const t2 = must(recordTrial(l, { modelId, cardId: cardIds[1], returned: "circle", judgment: "not-what-i-drew", corrected: "triangle", role: "new-test" })); l = t2.ledger;
  const t3 = must(recordTrial(l, { modelId, cardId: null, returned: "triangle", judgment: "neither", role: "outside-group" })); l = t3.ledger;
  const t4 = must(recordTrial(l, { modelId, cardId: cardIds[2], returned: "circle", judgment: "unclear", role: "new-test" })); l = t4.ledger;
  const t5 = must(recordTrial(l, { modelId: "doodle-l2:m99", cardId: cardIds[3], returned: "circle", judgment: "matches", role: "new-test" })); l = t5.ledger;
  const world = resolveDoodleWorld({ "doodle-l2": { doodle: l } }, LESSONS);
  assert.deepEqual(supportedMatchCount(world, modelId), { matched: 1, checked: 2 });
  assert.equal(world.trialsByModel.get("doodle-l2:m99")!.length, 1);
});

test("trial invariants: no-result has no label; a correction names the intended group", () => {
  const { ledger, modelId } = l2WithModel();
  assert.equal(recordTrial(ledger, { modelId, cardId: null, returned: "circle", judgment: "no-result", role: "practice" }).ok, false);
  assert.equal(recordTrial(ledger, { modelId, cardId: null, returned: "circle", judgment: "not-what-i-drew", role: "new-test" }).ok, false);
  assert.equal(recordTrial(ledger, { modelId, cardId: null, returned: null, judgment: "no-result", role: "practice" }).ok, true);
});

test("an evidence card whose trials span two models is dropped by the fold, not the lesson", () => {
  const { ledger, cardIds, modelId } = l2WithModel();
  let l = ledger;
  const a = must(recordTrial(l, { modelId, cardId: cardIds[0], returned: "circle", judgment: "matches", role: "new-test" })); l = a.ledger;
  const b = must(recordTrial(l, { modelId: "doodle-l2:m77", cardId: cardIds[1], returned: "circle", judgment: "matches", role: "new-test" })); l = b.ledger;
  const bad = must(addEvidence(l, { taskId: "s5", kind: "mismatch", trialIds: [a.id, b.id] }, 0)); l = bad.ledger;
  const good = must(addEvidence(l, { taskId: "s5", kind: "no-mismatch-found", trialIds: [a.id], nextTry: "a wobbly circle" }, 1)); l = good.ledger;
  const world = resolveDoodleWorld({ "doodle-l2": { doodle: l } }, LESSONS);
  assert.equal(world.evidence.length, 1);
  assert.equal(world.evidence[0].kind, "no-mismatch-found");
  assert.equal(world.rejected.length, 1);
  assert.equal(world.trialsByModel.size, 2, "the trials themselves are kept");
});

test("zod drops the ITEM, not the row", () => {
  const { ledger } = l2WithModel();
  const corrupt = JSON.parse(JSON.stringify(ledger));
  corrupt.cards.push({ id: "x", garbage: true });
  corrupt.trials.push("not a trial");
  const world = resolveDoodleWorld({ "doodle-l2": { doodle: corrupt } }, LESSONS);
  assert.equal(world.cards.size, 8);
  assert.equal(world.rejected.length, 2);
  assert.equal(world.currentModel?.id, ledger.modelVersions[0].id);
});

test("merge is a union by id, idempotent and commutative; plan = latest", () => {
  const { ledger } = l2WithModel();
  const local = must(setPlan(ledger, { a: { classId: "circle", world: "ocean", action: "fish-swim" }, b: { classId: "triangle", world: "space", action: "rocket-launch" } }, 5000)).ledger;
  const server = must(setPlan(must(addCard(ledger, { source: "child", drawnAs: "test", intendedClassId: "circle", b64: B64 })).ledger,
    { a: { classId: "circle", world: "garden", action: "flower-bloom" }, b: { classId: "triangle", world: "snow", action: "snow-fall" } }, 4000)).ledger;
  const m1 = mergeDoodleLedger(server, local, "doodle-l2")!;
  const m2 = mergeDoodleLedger(local, server, "doodle-l2")!;
  assert.equal(m1.cards.length, 9);
  assert.deepEqual(new Set(m1.cards.map((c) => c.id)), new Set(m2.cards.map((c) => c.id)));
  assert.equal(m1.plan?.a.world, "ocean", "the later plan wins");
  assert.equal(m1.seq, Math.max(server.seq, local.seq));
  const m3 = mergeDoodleLedger(m1, m1, "doodle-l2")!;
  assert.equal(m3.cards.length, 9);
  assert.equal(mergeDoodleLedger(undefined, undefined, "doodle-l2"), undefined);
});

test("plan refuses two same worlds; alias is validated", () => {
  const l = emptyLedger("doodle-l7");
  assert.equal(setPlan(l, { a: { classId: "circle", world: "ocean", action: "fish-swim" }, b: { classId: "triangle", world: "ocean", action: "bubbles-rise" } }).ok, false);
  assert.equal(artifactEvent(l, { kind: "alias", alias: "Maker Mo" }).ok, true);
  assert.equal(artifactEvent(l, { kind: "alias", alias: "a-very-long-alias-with-dashes" }).ok, false);
});

test("guest cards: bytes are kept only up to the per-lesson cap; ephemeral is fine", () => {
  let l = emptyLedger("doodle-l8");
  for (let i = 0; i < CAPS.guestCardsPerLesson; i++) l = must(addCard(l, { source: "teacher-guest", drawnAs: "test", intendedClassId: null, b64: B64 })).ledger;
  assert.equal(addCard(l, { source: "teacher-guest", drawnAs: "test", intendedClassId: null, b64: B64 }).ok, false);
  assert.equal(addCard(l, { source: "teacher-guest", drawnAs: "test", intendedClassId: null, ephemeral: true }).ok, true);
});

/* ── id collisions across tabs / offline devices (tracing slice 2a) ──────────
 * A fact's id is minted ONCE, when the fact is created, and must be unique
 * across every copy of the ledger: two tabs or an offline device fork the same
 * ledger, each mint "the next" id, and the union-by-id merge must keep both
 * facts. Legacy `${lessonId}:${prefix}${seq}` ids load and merge unchanged. */
const LEGACY = JSON.parse(readFileSync(new URL("./fixtures/legacy-ledger-db3eebd0.json", import.meta.url), "utf8")) as DoodleLedger;

test("collision: two tabs fork one ledger and each add a card AND a trial; the merge keeps all four, in both orders", () => {
  const { ledger: base, cardIds, modelId } = l2WithModel();
  const tabA = must(recordTrial(must(addCard(base, { source: "child", drawnAs: "test", intendedClassId: "circle", b64: B64 }, 5000)).ledger,
    { modelId, cardId: cardIds[0], returned: "circle", judgment: "matches", role: "new-test" }, 5001)).ledger;
  const tabB = must(recordTrial(must(addCard(base, { source: "child", drawnAs: "test", intendedClassId: "triangle", b64: B64 }, 5000)).ledger,
    { modelId, cardId: cardIds[1], returned: "triangle", judgment: "matches", role: "new-test" }, 5001)).ledger;
  for (const [a, b] of [[tabA, tabB], [tabB, tabA]] as const) {
    const m = mergeDoodleLedger(a, b, "doodle-l2")!;
    assert.equal(m.cards.length, base.cards.length + 2, "both tabs' new cards survive");
    assert.equal(m.trials.length, base.trials.length + 2, "both tabs' new trials survive");
    assert.deepEqual(new Set(m.trials.map((t) => t.cardId)), new Set([cardIds[0], cardIds[1]]));
  }
  const ab = mergeDoodleLedger(tabA, tabB, "doodle-l2")!, ba = mergeDoodleLedger(tabB, tabA, "doodle-l2")!;
  assert.deepEqual(new Set(ab.cards.map((c) => c.id)), new Set(ba.cards.map((c) => c.id)));
  assert.deepEqual(new Set(ab.trials.map((t) => t.id)), new Set(ba.trials.map((t) => t.id)));
});

test("collision: an offline device and the server both add a card in the SAME millisecond at the same seq; both survive", () => {
  const base = emptyLedger("doodle-l1");
  const online = must(addCard(base, { source: "child", drawnAs: "train", intendedClassId: "circle", b64: B64 }, 7000)).ledger;
  const offline = must(addCard(base, { source: "child", drawnAs: "train", intendedClassId: "triangle", b64: B64 }, 7000)).ledger;
  const m = mergeDoodleLedger(online, offline, "doodle-l1")!;
  assert.equal(m.cards.length, 2);
  assert.deepEqual(new Set(m.cards.map((c) => c.intendedClassId)), new Set(["circle", "triangle"]));
});

test("the nonce is what separates them: forcing one nonce brings the old collision back", () => {
  const restore = setDoodleNonce(() => "0000000000000000");
  try {
    const base = emptyLedger("doodle-l1");
    const a = must(addCard(base, { source: "child", drawnAs: "train", intendedClassId: "circle", b64: B64 }, 7000));
    const b = must(addCard(base, { source: "child", drawnAs: "train", intendedClassId: "triangle", b64: B64 }, 7000));
    assert.equal(a.id, b.id);
    assert.equal(mergeDoodleLedger(a.ledger, b.ledger, "doodle-l1")!.cards.length, 1);
  } finally { restore(); }
});

test("same fact: re-merging a ledger with itself or with an earlier copy never duplicates a fact", () => {
  const { ledger, cardIds, modelId } = l2WithModel();
  const after = must(recordTrial(ledger, { modelId, cardId: cardIds[0], returned: "circle", judgment: "matches", role: "new-test" }, 5000)).ledger;
  const once = mergeDoodleLedger(after, ledger, "doodle-l2")!;
  const twice = mergeDoodleLedger(once, after, "doodle-l2")!;
  assert.equal(once.trials.length, after.trials.length);
  assert.equal(twice.trials.length, after.trials.length);
  assert.equal(mergeDoodleLedger(after, after, "doodle-l2")!.cards.length, after.cards.length);
});

test("same fact: two devices that each seed the SAME prepared pack merge to one prepared model and one copy of each card", () => {
  const pack = { id: "doodle-practice", cards: [{ id: "c", classId: "circle" }, { id: "t", classId: "triangle" }] };
  const a = must(seedPrepared(emptyLedger("doodle-l3"), pack, ORDER, 100)).ledger;
  const b = must(seedPrepared(emptyLedger("doodle-l3"), pack, ORDER, 900)).ledger;
  for (const m of [mergeDoodleLedger(a, b, "doodle-l3")!, mergeDoodleLedger(b, a, "doodle-l3")!]) {
    assert.equal(m.cards.length, 2, "one copy of each prepared card");
    assert.equal(m.datasetVersions.length, 1);
    assert.equal(m.modelVersions.filter((x) => x.source === "prepared").length, 1);
  }
});

test("legacy: an old ledger with seq ids loads unchanged, keeps every id, and new facts on top of it never collide", () => {
  const loaded = mergeDoodleLedger(LEGACY, undefined, "doodle-l2")!;
  assert.deepEqual(loaded.cards.map((c) => c.id), LEGACY.cards.map((c) => c.id));
  assert.deepEqual(loaded.trials.map((t) => t.id), LEGACY.trials.map((t) => t.id));
  assert.equal(mergeDoodleLedger(LEGACY, LEGACY, "doodle-l2")!.cards.length, LEGACY.cards.length);
  const modelId = LEGACY.modelVersions[LEGACY.modelVersions.length - 1].id;
  const tabA = must(recordTrial(LEGACY, { modelId, cardId: LEGACY.cards[2].id, returned: "circle", judgment: "matches", role: "new-test" }, 9000)).ledger;
  const tabB = must(recordTrial(LEGACY, { modelId, cardId: LEGACY.cards[3].id, returned: "triangle", judgment: "matches", role: "new-test" }, 9000)).ledger;
  const m = mergeDoodleLedger(tabA, tabB, "doodle-l2")!;
  assert.equal(m.trials.length, LEGACY.trials.length + 2);
  for (const id of LEGACY.trials.map((t) => t.id)) assert.ok(m.trials.some((t) => t.id === id), `legacy ${id} kept verbatim`);
  assert.ok(m.seq >= LEGACY.seq + 1, "seq keeps counting from the legacy ledger");
});

test("ids fit the 64-character schema cap for the longest lesson id", () => {
  let l = emptyLedger("doodle-l9-ready-for-guests");
  l = { ...l, seq: 99998 };
  const c = must(addCard(l, { source: "child", drawnAs: "train", intendedClassId: "circle", b64: B64 }));
  assert.ok(c.id.length <= 64, `${c.id} is ${c.id.length} chars`);
  assert.ok(c.id.startsWith("doodle-l9-ready-for-guests:"), "the lesson prefix is kept");
});

test("every Doodle project's longest possible new id fits the 64-character cap (sanitize would drop it)", () => {
  const projects = JSON.parse(readFileSync(new URL("../../data/projects/index.json", import.meta.url), "utf8")) as string[];
  const doodle = projects.filter((p) => p.startsWith("doodle-"));
  assert.ok(doodle.length >= 9, `found ${doodle.length} Doodle projects`);
  for (const id of doodle) {
    // 5-digit seq, an 8-char base-36 millisecond (good past 2059), 16 hex nonce
    const l = { ...emptyLedger(id), seq: 99998 };
    const c = must(addCard(l, { source: "child", drawnAs: "train", intendedClassId: "circle", b64: B64 }, 36 ** 8 - 1));
    assert.ok(c.id.length <= 64, `${id}: ${c.id} is ${c.id.length} chars`);
  }
});

/* ── L1 seed regression (found by the F0 browser run) ───────────────────────
 * DoodleBench used to seed Concy's AI with its OWN copy of the seed steps
 * (addCard × N, mintDataset, mintModel). Under the id nonce that copy mints
 * different ids per device, so two devices that both open L1 before either
 * saves keep TWO prepared models. seedPrepared mints pack-derived ids. */
const L1_SEED = { id: "doodle-l1-teacher", cards: [{ id: "a", classId: "circle" }, { id: "b", classId: "triangle" }, { id: "c", classId: "circle" }] };
function inlineSeed(l: DoodleLedger) {
  const ids: string[] = []; const labels: Record<string, string> = {};
  for (const pc of L1_SEED.cards) {
    const r = must(addCard(l, { source: "prepared", drawnAs: "train", intendedClassId: pc.classId, pack: { id: L1_SEED.id, cardId: pc.id } }));
    l = r.ledger; ids.push(r.id); labels[r.id] = pc.classId;
  }
  const d = must(mintDataset(l, { cardIds: ids, labels, classOrder: ORDER, reason: "prepared", basedOn: null }));
  return must(mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder: ORDER, source: "prepared" })).ledger;
}
const preparedModels = (l: DoodleLedger) => l.modelVersions.filter((m) => m.source === "prepared").length;

test("L1 seed: the OLD inline seed steps leave two devices with TWO prepared models (why the board must not use them)", () => {
  const a = inlineSeed(emptyLedger("doodle-l1-two-jobs")), b = inlineSeed(emptyLedger("doodle-l1-two-jobs"));
  assert.equal(preparedModels(mergeDoodleLedger(a, b, "doodle-l1-two-jobs")!), 2);
});

test("L1 seed: seedPrepared leaves two devices with ONE prepared model and one copy of each seed card", () => {
  const a = must(seedPrepared(emptyLedger("doodle-l1-two-jobs"), L1_SEED, ORDER)).ledger;
  const b = must(seedPrepared(emptyLedger("doodle-l1-two-jobs"), L1_SEED, ORDER)).ledger;
  for (const m of [mergeDoodleLedger(a, b, "doodle-l1-two-jobs")!, mergeDoodleLedger(b, a, "doodle-l1-two-jobs")!]) {
    assert.equal(preparedModels(m), 1);
    assert.equal(m.cards.length, L1_SEED.cards.length);
  }
});

test("guard: no lesson board mints a prepared model itself; seeding goes through seedPrepared", () => {
  const dir = new URL("../blockly/stages/", import.meta.url);
  const offenders = readdirSync(dir).filter((f) => f.endsWith(".tsx"))
    .filter((f) => /mintModel\([^;]*source:\s*"prepared"/.test(readFileSync(new URL(f, dir), "utf8")));
  assert.deepEqual(offenders, [], `boards minting a prepared model directly: ${offenders.join(", ")}`);
});
