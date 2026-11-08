/** Paid Lesson 1 (doodle-l1-name-check): every input a slide or puzzle states
 *  a result for is proven HERE on the real prepared model (engine.classify,
 *  k = 1, doodle-l1-teacher). If a pack or the engine changes, the copy and
 *  diagrams that quote these results must change with them. */
import { test } from "node:test";
import assert from "node:assert/strict";
import lesson from "../../data/projects/doodle-l1-name-check.json" with { type: "json" };
import { RECORD_MAX_CHARS, toRecord } from "./records";
import { existsSync, readFileSync } from "node:fs";
import type { L1Evidence } from "./l1Puzzles";
import { cornersOf, intentFeedback, judgmentFeedback, pairFeedback, pickRecap, snapClue, snapLine } from "./l1Puzzles";
import { L1_FIND_GOAL, L1_FIND_OFFER, L1_FIXTURES, L1_INSPECT_OFFER, L1_MODEL_VERSION, cardLabel, cardNumber, clueContradicts, evidenceId, fixtureCard, fixtureDoodle, pairCheck, runPrepared, sameResult, noteLine, type L1Run } from "./l1Puzzles";
import { compact } from "./l1Puzzles";
import { getPack } from "../trainer/packs";
import type { Stroke } from "../trainer/raster";

const run = (ref: string) => { const r = runPrepared({ ref }, `t:${ref}`, 1); assert.ok(r, ref); return r as L1Run; };

test("each fixture's actual name and matched card (the slides quote these)", () => {
  const expected: Record<string, [string, string]> = {
    [L1_FIXTURES.learnTriangle]: ["triangle", "l1teach-triangle-2"],
    [L1_FIXTURES.inspectTriangle]: ["triangle", "l1teach-triangle-1"],
    [L1_FIXTURES.inspectCircle]: ["circle", "l1teach-circle-1"],
    [L1_FIXTURES.findTriangle]: ["triangle", "l1teach-triangle-1"],
    [L1_FIXTURES.findRounded]: ["circle", "l1teach-circle-2"],
    [L1_FIXTURES.herDrawing]: ["circle", "l1teach-circle-2"],
    [L1_FIXTURES.debugCircle]: ["circle", "l1teach-circle-3"],
  };
  for (const [ref, [name, card]] of Object.entries(expected)) {
    const r = run(ref);
    assert.deepEqual([r.returned, r.matchedCardId], [name, card], ref);
    assert.equal(r.inputSource, "fixture");
    assert.equal(r.modelVersion, L1_MODEL_VERSION);
  }
  assert.equal(cardLabel("l1teach-triangle-2"), "Triangle card 2");
  // the live doodle-l1-match diagram numbers cards 1-6 in pack order (liveMatch.test.ts pins the tray)
  assert.equal(cardNumber(run(L1_FIXTURES.learnTriangle).matchedCardId), 5);
});

test("Learn 5's worked triangle cannot spoil Puzzle B: a different drawing AND a different matched card", () => {
  for (const ref of L1_INSPECT_OFFER) assert.notEqual(L1_FIXTURES.learnTriangle, ref);
  assert.notEqual(run(L1_FIXTURES.learnTriangle).matchedCardId, run(L1_FIXTURES.inspectTriangle).matchedCardId);
});

test("Puzzle C: the goal is reachable, and at least one choice honestly is not", () => {
  // one drawing really gets the goal name, and one a person might expect to does not:
  // the child meets both by choosing, nothing on screen is scripted
  const got = L1_FIND_OFFER.map((r) => run(r).returned);
  assert.ok(got.includes(L1_FIND_GOAL));
  assert.equal(run(L1_FIXTURES.findRounded).returned, "circle");
  assert.equal(fixtureCard(L1_FIXTURES.findRounded)?.tag, "rounded corners");
});

