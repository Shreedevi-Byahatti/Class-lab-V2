// One renderer for a frozen piece, everywhere it appears: the child's site, the
// teacher's review card, the parent view and the public wall (W10, SPEC §9.4).
// Props only: no store, catalog or network imports. It draws the frozen data;
// the only code it runs is a web-app's own files, in the locked frame
// (webWall.ts). Every card has a picture and a moving moment (Suneet,
// 2026-10-29), each with a pause control, and none shows anything the child
// didn't do.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
  /** "hero": only the piece's picture and its moving moment, for a card on a
   *  wall (the design's picture-first card, screenshots 14 and 20); "full" (the
   *  default): everything, for the piece page, the teacher and the send sheet. */
  variant?: "full" | "hero";
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function PieceView({ piece, audience, hiddenFields = [], onToggleHide, showHeader = true, loadImage, variant = "full" }: PieceViewProps) {
  if (variant === "hero") {
    return (
      <div className="pf-hero" aria-label={piece.title}>
        {piece.kind === "maze-run" && <MazeHero piece={piece} />}
        {piece.kind === "game-run" && (piece.art?.image ? <GameMoment art={piece.art} won={heroWon(piece)} /> : <MazeRun piece={piece} />)}
        {piece.kind === "python-output" && <PrintingHero piece={piece} />}
        {piece.kind === "comic" && <Comic piece={piece} loadImage={loadImage} />}
        {piece.kind === "web-app" && <WebApp piece={piece} compact />}
        {piece.kind === "sheet" && <Sheet piece={piece} audience={audience} hiddenFields={hiddenFields} onToggleHide={onToggleHide} />}
        {piece.kind === "hatch-exhibit" && <p className="pf-piece-sub">This piece can't be shown yet.</p>}
      </div>
    );
  }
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
      {piece.kind === "game-run" && piece.art?.image && (
        <GameMoment art={piece.art} won={final ? `${final.title} · won` : "Won"} />
      )}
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

const heroWon = (piece: MazeRunPiece) => {
  const last = piece.levels[piece.levels.length - 1];
  return last ? `${last.title} · won` : "Won";
};

/** A maze piece's picture on a card: its last replayed level (else its last
 *  board), the robot running the child's program. */
function MazeHero({ piece }: { piece: MazeRunPiece }) {
  const boards = piece.levels.filter((l) => l.board);
  const shown = [...boards].reverse().find((l) => l.replay) ?? boards[boards.length - 1];
  if (!shown?.board) return <MazeRun piece={piece} />;
  const n = piece.levels.indexOf(shown) + 1;
  return (
    <div className="pf-hero-maze">
      {shown.blocks !== null && <span className="pf-hero-badge">{plural(shown.blocks, "block")}</span>}
      <MazeBoardView board={shown.board} replay={shown.replay ?? null} label={`Level ${n} · ${shown.title}`} backdrop={piece.art?.image ?? null} />
    </div>
  );
}

/** The times-table card: the lesson's picture, with what the program printed
 *  printing over it. */
function PrintingHero({ piece }: { piece: PythonOutputPiece }) {
  return (
    <figure className="pf-printing">
      {piece.art?.image && <img className="pf-cover" src={piece.art.image} alt="" />}
      <div className="pf-printing-out"><PrintingOutput text={piece.output} /></div>
    </figure>
  );
}

const STEP_MS = 420;

/** The level's real board, and the robot running the child's saved program on
 *  it, on a loop. With no replay (no saved program), the board and the robot
 *  at the start, never an invented path. */
function MazeBoardView({ board, replay, label, backdrop = null }: { board: MazeBoard; replay: MazeReplay | null; label: string; backdrop?: string | null }) {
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
      {backdrop ? (
        // On a card: the lesson's own scene, wide, with the board on it.
        <div className="pf-maze-stage" style={{ backgroundImage: `url(${backdrop})` }}>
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
        </div>
      ) : (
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
      )}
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
  const [paused, setPaused] = useState(false);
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
        // A reading tour of the 2x2 page: each panel in turn, then the page.
        <div className={`pf-comic-stage${paused ? " is-paused" : ""}`}>
          <img src={src} alt={piece.heroName ? `A comic page starring ${piece.heroName}` : "A four-panel comic page"} />
        </div>
      ) : (
        <div className="pf-comic-wait">{failed ? "The picture didn't load." : "Loading the picture…"}</div>
      )}
      <figcaption className="pf-moment-cap">
        {piece.heroName && <span>Starring {piece.heroName}</span>}
        {src && <Pause paused={paused} onToggle={() => setPaused((p) => !p)} />}
      </figcaption>
    </figure>
  );
}

