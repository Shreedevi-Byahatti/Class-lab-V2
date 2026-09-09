/**
 * eval-trainer — the trainer stage's forcing-proof harness (the maze
 * simulation law applied to data): every authored pack must produce its
 * intended teaching outcome through the REAL engine, headlessly, before it
 * ships. Run: pnpm eval:trainer   (tsx via the api workspace).
 *
 * FAIL = an authored set-piece does not teach what its lesson claims.
 */
import { classify, makeExample, scoreTray, type Example } from "../client/src/lib/trainer/engine";
import { PACKS, packExample } from "../client/src/lib/trainer/packs";
import { rasterize, vary } from "../client/src/lib/trainer/raster";

let failures = 0;
function check(name: string, ok: boolean, detail: string) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${detail}`);
  if (!ok) failures++;
}

const CLASSES = ["star", "heart"];
const crate = PACKS["blip-l1-crate"].cards.map(packExample);
const tray = PACKS["blip-l1-tray"].cards.map((c) => ({ pixels: rasterize(c.doodle), classId: c.classId }));
const conveyor = PACKS["blip-l1-conveyor"].cards.map((c) => ({ pixels: rasterize(c.doodle), classId: c.classId }));

// L1 runs the engine at k=1 ("closest memory wins" — lesson 1's honest
// mental model). The full crate model must ace the scripted tray.
const K1 = 1;
{
  const s = scoreTray(crate, CLASSES, tray, K1);
  check("L1 full crate → tray", s.right >= Math.ceil(s.total * 0.9), `${s.right}/${s.total} (need ≥90%)`);
}

// L1 practice-1 flop: the AUTHORED one-example pair (the flop step seeds
// exactly these two cards) must do meaningfully worse than the full set —
// the flop the child experiences has to be real.
const FLOP_PAIR: Example[] = [
  crate.find((e) => e.id === "crate-star-1")!,
  crate.find((e) => e.id === "crate-heart-3")!,
];
{
  const s = scoreTray(FLOP_PAIR, CLASSES, tray, K1);
  check("L1 one-example flop", s.right <= 4, `${s.right}/${s.total} (need ≤4/6)`);
}

// L1 debug: with the tagged junk in the star bucket the tray must show a
// star-side mistake; removing the junk must restore a ≥90% tray.
{
  const dirty = PACKS["blip-l1-debug"].cards.map(packExample);
  const withJunk = scoreTray(dirty, CLASSES, tray, K1);
  const cleaned = scoreTray(dirty.filter((e) => e.tag !== "junk"), CLASSES, tray, K1);
  check(
    "L1 debug junk hurts",
    withJunk.right < cleaned.right,
    `dirty ${withJunk.right}/${withJunk.total} < clean ${cleaned.right}/${cleaned.total}`,
  );
  check("L1 debug clean restores", cleaned.right >= Math.ceil(cleaned.total * 0.9), `${cleaned.right}/${cleaned.total}`);
}

// L1 guided step trains only 3 per class (the first three crate cards of
// each) — that model must already clear the guided tray gate (≥4/6).
{
  const six = [...crate.filter((e) => e.classId === "star").slice(0, 3), ...crate.filter((e) => e.classId === "heart").slice(0, 3)];
  const s = scoreTray(six, CLASSES, tray, K1);
  check("L1 guided 3+3 tray", s.right >= 4, `${s.right}/${s.total} (need ≥4)`);
}

// The blip-first-train WATCH interaction (4 fed cards, fresh probe) must
// land its success moment: the probe star reads star.
{
  const menu = [crate[0], crate[8], crate[1], crate[9]]; // star,heart,star,heart
  const probe = rasterize(PACKS["blip-l1-tray"].cards[0].doodle);
  const v = classify(menu, CLASSES, probe, K1);
  check("L1 watch-demo probe", v?.classId === "star", `got ${v?.classId}@${Math.round((v?.confidence ?? 0) * 100)}%`);
}

// L1 create (first shift): the conveyor must be winnable on the crate model.
{
  const s = scoreTray(crate, CLASSES, conveyor, K1);
  check("L1 conveyor winnable", s.right >= s.total - 1, `${s.right}/${s.total} (need ≥5/6)`);
}

// L1 read-the-wall: the gate asks the child to tap the card their Blip was
// LEAST sure about, so on the full-crate model that card must be UNIQUE and
// beatable by eye — a tie or a near-tie makes the gate a coin flip.
{
  const s = scoreTray(crate, CLASSES, tray, K1);
  const conf = s.perCard.map((c) => c.confidence).sort((a, b) => a - b);
  const gap = conf.length > 1 ? conf[1] - conf[0] : 0;
  // An 8-year-old has to be able to pick the lowest bar BY EYE, so the gap is
  // in display percent, not raw cosine.
  check("L1 least-sure card is unique", gap > 0.12,
    `lowest ${Math.round(conf[0] * 100)}% vs next ${Math.round((conf[1] ?? 0) * 100)}% (gap ${Math.round(gap * 100)} pts, need >12)`);
}

// L1 miss explainer: every wrong answer must name the memory that caused it,
// or the "why it missed" panel has nothing true to show.
{
  const flop = FLOP_PAIR; // the same authored one-per-class pair the lesson seeds
  const s = scoreTray(flop, CLASSES, tray, K1);
  const misses = s.perCard.filter((c) => c.got !== c.expected);
  check("L1 misses name their cause", misses.length > 0 && misses.every((m) => !!m.nearestId),
    `${misses.length} miss(es), all with a nearestId: ${misses.every((m) => !!m.nearestId)}`);
}

// Sanity: the engine is deterministic — same input, same verdict, twice.
{
  const probe = rasterize(vary(PACKS["blip-l1-tray"].cards[0].doodle, 1));
  const a = classify(crate, CLASSES, probe);
  const b = classify(crate, CLASSES, probe);
  check("determinism", !!a && !!b && a.classId === b.classId && a.confidence === b.confidence,
    `${a?.classId}@${a?.confidence.toFixed(3)} vs ${b?.classId}@${b?.confidence.toFixed(3)}`);
}

// Sanity: a blank drawing must not crash and must return a verdict (a
// classifier always answers — the L7 ghost truth begins here).
{
  const v = classify(crate, CLASSES, new Float32Array(32 * 32));
  check("blank input answers", !!v, `verdict=${v?.classId ?? "none"}`);
}

console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL PROOFS PASS");
process.exit(failures ? 1 : 0);
