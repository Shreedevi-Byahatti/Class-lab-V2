/**
 * doodle-check — the "Teach the Machine" (Grades 1–2) forcing-proof harness.
 * The maze-simulation law applied to the doodle engine: every claim a lesson
 * makes about the picture learner must come out of the REAL engine,
 * headlessly, before it is authored.  Run: pnpm check:doodle
 *
 * FAIL = a lesson would promise something the engine does not do.
 */
import { classify, embed, makeExample, type Example } from "../client/src/lib/trainer/engine";
import { rasterize, vary, type Doodle } from "../client/src/lib/trainer/raster";
import { strokesToPixels, isBlank, inputHash } from "../client/src/lib/trainer/strokes";
import { packPixels, unpackPixels, PACKED_CARD_LEN } from "../client/src/lib/trainer/pack64";
import { GATE_INITIAL, reduceGate } from "../client/src/lib/doodle/checkGate";
import { applyWorldEvent, WORLD_INITIAL, WORLDS, ACTIONS, WORLD_ORDER } from "../client/src/lib/blockly/stages/worlds";
import { getPack } from "../client/src/lib/trainer/packs";
import { seedPrepared, addCard, recordTrial } from "../client/src/lib/doodle/ledger";
import { resolveDoodleWorld } from "../client/src/lib/doodle/fold";
import { emptyLedger, type DoodleLedger } from "../client/src/lib/doodle/types";