test("B, C, Debug and Learn never share an input, and Debug spends no later lesson's discovery", () => {
  const used = [...L1_INSPECT_OFFER, ...L1_FIND_OFFER, L1_FIXTURES.debugCircle, L1_FIXTURES.learnTriangle];
  assert.equal(new Set(used).size, used.length);
  // Lesson 3 (size / colouring / gap guests) and Lesson 4 (turned triangles) own these
  const laterTags = new Set<string>();
  for (const later of ["doodle-l4-tricks", "doodle-l3-guest-tiny", "doodle-l3-guest-coloured", "doodle-l3-guest-gap"]) {
    const pack = getPack(later);
    assert.ok(pack, `${later} exists, so this check is not vacuous`);
    for (const c of pack!.cards) { assert.notEqual(c.id, L1_FIXTURES.debugCircle.split("/")[1], later); if (c.tag) laterTags.add(c.tag); }
  }
  assert.ok(!laterTags.has(fixtureCard(L1_FIXTURES.debugCircle)!.tag!), "Debug's difference is not a Lesson 3/4 discovery");
  assert.equal(fixtureCard(L1_FIXTURES.debugCircle)?.tag, "lumpy circle");
});

test("Debug: the same stored input reruns to the same name and card", () => {
  const a = runPrepared({ ref: L1_FIXTURES.debugCircle }, "a", 1)!, b = runPrepared({ ref: L1_FIXTURES.debugCircle }, "b", 2)!;
  assert.ok(sameResult(a, b));
});

test("a run carries no confidence or closeness: nothing to show a child", () => {
  const keys = Object.keys(run(L1_FIXTURES.herDrawing));
  for (const banned of ["confidence", "nearestSim", "sim", "match", "shares", "closeness"]) assert.ok(!keys.includes(banned), banned);
});

test("her drawing is ONE asset, the lesson's thread: Studio A's third picture, Learn 5, the sign (opening 9 Nov)", () => {
  assert.equal(L1_FIXTURES.namer.length, 3);
  for (const ref of L1_FIXTURES.namer) assert.ok(fixtureCard(ref), ref);
  assert.equal(L1_FIXTURES.namer[2], L1_FIXTURES.herDrawing);
  // C compares two triangles; her drawing is saved for the sign
  assert.ok(!(L1_FIND_OFFER as readonly string[]).includes(L1_FIXTURES.herDrawing));
  const task = (id: string) => JSON.stringify(lesson.tasks.find((t) => t.id === id));
  // the Intro tells no AI answer: the child finds her drawing's answer by running it in Studio A
  assert.doesNotMatch(task("welcome-to-the-booth"), /doodle-l1-intro-guess|doodle-l1-match|picture AI says/);
  assert.equal((lesson.tasks.find((t) => t.id === "be-the-namer") as { stageConfig?: { l1Puzzle?: string } }).stageConfig?.l1Puzzle, "namer");
  assert.match(task("follow-a-guess"), /l1n-her-vs-card/);
  assert.equal((lesson.tasks.find((t) => t.id === "same-name-different-look") as { stageConfig?: { l1Puzzle?: string } }).stageConfig?.l1Puzzle, "sign");
  // the round drawing is Learn's "your turn" only: never in the Intro, never presented as hers
  assert.deepEqual(lesson.tasks.filter((t) => JSON.stringify(t).includes("l1n-intro-circle")).map((t) => t.id), ["picture-name-clue"]);
  assert.doesNotMatch(task("picture-name-clue"), /l1n-her-drawing|her drawing/i);
  assert.equal(fixtureCard(L1_FIXTURES.herDrawing)?.classId, "unsure");
  // like the art: wider than tall, no corners
  const pts = fixtureDoodle(L1_FIXTURES.herDrawing)!.flat();
  const w = Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0])), h = Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]));
  assert.ok(w > h * 1.2, `${w} x ${h}`);
  assert.equal(cornersOf(fixtureDoodle(L1_FIXTURES.herDrawing)!).length, 0);
});

test("clue/name contradiction is detected, never corrected", () => {
  assert.ok(clueContradicts("circle", { kind: "corner", x: 0.5, y: 0.2 }));
  assert.ok(clueContradicts("triangle", { kind: "edge", x: 0.5, y: 0.2 }));
  assert.ok(!clueContradicts("unsure", { kind: "corner", x: 0.5, y: 0.2 }));
  assert.ok(!clueContradicts("circle", null));
});

