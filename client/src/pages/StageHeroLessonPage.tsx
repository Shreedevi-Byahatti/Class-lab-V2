import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { MazeStage, type MazeStageRef, type MazeConfig } from "@/lib/blockly/stages/MazeStage";

/**
 * STUDENT WORKSPACE — "stable shell" model (the proposed better ClassLab layout).
 *
 *   ┌─ shell top bar: exit · title · progress N/total · ⛶ ───────────┐
 *   │  BOARDS PANEL   │   STAGE (hero)        │   ACTIVITY NAVIGATOR  │
 *   │  one container, │   + code tray         │   N/total + step      │
 *   │  3 boards,      │   (BlockLab)          │   bubbles ●◉○ +       │
 *   │  CROSSFADE      │                       │   current-step detail │
 *   └────────────────┴───────────────────────┴───────────────────────┘
 *
 * The shell (top bar + activity rail) never moves. BlockLab is the pluggable
 * doing surface. Concepts / Concie / Board are three CONTENTS in ONE fixed
 * container that crossfade in place — no whole-center relayout (the jank in the
 * shipping EditorTabs, where picking a tab swaps the entire workspace).
 *
 * Demonstrable on /lesson; components (BoardsPanel, ActivityRail) are written to
 * be liftable into the real EditorTabs. Reuses the real MazeStage engine.
 */

type Beat = { caption?: string; say?: string };
type Theory = { title?: string; body?: string; beats?: Beat[] };
type Task = { id: string; title: string; instructions?: string; hints?: string[]; stageConfig?: MazeConfig; theory?: Theory; rescuesFriend?: string };
type Crew = { id?: string; name: string; emoji?: string };
type Lesson = { id: string; title: string; crew?: Crew[]; tasks: Task[] };

const PALETTE = [
  { dir: "up", icon: "⬆️" },
  { dir: "right", icon: "➡️" },
  { dir: "down", icon: "⬇️" },
  { dir: "left", icon: "⬅️" },
] as const;
type Dir = (typeof PALETTE)[number]["dir"];
const iconOf = (d: Dir) => PALETTE.find((p) => p.dir === d)!.icon;

