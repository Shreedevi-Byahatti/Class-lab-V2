/**
 * eval-trainer — the trainer stage's forcing-proof harness (the maze
 * simulation law applied to data): every authored pack must produce its
 * intended teaching outcome through the REAL engine, headlessly, before it
 * ships. Run: pnpm eval:trainer   (tsx via the api workspace).
 *
 * FAIL = an authored set-piece does not teach what its lesson claims.
 */
import { readFileSync } from "node:fs";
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

// STARS. The 3-star bar has to separate a strong run from a scraped one, so
// the harness proves WHICH signals can carry it on this lesson.
//
// (a) The L1 tray cannot: every dataset a child can actually build out of the
// crate aces it, so a `star3.trayMin` here would be a ribbon, not a bar. If
// this ever starts failing, the tray got harder and a score bar becomes fair
// game — but until then L1 rates the READ and the REPAIR instead.
{
  const starsOnly = crate.filter((e) => e.classId === "star");
  const heartsOnly = crate.filter((e) => e.classId === "heart");
  const sizes = [1, 2, 3, 4, 5, 6, 7, 8];
  const scores = sizes.map((n) => scoreTray([...starsOnly.slice(0, n), ...heartsOnly.slice(0, n)], CLASSES, tray, K1).right);
  check("L1 tray does not discriminate (so stars rate the read, not the score)",
    scores.every((r) => r === tray.length),
    `${sizes.map((n, i) => `${n}+${n}:${scores[i]}/${tray.length}`).join(" ")}`);
}

// (b) The draw-your-own 3-star (keepScore: after >= before) must be REACHABLE
// with real child input. Stand-in for a messy 8-year-old hand: the crate
// doodles under heavy rotation/scale/jitter — a proxy, not ground truth, but
// a harsher one than a careful copy. Adding four of those to the full model
// must not knock the tray down.
{
  const messy: Example[] = ["star", "heart"].flatMap((cls, ci) =>
    [0, 1].map((j) => {
      const src = PACKS["blip-l1-crate"].cards.filter((c) => c.classId === cls)[j];
      return makeExample(`kid-${cls}-${j}`, rasterize(vary(src.doodle, 4400 + ci * 17 + j, { rot: 1.1, scale: [0.5, 0.62], jitter: 0.07 })), cls);
    }));
  const before = scoreTray(crate, CLASSES, tray, K1);
  const after = scoreTray([...crate, ...messy], CLASSES, tray, K1);
  check("L1 draw-your-own 3-star reachable", after.right >= before.right,
    `before ${before.right}/${before.total} -> after ${after.right}/${after.total} with 4 messy kid-style cards`);
}

/* ══ L2-L5: the three-class drop (rocket · robot · donut) ══════════════════
 * Every set-piece below is a claim some lesson makes to a child. Four of them
 * were WRONG when first authored and the harness is the only reason I know:
 * the L2 mislabel and the L5 junk each did no harm at all, the L4 memorizer
 * failed its own tray, and the L4 crew pack scored a clean 12/12. A lesson
 * built on any of those would have taught nothing while looking fine.
 */
const C3 = ["rocket", "robot", "donut"];
const ex3 = (p: string) => PACKS[p].cards.map(packExample);
const tr3 = (p: string) => PACKS[p].cards.map((c) => ({ pixels: rasterize(c.doodle), classId: c.classId }));
/** right/total plus the confusion the lesson depends on. */
function conf(train: Example[], tray: ReturnType<typeof tr3>, from: string, to: string) {
  const s = scoreTray(train, C3, tray, K1);
  return { right: s.right, total: s.total, crossed: s.perCard.filter((c) => c.expected === from && c.got === to).length };
}

// The designed pair. rocket vs robot must be the confusable one and donut the
// easy win — L6's bias lesson and L8's confusion grid both rest on it.
{
  const s = scoreTray(ex3("blip-l2-crate"), C3, tr3("blip-l3-tray"), K1);
  const donutWrong = s.perCard.filter((c) => c.expected === "donut" && c.got !== "donut").length;
  check("L2-5 full crate aces the 12-card tray", s.right === s.total, `${s.right}/${s.total}`);
  check("L2-5 donut is the easy win", donutWrong === 0, `${donutWrong} donut miss(es)`);
}

