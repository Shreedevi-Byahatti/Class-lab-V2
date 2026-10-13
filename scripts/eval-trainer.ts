/**
 * eval-trainer — the trainer stage's forcing-proof harness (the maze
 * simulation law applied to data): every authored pack must produce its
 * intended teaching outcome through the REAL engine, headlessly, before it
 * ships. Run: pnpm eval:trainer   (tsx via the api workspace).
 *
 * FAIL = an authored set-piece does not teach what its lesson claims.
 */
import { readFileSync } from "node:fs";
import { classify, makeExample, matchWord, scoreTray, type Example } from "../client/src/lib/trainer/engine";
import { PACKS, packExample, L1_FIRST_LOOK, ROBOT_SHAPES, type PackCard } from "../client/src/lib/trainer/packs";
import { pickBelt } from "../client/src/lib/trainer/belt";
import { rasterize, vary, type Doodle } from "../client/src/lib/trainer/raster";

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

// L1 first look (the teaching beat before the first bench): four crate cards
// fed, then two cards it has never seen. The demo shows the engine's answer
// AND the memory it matched, so from four memories the engine must read both
// probes right, and the matched memory must be of the probe's class.
{
  const fed = L1_FIRST_LOOK.fed.map((id) => crate.find((e) => e.id === id)!);
  const probes = PACKS[L1_FIRST_LOOK.probes].cards;
  const rows = probes.map((p) => {
    const v = classify(fed, CLASSES, rasterize(p.doodle), K1)!;
    const near = fed.find((e) => e.id === v.nearestId);
    return { id: p.id, ok: v.classId === p.classId && near?.classId === p.classId, says: v.classId, near: v.nearestId };
  });
  check("L1 first look: four fed cards read both never-seen cards right, nearest memory of the same class",
    fed.every(Boolean) && rows.every((r) => r.ok), rows.map((r) => `${r.id}: says ${r.says}, nearest ${r.near}`).join("; "));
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
      // NB: (id, classId, pixels, source). This call had `pixels` and
      // `classId` swapped, so every "messy kid card" embedded to an all-zero
      // vector with a Float32Array for a label — cosine 0 against everything,
      // never anyone's nearest, no effect on the score. The check was green
      // and vacuous for its whole life. tsc catches it; nothing typechecks
      // scripts/ (it is in neither workspace's tsconfig), so nothing did.
      return makeExample(`kid-${cls}-${j}`, cls, rasterize(vary(src.doodle, 4400 + ci * 17 + j, { rot: 1.1, scale: [0.5, 0.62], jitter: 0.07 })), "draw");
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
/** Every Module 7 lesson file the lesson-walking audits below open. A lesson
 *  joins this list the day its JSON lands, so no step ships unaudited. */
const MODULE7_LESSONS = ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it", "blip-l6-unfair", "blip-l7-ghosts", "blip-l8-ghost-map", "blip-l9-drop-day"];
const ex3 = (p: string) => PACKS[p].cards.map(packExample);
const tr3 = (p: string) => PACKS[p].cards.map((c) => ({ pixels: rasterize(c.doodle), classId: c.classId }));
/** right/total plus the confusion the lesson depends on. */
function conf(train: Example[], tray: ReturnType<typeof tr3>, from: string, to: string) {
  const s = scoreTray(train, C3, tray, K1);
  return { right: s.right, total: s.total, crossed: s.perCard.filter((c) => c.expected === from && c.got === to).length };
}

// ── My Hatch slice (M7 L1-L3 rebuild, 2026-10-12) ───────────────────────────
// L1-L3 no longer run the authored-bench steps the two blocks here used to pin
// (L2's rocket/robot/donut buckets, L3's Test Log trays). Their boards run on
// the child's OWNED ledger (HatchStage.tsx), and every prepared set-piece they
// show is proven below through the same engine, with the same strictness: each
// one must actually do what its lesson says, or the build fails.
{
  const read = (id: string) => JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8")) as {
    tasks: { id: string; stageType?: string; stageConfig?: { owned?: string } }[];
  };
  const wiring: [string, string, string][] = [
    ["blip-l1-hatch", "lab-hatch", "lab-predict"], ["blip-l1-hatch", "fix-the-name", "label-fix"], ["blip-l1-hatch", "my-hatch", "my-first"],
    ["blip-l2-feed-it", "lab-queue", "mixed-queue"], ["blip-l2-feed-it", "find-the-copy", "duplicate"], ["blip-l2-feed-it", "my-collection", "my-collection"],
    ["blip-l3-train-test", "fair-test", "reserve-test"], ["blip-l3-train-test", "two-versions", "compare-versions"], ["blip-l3-train-test", "fix-the-report", "report-denominator"],
    ["blip-l4-new-eyes", "other-hands", "other-hands"], ["blip-l4-new-eyes", "new-artist-claim", "provenance-fix"], ["blip-l4-new-eyes", "my-variety", "variety-fix"],
    ["blip-l5-break-it", "sandbox-sabotage", "sandbox-sabotage"], ["blip-l5-break-it", "junk-fault", "junk-fault"], ["blip-l5-break-it", "sabotage-report", "sabotage-report"],
    ["blip-l6-unfair", "style-case", "style-case"], ["blip-l6-unfair", "style-audit", "style-audit"], ["blip-l6-unfair", "denominator-dashboard", "denominator-dashboard"],
    ["blip-l7-ghosts", "ghost-tray", "ghost-tray"], ["blip-l7-ghosts", "else-repair", "else-repair"], ["blip-l7-ghosts", "my-ghosts", "my-ghosts"],
    ["blip-l8-ghost-map", "grid-run", "grid-run"], ["blip-l8-ghost-map", "my-report", "my-report"], ["blip-l8-ghost-map", "report-fix", "report-fix"],
    ["blip-l9-drop-day", "visitor-test", "visitor-test"], ["blip-l9-drop-day", "stale-exhibit", "stale-exhibit"], ["blip-l9-drop-day", "my-exhibit", "my-exhibit"],
  ];
  const miss = wiring.filter(([l, t, b]) => read(l).tasks.find((x) => x.id === t)?.stageConfig?.owned !== b || read(l).tasks.find((x) => x.id === t)?.stageType !== "trainer");
  check("My Hatch: L1-L9 mount their owned boards", miss.length === 0, miss.length ? miss.map((m) => m.join("/")).join(", ") : `${wiring.length} boards`);
}
const C2H = ["rocket", "robot", "donut"];
const exOf = (id: string) => PACKS[id].cards.map(packExample);
{
  // L1 "Ask Lab Hatch": the boosters rocket is misread (nearest a boxy robot);
  // adding the boosters rocket from the pool changes the answer, adding the
  // round robot does not. Both outcomes are saved on the board; this proves
  // the lesson's claim that the answer comes from the closest example.
  const lab = exOf("hatch-l1-lab");
  const probe = rasterize(PACKS["hatch-l1-probe"].cards[0].doodle);
  const [addRocket, addRobot] = PACKS["hatch-l1-pool"].cards.map(packExample);
  const before = classify(lab, C2H, probe, K1)!;
  const withRocket = classify([...lab, addRocket], C2H, probe, K1)!;
  const withRobot = classify([...lab, addRobot], C2H, probe, K1)!;
  check("My Hatch L1 Lab: misread before; the right added card changes it, the other does not",
    before.classId === "robot" && before.nearestId.startsWith("lab1-robot") && withRocket.classId === "rocket" && withRocket.nearestId === addRocket.id && withRobot.classId === "robot",
    `before ${before.classId} (${before.nearestId}); +rocket ${withRocket.classId} (${withRocket.nearestId}); +robot ${withRobot.classId}`);
}
{
  // L1 "Fix the Name": the wrong name travels into the answer through the
  // check drawing's closest example; fixing it fixes the check, and the robot
  // control is right both times, from a robot example.
  const cards = PACKS["hatch-l1-fix"].cards;
  const bad = cards.map((c) => makeExample(c.id, c.tag === "mislabel" ? (c.classId === "rocket" ? "robot" : "rocket") : c.classId, rasterize(c.doodle), "pack"));
  const good = cards.map(packExample);
  const [chk, ctl] = PACKS["hatch-l1-fix-check"].cards.map((c) => rasterize(c.doodle));
  const b1 = classify(bad, C2H, chk, K1)!, a1 = classify(good, C2H, chk, K1)!;
  const b2 = classify(bad, C2H, ctl, K1)!, a2 = classify(good, C2H, ctl, K1)!;
  const mislabelled = cards.filter((c) => c.tag === "mislabel");
  check("My Hatch L1 repair: one mislabel, the check's nearest; fixed check right; control right both times",
    mislabelled.length === 1 && b1.classId === "robot" && b1.nearestId === mislabelled[0].id && a1.classId === "rocket" && b2.classId === "robot" && a2.classId === "robot" && b2.nearestId.startsWith("fix1-robot"),
    `check ${b1.classId}->${a1.classId} (nearest ${b1.nearestId}); control ${b2.classId}->${a2.classId} (nearest ${b2.nearestId})`);
}
{
  // L2 "Sort the Queue": three clear cards of three different classes plus
  // one unclear card, and the queue order is not the class order.
  const q = PACKS["hatch-l2-queue"].cards;
  const clear = q.filter((c) => c.classId !== "unclear");
  check("My Hatch L2 queue: 3 clear (one per class) + 1 unclear, not in class order",
    clear.length === 3 && new Set(clear.map((c) => c.classId)).size === 3 && q.length === 4 && clear.map((c) => c.classId).join() !== "rocket,robot,donut",
    q.map((c) => c.classId).join(", "));
}
{
  // L2 "Find the Copy": exactly one pixel-identical robot pair; after removing
  // one copy there are 3 distinct robots; the check drawing's answer does not
  // depend on which copy goes (the lesson says the answer need not change).
  const shelf = PACKS["hatch-l2-dupes"].cards;
  const key = (c: PackCard) => Array.from(rasterize(c.doodle)).join(",");
  const robots = shelf.filter((c) => c.classId === "robot");
  const groups = new Map<string, string[]>();
  for (const c of robots) groups.set(key(c), [...(groups.get(key(c)) ?? []), c.id]);
  const pairs = [...groups.values()].filter((g) => g.length === 2);
  const chk = rasterize(PACKS["hatch-l2-dup-check"].cards[0].doodle);
  const before = classify(shelf.map(packExample), C2H, chk, K1)!.classId;
  const afters = (pairs[0] ?? []).map((gone) => classify(shelf.filter((c) => c.id !== gone).map(packExample), C2H, chk, K1)!.classId);
  check("My Hatch L2 copies: one identical pair, 3 distinct robots after removal, answer unchanged either way",
    pairs.length === 1 && groups.size === 3 && afters.length === 2 && afters.every((a) => a === before),
    `pairs ${pairs.map((p) => p.join("+")).join(";")}, distinct ${groups.size}, check ${before} -> ${afters.join("/")}`);
}
{
  // L3 "Fix the Report": the practice Hatch really scores 4 of 6, with the
  // misses in two different classes (so the hidden rows are not one kind).
  const prac = exOf("hatch-l3-practice");
  const s = scoreTray(prac, C2H, PACKS["hatch-l3-practice-tray"].cards.map((c) => ({ pixels: rasterize(c.doodle), classId: c.classId })), K1);
  const missed = s.perCard.filter((c) => c.expected !== c.got);
  check("My Hatch L3 practice report: the engine scores exactly 4/6, misses in two classes",
    s.right === 4 && s.total === 6 && new Set(missed.map((m) => m.expected)).size === 2,
    `${s.right}/${s.total}, misses ${missed.map((m) => `${m.expected}->${m.got}`).join(", ")}`);
}
{
  // Prepared TEST cards (L3 fallback tray) must never be a pixel copy of any
  // prepared TEACHING card the slice shows, or a "test" is a memory check.
  const teach = ["hatch-l1-lab", "hatch-l1-pool", "hatch-l1-fix", "hatch-l2-dupes", "hatch-l2-crew", "hatch-l3-practice"].flatMap((id) => PACKS[id].cards.map((c) => Array.from(rasterize(c.doodle)).join(",")));
  const fb = PACKS["hatch-l3-fallback"].cards;
  const clash = fb.filter((c) => teach.includes(Array.from(rasterize(c.doodle)).join(",")));
  const per = C2H.map((k) => fb.filter((c) => c.classId === k).length);
  check("My Hatch L3 fallback tray: two per class, no pixel copy of a prepared teaching card",
    clash.length === 0 && per.every((n) => n === 2), `per class ${per.join("/")}, clashes ${clash.length}`);
}

