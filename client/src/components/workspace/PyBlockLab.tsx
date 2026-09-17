import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as Blockly from "blockly/core";
import { resolvePyToolbox, generatePython, pyGenerator } from "@/lib/blockly/blocks-python"; // registers python blocks + generator
import { TeacherKeyCard, IconKey } from "@/components/workspace/TeacherKeyCard";
import { installBlocklyLocale } from "@/lib/blockly/locale";
import { registerBlocklyChaffHider } from "@/lib/blockly/chaff";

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
  onCheck: () => void;
  running?: boolean;
  checkMsg?: { ok: boolean; text: string } | null;
  hints?: string[];
  /** 🗝️ TEACHER KEY (facilitators only, never a /play student). */
  teacherSolutionBlocks?: object;
  teacherKey?: { teaches?: string };
  teacherKeyAllowed?: boolean;
}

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

export function PyBlockLab({ projectId, toolbox, initialBlocks, starterBlocks, onSource, onSaveBlocks, onCheck, running, checkMsg, hints, teacherSolutionBlocks, teacherKey, teacherKeyAllowed = false }: PyBlockLabProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const codeScrollRef = useRef<HTMLDivElement | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(0);
  useEffect(() => { setHintRevealed(0); setHintOpen(false); setKeyOpen(false); }, [hints, teacherSolutionBlocks]);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mapRef = useRef<Record<string, Range>>({});
  const [showCode, setShowCode] = useState(true);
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
    const hats = ws.getTopBlocks(false).filter((b) => b.type === "py_start").length;
    setChildBlocks(ws.getAllBlocks(false).length - hats);
  }, []);

  const onSelect = useCallback((id: string | null) => {
    if (!id) { setHl(null); return; }
    const range = mapRef.current[id];
    setHl(range ? [range[0], range[1]] : null);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const ws = Blockly.inject(containerRef.current, {
      renderer: "zelos",
      theme: PY_THEME,
      toolbox: resolvePyToolbox(toolbox) as unknown as Blockly.utils.toolbox.ToolboxDefinition,
      trashcan: true,
      grid: { spacing: 26, length: 2, colour: "rgba(59,130,246,0.14)", snap: true },
      // Same zoom policy as WebBlockLab: real zoom, app-styled buttons below
      // (Blockly's own controls draw from a remote sprite sheet, invisible offline).
      zoom: { controls: false, wheel: true, pinch: true, startScale: 1, minScale: 0.4, maxScale: 1.3, scaleSpeed: 1.15 },
      move: { scrollbars: true, drag: true, wheel: true },
      sounds: false,
    });
    wsRef.current = ws;
    ws.getToolbox()?.clearSelection();

    const seed = (initialBlocks ?? starterBlocks) as object | undefined;
    if (seed) {
      try {
        Blockly.serialization.workspaces.load(seed, ws);
      } catch (e) {
        console.warn("[PyBlockLab] failed to load blocks:", e);
      }
    }
    emit();
    ws.getToolbox()?.clearSelection();

    if (import.meta.env.DEV) {
      const w = window as unknown as { __pyWs?: Blockly.WorkspaceSvg; __pyLoad?: (s: object) => number };
      w.__pyWs = ws;
      w.__pyLoad = (s: object) => { ws.clear(); Blockly.serialization.workspaces.load(s, ws); emit(); return ws.getAllBlocks(false).length; };
    }

    const handler = (event?: Blockly.Events.Abstract) => {
      if (event?.type === Blockly.Events.SELECTED) {
        onSelect((event as Blockly.Events.Selected).newElementId ?? null);
        return;
      }
      if (event?.isUiEvent) return;
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(emit, 250);
    };
    ws.addChangeListener(handler);

    const ro = new ResizeObserver(() => Blockly.svgResize(ws));
    ro.observe(containerRef.current);
    setTimeout(() => Blockly.svgResize(ws), 0);

    return () => {
      clearTimeout(debounceRef.current);
      try {
        cb.current.onSaveBlocks(Blockly.serialization.workspaces.save(ws));
      } catch {
        /* ignore on teardown */
      }
      ro.disconnect();
      ws.removeChangeListener(handler);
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
    onCheck();
  };

  const lines = useMemo(() => code.replace(/\n+$/, "").split("\n"), [code]);

  return (
    <div className="py-block-lab flex-1 min-h-0 flex flex-col bg-white">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-200 shrink-0">
        <span className="text-sm font-bold text-slate-700">🐍 Build with blocks</span>
        {checkMsg ? (
          <span className={"text-xs font-semibold " + (checkMsg.ok ? "text-emerald-600" : "text-amber-600")}>{checkMsg.text}</span>
        ) : (
          <span className="text-xs text-slate-400 min-w-0 truncate">drag blocks — the real Python writes itself</span>
        )}
        <div className="ml-auto flex items-center gap-2">
          {teacherKeyAllowed && (teacherSolutionBlocks || teacherKey?.teaches) && (
            <div className="relative">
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
                  className="absolute right-0 top-full mt-2 w-[24rem] max-w-[80vw] rounded-2xl p-3 text-left z-30"
                  style={{ background: "var(--ctp-base)", border: "1px solid color-mix(in srgb, var(--ctp-mauve) 40%, transparent)", boxShadow: "0 16px 36px rgba(0,0,0,0.18)" }}
                >
                  <div className="text-[13px] font-extrabold mb-2" style={{ color: "var(--ctp-mauve)" }}>Teacher key</div>
                  <TeacherKeyCard solutionBlocks={teacherSolutionBlocks} teaches={teacherKey?.teaches} blocksHeight={240} />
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
                className="relative text-xs font-semibold px-2.5 py-1.5 rounded-md border border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100"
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
            className="text-xs font-semibold px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            {showCode ? "Hide code" : "</> See the Python"}
          </button>
          <button
            onClick={handleCheck}
            disabled={running}
            className="text-sm font-bold px-3.5 py-1.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {running ? "Running…" : "▶ Run & Check"}
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 flex relative">
        <div className="flex-1 min-w-0 relative">
          <div ref={containerRef} className="w-full h-full" />
          <div className="absolute top-2 right-2 z-20 flex items-center rounded-lg overflow-hidden bg-white/95 border border-slate-200 shadow-sm">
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
          {childBlocks === 0 && !tipDismissed && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-lg" style={{ background: "#eff6ff", border: "1.5px solid #93c5fd" }}>
              <span className="text-lg" aria-hidden>👈</span>
              <span className="text-[13px] font-semibold" style={{ color: "#1e40af" }}>Tap a coloured <b>drawer</b> on the left, then <b>drag a block</b> under <b># Start code here</b>.</span>
              <button onClick={() => setTipDismissed(true)} className="text-[12px] font-bold ml-1 px-2 py-0.5 rounded-md" style={{ color: "#1d4ed8", background: "#dbeafe" }}>Got it</button>
            </div>
          )}
        </div>
        {showCode && (
          <div ref={codeScrollRef} className="w-[38%] min-w-[260px] max-w-[520px] shrink-0 border-l border-slate-200 overflow-auto bg-[#1e1e2e] text-[12px] leading-[1.6] font-mono py-2">
            <div className="px-3 py-1 sticky top-0 bg-[#181825]">
              <div className="font-bold" style={{ color: "#a6e3a1" }}>main.py</div>
              <div className="text-[10px] font-sans font-normal text-slate-400">Real Python. Every block you drop is one line. Tap a block to find its line.</div>
            </div>
            {(lines.length ? lines : [""]).map((ln, i) => {
              const on = !!hl && i >= hl[0] && i <= hl[1];
              return (
                <div key={i} className={"pbl-line px-3 whitespace-pre flex" + (on ? " hl" : "")} style={on ? { background: "rgba(59,130,246,0.30)", boxShadow: "inset 2px 0 0 #89b4fa", color: "#f5f3ff" } : { color: "#cdd6f4" }}>
                  <span className="w-7 shrink-0 text-right pr-3 select-none" style={{ color: "#585b70" }}>{i + 1}</span>
                  <span>{ln.length ? ln : " "}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
