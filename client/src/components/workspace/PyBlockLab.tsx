import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as Blockly from "blockly/core";
// Never call Blockly.inject() directly: injectBlockly() pins the stylesheet order.
import { injectBlockly } from "@/lib/blockly/inject";
import { resolvePyToolbox, generatePython, pyGenerator } from "@/lib/blockly/blocks-python"; // registers python blocks + generator
import { TeacherKeyCard, IconKey } from "@/components/workspace/TeacherKeyCard";
import { installBlocklyLocale } from "@/lib/blockly/locale";
import { registerBlocklyChaffHider } from "@/lib/blockly/chaff";
import { PySheet, type PyRun, type SheetGoal } from "@/components/workspace/PySheet";

// Loaded lazily (its own chunk), so it wires the locale (idempotent) and the
// chaff hider itself, exactly as WebBlockLab / AppLabPanel do.
installBlocklyLocale();
registerBlocklyChaffHider(() => {
  Blockly.WidgetDiv.hide();
  Blockly.DropDownDiv.hideWithoutAnimation();
});

/**
 * PyBlockLab — the EduBlocks-style block host for PYTHON lessons whose steps
 * declare `blockCanvas`. The student drags line-level Python blocks; on every
 * change we generate the real program and hand it up via `onSource`, which
 * writes the CURRENT step's `codeBuffers[taskId]`. ▶ Run & Check then goes
 * through the unchanged Pyodide run()/gradeSolution() path, so the block lesson
 * is graded by the same AST-forcing validators as a typed Python lesson.
 *
 * Deliberately a sibling of WebBlockLab, not a generalisation of it: the web
 * host is coupled to three file hats and a phone preview, and it is live in
 * classrooms. This one has ONE program and a console, and the code panel is
 * OPEN by default — seeing the Python you built is the lesson.
 */
export interface PyBlockLabProps {
  projectId: string; // stable mount + persistence key — the canvas grows across steps, never resets
  toolbox?: string; // per-step palette name (py-basics → py-functions → py-input → py-lists)
  initialBlocks?: unknown; // the saved project-level canvas, if any
  starterBlocks?: unknown; // first-time seed (the `# Start code here` hat)
  onSource: (code: string) => void;
  onSaveBlocks: (blocks: unknown) => void;
  /** ▶ Run & Check, with Anya's answers from the sheet (they feed input()). */
  onCheck: (answers: string[]) => void;
  running?: boolean;
  checkMsg?: { ok: boolean; text: string } | null;
  hints?: string[];
  /** 🗝️ TEACHER KEY (facilitators only, never a /play student). */
  teacherSolutionBlocks?: object;
  teacherKey?: { teaches?: string };
  teacherKeyAllowed?: boolean;
  /** The last ▶ Run & Check, replayed on the machine card over the canvas. */
  lastRun?: PyRun | null;
  /** Re-run the program for the always-visible sheet (never grades). */
  runLive?: (code: string, answers: string[]) => Promise<PyRun | null>;
  /** What this step's sheet asks for (ghost rows), and Anya's starting answers. */
  sheetGoal?: SheetGoal;
  defaultAnswers?: string[];
  /** The machine card's name + story persona (lesson `pyMachine`). */
  machineTitle?: string;
  persona?: string;
  /** Set when this step is done and the next one is a reading page: the machine
   *  card shows a "Next →" button instead of the page jumping away. */
  onContinue?: { label: string; go: () => void };
  /** The rail's Live preview slot (planner layout). When given, the homework
   *  sheet renders THERE and the canvas gets the whole centre; the Python is a
   *  hidden-by-default side column ("See the code"). */
  sheetSlot?: HTMLElement | null;
}

/** Dragging a block moves THAT line; the lines below close the gap. Blockly's
 *  default drags the whole tail with it, so "bin the number = 7 block" also
 *  binned every line under it, silently. Each block here is one line of
 *  Python, so moving one line is what the child means. Containers (for, def)
 *  still carry their own bodies. Hold Alt/Ctrl/⌘ to drag the tail along. */
