// Freezers: turn what a child saved into the frozen piece the teacher checks and
// the wall shows. Pure, with relative imports only, so the demo fake server
// (Node) and the real api can run the same code. Nothing here reads the store.
//
// A freezer never invents data. A count it cannot compute is null, and a
// missing saved output is a refusal the child sees ("Run the print step once
// more"), not an empty card.

import type { ComicPiece, MazeRunPiece, PortfolioMarker, PythonOutputPiece, SheetPiece, WebAppPiece } from "./types";
import { namesIn } from "./text";
import { fillPreviewPlaceholders, previewDefaults } from "../webPreview";
import { boardOf, replayOn } from "./mazeReplay";

/** The slice of a lesson JSON a freezer reads. */
export interface LessonForFreeze {
  id: string;
  title: string;
  tasks: {
    id: string; title?: string; stageType?: string; conceptIds?: string[]; introducesConcept?: string;
    cta?: { fields?: { key: string; default?: string }[] };
    stageConfig?: unknown;
  }[];
  /** runtime:"web" lessons: the app's files (their starters fill a file never saved). */
  files?: { name: string; language: string; starter?: string }[];
}

export type FreezeRefusal = { refused: "not_finished" | "no_wall_copy" | "bad_wall_copy" | "own_name"; message: string };

/** Concept id → its registry title; the caller passes the registry lookup. */
export type ConceptTitle = (id: string) => string | undefined;

const base = (lesson: LessonForFreeze, marker: PortfolioMarker, completed: readonly string[], now: string, title: ConceptTitle) => {
  const done = new Set(completed);
  const concepts: { id: string; title: string }[] = [];
  for (const t of lesson.tasks) {
    if (!done.has(t.id)) continue;
    for (const c of [...(t.conceptIds ?? []), ...(t.introducesConcept ? [t.introducesConcept] : [])]) {
      const t = title(c);
      if (t && !concepts.some((x) => x.id === c)) concepts.push({ id: c, title: t });
    }
  }
  const path = (v: unknown) => (typeof v === "string" && /^\/[\w./-]+\.(png|webp|jpe?g|svg)$/i.test(v) ? v : null);
  const a = marker.art;
  return {
    v: 1 as const,
    projectId: lesson.id,
    ...(a ? { art: { image: path(a.image), moment: path(a.moment), motion: a.motion === "goal" || a.motion === "arrow" ? a.motion : null } } : {}),
    lessonTitle: stripPictographs(lesson.title),
    title: marker.title,
    frozenAt: now,
    concepts,
    steps: { done: lesson.tasks.filter((t) => done.has(t.id)).length, total: lesson.tasks.length },
  };
};

