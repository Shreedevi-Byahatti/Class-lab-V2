// The maze piece's board and replay: the level's real board (from its
// stageConfig) and the robot's path when the child's SAVED program is run on
// it, by MazeStage's own move rules (a wall or the edge is a bump and the
// robot stays; on crashOnWall levels a bump ends the run; a part is collected
// on entry; jump is two tiles right). Pure, so the freezer runs it at send:
// the card replays what the child's program does, never an invented path.
//
// Only what Robo and Tiny's maze levels use is understood. Any other block, or
// a board the replay cannot show truthfully (moving obstacles, fog), gives no
// replay: the card then shows the board still, never a guess.

import type { MazeBoard, MazeReplay } from "./types";

type Pos = { x: number; y: number };
type Node = {
  type?: string;
  shadow?: boolean;
  fields?: Record<string, unknown>;
  next?: { block?: Node };
  inputs?: Record<string, { block?: Node; shadow?: Node }>;
};

const ART = /^\/[\w./-]+\.(png|webp|jpe?g|svg)$/i;
const art = (v: unknown): string | null => (typeof v === "string" && ART.test(v) ? v : null);
const int = (v: unknown, lo: number, hi: number): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi ? v : null;
const cell = (v: unknown, cols: number, rows: number): Pos | null => {
  const p = v as { x?: unknown; y?: unknown } | null;
  const x = int(p?.x, 0, cols - 1), y = int(p?.y, 0, rows - 1);
  return x === null || y === null ? null : { x, y };
};

/** The board a level shows, or null when its config is not a plain grid. */
export function boardOf(stageConfig: unknown): MazeBoard | null {
  const sc = (stageConfig ?? {}) as Record<string, unknown>;
  const size = sc.gridSize as { cols?: unknown; rows?: unknown } | undefined;
  const cols = int(size?.cols, 1, 16), rows = int(size?.rows, 1, 16);
  if (cols === null || rows === null) return null;
  const start = cell(sc.startPos, cols, rows), target = cell(sc.targetPos, cols, rows);
  if (!start || !target) return null;
  const assets = (sc.assets ?? {}) as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    cols, rows, start, target,
    walls: list(sc.obstacles).flatMap((o) => {
      const c = cell(o, cols, rows);
      return c ? [{ ...c, art: art((o as { asset?: unknown }).asset) ?? art(assets.wall) }] : [];
    }),
    parts: list(sc.collectibles).flatMap((o) => { const c = cell(o, cols, rows); return c ? [c] : []; }),
    art: { floor: art(assets.floor), target: art(assets.target), part: art(assets.part), robotSheet: art(assets.robotSheet), robot: art(assets.robot) },
    emoji: {
      robot: typeof sc.robotEmoji === "string" ? sc.robotEmoji : "🤖",
      target: typeof sc.targetEmoji === "string" ? sc.targetEmoji : "⭐",
      wall: typeof sc.wallEmoji === "string" ? sc.wallEmoji : "🪨",
    },
    trail: sc.trail === true,
  };
}

const MAX_STEPS = 120;
const MAX_LOOP = 30;
class Unknown extends Error {}
class Done extends Error {}

/** Run the child's saved program on the board. Null when the program is not
 *  one the replay understands, or the board has things it cannot show. */
export function replayOn(stageConfig: unknown, program: unknown): MazeReplay | null {
  const board = boardOf(stageConfig);
  const sc = (stageConfig ?? {}) as Record<string, unknown>;
  if (!board || (Array.isArray(sc.movingObstacles) && sc.movingObstacles.length) || sc.fogOfWar || sc.stealth) return null;
  const top = (program as { blocks?: { blocks?: Node[] } } | null)?.blocks?.blocks;
  const hat = Array.isArray(top) ? top.find((b) => b.type === "event_when_flag_clicked") : undefined;
  if (!hat) return null;

  const wall = new Set(board.walls.map((w) => `${w.x},${w.y}`));
  const partsLeft = new Set(board.parts.map((p) => `${p.x},${p.y}`));
  const open = (x: number, y: number) => x >= 0 && y >= 0 && x < board.cols && y < board.rows && !wall.has(`${x},${y}`);
  let pos = { ...board.start };
  const out: MazeReplay = { steps: [], reached: false, crashed: false };
  const DIR: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  const step = (dx: number, dy: number, jump = false) => {
    if (out.steps.length >= MAX_STEPS) throw new Done();
    const nx = pos.x + dx, ny = pos.y + dy;
    if (!open(nx, ny)) {
      out.steps.push({ ...pos, bump: true });
      if (sc.crashOnWall === true && !jump) { out.crashed = true; throw new Done(); }
      return;
    }
    pos = { x: nx, y: ny };
    const k = `${nx},${ny}`;
    const part = partsLeft.delete(k);
    out.steps.push({ ...pos, ...(part ? { part: true as const } : {}), ...(jump ? { jump: true as const } : {}) });
    // runToEnd levels win only when the run ENDS on the target (MazeStage).
    const onTarget = nx === board.target.x && ny === board.target.y;
    if (sc.runToEnd === true) out.reached = onTarget;
    else if (onTarget) out.reached = true;
  };
  const num = (inp: { block?: Node; shadow?: Node } | undefined, fallback: number): number => {
    const n = Number((inp?.block ?? inp?.shadow)?.fields?.NUM ?? fallback);
    return Number.isFinite(n) ? Math.max(0, Math.min(MAX_LOOP, Math.floor(n))) : fallback;
  };
  const test = (b: Node | undefined): boolean => {
    if (!b) return false;
    switch (b.type) {
      case "sensor_path_clear": {
        const d = DIR[String(b.fields?.DIR ?? "up")];
        if (!d) throw new Unknown();
        return open(pos.x + d[0], pos.y + d[1]);
      }
      case "logic_negate": return !test(b.inputs?.BOOL?.block);
      case "logic_boolean": return b.fields?.BOOL === "TRUE";
      default: throw new Unknown();
    }
  };
  const run = (b: Node | undefined) => {
    for (let cur = b; cur; cur = cur.next?.block) {
      const t = cur.type ?? "";
      if (t.startsWith("movement_") && DIR[t.slice(9)]) { const d = DIR[t.slice(9)]; step(d[0], d[1]); continue; }
      switch (t) {
        case "movement_jump": step(2, 0, true); break;
        case "tiny_call": break;
        case "controls_repeat_ext": { const n = num(cur.inputs?.TIMES, 10); for (let i = 0; i < n; i++) run(cur.inputs?.DO?.block); break; }
        case "controls_repeat": { const n = int(Number(cur.fields?.TIMES), 0, MAX_LOOP) ?? 0; for (let i = 0; i < n; i++) run(cur.inputs?.DO?.block); break; }
        case "controls_whileUntil": {
          const until = cur.fields?.MODE === "UNTIL";
          for (let i = 0; i < MAX_LOOP && test(cur.inputs?.BOOL?.block) !== until; i++) run(cur.inputs?.DO?.block);
          break;
        }
        case "controls_if": {
          let i = 0, taken = false;
          for (; cur.inputs?.[`IF${i}`]; i++) if (test(cur.inputs[`IF${i}`].block)) { run(cur.inputs[`DO${i}`]?.block); taken = true; break; }
          if (!taken) run(cur.inputs?.ELSE?.block);
          break;
        }
        default: throw new Unknown();
      }
    }
  };
  try {
    run(hat.next?.block);
  } catch (e) {
    if (e instanceof Unknown) return null;
    if (!(e instanceof Done)) throw e;
  }
  if (out.crashed) out.reached = false; // a crash is a lost run, as on the stage
  return out.steps.length ? out : null;
}
