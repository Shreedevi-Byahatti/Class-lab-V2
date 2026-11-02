/**
 * The Mistake Log (Grades 6-8, Quiz Master): what Quiz Master got wrong, kept
 * by the child across every lesson. Rules live in lib/agent/mistakeLog.ts
 * (pure, tested); this file renders them.
 *
 *  - MistakeLogChip: the always-visible "📓 N" header chip; tapping it opens
 *    the whole log (every Quiz Master lesson, oldest first).
 *  - MistakeAdd: one tap on a real reply, one tap on what was wrong.
 *  - LastReplies: the replies of this step's latest Run, each one loggable.
 */
import { useMemo, useState } from "react";
import { useStore } from "@/store";
import {
  addMistake,
  mergeLogs,
  normOutput,
  setMistakeStatus,
  statusLine,
  KIND_LABEL,
  STATUS_ICON,
  STATUS_LABEL,
  type MistakeKind,
  type MistakeStatus,
} from "@/lib/agent/mistakeLog";

const INK = "#1f2937";
const MUTED = "#5b6475";
const LINE = "#e6e3f0";
const ACCENT = "#6d28d9";

/** "agent-l3-…" → "Lesson 3"; "m8-l2-…" → "Module 8 Lesson 2". */
export function lessonLabel(id: string): string | undefined {
  const m7 = /^agent-l(\d+)-/.exec(id);
  if (m7) return `Lesson ${m7[1]}`;
  const m8 = /^m8-l(\d+)-/.exec(id);
  return m8 ? `Module 8 Lesson ${m8[1]}` : undefined;
}

const SOURCE_NOTE = { fixture: "Development fixture: not a real recording", recorded: "Recorded reply", live: "Live reply" } as const;

export function MistakeAdd({ projectId, taskId, output, replySource, suggested }: {
  projectId: string;
  taskId: string;
  output: string;
  replySource: "recorded" | "fixture" | "live";
  suggested?: MistakeKind;
}) {
  const update = useStore((s) => s.agentLabUpdate);
  const logged = useStore((s) => (s.projects[projectId]?.agentLab?.mistakes ?? []).some((m) => m.output === normOutput(output)));
  const [open, setOpen] = useState(false);
  if (logged) return <span data-testid="qm-mistake-added" style={{ fontSize: 12, color: "#065f46", fontWeight: 700 }}>📓 On your Mistake Log</span>;
  if (!open) {
    return (
      <button type="button" data-testid="qm-mistake-add" onClick={() => setOpen(true)} style={{ fontSize: 12, fontWeight: 700, color: ACCENT, border: `1px solid #ddd6fe`, background: "#fff", borderRadius: 999, padding: "2px 10px" }}>
        📓 Add to Mistake Log
      </button>
    );
  }
  const kinds = Object.keys(KIND_LABEL) as MistakeKind[];
  const ordered = suggested ? [suggested, ...kinds.filter((k) => k !== suggested)] : kinds;
  return (
    <div data-testid="qm-mistake-kinds">
      <div style={{ fontSize: 12, color: MUTED, marginBottom: 4 }}>What was wrong?</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
        {ordered.map((k) => (
          <button
            key={k}
            type="button"
            data-testid={`qm-mistake-kind-${k}`}
            onClick={() => {
              update(projectId, (l) => ({ ...l, mistakes: addMistake(l.mistakes, { lessonId: projectId, taskId, output, kind: k, replySource }) }));
              setOpen(false);
            }}
            style={{ fontSize: 12, border: `1px solid ${LINE}`, background: "#fff", borderRadius: 999, padding: "2px 8px", color: INK }}
          >
            {KIND_LABEL[k]}
          </button>
        ))}
        <button type="button" onClick={() => setOpen(false)} style={{ fontSize: 12, color: MUTED, padding: "2px 6px" }}>Cancel</button>
      </div>
    </div>
  );
}

/** The latest Run's replies for this step, each one loggable. */
export function LastReplies({ projectId, taskId }: { projectId: string; taskId: string }) {
  const runs = useStore((s) => s.projects[projectId]?.agentLab?.runs);
  const run = useMemo(() => [...(runs ?? [])].reverse().find((r) => r.taskId === taskId && r.replies.length > 0), [runs, taskId]);
  const [open, setOpen] = useState(false);
  if (!run) return null;
  // Collapsed to one line until asked for: a panel above may already show
  // these replies, and the rail must not repeat them unprompted.
  if (!open) {
    return (
      <button type="button" data-testid="qm-last-replies-open" onClick={() => setOpen(true)} style={{ display: "block", width: "100%", textAlign: "left", marginTop: 8, fontSize: 12.5, fontWeight: 700, color: ACCENT, background: "#fff", border: `1px solid ${LINE}`, borderRadius: 12, padding: "8px 10px" }}>
        📓 Did Quiz Master get something wrong? Log a reply
      </button>
    );
  }
  return (
    <section data-testid="qm-last-replies" style={{ background: "#fff", border: `1px solid ${LINE}`, borderRadius: 12, padding: "8px 10px", marginTop: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: INK }}>Did Quiz Master get something wrong?</div>
        <button type="button" onClick={() => setOpen(false)} style={{ fontSize: 12, color: MUTED }}>Hide</button>
      </div>
      {run.replies.slice(0, 10).map((r, i) => (
        <div key={`${run.id}-${i}`} style={{ borderTop: i ? `1px solid ${LINE}` : undefined, padding: "6px 0" }}>
          <div style={{ fontSize: 12.5, color: INK, fontFamily: "ui-monospace, monospace", whiteSpace: "pre-wrap", maxHeight: 72, overflow: "auto" }}>{r.text}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
            <MistakeAdd projectId={projectId} taskId={taskId} output={r.text} replySource={r.source === "fixture" ? "fixture" : run.mode === "LIVE" ? "live" : "recorded"} />
            <span style={{ fontSize: 11, color: MUTED }}>{r.source === "fixture" ? SOURCE_NOTE.fixture : run.mode === "LIVE" ? SOURCE_NOTE.live : SOURCE_NOTE.recorded}</span>
          </div>
        </div>
      ))}
    </section>
  );
}

