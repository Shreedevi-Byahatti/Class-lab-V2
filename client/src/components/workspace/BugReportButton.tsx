import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { apiReportBug } from "@/lib/api";
import { useStore } from "@/store";
import { getReportContext } from "@/lib/reportContext";

/**
 * Report-a-problem button for the editor tab rail. One click opens a small
 * popover: pick a category (one tap), optionally say what happened, send.
 *
 * The popover is PORTALED to <body> with fixed positioning — the tab strip is
 * `overflow-x-auto` (which clips vertically too), so an in-flow dropdown would
 * be cut off and never appear.
 *
 * Smoothest-path design: context (lesson + step + url) is auto-captured, the
 * category is one tap, the message is optional, submit is instant + never
 * blocks the lesson (fire-and-forget — a failed send still thanks the reporter).
 */

// Each chip encodes AREA × TYPE in one tap, so triage knows where to look and
// the client knows which extra context to attach.
const CATEGORIES = [
  { id: "visual", label: "Maze / picture looks wrong", hint: "stage, art, layout" },
  { id: "content", label: "Lesson text is wrong", hint: "typo, wrong, confusing" },
  { id: "blocks", label: "My blocks / Run didn't work", hint: "stuck, wrong result" },
  { id: "tech", label: "App glitched or froze", hint: "error, frozen, weird" },
  { id: "other", label: "Something else", hint: "anything else" },
] as const;

type CatId = (typeof CATEGORIES)[number]["id"];
const ACCENT = "#8839ef";
const POP_W = 300;

export function BugReportButton({
  projectId,
  taskId,
  stepLabel,
  activeTab,
}: {
  projectId: string;
  taskId?: string;
  stepLabel?: string;
  /** Which surface/tab is focused (id), so the report records where they were. */
  activeTab?: string;
}) {
  const project = useStore((s) => s.projects[projectId]);
  const program = project?.appLabProjects?.[projectId]?.blocks;
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(null);
  const [cat, setCat] = useState<CatId | null>(null);
  const [msg, setMsg] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  function place() {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    setAnchor({
      top: r.bottom + 6,
      left: Math.max(8, Math.min(r.right - POP_W, window.innerWidth - POP_W - 8)),
    });
  }

  function toggle() {
    if (open) { close(); return; }
    place();
    setOpen(true);
  }

  function close() {
    setOpen(false);
    window.setTimeout(() => { setCat(null); setMsg(""); setState("idle"); }, 180);
  }

  // Dismiss on outside-click / Esc; reposition on scroll/resize.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || popRef.current?.contains(t)) return;
      close();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function submit() {
    if (!cat || state === "sending") return;
    setState("sending");
    try {
      const won = !!taskId && !!project?.wonTaskIds?.includes(taskId);
      const completed = !!taskId && !!project?.completedTaskIds?.includes(taskId);
      await apiReportBug({
        category: cat,
        message: msg.trim() || undefined,
        projectId,
        taskId,
        stepLabel,
        url: window.location.href,
        context: {
          ...getReportContext(),
          active_tab: activeTab ?? null,
          run_result: taskId ? (won ? "won" : completed ? "completed" : "not-solved") : null,
          // The kid's current block program — lets us re-run the exact failure.
          program: program ?? null,
        },
      });
    } catch {
      /* fire-and-forget */
    }
    setState("done");
    window.setTimeout(close, 1200);
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        title="Report a problem"
        aria-label="Report a problem"
        className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg shrink-0 ml-auto mr-1 transition-colors"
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

      {open && anchor && createPortal(
        <div
          ref={popRef}
          className="fixed z-[9999] rounded-2xl overflow-hidden"
          style={{ top: anchor.top, left: anchor.left, width: POP_W, background: "#ffffff", border: "1px solid #ece9f4", boxShadow: "0 16px 44px rgba(40,30,70,0.2)" }}
        >
          {state === "done" ? (
            <div className="px-5 py-7 flex flex-col items-center text-center">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#22a05f" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <circle cx="12" cy="12" r="10" /><path d="M8 12.5l2.5 2.5L16 9.5" />
              </svg>
              <div className="mt-2 text-[14px] font-extrabold" style={{ color: "#2f2546" }}>Thanks — sent!</div>
              <div className="mt-0.5 text-[12px]" style={{ color: "#8b93a7" }}>We'll take a look.</div>
            </div>
          ) : (
            <div className="p-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[13px] font-extrabold" style={{ color: "#2f2546" }}>Report a problem</span>
                <button onClick={close} aria-label="Close" className="w-5 h-5 rounded flex items-center justify-center" style={{ color: "#b6bbc8" }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORIES.map((c) => {
                  const on = cat === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCat(c.id)}
                      className="flex flex-col items-start text-left rounded-xl px-2.5 py-2 transition-all"
                      style={{ background: on ? "#f4f1fb" : "#faf9fd", border: `1.5px solid ${on ? ACCENT : "#eee9f6"}` }}
                    >
                      <span className="text-[12px] font-bold leading-tight" style={{ color: on ? ACCENT : "#3f4453" }}>{c.label}</span>
                      <span className="text-[10px] leading-tight" style={{ color: "#9aa0b0" }}>{c.hint}</span>
                    </button>
                  );
                })}
              </div>

              <textarea
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                rows={2}
                placeholder="What happened? (optional)"
                className="mt-2.5 w-full resize-none rounded-xl px-3 py-2 text-[12.5px] outline-none"
                style={{ background: "#faf9fd", border: "1.5px solid #eee9f6", color: "#3f4453" }}
              />

              <button
                type="button"
                onClick={submit}
                disabled={!cat || state === "sending"}
                className="mt-2.5 w-full h-9 rounded-xl text-[13px] font-extrabold transition-opacity disabled:opacity-45"
                style={{ background: ACCENT, color: "#ffffff" }}
              >
                {state === "sending" ? "Sending…" : "Send report"}
              </button>
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