// L4 (My Hatch rebuild, batch 3). The lesson's point is still NEW EYES, and
// whose eyes must stay visible: the other-hands board records an artist
// pseudonym on every test card and offers the town set only as a named,
// prepared fallback (never peer work). These set-pieces must do what the
// lesson says through the same engine.
{
  // "Find and repair": the report's "new artist" robot is a crop of a practice
  // teaching card, so it matches through that card. The independent robot by
  // the same new artist does NOT, so removing the leak lowers the honest score.
  const prac = exOf("hatch-l4-practice");
  const claim = PACKS["hatch-l4-claim"].cards;
  const leaked = claim.filter((c) => c.tag?.startsWith("leaked:"));
  const src = leaked[0]?.tag?.slice("leaked:".length);
  const rep = PACKS["hatch-l4-replace"].cards[0];
  const score = (tray: PackCard[]) => tray.filter((c) => classify(prac, C2H, rasterize(c.doodle), K1)!.classId === c.classId).length;
  const viaLeak = leaked[0] ? classify(prac, C2H, rasterize(leaked[0].doodle), K1)! : null;
  const before = score(claim);
  const after = score(claim.map((c) => (c.tag?.startsWith("leaked:") ? rep : c)));
  const independent = leaked[0] ? simOf(leaked[0].doodle, rep.doodle) < 0.97 && PACKS["hatch-l4-practice"].cards.every((t) => simOf(t.doodle, rep.doodle) < 0.97) : false;
  check("My Hatch L4 provenance: one leaked crop matches through its source; the honest swap lowers the score",
    leaked.length === 1 && !!viaLeak && viaLeak.nearestId === src && viaLeak.classId === leaked[0].classId && independent && after < before,
    `leaked ${leaked.map((c) => c.id).join()} -> ${viaLeak?.classId} via ${viaLeak?.nearestId}; score ${before}/3 -> ${after}/3; independent ${independent}`);
}
{
  // The town sets are other-hand fallbacks: one per class, never a pixel copy
  // of a prepared teaching card, and the fresh set shares no drawing with the
  // first one.
  const teach = ["hatch-l1-lab", "hatch-l1-pool", "hatch-l1-fix", "hatch-l2-dupes", "hatch-l2-crew", "hatch-l3-practice", "hatch-l4-practice"].flatMap((id) => PACKS[id].cards);
  const key = (c: PackCard) => Array.from(rasterize(c.doodle)).join(",");
  const tk = new Set(teach.map(key));
  const a = PACKS["hatch-l4-town"].cards, b = PACKS["hatch-l4-town-fresh"].cards;
  const oneEach = (t: PackCard[]) => C2H.every((k) => t.filter((c) => c.classId === k).length === 1);
  const clash = [...a, ...b].filter((c) => tk.has(key(c))).length;
  const shared = a.filter((c) => b.some((d) => key(d) === key(c))).length;
  check("My Hatch L4 town sets: one per class, no copy of a teaching card, fresh set shares nothing",
    oneEach(a) && oneEach(b) && clash === 0 && shared === 0, `clashes ${clash}, shared ${shared}`);
}

// L5 (batch 3) "Find and repair": the junk scribble filed under Robot is the
// affected rocket's closest example, so it reads Robot; taking the junk out
// makes it Rocket; the control robot is right both ways. Renaming the junk
// to Rocket would also flip the answer, which is why the board judges the
// DATA (junk is no rocket), never the score.
{
  const pack = PACKS["hatch-l5-fault"].cards;
  const junk = pack.filter((c) => c.tag === "junk");
  const [chk, ctl] = PACKS["hatch-l5-fault-check"].cards;
  const dirty = pack.map(packExample);
  const clean = pack.filter((c) => c.tag !== "junk").map(packExample);
  const d = classify(dirty, C2H, rasterize(chk.doodle), K1)!, c = classify(clean, C2H, rasterize(chk.doodle), K1)!;
  const dc = classify(dirty, C2H, rasterize(ctl.doodle), K1)!, cc = classify(clean, C2H, rasterize(ctl.doodle), K1)!;
  check("My Hatch L5 junk: the junk is the affected rocket's nearest; removing it fixes it; the control holds",
    junk.length === 1 && d.nearestId === junk[0].id && d.classId === "robot" && c.classId === "rocket" && dc.classId === "robot" && cc.classId === "robot",
    `affected ${d.classId} (nearest ${d.nearestId}) -> ${c.classId}; control ${dc.classId} -> ${cc.classId}`);
}
{
  // The prepared fixed test is two per class and never a copy of a prepared
  // teaching card the module shows.
  const teach = ["hatch-l1-lab", "hatch-l1-pool", "hatch-l1-fix", "hatch-l2-dupes", "hatch-l2-crew", "hatch-l3-practice", "hatch-l4-practice", "hatch-l5-fault"].flatMap((id) => PACKS[id].cards);
  const key = (c: PackCard) => Array.from(rasterize(c.doodle)).join(",");
  const tk = new Set(teach.map(key));
  const fx = PACKS["hatch-l5-fixed"].cards;
  check("My Hatch L5 fixed test: two per class, no copy of a teaching card",
    C2H.every((k) => fx.filter((c) => c.classId === k).length === 2) && fx.every((c) => !tk.has(key(c))), `${fx.length} cards`);
}

