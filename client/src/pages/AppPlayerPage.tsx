import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import * as Blockly from "blockly/core";
import "blockly/blocks";
import { javascriptGenerator } from "blockly/javascript";
import "@/lib/blockly/blocks";
import { AppLabRun, type EcosystemHandlers } from "@/lib/blockly/worker";
import { generateRunCode } from "@/lib/blockly/runCode";
import { StagePreview, type StagePreviewRef } from "@/lib/blockly/StagePreview";

/**
 * Public read-only player for a shared App Lab project.
 *
 * Route: /u/:handle/a/:projectId
 *
 * - No editor — just the stage + a big green ▶ button.
 * - Fetches the blocks + pet sprite from /api/applab/:handle/:projectId.
 * - Re-uses the same Blockly JS code generator + Worker runtime as the
 *   editor — kid's game runs IDENTICALLY here.
 */
export function AppPlayerPage() {
  const { handle, slug } = useParams<{ handle: string; slug: string }>();
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "ready"; blocks: unknown; petSpriteUrl: string | null; title: string }
    | { kind: "error"; message: string }
  >({ kind: "loading" });
  const [runStatus, setRunStatus] = useState<"idle" | "running" | "error">("idle");
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const stageRef = useRef<StagePreviewRef | null>(null);
  const runRef = useRef<AppLabRun | null>(null);

  /* ── Fetch on mount ──────────────────────────────────────────────────── */
  useEffect(() => {
    if (!handle || !slug) {
      setState({ kind: "error", message: "Missing URL parts." });
      return;
    }
    let cancelled = false;
    fetch(`/api/applab/${encodeURIComponent(handle)}/${encodeURIComponent(slug)}`)
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (cancelled) return;
        if (!ok) {
          setState({ kind: "error", message: j?.error ?? "Couldn't load this app." });
        } else {
          setState({
            kind: "ready",
            blocks: j.blocks,
            petSpriteUrl: j.petSpriteUrl ?? null,
            title: j.title ?? "Shared App",
          });
        }
      })
      .catch((e: Error) => {
        if (!cancelled) setState({ kind: "error", message: e.message });
      });
    return () => { cancelled = true; };
  }, [handle, slug]);

  /* ── Compile the workspace into JS once we have blocks ───────────────── */
  const generatedCode = useMemo(() => {
    if (state.kind !== "ready") return null;
    // Build a HEADLESS workspace just to run the code generator.
    const ws = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load(state.blocks as object, ws);
      return generateRunCode(ws);
    } catch (e) {
      console.error("[player] failed to load workspace:", e);
      return null;
    } finally {
      ws.dispose();
    }
  }, [state]);

  /* ── Run ──────────────────────────────────────────────────────────────── */
  function play() {
    if (!generatedCode || !stageRef.current) return;
    runRef.current?.stop();
    stageRef.current.reset();
    setErrMsg(null);
    const ecosystem: EcosystemHandlers = {
      // Shared apps can't read the original author's Assets folder; if they
      // reference one, just return empty and the runtime carries on.
      useAsset: async () => "",
      markTaskDone: async () => {},
    };
    runRef.current = new AppLabRun(generatedCode, {
      stage: stageRef.current.handlers,
      ecosystem,
      onStatus: (s, err) => {
        if (s === "running") setRunStatus("running");
        else if (s === "done") setRunStatus("idle");
        else { setRunStatus("error"); setErrMsg(err ?? "Something went wrong."); }
      },
    });
  }
  function stop() {
    runRef.current?.stop();
    runRef.current = null;
    stageRef.current?.reset();
    setRunStatus("idle");
  }

  if (state.kind === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--ctp-base)" }}>
        <div className="text-center" style={{ color: "var(--ctp-text)" }}>
          <div className="text-6xl mb-3 animate-pulse">🎮</div>
          <div className="text-[14px]" style={{ color: "var(--ctp-subtext0)" }}>Loading the app…</div>
        </div>
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--ctp-base)" }}>
        <div className="text-center max-w-md px-6">
          <div className="text-6xl mb-3">😢</div>
          <div className="text-[18px] font-extrabold mb-2" style={{ color: "var(--ctp-text)" }}>
            Couldn't open this app
          </div>
          <div className="text-[13px]" style={{ color: "var(--ctp-subtext0)" }}>{state.message}</div>
          <a href="/" className="inline-block mt-4 px-4 py-2 rounded-full text-[12px] font-bold"
             style={{ background: "var(--ctp-mauve)", color: "var(--ctp-crust)" }}>
            Visit ClassLab →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--ctp-base)" }}>
      {/* Header */}
      <div
        className="px-4 py-3 flex items-center gap-3 shrink-0"
        style={{ borderBottom: "1px solid var(--ctp-surface0)", background: "var(--ctp-mantle)" }}
      >
        <a href="/" className="text-[16px] font-extrabold" style={{ color: "var(--ctp-mauve)" }}>
          ClassLab
        </a>
        <span style={{ color: "var(--ctp-overlay0)" }}>·</span>
        <span className="text-[14px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
          {state.title}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={runStatus === "running" ? stop : play}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-extrabold press-bounce transition-colors"
            style={{
              background: runStatus === "running" ? "var(--ctp-red)" : "var(--ctp-green)",
              color: "var(--ctp-crust)",
            }}
          >
            {runStatus === "running" ? <>⏹ Stop</> : <>🟢 Play</>}
          </button>
        </div>
      </div>

      {/* Stage — fills remaining vertical space */}
      <div className="flex-1 min-h-0" style={{ minHeight: 0 }}>
        <StagePreview
          ref={stageRef}
          petUrl={state.petSpriteUrl ?? undefined}
          onCharacterTap={(spriteId) => runRef.current?.tap(spriteId)}
        />
      </div>

      {errMsg && (
        <div className="px-4 py-2 text-[12px] shrink-0" style={{ background: "var(--ctp-red)", color: "var(--ctp-crust)" }}>
          {errMsg}
        </div>
      )}

      <div className="px-4 py-2 text-center text-[11px] shrink-0" style={{ background: "var(--ctp-mantle)", color: "var(--ctp-overlay1)" }}>
        Made with <a href="/" style={{ color: "var(--ctp-mauve)" }}>ClassLab</a> — build your own AI-powered apps.
      </div>
    </div>
  );
}
