import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as Blockly from "blockly/core";
import "blockly/blocks";
import { javascriptGenerator } from "blockly/javascript";
import * as En from "blockly/msg/en";
import { useStore } from "@/store";
import "@/lib/blockly/blocks"; // registers custom blocks + JS generators
import { TOOLBOX } from "@/lib/blockly/toolbox";
import { refreshAssetPicker } from "@/lib/blockly/blocks";
import { AppLabRun, type EcosystemHandlers } from "@/lib/blockly/worker";
import { StagePreview, type StagePreviewRef } from "@/lib/blockly/StagePreview";
import { SEED_BY_PROJECT } from "@/lib/blockly/seedProjects/magic-pet.seed";

// Wire English translations into Blockly's message catalog.
Blockly.setLocale(En as unknown as Record<string, string>);

/**
 * Built-in pet roster — the kid picks one as their character on first open
 * of a `magic-pet` (or similar) project. PNGs are pre-generated transparent
 * sprites in /public/pets/.
 */
const DEFAULT_PETS: { id: string; label: string; emoji: string; src: string }[] = [
  { id: "cat",     label: "Cat",     emoji: "🐱", src: "/pets/cat.png" },
  { id: "dog",     label: "Dog",     emoji: "🐶", src: "/pets/dog.png" },
  { id: "dragon",  label: "Dragon",  emoji: "🐲", src: "/pets/dragon.png" },
  { id: "unicorn", label: "Unicorn", emoji: "🦄", src: "/pets/unicorn.png" },
];

