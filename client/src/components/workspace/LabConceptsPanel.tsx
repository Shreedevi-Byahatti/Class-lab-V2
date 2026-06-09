import { useEffect, useState } from "react";
import { useStore } from "@/store";
import type { LessonProject, LessonTask, LessonTaskTheory, LessonTaskQuiz } from "./LessonSidebar";
import { categoryMeta, getConcept } from "@/lib/concepts";

/**
 * In-tab replacement for TheoryPopup / QuizModal. Renders inside the top
 * panel area when the LabConcepts tab is active. Same content as the legacy
 * modals but without the full-screen overlay — student keeps their code +
 * files visible underneath via the tab strip.
 */
export type LabConceptsContent =
  | { kind: "theory"; theory: LessonTaskTheory; conceptIds?: string[]; projectId: string; taskId: string }
  | { kind: "quiz";   quiz: LessonTaskQuiz; conceptIds?: string[]; projectId: string; taskId: string; onCompleted?: () => void }
  | { kind: "video";  title: string; videoUrl: string; projectId: string; taskId: string; poster?: string }
  | null;

export function LabConceptsPanel({
  content,
  onPrev,
  onNext,
  position,
  onPlayVideo,
  onClose,
  lesson,
  onJumpToTask,
}: {
  content: LabConceptsContent;
  /** When provided, replaces the Close button with [<] / [>] arrows that
   *  jump between consecutive theory/quiz tasks in the lesson. */
  onPrev?: () => void;
  onNext?: () => void;
  /** "3 of 8" caption above the arrows. */
  position?: { index: number; total: number };
  /** When a theory has an attached videoUrl, the "▶ Watch …" button
   *  inside calls this to swap the panel over to video playback. */
  onPlayVideo?: (url: string, title: string) => void;
  /** Clears the LabConcepts content back to the empty state. Currently
   *  only wired into the video player's close button. */
  onClose?: () => void;
  /** Optional — when provided, renders a left rail listing every concept
   *  in the lesson with jump-to backlinks. Bottom of the reading column
   *  also shows "Used in steps X" chips that route through onJumpToTask. */
  lesson?: LessonProject;
  /** Called when a kid clicks a concept rail item or a "used in step" chip.
   *  Parent switches the active task and loads that task's theory in here. */
  onJumpToTask?: (taskId: string) => void;
}) {
  if (!content) {
    return <EmptyState />;
  }
  const body =
    content.kind === "theory" ? (
      <TheoryBody
        {...content}
        onPrev={onPrev}
        onNext={onNext}
        position={position}
        onPlayVideo={onPlayVideo}
        lesson={lesson}
        onJumpToTask={onJumpToTask}
      />
    ) : content.kind === "quiz" ? (
      <QuizBody {...content} onPrev={onPrev} onNext={onNext} position={position} />
    ) : content.kind === "video" ? (
      <VideoBody {...content} onPrev={onPrev} onNext={onNext} position={position} onClose={onClose} />
    ) : null;
  // Two-column layout: concept index rail (240px) on the left + reading
  // column on the right. Rail only renders when the lesson is passed —
  // older callers that don't pass it still get the original single-column
  // layout, so Magic Pet etc are unaffected.
  if (lesson && content.kind === "theory") {
    return (
      <div className="flex-1 min-h-0 flex" style={{ background: "var(--ctp-base)" }}>
        <ConceptRail
          lesson={lesson}
          activeConceptId={(content.conceptIds ?? [])[0]}
          onJumpToTask={onJumpToTask}
        />
        <div className="flex-1 min-h-0 overflow-y-auto">{body}</div>
      </div>
    );
  }
  return body;
}

/* ─────────────────────────────────────────────────────────────────
 *  Concept rail — left index for all concepts in the lesson.
 *  Clicking a concept jumps to the FIRST task that introduces it.
 * ───────────────────────────────────────────────────────────────── */