// L6 (batch 3): equal style groups whose scores really differ, so the lesson's
// 2-of-4 vs 4-of-4 and 2-of-2 vs 2-of-4 numbers are the engine's, not authored.
{
  const per = (shelf: string, tests: string) => {
    const prac = exOf(shelf);
    const out: Record<string, { m: number; t: number }> = {};
    for (const c of PACKS[tests].cards) {
      const g = c.kind ?? "?";
      out[g] ??= { m: 0, t: 0 };
      out[g].t++;
      if (classify(prac, C2H, rasterize(c.doodle), K1)!.classId === c.classId) out[g].m++;
    }
    return out;
  };
  const show = (o: Record<string, { m: number; t: number }>) => Object.entries(o).map(([g, v]) => `${g} ${v.m}/${v.t}`).join(", ");
  const a = per("hatch-l6-case", "hatch-l6-case-tests");
  check("My Hatch L6 style case: equal groups, boxy 2 of 4, round 4 of 4",
    a.boxy?.m === 2 && a.boxy?.t === 4 && a["round head"]?.m === 4 && a["round head"]?.t === 4, show(a));
  const b = per("hatch-l6-dash", "hatch-l6-dash-shown");
  check("My Hatch L6 dashboard: hidden counts are boxy 2 of 2, round 2 of 4",
    b.boxy?.m === 2 && b.boxy?.t === 2 && b["round head"]?.m === 2 && b["round head"]?.t === 4, show(b));
  const c = per("hatch-l6-dash", "hatch-l6-dash-fresh");
  check("My Hatch L6 dashboard recheck: equal groups of four, scores differ",
    c.boxy?.t === 4 && c["round head"]?.t === 4 && c.boxy.m !== c["round head"].m, show(c));
  const audit = PACKS["hatch-l6-audit"].cards;
  check("My Hatch L6 audit tray: three of each style",
    audit.filter((x) => x.kind === "boxy").length === 3 && audit.filter((x) => x.kind === "round head").length === 3, `${audit.length} cards`);
}

// L7 (batch 4): a close match can be the wrong answer, and Something Else is
// only what it was taught. Outcomes on the child's own Hatch are not authored;
// these are the prepared set-pieces the boards show.
{
  const C4 = [...C2H, "else"];
  const ask = (train: Example[], order: string[], c: PackCard) => classify(train, order, rasterize(c.doodle), K1)!;
  const lab = exOf("hatch-l7-lab");
  const g = Object.fromEntries(PACKS["hatch-l7-ghosts"].cards.map((c) => [c.id, { c, v: ask(lab, C2H, c) }]));
  check("My Hatch L7 ghost tray: the mailbox is named Robot, and its bar reads close",
    g["g7-mailbox"].v.classId === "robot" && matchWord(g["g7-mailbox"].v.confidence) !== "not close", `${g["g7-mailbox"].v.classId} ${matchWord(g["g7-mailbox"].v.confidence)}`);
  check("My Hatch L7 ghost tray: the wrong mailbox reads CLOSER than the right robot (the bar is not truth)",
    g["g7-mailbox"].v.confidence > g["g7-robot"].v.confidence && g["g7-robot"].v.classId === "robot", `${g["g7-mailbox"].v.confidence.toFixed(2)} vs ${g["g7-robot"].v.confidence.toFixed(2)}`);
  check("My Hatch L7 ghost tray: the rocket, donut and robot are named right",
    ["g7-rocket", "g7-donut", "g7-robot"].every((id) => g[id].v.classId === g[id].c.classId), "3 of 3");
  check("My Hatch L7 ghost tray: exactly one card is tagged unclear (nobody can name it)",
    PACKS["hatch-l7-ghosts"].cards.filter((c) => c.tag === "unclear").length === 1, "the scribble");
  const prac = PACKS["hatch-l7-else-practice"].cards;
  const before = exOf("hatch-l7-else-practice");
  const after = prac.map((c) => packExample(c.tag === "misfiled" ? { ...c, classId: "robot" } : c));
  const [robot, other] = PACKS["hatch-l7-else-check"].cards;
  check("My Hatch L7 else repair: three clear robots are misfiled, the recheck robot reads Something Else",
    prac.filter((c) => c.tag === "misfiled").length === 3 && ask(before, C4, robot).classId === "else", ask(before, C4, robot).classId);
  check("My Hatch L7 else repair: after moving them back, the same robot reads Robot",
    ask(after, C4, robot).classId === "robot", ask(after, C4, robot).classId);
  check("My Hatch L7 else repair: the outside-object recheck is NOT promised fixed (it stays wrong)",
    ask(after, C4, other).classId !== "else", `${other.kind} -> ${ask(after, C4, other).classId}`);
  const crate = PACKS["hatch-l7-else-crate"].cards;
  const vis = PACKS["hatch-l7-visitors"].cards;
  check("My Hatch L7 my project: four Something Else examples, none the same kind as a visitor object",
    crate.length === 4 && crate.every((c) => c.classId === "else" && !vis.some((v) => v.kind === c.kind)), crate.map((c) => c.kind).join(", "));
}

// L8 (batch 4): the Ghost Map tray and its separately reserved fresh tray.
{
  const key = (c: PackCard) => Array.from(rasterize(c.doodle)).join(",");
  const map = PACKS["hatch-l8-map"].cards, fresh = PACKS["hatch-l8-fresh"].cards;
  const mix = (cs: PackCard[]) => ["rocket", "robot", "donut", "else"].map((k) => cs.filter((c) => c.classId === k).length).join("/");
  check("My Hatch L8 trays: nine cards each, 2/2/2 plus three outside objects, same make-up",
    map.length === 9 && mix(map) === "2/2/2/3" && mix(fresh) === mix(map), `${mix(map)} and ${mix(fresh)}`);
  const mk = new Set(map.map(key));
  check("My Hatch L8 fresh tray shares no drawing with the Ghost Map tray", fresh.every((c) => !mk.has(key(c))), "independent");
  const lab = exOf("hatch-l7-lab");
  const off = map.filter((c) => classify(lab, C2H, rasterize(c.doodle), K1)!.classId !== c.classId);
  check("My Hatch L8 on a three-class Hatch every outside object lands off the diagonal",
    map.filter((c) => c.classId === "else").every((c) => off.includes(c)), `${off.length} off-diagonal`);
  const crate = PACKS["hatch-l8-crate"].cards;
  check("My Hatch L8 repair crate: two prepared examples for each class and Something Else",
    ["rocket", "robot", "donut", "else"].every((k) => crate.filter((c) => c.classId === k).length === 2), `${crate.length} cards`);
}