test("clue marks (review R1): triangles have 3 corners, the round drawings none; a corner on a straight side is never saved as a corner", () => {
  const triangles = [L1_FIXTURES.namer[1], L1_FIXTURES.inspectTriangle, L1_FIXTURES.findTriangle, L1_FIXTURES.learnTriangle];
  for (const ref of triangles) assert.equal(cornersOf(fixtureDoodle(ref)!).length, 3, ref);
  for (const ref of [L1_FIXTURES.namer[0], L1_FIXTURES.inspectCircle, L1_FIXTURES.debugCircle, L1_FIXTURES.herDrawing, L1_FIXTURES.findRounded]) assert.equal(cornersOf(fixtureDoodle(ref)!).length, 0, ref);
  const tri = fixtureDoodle(L1_FIXTURES.namer[1])!;
  const [a, b] = cornersOf(tri);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const side = snapClue(tri, "corner", mid[0], mid[1]);
  assert.ok(side.ok && !side.onFeature && side.part === "straight");
  assert.match(snapLine("corner", side), /straight side/);
  const near = snapClue(tri, "corner", a[0] + 0.06, a[1] + 0.05);
  assert.ok(near.ok && near.onFeature && Math.hypot(near.clue.x - a[0], near.clue.y - a[1]) < 0.01, "snaps to the corner itself");
  const roundOnTri = snapClue(tri, "edge", mid[0], mid[1]);
  assert.ok(roundOnTri.ok && !roundOnTri.onFeature);
  // the empty middle of a drawing is not a mark on the line (design-lab P0-3)
  for (const ref of [L1_FIXTURES.namer[0], L1_FIXTURES.namer[1], L1_FIXTURES.herDrawing]) {
    const r = snapClue(fixtureDoodle(ref)!, "edge", 0.5, 0.5);
    assert.ok(!r.ok, ref);
    assert.equal(snapLine("edge", r), "Tap on the line of the drawing.");
  }
  // a round-edge mark is accepted anywhere on a wobbly hand-drawn circle
  const circ = fixtureDoodle(L1_FIXTURES.namer[0])!;
  for (const [x, y] of circ[0]) { const r = snapClue(circ, "edge", x, y); assert.ok(r.ok && r.onFeature, `${x},${y}`); }
});

const square = (cx: number, cy: number, s: number): Stroke[] => [[[cx - s, cy - s], [cx + s, cy - s], [cx + s, cy + s], [cx - s, cy + s], [cx - s, cy - s]]];
test("Puzzle D pair rule: must move, must keep at least half the size", () => {
  assert.equal(pairCheck(square(0.5, 0.5, 0.3), square(0.5, 0.5, 0.3)).ok, false);
  const tiny = pairCheck(square(0.3, 0.3, 0.3), square(0.7, 0.7, 0.1));
  assert.ok(!tiny.ok && tiny.reason === "too-small");
  const good = pairCheck(square(0.35, 0.35, 0.25), square(0.65, 0.6, 0.18));
  assert.ok(good.ok, JSON.stringify(good));
  assert.equal(pairCheck([], square(0.5, 0.5, 0.3)).ok, false);
});

test("a child drawing runs on the real model and carries its packed pixels", () => {
  const r = runPrepared({ childId: "pair-1", strokes: square(0.5, 0.5, 0.3) }, "c", 3);
  assert.ok(r && r.inputSource === "child" && r.inputB64?.length === 1368);
  assert.equal(runPrepared({ childId: "x", strokes: [] }, "d", 4), null);
});