function ConceptRail({
  lesson,
  activeConceptId,
  onJumpToTask,
}: {
  lesson: LessonProject;
  activeConceptId?: string;
  onJumpToTask?: (taskId: string) => void;
}) {
  // Unique concepts in lesson order, derived from introducesConcept on each
  // task (the canonical "this is where the kid first meets this idea"
  // field). Tasks that only REINFORCE a concept don't double-list it.
  const conceptOrder: string[] = [];
  const introducerByConcept = new Map<string, LessonTask>();
  for (const t of lesson.tasks) {
    const cid = t.introducesConcept;
    if (cid && !introducerByConcept.has(cid)) {
      conceptOrder.push(cid);
      introducerByConcept.set(cid, t);
    }
  }
  if (conceptOrder.length === 0) return null;
  return (
    <aside
      className="w-[240px] shrink-0 overflow-y-auto"
      style={{
        background: "var(--ctp-mantle)",
        borderRight: "1px solid var(--ctp-crust)",
      }}
    >
      <div className="px-4 pt-4 pb-2">
        <div
          className="text-[10px] font-extrabold uppercase tracking-widest"
          style={{ color: "var(--ctp-subtext0)" }}
        >
          📚 Concepts in this project
        </div>
      </div>
      <div className="px-2 pb-3">
        {conceptOrder.map((cid) => {
          const c = getConcept(cid);
          if (!c) return null;
          const meta = categoryMeta(c.category);
          const isActive = activeConceptId === cid;
          const introducer = introducerByConcept.get(cid)!;
          // Steps that reference this concept (introducer + any reinforcers)
          const usedIn = lesson.tasks
            .map((t, i) => ({ t, i }))
            .filter(({ t }) => t.introducesConcept === cid || (t.conceptIds ?? []).includes(cid))
            .map(({ i }) => i + 1);
          return (
            <button
              key={cid}
              type="button"
              onClick={() => onJumpToTask?.(introducer.id)}
              className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 transition-colors"
              style={{
                background: isActive ? "rgba(203,166,247,0.12)" : "transparent",
                border: `1px solid ${isActive ? "rgba(203,166,247,0.45)" : "transparent"}`,
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.background = "var(--ctp-surface0)";
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.background = "transparent";
              }}
              title={`${c.summary} — opens Step ${lesson.tasks.indexOf(introducer) + 1}`}
            >
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0"
                style={{ background: `linear-gradient(135deg, ${meta.tint}, var(--ctp-surface1))` }}
                aria-hidden
              >
                {c.icon}
              </span>
              <span className="flex-1 min-w-0">
                <span
                  className="block text-[12.5px] font-bold leading-tight truncate"
                  style={{ color: "var(--ctp-text)" }}
                >
                  {c.title.split(" — ")[0]}
                </span>
                <span
                  className="block text-[10px] uppercase tracking-wider font-bold"
                  style={{ color: "var(--ctp-overlay1)" }}
                >
                  {usedIn.length} step{usedIn.length === 1 ? "" : "s"}
                </span>
              </span>
              {isActive && (
                <span className="text-[12px]" style={{ color: "var(--ctp-mauve)" }}>●</span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
}

/**
 * Video player that fills the LabConcepts tab area, with an expand button
 * [⛶] that promotes to a 100% full-screen overlay. Uses the native
 * <video> element so playback controls + scrubbing come free.
 */
function VideoBody({
  title,
  videoUrl,
  poster,
  onPrev,
  onNext,
  position,
  onClose,
}: {
  title: string;
  videoUrl: string;
  projectId: string;
  taskId: string;
  poster?: string;
  onPrev?: () => void;
  onNext?: () => void;
  position?: { index: number; total: number };
  onClose?: () => void;
}) {
  const [overlay, setOverlay] = useState(false);

  const player = (
    <video
      src={videoUrl}
      poster={poster}
      controls
      playsInline
      className="w-full h-full object-contain"
      style={{ background: "var(--ctp-crust)" }}
    />
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col" style={{ background: "var(--ctp-base)" }}>
      <div className="h-1" style={{ background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))" }} />
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 shrink-0" style={{ borderBottom: "1px solid var(--ctp-surface0)" }}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[10px] uppercase tracking-[0.18em] font-extrabold" style={{ color: "var(--snap-pink)" }}>
            🎬 Video
          </span>
          <span className="text-[12px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
            {title}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setOverlay(true)}
            title="Expand to fullscreen"
            aria-label="Expand to fullscreen"
            className="w-7 h-7 rounded flex items-center justify-center transition-colors"
            style={{ color: "var(--ctp-text)", background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.borderColor = "var(--ctp-mauve)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--ctp-mantle)"; e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          </button>
          <NavStrip position={position} onPrev={onPrev} onNext={onNext} />
          {onClose && (
            <button
              onClick={onClose}
              title="Close video"
              aria-label="Close video"
              className="w-7 h-7 rounded flex items-center justify-center transition-colors"
              style={{ color: "var(--ctp-text)", background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.borderColor = "var(--ctp-red)"; e.currentTarget.style.color = "var(--ctp-red)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "var(--ctp-mantle)"; e.currentTarget.style.borderColor = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* In-tab player */}
      <div className="flex-1 min-h-0 p-3">{player}</div>

      {/* Full-screen overlay */}
      {overlay && (
        <div
          className="fixed inset-0 z-[200] flex flex-col animate-fade-in"
          style={{ background: "rgba(10,10,20,0.97)" }}
        >
          <div className="h-12 px-4 flex items-center justify-between shrink-0">
            <span className="text-[13px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
              🎬 {title}
            </span>
            <button
              onClick={() => setOverlay(false)}
              className="px-3 py-1.5 rounded text-[12px] font-semibold transition-colors flex items-center gap-1.5"
              style={{ color: "var(--ctp-text)", background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "var(--ctp-mantle)"; }}
              title="Exit fullscreen (Esc)"
              autoFocus
              onKeyDown={(e) => { if (e.key === "Escape") setOverlay(false); }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              Close
            </button>
          </div>
          <div className="flex-1 min-h-0 px-6 pb-6">
            <video
              src={videoUrl}
              poster={poster}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
              style={{ background: "#000" }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function NavStrip({
  position,
  onPrev,
  onNext,
}: {
  position?: { index: number; total: number };
  onPrev?: () => void;
  onNext?: () => void;
}) {
  if (!onPrev && !onNext) return null;
  const canPrev = !!onPrev && (position ? position.index > 0 : true);
  const canNext = !!onNext && (position ? position.index < position.total - 1 : true);
  return (
    <div className="flex items-center gap-2 shrink-0">
      {position && (
        <span className="text-[11px] tabular-nums" style={{ color: "var(--ctp-overlay1)" }}>
          {position.index + 1} of {position.total}
        </span>
      )}
      <NavArrow direction="prev" onClick={onPrev} disabled={!canPrev} />
      <NavArrow direction="next" onClick={onNext} disabled={!canNext} />
    </div>
  );
}

function NavArrow({
  direction,
  onClick,
  disabled,
}: {
  direction: "prev" | "next";
  onClick?: () => void;
  disabled: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-7 h-7 rounded flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
      style={{
        color: "var(--ctp-text)",
        background: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-surface0)",
      }}
      onMouseEnter={(e) => { if (!e.currentTarget.disabled) { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.borderColor = "var(--ctp-mauve)"; } }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "var(--ctp-mantle)"; e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
      title={direction === "prev" ? "Previous concept" : "Next concept"}
      aria-label={direction === "prev" ? "Previous" : "Next"}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        {direction === "prev"
          ? <polyline points="15 18 9 12 15 6" />
          : <polyline points="9 18 15 12 9 6" />}
      </svg>
    </button>
  );
}

function EmptyState() {
  return (
    <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center px-6 py-10" style={{ background: "var(--ctp-base)" }}>
      <div className="text-5xl mb-3">📚</div>
      <div className="text-[18px] font-extrabold mb-1 hero-text">LabConcepts</div>
      <div className="text-[13px] max-w-md" style={{ color: "var(--ctp-subtext0)" }}>
        Tap the pink <b>🆕 NEW</b> pill next to any step (or the <b>🎓 Learn the concept</b>{" "}
        button on older-grade projects) and the concept's theory + related cards open here.
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
 *  Theory body — same layout as the old TheoryPopup, sans modal chrome
 * ───────────────────────────────────────────────────────────────── */
function TheoryBody({
  theory,
  conceptIds,
  projectId,
  taskId,
  onPrev,
  onNext,
  position,
  onPlayVideo,
  lesson,
  onJumpToTask,
}: {
  theory: LessonTaskTheory;
  conceptIds?: string[];
  projectId: string;
  taskId: string;
  onPrev?: () => void;
  onNext?: () => void;
  position?: { index: number; total: number };
  /** Lets the parent swap the LabConcepts content over to a video player
   *  when the theory has an attached videoUrl. */
  onPlayVideo?: (url: string, title: string) => void;
  /** When provided, enables "Used in steps X" chip backlinks at the bottom
   *  of the reading column. Each chip routes through onJumpToTask. */
  lesson?: LessonProject;
  onJumpToTask?: (taskId: string) => void;
}) {
  const unlockConcepts = useStore((s) => s.unlockConcepts);

  // Auto-unlock on open (same as the old popup). MUST be in useEffect —
  // unlockConcepts triggers a store update (XP grant, profile mutation)
  // that causes subscribers like ProfileWidget to re-render, and React
  // throws a "setState during render" warning when that happens inside
  // a render-phase initializer. useEffect runs after commit, which is
  // the legal time to fire side-effects.
  useEffect(() => {
    if (conceptIds?.length) unlockConcepts(conceptIds, projectId, taskId);
  }, [conceptIds, projectId, taskId, unlockConcepts]);

  // Primary concept = the first id in conceptIds. Used to compute the
  // "used in steps" backlinks below (which steps reference THIS theory's
  // concept) — the small concept-card block above the body was redundant
  // with the rail, so we dropped it. Backlinks live at the bottom instead.
  const primaryConceptId = conceptIds?.[0];
  const stepLinks = (lesson && primaryConceptId)
    ? lesson.tasks
        .map((t, i) => ({ t, i }))
        .filter(({ t }) => t.introducesConcept === primaryConceptId || (t.conceptIds ?? []).includes(primaryConceptId))
    : [];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto" style={{ background: "var(--ctp-base)" }}>
      {/* Top stripe to keep the celebratory feel */}
      <div className="h-1" style={{ background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))" }} />

      <div className="max-w-[760px] mx-auto px-6 py-6">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1" style={{ color: "var(--snap-pink)" }}>
              <span>📚</span><span>Quick theory</span>
            </div>
            <h2 className="hero-text text-[28px] leading-tight">{theory.title}</h2>
          </div>
          <NavStrip position={position} onPrev={onPrev} onNext={onNext} />
        </div>

        {/* "What is it?" callout — first paragraph of the body promoted into
         *  a visually distinct box so the kid/parent skimming sees the
         *  punchline. The rest of the body renders below in normal type. */}
        {(() => {
          const paras = theory.body.split(/\n\n+/).filter(Boolean);
          const head = paras[0];
          const rest = paras.slice(1);
          return (
            <>
              {head && (
                <div
                  className="mt-4 mb-5 p-5 rounded-2xl"
                  style={{
                    background: "rgba(203,166,247,0.10)",
                    borderLeft: "4px solid var(--ctp-mauve)",
                  }}
                >
                  <div
                    className="text-[10px] font-extrabold uppercase tracking-widest mb-1"
                    style={{ color: "var(--ctp-mauve)" }}
                  >
                    💡 What is it?
                  </div>
                  <p
                    className="text-[15px] leading-relaxed"
                    style={{ color: "var(--ctp-text)" }}
                  >
                    {renderInline(head)}
                  </p>
                </div>
              )}
              {rest.length > 0 && <Markdown body={rest.join("\n\n")} />}
            </>
          );
        })()}

        {theory.videoUrl && onPlayVideo && (
          <button
            type="button"
            onClick={() => onPlayVideo(theory.videoUrl!, theory.title)}
            className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-full text-[13px] font-extrabold press-bounce"
            style={{
              background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
            {theory.videoLabel ?? "Watch video"}
          </button>
        )}

        {/* Step backlinks — only when the panel was mounted with a lesson.
         *  Each chip jumps the active task back to one that uses this
         *  concept, so the kid can pop between theory and practice in
         *  one tap. */}
        {stepLinks.length > 0 && onJumpToTask && (
          <div className="mt-7 pt-5 border-t" style={{ borderColor: "var(--ctp-surface0)" }}>
            <div className="text-[11px] uppercase tracking-wider font-extrabold mb-3" style={{ color: "var(--ctp-mauve)" }}>
              🎯 Used in {stepLinks.length} step{stepLinks.length === 1 ? "" : "s"}
            </div>
            <div className="flex flex-wrap gap-2">
              {stepLinks.map(({ t, i }) => {
                const isCurrent = t.id === taskId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onJumpToTask(t.id)}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-[12px] font-bold transition-colors"
                    style={{
                      background: isCurrent ? "rgba(203,166,247,0.16)" : "var(--ctp-mantle)",
                      color: "var(--ctp-text)",
                      border: `1px solid ${isCurrent ? "rgba(203,166,247,0.55)" : "var(--ctp-surface0)"}`,
                    }}
                    onMouseEnter={(e) => {
                      if (!isCurrent) e.currentTarget.style.background = "var(--ctp-surface0)";
                    }}
                    onMouseLeave={(e) => {
                      if (!isCurrent) e.currentTarget.style.background = "var(--ctp-mantle)";
                    }}
                    title={isCurrent ? "You're on this step now" : `Jump to Step ${i + 1}`}
                  >
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold"
                      style={{
                        background: isCurrent ? "var(--ctp-mauve)" : "var(--ctp-surface1)",
                        color: isCurrent ? "var(--ctp-crust)" : "var(--ctp-subtext0)",
                      }}
                    >
                      {i + 1}
                    </span>
                    <span className="truncate max-w-[180px]">{t.title}</span>
                    {!isCurrent && <span className="text-[11px] opacity-60">→</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {theory.references && theory.references.length > 0 && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--ctp-surface0)" }}>
            <div className="text-[11px] uppercase tracking-wider font-extrabold mb-2" style={{ color: "var(--ctp-mauve)" }}>
              Dig deeper
            </div>
            <ul className="space-y-1.5">
              {theory.references.map((r, i) => (
                <li key={i}>
                  <a href={r.url} target="_blank" rel="noreferrer"
                     className="inline-flex items-center gap-1 text-[13px] font-semibold hover:underline"
                     style={{ color: "var(--ctp-blue)" }}>
                    → {r.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function Markdown({ body }: { body: string }) {
  const paragraphs = body.split(/\n\n+/).filter((p) => p.trim().length > 0);
  return (
    <div style={{ color: "var(--ctp-subtext1)" }}>
      {paragraphs.map((p, i) => {
        // Standalone image paragraph: ![alt](url) on its own line.
        const img = p.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (img) {
          return (
            <figure key={i} className="my-4 flex justify-center">
              <img
                src={img[2]}
                alt={img[1]}
                className="max-w-[260px] w-full h-auto"
              />
            </figure>
          );
        }
        return (
          <p key={i} className="text-[14px] leading-relaxed mb-3 last:mb-0">
            {renderInline(p)}
          </p>
        );
      })}
    </div>
  );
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
    if (tok.startsWith("**")) {
      out.push(<strong key={++key} style={{ color: "var(--ctp-text)" }}>{tok.slice(2, -2)}</strong>);
    } else {
      out.push(
        <code key={++key} className="font-mono text-[12px] px-1 py-0.5 rounded"
              style={{ background: "var(--ctp-surface0)", color: "var(--ctp-mauve)" }}>
          {tok.slice(1, -1)}
        </code>,
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/* ─────────────────────────────────────────────────────────────────
 *  Quiz body — same flow as QuizModal, inline.
 * ───────────────────────────────────────────────────────────────── */
function QuizBody({
  quiz,
  onCompleted,
  onPrev,
  onNext,
  position,
}: {
  quiz: LessonTaskQuiz;
  conceptIds?: string[];
  projectId: string;
  taskId: string;
  onCompleted?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  position?: { index: number; total: number };
}) {
  const awardXp = useStore((s) => s.awardXp);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const total = quiz.questions.length;
  const q = quiz.questions[step];
  const isCorrect = picked !== null && picked === q?.correctIndex;
  const bonus = quiz.bonusXp ?? 15;

  function pick(idx: number) {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === q.correctIndex) setCorrectCount((n) => n + 1);
  }

  function next() {
    if (step + 1 < total) {
      setStep(step + 1);
      setPicked(null);
    } else {
      awardXp(bonus, "Quiz cleared");
      setDone(true);
      onCompleted?.();
    }
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto" style={{ background: "var(--ctp-base)" }}>
      <div className="h-1" style={{ background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))" }} />
      <div className="max-w-[760px] mx-auto px-6 py-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1" style={{ color: "var(--snap-pink)" }}>
              <span>🧠</span><span>{done ? "Quiz complete" : "Quick check"}</span>
            </div>
            <h2 className="hero-text text-2xl leading-tight">{quiz.title ?? "Quick check"}</h2>
          </div>
          <NavStrip position={position} onPrev={onPrev} onNext={onNext} />
        </div>

        {!done && (
          <div className="flex gap-1.5 mb-4">
            {quiz.questions.map((_, i) => (
              <span key={i} className="h-1.5 flex-1 rounded-full transition-colors"
                    style={{
                      background:
                        i < step ? "var(--ctp-green)" :
                        i === step ? "var(--ctp-mauve)" :
                        "var(--ctp-surface0)",
                    }} />
            ))}
          </div>
        )}

        {done ? (
          <FinalScore correct={correctCount} total={total} bonus={bonus} onNext={onNext} />
        ) : (
          <>
            <p className="text-[15px] font-semibold mb-4 leading-relaxed" style={{ color: "var(--ctp-text)" }}>
              {q.q}
            </p>
            <div className="space-y-2">
              {q.options.map((opt, i) => {
                const isPicked = picked === i;
                const isAnswerRevealed = picked !== null;
                const isThisCorrect = i === q.correctIndex;
                let bg = "var(--ctp-mantle)";
                let border = "var(--ctp-surface0)";
                let color = "var(--ctp-text)";
                let accent = "";
                if (isAnswerRevealed) {
                  if (isThisCorrect) {
                    bg = "rgba(166,227,161,0.15)";
                    border = "var(--ctp-green)";
                    accent = "✓";
                  } else if (isPicked) {
                    bg = "rgba(243,139,168,0.15)";
                    border = "var(--ctp-red)";
                    accent = "✗";
                  } else {
                    color = "var(--ctp-subtext0)";
                  }
                }
                return (
                  <button
                    key={i}
                    onClick={() => pick(i)}
                    disabled={isAnswerRevealed}
                    className="w-full text-left rounded-xl px-4 py-3 transition-all press-bounce flex items-center gap-3"
                    style={{
                      backgroundColor: bg,
                      border: `2px solid ${border}`,
                      color,
                      cursor: isAnswerRevealed ? "default" : "pointer",
                    }}
                  >
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
                      style={{
                        background: isAnswerRevealed && isThisCorrect ? "var(--ctp-green)" :
                                    isAnswerRevealed && isPicked     ? "var(--ctp-red)"   :
                                    "var(--ctp-surface0)",
                        color: isAnswerRevealed && (isThisCorrect || isPicked) ? "var(--ctp-crust)" : "var(--ctp-subtext0)",
                      }}
                    >
                      {accent || String.fromCharCode(65 + i)}
                    </span>
                    <span className="text-[14px] font-medium flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>

            {picked !== null && (
              <div className="mt-4 rounded-lg px-4 py-3"
                   style={{
                     backgroundColor: isCorrect ? "rgba(166,227,161,0.08)" : "rgba(243,139,168,0.08)",
                     borderLeft: `3px solid ${isCorrect ? "var(--ctp-green)" : "var(--ctp-red)"}`,
                   }}>
                <div className="text-[10px] uppercase tracking-wider font-extrabold mb-1"
                     style={{ color: isCorrect ? "var(--ctp-green)" : "var(--ctp-red)" }}>
                  {isCorrect ? "Nailed it" : "Not quite"}
                </div>
                <p className="text-[13px] leading-relaxed" style={{ color: "var(--ctp-subtext1)" }}>
                  {q.explain}
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between">
              <span className="text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>
                {picked === null ? "Pick an answer to continue" : `${correctCount}/${step + 1} so far`}
              </span>
              <button
                onClick={next}
                disabled={picked === null}
                className="px-5 py-2 rounded-full text-[13px] font-extrabold press-bounce disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                  color: "#11111b",
                }}
              >
                {step + 1 < total ? "Next →" : "Finish quiz"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function FinalScore({ correct, total, bonus, onNext }: { correct: number; total: number; bonus: number; onNext?: () => void }) {
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const flavor =
    pct === 100 ? "Perfect run! 🔥" :
    pct >= 67  ? "Solid! 💪" :
    pct >= 34  ? "Halfway there 🚀" :
                 "Worth a re-read 📖";
  return (
    <div className="text-center py-6">
      <div className="text-6xl mb-3">🧠</div>
      <div className="text-[28px] font-extrabold mb-1 hero-text">{correct} / {total}</div>
      <div className="text-[14px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>{flavor}</div>
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-extrabold mb-5"
           style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}>
        ✨ +{bonus} XP earned
      </div>
      {onNext && (
        <div>
          <button onClick={onNext}
                  className="px-6 py-2.5 rounded-full text-[13px] font-extrabold press-bounce"
                  style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}>
            Next concept →
          </button>
        </div>
      )}
    </div>
  );
}
