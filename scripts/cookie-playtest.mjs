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

// ─────────────────────────────────────────────────────────────────────────────
// THE CAPSTONE: can a child who understands NOTHING still win?
//
// This block replaces one that was VACUOUS: it filtered `c.mode === "pair"`, a
// mode that has never existed (the modes are take|fill|finish), so `.every()`
// ran over an empty array, returned true, and printed a success sentence having
// executed nothing. It printed even when 64 real assertions were failing.
//
// The lesson it taught: proving that ILLEGAL moves are refused proves nothing
// about learning, because that is already guaranteed by construction. The
// question that matters is the opposite one — can a strategy with no arithmetic
// in it reach the WIN state? Every naive strategy below must FAIL.
// ─────────────────────────────────────────────────────────────────────────────
console.log("\n  \x1b[1mCan a child who understands nothing still win?\x1b[0m");

/** A child MASHING: tap two things at random, no arithmetic whatsoever.
 *
 *  This replaces `naiveLeftmost`, which claimed to answer this question and
 *  did not. That strategy RETURNED THE MOMENT its first pair was rejected, so
 *  it reported "blocked after 0 merges" and the suite printed a reassuring
 *  "left-most strategy blocked" line. But a rejected pair costs a real child
 *  nothing — they just tap again. Simulate what a child actually does and the
 *  answer inverts completely: mashing clears every board, every time.
 *
 *  Deterministic PRNG so the numbers are reproducible in CI.
 */
function mash(config, seed) {
  let x = seed >>> 0;
  const rnd = () => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return x / 0x7fffffff; };
  const pick = (n) => Math.floor(rnd() * n);
  const s = createCookieSim(config);
  let taps = 0;
  while (!s.orderSatisfied() && taps < 400) {
    taps++;
    if (config.mode === "fill") {
      const n = s.plates.length;
      if (n < 2) break;
      let i = pick(n), j = pick(n);
      if (i === j) j = (j + 1) % n;
      s.slide(i, j);
    } else if (config.mode === "finish") {
      const J = s.started.length, S = s.spare.length;
      if (!S) break;
      s.drop(pick(J), pick(S));
    } else break;
  }
  return { won: s.orderSatisfied(), taps, golden: s.golden, misses: s.totalMisses };
}

/** A child who UNDERSTANDS: only ever pairs numbers that make ten. */
function thinker(config) {
  const s = createCookieSim(config);
  for (let guard = 0; guard < 200 && !s.orderSatisfied(); guard++) {
    if (config.mode === "fill") {
      const p = s.plates;
      let moved = false;
      outer: for (let i = 0; i < p.length; i++)
        for (let j = i + 1; j < p.length; j++)
          if (p[i] + p[j] === s.jar) { s.slide(i, j); moved = true; break outer; }
      if (!moved) break;
    } else {
      const st = s.started, sp = s.spare;
      let moved = false;
      outer2: for (let j = 0; j < st.length; j++)
        for (let q = 0; q < sp.length; q++)
          if (st[j] + sp[q] === s.jar) { s.drop(j, q); moved = true; break outer2; }
      if (!moved) break;
    }
  }
  return { won: s.orderSatisfied(), golden: s.golden, misses: s.totalMisses };
}

const RUNS = 400;
const boardLevels = Object.entries(COOKIE_LEVELS).filter(([, c]) => c.mode !== "take");
ok(boardLevels.length > 0, "no fill/finish levels — this section would be vacuous");

for (const [id, cfg] of boardLevels) {
  let wins = 0, goldTotal = 0, worstTaps = 0;
  for (let r = 0; r < RUNS; r++) {
    const m = mash(cfg, 0x9e37 + r * 7919);
    if (m.won) wins++;
    goldTotal += m.golden;
    worstTaps = Math.max(worstTaps, m.taps);
  }
  const mashWin = (100 * wins) / RUNS;
  const mashGold = goldTotal / RUNS;
  const t = thinker(cfg);
  const jars = cfg.mode === "fill" ? Math.floor(cfg.plates.length / 2) : cfg.started.length;

  console.log(
    `      ${id.padEnd(13)} mash wins ${mashWin.toFixed(0).padStart(3)}%  ` +
    `mash golden ${mashGold.toFixed(2)}/${jars}   thinker golden ${t.golden}/${jars}`,
  );

  // The honest claims, asserted rather than asserted-about:
  ok(t.won, `${id}: a child who understands must be able to clear it`);
  ok(t.golden === jars && t.misses === 0,
     `${id}: perfect play must earn EVERY jar golden (got ${t.golden}/${jars}, ${t.misses} misses)`);
  ok(mashWin === 100,
     `${id}: mashing must still finish — a five-year-old must never be stuck (got ${mashWin}%)`);
  ok(mashGold < jars * 0.75,
     `${id}: mashing must NOT look like understanding (mash averaged ${mashGold.toFixed(2)}/${jars} golden)`);
}

// The lesson-wide number is the one the report card shows a parent, so it is
// the one that has to hold up.
let lessonJars = 0, lessonMashGold = 0, lessonThinkGold = 0;
for (const [, cfg] of boardLevels) {
  const jars = cfg.mode === "fill" ? Math.floor(cfg.plates.length / 2) : cfg.started.length;
  lessonJars += jars;
  lessonThinkGold += thinker(cfg).golden;
  let g = 0;
  for (let r = 0; r < RUNS; r++) g += mash(cfg, 0x51a3 + r * 6151).golden;
  lessonMashGold += g / RUNS;
}
console.log(
  `\n      \x1b[1macross the whole lesson:\x1b[0m  ` +
  `mashing ${lessonMashGold.toFixed(1)}/${lessonJars} golden   ` +
  `understanding ${lessonThinkGold}/${lessonJars} golden`,
);
ok(lessonThinkGold === lessonJars, "understanding must earn every golden jar in the lesson");
ok(lessonMashGold < lessonJars * 0.6,
   `mashing must be visibly worse on the report card (got ${lessonMashGold.toFixed(1)}/${lessonJars})`);

// State the limit rather than let the numbers imply a cleaner result than exists.
console.log(
  `      \x1b[2mCAVEAT: the LAST jar of every board is forced by elimination — once all\n` +
  `      other plates are paired the remainder must make ten — so it is golden\n` +
  `      whether or not the child understood. The signal above is carried\n` +
  `      entirely by the earlier jars. Mashing still clears every board, by\n` +
  `      design: no five-year-old is ever stuck. It just cannot earn the gold.\x1b[0m`,
);