export function StageHeroLessonPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [ti, setTi] = useState(0);
  const [program, setProgram] = useState<Dir[]>([]);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<"idle" | "win" | "lose">("idle");
  const [boardsOpen, setBoardsOpen] = useState(true);
  const stageRef = useRef<MazeStageRef>(null);

  useEffect(() => {
    let alive = true;
    import(`@/data/projects/${projectId}.json`)
      .then((m) => { if (alive) setLesson(m.default as Lesson); })
      .catch(() => { if (alive) setLesson(null); });
    return () => { alive = false; };
  }, [projectId]);

  const task = lesson?.tasks[ti];
  const config = task?.stageConfig as MazeConfig | undefined;
  const isLast = !!lesson && ti >= lesson.tasks.length - 1;

  const reset = useCallback(() => { setProgram([]); setResult("idle"); stageRef.current?.reset(); }, []);
  useEffect(() => { reset(); }, [ti, reset]);

  const add = (d: Dir) => { if (!running && result !== "win") setProgram((p) => (p.length < 14 ? [...p, d] : p)); };
  const undo = () => { if (!running) setProgram((p) => p.slice(0, -1)); };

  const run = async () => {
    if (running || program.length === 0) return;
    stageRef.current?.reset();
    setResult("idle");
    setRunning(true);
    for (const d of program) { await stageRef.current?.handlers.move?.(d); await new Promise((r) => setTimeout(r, 110)); }
    const res = stageRef.current?.getResult?.() ?? "running";
    setResult(res === "win" ? "win" : "lose");
    setRunning(false);
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };

  if (!lesson) return <div className="h-full grid place-items-center" style={{ backgroundColor: "var(--ctp-base)", color: "var(--ctp-overlay0)" }}>Loading…</div>;

  const completed = ti + (result === "win" ? 1 : 0);
  const friend = result === "win" ? lesson.crew?.find((c) => c.id === task?.rescuesFriend) : undefined;

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: "var(--ctp-base)" }}>
      {/* ── SHELL top bar (stable) ── */}
      <div className="flex items-center gap-3 px-3 py-2 shrink-0" style={{ borderBottom: "1px solid var(--ctp-surface0)" }}>
        <Link to="/modules/coding-fundamentals" className="grid h-8 w-8 place-items-center rounded-lg text-[13px]" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }} title="Exit">←</Link>
        <span className="text-[13px] font-extrabold" style={{ color: "var(--ctp-text)" }}>{lesson.title}</span>
        {/* progress */}
        <div className="ml-auto flex items-center gap-2">
          <div className="h-2 w-40 rounded-full overflow-hidden" style={{ backgroundColor: "var(--ctp-surface0)" }}>
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(completed / lesson.tasks.length) * 100}%`, backgroundColor: "var(--ctp-green)" }} />
          </div>
          <span className="text-[12px] font-extrabold tabular-nums" style={{ color: "var(--ctp-subtext0)" }}>{completed}/{lesson.tasks.length}</span>
        </div>
        <button onClick={toggleFullscreen} className="grid h-8 w-8 place-items-center rounded-lg text-base" style={{ backgroundColor: "var(--ctp-surface0)" }} title="Fullscreen (kiosk)">⛶</button>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* ── BOARDS PANEL (one container, crossfade) ── */}
        {boardsOpen ? (
          <BoardsPanel task={task} onCollapse={() => setBoardsOpen(false)} />
        ) : (
          <button onClick={() => setBoardsOpen(true)} className="w-10 shrink-0 flex flex-col items-center gap-3 pt-3 text-lg" style={{ borderRight: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }} title="Open boards">
            <span>📚</span><span>💬</span><span>🎨</span>
          </button>
        )}

        {/* ── DOING ZONE: stage hero + code tray ── */}
        <div className="flex flex-1 min-w-0 flex-col">
          <div className="relative flex-1 min-h-0 grid place-items-center p-4">
            {config ? (
              <div className="relative rounded-2xl p-2 h-full" style={{ aspectRatio: `${config.gridSize.cols} / ${config.gridSize.rows}`, maxWidth: "100%", backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)", boxShadow: "0 8px 40px rgba(0,0,0,0.25)" }}>
                <MazeStage key={`${lesson.id}-${ti}`} ref={stageRef} config={config} />
                {result !== "idle" && (
                  <div className="absolute inset-x-0 top-3 grid place-items-center pointer-events-none">
                    <div className="px-4 py-1.5 rounded-full text-[15px] font-extrabold shadow-lg" style={result === "win" ? { background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" } : { backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-yellow)" }}>
                      {result === "win" ? (friend ? `⭐ + ${friend.emoji} ${friend.name}!` : "⭐ You did it!") : "Try again!"}
                    </div>
                  </div>
                )}
              </div>
            ) : <span style={{ color: "var(--ctp-overlay0)" }}>No stage for this step.</span>}
          </div>

          {/* CODE TRAY (BlockLab) — one connected cluster */}
          <div className="flex items-center justify-center gap-3 px-3 py-3 shrink-0" style={{ borderTop: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}>
            <div className="flex items-center gap-1.5">
              {PALETTE.map((b) => (
                <button key={b.dir} onClick={() => add(b.dir)} disabled={running || result === "win"} className="grid h-12 w-12 place-items-center rounded-xl text-2xl active:translate-y-0.5 disabled:opacity-40" style={{ backgroundColor: "var(--ctp-blue)", boxShadow: "0 2px 0 rgba(0,0,0,.2)" }}>{b.icon}</button>
              ))}
            </div>
            <span className="text-xl" style={{ color: "var(--ctp-overlay1)" }}>→</span>
            <div className="flex items-center gap-1.5 rounded-xl px-2.5 py-2 overflow-x-auto" style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}>
              <span className="grid h-7 w-7 place-items-center rounded-md text-xs shrink-0" style={{ backgroundColor: "var(--ctp-peach)", color: "#11111b" }} title="when run">▶</span>
              {program.map((d, i) => <span key={i} className="grid h-11 w-11 place-items-center rounded-lg text-xl shrink-0" style={{ backgroundColor: "var(--ctp-blue)" }}>{iconOf(d)}</span>)}
              {result !== "win" && <span className="grid h-11 w-11 place-items-center rounded-lg shrink-0 animate-pulse" style={{ border: "2px dashed var(--ctp-surface2)" }} />}
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={undo} disabled={running || !program.length} className="grid h-12 w-12 place-items-center rounded-xl text-lg disabled:opacity-40" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }} title="Undo">⌫</button>
              <button onClick={reset} disabled={running} className="grid h-12 w-12 place-items-center rounded-xl text-lg disabled:opacity-40" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }} title="Reset">↺</button>
              {result === "win"
                ? <button onClick={() => (isLast ? navigate("/modules/coding-fundamentals") : setTi((t) => t + 1))} className="h-12 rounded-xl px-6 text-[15px] font-extrabold" style={{ backgroundColor: "var(--ctp-green)", color: "#11111b" }}>{isLast ? "Finish 🎉" : "Next →"}</button>
                : <button onClick={run} disabled={running || !program.length} className="h-12 rounded-xl px-7 text-[16px] font-extrabold disabled:opacity-40" style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}>{running ? "▶…" : "▶ Run"}</button>}
            </div>
          </div>
        </div>

        {/* ── ACTIVITY NAVIGATOR rail (stable) ── */}
        <ActivityRail lesson={lesson} ti={ti} completed={completed} onJump={(i) => setTi(i)} />
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * BOARDS PANEL — one fixed container, three boards, crossfade in place.
 * (Liftable into the real EditorTabs to replace the whole-center tab swap.)
 * ────────────────────────────────────────────────────────────────────────── */
const BOARDS = [
  { id: "concepts", icon: "📚", label: "Learn", color: "var(--ctp-mauve)" },
  { id: "chat", icon: "💬", label: "Concie", color: "var(--snap-pink)" },
  { id: "board", icon: "🎨", label: "Board", color: "var(--snap-yellow)" },
] as const;
type BoardId = (typeof BOARDS)[number]["id"];

function BoardsPanel({ task, onCollapse }: { task?: Task; onCollapse: () => void }) {
  const [board, setBoard] = useState<BoardId>("concepts");
  return (
    <div className="flex w-80 shrink-0 flex-col" style={{ borderRight: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}>
      {/* segmented control */}
      <div className="flex items-center gap-1 p-1.5 shrink-0" style={{ borderBottom: "1px solid var(--ctp-surface0)" }}>
        {BOARDS.map((b) => {
          const on = board === b.id;
          return (
            <button key={b.id} onClick={() => setBoard(b.id)} className="flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-[12px] font-bold transition" style={{ backgroundColor: on ? b.color : "transparent", color: on ? "#11111b" : "var(--ctp-subtext0)" }}>
              <span>{b.icon}</span><span>{b.label}</span>
            </button>
          );
        })}
        <button onClick={onCollapse} className="grid h-7 w-7 place-items-center rounded-lg text-sm" style={{ color: "var(--ctp-overlay0)" }} title="Collapse">‹</button>
      </div>

      {/* ONE fixed container — the three boards crossfade in place */}
      <div className="relative flex-1 min-h-0">
        <Crossfade show={board === "concepts"}><Concepts task={task} /></Crossfade>
        <Crossfade show={board === "chat"}><Concie /></Crossfade>
        <Crossfade show={board === "board"}><Board /></Crossfade>
      </div>
    </div>
  );
}

/** Stacked absolute layer that fades + lifts in/out — the container never resizes. */
function Crossfade({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <div
      className="absolute inset-0 overflow-auto transition-all duration-300 ease-out"
      style={{ opacity: show ? 1 : 0, transform: show ? "translateY(0)" : "translateY(8px)", pointerEvents: show ? "auto" : "none" }}
      aria-hidden={!show}
    >
      {children}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * ACTIVITY NAVIGATOR — N-step model (Code.org-style status bubbles) +
 * current-step detail (the "activity area": title · instructions · hints).
 * ────────────────────────────────────────────────────────────────────────── */
function ActivityRail({ lesson, ti, completed, onJump }: { lesson: Lesson; ti: number; completed: number; onJump: (i: number) => void }) {
  const task = lesson.tasks[ti];
  const [hintN, setHintN] = useState(0);
  useEffect(() => { setHintN(0); }, [ti]);
  return (
    <aside className="flex w-72 shrink-0 flex-col" style={{ borderLeft: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}>
      {/* current-step detail */}
      <div className="px-4 py-3 shrink-0" style={{ borderBottom: "1px solid var(--ctp-surface0)" }}>
        <div className="text-[10px] uppercase tracking-wider font-bold" style={{ color: "var(--ctp-mauve)" }}>{`Step ${ti + 1} of ${lesson.tasks.length}`}</div>
        <h2 className="text-[16px] font-extrabold mt-0.5" style={{ color: "var(--ctp-text)" }}>{task?.title}</h2>
        {task?.instructions && <p className="text-[12px] mt-1 leading-snug" style={{ color: "var(--ctp-subtext0)" }}>{task.instructions}</p>}
        {task?.hints && task.hints.length > 0 && (
          <div className="mt-2">
            <button onClick={() => setHintN((n) => Math.min(n + 1, task.hints!.length))} className="text-[12px] font-bold" style={{ color: "var(--ctp-yellow)" }}>
              💡 {hintN < task.hints.length ? `Need help? (${hintN}/${task.hints.length})` : `Hints (${hintN}/${task.hints.length})`}
            </button>
            {hintN > 0 && (
              <div className="mt-1 rounded-md px-2 py-1.5 text-[12px] space-y-1" style={{ backgroundColor: "var(--ctp-base)", color: "var(--ctp-subtext1)" }}>
                {task.hints.slice(0, hintN).map((h, i) => <div key={i}>💡 {h}</div>)}
              </div>
            )}
          </div>
        )}
      </div>

      {/* N-step navigator (scales to any N) */}
      <div className="flex-1 min-h-0 overflow-auto px-3 py-3">
        <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "var(--ctp-overlay1)" }}>Steps</div>
        <ol className="space-y-1.5">
          {lesson.tasks.map((t, i) => {
            const done = i < completed;
            const current = i === ti;
            return (
              <li key={t.id}>
                <button onClick={() => onJump(i)} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition" style={{ backgroundColor: current ? "var(--ctp-surface0)" : "transparent", border: current ? "1px solid var(--ctp-mauve)" : "1px solid transparent" }}>
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold" style={{ backgroundColor: done ? "var(--ctp-green)" : current ? "var(--ctp-mauve)" : "var(--ctp-surface0)", color: done || current ? "#11111b" : "var(--ctp-overlay1)" }}>
                    {done ? "✓" : i + 1}
                  </span>
                  <span className="text-[12px] font-semibold truncate" style={{ color: current ? "var(--ctp-text)" : done ? "var(--ctp-subtext0)" : "var(--ctp-overlay0)" }}>{t.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
}

/* ── Board contents ── */
function Concepts({ task }: { task?: Task }) {
  const t = task?.theory;
  return (
    <div className="p-5">
      <div className="text-4xl mb-1">💡</div>
      <h3 className="text-xl font-extrabold" style={{ color: "var(--ctp-mauve)" }}>{t?.title ?? "Concept"}</h3>
      {t?.body && <p className="mt-2 text-[14px]" style={{ color: "var(--ctp-subtext1)" }}>{t.body}</p>}
      {t?.beats?.map((b, i) => (
        <div key={i} className="mt-3 rounded-xl p-3" style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}>
          {b.caption && <div className="text-[14px] font-bold" style={{ color: "var(--ctp-text)" }} dangerouslySetInnerHTML={{ __html: b.caption.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>") }} />}
          {b.say && <div className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>{b.say}</div>}
        </div>
      ))}
      <div className="mt-4 text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-overlay0)" }}>Teacher presents this</div>
    </div>
  );
}
function Concie() {
  return (
    <div className="flex h-full flex-col p-3">
      <div className="flex-1 space-y-2 overflow-auto">
        <Bubble who="Concie 🤖" tint="var(--snap-pink)" text="Hi! Stuck? Ask me how to fly Spark up to the star ⭐" />
        <Bubble who="You" tint="var(--ctp-blue)" me text="how do I go up?" />
        <Bubble who="Concie 🤖" tint="var(--snap-pink)" text="Tap the ⬆️ block — it flies Spark up one step. Add one, then press ▶ Run!" />
      </div>
      <div className="mt-2 flex gap-2">
        <input placeholder="Ask Concie…" className="flex-1 rounded-xl px-3 py-2 text-[13px]" style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-text)" }} />
        <button className="rounded-xl px-3 font-extrabold" style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}>↑</button>
      </div>
    </div>
  );
}
function Bubble({ who, text, tint, me }: { who: string; text: string; tint: string; me?: boolean }) {
  return (
    <div className={`max-w-[88%] ${me ? "ml-auto" : ""}`}>
      <div className="text-[10px] font-bold mb-0.5" style={{ color: tint }}>{who}</div>
      <div className="rounded-xl px-3 py-2 text-[13px]" style={{ backgroundColor: me ? "var(--ctp-surface0)" : "var(--ctp-base)", color: "var(--ctp-text)", border: "1px solid var(--ctp-surface0)" }}>{text}</div>
    </div>
  );
}
function Board() {
  return (
    <div className="h-full p-3">
      <div className="h-full rounded-xl grid place-items-center" style={{ backgroundColor: "#fff", border: "1px solid var(--ctp-surface0)", backgroundImage: "radial-gradient(#dbe0ea 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
        <div className="text-center px-4" style={{ color: "#9aa0b0" }}>
          <div className="text-4xl mb-2">🎨</div>
          <div className="text-[14px] font-bold">Shared whiteboard</div>
          <div className="text-[12px]">Teacher &amp; student sketch together.</div>
        </div>
      </div>
    </div>
  );
}
