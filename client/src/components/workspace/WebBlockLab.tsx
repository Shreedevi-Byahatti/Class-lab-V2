import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// MUST be evaluated before this module injects a Blockly workspace.
// @blockly/continuous-toolbox registers its stylesheet inside
// registerContinuousToolbox() — NOT at module scope — and Blockly throws
// "CSS already injected" once any inject() has run. The plugin lives in the
// lazily-loaded AppLabPanel chunk, so whenever another surface injected first
// (ConceptBeats draws real block figures on lesson beats), opening BlockLab
// threw and the ErrorBoundary showed "Something didn't load".
// A bare `import "@blockly/continuous-toolbox"` here was a NO-OP: importing the
// package registers nothing, and Rollup elided it (byte-identical build).
// So: import the shared module that owns the stylesheet and CALL it. ES modules
// evaluate imports before the module body, which pins registration ahead of the
// inject below, and a call expression is never tree-shaken away.
// scripts/blockly-css-order-check.mjs fails CI if an injector drops this.
import { ensureContinuousToolboxCss } from "@/lib/blockly/continuousToolboxCss";
ensureContinuousToolboxCss();

import * as Blockly from "blockly/core";
import { resolveWebToolbox, generateWebFiles, webGenerator } from "@/lib/blockly/blocks-web"; // registers web blocks + generator
import { TeacherKeyCard, IconKey } from "@/components/workspace/TeacherKeyCard";
import { installBlocklyLocale } from "@/lib/blockly/locale";
import { registerBlocklyChaffHider } from "@/lib/blockly/chaff";

// This module is loaded lazily (its own chunk), so it can no longer rely on
// AppLabPanel's module-scope setup having run first: wire the locale (idempotent)
// and the chaff hider itself, exactly as AppLabPanel does.
installBlocklyLocale();
registerBlocklyChaffHider(() => {
  Blockly.WidgetDiv.hide();
  Blockly.DropDownDiv.hideWithoutAnimation();
});

/**
 * WebBlockLab — the EduBlocks-style block host for `runtime:"web"` steps that
 * declare `blockCanvas`. The student drags line-level blocks; on every change we
 * generate real HTML/CSS/JS and hand it up via `onSource` (which writes the
 * project's codeBuffers and refreshes the phone preview in the rail). The
 * generated source is the SAME thing the existing validators grade — so "Check"
 * just calls the unchanged run()/grade path. Blocks persist per step via
 * `onSaveBlocks`. Kept deliberately separate from the stage-coupled AppLabPanel.
 *
 * Extras: the category flyout is themed as an opaque drawer; selecting a block
 * highlights the line(s) it generated in the "See the code" panel.
 */
export interface WebBlockLabProps {
  projectId: string; // stable mount + persistence key — the canvas grows across steps, never resets
  toolbox?: string; // per-step palette name (grows: web-html → web-html-css → web-all)
  initialBlocks?: unknown; // the saved project-level canvas, if any
  starterBlocks?: unknown; // first-time seed (the 3 file hats)
  onSource: (gen: { html?: string; css?: string; js?: string }) => void;
  /** Substitutes the student's Character-Sheet picks ({planner_title},
   *  {theme_color}) for the "See the code" panel. The generator emits the raw
   *  templates and ProjectWorkspacePage fills them on the way into codeBuffers,
   *  so WITHOUT this the phone showed "My Homework Tracker" while the code panel
   *  right next to it showed a literal `--theme: {theme_color};` — the child is
   *  told this is "the real code that runs", and it wasn't. Line-for-line
   *  substitution, so block→line highlight ranges stay valid. */
  fill?: (src: string) => string;
  onSaveBlocks: (blocks: unknown) => void;
  onCheck: () => void;
  running?: boolean;
  checkMsg?: { ok: boolean; text: string } | null; // Check result (Console is hidden on block steps)
  hints?: string[]; // step hints → a 💡 Hint button IN the canvas toolbar (not the rail), like every other lesson
  /** 🗝️ TEACHER KEY (facilitators only, never a /play student). This canvas is
   *  the ONLY surface a web block step renders — AppLabPanel is never mounted
   *  here — so without this the step's authored solution is invisible. */
  teacherSolutionBlocks?: object;
  teacherKey?: { teaches?: string };
  teacherKeyAllowed?: boolean;
}

