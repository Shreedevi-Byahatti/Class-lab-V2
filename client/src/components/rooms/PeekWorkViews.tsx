// The teacher's live preview of one child, beyond blocks (docs/teacher-preview/PLAN.md,
// phase 1). The rule: the teacher never sees a blank box. Every step shows the
// first of: the child's own work (blocks, code), what the child is looking at
// (the step's own words), and what the child has done on it (time, runs, wins).
// Everything here reads data the panel already has: the child's saved state
// (live) and the lesson file. Teacher notes are never shown (teachers share
// their screens).
import { useState } from "react";

/** The few lesson fields the preview needs, per step. */
export type PeekTask = {
  id: string;
  title: string;
  instructions?: string;
  stepType?: string;
  stageType?: string;
  /** a block canvas inside a code lesson (planner, Times-Table Machine) */
  blockCanvas?: boolean;
  /** a board's own kind (stageConfig.kind), e.g. a Doodle "claim" board */
  boardKind?: string;
  /** the file's language in a code lesson (python unless it says otherwise) */
  language?: string;
  /** the step is a form the child fills in (character sheet: names, colours, picks) */
  form?: boolean;
  /** the choices this step saves into the child's character sheet */
  choiceFields?: ChoiceField[];
  /** The step's first teaching words: theory title/body or its first beat. */
  lookingAt?: { heading?: string; text?: string };
};

/** One saved choice: a character-sheet key and how to show its value. */
export type ChoiceField = { key: string; label: string; kind: "text" | "colour" | "striker" | "keeper"; names?: Record<string, string> };

/** Choices made by a lesson's picker interactions (components/concepts/LessonInteractions.tsx). */
const INTERACTION_CHOICES: Record<string, ChoiceField[]> = {
  "shootout-pick-player": [{ key: "strikerSheet", label: "Their striker", kind: "striker" }],
  "shootout-build-club": [
    { key: "keeperSheet", label: "Their keeper", kind: "keeper" },
    { key: "stadiumBg", label: "Their stadium", kind: "text", names: { classic: "Day", night: "Night", sunset: "Sunset" } },
  ],
};

/** The saved-choice fields a lesson step owns: a character-sheet form's fields,
 *  or a picker interaction in its slides. */
