import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/store";

/**
 * Per-task scratchpad. The dropdown lets the student jump between tasks
 * without losing what they've jotted down on each. Whiteboard snapshots
 * auto-append as ![…](data:image/png;base64,…) blocks so they appear inline.
 */
export function NotesPanel({
  projectId,
  tasks,
  defaultTaskId,
}: {
  projectId: string;
  tasks: { id: string; title: string }[];
  defaultTaskId?: string;
}) {
  const project = useStore((s) => s.projects[projectId]);
  const setNotes = useStore((s) => s.setNotes);
  // The Notes dropdown is independent from the lesson sidebar's currentTaskId
  // — the student might be browsing notes for an earlier step without leaving
  // the task they're working on.
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    defaultTaskId ?? tasks[0]?.id ?? "",
  );
  useEffect(() => {
    if (defaultTaskId && defaultTaskId !== selectedTaskId) setSelectedTaskId(defaultTaskId);
    // intentionally only react to defaultTaskId — picking from the dropdown
    // shouldn't yank you back when the lesson task changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultTaskId]);

  const value = project?.notesPerTask?.[selectedTaskId] ?? "";
  const [draft, setDraft] = useState(value);
  // sync external (snapshot append) → local draft when task switches
  useEffect(() => { setDraft(value); /* eslint-disable-next-line */ }, [selectedTaskId, value]);

  // Debounced commit (300ms) so we don't thrash the store on every keystroke.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (draft === value) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotes(projectId, selectedTaskId, draft), 300);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [draft, value, projectId, selectedTaskId, setNotes]);

  // Inline-render markdown-ish content with image embeds so snapshots are visible.
  const preview = useMemo(() => renderNotes(draft), [draft]);
  const [mode, setMode] = useState<"edit" | "preview">(value.includes("![") ? "preview" : "edit");

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--ctp-base)" }}>
      {/* Header — task selector + view-mode toggle.
       *  No "Notes" label here because the parent tab strip already says it. */}
      <div
        className="px-3 py-1.5 flex items-center gap-2 shrink-0"
        style={{ borderBottom: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}
      >
        <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: "var(--ctp-overlay1)" }}>
          Step
        </span>
        <select
          value={selectedTaskId}
          onChange={(e) => setSelectedTaskId(e.target.value)}
          className="text-[11px] font-semibold px-2 py-1 rounded outline-none"
          style={{
            background: "var(--ctp-surface0)",
            color: "var(--ctp-text)",
            border: "1px solid var(--ctp-surface1)",
          }}
        >
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>{t.title}</option>
          ))}
        </select>
        <div className="flex-1" />
        <div
          className="text-[10px] inline-flex rounded overflow-hidden"
          style={{ border: "1px solid var(--ctp-surface0)" }}
        >
          <ModeBtn label="Edit" active={mode === "edit"} onClick={() => setMode("edit")} />
          <ModeBtn label="Preview" active={mode === "preview"} onClick={() => setMode("preview")} />
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {mode === "edit" ? (
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Jot down what you tried, what worked, what didn't.\n\nUse the Whiteboard tab → 📸 Snap to drop sketches here as images."
            className="w-full h-full resize-none outline-none bg-transparent text-[13px] leading-relaxed p-3 font-mono"
            style={{ color: "var(--ctp-text)", minHeight: "100%" }}
          />
        ) : (
          <div className="p-4 text-[13px] leading-relaxed" style={{ color: "var(--ctp-subtext1)" }}>
            {draft.trim() ? preview : <EmptyHint />}
          </div>
        )}
      </div>
    </div>
  );
}

function ModeBtn({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="px-2 py-0.5 text-[10px] font-bold transition-colors"
      style={{
        background: active ? "var(--ctp-mauve)" : "transparent",
        color: active ? "var(--ctp-crust)" : "var(--ctp-subtext0)",
      }}
    >
      {label}
    </button>
  );
}

function EmptyHint() {
  return (
    <div className="text-center py-6" style={{ color: "var(--ctp-overlay1)" }}>
      <div className="text-3xl mb-2">📓</div>
      <div className="text-[12px]">
        Your notes for this step will show up here.
      </div>
    </div>
  );
}

/* Lightweight notes renderer: paragraphs + bold + inline code + images. */
function renderNotes(body: string): React.ReactNode {
  const blocks = body.split(/\n\n+/).filter((b) => b.trim().length > 0);
  return blocks.map((b, i) => {
    const imgs = [...b.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)];
    if (imgs.length > 0 && imgs.every((m) => m[0] === b.trim() || b.trim().startsWith(m[0]))) {
      return imgs.map((m, j) => (
        <img
          key={`${i}-${j}`}
          src={m[2]}
          alt={m[1]}
          className="max-w-full rounded-lg mb-3"
          style={{ border: "1px solid var(--ctp-surface0)" }}
        />
      ));
    }
    return <p key={i} className="mb-3 whitespace-pre-wrap">{renderInline(b)}</p>;
  });
}

function renderInline(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) out.push(<strong key={++key} style={{ color: "var(--ctp-text)" }}>{tok.slice(2, -2)}</strong>);
    else out.push(<code key={++key} className="font-mono text-[12px] px-1 py-0.5 rounded" style={{ background: "var(--ctp-surface0)", color: "var(--ctp-mauve)" }}>{tok.slice(1, -1)}</code>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