//  Installed ONCE on the shared strategy prototype and gated to the workspaces
//  registered below, so maze / web / Robo canvases keep Blockly's default. (A
//  per-block setDragStrategy was tried first: a block dragged OUT of a drawer is
//  created mid-drag, and swapping its strategy then broke the drag and left the
//  insertion marker behind as a stray block.)
type HealProto = { shouldHealStack(e?: PointerEvent): boolean; workspace?: Blockly.Workspace; __pyLineDrag?: WeakSet<Blockly.Workspace> };
// The registry lives ON the prototype, not in this module: a second copy of
// this module (a hot reload, a duplicated chunk) must reuse the one patch and
// the one set, or its canvases silently fall back to dragging the whole tail.
const LINE_DRAG_WORKSPACES: WeakSet<Blockly.Workspace> = (() => {
  const proto = Blockly.dragging.BlockDragStrategy.prototype as unknown as HealProto;
  if (proto.__pyLineDrag) return proto.__pyLineDrag;
  const set = new WeakSet<Blockly.Workspace>();
  const base = proto.shouldHealStack;
  proto.shouldHealStack = function (this: HealProto, e?: PointerEvent) {
    if (this.workspace && set.has(this.workspace)) return !(e && (e.altKey || e.ctrlKey || e.metaKey));
    return base.call(this, e);
  };
  proto.__pyLineDrag = set;
  return set;
})();

/** Kids' pointers land short of the socket; Blockly's default 28px snap made
 *  5 of 10 careful QA drags miss and drop ON TOP of the program. Wider while a
 *  PyBlockLab is mounted, restored on unmount (Blockly.config is global). */
const PY_SNAP_RADIUS = 48;
const PY_CONNECTING_SNAP_RADIUS = 68;

const PY_THEME = Blockly.Theme.defineTheme("classlab-py", {
  name: "classlab-py",
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: "#f8fafc",
    toolboxBackgroundColour: "#ffffff",
    toolboxForegroundColour: "#1e2233",
    flyoutBackgroundColour: "#f1f5f9",
    flyoutForegroundColour: "#1e2233",
    flyoutOpacity: 1,
    scrollbarColour: "#cbd5e1",
    insertionMarkerColour: "#3B82F6",
  },
});

type Range = [number, number]; // [startLine, endLine] 0-indexed, inclusive

/** Map each block to the line range it produced in `text`, by matching the
 *  block's own generated code (`blockToCode(b, true)`) against the program's
 *  non-blank lines (trimmed, so indentation doesn't matter). */
function buildLineMap(text: string, ws: Blockly.Workspace): Record<string, Range> {
  const trimmed = text.replace(/\n+$/, "").split("\n").map((l) => l.trim());
  const nb: { idx: number; t: string }[] = [];
  trimmed.forEach((t, idx) => { if (t.length) nb.push({ idx, t }); });
  const map: Record<string, Range> = {};
  for (const b of ws.getAllBlocks(true)) {
    const raw = pyGenerator.blockToCode(b, true);
    const code = Array.isArray(raw) ? String(raw[0]) : String(raw);
    const snip = code.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!snip.length) continue;
    for (let i = 0; i + snip.length <= nb.length; i++) {
      let ok = true;
      for (let j = 0; j < snip.length; j++) if (nb[i + j].t !== snip[j]) { ok = false; break; }
      if (ok) { map[b.id] = [nb[i].idx, nb[i + snip.length - 1].idx]; break; }
    }
  }
  return map;
}