export function choiceFieldsOf(task: Record<string, unknown>): ChoiceField[] {
  const out: ChoiceField[] = [];
  const cta = task.cta as { action?: string; fields?: { key: string; label?: string; choices?: string[] }[] } | undefined;
  if (cta?.action === "character-sheet") {
    for (const f of cta.fields ?? []) {
      const colour = (f.choices ?? []).some((c) => /^#[0-9a-f]{6}$/i.test(c)) || /colou?r/i.test(f.key);
      out.push({ key: f.key, label: f.label ?? f.key, kind: colour ? "colour" : "text" });
    }
  }
  const beats = ((task.theory as { beats?: { interaction?: string }[] } | undefined)?.beats ?? []);
  const ids = [task.interaction, ...beats.map((b) => b.interaction)].filter((x): x is string => typeof x === "string");
  for (const id of ids) out.push(...(INTERACTION_CHOICES[id] ?? []));
  return out;
}

/** Stages where the child programs with blocks (lib/blockly/stages/registry.tsx). */
const BLOCK_STAGES = new Set(["maze", "sink", "workshop", "shootout", "archery", "world", "sprite"]);

/** Can the child build blocks on this step? Only then can a saved workspace be
 *  theirs: the server stamps whatever canvas is saved onto every step the child
 *  stands on, forms and reading pages included (Planner "Design your planner"). */
export function hasBlockSurface(task: PeekTask | undefined): boolean {
  return !!task && (!!task.blockCanvas || BLOCK_STAGES.has(task.stageType ?? ""));
}

/** The code files that belong on a step: none on story, slide or celebration
 *  pages; in step-file lessons only the files of this step and earlier ones
 *  (later files are seeded early and would spoil what comes next); a lesson's
 *  own project files (index.html …) and free files belong to every step. */
export function filesForStep(keys: readonly string[], task: PeekTask | undefined, order: readonly string[]): string[] {
  if (!task) return [...keys];
  const st = task.stepType ?? "";
  if (st === "story" || st === "celebrate" || task.stageType === "teach") return [];
  const at = order.indexOf(task.id);
  return keys.filter((k) => {
    const i = order.indexOf(k);
    return i < 0 || at < 0 || i <= at;
  });
}

/** Doodle boards where the child draws; the rest are choice / sorting boards. */
const DOODLE_DRAW_KINDS = new Set(["test", "learn", "demo", "teachone"]);

/** Plain words for what kind of step this is. A step's stage wins over its
 *  stepType: a "teach" step that opens a BlockLab build is a build. */
export function stepKind(task: PeekTask | undefined, opts: { codeLab: boolean; hasBlocks: boolean; quiz: boolean; file?: string }): string {
  if (!task) return "Not started";
  if (opts.quiz) return "Quiz";
  if (opts.file) return `Code: ${opts.file}`;
  const st = task.stepType ?? "";
  if (st === "story") return "Story";
  if (st === "unplugged") return "Paper activity (off screen)";
  if (st === "celebrate") return "Celebration";
  if (task.form) return "Form";
  if (task.blockCanvas || BLOCK_STAGES.has(task.stageType ?? "")) return "BlockLab";
  if (task.stageType === "doodle") {
    if (task.boardKind === "practice") return "Practice board";
    return DOODLE_DRAW_KINDS.has(task.boardKind ?? "") ? "Drawing bench" : "Choice board";
  }
  if (st === "learn" || st === "teach" || task.stageType === "teach") return "Learning slides";
  if (opts.hasBlocks && !opts.codeLab) return "BlockLab";
  if (task.stageType) return "Board activity";
  if (opts.codeLab) return "Reading";
  return "Activity";
}

/** Lesson text as plain words: no markdown marks, figures, images or code
 *  fences, and cut at a word with "…" rather than mid-word. */
export function plainText(t: string | undefined, max?: number): string | undefined {
  if (!t) return undefined;
  const s = t
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[\[[^\]]*\]\]/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)(\{[^}]*\})?/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return undefined;
  if (!max || s.length <= max) return s;
  const cut = s.slice(0, max);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.!?-]+$/, "")}…`;
}

/** A code file's name exactly as the child's editor spells it
 *  (pages/ProjectWorkspacePage.tsx: `${task.id}.py|js`; free files "code:<name>"). */
export function fileLabel(key: string, language?: string): string {
  if (key.startsWith("code:")) return key.slice("code:".length);
  if (key.includes(".")) return key;
  return `${key}.${(language ?? "python") === "python" ? "py" : "js"}`;
}

/** On the LIVE step, the saved live blocks can still be the previous step's
 *  program: lessons that keep a canvas per step open the step's own fresh canvas,
 *  but nothing is saved until the child changes it. Their per-step map (in the
 *  saved state) then has other steps but not this one. Lessons that carry one
 *  canvas forward (no per-step map) show what is really on screen. */
export function liveIsCarriedOver(liveTaskId: string | null, perStepMap: Record<string, unknown> | null | undefined): boolean {
  if (!liveTaskId || !perStepMap) return false;
  return Object.keys(perStepMap).length > 0 && perStepMap[liveTaskId] == null;
}

/** Pulls the step's own first words out of a lesson task (any shape the
 *  lesson files use: theory.title/body, or a first beat's term/text/caption). */
export function lookingAtOf(task: Record<string, unknown>): PeekTask["lookingAt"] {
  const theory = task.theory as { title?: string; body?: string; beats?: Record<string, any>[] } | undefined;
  const strip = (t?: string) => plainText(t);
  if (theory?.title || theory?.body) return { heading: strip(theory.title), text: plainText(theory.body, 280) };
  const beat = theory?.beats?.[0];
  if (beat) {
    const ex = beat.explainer as { term?: string; text?: string } | undefined;
    return {
      heading: strip(ex?.term ?? beat.title ?? beat.heading),
      text: plainText(ex?.text ?? beat.caption ?? beat.say ?? beat.text, 280),
    };
  }
  return undefined;
}

/** A Blockly workspace reduced to its program: block ids and canvas positions
 *  dropped, keys sorted, so two saves of the same program compare equal. */
export function programOf(ws: unknown): string {
  const strip = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(strip);
    if (!v || typeof v !== "object") return v;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v as object).sort()) {
      if (k === "id" || k === "x" || k === "y") continue;
      out[k] = strip((v as Record<string, unknown>)[k]);
    }
    return out;
  };
  const blocks = (ws as { blocks?: { blocks?: unknown[] } } | null)?.blocks?.blocks ?? [];
  return JSON.stringify(strip(blocks));
}

/** Only start blocks with nothing attached: "when green flag clicked", or the
 *  web canvas's empty page / style / script holders. */
function onlyBareHats(ws: unknown): boolean {
  const blocks = (ws as { blocks?: { blocks?: Record<string, unknown>[] } } | null)?.blocks?.blocks ?? [];
  return blocks.every((b) => /(^event_|_when_|^when_|^web_(page|style|script)$)/.test(String(b.type)) && !b.next && !b.inputs);
}

/** Each step's saved blocks: the child's own per-step map wins (their app stamps
 *  a step under the step its canvas belongs to); the server's map, which
 *  stamped whatever canvas a save carried, fills only the steps it lacks. */
export function mergedStepMap(
  server: Record<string, unknown> | null | undefined,
  child: Record<string, unknown> | null | undefined,
  /** in a per-step lesson, a step the server alone holds counts only when the
   *  child ran, won or finished it: rows saved before the fix carry stamped copies */
  worked?: (id: string) => boolean,
): Record<string, unknown> {
  const hasChild = !!child && Object.keys(child).length > 0;
  const fromServer = Object.entries(server ?? {}).filter(([id]) => !hasChild || !worked || worked(id) || child![id] != null);
  return { ...Object.fromEntries(fromServer), ...(child ?? {}) };
}

/** The step the live canvas belongs to differs from the live step: the child's
 *  app names it (blocksTaskId); older saves fall back to the per-step map test. */
export function liveCanvasIsAnotherStep(liveTaskId: string | null, blocksTaskId: string | undefined, perStepMap: Record<string, unknown> | null | undefined): boolean {
  if (!liveTaskId) return false;
  if (blocksTaskId) return blocksTaskId !== liveTaskId;
  return liveIsCarriedOver(liveTaskId, perStepMap);
}

/** A past step's saved blocks, or null. The server stamps the current workspace
 *  into blocks_by_task on every save, so a step the child only arrowed past holds
 *  a COPY of the step before it, or the step's untouched starter. It is the
 *  child's work when they ran, won or finished the step, or when it is their own
 *  building: not the starter, not bare start blocks, not the previous step's copy.
 *  Unrun work counts (on the workshop boards a Play costs money). */
export function stepSnapshot(
  id: string,
  p: {
    blocksByTask?: Record<string, unknown> | null;
    attempts: Record<string, number>;
    won: Set<string>;
    done: Set<string>;
    /** the steps in lesson order, to find the copy carried from the step before */
    order?: readonly string[];
    starter?: unknown;
  },
): unknown {
  const snap = p.blocksByTask?.[id] ?? null;
  if (snap == null) return null;
  if ((p.attempts[id] ?? 0) > 0 || p.won.has(id) || p.done.has(id)) return snap;
  if (onlyBareHats(snap)) return null;
  const program = programOf(snap);
  if (p.starter != null && program === programOf(p.starter)) return null;
  const at = p.order?.indexOf(id) ?? -1;
  for (let i = at - 1; i >= 0; i--) {
    const prev = p.blocksByTask?.[p.order![i]];
    if (prev == null) continue;
    return programOf(prev) === program ? null : snap;
  }
  return snap;
}

type QuizAnswer = { projectId?: string | null; taskId?: string | null; beatIndex?: number } & Record<string, unknown>;

/** The child's final answer per question on one step of one lesson (events in
 *  time order, so the last write per question wins), with the first try kept
 *  beside it: the first try is the score, the final answer is the practice. Lessons share step ids
 *  (tiny and robo "quick-check", "big-check"), so an answer counts only for the
 *  lesson it was given in. A COMMIT beat's pick is a prediction with no right
 *  answer (the client sends `commit: true`), so it is never a quiz answer and
 *  never reaches the review as a wrong one. */
export function answersForStep<T extends QuizAnswer>(
  events: readonly { payload?: T | null }[],
  lessonId: string | null | undefined,
  taskId: string | null | undefined,
): ({ beatIndex: number; firstTry: QuizFirstTry; submissions: number; retakes: number } & T)[] {
  if (!lessonId || !taskId) return [];
  type Sitting = { first?: T; final: T; n: number };
  const byBeat = new Map<number, { sig: string; sittings: Sitting[] }>();
  const seen = new Set<string>();
  for (const e of events) {
    const p = e.payload;
    if (!p || p.taskId !== taskId || p.projectId !== lessonId) continue;
    if (p.commit === true) continue;
    if (typeof p.beatIndex !== "number") continue;
    // the snapshot fetch and the live append can both carry one submission
    const dup = JSON.stringify(p);
    if (seen.has(dup)) continue;
    seen.add(dup);
    // A rewritten question at this index (a step revision) is a different
    // question: its answers start afresh, and the newest version is shown.
    const sig = `${typeof p.revision === "string" ? p.revision : ""}|${typeof p.question === "string" ? p.question : ""}`;
    let beat = byBeat.get(p.beatIndex);
    if (!beat || beat.sig !== sig) { beat = { sig, sittings: [] }; byBeat.set(p.beatIndex, beat); }
    const cur = beat.sittings[beat.sittings.length - 1];
    // A second try 1 is a retake (Refresh lesson, another device). A try 2
    // that arrives before its own try 1 (two independent posts) stays in its
    // sitting, so that try 1 still counts as the first.
    if (!cur || (p.attempt === 1 && cur.first)) { beat.sittings.push({ first: p.attempt === 1 ? p : undefined, final: p, n: 1 }); continue; }
    if (p.attempt === 1) cur.first = p;
    if (attemptOf(p) >= attemptOf(cur.final)) cur.final = p;
    cur.n++;
  }
  return [...byBeat.entries()].sort((a, b) => a[0] - b[0]).map(([beatIndex, { sittings }]) => {
    const last = sittings[sittings.length - 1];
    return { ...last.final, beatIndex, firstTry: firstTryOf(sittings[0].first), submissions: sittings.reduce((n, x) => n + x.n, 0), retakes: sittings.length - 1 };
  });
}
const attemptOf = (p: QuizAnswer): number => (typeof p.attempt === "number" ? p.attempt : 0);

/** Lessons whose quiz review scores the FIRST try (rubric 22). Every other
 *  lesson keeps the review copy teachers already know; the step/version
 *  grouping fixes in answersForStep apply to all. */
export const FIRST_TRY_LESSONS: ReadonlySet<string> = new Set(["doodle-l1-name-check"]);

/** The review line every other lesson has always shown (final answer). */
export function legacyRowNote(a: { correct?: boolean; revealed?: boolean; attempt?: number }): string {
  return a.revealed
    ? "Answer was revealed"
    : !a.correct
      ? `Wrong on try ${a.attempt ?? 1}`
      : a.attempt && a.attempt > 1
        ? `Got it on try ${a.attempt}`
        : "Right on the first try";
}

/** The teacher's one-line account of a question: the scored first try, then
 *  what happened after it, never a line that contradicts itself. */
export function quizRowNote(a: { firstTry: QuizFirstTry; submissions: number; retakes: number; correct?: boolean; revealed?: boolean; attempt?: number }): string {
  const first = !a.firstTry
    ? "First try not received"
    : a.firstTry.correct
      ? "Right on the first try"
      : `First try: ${plainText(a.firstTry.optionLabel) || "a wrong answer"} ✗`;
  const outcome = a.correct ? "right" : a.revealed ? "answer shown" : "wrong";
  if (a.retakes > 0) return `${first} · taken again ${a.retakes === 1 ? "once" : `${a.retakes} times`}, last: ${outcome} on try ${a.attempt ?? 1}`;
  // one received answer that WAS the first try: nothing more to say
  if (a.firstTry?.correct || (a.firstTry && a.submissions <= 1)) return first;
  if (a.revealed) return `${first} · then the answer was shown`;
  return a.correct ? `${first} · got it on try ${a.attempt ?? a.submissions}` : `${first} · still wrong on try ${a.attempt ?? a.submissions}`;
}

/** The SCORED attempt: the child's first try 1 the teacher received for this
 *  version of the question. Without one (events are best-effort, and the
 *  fetch is capped) it is reported as missing, never guessed. */
export type QuizFirstTry = { correct: boolean; optionLabel: string } | null;
function firstTryOf(p: QuizAnswer | undefined): QuizFirstTry {
  if (!p || p.attempt !== 1) return null;
  return { correct: p.correct === true, optionLabel: typeof p.optionLabel === "string" ? p.optionLabel : "" };
}

function ago(iso?: string): string | null {
  if (!iso) return null;
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
}

function fmt(ms?: number): string | null {
  if (!ms || ms < 1000) return null;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return s % 60 ? `${m}m ${s % 60}s` : `${m}m`;
}

/** Always on top: where the child is and how long they've been there. */
export function NowBar({ kind, timeOnStep, tries, won, updatedAt }: {
  kind: string;
  timeOnStep?: number;
  tries?: number;
  won?: boolean;
  updatedAt?: string;
}) {
  const bits = [
    kind,
    fmt(timeOnStep) ? `⏱ ${fmt(timeOnStep)} on this step` : null,
    tries ? `${tries} ${tries === 1 ? "run" : "runs"}` : null,
    won ? "✓ solved" : null,
    ago(updatedAt) ? `last active ${ago(updatedAt)}` : null,
  ].filter(Boolean);
  return (
    <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] mb-2 shrink-0" style={{ color: "var(--ctp-subtext0)" }} data-testid="peek-now">
      {bits.map((b, i) => (
        <span key={i} style={i === 0 ? { color: "var(--ctp-text)", fontWeight: 700 } : undefined}>
          {i > 0 ? "· " : ""}{b}
        </span>
      ))}
    </div>
  );
}

/** What the child is looking at on this step, from the lesson itself. Shown
 *  when the step has no saved work to draw, so the box is never empty. */
export function StepContent({ task, note, first }: { task: PeekTask | undefined; note?: string; first?: PeekTask }) {
  if (!task) {
    return (
      <Card testid="peek-step-content">
        <div className="text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>The student hasn't opened this lesson yet.</div>
        {first && (
          <div className="text-[12px] mt-2" style={{ color: "var(--ctp-text)" }}>
            <span style={{ color: "var(--ctp-subtext0)" }}>It opens with: </span>
            <b>{first.lookingAt?.heading ?? first.title}</b>
          </div>
        )}
      </Card>
    );
  }
  return (
    <Card testid="peek-step-content">
      <div className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "var(--ctp-subtext0)" }}>
        What they're looking at
      </div>
      <div className="text-[14px] font-bold" style={{ color: "var(--ctp-text)" }}>{task.lookingAt?.heading ?? task.title}</div>
      {task.lookingAt?.text && !sameWords(task.lookingAt.text, task.instructions) && (
        <div className="text-[12px] mt-1 leading-snug" style={{ color: "var(--ctp-subtext1)" }}>{task.lookingAt.text}</div>
      )}
      {task.instructions && (
        <div className="text-[12px] mt-2 leading-snug" style={{ color: "var(--ctp-text)" }}>
          <span style={{ color: "var(--ctp-subtext0)" }}>Their task: </span>{plainText(task.instructions)}
        </div>
      )}
      {note && <div className="text-[11px] mt-2 italic" style={{ color: "var(--ctp-overlay0)" }}>{note}</div>}
    </Card>
  );
}

/** The step's first words and its task often say the same thing (board steps:
 *  Buddy session review); show it once. "Same" = one contains the other's
 *  opening, ignoring case, punctuation and emoji. */
export function sameWords(a?: string, b?: string): boolean {
  if (!a || !b) return false;
  const norm = (t: string) => t.toLowerCase().replace(/\*\*/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const x = norm(a), y = norm(b);
  if (!x || !y) return false;
  const head = (t: string) => t.slice(0, Math.min(40, t.length));
  return x.includes(head(y)) || y.includes(head(x));
}

function Card({ children, testid }: { children: React.ReactNode; testid?: string }) {
  return (
    <div className="rounded-lg p-3" style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }} data-testid={testid}>
      {children}
    </div>
  );
}

/** The child's code, read-only, one tab per file, live. Opens on the current
 *  step's file when there is one. */
export function CodeView({ buffers, preferKey, height, names }: {
  buffers: Record<string, string>;
  preferKey?: string | null;
  height: number;
  /** display name per buffer key (fileLabel) */
  names?: Record<string, string>;
}) {
  const keys = Object.keys(buffers);
  const initial = preferKey && keys.includes(preferKey) ? preferKey : keys[0];
  const [picked, setPicked] = useState<string | null>(null);
  const key = picked && keys.includes(picked) ? picked : initial;
  if (!key) return null;
  const label = (k: string) => names?.[k] ?? fileLabel(k);
  const lines = (buffers[key] ?? "").split("\n");
  return (
    <div className="rounded-lg overflow-hidden flex flex-col" style={{ height, border: "1px solid var(--ctp-surface0)", background: "#1e1e2e" }} data-testid="peek-code">
      <div className="flex gap-1 overflow-x-auto shrink-0 px-1 pt-1" style={{ background: "var(--ctp-mantle)" }}>
        {keys.map((k) => (
          <button
            key={k}
            onClick={() => setPicked(k)}
            className="text-[11px] px-2 py-1 rounded-t shrink-0"
            style={k === key
              ? { background: "#1e1e2e", color: "var(--ctp-text)", fontWeight: 700 }
              : { color: "var(--ctp-subtext0)" }}
          >
            {label(k)}{k === preferKey ? " ●" : ""}
          </button>
        ))}
      </div>
      <pre className="flex-1 overflow-auto m-0 p-2 text-[12px] leading-[18px]" style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", color: "#cdd6f4" }}>
        {lines.map((l, i) => (
          <div key={i} className="flex">
            <span className="select-none pr-3 text-right shrink-0" style={{ width: 32, color: "#6c7086" }}>{i + 1}</span>
            <span className="whitespace-pre">{l || " "}</span>
          </div>
        ))}
      </pre>
    </div>
  );
}

/** A board the child finished (lib/teacherTrace BoardRecord): their picks in words. */
export function BoardRecordView({ record }: { record: { at: number; lines: string[] } }) {
  return (
    <Card testid="peek-board-record">
      <div className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "var(--ctp-subtext0)" }}>
        Their answers on this board · {ago(new Date(record.at).toISOString())}
      </div>
      <div className="flex flex-col gap-0.5">
        {record.lines.map((l, i) => <div key={i} className="text-[12px]" style={{ color: "var(--ctp-text)" }}>{l}</div>)}
      </div>
    </Card>
  );
}

/** A code step's last run, as the child saw it in their console: passed, not
 *  yet (with the check's reason), or the error, and the end of the output. */
export function LastRunView({ run, done }: { run: { n: number; at: number; ok: boolean | null; out?: string; error?: string; note?: string } | undefined; done?: boolean }) {
  if (!run) {
    // No record is NOT "never run": runs are only recorded from this update on,
    // and every child's earlier work has none (G1-5 verify: solved steps read
    // "Not run yet"). Say only what is known.
    return (
      <Card testid="peek-last-run">
        <div className="text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>
          {done ? "✓ This step is done. No run record to show (runs are recorded from now on)." : "No runs recorded on this step yet."}
        </div>
      </Card>
    );
  }
  const head = run.error ? "Error" : run.ok === true ? "✓ Passed this step's check" : run.ok === false ? "Not done yet" : "Ran";
  const tone = run.error ? "var(--ctp-red)" : run.ok === true ? "var(--ctp-green)" : run.ok === false ? "var(--ctp-peach)" : "var(--ctp-text)";
  return (
    <Card testid="peek-last-run">
      <div className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "var(--ctp-subtext0)" }}>
        Last run · {run.n} {run.n === 1 ? "run" : "runs"} · {ago(new Date(run.at).toISOString())}
      </div>
      <div className="text-[13px] font-bold" style={{ color: tone }}>{head}</div>
      {run.error && <div className="text-[12px] mt-1 font-mono" style={{ color: "var(--ctp-red)" }}>{run.error}</div>}
      {run.note && <div className="text-[12px] mt-1" style={{ color: "var(--ctp-text)" }}>{run.note}</div>}
      {run.out && (
        <pre className="mt-2 m-0 p-2 rounded text-[11px] leading-[16px] overflow-auto max-h-[140px] whitespace-pre-wrap"
             style={{ background: "#1e1e2e", color: "#cdd6f4", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
          {run.out}
        </pre>
      )}
    </Card>
  );
}

/** The child's Concy chat (the last messages their app saved). Its own tab, so
 *  it never shows on a shared screen unless the teacher opens it. */
export function ChatView({ messages }: { messages: { role: string; content: string }[] }) {
  if (messages.length === 0) {
    return <Card testid="peek-chat"><div className="text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>No Concy chat yet.</div></Card>;
  }
  return (
    <div className="flex flex-col gap-1.5" data-testid="peek-chat">
      {messages.slice(-12).map((m, i) => (
        <div
          key={i}
          className="rounded-lg px-2.5 py-1.5 text-[12px] leading-snug"
          style={m.role === "user"
            ? { alignSelf: "flex-end", maxWidth: "85%", background: "rgba(203,166,247,0.18)", color: "var(--ctp-text)" }
            : { alignSelf: "flex-start", maxWidth: "85%", background: "var(--ctp-mantle)", color: "var(--ctp-subtext1)" }}
        >
          <span className="text-[10px] font-bold block" style={{ color: "var(--ctp-subtext0)" }}>{m.role === "user" ? "Student" : "Concy"}</span>
          {m.content.length > 400 ? `${m.content.slice(0, 400)}…` : m.content}
        </div>
      ))}
    </div>
  );
}
