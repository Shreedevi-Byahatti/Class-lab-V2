const ROOT = require("path").resolve(__dirname, "../../.."); // the repo root (this kit lives in docs/studio/play-kit)
const ids = process.argv.slice(2);
for (const id of ids) {
  const p = require(`${ROOT}/client/src/data/projects/${id}.json`);
  console.log(`##### ${id}`);
  for (const t of p.tasks.filter((t) => t.intendedSolution)) {
    const c = t.stageConfig || {}; const g = c.gridSize;
    const extra = ["maxBlocks", "requireBlockType", "gateCount", "drawMode", "draw", "targetShape", "creakyBoards", "catPattern", "owlPattern", "stealth", "watcher"].filter((k) => c[k] !== undefined).map((k) => `${k}=${JSON.stringify(c[k])}`).join(" ");
    console.log(`-- ${t.id} [${t.toolbox}] ${extra}`);
    console.log(`   sol: ${t.intendedSolution}`);
    if (t.starterBlocks && JSON.stringify(t.starterBlocks).length > 120) console.log(`   starter: ${JSON.stringify(t.starterBlocks).slice(0, 220)}`);
    if (!g) { console.log("   keys:", Object.keys(c).join(",")); continue; }
    const cell = (x, y) => {
      if (c.startPos && c.startPos.x === x && c.startPos.y === y) return "S";
      if (c.targetPos && c.targetPos.x === x && c.targetPos.y === y) return "T";
      if ((c.obstacles || []).some((o) => o.x === x && o.y === y)) return "#";
      if ((c.collectibles || []).some((o) => o.x === x && o.y === y)) return "c";
      if ((c.walls || []).some((o) => o.x === x && o.y === y)) return "W";
      return ".";
    };
    for (let y = 0; y < g.rows; y++) { let r = "   "; for (let x = 0; x < g.cols; x++) r += cell(x, y); console.log(r); }
    const other = Object.keys(c).filter((k) => !["gridSize", "startPos", "targetPos", "obstacles", "collectibles", "robotEmoji", "targetEmoji", "theme", "assets", "maxBlocks", "requireBlockType", "gateCount"].includes(k));
    if (other.length) console.log("   other:", other.map((k) => `${k}=${JSON.stringify(c[k]).slice(0, 90)}`).join(" | "));
  }
}
