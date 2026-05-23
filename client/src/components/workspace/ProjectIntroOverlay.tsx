import { useState } from "react";
import { stickerStyle, StickerSlot } from "@/lib/profile";
import type { LessonProject, LessonTask } from "./LessonSidebar";

/**
 * Big Gen-Z "what's this project about" splash. Shows the first time
 * a student opens a project (when they haven't completed any tasks yet).
 * Click "Let's go" to dismiss; persisted in localStorage so it doesn't
 * re-appear on every page reload.
 */
export function ProjectIntroOverlay({
  project,
  onClose,
}: {
  project: LessonProject;
  onClose: () => void;
}) {
  const [closing, setClosing] = useState(false);

  function close() {
    setClosing(true);
    localStorage.setItem(`classlab-intro-seen:${project.id}`, "1");
    setTimeout(onClose, 200);
  }

  // Derive 4-6 "what you'll learn" pill chips from the task list.
  const chips = derivePillsFromTasks(project.tasks);
  const totalMin = project.estimatedMinutes;

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 animate-fade-in"
      style={{
        background:
          "radial-gradient(ellipse at 30% 20%, rgba(203,166,247,0.35) 0%, transparent 50%), " +
          "radial-gradient(ellipse at 70% 80%, rgba(255,45,135,0.25) 0%, transparent 55%), " +
          "rgba(17,17,27,0.97)",
        opacity: closing ? 0 : 1,
        transition: "opacity 0.2s ease",
      }}
    >
      <div
        className="relative w-full max-w-[860px] max-h-[92vh] overflow-y-auto rounded-3xl animate-fab-pop"
        style={{
          background:
            "linear-gradient(135deg, rgba(203,166,247,0.15) 0%, rgba(255,45,135,0.10) 50%, rgba(255,252,0,0.08) 100%)",
          border: "1px solid var(--ctp-surface0)",
          padding: 2,
          boxShadow: "0 24px 64px rgba(0,0,0,0.7), 0 0 80px rgba(203,166,247,0.25)",
        }}
      >
        <div className="rounded-[1.4rem] p-6 sm:p-8" style={{ backgroundColor: "var(--ctp-base)" }}>
          {/* Top eyebrow */}
          <div className="flex items-center gap-2 mb-3">
            <span
              className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-[0.15em] font-extrabold snap-pulse"
              style={{ background: "var(--snap-pink)", color: "#11111b" }}
            >
              New Project
            </span>
            <span className="text-[12px] font-medium" style={{ color: "var(--ctp-subtext0)" }}>
              ⏱ {totalMin} min · grade-friendly
            </span>
          </div>

          {/* Title + subtitle */}
          <h1 className="hero-text text-4xl sm:text-5xl leading-[1.05] mb-2">
            {project.title}
          </h1>
          <p className="text-[15px] leading-relaxed mb-6" style={{ color: "var(--ctp-subtext1)" }}>
            {project.subtitle}
          </p>

          {/* What you'll learn — sticker chip grid */}
          <div className="mb-6">
            <div className="text-[11px] uppercase tracking-wider font-extrabold mb-3" style={{ color: "var(--ctp-mauve)" }}>
              What you'll learn
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {chips.map((chip, i) => (
                <Chip key={i} sticker={chip.sticker} label={chip.label} />
              ))}
            </div>
          </div>

          {/* Quick rundown of tools used */}
          <div className="mb-7">
            <div className="text-[11px] uppercase tracking-wider font-extrabold mb-3" style={{ color: "var(--ctp-mauve)" }}>
              You'll use
            </div>
            <div className="flex gap-2 flex-wrap">
              <ToolBadge sticker="image" label="AI Image" />
              <ToolBadge sticker="code"  label="Python"   />
              <ToolBadge sticker="design" label="Design"  />
              <ToolBadge sticker="ship"  label="PDF / Ship" />
            </div>
          </div>

          {/* CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4" style={{ borderTop: "1px solid var(--ctp-surface0)" }}>
            <div className="text-[12px]" style={{ color: "var(--ctp-overlay1)" }}>
              Everything you make goes into your portfolio.
              <span className="font-bold ml-1" style={{ color: "var(--snap-yellow)" }}>+100 XP on ship</span>
            </div>
            <button
              onClick={close}
              className="px-7 py-3 rounded-full font-extrabold text-[15px] press-bounce shrink-0"
              style={{
                background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
                boxShadow: "0 12px 32px rgba(255,45,135,0.5), 0 0 0 1px rgba(0,0,0,0.4)",
              }}
            >
              Let's gooo →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Chip({ sticker, label }: { sticker: StickerSlot; label: string }) {
  return (
    <div
      className="flex items-center gap-2 rounded-xl px-3 py-2"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-surface0)",
      }}
    >
      <span className="w-8 h-8 rounded-lg shrink-0" style={stickerStyle(sticker)} />
      <span className="text-[13px] font-semibold leading-tight" style={{ color: "var(--ctp-text)" }}>
        {label}
      </span>
    </div>
  );
}

function ToolBadge({ sticker, label }: { sticker: StickerSlot; label: string }) {
  return (
    <div
      className="inline-flex items-center gap-1.5 rounded-full pl-1 pr-3 py-1"
      style={{ backgroundColor: "var(--ctp-surface0)" }}
    >
      <span className="w-6 h-6 rounded-full shrink-0" style={stickerStyle(sticker)} />
      <span className="text-[12px] font-bold" style={{ color: "var(--ctp-text)" }}>{label}</span>
    </div>
  );
}

/**
 * Squash the task list into a handful of plain-English "what you'll
 * learn" chips. Falls back to whatever fields are available on each task.
 */
function derivePillsFromTasks(tasks: LessonTask[]) {
  const pills: { sticker: StickerSlot; label: string }[] = [];
  for (const t of tasks) {
    if (pills.length >= 6) break;
    if (t.whatYoullLearn) {
      pills.push({ sticker: t.starterCode ? "code" : "info", label: t.whatYoullLearn });
    }
  }
  if (pills.length >= 3) return pills;
  // Fallback — synthesize from task titles
  const fallback = tasks
    .filter((t) => t.title.length < 40)
    .slice(0, 5)
    .map<{ sticker: StickerSlot; label: string }>((t) => ({
      sticker: t.starterCode
        ? "code"
        : /image|cover|hero|strip/i.test(t.title)
        ? "image"
        : /video/i.test(t.title)
        ? "video"
        : /design|paint/i.test(t.title)
        ? "design"
        : /open|ship|publish|portfolio/i.test(t.title)
        ? "ship"
        : "info",
      label: t.title.replace(/^(Python|Generate):?\s*/i, ""),
    }));
  return [...pills, ...fallback].slice(0, 6);
}