// L2 debug: a robot filed under rocket must actually cost a tray card, or the
// debug step is a hunt for a bug that is not there.
{
  const dirty = conf(ex3("blip-l2-mislabel"), tr3("blip-l2-tray"), "robot", "rocket");
  const clean = scoreTray(ex3("blip-l2-mislabel").filter((e) => e.tag !== "mislabel"), C3, tr3("blip-l2-tray"), K1);
  check("L2 mislabel costs a card", dirty.right < clean.right && dirty.crossed > 0,
    `dirty ${dirty.right}/${dirty.total} (${dirty.crossed} robot→rocket) vs clean ${clean.right}/${clean.total}`);
}

// L3: the whole lesson is watching a score MOVE, and move for the right
// reason. A thin robot bucket must cost marks; topping up robots must fix it;
// the same number of extra ROCKETS must not.
{
  const thin = scoreTray(ex3("blip-l3-thin"), C3, tr3("blip-l3-tray"), K1);
  const fixed = scoreTray(ex3("blip-l3-fixed"), C3, tr3("blip-l3-tray"), K1);
  const wrongFix = scoreTray(
    [...ex3("blip-l3-thin"), ...PACKS["blip-l3-fixed"].cards.filter((c) => c.classId === "rocket").slice(0, 5).map(packExample)],
    C3, tr3("blip-l3-tray"), K1,
  );
  check("L3 a thin class costs marks", thin.right < fixed.right, `thin ${thin.right}/${thin.total} -> topped up ${fixed.right}/${fixed.total}`);
  check("L3 only the WEAK class moves the score", wrongFix.right === thin.right,
    `+5 rockets: ${wrongFix.right}/${wrongFix.total}, unchanged from thin`);
}

// L4: the memorizer. Ten near-identical copies must ACE their own tray and
// fall over on new eyes — a perfect self-score is what hides the problem.
{
  const own = scoreTray(ex3("blip-l4-memorizer"), C3, tr3("blip-l4-own-tray"), K1);
  const crew = scoreTray(ex3("blip-l4-memorizer"), C3, tr3("blip-l4-crew"), K1);
  check("L4 memorizer aces its own tray", own.right === own.total, `${own.right}/${own.total}`);
  check("L4 memorizer collapses on new eyes", crew.right <= crew.total * 0.6, `crew ${crew.right}/${crew.total}`);
}

// L4: even a GOOD model drops on the crew pack — that drop is the lesson, and
// the commit beat asks the child to predict it. A crew tray a good model aces
// is not a new-eyes test.
{
  const own = scoreTray(ex3("blip-l2-crate"), C3, tr3("blip-l4-own-tray"), K1);
  const crew = scoreTray(ex3("blip-l2-crate"), C3, tr3("blip-l4-crew"), K1);
  check("L4 the crew pack really drops a good model", crew.right < crew.total && own.right === own.total,
    `own ${own.right}/${own.total} -> crew ${crew.right}/${crew.total}`);
}

// L5: the poison's errors must MATCH the poison (robots labelled rocket →
// robots read as rocket, and nothing else moves), the break must clear the
// lesson's inverse gate, and removing it must restore a full tray.
{
  const p = conf(ex3("blip-l5-poisoned"), tr3("blip-l5-tray"), "robot", "rocket");
  const clean = scoreTray(ex3("blip-l5-poisoned").filter((e) => e.tag !== "poison"), C3, tr3("blip-l5-tray"), K1);
  const others = scoreTray(ex3("blip-l5-poisoned"), C3, tr3("blip-l5-tray"), K1)
    .perCard.filter((c) => c.expected !== "robot" && c.got !== c.expected).length;
  check("L5 poison breaks it past the gate", p.right <= p.total * 0.7, `${p.right}/${p.total}`);
  check("L5 the errors match the poison", p.crossed === p.total - p.right && others === 0,
    `${p.crossed} robot→rocket, ${others} other miss(es)`);
  check("L5 cleaning restores a full tray", clean.right === clean.total, `${clean.right}/${clean.total}`);
}

// L5: junk in a bucket has to cost something too. A loose scribble sits far
// from every tray card, so at k=1 it is never anyone's nearest memory and does
// nothing — junk that cannot hurt is a debug step with no bug in it.
{
  const dirty = scoreTray(ex3("blip-l5-junk"), C3, tr3("blip-l5-tray"), K1);
  const clean = scoreTray(ex3("blip-l5-junk").filter((e) => e.tag !== "junk"), C3, tr3("blip-l5-tray"), K1);
  check("L5 junk costs a card, removing it restores", dirty.right < clean.right && clean.right === clean.total,
    `junked ${dirty.right}/${dirty.total} -> cleaned ${clean.right}/${clean.total}`);
}

