import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { apiReportBug } from "@/lib/api";
import { useStore } from "@/store";
import { buildCodeSnapshot, getReportContext } from "@/lib/reportContext";
import { canReportBugs } from "@/lib/roles";

/**
 * Report-a-problem. The rail button opens a small, on-brand modal: pick the
 * ONE area that's wrong (lesson text / picture / blocks / app / other), add an
 * optional note, send. Areas are plain-language and tuned to what actually
 * breaks in a ClassLab lesson, no generic-LMS sub-reason trees.
 *
 * Every report silently carries a reproducibility snapshot (lesson + step +
 * open beat, recent console errors, the kid's block program, run result, and
 * parsed device/browser/screen info) so triage knows where to look without
 * asking. Submit is fire-and-forget and never blocks the lesson.
 */

type Area = { id: string; emoji: string; label: string; hint: string; tile: string };

// One tap = where the problem is. The hint lists the common cases so a teacher
// doesn't need a second level of menus.
const AREAS: Area[] = [
  { id: "content", emoji: "📝", label: "Lesson text", hint: "Typo or wrong words", tile: "#efe9fd" },
  { id: "visual",  emoji: "🖼️", label: "Picture or maze", hint: "Art or layout looks off", tile: "#e3f0ff" },
  { id: "blocks",  emoji: "🧩", label: "Blocks or Run", hint: "Stuck or wrong result", tile: "#e4f8ec" },
  { id: "tech",    emoji: "⚠️", label: "App froze", hint: "Frozen, slow, crashed", tile: "#fdeede" },
  { id: "other",   emoji: "💬", label: "Something else", hint: "Anything that doesn't fit above", tile: "#eef0f4" },
];

const ACCENT = "#8839ef";

