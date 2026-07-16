#!/usr/bin/env node
/**
 * maze-playtest — headless simulation of the Tiny VARIABLE (gateCount) mechanic,
 * mirroring MazeStage's move/changeVar/isSolved rules exactly, so the crumb+
 * counter behaviour can't silently regress (eval-lesson only proves a path).
 *
 * Rules replicated from MazeStage.tsx:
 *  - move: pos += dir; on gateCount levels walking does NOT collect (gate!=null).
 *  - changeVar(n): varValue += n; if ON an un-eaten crumb tile, eat it.
 *  - win (gateCount): atTarget && varValue >= gateCount.
 */
import { readFileSync } from "node:fs";
const read = (id) => JSON.parse(readFileSync(`client/src/data/projects/${id}.json`, "utf8"));

function sim(sc, program) {
  let pos = { ...sc.startPos };
  let varValue = 0, atTarget = false;
  const eaten = new Set();
  const crumbs = sc.collectibles || [];
  const isCrumb = (p) => crumbs.some((c) => c.x === p.x && c.y === p.y);
  for (const op of program) {
    if (op === "add") {
      varValue += 1;
      const k = `${pos.x},${pos.y}`;
      if (isCrumb(pos) && !eaten.has(k)) eaten.add(k);
    } else {
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[op];
      pos = { x: pos.x + d[0], y: pos.y + d[1] };
      if (sc.gateCount == null && isCrumb(pos)) eaten.add(`${pos.x},${pos.y}`);
    }
    if (pos.x === sc.targetPos.x && pos.y === sc.targetPos.y) atTarget = true;
  }
  const won = sc.gateCount != null
    ? atTarget && varValue >= sc.gateCount
    : atTarget && eaten.size >= crumbs.length;
  return { won, varValue, eaten: eaten.size, atTarget, total: crumbs.length };
}

// build the intended "walk each crumb in reading order, add on it, then step to gate"
function intended(sc) {
  const crumbs = [...(sc.collectibles || [])].sort((a, b) => a.y - b.y || a.x - b.x);
  let pos = { ...sc.startPos };
  const prog = [];
  const stepTo = (t) => {
    while (pos.x < t.x) { prog.push("right"); pos.x++; }
    while (pos.x > t.x) { prog.push("left"); pos.x--; }
    while (pos.y < t.y) { prog.push("down"); pos.y++; }
    while (pos.y > t.y) { prog.push("up"); pos.y--; }
  };
  // greedy nearest-first tour (grids here are simple lines/L/U)
  const order = crumbs.slice();
  while (order.length) {
    order.sort((a, b) => (Math.abs(a.x - pos.x) + Math.abs(a.y - pos.y)) - (Math.abs(b.x - pos.x) + Math.abs(b.y - pos.y)));
    const c = order.shift();
    stepTo(c); prog.push("add");
  }
  stepTo(sc.targetPos);
  return prog;
}

let fails = 0, n = 0;
const _args = process.argv.slice(2);
const _list = _args.length ? _args : ["tiny-l6-variables", "tiny-l8-combine"];
for (const id of _list) {
  const j = read(id);
  for (const t of j.tasks) {
    const sc = t.stageConfig;
    if (!sc || sc.gateCount == null) continue;
    n++;
    const good = sim(sc, intended(sc));
    const cheat = sim(sc, [...Array(20)].map(() => "right")); // wander, never add
    const okGood = good.won && good.eaten === good.total && good.varValue >= sc.gateCount;
    const okCheat = !cheat.won;
    const tag = okGood && okCheat ? "✓" : "✗";
    if (!(okGood && okCheat)) fails++;
    console.log(`  ${tag} ${id} · ${t.id}: intended box=${good.varValue}/${sc.gateCount} ate ${good.eaten}/${good.total} won=${good.won} | cheat won=${cheat.won}`);
  }
}
console.log(fails === 0 ? `\n✓ maze-playtest passed — ${n} variable puzzles` : `\n✗ maze-playtest: ${fails}/${n} failed`);
process.exit(fails === 0 ? 0 : 1);
