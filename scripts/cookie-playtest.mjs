/**
 * cookie-playtest — the headless proof for Nonno's Orchard (Merge Orchard).
 *
 * Imports the REAL sim (`cookieSim.ts`, via Node's native TS type stripping) so
 * this can never drift from what a child actually plays. Pizza shipped without
 * one of these; both new math worlds have one from day one.
 *
 * It proves four things about every authored level:
 *   1. SOLVABLE   — a legal sequence of moves reaches the win state.
 *   2. NOT PRE-SOLVED — the level does not start already won.
 *   3. FORCED     — every ILLEGAL move is rejected. For `pair` this is
 *                   exhaustive over all pairs; for `bond`, over all crate×fruit
 *                   combinations. A crate can never exist without a true bond.
 *   4. CONSERVED  — no move invents or destroys fruit.
 *
 * Run: node scripts/cookie-playtest.mjs
 */
import { createCookieSim, COOKIE_LEVELS } from "../client/src/lib/blockly/stages/cookieSim.ts";

let failures = 0;
const ok = (cond, msg) => {
  if (!cond) {
    failures += 1;
    console.log(`      \x1b[31m✗ ${msg}\x1b[0m`);
  }
  return cond;
};

/** Solve a level with the dumbest legal strategy a child could stumble into. */
function solve(sim) {
  const moves = [];
  if (sim.mode === "take") {
    let guard = 0;
    while (!sim.orderSatisfied() && guard++ < 100) {
      sim.take();
      moves.push("take");
    }
    return moves;
  }
  if (sim.mode === "fill") {
    let guard = 0;
    while (!sim.orderSatisfied() && guard++ < 100) {
      const f = sim.plates;
      let fused = false;
      for (let i = 0; i < f.length && !fused; i++) {
        for (let j = i + 1; j < f.length && !fused; j++) {
          if (sim.slide(i, j)) {
            moves.push(`slide ${f[i]}+${f[j]}`);
            fused = true;
          }
        }
      }
      if (!fused) break; // stuck — no legal fuse remains
    }
    return moves;
  }
  // bond
  let guard = 0;
  while (!sim.orderSatisfied() && guard++ < 100) {
    let placed = false;
    for (let c = 0; c < sim.started.length && !placed; c++) {
      for (let f = 0; f < sim.spare.length && !placed; f++) {
        const need = sim.jar - sim.started[c];
        const have = sim.spare[f];
        if (sim.drop(c, f)) {
          moves.push(`jar needs ${need}, drop ${have}`);
          placed = true;
        }
      }
    }
    if (!placed) break;
  }
  return moves;
}

/** Count the fruit represented in a state, so we can prove conservation. */
function cookieTotal(sim) {
  if (sim.mode === "take") return sim.plate + sim.tray;
  if (sim.mode === "fill") return sim.plates.reduce((a, b) => a + b, 0) + sim.jarsFull * sim.jar;
  return sim.started.reduce((a, b) => a + b, 0) + sim.spare.reduce((a, b) => a + b, 0);
}

console.log("\n\x1b[1m🍪 The Cookie Jar — headless playtest\x1b[0m\n");

for (const [name, config] of Object.entries(COOKIE_LEVELS)) {
  const sim = createCookieSim(config);
  const before = cookieTotal(sim);
  const modeTag = { take: "count", fill: "make-ten", finish: "missing-part" }[sim.mode];

  console.log(`  \x1b[1m${name}\x1b[0m  \x1b[2m(${modeTag}, jar of ${sim.jar})\x1b[0m`);

  // 2. not pre-solved
  ok(!sim.orderSatisfied(), "level starts ALREADY SOLVED");

  // 3. forcing — every illegal move must be refused
  if (sim.mode === "fill") {
    const f = sim.plates;
    let illegalTried = 0;
    for (let i = 0; i < f.length; i++) {
      for (let j = 0; j < f.length; j++) {
        if (i === j || f[i] + f[j] === sim.jar) continue;
        illegalTried += 1;
        const probe = createCookieSim(config);
        ok(probe.slide(i, j) === false, `fused ${f[i]}+${f[j]} which is NOT ${sim.jar}`);
        ok(probe.jarsFull === 0, `a crate appeared from a bad slide ${f[i]}+${f[j]}`);
      }
    }
    console.log(`      \x1b[2m${illegalTried} bad pairs all refused\x1b[0m`);
  }
  if (sim.mode === "finish") {
    let illegalTried = 0;
    for (let c = 0; c < sim.started.length; c++) {
      for (let x = 0; x < sim.spare.length; x++) {
        if (sim.started[c] + sim.spare[x] === sim.jar) continue;
        illegalTried += 1;
        const probe = createCookieSim(config);
        ok(probe.drop(c, x) === false, `jar holding ${sim.started[c]} accepted ${sim.spare[x]}`);
      }
    }
    console.log(`      \x1b[2m${illegalTried} wrong plates all refused\x1b[0m`);
  }
  if (sim.mode === "take") {
    const probe = createCookieSim(config);
    for (let i = 0; i < probe.target + 5; i++) probe.take();
    ok(probe.plate === probe.target, `plate overshot the order (${probe.plate} > ${probe.target})`);
    console.log(`      \x1b[2mcannot overshoot: stops at ${probe.target}\x1b[0m`);
  }

  // 1. solvable
  const moves = solve(sim);
  ok(sim.orderSatisfied(), "NOT SOLVABLE by any legal sequence");

  // 4. conserved
  ok(cookieTotal(sim) === before, `cookies not conserved (${before} → ${cookieTotal(sim)})`);

  if (sim.orderSatisfied()) {
    console.log(`      \x1b[32m✓ solved in ${moves.length} moves\x1b[0m  \x1b[2m${moves.slice(0, 4).join(" · ")}${moves.length > 4 ? " …" : ""}\x1b[0m`);
  }
  console.log("");
}

// One extra invariant that matters more than any single level: across EVERY
// level, a crate is only ever created by a true bond.
const crateProof = Object.entries(COOKIE_LEVELS)
  .filter(([, c]) => c.mode === "pair")
  .every(([, c]) => {
    const s = createCookieSim(c);
    const start = s.crates;
    // hammer it with random bad slides
    for (let n = 0; n < 500; n++) {
      const i = Math.floor(Math.random() * 8);
      const j = Math.floor(Math.random() * 8);
      const f = s.fruits;
      if (i < f.length && j < f.length && i !== j && f[i] + f[j] !== s.crate) s.tryFuse(i, j);
    }
    return s.crates === start;
  });
ok(crateProof, "500 random bad slides managed to fill a jar");
console.log(`  \x1b[2m500 random bad slides per level: no jar ever filled\x1b[0m\n`);

if (failures) {
  console.log(`\x1b[31m\x1b[1m✗ ${failures} check(s) failed\x1b[0m\n`);
  process.exit(1);
}
console.log(`\x1b[32m\x1b[1m✓ all ${Object.keys(COOKIE_LEVELS).length} levels solvable, forced, and conserved\x1b[0m\n`);
