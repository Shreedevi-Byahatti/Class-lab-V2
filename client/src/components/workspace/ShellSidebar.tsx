import { useEffect, useState } from "react";
import { useStore } from "@/store";
import { MazeStage, type MazeConfig, type MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import { ScavengeStage, type ScavengeConfig } from "@/lib/blockly/stages/ScavengeStage";
import { WorkshopStage, type WorkshopConfig } from "@/lib/blockly/stages/WorkshopStage";
import { CockpitStage, type CockpitConfig } from "@/lib/blockly/stages/CockpitStage";
import { ResizeHandle } from "@/components/shared/ResizeHandle";
import { CrewPanel } from "./CrewPanel";
import type { LessonProject, LessonTask } from "./LessonSidebar";

/**
 * ShellSidebar — the next-gen right rail (sidebarMode "shell").
 *
 * The body is a clean 2-section layout: the horizontal EditorTabs surface on
 * the left, and THIS rail on the right. The rail is:
 *   - HORIZONTALLY RESIZABLE (drag its left edge) with a sensible fixed default,
 *   - always present regardless of which tab is active,
 *   - one COHESIVE step section (Step N/total · title · FULL instructions ·
 *     hints · crew) + the embedded stage + nav + gated "I did it!".
 *
 * Adapted from SproutSidebar but resizable + full (un-clamped) instructions, so
 * Robo's stepFocus path stays byte-for-byte untouched.
 */

const RAIL_KEY = "classlab:shellRailWidth";

export function ShellSidebar({
  lesson,
  mazeStageRef,
  onSelectTask,
  onMarkDone,
  onUnmark,
  onOpenConcept,
  onCtaAction,
}: {
  lesson: LessonProject;
  mazeStageRef: React.MutableRefObject<MazeStageRef | null>;
  onSelectTask: (taskId: string) => void;
  onMarkDone: (taskId: string) => void;
  onUnmark: (taskId: string) => void;
  onOpenConcept: (task: LessonTask) => void;
  onCtaAction: (action: string, task: LessonTask) => void;
}) {
  const ps = useStore((s) => s.projects[lesson.id]);
  const currentTaskId = ps?.currentTaskId;
  const completed = new Set(ps?.completedTaskIds ?? []);
  const won = new Set(ps?.wonTaskIds ?? []);
  const rescued = new Set(ps?.appLabProjects?.[lesson.id]?.rescuedFriends ?? []);

  const [railWidth, setRailWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem(RAIL_KEY));
    return saved >= 300 && saved <= 560 ? saved : 360;
  });
  useEffect(() => { localStorage.setItem(RAIL_KEY, String(railWidth)); }, [railWidth]);

  const currentIdx = lesson.tasks.findIndex((t) => t.id === currentTaskId);
  const safeIdx = currentIdx >= 0 ? currentIdx : 0;
  const currentTask = lesson.tasks[safeIdx];
  const isDone = currentTask ? completed.has(currentTask.id) : false;
  const prevTask = safeIdx > 0 ? lesson.tasks[safeIdx - 1] : null;
  const nextTask = safeIdx < lesson.tasks.length - 1 ? lesson.tasks[safeIdx + 1] : null;
  // The character the kid controls — used as the avatar that "speaks" the
  // instruction, so it reads in-world instead of as a paragraph they skip.
  const heroEmoji = (currentTask?.stageConfig as { robotEmoji?: string } | undefined)?.robotEmoji ?? "🐲";

  const stage = (() => {
    const activeStageType = currentTask?.stageType ?? lesson.stage;
    if (!currentTask?.stageConfig) {
      return (
        <div className="w-full h-full grid place-items-center text-center px-6" style={{ color: "var(--ctp-overlay1)" }}>
          <div>
            <div className="text-5xl mb-2">🎉</div>
            <div className="text-[15px] font-extrabold" style={{ color: "var(--ctp-text)" }}>All done!</div>
          </div>
        </div>
      );
    }
    if (activeStageType === "scavenge") return <ScavengeStage ref={mazeStageRef} config={currentTask.stageConfig as unknown as ScavengeConfig} solved={isDone} />;
    if (activeStageType === "workshop") return <WorkshopStage ref={mazeStageRef} config={currentTask.stageConfig as unknown as WorkshopConfig} projectId={lesson.id} solved={isDone} />;
    if (activeStageType === "cockpit") return <CockpitStage ref={mazeStageRef} config={currentTask.stageConfig as unknown as CockpitConfig} solved={isDone} />;
    return <MazeStage ref={mazeStageRef} config={currentTask.stageConfig as unknown as MazeConfig} solved={isDone} />;
  })();

  return (
    <>
      <ResizeHandle direction="vertical" value={railWidth} onResize={setRailWidth} minPx={300} maxPx={560} />
      <aside className="shrink-0 flex flex-col" style={{ width: railWidth, backgroundColor: "var(--ctp-mantle)", borderLeft: "1px solid var(--ctp-crust)" }}>
        {/* ── header: title + step dots (click to jump) ── */}
        <div className="h-11 shrink-0 px-4 flex items-center justify-between gap-3" style={{ borderBottom: "1px solid var(--ctp-crust)" }}>
          <h2 className="text-[13px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>{lesson.title}</h2>
          <div className="flex gap-1.5 shrink-0">
            {lesson.tasks.map((t, i) => {
              const done = completed.has(t.id);
              const current = i === safeIdx;
              return (
                <button key={t.id} onClick={() => { if (!current) onSelectTask(t.id); }} className="rounded-full press-bounce" style={{ width: current ? 9 : 8, height: current ? 9 : 8, background: done ? "var(--ctp-green)" : current ? "var(--ctp-mauve)" : "var(--ctp-surface1)", boxShadow: current ? "0 0 0 2px rgba(203,166,247,0.35)" : "none", cursor: current ? "default" : "pointer" }} title={`Step ${i + 1}: ${t.title}${done ? " ✓" : ""}`} aria-label={`Go to step ${i + 1}`} />
              );
            })}
          </div>
        </div>

        {/* ── cohesive step section: badge + Learn + title + FULL instructions + hints ── */}
        {currentTask && (
          <div className="px-4 py-3 shrink-0 overflow-y-auto" style={{ maxHeight: "42%", borderBottom: "1px solid var(--ctp-crust)", background: "linear-gradient(180deg, rgba(203,166,247,0.10) 0%, rgba(203,166,247,0.03) 100%)" }}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-md shrink-0" style={isDone ? { background: "rgba(166,227,161,0.20)", color: "var(--ctp-green)", border: "1px solid rgba(166,227,161,0.45)" } : { background: "rgba(203,166,247,0.18)", color: "var(--ctp-mauve)", border: "1px solid rgba(203,166,247,0.3)" }}>
                {isDone ? `✓ Step ${safeIdx + 1} done` : `Step ${safeIdx + 1} of ${lesson.tasks.length}`}
              </span>
              {currentTask.theory && (
                <button onClick={() => onOpenConcept(currentTask)} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12px] font-bold press-bounce shrink-0" style={{ background: "rgba(203,166,247,0.18)", color: "var(--ctp-mauve)", border: "1px solid rgba(203,166,247,0.35)" }} title="Open the concept slides">
                  <span aria-hidden>📚</span><span>Learn</span>
                </button>
              )}
            </div>
            <h3 className="text-[17px] font-extrabold leading-snug" style={{ color: "var(--ctp-text)" }}>{currentTask.title}</h3>
            {currentTask.hints && currentTask.hints.length > 0 && <div className="mt-2"><Hints hints={currentTask.hints} /></div>}
          </div>
        )}

        {/* ── crew (rescue-arc projects) ── */}
        {lesson.crew && lesson.crew.length > 0 && <CrewPanel crew={lesson.crew} rescued={rescued} />}

        {/* ── embedded stage, with the hero's speech-bubble instruction on top ── */}
        <div className="flex-1 min-h-0 flex flex-col gap-3 p-4" style={{ background: "var(--ctp-base)" }}>
          {currentTask?.instructions && <HeroBubble emoji={heroEmoji} text={currentTask.instructions} />}
          <div className="flex-1 min-h-0 flex items-center justify-center">{stage}</div>
        </div>

        {/* ── nav + I-did-it (same gating as SproutSidebar) ── */}
        {currentTask && (
          <div className="px-3 py-3 flex items-center gap-2 shrink-0" style={{ borderTop: "1px solid var(--ctp-crust)", background: "var(--ctp-mantle)" }}>
            <button onClick={() => prevTask && onSelectTask(prevTask.id)} disabled={!prevTask} className="w-11 h-11 rounded-full flex items-center justify-center font-extrabold text-[18px] press-bounce disabled:opacity-30 disabled:cursor-not-allowed" style={{ background: "linear-gradient(135deg, var(--ctp-surface1), var(--ctp-surface0))", color: "var(--ctp-text)" }} aria-label="Previous step">←</button>
            {currentTask.cta ? (
              <button onClick={() => onCtaAction(currentTask.cta!.action, currentTask)} className="flex-1 py-3 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2" style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}>
                <span aria-hidden>✨</span><span>{currentTask.cta.label} →</span>
              </button>
            ) : isDone ? (
              <button onClick={() => onUnmark(currentTask.id)} className="group flex-1 py-3 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2" style={{ background: "linear-gradient(135deg, var(--ctp-green), #5dd47e)", color: "#11111b" }} title="Tap to redo">
                <CheckCircle /><span className="group-hover:hidden">Done!</span><span className="hidden group-hover:inline">Tap to redo</span>
              </button>
            ) : (() => {
              const requiresWin = !!currentTask.stageType;
              const enabled = !requiresWin || won.has(currentTask.id);
              return (
                <button onClick={() => enabled && onMarkDone(currentTask.id)} disabled={!enabled} title={enabled ? undefined : "Run your program and reach the goal first."} className="flex-1 py-3 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2" style={enabled ? { background: "linear-gradient(135deg, var(--ctp-green), var(--snap-yellow))", color: "#11111b" } : { background: "linear-gradient(135deg, var(--ctp-surface1), var(--ctp-surface0))", color: "var(--ctp-subtext0)", cursor: "not-allowed" }}>
                  {enabled ? <CheckCircle /> : <span aria-hidden>🔒</span>}<span>{enabled ? "I did it!" : "Run your program first"}</span>
                </button>
              );
            })()}
            <button onClick={() => nextTask && onSelectTask(nextTask.id)} disabled={!nextTask} className="w-11 h-11 rounded-full flex items-center justify-center font-extrabold text-[18px] press-bounce disabled:opacity-30 disabled:cursor-not-allowed" style={{ background: "linear-gradient(135deg, var(--ctp-surface1), var(--ctp-surface0))", color: "var(--ctp-text)" }} aria-label="Next step">→</button>
          </div>
        )}
      </aside>
    </>
  );
}