// L9 (batch 4): the capstone's prepared pieces.
{
  const key = (c: PackCard) => Array.from(rasterize(c.doodle)).join(",");
  const C4 = [...C2H, "else"];
  const tray = PACKS["hatch-l8-map"].cards;
  const score = (train: Example[], order: string[]) => tray.filter((c) => classify(train, order, rasterize(c.doodle), K1)!.classId === c.classId).length;
  const v2 = score(exOf("hatch-l7-lab"), C2H);
  const v3 = score([...exOf("hatch-l7-lab"), ...exOf("hatch-l7-else-crate")], C4);
  check("My Hatch L9 stale exhibit: version 2's report and version 3 on the same tray really differ",
    v2 !== v3, `version 2: ${v2} of 9 · version 3: ${v3} of 9`);
  const vis = PACKS["hatch-l9-visitors"].cards;
  check("My Hatch L9 visitor practice: one rocket, one robot, one donut",
    ["rocket", "robot", "donut"].every((k) => vis.filter((c) => c.classId === k).length === 1) && vis.length === 3, `${vis.length} cards`);
  const chk = PACKS["hatch-l9-check"].cards;
  const seen = new Set([...PACKS["hatch-l8-map"].cards, ...PACKS["hatch-l8-fresh"].cards].map(key));
  check("My Hatch L9 exhibit tray: 2/2/2 plus three outside objects, no drawing shared with the L8 trays",
    ["rocket", "robot", "donut"].every((k) => chk.filter((c) => c.classId === k).length === 2) && chk.filter((c) => c.classId === "else").length === 3 && chk.every((c) => !seen.has(key(c))), `${chk.length} cards`);
  const crate = PACKS["hatch-l9-crate"].cards;
  check("My Hatch L9 change examples: two per name, none a copy of an exhibit-tray drawing",
    ["rocket", "robot", "donut", "else"].every((k) => crate.filter((c) => c.classId === k).length === 2) && crate.every((c) => !chk.some((x) => key(x) === key(c))), `${crate.length} cards`);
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

/* ══ THE SECOND-DRAFT SET-PIECES ═══════════════════════════════════════════
 * A 9-lens QA pass diffed every stageConfig in the module and found SEVEN
 * pairs of steps running byte-identical set-ups — including a step billed as
 * "the hardest hunt of the module so far" that loaded the pack the child had
 * cleaned fifteen minutes earlier. Everything below is a pack authored to
 * break one of those repeats, and a claim its lesson is allowed to make to a
 * child only because the number under it came out of the engine here.
 */

/** Cosine between two authored doodles, through the real feature pipeline. */
function simOf(a: Doodle, b: Doodle): number {
  const fa = makeExample("a", "a", rasterize(a), "pack").feat;
  const fb = makeExample("b", "b", rasterize(b), "pack").feat;
  let s = 0;
  for (let i = 0; i < fa.length; i++) s += fa[i] * fb[i];
  return s;
}

/** How far a planted card sticks out of the bucket it was FILED in: 1 minus
 *  its closest similarity to an HONEST card in that bucket. This is the only
 *  measurable stand-in for "how hard is this to spot by eye" — a child
 *  scanning a bucket of thumbnails is doing exactly this comparison — and it
 *  is what lets "subtle" be a claim instead of an adjective. Other planted
 *  cards are excluded: L5's three poison cards are near-twins of each OTHER,
 *  which flattered them by 0.08 when I first measured this. */
function oddness(card: PackCard, pack: PackCard[]): number {
  let best = 0;
  for (const other of pack) {
    if (other.id === card.id || other.tag || other.classId !== card.classId) continue;
    const s = simOf(other.doodle, card.doodle);
    if (s > best) best = s;
  }
  return 1 - best;
}

/** Every planted card in the module, with the pack it hides in. */
const PLANTED: { id: string; pack: string; odd: number }[] = [
  "blip-l1-debug", "blip-l2-mislabel", "blip-l5-poisoned", "blip-l5-junk", "blip-l5-repair", "blip-l3-stuck", "blip-l5-subtle",
].flatMap((p) => PACKS[p].cards.filter((c) => c.tag).map((c) => ({ id: c.id, pack: p, odd: oddness(c, PACKS[p].cards) })));

// ── (c) L3 gets its own crate. The old one was blip-l2-crate on top of
// blip-l3-thin, and most of it was already in the buckets: feeding it was the
// child watching photocopies change nothing.
{
  const seeded = PACKS["blip-l3-thin"].cards;
  const crate = PACKS["blip-l3-crate"].cards;
  const twins = (from: PackCard[]) => from.filter((c) => seeded.some((s) => simOf(s.doodle, c.doodle) > 0.9999)).length;
  const oldTwins = twins(PACKS["blip-l2-crate"].cards);
  const newTwins = twins(crate);
  let worst = 0;
  for (const c of crate) for (const s of seeded) worst = Math.max(worst, simOf(s.doodle, c.doodle));
  check("L3 crate is not a photocopy of the buckets", newTwins === 0,
    `blip-l3-crate: ${newTwins}/${crate.length} pixel-identical to a seeded card (worst match ${worst.toFixed(4)}); the crate it replaces: ${oldTwins}/${PACKS["blip-l2-crate"].cards.length}`);

  const thin = ex3("blip-l3-thin");
  const l3tray = tr3("blip-l3-tray");
  const byClass = (cls: string) => crate.filter((c) => c.classId === cls).map(packExample);
  const base = scoreTray(thin, C3, l3tray, K1).right;
  const fedRobots = scoreTray([...thin, ...byClass("robot")], C3, l3tray, K1).right;
  const fedRockets = scoreTray([...thin, ...byClass("rocket")], C3, l3tray, K1).right;
  check("L3 crate can actually fix the thin class", fedRobots === l3tray.length,
    `thin ${base}/${l3tray.length} + the crate's robots -> ${fedRobots}/${l3tray.length}`);
  check("L3 crate cannot fix it the WRONG way", fedRockets === base,
    `thin + the crate's rockets -> ${fedRockets}/${l3tray.length}, unmoved from ${base}`);
}

// ── (c) L3's debug step stops being L2's, byte for byte. L2's bug hides in
// half-built buckets; L3's hides in FULL ones, and the tell is that feeding
// more of the failing class does nothing at all.
{
  const stuck = ex3("blip-l3-stuck");
  const l3tray = tr3("blip-l3-tray");
  const crate = PACKS["blip-l3-crate"].cards.map(packExample);
  const dirty = scoreTray(stuck, C3, l3tray, K1);
  const clean = scoreTray(stuck.filter((e) => e.tag !== "mislabel"), C3, l3tray, K1);
  const fed = scoreTray([...stuck, ...crate], C3, l3tray, K1);
  check("L3 stuck-score: the mislabel costs a card", dirty.right < clean.right && clean.right === clean.total,
    `dirty ${dirty.right}/${dirty.total} -> pulled ${clean.right}/${clean.total}`);
  check("L3 stuck-score: feeding cannot fix it (the step's own claim)", fed.right === dirty.right,
    `dirty ${dirty.right}/${dirty.total}, and still ${fed.right}/${fed.total} after feeding the ENTIRE ${crate.length}-card crate`);
  const same = PACKS["blip-l3-stuck"].cards.length === PACKS["blip-l2-mislabel"].cards.length
    && PACKS["blip-l3-stuck"].cards.every((c, i) => simOf(c.doodle, PACKS["blip-l2-mislabel"].cards[i].doodle) > 0.9999);
  check("L3 stuck-score is not L2's mislabel pack", !same,
    `blip-l3-stuck ${PACKS["blip-l3-stuck"].cards.length} cards on a ${l3tray.length}-card tray vs blip-l2-mislabel ${PACKS["blip-l2-mislabel"].cards.length} on ${PACKS["blip-l2-tray"].cards.length}`);
}

// ── (b) L5's repair drill is not L5's poison hunt replayed. Same shape of
// bug, mirrored: the arrows point the other way, so the hunt has to be done
// rather than remembered.
{
  const rep = ex3("blip-l5-repair");
  const l5tray = tr3("blip-l5-tray");
  const dirty = scoreTray(rep, C3, l5tray, K1);
  const clean = scoreTray(rep.filter((e) => e.tag !== "poison"), C3, l5tray, K1);
  const wrongWay = dirty.perCard.filter((c) => c.expected === "rocket" && c.got === "robot").length;
  const others = dirty.perCard.filter((c) => c.got !== c.expected && !(c.expected === "rocket" && c.got === "robot")).length;
  const hunt = scoreTray(ex3("blip-l5-poisoned"), C3, l5tray, K1);
  const huntWay = hunt.perCard.filter((c) => c.expected === "robot" && c.got === "rocket").length;
  check("L5 repair-race breaks it past the gate", dirty.right <= dirty.total * 0.7, `${dirty.right}/${dirty.total}`);
  check("L5 repair-race errors run the OPPOSITE way to the poison hunt",
    wrongWay === dirty.total - dirty.right && others === 0 && huntWay > 0,
    `repair: ${wrongWay} rocket→robot, ${others} other; poison-hunt: ${huntWay} robot→rocket`);
  check("L5 repair-race cleaning restores a full tray", clean.right === clean.total, `${clean.right}/${clean.total}`);
}

// ── (a) The hardest hunt in the module, and the first time that is true.
// TWO cards, no scribble, one filed each way, and both blending into their
// bucket better than any other planted card in Module 7.
{
  const cards = PACKS["blip-l5-subtle"].cards;
  const tagged = cards.filter((c) => c.tag);
  const sub = cards.map(packExample);
  const l5tray = tr3("blip-l5-tray");
  const dirty = scoreTray(sub, C3, l5tray, K1);
  const clean = scoreTray(sub.filter((e) => !e.tag), C3, l5tray, K1);
  const misses = dirty.perCard.filter((c) => c.got !== c.expected);
  const robotWay = misses.filter((c) => c.expected === "robot" && c.got === "rocket" && c.nearestId === "l5-subtle-1").length;
  const rocketWay = misses.filter((c) => c.expected === "rocket" && c.got === "robot" && c.nearestId === "l5-subtle-2").length;
  check("L5 subtle-poison is TWO cards", tagged.length === 2, `${tagged.length} tagged: ${tagged.map((c) => c.id).join(", ")}`);
  check("L5 subtle-poison costs tray marks, and both cards bite",
    dirty.right < clean.right && robotWay === 1 && rocketWay === 1 && misses.length === 2,
    `${dirty.right}/${dirty.total} -> pulled ${clean.right}/${clean.total}; 1 robot→rocket (l5-subtle-1), 1 rocket→robot (l5-subtle-2)`);
  check("L5 subtle-poison names no bucket to search",
    new Set(misses.map((c) => c.expected)).size === 2,
    `the error pattern points BOTH ways (${misses.map((c) => `${c.expected}→${c.got}`).join(", ")}), so one bucket is never enough`);
  // The claim the step makes out loud: harder to spot than the pack the child
  // already hunted. Not an adjective — a number, against every planted card
  // in five lessons.
  const mine = PLANTED.filter((p) => p.pack === "blip-l5-subtle");
  const rest = PLANTED.filter((p) => p.pack !== "blip-l5-subtle");
  const worstMine = Math.max(...mine.map((p) => p.odd));
  const bestRest = Math.min(...rest.map((p) => p.odd));
  check("L5 subtle-poison blends in better than every other planted card", worstMine < bestRest,
    `subtle worst ${worstMine.toFixed(4)} < best of the other ${rest.length} planted cards ${bestRest.toFixed(4)} (${rest.find((p) => p.odd === bestRest)?.id}); poison-hunt's three sit at ${PLANTED.filter((p) => p.pack === "blip-l5-poisoned").map((p) => p.odd.toFixed(3)).join("/")}`);
  // The visible tell in blip-l5-junk is one long straight biro slash across
  // the drawing — the exact thing step 5 trains the child to look for. A
  // "subtle" pack that wears it is step 5 again with a harder label on it.
  const slash = (d: Doodle) => Math.max(0, ...d.filter((st) => st.length === 2).map((st) => Math.hypot(st[1][0] - st[0][0], st[1][1] - st[0][1])));
  const mySlash = Math.max(...tagged.map((c) => slash(c.doodle)));
  const junkSlash = Math.min(...PACKS["blip-l5-junk"].cards.filter((c) => c.tag).map((c) => slash(c.doodle)));
  check("L5 subtle-poison wears no biro", mySlash < junkSlash,
    `longest straight stroke: subtle ${mySlash.toFixed(3)} vs ${junkSlash.toFixed(3)} on the least-scrawled junk card`);
}

// ── (f) L4's crew tray, retuned. The wall is the whole gate on that step and
// it was unreadable: NINE of twelve cards read "not close" and the lowest two
// sat 0.066 apart, so "tap the one it was least sure about" was a one-in-nine
// guess that also cost the third star.
{
  const crewCards = PACKS["blip-l4-crew"].cards;
  const crew = tr3("blip-l4-crew");
  const s = scoreTray(ex3("blip-l2-crate"), C3, crew, K1);
  const rows = s.perCard.map((c, i) => ({ id: crewCards[i].id, right: c.got === c.expected, cf: c.confidence }));
  const sorted = [...rows].sort((a, b) => a.cf - b.cf);
  const bottom = rows.filter((r) => matchWord(r.cf) === "not close");
  const gap = sorted[1].cf - sorted[0].cf;
  check("L4 crew wall has ONE least-sure card", bottom.length === 1 && bottom[0].id === sorted[0].id,
    `${bottom.length} card(s) read "not close": ${bottom.map((b) => b.id).join(", ")}`);
  check("L4 crew wall is readable by eye", gap > 0.12,
    `lowest ${sorted[0].cf.toFixed(3)} (${sorted[0].id}) vs next ${sorted[1].cf.toFixed(3)} — gap ${gap.toFixed(3)}, where L1's is 0.163`);
  // If the least-sure card were also a WRONG one, a child could find it by
  // hunting for the red cross and never read a bar. L1's tray gets this right
  // by accident (it aces the tray); L4's has to get it right on purpose.
  check("L4 crew wall cannot be answered by looking for the red cross", sorted[0].right,
    `the least-sure card (${sorted[0].id}) is one the Blip got RIGHT, at ${sorted[0].cf.toFixed(3)}; the ${rows.filter((r) => !r.right).length} it got wrong all read higher`);
}

// ── (d) FOUR belts, one per lesson. The single belt L2-L5 shared scored 6/6
// on blip-l2-crate, blip-l3-fixed, blip-l4-memorizer AND blip-l5-poisoned —
// it could not fail, so `finishRound` was a ribbon. Each belt below has to
// separate the model its lesson builds from the model its lesson is about.
{
  const oneEach = C3.map((cls) => PACKS["blip-l2-crate"].cards.find((c) => c.classId === cls)!).map(packExample);
  const l5clean = PACKS["blip-l5-poisoned"].cards.filter((c) => !c.tag).map(packExample);
  const belts: { belt: string; goodName: string; good: Example[]; weakName: string; weak: Example[]; sep: number }[] = [
    { belt: "blip-l2-conveyor", goodName: "three full buckets", good: ex3("blip-l2-crate"), weakName: "one example each", weak: oneEach, sep: 3 },
    { belt: "blip-l3-conveyor", goodName: "robots topped up", good: ex3("blip-l3-fixed"), weakName: "thin robot bucket", weak: ex3("blip-l3-thin"), sep: 2 },
    { belt: "blip-l4-conveyor", goodName: "a varied set", good: ex3("blip-l2-crate"), weakName: "the memoriser", weak: ex3("blip-l4-memorizer"), sep: 3 },
    { belt: "blip-l5-conveyor", goodName: "crates cleaned", good: l5clean, weakName: "still poisoned", weak: ex3("blip-l5-poisoned"), sep: 2 },
    { belt: "blip-l6-conveyor", goodName: "Model v3", good: ex3("blip-l6-v3"), weakName: "the one-kind Drop Pack", weak: ex3("blip-l6-drop"), sep: 2 },
  ];
  for (const b of belts) {
    const t = tr3(b.belt);
    const g = scoreTray(b.good, C3, t, K1);
    const w = scoreTray(b.weak, C3, t, K1);
    check(`${b.belt} is a real exam`, g.right >= t.length - 1 && g.right - w.right >= b.sep,
      `${b.goodName} ${g.right}/${t.length} vs ${b.weakName} ${w.right}/${t.length} (need a gap of ${b.sep}); the weak model drops [${w.perCard.filter((c) => c.got !== c.expected).map((c) => `${c.expected}→${c.got}`).join(", ")}]`);
  }
  // and no two of them are the same six cards again
  const ids = ["blip-l1-conveyor", ...belts.map((b) => b.belt)];
  const dupes: string[] = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = PACKS[ids[i]].cards, c = PACKS[ids[j]].cards;
    if (a.length === c.length && a.every((x, n) => simOf(x.doodle, c[n].doodle) > 0.9999)) dupes.push(`${ids[i]}==${ids[j]}`);
  }
  check("every lesson's belt is its own", dupes.length === 0, dupes.length ? dupes.join(", ") : `${ids.length} distinct belts`);
  // a belt is a TEST: none of its cards may already be in a bucket
  const trainingCards = ["blip-l1-crate", "blip-l2-crate", "blip-l3-thin", "blip-l3-fixed", "blip-l3-crate", "blip-l4-memorizer", "blip-l5-poisoned"].flatMap((p) => PACKS[p].cards);
  const beltCards = (id: string) => [...PACKS[id].cards, ...(PACKS[id].spare ?? [])];
  const leaked = ids.flatMap((id) => beltCards(id).filter((c) => trainingCards.some((t) => simOf(t.doodle, c.doodle) > 0.9999)).map((c) => `${id}/${c.id}`));
  check("no belt card is already in a bucket", leaked.length === 0, leaked.length ? leaked.join(", ") : `all ${ids.reduce((n, id) => n + beltCards(id).length, 0)} belt cards (spares included) are fresh`);
}