export function PyBlockLab({ projectId, toolbox, initialBlocks, starterBlocks, onSource, onSaveBlocks, onCheck, running, checkMsg, hints, teacherSolutionBlocks, teacherKey, teacherKeyAllowed = false, lastRun, runLive, sheetGoal = "table", defaultAnswers, machineTitle, persona, onContinue, sheetSlot }: PyBlockLabProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  // Narrow host (tablet / small laptop): the code panel stacks UNDER the canvas
  // instead of squeezing the canvas to a sliver beside it.
  const [narrow, setNarrow] = useState(false);
  const [loose, setLoose] = useState(0); // top-level stacks not joined to the program
  // Blockly's toolbox is its own absolutely-positioned layer over the left of
  // the canvas; overlays (the snap warning) start AFTER it or they slide under.
  const [toolboxW, setToolboxW] = useState(0);
  // An open drawer spans the narrow canvas; the zoom toolbar would sit on top
  // of its widest blocks ("Which table?" was hidden under − + Fit).
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Anya's answers (they feed input() for the live sheet AND Run & Check).
  const [answers, setAnswers] = useState<string[]>(() => defaultAnswers ?? ["7", "3", "8"]);
  // The sheet shows the last ▶ Run & Check until the child changes something,
  // then goes back to the live preview. `checkFresh` is that "nothing changed".
  const [checkFresh, setCheckFresh] = useState(false);
  useEffect(() => { if (lastRun) setCheckFresh(true); }, [lastRun?.id]);
  const [liveRun, setLiveRun] = useState<PyRun | null>(null);
  const [liveBusy, setLiveBusy] = useState(false);
  const liveSeq = useRef(0);
  const codeScrollRef = useRef<HTMLDivElement | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(0);
  useEffect(() => { setHintRevealed(0); setHintOpen(false); setKeyOpen(false); }, [hints, teacherSolutionBlocks]);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mapRef = useRef<Record<string, Range>>({});
  const [showCode, setShowCode] = useState(false);
  const [code, setCode] = useState("");
  const [hl, setHl] = useState<Range | null>(null);
  const [childBlocks, setChildBlocks] = useState(0);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [restoreAsk, setRestoreAsk] = useState(false);

  const restoreStarter = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || !starterBlocks) return;
    ws.clear();
    try {
      Blockly.serialization.workspaces.load(starterBlocks as object, ws);
    } catch (e) {
      console.warn("[PyBlockLab] restore starter failed:", e);
    }
    setRestoreAsk(false);
  }, [starterBlocks]);

  const cb = useRef({ onSource, onSaveBlocks });
  cb.current = { onSource, onSaveBlocks };

  const emit = useCallback(() => {
    const ws = wsRef.current;
    if (!ws) return;
    const program = generatePython(ws);
    setCode(program);
    mapRef.current = buildLineMap(program, ws);
    cb.current.onSource(program);
    cb.current.onSaveBlocks(Blockly.serialization.workspaces.save(ws));
    const tops = ws.getTopBlocks(false);
    const hats = tops.filter((b) => b.type === "py_start").length;
    setChildBlocks(ws.getAllBlocks(false).length - hats);
    setLoose(hats ? tops.length - hats : 0);
  }, []);

  const onSelect = useCallback((id: string | null) => {
    if (!id) { setHl(null); return; }
    const range = mapRef.current[id];
    setHl(range ? [range[0], range[1]] : null);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    // A narrow canvas (small laptop, tablet) starts zoomed out so a whole line
    // block fits beside the sheet. Chosen at inject time: a later setScale
    // zooms about the centre and slid the program under the toolbox.
    const startW = containerRef.current.getBoundingClientRect().width;
    const startScale = startW > 0 && startW < 620 ? 0.82 : 1;
    const ws = injectBlockly(containerRef.current, {
      renderer: "zelos",
      theme: PY_THEME,
      toolbox: resolvePyToolbox(toolbox) as unknown as Blockly.utils.toolbox.ToolboxDefinition,
      trashcan: true,
      grid: { spacing: 26, length: 2, colour: "rgba(59,130,246,0.14)", snap: true },
      // Same zoom policy as WebBlockLab: real zoom, app-styled buttons below
      // (Blockly's own controls draw from a remote sprite sheet, invisible offline).
      zoom: { controls: false, wheel: true, pinch: true, startScale, minScale: 0.4, maxScale: 1.3, scaleSpeed: 1.15 },
      move: { scrollbars: true, drag: true, wheel: true },
      sounds: false,
    });
    wsRef.current = ws;
    ws.getToolbox()?.clearSelection();
    const prevSnap = { snap: Blockly.config.snapRadius, connecting: Blockly.config.connectingSnapRadius };
    Blockly.config.snapRadius = PY_SNAP_RADIUS;
    Blockly.config.connectingSnapRadius = PY_CONNECTING_SNAP_RADIUS;

    const seed = (initialBlocks ?? starterBlocks) as object | undefined;
    if (seed) {
      try {
        Blockly.serialization.workspaces.load(seed, ws);
      } catch (e) {
        console.warn("[PyBlockLab] failed to load blocks:", e);
      }
    }
    LINE_DRAG_WORKSPACES.add(ws);
    emit();
    ws.getToolbox()?.clearSelection();

    if (import.meta.env.DEV) {
      const w = window as unknown as { __pyWs?: Blockly.WorkspaceSvg; __pyLoad?: (s: object) => number };
      w.__pyWs = ws;
      w.__pyLoad = (s: object) => { ws.clear(); Blockly.serialization.workspaces.load(s, ws); emit(); return ws.getAllBlocks(false).length; };
    }

    const handler = (event?: Blockly.Events.Abstract) => {
      if (event?.type === Blockly.Events.TOOLBOX_ITEM_SELECT) {
        setDrawerOpen(!!(event as Blockly.Events.ToolboxItemSelect).newItem);
        return;
      }
      if (event?.type === Blockly.Events.SELECTED) {
        onSelect((event as Blockly.Events.Selected).newElementId ?? null);
        return;
      }
      if (event?.isUiEvent) return;
      // The child is building again: the sheet goes back to live.
      setCheckFresh(false);
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(emit, 250);
    };
    ws.addChangeListener(handler);

    const measureToolbox = () => {
      const tb = containerRef.current?.querySelector(".blocklyToolbox");
      setToolboxW(tb ? Math.round(tb.getBoundingClientRect().width) : 0);
    };
    const ro = new ResizeObserver(() => { Blockly.svgResize(ws); measureToolbox(); });
    ro.observe(containerRef.current);
    const rootRo = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < 860));
    if (rootRef.current) rootRo.observe(rootRef.current);
    setTimeout(() => { Blockly.svgResize(ws); measureToolbox(); }, 0);

    return () => {
      clearTimeout(debounceRef.current);
      try {
        cb.current.onSaveBlocks(Blockly.serialization.workspaces.save(ws));
      } catch {
        /* ignore on teardown */
      }
      ro.disconnect();
      rootRo.disconnect();
      Blockly.config.snapRadius = prevSnap.snap;
      Blockly.config.connectingSnapRadius = prevSnap.connecting;
      ws.removeChangeListener(handler);
      LINE_DRAG_WORKSPACES.delete(ws);
      ws.dispose();
      wsRef.current = null;
    };
    // Mount ONCE per project so a step change does NOT dispose/reinject.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // Grow the palette WITHOUT remounting: the canvas + the student's blocks
  // survive; only the flyout drawer changes.
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;
    try {
      ws.updateToolbox(resolvePyToolbox(toolbox) as unknown as Blockly.utils.toolbox.ToolboxDefinition);
      ws.getToolbox()?.clearSelection();
    } catch (e) {
      console.warn("[PyBlockLab] updateToolbox failed:", e);
    }
  }, [toolbox]);

  useEffect(() => {
    if (!hl || !showCode) return;
    codeScrollRef.current?.querySelector(".pbl-line.hl")?.scrollIntoView({ block: "nearest" });
  }, [hl, showCode]);

  const handleCheck = () => {
    clearTimeout(debounceRef.current);
    emit();
    onCheck(answers);
  };

  const lines = useMemo(() => code.replace(/\n+$/, "").split("\n"), [code]);
  // The program's input() questions, in order: one answer box each on the sheet.
  const prompts = useMemo(() => [...code.matchAll(/input\(\s*"((?:[^"\\]|\\.)*)"\s*\)/g)].map((m) => m[1].trim()), [code]);
  const answerKey = answers.join("\u0001");

  // Live sheet: re-run the real program shortly after every change (blocks or
  // Anya's answers). Never grades; the newest request wins.
  useEffect(() => {
    if (!runLive || !code.trim()) return;
    const seq = ++liveSeq.current;
    const t = setTimeout(async () => {
      setLiveBusy(true);
      try {
        const r = await runLive(code, answers);
        if (seq === liveSeq.current && r) setLiveRun(r);
      } finally {
        if (seq === liveSeq.current) setLiveBusy(false);
      }
    }, 550);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, answerKey, runLive]);

  const shown = checkFresh && lastRun ? lastRun : liveRun;
  // The line an error points at (the lines only mean something for the
  // program that ran, which the live/fresh-check rule above guarantees).
  const errLine = shown && !shown.ok && shown.errorLine ? shown.errorLine - 1 : null;
  useEffect(() => {
    if (errLine === null || !showCode) return;
    codeScrollRef.current?.querySelector(".pbl-line.err")?.scrollIntoView({ block: "nearest" });
  }, [errLine, showCode, shown?.id]);

  const sheetNode = (
    <PySheet
      run={shown}
      busy={liveBusy || !!running}
      goal={sheetGoal}
      title={machineTitle ?? "Your program"}
      persona={persona}
      prompts={prompts}
      answers={answers}
      onAnswer={(i, v) => { setCheckFresh(false); setAnswers((a) => { const n = [...a]; n[i] = v; return n; }); }}
      // Offered whenever this step is COMPLETE (the page only passes it
      // then), even after the child tinkers and the sheet goes live again.
      onContinue={onContinue}
    />
  );
  const codeNode = (cls: string) => (
    <div ref={codeScrollRef} className={cls + " shrink-0 border-slate-700 overflow-auto bg-[#1e1e2e] text-[12px] leading-[1.6] font-mono pb-2 scroll-pt-12"}>
      {/* No top padding on the scroller: a sticky header sits BELOW it, and
          scrolled lines showed through that gap above "main.py". */}
      <div className="px-3 pt-2 pb-1 mb-1 sticky top-0 z-10 bg-[#181825]">
        <div className="font-bold" style={{ color: "#a6e3a1" }}>main.py</div>
        <div className="text-[10px] font-sans font-normal text-slate-400">Real Python. Every block you drop is one line. Tap a block to find its line.</div>
      </div>
      {(lines.length ? lines : [""]).map((ln, i) => {
        const on = !!hl && i >= hl[0] && i <= hl[1];
        const err = errLine === i;
        return (
          <div key={i} className={"pbl-line px-3 whitespace-pre flex" + (on ? " hl" : "") + (err ? " err" : "")} style={err ? { background: "rgba(239,68,68,0.28)", boxShadow: "inset 3px 0 0 #f87171", color: "#fff1f2" } : on ? { background: "rgba(59,130,246,0.30)", boxShadow: "inset 2px 0 0 #89b4fa", color: "#f5f3ff" } : { color: "#cdd6f4" }}>
            <span className="w-7 shrink-0 text-right pr-3 select-none" style={{ color: "#585b70" }}>{i + 1}</span>
            <span>{ln.length ? ln : " "}</span>
          </div>
        );
      })}
    </div>
  );

  return (
    <div ref={rootRef} className="py-block-lab flex-1 min-h-0 flex flex-col bg-white">
      {/* relative: the teacher-key popover anchors to THIS row (the canvas
       *  width), not to its button, so it can never run off the left edge. */}
      <div className="relative flex items-center gap-2 px-3 py-2 border-b border-slate-200 shrink-0 min-w-0">
        <span className="text-sm font-bold text-slate-700 whitespace-nowrap">🐍 Build with blocks</span>
        {checkMsg ? (
          <span className={"text-xs font-semibold min-w-0 truncate " + (checkMsg.ok ? "text-emerald-600" : "text-amber-600")} title={checkMsg.text}>{checkMsg.text}</span>
        ) : !narrow ? (
          <span className="text-xs text-slate-400 min-w-0 truncate">drag blocks — the real Python writes itself</span>
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          {teacherKeyAllowed && (teacherSolutionBlocks || teacherKey?.teaches) && (
            <div>
              <button
                onClick={() => setKeyOpen((o) => !o)}
                aria-label="Teacher key"
                aria-expanded={keyOpen}
                aria-haspopup="dialog"
                className="tk-key w-8 h-8 rounded-full inline-flex items-center justify-center"
              >
                <IconKey size={16} weight={1.9} />
              </button>
              {keyOpen && (
                <div
                  className="absolute right-2 top-full mt-1 w-[min(32rem,calc(100%-1rem))] rounded-2xl p-3 text-left z-30"
                  style={{ background: "var(--ctp-base)", border: "1px solid color-mix(in srgb, var(--ctp-mauve) 40%, transparent)", boxShadow: "0 16px 36px rgba(0,0,0,0.18)" }}
                >
                  <div className="text-[13px] font-extrabold mb-2" style={{ color: "var(--ctp-mauve)" }}>Teacher key</div>
                  {/* Taller + wider than Planner's: a Python solution is a whole program
                      (step 8 is 12 lines), and at 240px it shrank past reading. */}
                  <TeacherKeyCard solutionBlocks={teacherSolutionBlocks} teaches={teacherKey?.teaches} blocksHeight={420} />
                  <div className="flex items-center justify-end mt-1">
                    <button onClick={() => setKeyOpen(false)} className="text-[12px] font-extrabold" style={{ color: "var(--ctp-overlay1)" }}>Got it</button>
                  </div>
                </div>
              )}
            </div>
          )}
          {hints && hints.length > 0 && (
            <div className="relative">
              <button
                onClick={() => { setHintOpen((o) => !o); if (hintRevealed === 0) setHintRevealed(1); }}
                className="relative text-xs font-semibold px-2.5 py-1.5 rounded-md border border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100 whitespace-nowrap"
              >
                <span aria-hidden>💡</span> Hint
                {hintRevealed < hints.length && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold inline-flex items-center justify-center" style={{ background: "#d97706", color: "#fff", border: "1.5px solid #fff" }}>{hints.length - hintRevealed}</span>
                )}
              </button>
              {hintOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 z-30 rounded-xl p-3 shadow-xl" style={{ background: "#fffbeb", border: "1px solid #fcd34d" }}>
                  <div className="text-[13px] font-extrabold mb-1.5" style={{ color: "#b45309" }}>💡 Hint {Math.max(1, hintRevealed)} of {hints.length}</div>
                  <p className="text-[13px] leading-snug" style={{ color: "#5a4a2a" }}>{hints[Math.max(0, hintRevealed - 1)]}</p>
                  <div className="flex items-center justify-between mt-2.5">
                    <button onClick={() => setHintOpen(false)} className="text-[12px] font-extrabold" style={{ color: "#a4856a" }}>Got it</button>
                    {hintRevealed < hints.length && (
                      <button onClick={() => setHintRevealed((r) => r + 1)} className="px-3.5 py-1.5 rounded-[10px] text-[12px] font-extrabold press-bounce" style={{ background: "#f59e0b", color: "#fff", boxShadow: "0 3px 0 #d97706" }}>Next hint →</button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
          <button
            onClick={() => setShowCode((s) => !s)}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 whitespace-nowrap"
          >
            {showCode ? "Hide code" : "</> See the code"}
          </button>
          <button
            onClick={handleCheck}
            disabled={running}
            className="text-sm font-bold px-3.5 py-1.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap"
          >
            {running ? "Running…" : "▶ Run & Check"}
          </button>
        </div>
      </div>
      <div className={"flex-1 min-h-0 flex relative " + (narrow ? "flex-col" : "")}>
        <div className="flex-1 min-w-0 min-h-0 relative">
          <div ref={containerRef} className="w-full h-full" />
          <div className={"absolute top-2 right-2 z-20 flex items-center rounded-lg overflow-hidden bg-white/95 border border-slate-200 shadow-sm transition-opacity " + (drawerOpen ? "opacity-0 pointer-events-none" : "")}>
            <button onClick={() => wsRef.current?.zoomCenter(-1)} title="Zoom out" aria-label="Zoom out" className="text-base font-bold w-8 h-8 leading-none text-slate-600 hover:bg-slate-100">−</button>
            <button onClick={() => wsRef.current?.zoomCenter(1)} title="Zoom in" aria-label="Zoom in" className="text-base font-bold w-8 h-8 leading-none text-slate-600 hover:bg-slate-100 border-l border-slate-200">+</button>
            <button onClick={() => wsRef.current?.zoomToFit()} title="Fit all your blocks on screen" aria-label="Fit all your blocks on screen" className="text-[11px] font-bold px-2.5 h-8 text-slate-600 hover:bg-slate-100 border-l border-slate-200">Fit</button>
            {starterBlocks ? (
              restoreAsk ? (
                <div className="flex items-center border-l border-slate-200">
                  <span className="text-[11px] font-semibold px-2 text-slate-500">Reset?</span>
                  <button onClick={restoreStarter} title="Replace this with the starter code" className="text-[11px] font-extrabold px-2 h-8 text-rose-600 hover:bg-rose-50">Yes</button>
                  <button onClick={() => setRestoreAsk(false)} className="text-[11px] font-bold px-2 h-8 text-slate-500 hover:bg-slate-100 border-l border-slate-200">No</button>
                </div>
              ) : (
                <button onClick={() => setRestoreAsk(true)} title="Bring back the starter code" aria-label="Bring back the starter code" className="text-[13px] w-8 h-8 leading-none text-slate-600 hover:bg-slate-100 border-l border-slate-200">↺</button>
              )
            ) : null}
          </div>
          {loose > 0 && (
            // Bottom-centre, after the toolbox: the program grows from the
            // top-left, so this is the one spot that never sits on a block.
            <div className="absolute bottom-4 z-20 flex justify-center pointer-events-none" style={{ left: toolboxW, right: 0 }}>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl shadow-md max-w-[68%] pointer-events-auto" style={{ background: "#fff7ed", border: "1.5px solid #fdba74" }} role="status">
              <span aria-hidden>🧲</span>
              <span className="text-[12px] font-bold" style={{ color: "#9a3412" }}>
                {loose === 1 ? "1 block isn't snapped in." : `${loose} blocks aren't snapped in.`} Drag it until it clicks under the others.
              </span>
            </div>
            </div>
          )}
          {childBlocks === 0 && !tipDismissed && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-lg" style={{ background: "#eff6ff", border: "1.5px solid #93c5fd" }}>
              <span className="text-lg" aria-hidden>👈</span>
              <span className="text-[13px] font-semibold whitespace-nowrap" style={{ color: "#1e40af" }}>Open a <b>drawer</b>, then <b>drag a block</b> in.</span>
              <button onClick={() => setTipDismissed(true)} className="text-[12px] font-bold ml-1 px-2.5 py-0.5 rounded-md whitespace-nowrap" style={{ color: "#1d4ed8", background: "#dbeafe" }}>OK</button>
            </div>
          )}
        </div>
        {sheetSlot ? (
          // Planner layout: sheet in the rail, code as a hidden-by-default column.
          <>
            {createPortal(sheetNode, sheetSlot)}
            {showCode && <div className={(narrow ? "h-[40%] w-full border-t" : "w-80 border-l") + " shrink-0 border-slate-200 flex min-h-0"}>{codeNode("h-full w-full")}</div>}
          </>
        ) : (
          /* Legacy layout (no rail slot): the sheet beside the canvas, the Python
             under it. Narrow (tablet): the column goes UNDER the canvas and turns
             sideways, sheet | code, so the sheet keeps its full height. */
          <div className={(narrow ? "h-[52%] min-h-[300px] w-full border-t flex-row" : "w-[42%] min-w-[340px] max-w-[560px] border-l flex-col") + " shrink-0 border-slate-200 flex min-h-0"}>
            <div className="flex-1 min-h-0 min-w-0">{sheetNode}</div>
            {showCode && codeNode(narrow ? "w-[40%] h-full border-l" : "h-[30%] min-h-[110px] border-t")}
          </div>
        )}
      </div>
    </div>
  );
}