export function AppLabPanel({ projectId }: { projectId: string }) {
  const project = useStore((s) => s.projects[projectId]);
  const assets = useStore((s) => s.assets);
  const setAppLabBlocks = useStore((s) => s.setAppLabBlocks);
  const setAppLabPet = useStore((s) => s.setAppLabPet);
  const markTaskComplete = useStore((s) => s.markTaskComplete);
  const handle = useStore((s) => s.profile.handle);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const stageRef = useRef<StagePreviewRef | null>(null);
  const runRef = useRef<AppLabRun | null>(null);

  const [status, setStatus] = useState<"idle" | "running" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shareFlash, setShareFlash] = useState<string | null>(null);

  const appLabState = project?.appLabProjects?.[projectId];
  const petUrl = appLabState?.petSpriteUrl;
  const showPetPicker = !petUrl;

  // Resolve filenames in this project's Assets folder for the asset-picker block.
  const projectAssetFiles = useMemo(() => {
    return (project?.assetIds ?? [])
      .map((id) => assets[id])
      .filter((a): a is NonNullable<typeof a> => !!a)
      .map((a) => a.filename);
  }, [project?.assetIds, assets]);

  useEffect(() => {
    refreshAssetPicker(projectAssetFiles);
  }, [projectAssetFiles]);

  /* ── Mount + tear down the Blockly workspace ─────────────────────────── */
  useEffect(() => {
    if (!containerRef.current) return;
    const ws = Blockly.inject(containerRef.current, {
      toolbox: TOOLBOX as unknown as Blockly.utils.toolbox.ToolboxDefinition,
      renderer: "zelos",
      theme: Blockly.Themes.Classic,
      trashcan: true,
      grid: { spacing: 24, length: 2, colour: "#ddd", snap: true },
      zoom: { controls: true, wheel: true, startScale: 0.95, minScale: 0.5, maxScale: 1.5 },
      sounds: false,
    });
    workspaceRef.current = ws;

    // Load any saved blocks for this project. If nothing's saved, fall back
    // to the lesson's seed workspace (a pre-wired template the kid can run
    // right away — pedagogy: play first, modify second).
    const saved = appLabState?.blocks;
    const seed = saved ?? SEED_BY_PROJECT[projectId];
    if (seed) {
      try {
        Blockly.serialization.workspaces.load(seed as object, ws);
      } catch (e) {
        console.warn("[AppLab] failed to restore blocks:", e);
      }
    }

    // Persist on every change (debounced via the existing project-state save).
    const handler = () => {
      const json = Blockly.serialization.workspaces.save(ws);
      setAppLabBlocks(projectId, json);
    };
    ws.addChangeListener(handler);

    // Blockly renders into an SVG whose width/height is sampled from its
    // container ONCE at inject time. If the container was 0×0 then (common in
    // tab-deferred mounts), we need to call svgResize after the next layout
    // tick AND whenever the container's size changes (resize handle drag,
    // window resize, sidebar toggle).
    const ro = new ResizeObserver(() => Blockly.svgResize(ws));
    if (containerRef.current) ro.observe(containerRef.current);
    // Fire once after first paint to catch the deferred-mount case.
    requestAnimationFrame(() => Blockly.svgResize(ws));

    return () => {
      ro.disconnect();
      ws.removeChangeListener(handler);
      ws.dispose();
      workspaceRef.current = null;
    };
    // Intentionally only run once per mount — we don't want to recreate the
    // workspace when assets change (that would dump the kid's blocks).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  /* ── Run / Stop ───────────────────────────────────────────────────────── */
  const onRun = useCallback(() => {
    if (!workspaceRef.current || !stageRef.current) return;
    runRef.current?.stop();
    stageRef.current.reset();
    stageRef.current.handlers.resetScore();
    const code = javascriptGenerator.workspaceToCode(workspaceRef.current);
    setErrorMsg(null);
    const ecosystem: EcosystemHandlers = {
      useAsset: async (filename) => {
        const asset = (project?.assetIds ?? [])
          .map((id) => assets[id])
          .find((a) => a && a.filename === filename);
        return asset?.public_url ?? "";
      },
      markTaskDone: async () => {
        const tid = project?.currentTaskId;
        if (tid) markTaskComplete(projectId, tid);
      },
    };
    runRef.current = new AppLabRun(code, {
      stage: stageRef.current.handlers,
      ecosystem,
      onStatus: (s, err) => {
        if (s === "running") setStatus("running");
        else if (s === "done") setStatus("idle");
        else { setStatus("error"); setErrorMsg(err ?? "Something went wrong."); }
      },
    });
  }, [project, assets, projectId, markTaskComplete]);

  const onStop = useCallback(() => {
    runRef.current?.stop();
    runRef.current = null;
    stageRef.current?.reset();
    setStatus("idle");
  }, []);

  /* ── Tap forward → Worker ─────────────────────────────────────────────── */
  const onCharacterTap = useCallback((spriteId: string) => {
    runRef.current?.tap(spriteId);
  }, []);

  /* ── Pet picker (first-open of magic-pet) ─────────────────────────────── */
  function pickPet(petSrc: string) {
    setAppLabPet(projectId, petSrc);
  }

  return (
    <div
      className="h-full w-full flex flex-col"
      style={{ background: "var(--ctp-base)" }}
    >
      {/* Top toolbar — Run / Stop + status */}
      <div
        className="px-3 py-2 flex items-center gap-2 shrink-0"
        style={{ borderBottom: "1px solid var(--ctp-surface0)", background: "var(--ctp-mantle)" }}
      >
        <button
          onClick={status === "running" ? onStop : onRun}
          disabled={showPetPicker}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full font-extrabold transition-all press-bounce disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            fontSize: 16,
            background: status === "running"
              ? "linear-gradient(135deg, #FF3344, #E03060)"
              : "linear-gradient(135deg, #00C853, #2EBC4F)",
            color: "white",
            border: "3px solid white",
            boxShadow: status === "running"
              ? "0 6px 18px rgba(255,51,68,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)"
              : "0 6px 18px rgba(0,200,83,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)",
            letterSpacing: 0.3,
          }}
        >
          {status === "running" ? <>⏹ Stop</> : <>▶ Play</>}
        </button>
        <button
          onClick={() => {
            if (!handle) {
              setShareFlash("Set a handle in Settings to share");
              setTimeout(() => setShareFlash(null), 2400);
              return;
            }
            const url = `${window.location.origin}/u/${encodeURIComponent(handle)}/a/${encodeURIComponent(projectId)}`;
            void navigator.clipboard.writeText(url).then(
              () => {
                setShareFlash(`🔗 Copied! ${url}`);
                setTimeout(() => setShareFlash(null), 4000);
              },
              () => {
                setShareFlash("Copy failed — long-press to copy manually");
                setTimeout(() => setShareFlash(null), 2400);
              },
            );
          }}
          disabled={showPetPicker}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-extrabold transition-colors press-bounce disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: "var(--ctp-mauve)", color: "var(--ctp-crust)" }}
          title="Copy a share link so friends can play your game"
        >
          🔗 Share
        </button>
        <span className="text-[11px] truncate" style={{ color: "var(--ctp-overlay1)" }}>
          {shareFlash
            ? shareFlash
            : showPetPicker
            ? "Pick a pet on the right to get started →"
            : status === "running"
            ? "Game running…"
            : status === "error"
            ? errorMsg ?? "Error"
            : "Drag blocks · click Run to play"}
        </span>
      </div>

      {/* Body: Blockly editor (left) + Stage (right). Explicit `minHeight: 0`
       *  + `flex: 1` defends against the common nested-flex collapse-to-zero. */}
      <div className="flex min-h-0" style={{ flex: 1, minHeight: 0 }}>
        <div
          ref={containerRef}
          className="min-w-0"
          style={{ flex: 1, minHeight: 0, background: "var(--ctp-base)" }}
        />
        <div
          className="shrink-0 flex flex-col"
          style={{
            width: "min(46%, 520px)",
            minHeight: 0,
            borderLeft: "1px solid var(--ctp-surface0)",
            background: "var(--ctp-mantle)",
          }}
        >
          <div
            className="px-3 py-1.5 text-[10px] uppercase tracking-wider font-extrabold shrink-0"
            style={{ color: "var(--ctp-subtext0)", borderBottom: "1px solid var(--ctp-surface0)" }}
          >
            🎮 Stage
          </div>
          <div className="flex-1 min-h-0">
            {showPetPicker ? (
              <PetPicker onPick={pickPet} />
            ) : (
              <StagePreview ref={stageRef} petUrl={petUrl} onCharacterTap={onCharacterTap} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Initial pet-picker overlay shown the first time AppLabPanel mounts for a
 * project that hasn't picked a pet yet. 4 big cards + a tiny "✨ Make my own"
 * link that opens the existing Image wizard for adventurous older kids.
 *
 * (The "Make my own" path is wired in Phase 2 — for now it shows a hint.)
 */
function PetPicker({ onPick }: { onPick: (src: string) => void }) {
  return (
    <div className="h-full overflow-y-auto p-4 flex flex-col items-center justify-center">
      <div
        className="text-center mb-4 text-[15px] font-extrabold"
        style={{ color: "var(--ctp-text)" }}
      >
        Pick your pet! 🌟
      </div>
      <div className="grid grid-cols-2 gap-3 w-full max-w-md">
        {DEFAULT_PETS.map((p) => (
          <button
            key={p.id}
            onClick={() => onPick(p.src)}
            className="flex flex-col items-center gap-1 p-3 rounded-2xl press-bounce transition-all"
            style={{
              background: "var(--ctp-base)",
              border: "2px solid var(--ctp-surface0)",
              color: "var(--ctp-text)",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--ctp-mauve)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
          >
            <img
              src={p.src}
              alt={p.label}
              className="w-20 h-20 object-contain"
              onError={(e) => {
                // Placeholder while the PNG isn't generated yet
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="text-[14px] font-extrabold">{p.emoji} {p.label}</div>
          </button>
        ))}
      </div>
      <div className="text-[10px] mt-4 text-center" style={{ color: "var(--ctp-overlay1)" }}>
        ✨ Want to make your own? Use the ➕ Image tool in the top nav.
      </div>
    </div>
  );
}
