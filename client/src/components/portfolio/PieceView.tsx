// One renderer for a frozen piece, everywhere it appears: the child's site, the
// teacher's review card, the parent view and the public wall (W10, SPEC §9.4).
// Props only: no store, catalog or network imports. It never runs the child's
// code; it draws the frozen data and nothing else.

import { useEffect, useMemo, useRef, useState } from "react";
import type { ComicPiece, FrozenPiece, MazeBoard, MazeReplay, MazeRunPiece, PythonOutputPiece, SheetPiece, WebAppPiece } from "@/lib/portfolio/types";
import { wallDoc } from "@/lib/portfolio/webWall";
import "./portfolio.css";

export type PieceAudience = "child" | "teacher" | "public";

export interface PieceViewProps {
  piece: FrozenPiece;
  audience: PieceAudience;
  /** Sheet lines the teacher chose to leave off the public card. */
  hiddenFields?: readonly string[];
  /** Teacher only: toggle a sheet line on or off the public card. */
  onToggleHide?(label: string): void;
  /** Off when the surrounding card already shows the piece's title. */
  showHeader?: boolean;
  /** Turns a frozen image ref into a src. Each surface supplies its own: the
   *  public route for the wall, an authenticated fetch for the child, the
   *  teacher and the parent (an <img> can't send their header). */
  loadImage?(ref: string): Promise<string>;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function PieceView({ piece, audience, hiddenFields = [], onToggleHide, showHeader = true, loadImage }: PieceViewProps) {
  return (
    <section className="pf-piece" aria-label={piece.title}>
      {showHeader && (
        <div className="pf-piece-h">
          <h3 className="pf-piece-title">{piece.title}</h3>
          <span className="pf-piece-sub">{piece.lessonTitle}</span>
        </div>
      )}
      {(piece.kind === "maze-run" || piece.kind === "game-run") && <MazeRun piece={piece} />}
      {piece.kind === "python-output" && <PythonOutput piece={piece} />}
      {piece.kind === "comic" && <Comic piece={piece} loadImage={loadImage} />}
      {piece.kind === "web-app" && <WebApp piece={piece} />}
      {piece.kind === "sheet" && (
        <Sheet piece={piece} audience={audience} hiddenFields={hiddenFields} onToggleHide={onToggleHide} />
      )}
      {piece.kind === "hatch-exhibit" && (
        // No freezer offers this kind yet (FREEZABLE_KINDS); say so rather than draw a guess.
        <p className="pf-piece-sub">This piece can't be shown yet.</p>
      )}
      <Footer piece={piece} />
    </section>
  );
}

function MazeRun({ piece }: { piece: MazeRunPiece }) {
  // Only levels with a saved program show counts; never total or estimate.
  // "Final program" is the LAST level's own program (the fix step), or nothing:
  // never an earlier level's counts standing in for it.
  const final = piece.levels[piece.levels.length - 1];
  const last = final && final.blocks !== null ? final : null;
  const counts = (l: MazeRunPiece["levels"][number]) =>
    [plural(l.blocks ?? 0, "block"), l.loops ? plural(l.loops, "loop") : null, l.decisions ? plural(l.decisions, "decision") : null]
      .filter(Boolean)
      .join(" · ");
  // The board on show: the last level with a replay, else the last board.
  const boards = piece.levels.filter((l) => l.board);
  const [sel, setSel] = useState<string | null>(
    () => [...boards].reverse().find((l) => l.replay)?.taskId ?? boards[boards.length - 1]?.taskId ?? null,
  );
  const shown = piece.levels.find((l) => l.taskId === sel && l.board);
  const shownN = shown ? piece.levels.indexOf(shown) + 1 : 0;
  return (
    <>
      {shown?.board && (
        <MazeBoardView
          key={shown.taskId}
          board={shown.board}
          replay={shown.replay ?? null}
          label={`Level ${shownN} · ${shown.title}`}
        />
      )}
      <div className="pf-stats">
        <span className="pf-stat">{plural(piece.levels.length, "level")} solved</span>
        {last && <span className="pf-stat">Final program: {counts(last)}</span>}
      </div>
      <ol className="pf-levels">
        {piece.levels.map((l, i) => (
          <li className={`pf-level${l.taskId === sel ? " is-shown" : ""}`} key={l.taskId}>
            <span className="pf-level-n" aria-hidden>{i + 1}</span>
            <span className="pf-level-t">{l.title}</span>
            <span className="pf-level-c">
              {l.blocks === null ? "Solved" : counts(l)}
              {l.replay && l.taskId !== sel && (
                <button type="button" className="pf-toggle pf-watch" onClick={() => setSel(l.taskId)} aria-label={`Watch level ${i + 1}`}>
                  ▶ Watch
                </button>
              )}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

const STEP_MS = 420;

/** The level's real board, and the robot running the child's saved program on
 *  it, on a loop. With no replay (no saved program), the board and the robot
 *  at the start, never an invented path. */
function MazeBoardView({ board, replay, label }: { board: MazeBoard; replay: MazeReplay | null; label: string }) {
  const [i, setI] = useState(-1); // -1: at the start
  const [paused, setPaused] = useState(false);
  const n = replay?.steps.length ?? 0;
  useEffect(() => {
    if (!replay || paused) return;
    const wait = i < 0 ? 900 : i >= n - 1 ? 2200 : STEP_MS;
    const t = window.setTimeout(() => setI(i >= n - 1 ? -1 : i + 1), wait);
    return () => window.clearTimeout(t);
  }, [i, n, paused, replay]);

  const steps = replay?.steps ?? [];
  const at = i < 0 ? board.start : steps[i];
  const from = i <= 0 ? board.start : steps[i - 1];
  const step = i >= 0 ? steps[i] : null;
  const end = !!replay && i === n - 1;
  const dir = at.x > from.x ? "right" : at.x < from.x ? "left" : at.y < from.y ? "up" : at.y > from.y ? "down" : null;
  const pose = end && replay!.reached ? "celebrate" : step?.bump || (end && replay!.crashed) ? "bonk" : dir ? `walk-${dir === "left" ? "right" : dir}` : "idle";
  const taken = new Set(steps.slice(0, i + 1).filter((s) => s.part).map((s) => `${s.x},${s.y}`));
  const trail = board.trail ? new Set([board.start, ...steps.slice(0, i + 1)].map((s) => `${s.x},${s.y}`)) : null;
  const box = (x: number, y: number) => ({
    left: `${(x / board.cols) * 100}%`, top: `${(y / board.rows) * 100}%`,
    width: `${100 / board.cols}%`, height: `${100 / board.rows}%`,
  });
  const caption = !replay
    ? "Solved. No saved program to replay for this level."
    : end
      ? replay.reached ? "Made it!" : replay.crashed ? "Bump! The program stops here." : "The program ends here."
      : "The program, running";
  return (
    <figure className="pf-maze">
      <div
        className="pf-maze-board"
        style={{ aspectRatio: `${board.cols} / ${board.rows}`, maxWidth: `min(100%, ${Math.round(360 * Math.min(1, board.cols / board.rows) + 0.5)}px)` }}
        role="img"
        aria-label={`${label}: ${replay ? `the saved program runs on the board${replay.reached ? " and reaches the goal" : ""}` : "the board"}`}
      >
        {Array.from({ length: board.cols * board.rows }, (_, k) => {
          const x = k % board.cols, y = Math.floor(k / board.cols);
          return (
            <span
              key={k}
              className={`pf-maze-cell${trail?.has(`${x},${y}`) ? " is-trail" : ""}`}
              style={{ ...box(x, y), ...(board.art.floor ? { backgroundImage: `url(${board.art.floor})` } : {}) }}
            />
          );
        })}
        {board.walls.map((w) => (
          <span key={`w${w.x},${w.y}`} className="pf-maze-thing" style={box(w.x, w.y)}>
            {w.art ? <img src={w.art} alt="" /> : <span className="pf-maze-emoji">{board.emoji.wall}</span>}
          </span>
        ))}
        {board.parts.map((p) => (
          <span key={`p${p.x},${p.y}`} className={`pf-maze-thing pf-maze-part${taken.has(`${p.x},${p.y}`) ? " is-taken" : ""}`} style={box(p.x, p.y)}>
            {board.art.part ? <img src={board.art.part} alt="" /> : <span className="pf-maze-emoji">⚙️</span>}
          </span>
        ))}
        <span className="pf-maze-thing pf-maze-goal" style={box(board.target.x, board.target.y)}>
          {board.art.target ? <img src={board.art.target} alt="" /> : <span className="pf-maze-emoji">{board.emoji.target}</span>}
        </span>
        <span className="pf-maze-robot" style={{ ...box(at.x, at.y), transitionDuration: i < 0 ? "0ms" : `${STEP_MS}ms` }}>
          {board.art.robotSheet ? (
            <span className={`pf-robo pf-robo--${pose}`} style={{ backgroundImage: `url(${board.art.robotSheet})`, transform: dir === "left" ? "scaleX(-1)" : undefined }} />
          ) : board.art.robot ? (
            <img src={board.art.robot} alt="" />
          ) : (
            <span className={`pf-maze-emoji pf-robo-emoji pf-robo--${pose}`}>{board.emoji.robot}</span>
          )}
        </span>
      </div>
      <figcaption className="pf-maze-cap">
        <span>{label} · {caption}</span>
        {replay && (
          <button type="button" className="pf-toggle" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            {paused ? "▶ Play" : "❚❚ Pause"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}

function Comic({ piece, loadImage }: { piece: ComicPiece; loadImage?(ref: string): Promise<string> }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // Load once per image: callers pass a fresh loader closure on each render.
  const loader = useRef(loadImage);
  loader.current = loadImage;
  useEffect(() => {
    let live = true;
    let made: string | null = null;
    setSrc(null);
    setFailed(false);
    if (!loader.current) {
      setFailed(true);
      return;
    }
    loader.current(piece.image.ref)
      .then((u) => {
        if (!live) return;
        if (u.startsWith("blob:")) made = u;
        setSrc(u);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [piece.image.ref]);
  return (
    <figure className="pf-comic">
      {src ? (
        <img src={src} alt={piece.heroName ? `A comic page starring ${piece.heroName}` : "A four-panel comic page"} />
      ) : (
        <div className="pf-comic-wait">{failed ? "The picture didn't load." : "Loading the picture…"}</div>
      )}
      {piece.heroName && <figcaption className="pf-piece-sub">Starring {piece.heroName}</figcaption>}
    </figure>
  );
}

function PythonOutput({ piece }: { piece: PythonOutputPiece }) {
  return (
    <div className="pf-code-pair">
      <figure className="pf-code">
        <figcaption className="pf-sheet-k">My program</figcaption>
        <pre><code>{piece.code}</code></pre>
      </figure>
      <figure className="pf-code">
        <figcaption className="pf-sheet-k">
          What it printed{piece.passed === true ? " · it passed the check" : ""}
        </figcaption>
        <pre><code>{piece.output || "(nothing printed)"}</code></pre>
      </figure>
    </div>
  );
}

/** The child's app as a still; "Try it" runs it in a locked frame (webWall.ts).
 *  A second load means the app navigated its frame: it is stopped. */
function WebApp({ piece }: { piece: WebAppPiece }) {
  const [run, setRun] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [code, setCode] = useState(false);
  const [mount, setMount] = useState(0);
  const loads = useRef(0);
  const doc = useMemo(() => wallDoc(piece.files, run), [piece.files, run]);
  const restart = (next: boolean) => {
    loads.current = 0;
    setStopped(false);
    setRun(next);
    setMount((m) => m + 1);
  };
  return (
    <div className="pf-app">
      <div className="pf-app-phone">
        <iframe
          key={mount}
          title={run ? `${piece.title}, running` : `${piece.title}, a still picture`}
          sandbox={run ? "allow-scripts allow-forms" : ""}
          referrerPolicy="no-referrer"
          srcDoc={doc}
          tabIndex={run ? 0 : -1}
          className={run ? "is-running" : undefined}
          onLoad={() => {
            loads.current += 1;
            if (loads.current > 1) {
              setStopped(true);
              setRun(false);
              setMount((m) => m + 1);
              loads.current = 0;
            }
          }}
        />
      </div>
      <div className="pf-app-side">
        {stopped && <p className="pf-banner" role="status">This app tried to open another page, so it was stopped.</p>}
        <p className="pf-piece-sub">
          {run ? "It's running. Anything you type stays on this screen and is gone when you leave." : "A still picture of the app. Tap Try it to use it."}
        </p>
        <div className="pf-actions" style={{ justifyContent: "flex-start" }}>
          <button type="button" className="pf-toggle" aria-pressed={run} onClick={() => restart(!run)}>{run ? "Stop" : "Try it"}</button>
          <button type="button" className="pf-toggle" aria-pressed={code} onClick={() => setCode((c) => !c)}>{code ? "Hide the code" : "See the code"}</button>
        </div>
        {code && piece.files.map((f) => (
          <figure className="pf-code" key={f.name}>
            <figcaption className="pf-sheet-k">{f.name}</figcaption>
            <pre><code>{f.text}</code></pre>
          </figure>
        ))}
      </div>
    </div>
  );
}

function Sheet({
  piece, audience, hiddenFields, onToggleHide,
}: { piece: SheetPiece; audience: PieceAudience; hiddenFields: readonly string[]; onToggleHide?(label: string): void }) {
  const toggles = audience === "teacher" && !!onToggleHide;
  return (
    <div className="pf-sheet">
      {piece.fields.map((f) => {
        const byRule = f.hidden === "rule";
        const byTeacher = f.hidden === "teacher" || hiddenFields.includes(f.label);
        let value: React.ReactNode = f.value;
        let cls = "pf-sheet-v";
        if (audience === "public" && byRule) {
          value = "a person I know";
          cls += " is-left-out";
        } else if (audience === "public" && byTeacher) {
          value = "Left out by my teacher";
          cls += " is-left-out";
        } else if (byRule || byTeacher) {
          cls += " is-teacher-only";
          value = (
            <>
              {f.value}
              <em className="pf-sheet-note">{byRule ? "Never shown on the wall" : "Left off the wall by the teacher"}</em>
            </>
          );
        }
        return (
          <div className={`pf-sheet-row${toggles ? " has-action" : ""}`} key={f.label}>
            <span className="pf-sheet-k">{f.label}</span>
            <span className={cls}>{value}</span>
            {toggles && (
              <span className="pf-sheet-a">
                {!byRule && (
                  <button type="button" className="pf-toggle" onClick={() => onToggleHide!(f.label)} aria-pressed={byTeacher}>
                    {byTeacher ? "Show on wall" : "Leave off wall"}
                  </button>
                )}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Footer({ piece }: { piece: FrozenPiece }) {
  const concepts = piece.concepts.slice(0, 4);
  return (
    <div className="pf-stats" aria-label="What this used">
      {concepts.map((c) => (
        <span className="pf-chip" key={c.id}>{c.title}</span>
      ))}
      <span className="pf-stat">{piece.steps.done} of {piece.steps.total} steps</span>
    </div>
  );
}