test("evidence ids are stable per action; teacher lines state only facts, in the child's card numbers", () => {
  assert.equal(evidenceId("puzzle-b", "inspect"), evidenceId("puzzle-b", "inspect"));
  const r = run(L1_FIXTURES.inspectTriangle);
  const line = noteLine({ kind: "inspect", id: "x", at: 1, taskId: "t", lessonVersion: "v", offeredIds: [...L1_INSPECT_OFFER], predictedName: "triangle", run: r, judgment: "fits", clue: { kind: "corner", x: 0.4, y: 0.2 } });
  assert.match(line, /Chose the visitor's triangle/);
  assert.match(line, /AI said Triangle \(matched card 4\)/); // the board shows "Card 4"; the teacher reads the same number
  assert.doesNotMatch(line, /%|confiden|close/i);
  const find = noteLine({ kind: "compare", id: "y", at: 1, taskId: "t", lessonVersion: "v", goal: "triangle", offeredIds: [...L1_FIND_OFFER], tries: [{ inputId: L1_FIXTURES.findRounded, run: run(L1_FIXTURES.findRounded), judgment: "unsure", revisedFrom: null }, { inputId: L1_FIXTURES.findTriangle, run: run(L1_FIXTURES.findTriangle), judgment: "fits", revisedFrom: null }], found: true });
  assert.match(find, /1\) the rounded-corner triangle: AI said Circle \(matched card 2\), not sure; 2\) the pointy triangle: AI said Triangle \(matched card 4\), name fits/);
});

test("the lesson's words quote the engine's real results (copy cannot drift from the model)", () => {
  const text = (id: string) => JSON.stringify(lesson.tasks.find((t) => t.id === id));
  const n = (ref: string) => cardNumber(run(ref).matchedCardId);
  // the child-facing reveal names the card and the name; the live diagram marks the same card
  // Learn 2's two reveals name the card the live diagram marks, then its name
  assert.match(text("picture-name-clue"), new RegExp(`Card ${n(L1_FIXTURES.learnTriangle)} looks the most like it\\. Card ${n(L1_FIXTURES.learnTriangle)} is named Triangle\\. So the picture AI says Triangle\\.`));
  assert.equal(run("doodle-l1-name-check/l1n-intro-circle").returned, "circle");
  assert.match(text("picture-name-clue"), new RegExp(`Card ${n("doodle-l1-name-check/l1n-intro-circle")}\\. Its name is Circle\\. So the picture AI says Circle\\.`));
  assert.match(text("same-name-different-look"), new RegExp(`her drawing gets Circle from card ${n(L1_FIXTURES.herDrawing)}`));
  // teacher notes use the child's 1-6 numbering, the same as the board and the live diagram
  const [nc, nt, nh] = L1_FIXTURES.namer.map(n);
  assert.match(text("be-the-namer"), new RegExp(`the circle gets Circle from card ${nc}; the triangle gets Triangle from card ${nt}; her drawing gets Circle from card ${nh}`));
  assert.match(text("compare-two-guesses"), new RegExp(`pointy triangle gets Triangle from card ${n(L1_FIXTURES.findTriangle)}\\. The triangle with rounded-off corners gets Circle from card ${n(L1_FIXTURES.findRounded)}`));
  assert.match(text("fix-the-checker"), new RegExp(`Circle, from card ${n(L1_FIXTURES.debugCircle)}, a Circle card`));
});

test("every reveal replaces its pre-reveal instruction (rubric 22: no instruction left under an answer)", () => {
  const reveals = lesson.tasks.flatMap((t) => t.theory.beats).map((b) => (b as { explainer?: { reveal?: { text?: string; replacesText?: boolean } } }).explainer?.reveal).filter(Boolean);
  assert.ok(reveals.length >= 3);
  for (const r of reveals) assert.ok(r!.text && r!.replacesText === true, JSON.stringify(r));
});

test("cards are shown by name only: the numbered card row never appears; numbers come only from a live match", () => {
  const all = JSON.stringify(lesson);
  assert.match(all, /"diagram":"doodle-l1-cards:names"/);
  assert.doesNotMatch(all, /"diagram":"doodle-l1-cards"/);
});