// Light theme so the flyout reads as a solid drawer, not a see-through overlay.
const WEB_THEME = Blockly.Theme.defineTheme("classlab-web", {
  name: "classlab-web",
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: "#faf9ff",
    toolboxBackgroundColour: "#ffffff",
    toolboxForegroundColour: "#1e2233",
    flyoutBackgroundColour: "#f4f1fb",
    flyoutForegroundColour: "#1e2233",
    flyoutOpacity: 1,
    scrollbarColour: "#cbd5e1",
    insertionMarkerColour: "#7C4DFF",
  },
});

type Range = [number, number]; // [startLine, endLine] 0-indexed, inclusive
type FileMaps = { html: Record<string, Range>; css: Record<string, Range>; js: Record<string, Range> };

/** Map each block in `hat`'s subtree to the line range it produced in `text`,
 *  by matching each block's own generated code (`blockToCode(b, true)`) against
 *  the file's non-blank lines (trimmed, so indentation doesn't matter). */
function buildLineMap(text: string, hat: Blockly.Block): Record<string, Range> {
  const trimmed = text.replace(/\n+$/, "").split("\n").map((l) => l.trim());
  const nb: { idx: number; t: string }[] = [];
  trimmed.forEach((t, idx) => { if (t.length) nb.push({ idx, t }); });
  const map: Record<string, Range> = {};
  for (const b of hat.getDescendants(false)) {
    const raw = webGenerator.blockToCode(b, true);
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

export function WebBlockLab({ projectId, toolbox, initialBlocks, starterBlocks, onSource, fill, onSaveBlocks, onCheck, running, checkMsg, hints, teacherSolutionBlocks, teacherKey, teacherKeyAllowed = false }: WebBlockLabProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const codeScrollRef = useRef<HTMLDivElement | null>(null);
  // 💡 Hint: a progressive popover in the toolbar (same shape as AppLabPanel), so
  // hints live IN the canvas where the kid is building — not off in the rail.
  const [hintOpen, setHintOpen] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(0);
  useEffect(() => { setHintRevealed(0); setHintOpen(false); setKeyOpen(false); }, [hints, teacherSolutionBlocks]);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mapsRef = useRef<FileMaps>({ html: {}, css: {}, js: {} });
  const [showCode, setShowCode] = useState(false);
  const [gen, setGen] = useState<{ html?: string; css?: string; js?: string }>({});
  const [hl, setHl] = useState<{ file: "html" | "css" | "js"; start: number; end: number } | null>(null);
  // First-canvas onboarding: kids don't know the drawer→drag mechanic. Show a
  // one-time nudge until they've placed their first block (childBlocks > 0) or
  // dismiss it. childBlocks = everything beyond the 3 seed file hats.
  const [childBlocks, setChildBlocks] = useState(0);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [restoreAsk, setRestoreAsk] = useState(false);
  // Bring the step's STARTER code back (the file hats / page title a child can
  // delete and, until now, could never recover — only the nuclear "reset whole
  // project" existed). Clears + reloads the starter; the change listener persists
  // it. Gated behind a Reset? confirm because it replaces the current canvas.
  const restoreStarter = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || !starterBlocks) return;
    ws.clear();
    try {
      Blockly.serialization.workspaces.load(starterBlocks as object, ws);
    } catch (e) {
      console.warn("[WebBlockLab] restore starter failed:", e);
    }
    setRestoreAsk(false);
  }, [starterBlocks]);

  const cb = useRef({ onSource, onSaveBlocks });
  cb.current = { onSource, onSaveBlocks };

  const emit = useCallback(() => {
    const ws = wsRef.current;
    if (!ws) return;
    const files = generateWebFiles(ws);
    setGen(files);
    const hatOf = (t: string) => ws.getTopBlocks(false).find((b) => b.type === t);
    const pageHat = hatOf("web_page"), styleHat = hatOf("web_style"), scriptHat = hatOf("web_script");
    mapsRef.current = {
      html: files.html && pageHat ? buildLineMap(files.html, pageHat) : {},
      css: files.css && styleHat ? buildLineMap(files.css, styleHat) : {},
      js: files.js && scriptHat ? buildLineMap(files.js, scriptHat) : {},
    };
    cb.current.onSource(files);
    cb.current.onSaveBlocks(Blockly.serialization.workspaces.save(ws));
    const hats = ws.getTopBlocks(false).filter((b) => ["web_page", "web_style", "web_script"].includes(b.type)).length;
    setChildBlocks(ws.getAllBlocks(false).length - hats);
  }, []);

  // Selecting a block → highlight the line(s) it generated.
  const onSelect = useCallback((id: string | null) => {
    const ws = wsRef.current;
    if (!id || !ws) { setHl(null); return; }
    const blk = ws.getBlockById(id);
    if (!blk) { setHl(null); return; }
    const rootType = blk.getRootBlock().type;
    const file = rootType === "web_page" ? "html" : rootType === "web_style" ? "css" : rootType === "web_script" ? "js" : null;
    if (!file) { setHl(null); return; }
    const range = mapsRef.current[file][id];
    setHl(range ? { file, start: range[0], end: range[1] } : null);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const ws = Blockly.inject(containerRef.current, {
      renderer: "zelos",
      theme: WEB_THEME,
      toolbox: resolveWebToolbox(toolbox) as unknown as Blockly.utils.toolbox.ToolboxDefinition,
      trashcan: true,
      grid: { spacing: 26, length: 2, colour: "rgba(124,77,255,0.14)", snap: true },
      // Zoom is REAL here (unlike the K-2 AppLab canvas, which stays locked at 1):
      // by step 11 the program is three hats wide and taller than the canvas, so a
      // child on a laptop cannot see their own code. pinch = trackpad, ctrl/cmd+wheel
      // zooms while a plain wheel still scrolls (move.wheel stays true). Floor 0.4 fits
      // the finished planner; ceiling 1.3 so a mis-pinch cannot blow a block up past
      // the drop targets.
      // controls stays FALSE deliberately: Blockly's own +/-/centre pad is drawn from
      // sprites.png on blockly-demo.appspot.com (no `media` path is set anywhere in
      // this app), so those buttons render INVISIBLE offline / behind a school
      // firewall. The header's − ＋ ⤢ buttons below are app-styled, always visible,
      // and drive the same API.
      zoom: { controls: false, wheel: true, pinch: true, startScale: 1, minScale: 0.4, maxScale: 1.3, scaleSpeed: 1.15 },
      move: { scrollbars: true, drag: true, wheel: true },
      sounds: false,
    });
    wsRef.current = ws;
    // Start with the flyout drawer CLOSED — it opens only when a category is clicked.
    ws.getToolbox()?.clearSelection();

    const seed = (initialBlocks ?? starterBlocks) as object | undefined;
    if (seed) {
      try {
        Blockly.serialization.workspaces.load(seed, ws);
      } catch (e) {
        console.warn("[WebBlockLab] failed to load blocks:", e);
      }
    }
    emit();
    ws.getToolbox()?.clearSelection();

    if (import.meta.env.DEV) {
      const w = window as unknown as { __webWs?: Blockly.WorkspaceSvg; __webLoad?: (s: object) => number };
      w.__webWs = ws;
      w.__webLoad = (s: object) => { ws.clear(); Blockly.serialization.workspaces.load(s, ws); emit(); return ws.getAllBlocks(false).length; };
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
      // Flush any pending (debounced) edit before teardown, so switching tabs or
      // navigating never loses the last block the kid dropped.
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
    // Mount ONCE per project so a step change does NOT dispose/reinject (which
    // would dump the kid's blocks). Mirrors AppLabPanel's [projectId] mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // Grow the palette WITHOUT remounting (mirrors AppLabPanel's in-place swap):
  // the canvas + the student's blocks survive; only the flyout drawer changes.
  // Dep is the toolbox NAME (a string) so it fires only on a real step change.
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;
    try {
      ws.updateToolbox(resolveWebToolbox(toolbox) as unknown as Blockly.utils.toolbox.ToolboxDefinition);
      ws.getToolbox()?.clearSelection();
    } catch (e) {
      console.warn("[WebBlockLab] updateToolbox failed:", e);
    }
  }, [toolbox]);

  // Scroll the first highlighted line into view when the selection changes.
  useEffect(() => {
    if (!hl || !showCode) return;
    codeScrollRef.current?.querySelector(".wbl-line.hl")?.scrollIntoView({ block: "nearest" });
  }, [hl, showCode]);

  const handleCheck = () => {
    clearTimeout(debounceRef.current);
    emit();
    onCheck();
  };

  // ── The code panel is a TEACHING surface, not a file viewer ──────────────
  //
  // A teacher reported it on planner-blocks/build-form (2026-08-16): "The code
  // looks very complicated. Is it available for students to see? Will they not
  // get confused at this grade level."
  //
  // The panel was showing the code required to RUN the page. A beginner does not
  // need <!doctype>, <meta charset>, <meta viewport>, the <link> to a stylesheet
  // or the <script src> — those are plumbing. They make the page work; they teach
  // nothing about "my block became this line", which is the entire point of the
  // See-the-code button.
  //
  // Structure STAYS: <html>, <head>, <title>, <body> and every element the child
  // built. A page having a shape is worth seeing. Wiring does not.
  //
  // Nothing here touches what actually runs — assembleDoc() still emits the full
  // document for the live preview. This is display only, and "Show the real code"
  // reveals every line, so nothing is hidden from a curious kid or a teacher.
  const PLUMBING = [
    /^\s*<!doctype/i,
    /^\s*<meta\s/i,
    /^\s*<link\b[^>]*stylesheet/i,
    /^\s*<script\b[^>]*\bsrc=/i,
  ];
  /** Lines to SHOW, each carrying the index it had in the generated file.
   *  Carrying `orig` is not optional: mapsRef stores each block's line range
   *  against the UNFILTERED file, so click-a-block-highlight-its-code breaks the
   *  moment the displayed rows stop being 1:1 with the generated ones. */
  const teachingLines = (text: string | undefined, strip: boolean) => {
    const raw = (text ?? "").replace(/\n+$/, "").split("\n");
    const out: { t: string; orig: number }[] = [];
    raw.forEach((t, orig) => {
      if (strip && PLUMBING.some((re) => re.test(t))) return;
      out.push({ t, orig });
    });
    return out;
  };

  const [showAllFiles, setShowAllFiles] = useState(false);
  // Fill the student's picks in for DISPLAY only. The generator's raw output is
  // what onSource hands up (the page fills it there), so this never changes what
  // gets graded or previewed — only what the child reads.
  const shown = (src?: string) => (src === undefined ? undefined : fill ? fill(src) : src);
  // All three files, always. A kid needs to see that style.css and script.js
  // exist and are waiting — an empty file hat is information, not clutter.
  const codeFiles = useMemo(
    () => [
      { key: "html" as const, name: "index.html", tint: "#cba6f7", blurb: "The shape of your page", lines: teachingLines(shown(gen.html), !showAllFiles) },
      { key: "css" as const, name: "style.css", tint: "#89dceb", blurb: "How it looks", lines: teachingLines(shown(gen.css), false) },
      { key: "js" as const, name: "script.js", tint: "#f9e2af", blurb: "What happens when you tap", lines: teachingLines(shown(gen.js), false) },
    ],
    [gen, showAllFiles, fill],
  );

  return (
    <div className="web-block-lab flex-1 min-h-0 flex flex-col bg-white">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-200 shrink-0">
        <span className="text-sm font-bold text-slate-700">🧩 Build with blocks</span>
        {checkMsg ? (
          <span className={"text-xs font-semibold " + (checkMsg.ok ? "text-emerald-600" : "text-amber-600")}>{checkMsg.text}</span>
        ) : (
          <span className="text-xs text-slate-400 min-w-0 truncate">drag blocks — the real code writes itself</span>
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
            {showCode ? "Hide code" : "</> See the code"}
          </button>
          <button
            onClick={handleCheck}
            disabled={running}
            className="text-sm font-bold px-3.5 py-1.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {running ? "Checking…" : "✓ Check"}
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 flex relative">
        <div className="flex-1 min-w-0 relative">
          <div ref={containerRef} className="w-full h-full" />
          {/* Zoom pad, floated over the canvas top-right (NOT in the header strip):
              it belongs to the thing it acts on, and the strip is already full at
              laptop widths. Blockly's own controls stay off — they are drawn from
              sprites.png on blockly-demo.appspot.com, so they render invisible
              offline / behind a school firewall. */}
          <div className="absolute top-2 right-2 z-20 flex items-center rounded-lg overflow-hidden bg-white/95 border border-slate-200 shadow-sm">
            <button
              onClick={() => wsRef.current?.zoomCenter(-1)}
              title="Zoom out"
              aria-label="Zoom out"
              className="text-base font-bold w-8 h-8 leading-none text-slate-600 hover:bg-slate-100"
            >
              −
            </button>
            <button
              onClick={() => wsRef.current?.zoomCenter(1)}
              title="Zoom in"
              aria-label="Zoom in"
              className="text-base font-bold w-8 h-8 leading-none text-slate-600 hover:bg-slate-100 border-l border-slate-200"
            >
              +
            </button>
            <button
              onClick={() => wsRef.current?.zoomToFit()}
              title="Fit all your blocks on screen"
              aria-label="Fit all your blocks on screen"
              className="text-[11px] font-bold px-2.5 h-8 text-slate-600 hover:bg-slate-100 border-l border-slate-200"
            >
              Fit
            </button>
            {/* Restore starter — recover the default code (e.g. a deleted page title)
                without the nuclear project reset. Confirm-gated: it replaces the canvas. */}
            {starterBlocks ? (
              restoreAsk ? (
                <div className="flex items-center border-l border-slate-200">
                  <span className="text-[11px] font-semibold px-2 text-slate-500">Reset?</span>
                  <button onClick={restoreStarter} title="Replace this with the starter code" className="text-[11px] font-extrabold px-2 h-8 text-rose-600 hover:bg-rose-50">Yes</button>
                  <button onClick={() => setRestoreAsk(false)} className="text-[11px] font-bold px-2 h-8 text-slate-500 hover:bg-slate-100 border-l border-slate-200">No</button>
                </div>
              ) : (
                <button
                  onClick={() => setRestoreAsk(true)}
                  title="Bring back the starter code"
                  aria-label="Bring back the starter code"
                  className="text-[13px] w-8 h-8 leading-none text-slate-600 hover:bg-slate-100 border-l border-slate-200"
                >
                  ↺
                </button>
              )
            ) : null}
          </div>
        {/* One-time canvas onboarding: teach the drawer→drag mechanic that the
            lessons never show. Auto-hides once the first block is placed. */}
        {childBlocks === 0 && !tipDismissed && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-lg" style={{ background: "#faf5ff", border: "1.5px solid #d8b4fe" }}>
            <span className="text-lg" aria-hidden>👈</span>
            <span className="text-[13px] font-semibold" style={{ color: "#6b21a8" }}>Tap a coloured <b>drawer</b> on the left, then <b>drag a block</b> onto the workspace.</span>
            <button onClick={() => setTipDismissed(true)} className="text-[12px] font-bold ml-1 px-2 py-0.5 rounded-md" style={{ color: "#7e22ce", background: "#f3e8ff" }}>Got it</button>
          </div>
        )}
        </div>
        {showCode && (
          <div ref={codeScrollRef} className="w-80 shrink-0 border-l border-slate-200 overflow-auto bg-[#1e1e2e] text-[11px] leading-[1.55] font-mono py-2">
            {codeFiles.map((f) => (
              <div key={f.key} className="mb-2">
                <div className="px-3 py-1 sticky top-0 bg-[#181825]">
                  <div className="font-bold" style={{ color: f.tint }}>{f.name}</div>
                  {/* Answers the teacher's actual question -- "is this available for
                      students to see?" -- with yes, and here is what it is. */}
                  <div className="text-[10px] font-sans font-normal text-slate-400">{f.blurb}</div>
                </div>
                {(f.lines.length ? f.lines : [{ t: "", orig: -1 }]).map(({ t: ln, orig }, i) => {
                  const on = hl?.file === f.key && orig >= hl.start && orig <= hl.end;
                  return (
                    <div
                      key={i}
                      className={"wbl-line px-3 whitespace-pre" + (on ? " hl" : "")}
                      style={on ? { background: "rgba(137,57,239,0.30)", boxShadow: "inset 2px 0 0 #cba6f7", color: "#f5f3ff" } : { color: "#cdd6f4" }}
                    >
                      {ln.length ? ln : " "}
                    </div>
                  );
                })}
              </div>
            ))}
            {!showAllFiles && (
              <button
                onClick={() => setShowAllFiles(true)}
                className="mx-3 mb-2 mt-1 px-2 py-1 rounded-md font-sans text-[11px] font-semibold w-[calc(100%-1.5rem)]"
                style={{ color: "#cdd6f4", background: "#313244" }}
              >
                Show the real code that runs
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