export function BugReportButton({
  projectId,
  taskId,
  stepLabel,
  activeTab,
  codeTabs,
}: {
  projectId: string;
  taskId?: string;
  stepLabel?: string;
  /** Which surface/tab is focused (id), so the report records where they were. */
  activeTab?: string;
  /** The open code files, so the report can carry what the child actually
   *  typed. Ids match the `codeBuffers` keys; filenames are the tab labels. */
  codeTabs?: { id: string; filename: string }[];
}) {
  const project = useStore((s) => s.projects[projectId]);
  const program = project?.appLabProjects?.[projectId]?.blocks;
  const [open, setOpen] = useState(false);
  const [areaId, setAreaId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const area = AREAS.find((a) => a.id === areaId) ?? null;
  const canSend = !!area;

  function close() {
    setOpen(false);
    window.setTimeout(() => { setAreaId(null); setMsg(""); setState("idle"); }, 180);
  }

  // Dismiss on Esc.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function submit() {
    if (!area || state === "sending") return;
    setState("sending");
    try {
      const won = !!taskId && !!project?.wonTaskIds?.includes(taskId);
      const completed = !!taskId && !!project?.completedTaskIds?.includes(taskId);
      await apiReportBug({
        category: area.id,
        message: msg.trim() || undefined,
        projectId,
        taskId,
        stepLabel,
        url: window.location.href,
        context: {
          ...getReportContext(),
          area_label: area.label,
          active_tab: activeTab ?? null,
          run_result: taskId ? (won ? "won" : completed ? "completed" : "not-solved") : null,
          // The kid's current block program, lets us re-run the exact failure.
          program: program ?? null,
          // …and the same thing for a code lesson: the source in the editor.
          // Without this a Python lesson reported `program: null` and nothing
          // else, so triage could not see the code that failed.
          code: buildCodeSnapshot(project?.codeBuffers, codeTabs, activeTab),
        },
      });
    } catch {
      /* fire-and-forget */
    }
    setState("done");
    window.setTimeout(close, 1200);
  }

  // Role gate, the reporter is for teachers/admins, hidden from students
  // (see lib/roles.ts). Hooks above always run; only the render is gated.
  if (!canReportBugs()) return null;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(true)}
        title="Report a problem"
        aria-label="Report a problem"
        className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg shrink-0 self-center ml-auto mr-1 transition-colors"
        style={{ color: open ? ACCENT : "#7b8194", background: open ? "#f4f1fb" : "transparent" }}
        onMouseEnter={(e) => { if (!open) e.currentTarget.style.background = "#f7f5fc"; }}
        onMouseLeave={(e) => { if (!open) e.currentTarget.style.background = "transparent"; }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M8 2l1.88 1.88M14.12 3.88L16 2M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" />
          <path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6z" />
          <path d="M12 20v-9M6.53 9C4.6 8.8 3 7.1 3 5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M20.97 5c0 2.1-1.6 3.8-3.5 4M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4" />
        </svg>
        <span className="text-[12px] font-bold whitespace-nowrap">Report</span>
      </button>

      {open && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
          style={{ background: "rgba(28,22,46,0.5)" }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Report a problem"
            className="w-full max-w-[528px] max-h-[88vh] overflow-y-auto thin-scroll rounded-[24px] animate-fab-pop"
            // colorScheme:light stops macOS dark mode from tinting the textarea
            // (and any control) dark-gray, the modal is always a light surface.
            style={{ background: "#ffffff", boxShadow: "0 24px 64px rgba(28,18,55,0.34)", colorScheme: "light" }}
          >
            {state === "done" ? (
              <div className="px-7 py-14 flex flex-col items-center text-center">
                <span className="flex items-center justify-center rounded-full" style={{ width: 56, height: 56, background: "#e6f7ee" }}>
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#22a05f" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <div className="mt-3 text-[18px] font-extrabold" style={{ color: "#2f2546" }}>Thanks, sent!</div>
                <div className="mt-1 text-[13px]" style={{ color: "#8b93a7" }}>We got your note and the page details.</div>
              </div>
            ) : (
              <div className="p-5">
                {/* Header */}
                <div className="relative flex items-center justify-center mb-1">
                  <h2 className="hero-text text-[21px] leading-tight" style={{ color: "#241b3d" }}>Report a problem</h2>
                  <button
                    onClick={close}
                    aria-label="Close"
                    className="absolute right-0 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-[#f3f0fa]"
                    style={{ color: "#5b5470" }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  </button>
                </div>
                <p className="text-center text-[13px] font-semibold mb-4" style={{ color: "#8b8aa0" }}>What's wrong on this step?</p>

                {/* Area grid, one tap. 2 columns keep the modal short; the
                 *  catch-all spans the bottom row. */}
                <div className="grid grid-cols-2 gap-2">
                  {AREAS.map((a) => {
                    const on = areaId === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setAreaId(a.id)}
                        className={`flex items-center gap-2.5 text-left rounded-2xl px-2.5 py-2.5 transition-all press-bounce ${a.id === "other" ? "col-span-2" : ""}`}
                        style={{
                          minHeight: 60,
                          background: on ? "#f7f3fe" : "#ffffff",
                          border: `1.5px solid ${on ? ACCENT : "#ece9f4"}`,
                          boxShadow: on ? "0 4px 14px rgba(136,57,239,0.12)" : "none",
                        }}
                      >
                        <span className="flex items-center justify-center rounded-xl shrink-0" style={{ width: 38, height: 38, background: a.tile, fontSize: 20 }} aria-hidden>
                          {a.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] font-extrabold leading-tight" style={{ color: on ? ACCENT : "#33384a" }}>{a.label}</span>
                          <span className="block text-[11px] leading-tight mt-0.5" style={{ color: "#9aa0b0" }}>{a.hint}</span>
                        </span>
                        <span className="shrink-0 w-[18px] h-[18px] rounded-full flex items-center justify-center" style={{ border: `2px solid ${on ? ACCENT : "#d7d3e4"}`, background: on ? ACCENT : "transparent" }} aria-hidden>
                          {on && (
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Optional note */}
                <textarea
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  rows={2}
                  placeholder="Add a note (optional)…"
                  className="mt-3 w-full resize-none rounded-xl px-3.5 py-2.5 text-[13px] outline-none focus:border-[#c9b8f0]"
                  style={{ background: "#ffffff", border: "1.5px solid #e7e2f2", color: "#3f4453" }}
                />

                {/* What we attach */}
                <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px]" style={{ color: "#a2a8b6" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
                  </svg>
                  We attach the step & device info automatically.
                </div>

                {/* Send */}
                <button
                  type="button"
                  onClick={submit}
                  disabled={!canSend || state === "sending"}
                  className="mt-4 w-full h-11 rounded-full text-[14px] font-extrabold transition-all press-bounce disabled:cursor-not-allowed"
                  style={{
                    background: canSend ? `linear-gradient(135deg, ${ACCENT}, #b15cf0)` : "#dcd9e6",
                    color: canSend ? "#ffffff" : "#9a96ac",
                    boxShadow: canSend ? "0 8px 20px rgba(136,57,239,0.32)" : "none",
                  }}
                >
                  {state === "sending" ? "Sending…" : "Send report"}
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
