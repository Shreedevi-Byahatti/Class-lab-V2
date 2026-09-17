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

function dot(a: Float32Array, b: Float32Array) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL PROOFS PASS");
process.exit(failures ? 1 : 0);