test("the child predicts a KIND of card, never an exact card (manuscript 19: the closest cards are nearly a tie)", () => {
  const learn = lesson.tasks.find((t) => t.id === "picture-name-clue")!.theory.beats as { explainer?: { text?: string; diagram?: string; reveal?: { label?: string } } }[];
  const matches = learn.filter((b) => b.explainer?.diagram?.startsWith("doodle-l1-match:"));
  assert.equal(matches.length, 2);
  for (const b of matches) {
    assert.match(b.explainer!.text!, /a Circle card or a Triangle card\?/);
    assert.doesNotMatch(b.explainer!.text!, /Which card\b|Point to (?:the|one) card|card number/i);
    // Learn shows; only Studio runs the picture AI
    assert.equal(b.explainer!.reveal?.label, "Show the card");
  }
  for (const t of lesson.tasks.filter((t) => t.stepType === "teach")) assert.doesNotMatch(JSON.stringify(t), /"label":"Run/, t.id);
});

test("story beats use production's full-bleed treatment: art with a one-line bottom caption, never text above boxed art", () => {
  const intro = lesson.tasks[0].theory.beats as { type?: string; image?: string; caption?: string; activityLayout?: boolean; explainer?: unknown }[];
  assert.equal(intro.length, 3);
  const close = (lesson.tasks.at(-1)!.theory.beats as typeof intro).at(-1)!;
  for (const b of [...intro, close]) {
    assert.equal(b.type, "story");
    assert.equal(b.activityLayout, true);
    assert.match(b.image!, /^\/tiny\/doodle\/beats\/.+\.jpg$/);
    assert.equal(b.explainer, undefined);
    // one line in the bottom band at 1194 and 1440 (G6-8 measures the overlap on render)
    assert.ok(b.caption && b.caption.length <= 44, `${b.caption} (${b.caption?.length})`);
  }
});

test("story art: only the booth scene and the reviewed same-cast scenes; rejected and held scenes never return (shot plan 15, review 16)", () => {
  const all = JSON.stringify(lesson);
  const scenes = new Set([...all.matchAll(/\/tiny\/doodle\/beats\/([a-z0-9-]+)\.(?:jpg|webp)/g)].map((m) => m[1]));
  assert.deepEqual([...scenes].sort(), ["l1-guest-arrives", "l1-guest-beside-cards", "l1-her-turn-single-child", "l1-the-invitation"]);
  const { id: _stableSavedId, ...unpluggedStep } = lesson.tasks.find((t) => t.id === "paper-partners")!;
  const unplugged = JSON.stringify(unpluggedStep);
  assert.match(unplugged, /l1n-video-call-draw/);
  // one teacher and one child: the jobs switch between them; never a peer or a paper swap
  assert.doesNotMatch(unplugged, /swap|partner|classmate|friend/i);
  assert.match(unplugged, /your teacher/i);
  // the boy in l1-expo-recap is a second child: not in this one-child lesson
  assert.ok(!all.includes("l1-expo-recap") && !all.includes("l1-paper-swap"));
  for (const banned of ["l1-paper-partners", "l1-which-card", "l1-three-new-drawings", "l1-studio-begun", "l1-try-your-own-drawing", "l1-guess-goes-wrong", "l1-share-check", "l1-meet-the-picture-learner"]) assert.ok(!all.includes(banned), banned);
  // every story picture ships its .webp twin: the slide loads the webp and shows "Picture missing"
  // without it (the 7 Nov walk caught l1-her-turn-single-child; doodle-art-check reads only beat.image)
  for (const s of scenes) for (const ext of ["jpg", "webp"]) assert.ok(existsSync(new URL(`../../../public/tiny/doodle/beats/${s}.${ext}`, import.meta.url)), `${s}.${ext}`);
  // story art never sits on a quiz or a Studio puzzle's own board: puzzles show real drawings only
  for (const t of lesson.tasks.filter((t) => t.stepType === "checkpoint")) assert.ok(!JSON.stringify(t).includes("/beats/"), t.id);
});

test("every evidence kind the puzzles build passes the host's record envelope (lib/doodle/records toRecord)", () => {
  const b = (kind: string, slot = "0") => ({ id: evidenceId("t", kind as never, slot), at: 1, taskId: "t", lessonVersion: "v" });
  const d = run(L1_FIXTURES.debugCircle);
  const child = runPrepared({ childId: "c", strokes: square(0.5, 0.5, 0.3) }, "c1", 2)!;
  const all: L1Evidence[] = [
    { ...b("namer", "l1n-namer-circle"), kind: "namer", pictureId: L1_FIXTURES.namer[0], name: "circle", clue: { kind: "edge", x: 0.5, y: 0.1 }, snapped: true, onFeature: true, contradiction: false, revisions: 1, revisedFrom: "triangle" },
    { ...b("inspect"), kind: "inspect", offeredIds: [...L1_INSPECT_OFFER], predictedName: "unsure", run: run(L1_FIXTURES.inspectTriangle), judgment: "fits", clue: { kind: "corner", x: 0.5, y: 0.2 } },
    { ...b("compare"), kind: "compare", goal: "triangle", offeredIds: [...L1_FIND_OFFER], tries: L1_FIND_OFFER.map((r) => ({ inputId: r, run: run(r), judgment: "unsure" as const, revisedFrom: "fits" as const })), found: true },
    { ...b("debug"), kind: "debug", fixtureId: L1_FIXTURES.debugCircle, seededTick: "doesnt-fit", correctedTick: "fits", clue: null, onFeature: false, run: d, rerun: d, sameResult: true },
    { ...b("pair"), kind: "pair", intent: "circle", clue: { kind: "edge", x: 0.4, y: 0.2 }, onFeature: true, prediction: "same", runs: [child, child], sizeRatio: 0.8, moved: 0.3, observed: "same", judgments: ["fits", "fits"], drawings: [square(0.3, 0.3, 0.2), square(0.7, 0.7, 0.15)] },
  ];
  for (const e of all) {
    const rec = toRecord("t", e);
    assert.ok(!("error" in rec), `${e.kind}: ${JSON.stringify(rec)}`);
    assert.ok(e.id.length <= 128 && e.kind.length <= 32);
  }
  assert.deepEqual(all.map((e) => e.kind), ["namer", "inspect", "compare", "debug", "pair"]);
});

test("a Puzzle D record stays under the host's size cap even for a scribbly child (≤12 strokes × ≤48 points after compact)", () => {
  // a worst case: 20 long, wobbly strokes of 400 points each
  const messy: Stroke[] = Array.from({ length: 20 }, (_, s) => Array.from({ length: 400 }, (_, i) => [0.123456 + 0.7 * Math.abs(Math.sin(i / 37 + s)), 0.654321 * Math.abs(Math.cos(i / 23 - s))] as [number, number]));
  const kept = compact(messy);
  assert.ok(kept.length <= 12 && kept.every((st) => st.length <= 48));
  const child = runPrepared({ childId: "m", strokes: messy }, "m1", 2)!;
  const e = { id: evidenceId("t", "pair"), at: 1, taskId: "t", lessonVersion: "doodle-l1-name-check-2026-11", kind: "pair", intent: "circle", clue: { kind: "edge", x: 0.4, y: 0.2 }, onFeature: true, prediction: "different", runs: [child, child], sizeRatio: 0.8, moved: 0.3, observed: "same", judgments: ["fits", "unsure"], drawings: [kept, kept], revisedFrom: ["doesnt-fit", null] };
  const size = JSON.stringify(toRecord("t", e)).length;
  assert.ok(size < RECORD_MAX_CHARS, `${size} chars`);
  assert.ok(!("error" in toRecord("t", e)));
});

test("judgment feedback: a mistaken CHECK gets a look-again hint; a truly between drawing has no right check", () => {
  const tri = run(L1_FIXTURES.inspectTriangle), circ = run(L1_FIXTURES.inspectCircle);
  assert.equal(judgmentFeedback(L1_FIXTURES.inspectTriangle, tri, "fits").ok, true);
  assert.equal(judgmentFeedback(L1_FIXTURES.inspectTriangle, tri, "doesnt-fit").ok, false);
  assert.match(judgmentFeedback(L1_FIXTURES.inspectTriangle, tri, "doesnt-fit").text, /three corners/);
  assert.equal(judgmentFeedback(L1_FIXTURES.inspectTriangle, tri, "unsure").ok, false);
  assert.equal(judgmentFeedback(L1_FIXTURES.inspectCircle, circ, "unsure").ok, false);
  assert.doesNotMatch(judgmentFeedback(L1_FIXTURES.inspectTriangle, tri, "doesnt-fit").text, /wrong|incorrect|%/i);
  for (const ref of [L1_FIXTURES.herDrawing, L1_FIXTURES.findRounded]) for (const j of ["fits", "doesnt-fit", "unsure"] as const) {
    const f = judgmentFeedback(ref, run(ref), j);
    assert.ok(f.ok && f.neutral, `${ref} ${j}`);
    assert.match(f.text, /People can disagree/);
  }
});

test("Puzzle D feedback on the child's OWN drawing never grades the check: intent + AI answer is not evidence the name fits the strokes", () => {
  const circ = run(L1_FIXTURES.inspectCircle), tri = run(L1_FIXTURES.inspectTriangle);
  for (const intent of ["circle", "triangle"] as const) for (const j of ["fits", "doesnt-fit", "unsure"] as const) {
    const f = intentFeedback(intent, circ, j);
    assert.equal(f.neutral, true);
    assert.doesNotMatch(f.text, /\bYes\b|\bright\b|\bwrong\b|correct|Fair/i, `${intent}/${j}`);
    assert.match(f.text, new RegExp(`You meant ${intent === "circle" ? "Circle" : "Triangle"}\\. The picture AI said Circle\\.`));
    assert.match(f.text, /clue/); // it always sends the child back to a visible clue
  }
  for (const pair of [[circ, circ], [circ, tri]] as [L1Run, L1Run][]) {
    const f = pairFeedback("circle", pair);
    assert.equal(f.neutral, true);
    assert.doesNotMatch(f.text, /\bYes\b|\bright\b|\bwrong\b|correct|Fair/i);
    assert.match(f.text, pair[1] === tri ? /said Circle, then Triangle/ : /said Circle for both/);
  }
});

test("recap shows one ACTUAL saved result: the child's own drawing first, an honest null when nothing is saved", () => {
  assert.equal(pickRecap([]), null);
  assert.equal(pickRecap([{ nope: 1 }, null, "x"]), null);
  const b = { kind: "inspect", id: "b", at: 1, taskId: "t", lessonVersion: "v", offeredIds: [], predictedName: "circle", run: run(L1_FIXTURES.inspectTriangle), judgment: "fits", clue: null };
  assert.equal(pickRecap([b])?.kind, "inspect");
  assert.equal(pickRecap([b])?.run.matchedCardId, "l1teach-triangle-1"); // the stored card, never recomputed
  const child = runPrepared({ childId: "c", strokes: square(0.5, 0.5, 0.3) }, "c1", 2)!;
  const d = { kind: "pair", id: "d", at: 2, taskId: "t", lessonVersion: "v", intent: "circle", clue: null, prediction: "same", runs: [child, child], sizeRatio: 1, moved: 0.3, observed: "same", judgments: ["doesnt-fit", "fits"], drawings: [square(0.4, 0.4, 0.2), square(0.6, 0.6, 0.2)] };
  const p = pickRecap([b, d])!;
  assert.equal(p.kind, "pair");
  assert.equal(p.judgment, "doesnt-fit"); // the child's real check is shown, even when it is not the "nice" one
  assert.ok("strokes" in p.drawing);
  // C alone: the try that found the goal, with that try's own drawing and check
  const c = { kind: "compare", id: "c", at: 3, taskId: "t", lessonVersion: "v", goal: "triangle", offeredIds: [], tries: [{ inputId: L1_FIXTURES.herDrawing, run: run(L1_FIXTURES.herDrawing), judgment: "unsure", revisedFrom: null }, { inputId: L1_FIXTURES.findTriangle, run: run(L1_FIXTURES.findTriangle), judgment: "fits", revisedFrom: null }], found: true };
  const pc = pickRecap([c])!;
  assert.deepEqual([pc.kind, "ref" in pc.drawing && pc.drawing.ref, pc.judgment], ["compare", L1_FIXTURES.findTriangle, "fits"]);
  // an old-shape C item (before Find the Triangle) is ignored, never half-read
  assert.equal(pickRecap([{ kind: "compare", id: "old", at: 1, runs: [], judgments: [], moreAlike: "same" }]), null);
});

test("no quiz picture prints its own answer (the child must apply the idea, not read a label)", () => {
  // the words that would give each item away, by a unique piece of its question
  const GIVEAWAY: Record<string, string[]> = {
    "Which part is the name": ["name", "picture", "word"],
    "What is the drawing on the right": ["new", "prepared", "drawing"],
    "Who checks if it fits": ["person", "checks"],
    "How does the picture AI choose a name": ["matched", "alike", "most", "card "],
    "Which one is a person's rule": ["rule", "person", "count", "corners", "compare"],
    "The drawing is lumpy but has no corners": ["fits", "round edge", "no corners", "person"],
    // the cards' own names are the situation, not the answer; the reason is
    "What name can it give a star": ["star", "only", "cannot", "can't", "borrow"],
    "What do you do": ["look", "check"],
  };
  const svgText = (path: string) => [...readFileSync(new URL(`../../../public${path}`, import.meta.url), "utf8").matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1].toLowerCase()).join(" | ");
  const items = lesson.tasks.filter((t) => t.stepType === "checkpoint").flatMap((t) => t.theory.beats.filter((b) => b.type === "question")) as { caption: string; image?: string; options: unknown[] }[];
  assert.equal(items.length, 8);
  for (const q of items) {
    const key = Object.keys(GIVEAWAY).find((k) => q.caption.includes(k));
    assert.ok(key, `declare the give-away words for: ${q.caption}`);
    assert.ok(q.image, `every quiz item has its own picture: ${q.caption}`);
    // a 2-option item reveals the key on the first miss (ConceptBeats tries rule): Grade 1 items keep 3
    assert.ok(q.options.length >= 3, `3+ options: ${q.caption}`);
    // Grade 1 route (N1): a tap selects, Check submits, so a slipped finger is not the scored try
    assert.equal((q as { submit?: string }).submit, "confirm", q.caption);
    const words = svgText(q.image!);
    for (const w of GIVEAWAY[key!]) assert.ok(!words.includes(w), `"${q.caption}" picture prints "${w}": ${words}`);
  }
  // one picture per item: no recycled teaching slide standing in for a question
  assert.equal(new Set(items.map((q) => q.image)).size, items.length);
});

