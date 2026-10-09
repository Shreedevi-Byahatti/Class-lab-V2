/** The human-check gate, headless: `node --import tsx --test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { GATE_INITIAL, reduceGate, type GateState } from "./checkGate";
import { applyWorldEvent, WORLD_INITIAL } from "../blockly/stages/worlds";

const listening: GateState = { ...GATE_INITIAL, listening: true };
const guessed = (s: GateState = listening) => reduceGate(s, { type: "guessed", id: "g1", label: "circle" }).state;

test("Neither emits nothing, records the judgment, and leaves the world alone", () => {
  const r = reduceGate(guessed(), { type: "neither" });
  assert.equal(r.emit, null);
  assert.equal(r.judgment?.outcome, "neither");
  const w = applyWorldEvent({ ...WORLD_INITIAL, world: "ocean", opened: true }, { kind: "reset" });
  // the stage only changes on an emitted event; Neither never produces one
  assert.equal(w.world, null, "reset is the only path that clears; a Neither is not fed to the world at all");
});

test("Use this guess emits exactly once; a second confirm is refused", () => {
  const first = reduceGate(guessed(), { type: "confirm-use" });
  assert.deepEqual(first.emit, { label: "circle", source: "model" });
  assert.equal(first.judgment?.outcome, "matches");
  const second = reduceGate(first.state, { type: "confirm-use" });
  assert.equal(second.emit, null);
  assert.equal(second.blocked, "already-used");
});

test("Not what I drew emits the PERSON's label, records the machine's", () => {
  const r = reduceGate(guessed(), { type: "confirm-relabel", label: "triangle" });
  assert.deepEqual(r.emit, { label: "triangle", source: "human" });
  assert.equal(r.judgment?.returned, "circle");
  assert.equal(r.judgment?.corrected, "triangle");
});

test("a new stroke clears a stale guess; confirming with no guess is refused", () => {
  const s = reduceGate(guessed(), { type: "strokes-changed" }).state;
  assert.equal(s.guess, null);
  const r = reduceGate(s, { type: "confirm-use" });
  assert.equal(r.emit, null);
  assert.equal(r.blocked, "no-guess");
});

test("nothing emits while the program is not listening — but the judgment is still recorded", () => {
  const r = reduceGate(guessed(GATE_INITIAL), { type: "confirm-use" });
  assert.equal(r.emit, null);
  assert.equal(r.blocked, "not-listening");
  assert.equal(r.judgment?.outcome, "matches");
});

test("busy blocks emission (no double-triggered actions)", () => {
  const s = reduceGate(guessed(), { type: "busy", on: true }).state;
  const r = reduceGate(s, { type: "confirm-use" });
  assert.equal(r.emit, null);
  assert.equal(r.blocked, "busy");
});

test("Check my code emits a labelled test event with NO model and NO judgment", () => {
  const r = reduceGate(listening, { type: "codecheck", label: "triangle" });
  assert.deepEqual(r.emit, { label: "triangle", source: "codecheck" });
  assert.equal(r.judgment, null);
});

test("world reducer: both stacks trace; a mismatched action is a note, not a crash", () => {
  // fixture program: circle → Ocean/fish swim ; triangle → Space/rocket launch
  const run = (label: string, world: string, action: string) => {
    let w = { ...WORLD_INITIAL };
    w = applyWorldEvent(w, { kind: "event", label, source: "codecheck" });
    w = applyWorldEvent(w, { kind: "open", world });
    w = applyWorldEvent(w, { kind: "play", action });
    return w;
  };
  const a = run("circle", "ocean", "fish-swim");
  assert.deepEqual(a.trace, ["🧪 code check: circle", "🌍 world: Ocean", "🎬 fish swim"]);
  assert.equal(a.opened && a.played, true);
  const b = run("triangle", "space", "rocket-launch");
  assert.equal(b.world, "space");
  assert.equal(b.playing, "rocket-launch");
  const wrong = run("triangle", "space", "fish-swim");
  assert.equal(wrong.played, false);
  assert.match(wrong.note ?? "", /isn't in Space/);
  const noWorld = applyWorldEvent(WORLD_INITIAL, { kind: "play", action: "fish-swim" });
  assert.equal(noWorld.note, "Open a world first");
});

test("It's wrong (Lesson 8) emits nothing, records the miss, and is used up", () => {
  const r = reduceGate(guessed(), { type: "reject" });
  assert.equal(r.emit, null);
  assert.equal(r.judgment?.outcome, "not-what-i-drew");
  assert.equal(r.judgment?.corrected, null);
  assert.equal(reduceGate(r.state, { type: "confirm-use" }).blocked, "already-used");
});


test("known drawing rejects contradictory checks repeatedly without consuming the guess", () => {
  let s = guessed();
  for (let i = 0; i < 3; i++) {
    const r = reduceGate(s, { type: "confirm-use", truth: "triangle" });
    assert.equal(r.blocked, "incorrect-judgment");
    assert.equal(r.emit, null);
    assert.equal(r.judgment, null);
    assert.equal(r.state.consumed, false);
    s = r.state;
  }
  const corrected = reduceGate(s, { type: "reject", truth: "triangle" });
  assert.equal(corrected.judgment?.outcome, "not-what-i-drew");
  assert.equal(corrected.emit, null);
});

test("known circle cannot be counted as a caught mistake or Neither", () => {
  for (const type of ["reject", "neither"] as const) {
    assert.equal(reduceGate(guessed(), { type, truth: "circle" }).blocked, "incorrect-judgment");
  }
  assert.equal(reduceGate(guessed(), { type: "confirm-use", truth: "circle" }).emit?.label, "circle");
  assert.equal(reduceGate(guessed(), { type: "neither", truth: null }).judgment?.outcome, "neither");
});