/** The hero "speaks" the step instruction in a speech bubble pinned to the top
 *  of the stage — short, first-person, in-world (Code.org's Scrat pattern). The
 *  kid reads it where their eyes already are, not a paragraph in a side panel. */
function HeroBubble({ emoji, text }: { emoji: string; text: string }) {
  return (
    <div className="flex items-start gap-2 shrink-0 animate-fab-pop">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-2xl" style={{ background: "var(--ctp-surface0)", border: "2px solid var(--ctp-mauve)", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }} aria-hidden>{emoji}</div>
      <div className="relative flex-1 rounded-2xl px-3 py-2" style={{ background: "var(--ctp-mantle)", border: "1.5px solid var(--ctp-mauve)" }}>
        <div className="absolute -left-[7px] top-3.5 h-3 w-3 rotate-45" style={{ background: "var(--ctp-mantle)", borderLeft: "1.5px solid var(--ctp-mauve)", borderBottom: "1.5px solid var(--ctp-mauve)" }} aria-hidden />
        <p className="text-[14px] font-bold leading-snug" style={{ color: "var(--ctp-text)" }}>{text}</p>
      </div>
    </div>
  );
}

function CheckCircle() {
  return (
    <span className="inline-flex items-center justify-center rounded-full shrink-0" style={{ width: 20, height: 20, background: "rgba(17,17,27,0.9)" }} aria-hidden>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
    </span>
  );
}

