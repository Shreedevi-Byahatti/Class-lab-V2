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
  /** The step's first teaching words: theory title/body or its first beat. */
  lookingAt?: { heading?: string; text?: string };
};

/** Stages where the child programs with blocks (lib/blockly/stages/registry.tsx). */
const BLOCK_STAGES = new Set(["maze", "sink", "workshop", "shootout", "archery", "world", "sprite"]);

/** Plain words for what kind of step this is. */
export function stepKind(task: PeekTask | undefined, opts: { codeLab: boolean; hasBlocks: boolean; quiz: boolean; file?: string }): string {
  if (!task) return "Not started";
  if (opts.quiz) return "Quiz";
  if (opts.file) return `Code: ${opts.file}`;
  const st = task.stepType ?? "";
  if (st === "story") return "Story";
  if (st === "unplugged") return "Paper activity (off screen)";
  if (st === "celebrate") return "Celebration";
  if (st === "learn" || st === "teach" || task.stageType === "teach") return "Learning slides";
  if (task.stageType === "doodle") return "Drawing bench";
  if ((opts.hasBlocks && !opts.codeLab) || BLOCK_STAGES.has(task.stageType ?? "")) return "BlockLab";
  if (task.stageType && task.stageType !== "teach") return "Board activity";
  if (opts.codeLab) return "Reading";
  return "Activity";
}

/** Pulls the step's own first words out of a lesson task (any shape the
 *  lesson files use: theory.title/body, or a first beat's term/text/caption). */
export function lookingAtOf(task: Record<string, unknown>): PeekTask["lookingAt"] {
  const theory = task.theory as { title?: string; body?: string; beats?: Record<string, any>[] } | undefined;
  const strip = (t?: string) => (t ? t.replace(/\*\*/g, "").replace(/\s+/g, " ").trim() : undefined);
  if (theory?.title || theory?.body) return { heading: strip(theory.title), text: strip(theory.body)?.slice(0, 280) };
  const beat = theory?.beats?.[0];
  if (beat) {
    const ex = beat.explainer as { term?: string; text?: string } | undefined;
    return {
      heading: strip(ex?.term ?? beat.title ?? beat.heading),
      text: strip(ex?.text ?? beat.caption ?? beat.say ?? beat.text)?.slice(0, 280),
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
 *  time order, so the last write per question wins). Lessons share step ids
 *  (tiny and robo "quick-check", "big-check"), so an answer counts only for the
 *  lesson it was given in. */
export function answersForStep<T extends QuizAnswer>(
  events: readonly { payload?: T | null }[],
  lessonId: string | null | undefined,
  taskId: string | null | undefined,
): ({ beatIndex: number } & T)[] {
  if (!lessonId || !taskId) return [];
  const byBeat = new Map<number, T>();
  for (const e of events) {
    const p = e.payload;
    if (!p || p.taskId !== taskId || p.projectId !== lessonId) continue;
    if (typeof p.beatIndex === "number") byBeat.set(p.beatIndex, p);
  }
  return [...byBeat.entries()].sort((a, b) => a[0] - b[0]).map(([beatIndex, p]) => ({ ...p, beatIndex }));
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
          <span style={{ color: "var(--ctp-subtext0)" }}>Their task: </span>{task.instructions.replace(/\*\*/g, "")}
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
export function CodeView({ buffers, preferKey, height }: { buffers: Record<string, string>; preferKey?: string | null; height: number }) {
  const keys = Object.keys(buffers);
  const initial = preferKey && keys.includes(preferKey) ? preferKey : keys[0];
  const [picked, setPicked] = useState<string | null>(null);
  const key = picked && keys.includes(picked) ? picked : initial;
  if (!key) return null;
  const label = (k: string) => (k.includes(".") ? k : `${k}.py`);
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