test("lesson shape: 11 tasks, intro first, native quizzes of 3 and 5, four distinct puzzle surfaces, 48 minutes", () => {
  assert.equal(lesson.tasks.length, 11);
  assert.equal(lesson.tasks[0].stepType, "intro");
  // stable saved ids, in order (progress is keyed on them; Step 9 keeps its id for the sign;
  // inspect-one-guess was cut on 9 November, its run-and-check moved into be-the-namer)
  assert.deepEqual(lesson.tasks.map((t) => t.id), ["welcome-to-the-booth", "picture-name-clue", "paper-partners", "be-the-namer", "follow-a-guess", "compare-two-guesses", "first-checkpoint", "fix-the-checker", "same-name-different-look", "final-checkpoint", "expo-bridge"]);
  const quizzes = lesson.tasks.filter((t) => t.stepType === "checkpoint").map((t) => t.theory.beats.filter((b) => b.type === "question").length);
  assert.deepEqual(quizzes, [3, 5]);
  const puzzles = lesson.tasks.map((t) => (t as { stageConfig?: { l1Puzzle?: string } }).stageConfig?.l1Puzzle).filter(Boolean);
  assert.deepEqual(puzzles, ["namer", "compare", "debug", "sign"]);
  // two worked Learn steps, each before the puzzles it feeds; Concy never names a model result
  assert.deepEqual(lesson.tasks.filter((t) => t.stepType === "teach").map((t) => t.id), ["picture-name-clue", "follow-a-guess"]);
  assert.doesNotMatch(JSON.stringify(lesson), /Concy's AI|Concy says (?:Circle|Triangle)/);
  assert.equal(lesson.tasks.reduce((n, t) => n + t.estimatedMinutes, 0), 48);
  assert.equal(lesson.status, "published");
});