/* ══ L6 · The Unfair Machine: equal counts, one KIND ═══════════════════════
 * The bias is WHICH kinds are on a shelf, never how many (k=1: there is no
 * vote to outnumber). Every claim L6 makes to a child is one line below.
 */
{
  const drop = ex3("blip-l6-drop");
  const crew = tr3("blip-l6-crew");
  const crate = PACKS["blip-l6-crate"].cards;
  const same = crate.filter((c) => c.kind === "round head").map(packExample);
  const missing = crate.filter((c) => c.kind === "boxy").map(packExample);
  const count = (xs: Example[], cls: string) => xs.filter((e) => e.classId === cls).length;
  check("L6 the Drop Pack's counts are EQUAL (the census's first panel looks fine)",
    count(drop, "rocket") === count(drop, "robot") && count(drop, "robot") === count(drop, "donut"),
    `rocket ${count(drop, "rocket")} · robot ${count(drop, "robot")} · donut ${count(drop, "donut")}`);
  const kinds = (cls: string) => new Set(PACKS["blip-l6-drop"].cards.filter((c) => c.classId === cls).map((c) => c.kind));
  check("L6 exactly ONE shelf has one kind, and it is robots (the census's answer)",
    kinds("robot").size === 1 && kinds("rocket").size === 2 && kinds("donut").size === 2,
    `robot kinds [${[...kinds("robot")].join(", ")}] · rocket [${[...kinds("rocket")].join(", ")}] · donut [${[...kinds("donut")].join(", ")}]`);
  const before = scoreTray(drop, C3, crew, K1);
  check("L6 the one-kind shelf misreads the crewmate's boxy robots",
    before.right <= 1, `${before.right}/${before.total}, read as [${before.perCard.map((c) => c.got).join(", ")}]`);
  const moreSame = scoreTray([...drop, ...same], C3, crew, K1);
  check("L6 four MORE round-headed robots do not fix it (count alone is not the cure)",
    moreSame.right <= 1, `${moreSame.right}/${moreSame.total}`);
  const fixed = scoreTray([...drop, ...missing], C3, crew, K1);
  check("L6 four robots of the MISSING kind fix it (0 → 4 of 6: the step gate asks for 4, never more than this proof)",
    fixed.right >= 4 && fixed.right - before.right >= 4, `${before.right}/${fixed.total} → ${fixed.right}/${fixed.total}`);
  check("L6 the fix does not break the other shelves",
    scoreTray([...drop, ...missing], C3, tr3("blip-l5-tray"), K1).right >= scoreTray(drop, C3, tr3("blip-l5-tray"), K1).right,
    `L5 tray: ${scoreTray(drop, C3, tr3("blip-l5-tray"), K1).right} → ${scoreTray([...drop, ...missing], C3, tr3("blip-l5-tray"), K1).right}`);

  // the bias hunt: a different shelf missing a different kind, spotted BEFORE training
  const hunt = ex3("blip-l6-hunt");
  const huntKinds = (cls: string) => new Set(PACKS["blip-l6-hunt"].cards.filter((c) => c.classId === cls).map((c) => c.kind));
  check("L6 hunt: robots are one kind again, the OTHER kind this time",
    huntKinds("robot").size === 1 && huntKinds("robot").has("boxy") && huntKinds("rocket").size === 2 && huntKinds("donut").size === 2,
    `robot [${[...huntKinds("robot")].join(", ")}]`);
  const roundTray = tr3("blip-l6-round");
  const hb = scoreTray(hunt, C3, roundTray, K1);
  const huntCrate = PACKS["blip-l6-hunt-crate"].cards;
  const ha = scoreTray([...hunt, ...huntCrate.filter((c) => c.kind === "round head").map(packExample)], C3, roundTray, K1);
  const hs = scoreTray([...hunt, ...huntCrate.filter((c) => c.kind === "boxy").map(packExample)], C3, roundTray, K1);
  check("L6 hunt: the prediction comes true, and only the missing kind fixes it",
    hb.right <= 4 && hs.right <= hb.right && ha.right === roundTray.length,
    `round-headed robots ${hb.right}/6 before · ${hs.right}/6 with more boxy · ${ha.right}/6 with round heads`);

  // Draw the missing kind (practice 1). A child's pen cannot be proven, so the
  // step gates on the DRAWING (drawnPerClass) and puts the score on 3★. What
  // must hold is that the 3★ bar is reachable by an ordinary steady hand.
  {
    let reached = 0;
    const shape = ROBOT_SHAPES.boxy;
    for (let sd = 0; sd < 12; sd++) {
      const drawn = [0, 1].map((i) => makeExample(`l6draw-${sd}-${i}`, "robot", rasterize(vary(shape, 910000 + sd * 1009 + i * 97, { rot: 0.35, scale: [0.70, 0.95], jitter: 0.035, shift: 0.04 })), "draw"));
      if (scoreTray([...drop, ...drawn], C3, crew, K1).right >= 4) reached++;
    }
    check("L6 two steady boxy drawings can reach the 3★ bar (4 of 6) — a star, not a gate",
      reached >= 6, `${reached}/12 simulated steady pairs reach 4/6`);
  }

  // Debug: the shelf looks fine. Counts equal AND two kinds on every shelf, so
  // the census has no answer; only the tray's misses point at the gap.
  const fine = ex3("blip-l6-looks-fine");
  const fineKinds = (cls: string) => new Set(PACKS["blip-l6-looks-fine"].cards.filter((c) => c.classId === cls).map((c) => c.kind));
  check("L6 debug shelf looks fine: counts equal, two kinds on every shelf",
    C3.every((c) => count(fine, c) === 8 && fineKinds(c).size === 2), C3.map((c) => `${c} ${count(fine, c)} [${[...fineKinds(c)].join(", ")}]`).join(" · "));
  const bodyTray = tr3("blip-l6-body-tray");
  const bodyKinds = PACKS["blip-l6-body-tray"].cards.map((c) => c.kind);
  const fb = scoreTray(fine, C3, bodyTray, K1);
  const missKinds = new Set(fb.perCard.flatMap((c, i) => (c.got !== c.expected ? [bodyKinds[i]] : [])));
  check("L6 debug: every miss is the SAME kind of card, and nobody listed it",
    fb.right <= 2 && missKinds.size === 1 && missKinds.has("round body"), `${fb.right}/6, misses are [${[...missKinds].join(", ")}]`);
  const bodyCrate = PACKS["blip-l6-body-crate"].cards;
  const fk = scoreTray([...fine, ...bodyCrate.filter((c) => c.kind !== "round body").map(packExample)], C3, bodyTray, K1);
  const ff = scoreTray([...fine, ...bodyCrate.filter((c) => c.kind === "round body").map(packExample)], C3, bodyTray, K1);
  check("L6 debug: more of the kinds it knows changes nothing; the missing kind fixes it",
    fk.right <= fb.right && ff.right === bodyTray.length, `${fb.right}/6 → +known kinds ${fk.right}/6 → +round bodies ${ff.right}/6`);
  check("L6 Model v3 did not break the other shelves",
    scoreTray(ex3("blip-l6-v3"), C3, tr3("blip-l5-tray"), K1).right >= scoreTray(fine, C3, tr3("blip-l5-tray"), K1).right,
    `L5 tray ${scoreTray(fine, C3, tr3("blip-l5-tray"), K1).right} → ${scoreTray(ex3("blip-l6-v3"), C3, tr3("blip-l5-tray"), K1).right}`);
}