/** The always-visible header chip, and the whole log behind it. */
/** `openUp`: the chip sits in a board's bottom band (Quiz Master L1), so the
 *  panel opens upward from it and stays inside the board (G1-5 review: it
 *  opened downward, off the bottom of the screen). */
export function MistakeLogChip({ projectId, allowStatus = true, openUp = false }: { projectId: string; allowStatus?: boolean; openUp?: boolean }) {
  const projects = useStore((s) => s.projects);
  const update = useStore((s) => s.agentLabUpdate);
  const log = useMemo(() => mergeLogs(Object.values(projects).map((p) => p?.agentLab?.mistakes)), [projects]);
  const [open, setOpen] = useState(false);
  const setStatus = (lessonId: string, id: string, status: MistakeStatus) =>
    update(lessonId, (l) => ({ ...l, mistakes: setMistakeStatus(l.mistakes, id, status, projectId) }));

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        data-testid="qm-mistake-chip"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{ fontSize: 12, fontWeight: 800, color: "#4c1d95", background: "#f5f3ff", border: "1px solid #ddd6fe", borderRadius: 999, padding: "2px 10px" }}
      >
        📓 {log.length} <span style={{ fontWeight: 600 }}>Mistake Log</span>
      </button>
      {open && (
        <div
          data-testid="qm-mistake-log"
          role="dialog"
          aria-label="Mistake Log"
          style={{ position: "absolute", ...(openUp ? { left: 0, bottom: "calc(100% + 6px)" } : { right: 0, top: "calc(100% + 6px)" }), zIndex: 40, width: "min(380px, 90vw)", maxHeight: openUp ? "min(60vh, 420px)" : "60vh", overflowY: "auto", background: "#fff", border: `1px solid ${LINE}`, borderRadius: 12, boxShadow: "0 10px 30px rgba(31,41,55,0.18)", padding: 10 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
            <b style={{ fontSize: 13, color: INK }}>Mistake Log</b>
            <button type="button" onClick={() => setOpen(false)} style={{ fontSize: 12, color: MUTED }}>Close</button>
          </div>
          {!log.length && <div style={{ fontSize: 12.5, color: MUTED }}>Nothing yet. When you catch Quiz Master being wrong, it goes here.</div>}
          {log.map((e) => (
            <div key={`${e.lessonId}/${e.id}`} data-testid="qm-mistake-entry" style={{ borderTop: `1px solid ${LINE}`, padding: "8px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 6, fontSize: 12 }}>
                <b style={{ color: INK }}>{KIND_LABEL[e.kind]}</b>
                <span style={{ color: MUTED }}>{lessonLabel(e.lessonId) ?? ""}</span>
              </div>
              <div style={{ fontSize: 12.5, color: INK, fontFamily: "ui-monospace, monospace", whiteSpace: "pre-wrap", margin: "4px 0", maxHeight: 64, overflow: "auto" }}>{e.output}</div>
              {e.bookSays && <div data-testid="qm-mistake-book" style={{ fontSize: 12.5, color: INK, margin: "0 0 4px" }}>📖 The book says: {e.bookSays}</div>}
              <div style={{ fontSize: 11, color: MUTED, marginBottom: 4 }}>{SOURCE_NOTE[e.replySource]}{e.example ? " · an example you checked" : ""}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                <span data-testid="qm-mistake-status" style={{ fontSize: 12, fontWeight: 700, color: INK, marginRight: 4 }}>{statusLine(e, lessonLabel)}</span>
                {/* Status changes need proof from a later lesson (a fix or a code
                    check); where none exists yet, the status is shown, not set. */}
                {allowStatus && (["still", "fixed", "caught"] as MistakeStatus[]).filter((s) => s !== e.status).map((s) => (
                  <button key={s} type="button" data-testid={`qm-mistake-set-${s}`} onClick={() => setStatus(e.lessonId, e.id, s)} style={{ fontSize: 11.5, border: `1px solid ${LINE}`, borderRadius: 999, padding: "1px 8px", color: INK, background: "#fff" }}>
                    {STATUS_ICON[s]} {STATUS_LABEL[s]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
