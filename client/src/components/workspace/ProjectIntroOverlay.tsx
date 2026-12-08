import { useState } from "react";
import { showsGrade } from "@/lib/gradeOnScreen";
import { stickerStyle, StickerSlot } from "@/lib/profile";
import { isK2AgeBand } from "@/lib/gradeMode";
import type { LessonOutcomes, LessonProject, LessonTask } from "./LessonSidebar";

/**
 * Big Gen-Z "what's this project about" splash. Shows the first time
 * a student opens a project (when they haven't completed any tasks yet).
 * Click "Let's go" to dismiss; persisted in localStorage so it doesn't
 * re-appear on every page reload.
 *
 * K-2 variant: collapses outcomes/chips into ONE big video splash with a
 * giant "▶ Let's start!" button. `onLetsStart` is fired in addition to
 * onClose so the parent can mark the intro task done + advance to the
 * first interactive task in the same gesture.
 */
export function ProjectIntroOverlay({
  project,
  onClose,
  onLetsStart,
}: {
  project: LessonProject;
  onClose: () => void;
  /** K-2 mode only: fired when the giant "Let's start" CTA is clicked. */
  onLetsStart?: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const k2 = isK2AgeBand(project.ageBand);

  function close() {
    setClosing(true);
    localStorage.setItem(`classlab-intro-seen:${project.id}`, "1");
    setTimeout(onClose, 200);
  }

  function letsStart() {
    onLetsStart?.();
    close();
  }

  // K-2 splash carries the project's first video task INLINE (no separate
  // "watch the tour" step on the LabConcepts tab), keeps the journey linear:
  // splash → game.
  if (k2) {
    const firstVideoTask = project.tasks.find((t) => t.cta?.videoUrl) ?? null;
    const videoUrl = firstVideoTask?.cta?.videoUrl;
    return (
      <div
        className="fixed inset-0 z-[150] flex items-center justify-center p-4 animate-fade-in"
        style={{
          background:
            "radial-gradient(ellipse at 30% 20%, rgba(203,166,247,0.45) 0%, transparent 55%), " +
            "radial-gradient(ellipse at 70% 80%, rgba(255,45,135,0.30) 0%, transparent 55%), " +
            "rgba(17,17,27,0.98)",
          opacity: closing ? 0 : 1,
          transition: "opacity 0.2s ease",
        }}
      >
        <div
          className="relative w-full max-w-[720px] rounded-3xl animate-fab-pop"
          style={{
            background:
              "linear-gradient(135deg, rgba(203,166,247,0.18) 0%, rgba(255,45,135,0.14) 50%, rgba(255,252,0,0.10) 100%)",
            border: "1px solid var(--ctp-surface0)",
            padding: 2,
            boxShadow: "0 32px 80px rgba(0,0,0,0.7), 0 0 80px rgba(203,166,247,0.30)",
          }}
        >
          <div className="rounded-[1.4rem] p-6 sm:p-8 text-center" style={{ backgroundColor: "var(--ctp-base)" }}>
            <h1 className="hero-text text-4xl sm:text-5xl leading-[1.05] mb-3">
              {project.title}
            </h1>
            <p className="text-[16px] leading-relaxed mb-5" style={{ color: "var(--ctp-subtext1)" }}>
              {project.subtitle}
            </p>
            {videoUrl && (
              <div
                className="mb-6 rounded-2xl overflow-hidden mx-auto"
                style={{
                  border: "1px solid var(--ctp-surface0)",
                  boxShadow: "0 16px 40px rgba(0,0,0,0.55)",
                  background: "var(--ctp-crust)",
                }}
              >
                <video
                  src={videoUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-auto block"
                  style={{ maxHeight: "44vh" }}
                />
              </div>
            )}
            {/* "You'll learn:" concept chips, the missing class-intro
             *  preview. Pulled from project.outcomes.concepts (first 4)
             *  so parents + kids see what's actually going to be taught
             *  before clicking in. */}
            {project.outcomes?.concepts && project.outcomes.concepts.length > 0 && (
              <div className="mb-6">
                <div
                  className="text-[11px] font-extrabold uppercase tracking-widest mb-2"
                  style={{ color: "var(--ctp-mauve)" }}
                >
                  🎯 You'll learn today
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {project.outcomes.concepts.slice(0, 4).map((c, i) => (
                    <span
                      key={i}
                      className="text-[12px] font-bold px-3 py-1.5 rounded-full"
                      style={{
                        background: "rgba(203,166,247,0.14)",
                        color: "var(--ctp-text)",
                        border: "1px solid rgba(203,166,247,0.30)",
                      }}
                    >
                      {c.split(", ")[0]}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <button
              onClick={letsStart}
              className="inline-flex items-center justify-center gap-2 px-10 py-4 rounded-full font-extrabold text-[20px] press-bounce snap-pulse"
              style={{
                background: "linear-gradient(135deg, var(--ctp-green), var(--snap-yellow))",
                color: "#11111b",
                boxShadow: "0 16px 40px rgba(166,227,161,0.55), 0 0 0 2px rgba(0,0,0,0.4)",
              }}
              aria-label="Start the game"
            >
              <span aria-hidden>▶️</span>
              <span>Let's start!</span>
            </button>
          </div>
        </div>
      </div>
    );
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
              ⏱ {totalMin} min{project.ageBand && showsGrade(project.id) ? ` · Grades ${project.ageBand}` : ""}
            </span>
          </div>

          {/* Title + subtitle */}
          <h1 className="hero-text text-4xl sm:text-5xl leading-[1.05] mb-2">
            {project.title}
          </h1>
          <p className="text-[15px] leading-relaxed mb-6" style={{ color: "var(--ctp-subtext1)" }}>
            {project.subtitle}
          </p>

          {/* Learning outcomes, curated when project.outcomes exists, otherwise
              inferred from per-task fields as a fallback. */}
          {project.outcomes ? (
            <CuratedOutcomes outcomes={project.outcomes} />
          ) : (
            <>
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
            </>
          )}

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

/**
 * Curated learning outcomes, three clearly-labeled sections so a parent
 * skimming the screen instantly sees what their kid will do, understand,
 * and use. Authored in lesson JSON (project.outcomes), not inferred.
 */
function CuratedOutcomes({ outcomes }: { outcomes: LessonOutcomes }) {
  return (
    <div className="mb-7 space-y-4">
      <OutcomeSection
        label="Skills you'll build"
        sublabel="What you'll be able to DO"
        emoji="🎯"
        color="var(--snap-pink)"
        items={outcomes.skills}
      />
      <OutcomeSection
        label="Concepts you'll understand"
        sublabel="What you'll KNOW"
        emoji="💡"
        color="var(--ctp-mauve)"
        items={outcomes.concepts}
      />
      <OutcomeToolsRow tools={outcomes.tools} />
    </div>
  );
}

function OutcomeSection({
  label,
  sublabel,
  emoji,
  color,
  items,
}: {
  label: string;
  sublabel: string;
  emoji: string;
  color: string;
  items: string[];
}) {
  return (
    <div>
      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-base">{emoji}</span>
        <span className="text-[12px] uppercase tracking-wider font-extrabold" style={{ color }}>
          {label}
        </span>
        <span className="text-[10px] font-medium" style={{ color: "var(--ctp-overlay1)" }}>
          {sublabel}
        </span>
      </div>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li
            key={i}
            className="flex items-start gap-2 text-[13px] leading-relaxed"
            style={{ color: "var(--ctp-subtext1)" }}
          >
            <span
              className="mt-1 w-1.5 h-1.5 rounded-full shrink-0"
              style={{ background: color }}
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OutcomeToolsRow({ tools }: { tools: string[] }) {
  return (
    <div>
      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-base">🧰</span>
        <span className="text-[12px] uppercase tracking-wider font-extrabold" style={{ color: "var(--snap-yellow)" }}>
          Tools you'll use
        </span>
        <span className="text-[10px] font-medium" style={{ color: "var(--ctp-overlay1)" }}>
          Name-droppable
        </span>
      </div>
      <div className="flex gap-1.5 flex-wrap">
        {tools.map((t, i) => (
          <span
            key={i}
            className="inline-flex items-center px-2.5 py-1 rounded-full text-[12px] font-bold"
            style={{ background: "var(--ctp-surface0)", color: "var(--ctp-text)" }}
          >
            {t}
          </span>
        ))}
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
  // Fallback, synthesize from task titles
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