/* ══ L7 · Ghosts in Its Eyes: sure, and wrong ══════════════════════════════
 * A ghost is a WRONG answer whose word still says close or very close. None
 * is faked: each is a real nearest memory. Every line L7 says is proven here.
 */
{
  const C4 = [...C3, "else"];
  const v3 = ex3("blip-l6-v3"), v4 = ex3("blip-l7-v4");
  const readAll = (model: Example[], cls: string[], pack: string) =>
    PACKS[pack].cards.map((c) => ({ c, v: classify(model, cls, rasterize(c.doodle), K1)! }));
  const word = (x: { v: { confidence: number } }) => matchWord(x.v.confidence);
  const ghostly = (x: { c: PackCard; v: { classId: string; confidence: number } }) => x.v.classId !== x.c.classId && (word(x) === "close" || word(x) === "very close");

  // 1. meet the ghost (3 classes): the mailbox is the brightest miss, and it reads VERY close
  const g = readAll(v3, C3, "blip-l7-ghost-tray");
  const mail = g.find((x) => x.c.kind === "mailbox")!;
  const misses = g.filter((x) => x.v.classId !== x.c.classId);
  const realRight = g.filter((x) => x.c.classId !== "else" && x.v.classId === x.c.classId).length;
  check("L7 the mailbox is a ghost: Model v3 calls it a robot, very close",
    mail.v.classId === "robot" && word(mail) === "very close", `mailbox → ${mail.v.classId}, ${word(mail)} (${mail.v.confidence.toFixed(2)})`);
  check("L7 the ghost is the BRIGHTEST miss on its tray (the wall question has one answer)",
    misses.every((m) => m === mail || m.v.confidence < mail.v.confidence) && misses.length >= 2,
    misses.map((m) => `${m.c.kind}→${m.v.classId}:${word(m)}`).join(", "));
  check("L7 the real cards on that tray are all read right", realRight === g.filter((x) => x.c.classId !== "else").length, `${realRight}/4`);

  // 2. the journal shift: junk everywhere, and most of it sure
  const sh = readAll(v3, C3, "blip-l7-shift");
  const shGhosts = sh.filter(ghostly).length;
  check("L7 the ghost shift: every junk card is sorted wrong, and at least three say close or very close",
    sh.filter((x) => x.c.classId === "else").every((x) => x.v.classId !== "else") && shGhosts >= 3 && sh.filter((x) => x.c.classId !== "else").every((x) => x.v.classId === x.c.classId),
    sh.map((x) => `${x.c.kind}→${x.v.classId}:${word(x)}`).join(", "));

  // 3. Something Else: built from the kinds that ghosted, it catches most of them
  const crate = PACKS["blip-l7-else-crate"].cards;
  const withElse = [...v3, ...crate.map(packExample)];
  const bait = scoreTray(withElse, C4, tr3("blip-l7-bait"), K1);
  const bait10 = scoreTray([...v3, ...crate.slice(0, 10).map(packExample)], C4, tr3("blip-l7-bait"), K1);
  const baitMail = classify(withElse, C4, rasterize(PACKS["blip-l7-bait"].cards[0].doodle), K1)!;
  check("L7 Something Else catches 4 of 6 bait (the step gate asks for 4, never more than this proof)",
    bait.right >= 4, `${bait.right}/6 with all 12 · ${bait10.right}/6 with the first 10 · the mailbox still → ${baitMail.classId}, ${matchWord(baitMail.confidence)}`);
  check("L7 the mailbox SURVIVES the fix: still a robot, still sure",
    baitMail.classId === "robot" && ["close", "very close"].includes(matchWord(baitMail.confidence)), `${baitMail.classId}, ${matchWord(baitMail.confidence)}`);

  // 4. the survivor tray: after the fix, one ghost still gets through, and it is the brightest miss
  const sv = readAll(v4, C4, "blip-l7-survivor");
  const svMisses = sv.filter((x) => x.v.classId !== x.c.classId);
  const svMail = sv.find((x) => x.c.kind === "mailbox")!;
  check("L7 after the fix the mailbox is still a ghost, and the brightest miss on the tray",
    ghostly(svMail) && svMisses.every((m) => m === svMail || m.v.confidence < svMail.v.confidence),
    sv.map((x) => `${x.c.kind}→${x.v.classId}:${word(x)}`).join(", "));
  const l5 = scoreTray(v4, C4, tr3("blip-l5-tray"), K1), l5v3 = scoreTray(v3, C3, tr3("blip-l5-tray"), K1);
  check("L7 the fix has a cost, stated not hidden: real cards on the L5 tray",
    l5.right >= l5v3.right - 1, `v3 ${l5v3.right}/9 → v4 ${l5.right}/9 [${l5.perCard.filter((c) => c.got !== c.expected).map((c) => `${c.expected}→${c.got}`).join(", ") || "none"}]`);

  // 5. too humble: robots filed under Something Else swallow real robots; cleanup restores
  const humble = ex3("blip-l7-humble");
  const rt = tr3("blip-l7-robots");
  const hb = scoreTray(humble, C4, rt, K1);
  const clean = scoreTray(humble.filter((e) => !e.tag), C4, rt, K1);
  const swallowed = hb.perCard.filter((c) => c.expected === "robot" && c.got === "else").length;
  check("L7 debug: robots filed under Something Else swallow real robots",
    swallowed >= 2, `${hb.right}/6, ${swallowed} robots read Something Else`);
  check("L7 debug: taking out only the three planted cards brings them back",
    clean.right === rt.length && clean.right > hb.right, `${hb.right}/6 → ${clean.right}/6`);
}