function PythonOutput({ piece }: { piece: PythonOutputPiece }) {
  return (
    <>
      {piece.art?.image && <img className="pf-cover" src={piece.art.image} alt="" />}
      <div className="pf-code-pair">
      <figure className="pf-code">
        <figcaption className="pf-sheet-k">My program</figcaption>
        <pre><code>{piece.code}</code></pre>
      </figure>
      <figure className="pf-code">
        <figcaption className="pf-sheet-k">
          What it printed{piece.passed === true ? " · it passed the check" : ""}
        </figcaption>
        <PrintingOutput text={piece.output} />
      </figure>
      </div>
    </>
  );
}

/** What the program printed, printing again line by line: its real output,
 *  never more. */
function PrintingOutput({ text }: { text: string }) {
  const lines = useMemo(() => (text ? text.replace(/\n$/, "").split("\n") : []), [text]);
  const [n, setN] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || !lines.length) return;
    const t = window.setTimeout(() => setN(n >= lines.length ? 0 : n + 1), n >= lines.length ? 2600 : n === 0 ? 700 : 420);
    return () => window.clearTimeout(t);
  }, [n, paused, lines.length]);
  if (!lines.length) return <pre><code>(nothing printed)</code></pre>;
  const shown = paused ? lines.length : n;
  return (
    <>
      <pre className="pf-term" aria-label={text}>
        <code aria-hidden>
          {lines.slice(0, shown).join("\n")}
          {shown < lines.length && <span className="pf-term-cursor">▌</span>}
        </code>
      </pre>
      <Pause paused={paused} onToggle={() => setPaused((p) => !p)} label="the printing" />
    </>
  );
}

/** One pause control for every moving card (WCAG 2.2.2). */
function Pause({ paused, onToggle, label = "the animation" }: { paused: boolean; onToggle(): void; label?: string }) {
  return (
    <button type="button" className="pf-toggle pf-pause" aria-pressed={paused} aria-label={`${paused ? "Play" : "Pause"} ${label}`} onClick={onToggle}>
      {paused ? "▶ Play" : "❚❚ Pause"}
    </button>
  );
}

/** A game card: the lesson's own art, and the winning moment played over it
 *  (the child won the last round to finish the lesson). Not a shot-by-shot
 *  replay: the shootout and archery stages don't save shots (Suneet,
 *  2026-10-29: the win moment now). */
function GameMoment({ art, won }: { art: NonNullable<MazeRunPiece["art"]>; won: string }) {
  const [paused, setPaused] = useState(false);
  const motion = art.motion ?? "goal";
  return (
    <figure className="pf-moment">
      <div className={`pf-scene pf-scene--${motion}${art.moment ? " has-moment" : ""}${paused ? " is-paused" : ""}`} role="img" aria-label={won}>
        <img className="pf-scene-a" src={art.image!} alt="" />
        {art.moment && <img className="pf-scene-b" src={art.moment} alt="" />}
        {motion === "goal" ? (
          <svg className="pf-scene-ball" viewBox="0 0 20 20" aria-hidden>
            <circle cx="10" cy="10" r="9" fill="white" stroke="black" strokeWidth="1" />
            <path d="M10 5 L13.8 7.8 L12.4 12.2 L7.6 12.2 L6.2 7.8 Z" fill="black" />
          </svg>
        ) : (
          <svg className="pf-scene-arrow" viewBox="0 0 60 12" aria-hidden>
            <line x1="2" y1="6" x2="50" y2="6" style={{ stroke: "var(--amber)" }} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M50 1 L59 6 L50 11 Z" style={{ fill: "var(--amber)" }} />
            <path d="M2 6 L8 1 M2 6 L8 11" style={{ stroke: "var(--pink)" }} strokeWidth="2" />
          </svg>
        )}
        <span className="pf-scene-burst" aria-hidden>{motion === "goal" ? "GOAL!" : "BULLSEYE!"}</span>
      </div>
      <figcaption className="pf-moment-cap">
        <span>{won}</span>
        <Pause paused={paused} onToggle={() => setPaused((p) => !p)} />
      </figcaption>
    </figure>
  );
}

/** The child's app as a still. Only a tap runs its code, in the locked frame
 *  (webWall.ts): "Play demo" (it types tasks into the app by itself) or "Try
 *  it" (the visitor uses it). A second load means the app navigated its
 *  frame: it is stopped. */