/** "🎉 The Big Party!" → "The Big Party!": lesson copy carries emoji, the wall does not. */
export const stripPictographs = (s: string): string =>
  s.replace(/[\p{Extended_Pictographic}\u200D\uFE0F]/gu, "").replace(/\s+/g, " ").replace(/ (['’,.!?])/g, "$1").trim();

// ── maze-run ────────────────────────────────────────────────────────────────

const LOOP = /^controls_(repeat|repeat_ext|whileUntil|forever|for)$|_repeat($|_)/;
const DECISION = /^controls_if(else)?$/;
/** Not counted as "blocks the child placed": the start hat and number shadows. */
const NOT_COUNTED = /^(event_when_flag_clicked|math_number)$/;

type BlockNode = { type?: string; shadow?: boolean; next?: { block?: BlockNode }; inputs?: Record<string, { block?: BlockNode; shadow?: BlockNode }> };

/** Counts in a `Blockly.serialization.workspaces.save()` tree, or null if it
 *  isn't one (an old or empty save). */
export function countBlocks(program: unknown): { blocks: number; loops: number; decisions: number } | null {
  const top = (program as { blocks?: { blocks?: BlockNode[] } } | null)?.blocks?.blocks;
  if (!Array.isArray(top)) return null;
  const c = { blocks: 0, loops: 0, decisions: 0 };
  const walk = (b: BlockNode | undefined) => {
    for (let cur = b; cur; cur = cur.next?.block) {
      const type = cur.type ?? "";
      if (!cur.shadow && !NOT_COUNTED.test(type)) c.blocks++;
      if (LOOP.test(type)) c.loops++;
      if (DECISION.test(type)) c.decisions++;
      for (const inp of Object.values(cur.inputs ?? {})) walk(inp.block);
    }
  };
  top.forEach(walk);
  return c;
}

/** The stage types whose steps are a piece's "levels". */
const LEVEL_STAGES: Record<"maze-run" | "game-run", ReadonlySet<string>> = {
  "maze-run": new Set(["maze"]),
  "game-run": new Set(["shootout", "archery"]),
};

/** The child's solved levels (maze, shootout or archery steps).
 *
 *  Which program a level shows, in order (SYNC "proposed solve-time program
 *  contract", ACKed by portfolio):
 *  1. `solved[taskId]`: the program that WON the level, stamped by the client
 *     only on a win (`extra.appLabProjects[pid].solvedByTask`). Trusted as the
 *     solving program; on a maze it must still replay to the goal, in case
 *     the level changed since.
 *  2. `programs[taskId]`: the last saved canvas (the server's blocks_by_task,
 *     else the client's blocksByTask; the caller merges them). Often a later
 *     edit, not the solving one (QA3-01), so on a maze it counts only when its
 *     replay reaches the goal.
 *  3. Neither: the level shows "Solved" (and its board, still). Never a guess. */
export function freezeMazeRun(
  lesson: LessonForFreeze,
  marker: PortfolioMarker,
  completed: readonly string[],
  programs: Readonly<Record<string, unknown>>,
  now: string,
  conceptTitle: ConceptTitle,
  solved: Readonly<Record<string, unknown>> = {},
): MazeRunPiece | FreezeRefusal {
  const kind = marker.piece === "game-run" ? "game-run" : "maze-run";
  const done = new Set(completed);
  if (!done.has(marker.fixStep)) {
    return { refused: "not_finished", message: "Finish the last level first." };
  }
  const levels = lesson.tasks
    .filter((t) => LEVEL_STAGES[kind].has(t.stageType ?? "") && done.has(t.id))
    .map((t) => {
      const maze = kind === "maze-run";
      // Drawing levels (Tiny) have no goal to reach, so any replay stands.
      const sc = (t.stageConfig ?? {}) as { drawFree?: unknown; drawTarget?: unknown };
      const needsGoal = maze && !sc.drawFree && !sc.drawTarget;
      let pick: { n: { blocks: number; loops: number; decisions: number }; replay: ReturnType<typeof replayOn> } | null = null;
      for (const [program, won] of [[solved[t.id], true], [programs[t.id], false]] as const) {
        // A solved level always has at least one block the child placed, so an
        // empty save is not the program that solved it: try the next one.
        const c = countBlocks(program);
        if (!c || c.blocks === 0) continue;
        const replay = maze ? replayOn(t.stageConfig, program) : null;
        // A replay that misses the goal shows this isn't the solving program.
        if (replay && needsGoal && !replay.reached) continue;
        // A program the replay can't read: a stamped win is still the solving
        // one (counts, no path); a plain last canvas can't be checked, so its
        // counts stand as before and it gets no path either.
        pick = { n: c, replay: won || replay ? replay : null };
        break;
      }
      return {
        taskId: t.id, title: stripPictographs(t.title ?? t.id),
        blocks: pick?.n.blocks ?? null, loops: pick?.n.loops ?? null, decisions: pick?.n.decisions ?? null,
        board: maze ? boardOf(t.stageConfig) : null,
        replay: pick?.replay ?? null,
      };
    });
  return { ...base(lesson, marker, completed, now, conceptTitle), kind, levels };
}

// ── python-output (the times-table machine) ──────────────────────────────────

const CODE_MAX_LINES = 60;
const CODE_MAX_CHARS = 3000;
const OUTPUT_MAX = 600;

/** `saved` is the lesson's saved state (`extra`): the step's program is in
 *  codeBuffers[fixStep] and its last run in codeRuns[fixStep]. The child must
 *  have run it, so the output is real. */
export function freezePythonOutput(
  lesson: LessonForFreeze,
  marker: PortfolioMarker,
  completed: readonly string[],
  saved: { codeBuffers?: Record<string, string>; codeRuns?: Record<string, { ok?: boolean | null; out?: string }> } | null,
  now: string,
  conceptTitle: ConceptTitle,
): PythonOutputPiece | FreezeRefusal {
  if (!new Set(completed).has(marker.fixStep)) {
    return { refused: "not_finished", message: "Finish the machine first." };
  }
  const code = saved?.codeBuffers?.[marker.fixStep];
  const run = saved?.codeRuns?.[marker.fixStep];
  if (typeof code !== "string" || !code.trim() || !run) {
    return { refused: "no_wall_copy", message: "Run your machine once more, then send it." };
  }
  let lines = code.replace(/\r\n?/g, "\n").split("\n");
  if (lines.length > CODE_MAX_LINES) lines = [...lines.slice(0, CODE_MAX_LINES), "# …"];
  let shown = lines.join("\n");
  if (shown.length > CODE_MAX_CHARS) shown = `${shown.slice(0, CODE_MAX_CHARS - 2)}…`;
  const out = (run.out ?? "").slice(-OUTPUT_MAX);
  return {
    ...base(lesson, marker, completed, now, conceptTitle),
    kind: "python-output",
    code: shown,
    output: out,
    passed: typeof run.ok === "boolean" ? run.ok : null,
  };
}

// ── comic (the hero comic) ─────────────────────────────────────────────────

/** `page` is the comic page the lesson saved (`source.output`), already copied
 *  by the caller into frozen storage and named by its sha256. The hero's name
 *  is dropped when it is the child's own name: a child often names the hero
 *  after themselves, and the wall shows a wall name only. */
export function freezeComic(
  lesson: LessonForFreeze,
  marker: PortfolioMarker,
  completed: readonly string[],
  input: { page: { ref: string; mime: string } | null; heroName?: string | null; ownNames: readonly string[] },
  now: string,
  conceptTitle: ConceptTitle,
): ComicPiece | FreezeRefusal {
  if (!new Set(completed).has(marker.fixStep)) {
    return { refused: "not_finished", message: "Finish your comic first." };
  }
  if (!input.page || !/^image\/(png|jpeg|webp)$/.test(input.page.mime)) {
    return { refused: "no_wall_copy", message: "Run the step that builds your comic page once more." };
  }
  const raw = (input.heroName ?? "").replace(/\s+/g, " ").trim().slice(0, 24);
  const heroName = raw && !namesIn(raw, input.ownNames).length ? raw : null;
  return { ...base(lesson, marker, completed, now, conceptTitle), kind: "comic", image: input.page, heroName };
}

// ── sheet (Grades 6-8 agent card / results sheet, D19) ───────────────────────

/** Per-lesson label allowlist (RULINGS R32). Only these lines are frozen, in
 *  this order; the agent card's "For" names a real person and is hidden by rule. */
export const SHEET_LABELS: Record<string, { labels: string[]; hiddenByRule: string[] }> = {
  "agent-l10-handover": {
    labels: ["For", "Job", "Not doing", "Steps", "Always asks", "Runs alone", "When wrong", "If broken"],
    hiddenByRule: ["For"],
  },
  "m8-l10-ship-day": {
    labels: ["What it does", "Tested on", "Pass rate", "How it is graded", "How much it wobbles", "What it costs", "When it breaks", "Where it fails"],
    hiddenByRule: [],
  },
};
const SHEET_VALUE_MAX = 300;

/** `wallCopy` is the parsed `source.output` file (`*_final.json`): an object of
 *  label → value, or a list of [label, value] pairs. */
export function freezeSheet(
  lesson: LessonForFreeze,
  marker: PortfolioMarker,
  completed: readonly string[],
  wallCopy: unknown,
  now: string,
  conceptTitle: ConceptTitle,
): SheetPiece | FreezeRefusal {
  if (!new Set(completed).has(marker.fixStep)) {
    return { refused: "not_finished", message: "Finish the last step first." };
  }
  if (wallCopy == null) {
    return { refused: "no_wall_copy", message: "Run the print step once more to make your wall copy." };
  }
  const spec = SHEET_LABELS[lesson.id];
  if (!spec) return { refused: "bad_wall_copy", message: "This sheet can't go on the wall yet." };
  const pairs: [string, unknown][] = Array.isArray(wallCopy)
    ? (wallCopy as unknown[]).filter((p): p is [string, unknown] => Array.isArray(p) && typeof p[0] === "string")
    : typeof wallCopy === "object"
      ? Object.entries(wallCopy as Record<string, unknown>)
      : [];
  const byLabel = new Map(pairs.map(([k, v]) => [k.trim().toLowerCase(), v]));
  const fields = spec.labels
    .filter((label) => byLabel.has(label.toLowerCase()))
    .map((label) => {
      const raw = String(byLabel.get(label.toLowerCase()) ?? "").replace(/\s+/g, " ").trim();
      const value = [...raw].length > SHEET_VALUE_MAX ? [...raw].slice(0, SHEET_VALUE_MAX - 1).join("") + "…" : raw;
      return spec.hiddenByRule.includes(label) ? { label, value, hidden: "rule" as const } : { label, value };
    })
    .filter((f) => f.value);
  if (!fields.length) return { refused: "bad_wall_copy", message: "Your wall copy is empty. Run the print step once more." };
  return { ...base(lesson, marker, completed, now, conceptTitle), kind: "sheet", fields };
}

/** What the public may see of a sheet: hidden lines keep their label only. */
export function projectSheetForPublic(piece: SheetPiece, teacherHidden: readonly string[]): SheetPiece {
  return {
    ...piece,
    fields: piece.fields.map((f) =>
      f.hidden === "rule" || teacherHidden.includes(f.label)
        ? { label: f.label, value: "", hidden: f.hidden ?? ("teacher" as const) }
        : f,
    ),
  };
}

// ── web-app (the planner) ───────────────────────────────────────────────────

const WEB_FILE_MAX = 20_000;
const WEB_TOTAL_MAX = 40_000;

/** What a block-built planner never contains and a wall app must not: a way to
 *  reach or show another site. The frame's sandbox and CSP are the real walls
 *  (WebAppView); this refuses the obvious cases at send, so the teacher and the
 *  parent are never asked to approve them. */
const OFF_WALL: [RegExp, string][] = [
  [/:\/\/|(?:src|href|action)\s*=\s*["']?\s*\/\//i, "a link to another website"],
  [/<\s*(?:iframe|frame|object|embed|base|a|img|video|audio|source|link(?![^>]*style\.css))\b/i, "a link or a picture from somewhere else"],
  [/http-equiv|\bsrcdoc\b|\blocation\s*[.=[]|\.\s*location\b|\bwindow\s*\.\s*open\b|\bdocument\s*\.\s*write|\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\bimport\s*\(|\beval\s*\(/i, "code that reaches outside the app"],
  // Case-sensitive: every planner has `function (e)`.
  [/\bFunction\s*\(|\bnew\s+Function\b/, "code that reaches outside the app"],
];

/** The pieces of the web app's text that would keep it off the wall. */
export function offWallReasons(text: string): string[] {
  return OFF_WALL.filter(([re]) => re.test(text)).map(([, why]) => why);
}

/** `saved` is the lesson's saved state (`extra`): codeBuffers holds each file
 *  by NAME (runtime:"web"), and characterSheet the child's picks. A
 *  placeholder still in a file is filled the way the phone preview fills it. */
export function freezeWebApp(
  lesson: LessonForFreeze,
  marker: PortfolioMarker,
  completed: readonly string[],
  saved: { codeBuffers?: Record<string, string>; characterSheet?: Record<string, string> } | null,
  ownNames: readonly string[],
  now: string,
  conceptTitle: ConceptTitle,
): WebAppPiece | FreezeRefusal {
  if (!new Set(completed).has(marker.fixStep)) {
    return { refused: "not_finished", message: "Finish building your app first." };
  }
  const buffers = saved?.codeBuffers ?? {};
  const raw = (lesson.files ?? []).map((f) => ({ name: f.name, language: f.language, text: buffers[f.name] ?? "" }));
  const html = raw.find((f) => f.name === "index.html");
  if (!html || !html.text.trim()) {
    return { refused: "no_wall_copy", message: "Open your app once more, then send it." };
  }
  const files = fillPreviewPlaceholders(raw, previewDefaults(lesson.tasks), saved?.characterSheet ?? {})
    .map((f) => ({ ...f, text: f.text.replace(/\r\n?/g, "\n") }));
  const all = files.map((f) => f.text).join("\n");
  if (files.some((f) => f.text.length > WEB_FILE_MAX) || all.length > WEB_TOTAL_MAX) {
    return { refused: "bad_wall_copy", message: "Your app is too big for the wall." };
  }
  const why = offWallReasons(all);
  if (why.length) {
    return { refused: "bad_wall_copy", message: `Your app has ${why[0]}, and the wall can't show that. Take it out, then send it.` };
  }
  if (namesIn(all, ownNames).length) {
    return { refused: "own_name", message: "Your app shows your real name. Change those words in your blocks, then send it. Your wall only uses your wall name." };
  }
  return { ...base(lesson, marker, completed, now, conceptTitle), kind: "web-app", files };
}
