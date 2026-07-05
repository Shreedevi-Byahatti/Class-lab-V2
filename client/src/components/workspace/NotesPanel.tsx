import { useEffect, useRef, useState } from "react";
import { useStore } from "@/store";

/**
 * Per-task scratchpad. No bordered header — the Step dropdown + Clear button
 * float in the top-right of the textarea area so we save vertical space.
 * Whiteboard snapshots get appended as `![…](data:image/png;base64,…)` blocks;
 * since the textarea can't render images inline, the markdown stays as text
 * but is preserved for any downstream Notes viewer.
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
  // sync external (snapshot append) → local draft when task switches or upstream changes
  useEffect(() => { setDraft(value); /* eslint-disable-next-line */ }, [selectedTaskId, value]);

  // Debounced commit (300ms) so we don't thrash the store on every keystroke.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (draft === value) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotes(projectId, selectedTaskId, draft), 300);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [draft, value, projectId, selectedTaskId, setNotes]);

  function clear() {
    if (!draft) return;
    if (!confirm("Clear notes for this step?")) return;
    setDraft("");
  }

  // Kids' Blockly lessons (Tiny + Robo): transparent so the parent's light
  // rounded box shows through.
  const l1 = /^tiny-l\d/.test(projectId) || projectId === "robo-big-day-out";
  return (
    <div className="h-full relative" style={{ background: l1 ? "transparent" : "var(--panel-bg)" }}>
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={`Jot down what you tried, what worked, what didn't.\n\nUse the LabBoard tab → 📸 Snap to drop sketches in here.`}
        className="w-full h-full resize-none outline-none bg-transparent text-[13px] leading-relaxed pl-3 pr-3 pt-9 pb-3 font-mono"
        style={{ color: l1 ? "#4a4f63" : "var(--ctp-text)" }}
      />

      {/* Floating step selector + clear, inside the content area */}
      <div className="absolute top-1.5 right-2 flex items-center gap-1 pointer-events-none">
        <select
          value={selectedTaskId}
          onChange={(e) => setSelectedTaskId(e.target.value)}
          className="select-bare font-semibold rounded outline-none pointer-events-auto"
          style={{
            background: "var(--ctp-mantle)",
            color: "var(--ctp-text)",
            border: "1px solid var(--ctp-surface0)",
            maxWidth: 180,
            fontSize: 11,
            padding: "2px 6px",
            height: 22,
            lineHeight: "16px",
          }}
          title="Notes for…"
        >
          {tasks.map((t) => (
            <option
              key={t.id}
              value={t.id}
              style={{ color: "var(--ctp-text)", background: "var(--ctp-mantle)", fontSize: 13 }}
              title={t.title}
            >
              {t.title.length > 20 ? `${t.title.slice(0, 20)}…` : t.title}
            </option>
          ))}
        </select>
        <button
          onClick={clear}
          disabled={!draft}
          className="font-medium rounded transition-colors pointer-events-auto disabled:opacity-30"
          style={{
            color: "var(--ctp-subtext0)",
            fontSize: 9,
            padding: "1px 6px",
            height: 18,
            lineHeight: "16px",
          }}
          onMouseEnter={(e) => { if (!e.currentTarget.disabled) { e.currentTarget.style.color = "var(--ctp-text)"; e.currentTarget.style.background = "var(--ctp-surface0)"; } }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; e.currentTarget.style.background = "transparent"; }}
        >
          Clear
        </button>
      </div>
    </div>
  );
}