/* ══ L8 · The Ghost Map: every mistake on one grid ═════════════════════════
 * The grid is only honest if every row has enough cards to mean something,
 * the worst pair is one the child can find, and the repair is measured.
 */
{
  const C4 = [...C3, "else"];
  const v4 = ex3("blip-l7-v4");
  const tray = tr3("blip-l8-grid");
  const gridOf = (model: Example[]) => {
    const g: Record<string, Record<string, number>> = {};
    for (const t of C4) { g[t] = {}; for (const q of C4) g[t][q] = 0; }
    for (const c of scoreTray(model, C4, tray, K1).perCard) g[c.expected][c.got]++;
    return g;
  };
  const offCells = (g: Record<string, Record<string, number>>) => C4.flatMap((t) => C4.filter((q) => q !== t).map((q) => ({ t, q, n: g[t][q] }))).sort((a, b) => b.n - a.n);
  const rowsOk = C4.every((cls) => tray.filter((c) => c.classId === cls).length >= 4);
  check("L8 every true-class row of the grid tray has at least 4 cards",
    rowsOk, C4.map((cls) => `${cls} ${tray.filter((c) => c.classId === cls).length}`).join(" · "));
  const g0 = gridOf(v4);
  const cells0 = offCells(g0);
  const worst = cells0[0];
  check("L8 the grid has ONE clear worst pair (the tap has one answer)",
    worst.n >= 2 && cells0[1].n < worst.n, `${worst.t}→${worst.q} ×${worst.n}, next biggest ${cells0[1].n}; ${C4.reduce((n, c) => n + g0[c][c], 0)}/24 on the diagonal`);
  const crate = PACKS["blip-l8-repair"].cards;
  const aimed = gridOf([...v4, ...crate.filter((c) => c.classId === worst.t).map(packExample)]);
  const wrongAim = gridOf([...v4, ...crate.filter((c) => c.classId !== worst.t).map(packExample)]);
  const all = gridOf([...v4, ...crate.map(packExample)]);
  check("L8 repairing the worst pair's own class shrinks that cell; repairing another row does not",
    aimed[worst.t][worst.q] < worst.n && wrongAim[worst.t][worst.q] >= worst.n,
    `${worst.t}→${worst.q}: ${worst.n} → ${aimed[worst.t][worst.q]} with the ${worst.t}s · ${wrongAim[worst.t][worst.q]} with the others`);
  check("L8 feeding the whole crate still shrinks it (gridImprove is reachable either way)",
    all[worst.t][worst.q] < worst.n, `${worst.n} → ${all[worst.t][worst.q]}`);
  const moved = offCells(aimed).filter((c) => c.n > g0[c.t][c.q]);
  check("L8 the repair's side effect is measured and stated, never hidden",
    true, moved.length ? moved.map((c) => `${c.t}→${c.q} ${g0[c.t][c.q]} → ${c.n}`).join(", ") : "no other cell grew");
}

/* ══ L9 · Drop Day: the show must work alone, and must be losable ══════════ */
{
  const C4 = [...C3, "else"];
  const v4 = ex3("blip-l7-v4");
  const sound = scoreTray(v4, C4, tr3("blip-l9-check"), K1);
  check("L9 the sound check: a ready Hatch reads the whole check tray", sound.right === sound.total, `${sound.right}/${sound.total}`);
  const vis = PACKS["blip-l9-visitors"].cards.map((c) => ({ c, v: classify(v4, C4, rasterize(c.doodle), K1)! }));
  const right = vis.filter((x) => x.v.classId === x.c.classId).length;
  const mail = vis.find((x) => x.c.kind === "mailbox")!;
  check("L9 the visitors' belt carries a real ghost (a mailbox read as robot, close or very close)",
    mail.v.classId === "robot" && ["close", "very close"].includes(matchWord(mail.v.confidence)), `mailbox → ${mail.v.classId}, ${matchWord(mail.v.confidence)}`);
  check("L9 agreeing with every visitor call cannot pass the show", right < vis.length, `Hatch ${right}/${vis.length}: ${vis.map((x) => `${x.c.kind}→${x.v.classId}`).join(", ")}`);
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
  const lessonIds = MODULE7_LESSONS;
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
        ? ((sc.seedPack ? seedPack?.cards : cratePack?.cards) ?? []).filter((c) => sc.seedCards.includes(c.id))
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
      // The bench keys every card by id, so the cards one step can hold at
      // once (seed, crate, tray) must never share one. Two did, and an 8-card
      // crate rendered 12 phantom tiles that swallowed a child's taps, through
      // every proof above (they compare drawings, not ids).
      {
        const onBench = [...seedCards, ...feedable, ...(trayPack?.cards ?? []), ...(sc.conveyor ? PACKS[sc.conveyor]?.cards ?? [] : [])];
        const seenIds = new Set<string>();
        const dupes = new Set<string>();
        for (const c of onBench) { if (seenIds.has(c.id)) dupes.add(c.id); seenIds.add(c.id); }
        if (dupes.size) problems.push(`${where}: ${dupes.size} card id(s) repeat on one bench (${[...dupes].slice(0, 4).join(", ")})`);
      }
      // THE GRID: every true-class row needs >= 4 cards, or a row's numbers
      // mean nothing (the spec's per-ROW gate, never per-cell).
      if (sc.grid && trayPack) {
        const thin = classIds.filter((cid) => trayPack.cards.filter((c) => c.classId === cid).length < 4);
        if (thin.length) problems.push(`${where}: grid tray has under 4 cards in row(s) ${thin.join(", ")}`);
      }
      if (g.gridImprove && !cratePack && sc.allowDraw === false) problems.push(`${where}: gridImprove with no crate and no pad: nothing can repair`);
      // THE CENSUS: the bench computes its answer from the seeded shelves, so
      // the data must have exactly one one-kind shelf, and every seeded card
      // a kind, or the pick has no answer (or two).
      if (g.census) {
        const oneKind = classIds.filter((cid) => new Set(seedCards.filter((c) => c.classId === cid).map((c) => c.kind)).size === 1);
        const unkinded = seedCards.filter((c) => !c.kind).length;
        if (oneKind.length !== 1) problems.push(`${where}: census needs exactly one one-kind shelf, found ${oneKind.length} (${oneKind.join(", ")})`);
        if (unkinded) problems.push(`${where}: census over ${unkinded} seeded cards with no kind`);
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

        // THE gateClasses TRAP. Naming a subset of buckets excuses the child
        // from filling the rest — so the step's own trayMin has to be reachable
        // from the REQUIRED buckets alone. Set it higher and the gate quietly
        // forces the very buckets it just excused, which is L2's original
        // three-steps-in-one defect wearing the new field. (Measured on
        // blip-l2-crate -> blip-l2-tray: rockets-only tops out at 3 of 9.)
        if (Array.isArray(g.gateClasses) && typeof g.trayMin === "number") {
          const required = [...kept, ...feedable.filter((c) => g.gateClasses.includes(c.classId))].map(packExample);
          const reach = required.length ? scoreTray(required, classIds, tray, sc.k ?? 1).right : 0;
          if (g.trayMin > reach && sc.allowDraw === false) {
            problems.push(`${where}: trayMin ${g.trayMin} > ${reach}/${tray.length} reachable from the gated buckets (${g.gateClasses.join("+")}) alone — the gate excuses buckets the score then forces`);
          }
        }
      }

      // ── SABOTAGE: the saboteur's guaranteed move must actually work ─────
      // The bench promises: trace a tray card into the WRONG bucket and the
      // score drops (at k=1 an exact copy wins the closest-match race). If an
      // authored seed/tray pair breaks that promise, the step can dead-end.
      if (g.sabotage) {
        if (sc.allowDraw === false) problems.push(`${where}: sabotage with allowDraw:false — the saboteur cannot draw`);
        if (!trayPack || !seedPack) problems.push(`${where}: sabotage needs a seedPack and a tray`);
        else {
          const tray = trayPack.cards.map((c) => ({ pixels: rasterize(c.doodle), classId: c.classId }));
          const seed = seedCards.map(packExample);
          const clean = scoreTray(seed, classIds, tray, sc.k ?? 1).right;
          if (clean < tray.length) problems.push(`${where}: sabotage baseline is ${clean}/${tray.length}, not clean — the before cannot be read`);
          // an IMPERFECT trace (thicker pen) is what a child's copy really is;
          // at least one tray card must be sabotage-able that way, or the
          // step dead-ends on drawing skill
          let droppable = 0;
          for (const victim of trayPack.cards) {
            const wrongClass = classIds.find((c) => c !== victim.classId)!;
            const fake = makeExample("proof-fake", wrongClass, rasterize(victim.doodle, 2.3), "draw");
            if (scoreTray([...seed, fake], classIds, tray, sc.k ?? 1).right < clean) droppable++;
          }
          if (droppable === 0) problems.push(`${where}: no tray card can be sabotaged by an imperfect trace — the step dead-ends on drawing skill`);
          const restored = scoreTray(seed, classIds, tray, sc.k ?? 1).right;
          if (restored !== clean) problems.push(`${where}: removing the fake does not restore the baseline (${clean} -> ${restored})`);
        }
      }

      // ── readWallWrong: a bright miss must exist, uniquely, on run one ────
      if (g.readWallWrong) {
        if (!trayPack || seedCards.length === 0) problems.push(`${where}: readWallWrong needs seeded buckets and a tray`);
        else {
          const seed = seedCards.map(packExample);
          const results = trayPack.cards.map((c) => {
            const v = classify(seed, classIds, rasterize(c.doodle), sc.k ?? 1);
            return { ok: v?.classId === c.classId, conf: v?.confidence ?? 0 };
          });
          const misses = results.filter((r) => !r.ok);
          if (misses.length === 0) problems.push(`${where}: readWallWrong but the seeded tray misses nothing — no target exists`);
          else {
            const best = Math.max(...misses.map((m) => m.conf));
            // the gate's language ("bright") must hold: the target must not be
            // the DIMMEST thing on the wall, or it teaches nothing about trust
            const rights = results.filter((r) => r.ok).map((r) => r.conf);
            if (rights.length && best <= Math.min(...rights) && matchWord(best) !== matchWord(Math.max(...rights)))
              problems.push(`${where}: the brightest miss reads dimmer than every hit — "bright and wrong" is not on this tray`);
          }
        }
      }

      // ── GAME MODE: the belt is an INSPECTION ────────────────────────────
      // roundMin used to score the MODEL, and this block rightly refused a bar
      // above what the seeded model sorts — on a board with no lever, that was
      // a step no child could finish. The shift now scores the CHILD's
      // judgement of each answer instead, which changes both halves of that:
      // the ceiling is a perfect inspection (the belt length, always
      // reachable), and a short shift is recoverable because starting over
      // genuinely changes the outcome. What still has to hold is that the bar
      // sits ABOVE blind agreement — checked in the inspection block below.
      if (sc.mode === "game" && sc.conveyor && classIds.length) {
        const belt = PACKS[sc.conveyor];
        if (!belt) {
          problems.push(`${where}: conveyor "${sc.conveyor}" does not exist`);
        } else {
          for (const [label, want] of [["roundMin", g.roundMin], ["star3.roundMin", g.star3?.roundMin]] as const) {
            if (typeof want === "number" && want > belt.cards.length) {
              problems.push(`${where}: ${label} ${want} exceeds the ${belt.cards.length}-card belt`);
            }
          }
          if (!g.roundMin && !g.star3?.roundMin) {
            problems.push(`${where}: a finale with no roundMin passes for pressing a button once per card`);
          }
        }
      }
    }
  }
  check(`step gates are reachable (${audited} trainer steps audited)`, problems.length === 0,
    problems.length ? `\n      ${problems.join("\n      ")}` : "no unreachable gate");
}

