// Solutions for the tiny lessons and Fix Robo's Rocket, written by reading each level's map and its
// intendedSolution, the way a child would solve it, using only the blocks in that level's toolbox.
// Writes one Blockly JSON file per lesson for play.cjs:  node tiny-solutions.cjs <outDir>
const ROOT = require("path").resolve(__dirname, "../../.."); // the repo root (this kit lives in docs/studio/play-kit)
const fs = require("fs");
const OUT = process.argv[2];
const T = { U: "movement_up", D: "movement_down", L: "movement_left", R: "movement_right", J: "movement_jump", CALL: "tiny_call", C: "var_change_crumbs", WAIT: "tiny_wait", STEP: "tiny_step", HOP: "tiny_hop", TJ: "tiny_jump" };
const SENSOR = { cat: "sensor_cat_looking", owl: "sensor_owl_looking", creaky: "sensor_board_creaky" };
const rep = (n, ...body) => ["rep", n, body];
const keep = (...body) => ["keep", body];
const ifelse = (s, thenB, elseB) => ["if", s, thenB, elseB];
const times = (n, s) => Array(n).fill(s);
function stmt(s) {
  if (typeof s === "string") return { type: T[s] };
  if (s[0] === "rep") return { type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: s[1] } } }, DO: { block: chain(s[2]) } } };
  if (s[0] === "keep") return { type: "tiny_keep_going", inputs: { DO: { block: chain(s[1]) } } };
  if (s[0] === "if") return { type: "controls_if", extraState: { hasElse: true }, inputs: { IF0: { block: { type: SENSOR[s[1]] } }, DO0: { block: chain(s[2]) }, ELSE: { block: chain(s[3]) } } };
  throw new Error("bad " + JSON.stringify(s));
}
function chain(list) { let head = null; for (let i = list.length - 1; i >= 0; i--) { const b = stmt(list[i]); if (head) b.next = { block: head }; head = b; } return head; }
const program = (flag) => ({ blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", x: 32, y: 32, next: { block: chain(flag) } }] } });
// for "the moves are seeded" levels: keep the child's starter and add or fill the event rules
function seeded(starter, rules) {
  const s = JSON.parse(JSON.stringify(starter)); const top = s.blocks.blocks; let y = 260;
  for (const [hat, body] of Object.entries(rules)) {
    const found = top.find((b) => b.type === hat);
    if (found) found.inputs = { ...(found.inputs || {}), DO: { block: chain(body) } };
    else { top.push({ type: hat, x: 32, y, inputs: { DO: { block: chain(body) } } }); y += 140; }
  }
  return s;
}
const lesson = (id) => require(`${ROOT}/client/src/data/projects/${id}.json`);
const starter = (id, task) => lesson(id).tasks.find((t) => t.id === task).starterBlocks;

const S = {
  "robo-junior": {
    "wake-up": program(["U"]), "to-the-rocket": program(times(4, "U")), "gather-parts": program(["U", "U", "U", "R", "R"]),
    "climb-tall": program(times(5, "U")), "climb-loop": program([rep(5, "U")]),
  },
  "tiny-l1-signal": {
    "what-is-a-command": program(["R"]), "commands-in-order": program(["R", "R", "R", "U", "U", "U"]), "jump-over": program(["R", "J"]),
    "call-for-pib": program(["R", "R", "CALL"]), "big-crossing": program(["R", "J", "R", "CALL"]), "draw-a-line": program(times(3, "R")),
    "draw-a-square": program(["R", "R", "D", "D", "L", "L", "U", "U"]), "create-signal": program(["R", "R", "D", "D", "L"]),
  },
  "tiny-l2-kitchen": {
    "what-is-a-plan": program(["U", "R", "R", "R", "D"]), "order-the-path": program(["D", "R", "R", "R", "R", "U"]),
    "long-counter": program(["R", "U", "R", "U", "R", "U", "J"]), "broken-plan": program(["R", "R", "R", "D", "D", "D"]),
    "fix-again": program(["R", "R", "R", "R", "D", "D"]), "design-your-kitchen": program([...times(4, "U"), ...times(5, "R")]),
  },
  "tiny-l3-loops": {
    "whats-a-loop": program([rep(6, "U")]), "loop-across": program([rep(6, "R")]), "weave-it": program([rep(5, "U", "R")]),
    "count-it": program([rep(7, "U")]), "fix-the-plan": program([rep(4, "U", "R")]), "build-stairs": program([rep(5, "U", "R")]),
  },
  "tiny-l4-events": {
    "whats-an-event": program(times(5, "STEP")),
    "tap-to-hop": seeded(starter("tiny-l4-events", "tap-to-hop"), { event_when_drip: ["HOP"] }),
    "jump-the-clutter": seeded(starter("tiny-l4-events", "jump-the-clutter"), { event_when_clutter: ["TJ"] }),
    "dodge-two-drips": seeded(starter("tiny-l4-events", "dodge-two-drips"), { event_when_drip: ["HOP"], event_when_clutter: ["TJ"] }),
    "fix-the-rule": seeded(starter("tiny-l4-events", "fix-the-rule"), { event_when_drip: ["HOP"] }),
    "make-your-own-sink": seeded(starter("tiny-l4-events", "make-your-own-sink"), { event_when_drip: ["HOP"], event_when_clutter: ["TJ"] }),
  },
  "tiny-l5-conditionals": {
    "whats-a-decision": program([keep(ifelse("cat", ["WAIT"], ["R"]))]), "sneak-the-hall": program([keep(ifelse("creaky", ["J"], ["R"]))]),
    "watch-every-step": program([keep(ifelse("cat", ["WAIT"], ["R", "U"]))]), "the-long-way-round": program([keep(ifelse("cat", ["WAIT"], ["R", "U"]))]),
    "fix-the-rule": program([keep(ifelse("cat", ["WAIT"], ["R"]))]), "make-your-own-sneak": program([keep(ifelse("cat", ["WAIT"], ["R", "U"]))]),
  },
  "tiny-l6-variables": {
    "fill-the-box": program(["R", "C", "R", "C", "U", "C", "U"]), "more-crumbs": program(["R", "C", "R", "C", "U", "C", "R", "C", "R", "C", "U"]),
    "loop-the-crumbs": program([rep(6, "R", "C"), "R"]), "just-enough": program(["R", "C", "R", "C", "U", "C", "L", "C", "L"]),
    "the-empty-box": program([rep(5, "R", "C"), "R"]), "gather-your-way": program(["R", "C", "R", "C", "U", "C", "U", "C", "U"]),
  },
  "tiny-l7-nested": {
    "loop-in-a-loop": program([rep(2, rep(3, "U"), "R")]), "climb-taller-rows": program([rep(3, rep(3, "U"), "R")]),
    "three-rows-across": program([rep(2, rep(4, "D"), "R")]), "the-big-wall": program([rep(2, rep(4, "U"), "R")]),
    "the-flat-plan": program([rep(2, rep(3, "U"), "R")]), "draw-rows-of-leaves": program([rep(3, rep(3, "U"), "R")]),
  },
  "tiny-l8-combine": {
    "warm-up-loop-count": program([rep(5, "U", "C"), "U"]), "landing-a-loop-count": program([rep(6, "U", "C"), "U"]),
    "landing-b-nested": program([rep(2, rep(3, "U"), "R")]), "landing-c-sneak-move": program([keep(ifelse("owl", ["WAIT"], ["R"]))]),
    "debug-the-box": program([rep(5, "U", "C"), "U"]), "your-landing": program([rep(4, "U", "C"), "U"]),
  },
  "tiny-l9-synthesis": {
    "the-first-leg": program([rep(6, "R")]), "cross-the-gap": program([rep(6, "R", "C"), "R"]), "past-the-owl": program([keep(ifelse("owl", ["WAIT"], ["R"]))]),
    "up-the-chimney-stacks": program([rep(2, rep(3, "U"), "R")]), "debug-the-sneak": program([keep(ifelse("owl", ["WAIT"], ["R"]))]),
    "the-last-stretch": program([keep(ifelse("owl", ["WAIT"], ["R", "U"]))]),
  },
};
fs.mkdirSync(OUT, { recursive: true });
let n = 0;
for (const [id, sols] of Object.entries(S)) {
  const known = new Set(lesson(id).tasks.filter((t) => t.intendedSolution).map((t) => t.id));
  for (const k of Object.keys(sols)) if (!known.has(k)) throw new Error(`${id}: no task ${k}`);
  for (const k of known) if (!sols[k]) console.log(`MISSING ${id} ${k}`);
  fs.writeFileSync(`${OUT}/${id}.json`, JSON.stringify(sols)); n += Object.keys(sols).length;
}
console.log(`${n} solutions written`);