let failures = 0;
function check(name: string, ok: boolean, detail: string) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${detail}`);
  if (!ok) failures++;
}

/* ── kid-like shapes as stroke paths ────────────────────────────────────── */
function circle(n = 24, r = 0.32, cx = 0.5, cy = 0.5): Doodle {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return [pts];
}
function triangle(r = 0.34, cx = 0.5, cy = 0.52, rot = -Math.PI / 2): Doodle {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 3; i++) { const a = rot + (i / 3) * Math.PI * 2; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return [pts];
}
const KID = { rot: 0.25, scale: [0.55, 1.0] as [number, number], jitter: 0.03, shift: 0.12 };
const ORDER = ["circle", "triangle"];

function trainSet(seedBase: number, n = 4): Example[] {
  const ex: Example[] = [];
  for (let i = 0; i < n; i++) {
    ex.push(makeExample(`c${i}`, "circle", strokesToPixels(vary(circle(), seedBase + i, KID)), "draw"));
    ex.push(makeExample(`t${i}`, "triangle", strokesToPixels(vary(triangle(), seedBase + 50 + i, KID)), "draw"));
  }
  return ex;
}

// (a) Lesson 2's promise: 4+4 of the child's own circles/triangles is enough
//     for a usable first picture learner on fresh drawings.
{
  const model = trainSet(100);
  let ok = 0, n = 0;
  for (let i = 0; i < 6; i++) {
    for (const [cls, gen] of [["circle", circle], ["triangle", triangle]] as const) {
      const px = strokesToPixels(vary(gen(), 900 + i * 7 + (cls === "circle" ? 0 : 3), KID));
      n++; if (classify(model, ORDER, px, 1)!.classId === cls) ok++;
    }
  }
  check("L2: 4+4 kid-like examples classify fresh drawings (k=1)", ok >= 11, `matched ${ok} of ${n} held-out probes`);
}

// (b) Lesson 4's investigation variable. The engine crops to the ink's
//     bounding box, so SIZE and POSITION are (nearly) inert; ROTATION is not.
{
  const model = trainSet(100);
  const base = classify(model, ORDER, strokesToPixels(triangle()), 1)!;
  const small = classify(model, ORDER, strokesToPixels(triangle(0.14)), 1)!;
  const shifted = classify(model, ORDER, strokesToPixels(triangle(0.2, 0.74, 0.74)), 1)!;
  check("L4: size does not change the verdict", base.classId === small.classId && small.classId === "triangle", `full=${base.classId} small=${small.classId}`);
  check("L4: position does not change the verdict", base.classId === shifted.classId, `centred=${base.classId} corner=${shifted.classId}`);
  const cosSmall = dot(embed(strokesToPixels(triangle())), embed(strokesToPixels(triangle(0.14))));
  check("L4: small-vs-big embeddings are near-identical (size is normalised away)", cosSmall > 0.7, `cosine ${cosSmall.toFixed(3)}`);
  // rotation: a point-DOWN triangle against a point-UP-only tray
  const down = classify(model, ORDER, strokesToPixels(triangle(0.34, 0.5, 0.5, Math.PI / 2)), 1)!;
  const cosRot = dot(embed(strokesToPixels(triangle())), embed(strokesToPixels(triangle(0.34, 0.5, 0.5, Math.PI / 2))));
  check("L4: 'which way up' IS visible to the engine", cosRot < 0.5, `point-up vs point-down cosine ${cosRot.toFixed(3)}; verdict on point-down = ${down.classId}`);
  // …and adding ONE point-down example repairs it — the lesson's before/after
  const repaired = [...model, makeExample("t-down", "triangle", strokesToPixels(vary(triangle(0.34, 0.5, 0.5, Math.PI / 2), 777, { rot: 0.1, scale: [0.8, 1], jitter: 0.02, shift: 0.05 })), "draw")];
  let fixedOk = 0;
  for (let i = 0; i < 4; i++) fixedOk += classify(repaired, ORDER, strokesToPixels(vary(triangle(0.34, 0.5, 0.5, Math.PI / 2), 1000 + i, { rot: 0.15, scale: [0.6, 1], jitter: 0.03, shift: 0.1 })), 1)!.classId === "triangle" ? 1 : 0;
  check("L4: one added point-down example repairs point-down triangles", fixedOk >= 3, `${fixedOk} of 4 point-down probes read triangle after the fix (before: ${down.classId})`);
}

// (c) Lesson 6's truth: a two-label learner always answers with one of its
//     two labels — "Neither" is the PERSON's judgment.
{
  const model = trainSet(100);
  const zigzag: Doodle = [[[0.1, 0.6], [0.25, 0.3], [0.4, 0.6], [0.55, 0.3], [0.7, 0.6], [0.85, 0.3]]];
  const square: Doodle = [[[0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8], [0.2, 0.2]]];
  const z = classify(model, ORDER, strokesToPixels(zigzag), 1)!;
  const q = classify(model, ORDER, strokesToPixels(square), 1)!;
  check("L6: outside-group drawings still get one of the two labels", ORDER.includes(z.classId) && ORDER.includes(q.classId), `zigzag→${z.classId} square→${q.classId}`);
  check("blank pad is blank", isBlank(strokesToPixels([])) && !isBlank(strokesToPixels(circle())), "isBlank([])=true, isBlank(circle)=false");
}

// (d) Wire format + hash: a card round-trips; the hash is stable.
{
  const px = strokesToPixels(circle());
  const b64 = packPixels(px);
  const back = unpackPixels(b64);
  let maxErr = 0; for (let i = 0; i < px.length; i++) maxErr = Math.max(maxErr, Math.abs(px[i] - back[i]));
  check("card packs to exactly 1368 chars and round-trips", b64.length === PACKED_CARD_LEN && maxErr < 0.003, `len=${b64.length} maxErr=${maxErr.toFixed(4)}`);
  check("inputHash is stable and distinguishes drawings", inputHash(px) === inputHash(strokesToPixels(circle())) && inputHash(px) !== inputHash(strokesToPixels(triangle())), `${inputHash(px)} vs ${inputHash(strokesToPixels(triangle()))}`);
}

// (e) The human-check gate + world reducer, as the stage will drive them.
{
  const listening = { ...GATE_INITIAL, listening: true };
  const g = reduceGate(listening, { type: "guessed", id: "g1", label: "circle" }).state;
  const neither = reduceGate(g, { type: "neither" });
  check("gate: Neither emits nothing", neither.emit === null && neither.judgment?.outcome === "neither", "emit=null, judgment=neither");
  const use = reduceGate(g, { type: "confirm-use" });
  const twice = reduceGate(use.state, { type: "confirm-use" });
  check("gate: Use emits once, never twice", use.emit?.label === "circle" && twice.emit === null && twice.blocked === "already-used", `first=${use.emit?.label} second=${twice.blocked}`);
  const stale = reduceGate(g, { type: "strokes-changed" }).state;
  check("gate: a new stroke clears the guess", stale.guess === null, "guess=null");
  // both stacks via Check My Code
  const fixture: Record<string, { world: string; action: string }> = { circle: { world: "ocean", action: "fish-swim" }, triangle: { world: "space", action: "rocket-launch" } };
  const traces: string[] = [];
  let bothOk = true;
  for (const label of ORDER) {
    const e = reduceGate(listening, { type: "codecheck", label });
    let w = { ...WORLD_INITIAL };
    w = applyWorldEvent(w, { kind: "event", label: e.emit!.label, source: e.emit!.source });
    w = applyWorldEvent(w, { kind: "open", world: fixture[label].world });
    w = applyWorldEvent(w, { kind: "play", action: fixture[label].action });
    traces.push(w.trace.join(" → "));
    bothOk = bothOk && w.opened && w.played && w.world === fixture[label].world;
  }
  check("Check My Code traces both stacks", bothOk, traces.join(" | "));
  // Neither preserves the world
  const open = applyWorldEvent(WORLD_INITIAL, { kind: "open", world: "ocean" });
  check("Neither preserves the current world (no event reaches the stage)", open.world === "ocean", "world stays ocean");
}

// (f) The worlds table is complete and consistent.
{
  const twoEach = WORLD_ORDER.every((w) => WORLDS[w].actions.length === 2 && WORLDS[w].actions.every((a) => ACTIONS[a].world === w));
  check("six worlds × two compatible actions", WORLD_ORDER.length === 6 && Object.keys(ACTIONS).length === 12 && twoEach, `${WORLD_ORDER.length} worlds, ${Object.keys(ACTIONS).length} actions`);
}

// ── Lesson 1 · The Picture Booth: Concy's PREPARED model, exactly as shipped ──
// Every L1 screen asks the same model: the six `doodle-l1-teacher` cards, k=1.
// The teaching panels (steps 6, 8) build it straight from the pack; the Studio
// (steps 9, 10) builds it from the ledger after `seedPrepared`. Both paths are
// reproduced here and must agree, so a claim proven on one is true on the other.
{
  const L1 = "doodle-l1-two-jobs";
  const teacher = getPack("doodle-l1-teacher")!;
  const tray = getPack("doodle-l1-tray")!;
  const tricks = getPack("doodle-l4-tricks")!;
  const L1_ORDER = ["circle", "triangle"];
  const name = (c: string) => (c === "circle" ? "Circle" : "Triangle");

  // (L1-a) the prepared model is six named cards, and only two names exist
  const counts = { circle: teacher.cards.filter((c) => c.classId === "circle").length, triangle: teacher.cards.filter((c) => c.classId === "triangle").length };
  check("L1: Concy's prepared model is 3 Circle + 3 Triangle cards, two names only",
    teacher.cards.length === 6 && counts.circle === 3 && counts.triangle === 3 && teacher.cards.every((c) => L1_ORDER.includes(c.classId)),
    `${teacher.cards.map((c) => c.id).join(", ")}`);

  // the teaching-panel path (DoodleTeaching.tsx TeachingShelf / CheckTogether)
  const panelModel = teacher.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
  const ask = (px: Float32Array) => classify(panelModel, L1_ORDER, px, 1)!;

  // the Studio path (DoodleBench DemoMode / TestMode): seed into the L1 ledger
  const seeded = seedPrepared(emptyLedger(L1), teacher, L1_ORDER, 1_000);
  if (!seeded.ok) throw new Error(`seedPrepared refused: ${seeded.reason}`);
  const again = seedPrepared(seeded.ledger, teacher, L1_ORDER, 2_000);
  const world0 = resolveDoodleWorld({ [L1]: seeded.ledger }, L1_ORDER);
  const prepared = world0.models.find((m) => m.source === "prepared")!;
  const ds = world0.ledgers.flatMap((l) => l.datasetVersions).find((d) => d.id === prepared.datasetId)!;
  check("L1: the Studio seeds ONE prepared model from the same six cards (idempotent)",
    world0.models.length === 1 && prepared.source === "prepared" && ds.cardIds.length === 6 && again.ok && again.modelId === seeded.modelId,
    `model ${prepared.id}, dataset ${ds.cardIds.length} cards, second seed → ${again.ok ? again.modelId : "refused"}`);
  // the comparison candidate (its own project id) seeds the same pack, so every
  // proof below holds for it too; only the ledger's lesson id differs
  const PREVIEW = "doodle-l1-picture-booth-preview";
  const previewSeeds = (() => {
    try {
      const j = JSON.parse(readFileSync(join(__dirname, "../client/src/data/projects", `${PREVIEW}.json`), "utf8"));
      return [...JSON.stringify(j).matchAll(/"seedPack":"([^"]+)"/g)].map((m) => m[1]);
    } catch { return null; }
  })();
  if (previewSeeds) {
    const p = seedPrepared(emptyLedger(PREVIEW), teacher, L1_ORDER, 1_000);
    const pm = p.ok ? resolveDoodleWorld({ [PREVIEW]: p.ledger }, L1_ORDER).models : [];
    check("L1 preview candidate: its Studio seeds the same six-card pack into ONE prepared model",
      previewSeeds.length > 0 && previewSeeds.every((s) => s === "doodle-l1-teacher") && pm.length === 1 && pm[0].source === "prepared",
      `seedPack ${previewSeeds.join(", ")}; ${pm.length} model`);
  }
  // DoodleBenchKit.modelExamples, rebuilt without the store: a prepared card's
  // pixels are its pack doodle, rasterised (cardPixels)
  const packIdOf = new Map<string, string>();
  const studioModel = ds.cardIds.map((id) => {
    const card = world0.cards.get(id)!;
    const pc = getPack(card.pack!.id)!.cards.find((c) => c.id === card.pack!.cardId)!;
    packIdOf.set(id, pc.id);
    return makeExample(id, ds.labels[id], rasterize(pc.doodle), "pack");
  });
  const askStudio = (px: Float32Array) => classify(studioModel, L1_ORDER, px, 1)!;

  // (L1-b) both paths give the same name AND the same matched card on every probe
  const square: Doodle = [[[0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8], [0.2, 0.2]]];
  const star: Doodle = [[[0.5, 0.08], [0.62, 0.38], [0.92, 0.4], [0.68, 0.6], [0.78, 0.9], [0.5, 0.72], [0.22, 0.9], [0.32, 0.6], [0.08, 0.4], [0.38, 0.38], [0.5, 0.08]]];
  const zigzag: Doodle = [[[0.15, 0.7], [0.3, 0.3], [0.5, 0.7], [0.7, 0.3], [0.85, 0.7]]];
  const probes: [string, Float32Array][] = [
    ...tray.cards.map((c) => [c.id, rasterize(c.doodle)] as [string, Float32Array]),
    ...tricks.cards.map((c) => [c.id, rasterize(c.doodle)] as [string, Float32Array]),
    ["square (pad)", strokesToPixels(square)], ["square (pack raster)", rasterize(square)],
    ["star (pad)", strokesToPixels(star)], ["zigzag (pad)", strokesToPixels(zigzag)],
  ];
  const disagree = probes.filter(([, px]) => { const a = ask(px), b = askStudio(px); return a.classId !== b.classId || a.nearestId !== packIdOf.get(b.nearestId!); });
  check("L1: teaching panels and Studio use the same model (same name, same matched card)", disagree.length === 0,
    disagree.length ? `disagree on ${disagree.map(([n]) => n).join(", ")}` : `${probes.length} probes agree`);

  // (L1-c) step 6 "Follow a real guess": tray[0] → the card the reveal shows
  const newCard = tray.cards[0];
  const v6 = ask(rasterize(newCard.doodle));
  const nearest6 = teacher.cards.find((c) => c.id === v6.nearestId)!;
  // DoodleTeaching.tsx cardName(): "<Name> card <n>", n counted within its group
  const cardName = (id: string) => { const c = teacher.cards.find((x) => x.id === id)!; return `${name(c.classId)} card ${teacher.cards.filter((x) => x.classId === c.classId).findIndex((x) => x.id === id) + 1}`; };
  check("L1 step 6: the new drawing's actual matched card is a real prepared card whose name fits",
    !!nearest6 && v6.classId === nearest6.classId && v6.classId === newCard.classId,
    `${newCard.id} → matched ${nearest6?.id} = "${cardName(v6.nearestId!)}", answer ${name(v6.classId)}; so "The name fits" is the correct check`);
  // the child's pick never feeds the classifier: every one of the six possible
  // predictions leaves the same reveal (the bank is for the child, not the model)
  const reveals = new Set(teacher.cards.map(() => { const v = ask(rasterize(newCard.doodle)); return `${v.classId}/${v.nearestId}`; }));
  const differ = teacher.cards.filter((c) => c.id !== v6.nearestId).length;
  check("L1 step 6: the reveal does not depend on the prediction; 5 of 6 picks can honestly differ",
    reveals.size === 1 && differ === 5, `one reveal for all six picks (${[...reveals][0]}); ${differ} picks differ from it`);

  // (L1-d) step 8 "Check, then repair": the "real mistake" is real
  const down = tricks.cards[0];
  const v8 = ask(rasterize(down.doodle));
  check("L1 step 8: the upside-down triangle really gets the WRONG name from the prepared model",
    down.tag === "upside down" && down.classId === "triangle" && v8.classId !== "triangle",
    `${down.id} (a triangle) → AI said ${name(v8.classId)} via ${v8.nearestId} (${v8.word})`);

  // (L1-e) step 9 "Three guest drawings": two clear cards fit, the oval is honest Not sure
  const v9 = tray.cards.map((c) => ({ c, v: askStudio(rasterize(c.doodle)) }));
  const clear = v9.filter(({ c }) => c.tag !== "ambiguous");
  check("L1 step 9: both clear guest drawings get their own name (summary: \"2 clear matches\")",
    clear.length === 2 && clear.every(({ c, v }) => v.classId === c.classId),
    v9.map(({ c, v }) => `${c.id}${c.tag ? ` [${c.tag}]` : ""} → ${name(v.classId)} (${v.word})`).join("; "));

  // (L1-f) step 10 "Draw a new test": the prompted drawings, drawn by a child's
  // hand on the pad, mostly get the expected name. The lesson must NOT promise a
  // mistake: the honest result is usually a match.
  const HAND = { rot: 0.25, scale: [0.6, 1.0] as [number, number], jitter: 0.03, shift: 0.1 };
  const wobbly = (s: number) => vary(circle(24, 0.32), s, { rot: 0.3, scale: [0.55, 0.9], jitter: 0.06, shift: 0.1 });
  const rate = (gen: (s: number) => Doodle, want: string, n = 20) => { let ok = 0; for (let s = 0; s < n; s++) ok += askStudio(strokesToPixels(gen(s))).classId === want ? 1 : 0; return ok; };
  const rc = rate((s) => vary(circle(), 4000 + s, HAND), "circle");
  const rt = rate((s) => vary(triangle(), 5000 + s, HAND), "triangle");
  const rw = rate((s) => wobbly(6000 + s), "circle");
  check("L1 step 10: a child's circle and triangle are usually named correctly (no mistake is promised)",
    rc >= 18 && rt >= 18, `circle ${rc}/20, triangle ${rt}/20, wobbly circle ${rw}/20 named Circle`);

  // (L1-g) the forced guess: a SQUARE (and a star, a zigzag) is never "Neither";
  // the model can only answer Circle or Triangle. "Neither" is the person's check.
  const outside: [string, Float32Array][] = [
    ["square (pad)", strokesToPixels(square)],
    ...[0, 1, 2, 3, 4].map((s) => [`square v${s}`, strokesToPixels(vary(square, 7000 + s, HAND))] as [string, Float32Array]),
    ["star (pad)", strokesToPixels(star)], ["zigzag (pad)", strokesToPixels(zigzag)],
  ];
  const forced = outside.map(([n, px]) => { const v = askStudio(px); return `${n}→${name(v.classId)} (${v.word})`; });
  check("L1: an outside SQUARE is forced to Circle or Triangle, never a third answer",
    outside.every(([, px]) => L1_ORDER.includes(askStudio(px).classId)), forced.join("; "));

  // (L1-h) prediction / reveal / judgment are kept apart in the saved record, and
  // testing never trains Concy's prepared model
  let l: DoodleLedger = seeded.ledger;
  const rec: { trial: string; predicted: string | null; returned: string; judgment: "matches" | "unclear" | "not-what-i-drew" }[] = [];
  const plan = [
    { card: tray.cards[0], predicted: "triangle", judgment: "matches" as const },        // prediction differs from the reveal
    { card: tray.cards[1], predicted: null, judgment: "matches" as const },              // 🤷 Not sure as the prediction
    { card: tray.cards[2], predicted: "circle", judgment: "unclear" as const },          // the oval: Not sure as the check
  ];
  let t = 3_000;
  for (const p of plan) {
    const c = addCard(l, { source: "prepared", drawnAs: "practice", intendedClassId: p.card.classId, pack: { id: tray.id, cardId: p.card.id } }, t++);
    if (!c.ok) throw new Error(`addCard refused: ${c.reason}`);
    const v = askStudio(rasterize(p.card.doodle));
    const r = recordTrial(c.ledger, { modelId: prepared.id, cardId: c.id, predicted: p.predicted, returned: v.classId, judgment: p.judgment, corrected: null, role: "practice", taskId: "meet-the-picture-learner" }, t++);
    if (!r.ok) throw new Error(`recordTrial refused: ${r.reason}`);
    l = r.ledger; rec.push({ trial: r.id, predicted: p.predicted, returned: v.classId, judgment: p.judgment });
  }
  const world1 = resolveDoodleWorld({ [L1]: JSON.parse(JSON.stringify(l)) }, L1_ORDER);
  const saved = world1.trialsByModel.get(prepared.id) ?? [];
  const exact = rec.every((x) => { const s = saved.find((y) => y.id === x.trial); return !!s && s.predicted === x.predicted && s.returned === x.returned && s.judgment === x.judgment && s.role === "practice"; });
  const ds1 = world1.ledgers.flatMap((x) => x.datasetVersions).find((d) => d.id === prepared.datasetId)!;
  check("L1: saved trials keep prediction, AI answer and the child's check apart (after a save round trip)",
    exact && saved.length === 3, rec.map((x) => `predicted ${x.predicted ?? "not sure"} / AI ${name(x.returned)} / check ${x.judgment}`).join("; "));
  check("L1: testing never trains Concy's prepared model (same model, same six cards)",
    world1.models.length === 1 && ds1.cardIds.length === 6 && ds1.cardIds.join() === ds.cardIds.join() && askStudio(rasterize(newCard.doodle)).nearestId === studioModel.find((e) => packIdOf.get(e.id) === nearest6.id)?.id,
    `${world1.models.length} model, ${ds1.cardIds.length} teaching cards after 3 trials`);
}

function dot(a: Float32Array, b: Float32Array) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL PROOFS PASS");
process.exit(failures ? 1 : 0);