function WebApp({ piece, compact = false }: { piece: WebAppPiece; compact?: boolean }) {
  const [run, setRun] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [code, setCode] = useState(false);
  const [mount, setMount] = useState(0);
  const [demoOn, setDemoOn] = useState(false);
  const loads = useRef(0);
  // The short demo: the child's own app, typing and adding tasks by itself.
  // Only on a tap, never on view (Suneet, 2026-10-29): nothing of the child's
  // runs until someone asks for it.
  const demo = demoOn && !run;
  useEffect(() => {
    if (!demo) return;
    const t = window.setInterval(() => { loads.current = 0; setMount((m) => m + 1); }, 9000);
    return () => window.clearInterval(t);
  }, [demo]);
  const doc = useMemo(() => wallDoc(piece.files, run || demo, { demo }), [piece.files, run, demo]);
  // A new frame (mode change or remount) starts its own load count, so its
  // first load is never taken for the app leaving the frame.
  const frameKey = `${mount}:${run ? "run" : demo ? "demo" : "still"}`;
  useLayoutEffect(() => { loads.current = 0; }, [frameKey]);
  const restart = (next: boolean) => {
    loads.current = 0;
    setStopped(false);
    setDemoOn(false);
    setRun(next);
    setMount((m) => m + 1);
  };
  return (
    <div className={`pf-app${compact ? " is-compact" : ""}`}>
      <div className="pf-app-phone">
        <iframe
          key={frameKey}
          title={run ? `${piece.title}, running` : demo ? `${piece.title}, playing a short demo` : `${piece.title}, a still picture`}
          sandbox={run || demo ? "allow-scripts allow-forms" : ""}
          referrerPolicy="no-referrer"
          srcDoc={doc}
          tabIndex={run ? 0 : -1}
          className={run ? "is-running" : undefined}
          onLoad={() => {
            loads.current += 1;
            if (loads.current > 1) {
              setStopped(true);
              setRun(false);
              setDemoOn(false);
              setMount((m) => m + 1);
              loads.current = 0;
            }
          }}
        />
      </div>
      <div className="pf-app-side">
        {stopped && <p className="pf-banner" role="status">This app tried to open another page, so it was stopped.</p>}
        <p className="pf-piece-sub">
          {run
            ? "It's running. Anything you type stays on this screen and is gone when you leave."
            : demo
              ? "The app is showing what it does. Tap Try it to use it yourself."
              : "A still picture of the app. Tap Play demo to watch it work, or Try it to use it."}
        </p>
        <div className="pf-actions" style={{ justifyContent: "flex-start" }}>
          <button type="button" className="pf-toggle" aria-pressed={run} onClick={() => restart(!run)}>{run ? "Stop" : "Try it"}</button>
          {!run && (
            <button
              type="button"
              className={`pf-toggle${demo ? "" : " pf-play-demo"}`}
              aria-pressed={demo}
              onClick={() => { setStopped(false); setDemoOn((d) => !d); setMount((m) => m + 1); }}
            >
              {demo ? "■ Stop demo" : "▶ Play demo"}
            </button>
          )}
          {!compact && <button type="button" className="pf-toggle" aria-pressed={code} onClick={() => setCode((c) => !c)}>{code ? "Hide the code" : "See the code"}</button>}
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
  const [paused, setPaused] = useState(false);
  // The card's headline: the child's first line every audience may see.
  const lead = piece.fields.find((f) => !f.hidden && !hiddenFields.includes(f.label));
  return (
    <div className={`pf-sheet pf-sheet--card${paused ? " is-paused" : ""}`}>
      <div className="pf-sheet-hero">
        <HelperBot />
        {lead && (
          <div className="pf-sheet-hero-t">
            <span className="pf-sheet-hero-k">{lead.value}</span>
            <span className="pf-sheet-hero-v">{lead.label}</span>
          </div>
        )}
        <Pause paused={paused} onToggle={() => setPaused((p) => !p)} />
      </div>
      {piece.fields.map((f, i) => {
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
          <div className={`pf-sheet-row${toggles ? " has-action" : ""}`} key={f.label} style={{ animationDelay: `${300 + i * 260}ms` }}>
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

/** The card's picture for the Grades 6-8 sheets (their lessons have no art):
 *  a helper bot, drawn here, blinking with its signal pulsing. */
function HelperBot() {
  return (
    <svg className="pf-bot" viewBox="0 0 64 64" aria-hidden>
      <circle className="pf-bot-wave" cx="32" cy="9" r="6" />
      <line x1="32" y1="9" x2="32" y2="18" className="pf-bot-line" />
      <circle cx="32" cy="9" r="3" className="pf-bot-dot" />
      <rect x="12" y="18" width="40" height="32" rx="10" className="pf-bot-head" />
      <rect x="18" y="26" width="28" height="14" rx="7" className="pf-bot-face" />
      <circle cx="26" cy="33" r="3" className="pf-bot-eye" />
      <circle cx="38" cy="33" r="3" className="pf-bot-eye" />
      <rect x="22" y="52" width="20" height="6" rx="3" className="pf-bot-line" />
    </svg>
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