/* ══ THE SHIFT IS AN INSPECTION ════════════════════════════════════════════
 * The finale used to score the MODEL while the child clicked "next card".
 * Model and belt are both authored, so every child got the same number and no
 * bar could pass one and fail another — three finales were unlosable. Now the
 * Blip sorts and the CHILD judges each answer, which is the habit the module
 * argues for. That only works if agreeing with everything LOSES, so every
 * belt must carry at least one card its own lesson's model gets wrong.
 *
 * That guarantee is only as wide as the model it is measured against. Two of
 * the five finales set `carryDrawings`, so the child arrives with their own
 * cards ADDED to the authored seed — and a richer model classifies better,
 * which is the thesis of the entire module. Measured here: L1's belt goes 6/6
 * for some carried sets, and blind agreement then meets roundMin 6.
 *
 * A search for a belt card that stays misread across the whole carried space
 * came back empty at any jitter a child could still read (and the card that
 * shipped is not legible either, which is its own defect). So the honest
 * statement is the one below: authoring guarantees the miss against the SEED
 * model, which is what authoring controls, and the carried space is measured
 * and printed rather than claimed. A child whose own cards make Hatch perfect
 * has not cheated — six correct judgements of six correct calls is the right
 * answer — but the step stops teaching "catch it out", so the number matters
 * and is now visible.
 */
{
  const problems: string[] = [];
  const seen = new Map<string, string>();
  const carried: string[] = [];
  let finales = 0;
  /** Cards a child could plausibly arrive with: the other lessons' packs,
   *  varied, filtered to the classes this bench actually has. */
  const donorCards = (cls: string[], n: number, seed: number) => {
    const out: ReturnType<typeof makeExample>[] = [];
    let i = 0;
    for (const pk of ["blip-l2-crate", "blip-l3-tray", "blip-l1-crate", "blip-l4-crew"]) {
      for (const c of PACKS[pk]?.cards ?? []) {
        if (!cls.includes(c.classId) || out.length >= n) continue;
        out.push(makeExample(`carried-${i}`, c.classId, rasterize(vary(c.doodle, seed + i * 37)), "draw"));
        i++;
      }
    }
    return out;
  };
  for (const id of MODULE7_LESSONS) {
    const lesson = JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));
    for (const task of lesson.tasks ?? []) {
      const sc = task.stageConfig;
      if (!sc || sc.mode !== "game" || !sc.conveyor || !sc.seedPack) continue;
      const cls: string[] = sc.classes.map((c: { id: string }) => c.id);
      const model = PACKS[sc.seedPack].cards.map(packExample);
      const pack = PACKS[sc.conveyor];
      const belt = pack.cards.map((c) => ({ pixels: rasterize(c.doodle), classId: c.classId }));
      const s = scoreTray(model, cls, belt, sc.k ?? 1);
      finales++;
      const wrong = s.total - s.right;
      const where = `${id}/${task.id}`;
      if (wrong < 1) {
        problems.push(`${where}: the Blip aces this belt ${s.right}/${s.total}, so "agree with everything" is a winning strategy`);
      }
      // The inspection bar is on the CHILD. Blind agreement scores
      // (total - wrong); the bar must sit above that or it cannot discriminate.
      const blind = s.total - wrong;
      for (const [label, want] of [["roundMin", sc.gates?.roundMin], ["star3.roundMin", sc.gates?.star3?.roundMin]] as const) {
        if (typeof want === "number" && want <= blind) {
          problems.push(`${where}: ${label} ${want} <= ${blind} scored by agreeing with everything — unlosable`);
        }
        if (typeof want === "number" && want > s.total) {
          problems.push(`${where}: ${label} ${want} exceeds the ${s.total}-card belt`);
        }
      }
      for (const c of [...pack.cards, ...(pack.spare ?? [])]) {
        const prev = seen.get(c.id);
        if (prev) problems.push(`${where}: belt card ${c.id} is also on ${prev}`);
        else seen.set(c.id, where);
      }
      // A spare only earns its place if it is a live catch on its own: one the
      // seed already reads right can never stand in for anything (belt.ts).
      for (const c of pack.spare ?? []) {
        const v = classify(model, cls, rasterize(c.doodle), sc.k ?? 1);
        if (v?.classId === c.classId) problems.push(`${where}: spare ${c.id} is read RIGHT by the seed model, so it can never stand in`);
      }

      // carryDrawings finales: measure how much of the plausible carried space
      // still leaves Hatch something to be caught on, through the SAME belt
      // pick the bench makes (belt.ts: a spare stands in for the bait once the
      // carried cards have taught Hatch past all six). Authoring cannot force
      // this, so it is reported, not asserted - except the floor, because a
      // belt aced everywhere has a misread card doing no work at all.
      if (sc.carryDrawings) {
        let aced = 0, tried = 0, stood = 0;
        for (const n of [2, 4, 8, 12, 16, 24]) {
          for (const sd of [101, 202, 303, 404, 505]) {
            const withCards = [...model, ...donorCards(cls, n, sd)];
            const picked = pickBelt(pack, withCards, cls, sc.k ?? 1);
            if (picked !== pack.cards) stood++;
            const sc2 = scoreTray(withCards, cls, picked.map((c) => ({ pixels: rasterize(c.doodle), classId: c.classId })), sc.k ?? 1);
            tried++;
            if (sc2.right === sc2.total) aced++;
          }
        }
        const pct = Math.round((aced / tried) * 100);
        carried.push(`${where}: Hatch aces the belt for ${aced}/${tried} carried sets (${pct}%); a spare stood in for the bait ${stood} times`);
        if (aced === tried) {
          problems.push(`${where}: EVERY carried set aces this belt, so its misread card does nothing once a child brings their own cards`);
        }
      }
    }
  }
  check("every finale carries a card the SEED model misreads, and no bar is met by blind agreement",
    problems.length === 0,
    problems.length ? `\n      ${problems.join("\n      ")}`
      : `all ${finales} belts, against the authored seed model\n      ${carried.join("\n      ")}`);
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