function Hints({ hints }: { hints: string[] }) {
  const [revealed, setRevealed] = useState(0);
  const [open, setOpen] = useState(false);
  if (hints.length === 0) return null;
  return (
    <div className="text-[12px]">
      <button onClick={() => { setOpen((v) => !v); if (revealed === 0) setRevealed(1); }} className="font-bold inline-flex items-center gap-1.5 press-bounce" style={{ color: "var(--ctp-blue)" }}>
        <span aria-hidden>💡</span> Need help? ({revealed}/{hints.length})
      </button>
      {open && (
        <div className="mt-2 space-y-2 overflow-y-auto pr-1" style={{ maxHeight: "22vh" }}>
          {hints.slice(0, revealed).map((h, i) => (
            <div key={i} className="rounded-lg px-3 py-2" style={{ background: "rgba(137,180,250,0.10)", borderLeft: "3px solid var(--ctp-blue)" }}>
              <div className="text-[9px] uppercase tracking-wide font-extrabold mb-0.5" style={{ color: "var(--ctp-blue)" }}>Hint {i + 1}</div>
              <p className="text-[12px] leading-snug" style={{ color: "var(--ctp-subtext1)" }}>{h}</p>
            </div>
          ))}
          {revealed < hints.length && (
            <button onClick={() => setRevealed((n) => n + 1)} className="text-[12px] font-bold press-bounce" style={{ color: "var(--ctp-blue)" }}>Show me another hint →</button>
          )}
        </div>
      )}
    </div>
  );
}