/* ══ STEP GATES: can a child actually finish? ══════════════════════════════
 * Everything above proves a PACK teaches its idea. None of it opens a lesson,
 * so none of it could see that four steps had gates no play could satisfy —
 * two of them unwinnable by ANY input, and all four green through typecheck,
 * validate:lessons and eval:trainer.
 *
 * This reconstructs each trainer step's start state the way TrainerStage does
 * (seedPack / seedCards, minus what the crate can add) and refuses a gate that
 * asks for more than the step can reach by feeding.
 *
 * KNOWN LIMIT, stated rather than hidden: reachability here is seed + the whole
 * crate. It does NOT model deletions or the child's own drawings, so it can
 * only prove a gate UNREACHABLE, never prove one fair. A step that passes here
 * still needs a play-through.
 */
{
  const lessonIds = ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it"];
  const problems: string[] = [];
  let audited = 0;

  for (const id of lessonIds) {
    const lesson = JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));
    for (const task of lesson.tasks ?? []) {
      if (task.stageType !== "trainer") continue;
      const sc = task.stageConfig ?? {};
      const g = sc.gates ?? {};
      const where = `${id}/${task.id}`;
      audited++;

      const classIds: string[] = (sc.classes ?? []).map((c: { id: string }) => c.id);
      const seedPack = sc.seedPack ? PACKS[sc.seedPack] : null;
      const cratePack = sc.crate ? PACKS[sc.crate] : null;
      const trayPack = sc.tray ? PACKS[sc.tray] : null;

      const seedCards = sc.seedCards
        ? (cratePack?.cards ?? []).filter((c) => sc.seedCards.includes(c.id))
        : (seedPack?.cards ?? []);
      // TrainerStage hides a crate card that is already seeded (crateLeft).
      const seededIds = new Set(seedCards.map((c) => c.id));
      const feedable = (cratePack?.cards ?? []).filter((c) => !seededIds.has(c.id));

      // A step with beforeAfter needs SOME way to add an example.
      if (g.beforeAfter && sc.allowDraw === false && feedable.length === 0) {
        problems.push(`${where}: beforeAfter with no draw pad and nothing feedable — unwinnable`);
      }
      if (g.drawnPerClass && sc.allowDraw === false) {
        problems.push(`${where}: drawnPerClass with allowDraw:false — unwinnable`);
      }
      if (g.cleanupTagged && !seedCards.some((c) => c.tag)) {
        problems.push(`${where}: cleanupTagged but nothing tagged is seeded — nothing to find`);
      }
      if (sc.crate && cratePack && feedable.length === 0) {
        problems.push(`${where}: crate "${sc.crate}" is fully seeded — the crate panel renders empty`);
      }

      // Score gates against the best a child can reach with the moves this step
      // OFFERS. Feeding is one; on a cleanup step REMOVING the planted card is
      // the move, and a ceiling that ignores deletion calls every debug step in
      // the module unpassable — which is exactly what the first draft of this
      // check did.
      if (trayPack && classIds.length) {
        const tray = trayPack.cards.map((c) => ({ pixels: rasterize(c.doodle), classId: c.classId }));
        const kept = g.cleanupTagged ? seedCards.filter((c) => !c.tag) : seedCards;
        const ceilingSet = [...kept, ...feedable].map(packExample);
        const ceiling = ceilingSet.length ? scoreTray(ceilingSet, classIds, tray, sc.k ?? 1).right : 0;
        // A pad or carried-in drawings can move the score by means this audit
        // cannot simulate, so it must not call those steps unpassable.
        const drawable = sc.allowDraw !== false || sc.carryDrawings === true;
        for (const [label, want] of [["trayMin", g.trayMin], ["star3.trayMin", g.star3?.trayMin]] as const) {
          if (typeof want === "number" && want > ceiling && !drawable) {
            problems.push(`${where}: ${label} ${want} > ${ceiling}/${tray.length} reachable by feeding — unpassable`);
          }
        }
        if (typeof g.trayMin === "number" && g.trayMin > tray.length) {
          problems.push(`${where}: trayMin ${g.trayMin} exceeds the ${tray.length}-card tray`);
        }
      }
    }
  }
  check(`step gates are reachable (${audited} trainer steps audited)`, problems.length === 0,
    problems.length ? `\n      ${problems.join("\n      ")}` : "no unreachable gate");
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
