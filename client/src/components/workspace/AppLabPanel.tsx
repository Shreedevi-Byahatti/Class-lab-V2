import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as Blockly from "blockly/core";
import { CLASSLAB_THEME } from "@/lib/blockly/theme";
import { TeacherKeyCard, IconKey } from "@/components/workspace/TeacherKeyCard";
import type { ConsoleEntry } from "@/components/workspace/ConsolePanel";
import "blockly/blocks";
import { javascriptGenerator } from "blockly/javascript";
import { installBlocklyLocale } from "@/lib/blockly/locale";
import { registerBlocklyChaffHider } from "@/lib/blockly/chaff";
// The Scratch-style always-open palette, opted into for THIS workspace only.
// registerContinuousToolbox() is deliberately never called: two of its five
// registry writes replace Blockly's app-wide defaults, which re-skinned every
// other toolbox in the SPA (WebBlockLab's planner palette above all) from the
// moment this lazy chunk evaluated. See lib/blockly/continuousToolbox.ts.
import { CONTINUOUS_TOOLBOX_PLUGINS, CONTINUOUS_TOOLBOX_SCOPE } from "@/lib/blockly/continuousToolbox";
import { injectBlockly } from "@/lib/blockly/inject";
import { useStore } from "@/store";
import "@/lib/blockly/blocks"; // registers custom blocks + JS generators
import { toolboxForProject, roboLockedCategoryLabels, isRoboProject, registerShootoutVariablesFlyout, setShootoutVariableSlots } from "@/lib/blockly/toolbox";
import "@/lib/blockly/blocks-movement"; // registers movement_up/down/left/right + JS generators
import "@/lib/blockly/blocks-workshop"; // registers workshop_paint_part + JS generator
import "@/lib/blockly/blocks-shootout"; // registers shootout_set_aim/set_power/change_power/shoot + reporters
import "@/lib/blockly/blocks-shootout-events"; // registers shootout when-whistle/receive hats + feint/broadcast
import "@/lib/blockly/blocks-archery"; // registers archery glide/nudge/add_score/when-space/shoot/touching/broadcast
import { setDoodleClasses } from "@/lib/blockly/blocks-world"; // registers doodle_when_checked / world_open / world_play
import "@/lib/blockly/blocks-yard"; // registers yard_ask / yard_put (the Teach the Machine code steps)
import { WorldStage } from "@/lib/blockly/stages/WorldStage";
import { worldSeed, type WorkspaceJson } from "@/lib/doodle/worldSeed";
import { resolveDoodleWorld } from "@/lib/doodle/fold";
import { DOODLE_LESSON_ORDER, isDoodleProject } from "@/lib/doodleWorld";
import type { WorldConfig } from "@/data/projects/schema";
import { MazeStage, type MazeStageRef, type MazeConfig, type YardProgramInfo } from "@/lib/blockly/stages/MazeStage";
import type { YardPoint } from "@/lib/doodle/yard";
import { WorkshopStage, type WorkshopConfig } from "@/lib/blockly/stages/WorkshopStage";
import { ShootoutStage } from "@/lib/blockly/stages/ShootoutStage";
import { type ShootoutConfig, resolveStrikerConfig } from "@/lib/blockly/stages/shootoutSim";
import { ArcheryStage, type ArcheryConfig } from "@/lib/blockly/stages/ArcheryStage";
import { SinkStage, type SinkConfig } from "@/lib/blockly/stages/SinkStage";
import { type StageType, isPathStage, hasGetResult } from "@/lib/blockly/stages/registry";
import { refreshAssetPicker } from "@/lib/blockly/blocks";
import { AppLabRun, warmRuntimeWorker, type EcosystemHandlers } from "@/lib/blockly/worker";
import { StagePreview, type StagePreviewRef } from "@/lib/blockly/StagePreview";
import { SEED_BY_PROJECT } from "@/lib/blockly/seedProjects/magic-pet.seed";
import { ResizeHandle } from "@/components/shared/ResizeHandle";
import { generateRunCode } from "@/lib/blockly/runCode";
import { isStudentSession } from "@/lib/studentSession";
import { apiWhoami } from "@/lib/api";
import { computeBypass } from "@/components/auth/AuthGate";
import { AppLabTapTray } from "@/components/workspace/AppLabTapTray";

/** Fixed height (px) the tap tray reserves at the bottom of the Blockly column
 *  in `authoring==="tap"` mode. The canvas above shrinks by exactly this. */
const TAP_TRAY_H = 112;

// Wire English translations (+ kid-vocabulary overrides) into Blockly.
installBlocklyLocale();
// Let Blockly-free chunks (LevelCompleteSplash) force-close an open field
// editor without importing blockly/core (see lib/blockly/chaff.ts).
registerBlocklyChaffHider(() => {
  Blockly.WidgetDiv.hide();
  Blockly.DropDownDiv.hideWithoutAnimation();
});

/**
 * Built-in pet roster, the kid picks one as their character on first open
 * of a `magic-pet` (or similar) project. PNGs are pre-generated transparent
 * sprites in /public/pets/.
 */
const DEFAULT_PETS: { id: string; label: string; emoji: string; src: string }[] = [
  { id: "cat",     label: "Cat",     emoji: "🐱", src: "/pets/cat.png" },
  { id: "dog",     label: "Dog",     emoji: "🐶", src: "/pets/dog.png" },
  { id: "dragon",  label: "Dragon",  emoji: "🐲", src: "/pets/dragon.png" },
  { id: "unicorn", label: "Unicorn", emoji: "🦄", src: "/pets/unicorn.png" },
];

/** Hover label for the icon-only toolbar buttons. Parent button must carry
 *  the `group` class; this fades in on hover. */
function ToolbarTip({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="absolute top-full left-1/2 -translate-x-1/2 mt-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-30"
      style={{ background: "#1e1e2e", color: "#fff" }}
    >
      {children}
    </span>
  );
}

const HAT_TYPES = new Set([
  "event_when_flag_clicked", "event_when_tapped",
  "event_when_character_tapped", "event_when_toy_tapped",
  // Shootout event hats — must lockstep with runCode.ts HAT_BLOCKS.
  "event_when_whistle", "event_when_receive", "event_when_saved", "event_when_goal",
  // Archery SPACE/broadcast hats — lockstep with runCode.ts HAT_BLOCKS so blocks
  // nested under `when space` count toward masteryStars / requireBlockType forcing.
  "archery_when_space", "archery_when_get",
  // Teach the Machine (G1-2) — lockstep with runCode.ts HAT_BLOCKS.
  "doodle_when_checked",
  // Teach the Machine, the Sorting Yard (L4) — lockstep with runCode.ts HAT_BLOCKS.
  "yard_when_fooled",
]);
/** (C4 · one event grammar) Palettes whose ONLY driver is the 🔔 whistle hat.
 *  On these the no-empty-canvas guard must re-seed the WHISTLE, not the green
 *  flag — the flag isn't even in the palette, and re-inserting it would put the
 *  second grammar back on a world-driven step. */
const WHISTLE_ONLY_TOOLBOXES = new Set(["shootout-5", "shootout-9", "shootout-10"]);
/** Palettes whose only driver is ANOTHER hat: the no-empty-canvas guard seeds
 *  that hat, not the green flag (which is not even in the palette). */
const DRIVER_HAT_BY_TOOLBOX: Record<string, string> = {
  "shootout-5": "event_when_whistle", "shootout-9": "event_when_whistle", "shootout-10": "event_when_whistle",
  "world-l7": "doodle_when_checked",
};
const hatFor = (toolboxName?: string) => DRIVER_HAT_BY_TOOLBOX[toolboxName ?? ""] ?? (WHISTLE_ONLY_TOOLBOXES.has(toolboxName ?? "") ? "event_when_whistle" : undefined);
/** No-empty-canvas guard: a kid's workspace must always hold at least a start
 *  hat. If a load (or a delete-everything) left the canvas with no hat block,
 *  drop a fresh one in — the green flag by default, or the palette's own
 *  driver hat (`hatType`) on whistle-only shootout steps. */
function ensureHat(ws: Blockly.WorkspaceSvg, hatType = "event_when_flag_clicked") {
  try {
    if (ws.getTopBlocks(false).some((b) => HAT_TYPES.has(b.type))) return;
    const hat = ws.newBlock(hatType);
    hat.initSvg();
    hat.render();
    hat.moveBy(24, 24);
  } catch {
    /* a missing block def shouldn't ever crash the editor */
  }
}
/** Where the top block should sit, in workspace-viewport pixels from the
 *  viewport's top. 24 when the block clears the floating toolbar cluster,
 *  otherwise just below it — a block wide enough to reach the cluster's
 *  x-range renders underneath the buttons and is unreadable. Measures the live
 *  DOM: which buttons a step shows changes with the lesson (tap mode hides the
 *  run cluster; a step with no teacher key drops the 🗝️). */
function topOffset(ws: Blockly.WorkspaceSvg, top: Blockly.BlockSvg): number {
  const CLEAR = 24;
  try {
    const host = ws.getInjectionDiv() as HTMLElement | null;
    if (!host) return CLEAR;
    const canvas = host.getBoundingClientRect();
    // The workspace viewport starts AFTER the category rail + open flyout.
    const metrics = ws.getMetrics();
    const viewLeftPx = canvas.left + metrics.absoluteLeft;
    let barLeft = Infinity;
    let barBottom = 0;
    for (const bar of Array.from(document.querySelectorAll<HTMLElement>("[data-applab-toolbar]"))) {
      if (!bar.offsetParent) continue; // hidden (tap mode)
      const r = bar.getBoundingClientRect();
      if (r.width < 1) continue;
      barLeft = Math.min(barLeft, r.left - viewLeftPx);
      barBottom = Math.max(barBottom, r.bottom - canvas.top - metrics.absoluteTop);
    }
    if (!Number.isFinite(barLeft) || barBottom <= 0) return CLEAR;
    const blockRight = CLEAR + top.getHeightWidth().width * ws.scale;
    return blockRight <= barLeft - 8 ? CLEAR : Math.round(barBottom) + 12;
  } catch {
    return CLEAR;
  }
}

/** Scroll the view so the step's first block opens in the same readable spot
 *  every time: ~24px from the canvas's left edge, and clear of the floating
 *  toolbar cluster. VIEW-ONLY — the kid's own block layout is never touched. */
function placeTopBlock(ws: Blockly.WorkspaceSvg) {
  try {
    const top = ws.getTopBlocks(true)[0] as Blockly.BlockSvg | undefined;
    if (!top) { ws.scrollCenter(); return; }
    const rel = top.getRelativeToSurfaceXY();
    ws.scroll(24 - rel.x * ws.scale, topOffset(ws, top) - rel.y * ws.scale);
  } catch (e) {
    console.warn("[applab] view reset failed:", e);
  }
}

/** Mastery star for a winning run. 3★ = within `maxBlocks` AND contains every
 *  `requireBlockType` (the loop / fewest-blocks path); 2★ = a brute-force win.
 *  No forcing declared on stageConfig ⇒ 3★. Counts the child's MEANINGFUL
 *  blocks (non-shadow, non-hat), so a stack of 8 moves = 8, a loop = 2. */
function masteryStars(
  ws: Blockly.WorkspaceSvg | null,
  cfg?: Record<string, unknown>,
): number {
  const maxBlocks = typeof cfg?.maxBlocks === "number" ? cfg.maxBlocks : undefined;
  const require = Array.isArray(cfg?.requireBlockType) ? (cfg.requireBlockType as string[]) : [];
  if (maxBlocks == null && require.length === 0) return 3;
  // Count only blocks that are part of the RUN program, i.e. descendants of a
  // hat (green flag / when-drip / …). A stray or disconnected block on the
  // canvas neither counts toward the budget nor satisfies a `requireBlockType`,
  // so the forcing gate can't be gamed by a loose block that never runs.
  const hats = (ws?.getTopBlocks(false) ?? []).filter((b) => HAT_TYPES.has(b.type));
  const inProgram = hats.flatMap((h) => h.getDescendants(false));
  const meaningful = inProgram.filter((b) => !b.isShadow() && !HAT_TYPES.has(b.type));
  const withinBudget = maxBlocks == null || meaningful.length <= maxBlocks;
  const hasRequired = require.every((t) => inProgram.some((b) => b.type === t));
  return withinBudget && hasRequired ? 3 : 2;
}

/** Does the program under the hat(s) hold a block of this type? (the Sorting Yard's pill names the loop only when
 *  there is one) */
function programHas(ws: Blockly.WorkspaceSvg | null, type: string): boolean {
  const hats = (ws?.getTopBlocks(false) ?? []).filter((b) => HAT_TYPES.has(b.type));
  return hats.some((h) => h.getDescendants(false).some((b) => b.type === type));
}

/** The program on the canvas with positions and block ids left out: the same blocks in the same order give the same
 *  string (the Sorting Yard's win line clears only when this changes). */
function programSig(ws: Blockly.WorkspaceSvg | null): string {
  if (!ws) return "";
  try {
    return JSON.stringify(Blockly.serialization.workspaces.save(ws), (k, v) => (k === "x" || k === "y" || k === "id" ? undefined : v));
  } catch { return ""; }
}

/** The Sorting Yard: what the panel tells the stage about the program (a 🔁 repeat, and what 😮 when it's fooled holds). */
function yardProgramInfo(ws: Blockly.WorkspaceSvg | null): YardProgramInfo {
  const fooled = (ws?.getTopBlocks(false) ?? []).filter((b) => b.type === "yard_when_fooled");
  const inside = fooled.flatMap((h) => h.getDescendants(false).filter((b) => b !== h));
  const fooledHat = !fooled.length ? "none" : !inside.length ? "empty" : inside.some((b) => b.type === "yard_keep") ? "ok" : "noKeep";
  const tops = ws?.getTopBlocks(false) ?? [];
  // a yard block (or a repeat) sitting on its own, not under a hat: it never runs
  const loose = tops.some((b) => !HAT_TYPES.has(b.type) && (b.type.startsWith("yard_") || b.type === "controls_repeat_ext"));
  const rep = tops.filter((h) => HAT_TYPES.has(h.type)).flatMap((h) => h.getDescendants(false)).find((b) => b.type === "controls_repeat_ext");
  const n = Number(rep?.getInputTargetBlock("TIMES")?.getFieldValue("NUM"));
  // a 😮 block that holds 🧺 and no ❗ (beside another 😮): the one to take away
  const putHat = fooled.find((h) => { const d = h.getDescendants(false); return d.some((b) => b.type === "yard_put") && !d.some((b) => b.type === "yard_keep"); });
  return { hasLoop: programHas(ws, "controls_repeat_ext"), fooledHat, loose, repeatTimes: Number.isFinite(n) ? n : undefined, fooledHats: fooled.length, fooledPutHat: putHat?.id };
}

/** Teach the Machine: the child's saved world plan, folded from every doodle
 *  lesson's record (read fresh, for the per-step load). */
function savedDoodlePlan() {
  const rows: Record<string, unknown> = {};
  for (const p of Object.values(useStore.getState().projects)) if (isDoodleProject(p.projectId) && p.doodle) rows[p.projectId] = p.doodle;
  return resolveDoodleWorld(rows, DOODLE_LESSON_ORDER).plan;
}

export function AppLabPanel({
  projectId,
  stageType = "sprite",
  stageConfig,
  starterBlocks,
  onWin,
  workspaceRefOut,
  embeddedStage = false,
  externalMazeStageRef,
  externalTapRef,
  toolboxName,
  hints,
  perTaskRetain = false,
  teacherSolution,
  teacherSolutionBlocks,
  teacherNote,
  teacherKey,
  authoring,
  onConsole,
}: {
  projectId: string;
  /** Authoring surface for this project (data-driven, additive + gated).
   *  `"tap"` = the Level-1 tap-to-connect tray for pre-readers: no drag
   *  flyout, canvas pan disabled, blocks are tapped in + auto-connected.
   *  Any other value / undefined = native drag Blockly, byte-for-byte
   *  unchanged (every existing project). */
  authoring?: string;
  /** P0: mirror Blockly (Web Worker) run status + errors into the shared console
   *  stream so the bottom Console shows block-run output too. The stage-header
   *  banner still fires independently. Optional ⇒ no-op when the parent omits it. */
  onConsole?: (e: ConsoleEntry) => void;
  /** Per-task retention (teach lessons). When true, each step keeps its OWN
   *  workspace: entering a step loads that step's saved blocks → its debug
   *  starter (if any, until solved) → the seed green-flag hat, and never a
   *  blank canvas. When false (Robo etc.), the legacy single shared workspace
   *  is used unchanged. */
  perTaskRetain?: boolean;
  /** Optional pre-loaded program for the CURRENT task (a Blockly workspace-save
   *  JSON), e.g. a broken plan to debug. Loaded when the child arrives at the
   *  task and hasn't solved it. Undefined for every task without it (a no-op). */
  starterBlocks?: object;
  /** Lesson-declared toolbox name (data-driven palette). Falls back to the
   *  legacy id-based mapping in toolboxForProject when omitted. */
  toolboxName?: string;
  /** The current step's hints, surfaced as a 💡 Hint button in the toolbar
   *  (progressive popover) so the lesson rail stays clean. */
  hints?: string[];
  /** Facilitator-only teacher key for the current step. `teacherSolution` is the
   *  prose (intendedSolution); `teacherSolutionBlocks` is the Blockly serialization
   *  (solutionBlocks); `teacherNote` is the task-level "why / watch for" note
   *  rendered under the solution (a note-only step still gets the key). All are
   *  rendered behind the 🗝️ button, which is gated to VERIFIED teachers/admins
   *  (apiWhoami) and never shown to /play students. */
  teacherSolution?: string;
  teacherSolutionBlocks?: object;
  teacherNote?: string;
  /** Structured key (v2): the one-line idea this step lands. When present the
   *  popover renders the sectioned card instead of the prose note. */
  teacherKey?: { teaches?: string };
  /** Which Stage component to mount. Defaults to "sprite" (the Magic Pet
   *  flow) so existing projects work unchanged. "maze" mounts MazeStage. */
  stageType?: StageType;
  /** Stage-specific config (grid size, start/target, obstacles for maze).
   *  Shape is opaque to AppLabPanel; the active Stage component reads it. */
  stageConfig?: Record<string, unknown>;
  /** Fired AFTER the active maze task is marked complete on a successful
   *  run. `stars` is 3 for a mastery solution (within `maxBlocks` + using any
   *  `requireBlockType`) or 2 for a brute-force win, the parent shows it on the
   *  celebration splash. Undefined ⇒ no forcing declared (treated as 3). */
  onWin?: (stars?: number) => void;
  /** Optional out-ref so a parent (e.g. ProjectWorkspacePage) can read the
   *  Blockly workspace and drive it from elsewhere, currently used by the
   *  AppLabSidebarToolbox so toolbox-category clicks in the left sidebar
   *  can call selectItemByPosition on this workspace. */
  workspaceRefOut?: React.MutableRefObject<Blockly.WorkspaceSvg | null>;
  /** Sprout-tier projects (sidebarMode "stepFocus") move the stage out of
   *  this panel and into SproutSidebar. When `embeddedStage` is true, this
   *  component skips rendering the stage column entirely, the Blockly
   *  editor expands to fill the freed space. */
  embeddedStage?: boolean;
  /** When `embeddedStage` is true, MazeStage is mounted by the parent
   *  (SproutSidebar). This ref is shared with the parent so AppLabRun can
   *  still read the stage's handlers + getResult at run time. */
  externalMazeStageRef?: React.MutableRefObject<MazeStageRef | null>;
  /** When the stage is embedded in the parent (SproutSidebar), tap events on
   *  a tappable stage (e.g. the L4 SinkStage toy) must still reach this
   *  panel's AppLabRun. The parent shares this ref; we point it at our
   *  onCharacterTap so the embedded stage can fire taps into the worker. */
  externalTapRef?: React.MutableRefObject<((spriteId: string) => void) | null>;
}) {
  const project = useStore((s) => s.projects[projectId]);
  const assets = useStore((s) => s.assets);
  const setAppLabBlocks = useStore((s) => s.setAppLabBlocks);
  const setAppLabPet = useStore((s) => s.setAppLabPet);
  const markTaskComplete = useStore((s) => s.markTaskComplete);
  const taskAttemptCount = useStore((s) => s.taskAttemptCount);
  const bumpTaskAttempt = useStore((s) => s.bumpTaskAttempt);
  const handle = useStore((s) => s.profile.handle);

  // Level-1 tap-to-connect surface. `authoring` is a stable project-level flag
  // (the panel only mounts after the lesson JSON has loaded), so reading it in
  // the mount effect's closure is safe without adding it to deps.
  const tapMode = authoring === "tap";

  const containerRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  // We carry refs for BOTH stage shapes; only one is mounted at a time per
  // stageType. For maze stages, the parent may own the ref (when SproutSidebar
  // mounts MazeStage out-of-tree), fall back to a local ref otherwise.
  const spriteStageRef = useRef<StagePreviewRef | null>(null);
  const localMazeStageRef = useRef<MazeStageRef | null>(null);
  const mazeStageRef = externalMazeStageRef ?? localMazeStageRef;
  const runRef = useRef<AppLabRun | null>(null);
  // The task whose blocks are CURRENTLY on the canvas, set by the per-task
  // load effect right before it swaps the canvas. The autosave stamps
  // blocksByTask under THIS, not the live currentTaskId: during a step switch
  // currentTaskId flips to the new step a few ms before the canvas is swapped,
  // so a stray Blockly event (e.g. the view-reset auto-scroll) in that window
  // would otherwise write the OLD step's blocks under the NEW step's key, the
  // "new step opens with the previous step's blocks / won't reset" bug.
  const loadedTaskRef = useRef<string | undefined>(undefined);
  function activeStageRef(): StagePreviewRef | MazeStageRef | null {
    // All non-sprite stages route their ref through mazeStageRef (the name
    // is historical, it's really the path/build/cockpit stage slot).
    return hasGetResult(stageType) ? mazeStageRef.current : spriteStageRef.current;
  }

  const [status, setStatus] = useState<"idle" | "running" | "error" | "notyet">("idle");
  // read inside the long-lived Blockly change listener (registered at mount)
  const statusRef = useRef(status);
  statusRef.current = status;
  const stageTypeRef = useRef(stageType);
  stageTypeRef.current = stageType;
  const onRunRef = useRef<() => void>(() => {});
  const restartTimer = useRef<number | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  /** the Sorting Yard: the win line (where the hint was) and where the not-yet hint points (a ring around that block) */
  const [yardWin, setYardWin] = useState<string | null>(null);
  /** the program as it stood at the win. A child's FIRST win marks the step done, which reloads that same program into
   *  the canvas; the reload's block events must not wipe the win line, so it clears only when the program differs */
  const yardWinSig = useRef<string | null>(null);
  const [yardPoint, setYardPoint] = useState<YardPoint | null>(null);
  const [pointBox, setPointBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  // Sorting Yard: how much of the BlockLab column the palette (toolbox + flyout) covers, so the hint is centred on, and kept
  // inside, the CANVAS area only
  const [palW, setPalW] = useState(0);
  useEffect(() => {
    if (stageType !== "yard") return;
    const root = containerRef.current; if (!root) return;
    const rr = root.getBoundingClientRect();
    let w = 0;
    // (the palette's elements may live outside the container's own DOM, so look in the document, at its left edge)
    document.querySelectorAll<HTMLElement>(".blocklyToolboxDiv, .blocklyFlyout").forEach((e) => {
      const r = e.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.left - rr.left < 140 && r.right > rr.left) w = Math.max(w, r.right - rr.left);
    });
    setPalW(Math.round(w));
  }, [stageType, status, errorMsg]);
  useEffect(() => {
    if (stageType !== "yard" || !yardPoint || status !== "notyet") { setPointBox(null); return; }
    const ws = workspaceRef.current; const root = containerRef.current;
    if (!ws || !root) return;
    const find = (): Blockly.BlockSvg | null => {
      if (yardPoint.where === "id") {
        const b = ws.getBlockById(yardPoint.id) as Blockly.BlockSvg | null;
        // `hat`: the whole stack the block is in (the extra 😮 and the ❗ inside it)
        return yardPoint.hat ? ((b?.getRootBlock() as Blockly.BlockSvg | undefined) ?? b) : b;
      }
      if (yardPoint.where === "lit") return null; // the stage turns "lit" into the id of the block that made the mistake
      if (yardPoint.where === "canvas") return (ws.getBlocksByType(yardPoint.block, true)[0] as Blockly.BlockSvg | undefined) ?? null;
      const tb = ws.getToolbox() as { getFlyout?: () => Blockly.IFlyout | null } | null;
      const fly = (ws.getFlyout() ?? tb?.getFlyout?.() ?? null) as { getWorkspace?: () => Blockly.WorkspaceSvg } | null;
      return (fly?.getWorkspace?.().getBlocksByType(yardPoint.block, false)[0] as Blockly.BlockSvg | undefined) ?? null;
    };
    let raf = 0; let last = "";
    const tick = () => {
      const b = find();
      // the block's own shape plus what sits INSIDE it (a 🔁 repeat's or 😮's blocks are wider than its C), never the
      // blocks below it in the stack
      const parts: Blockly.BlockSvg[] = b ? [b] : [];
      for (const inp of b?.inputList ?? []) {
        const t = inp.connection?.type === Blockly.ConnectionType.NEXT_STATEMENT ? (inp.connection.targetBlock() as Blockly.BlockSvg | null) : null;
        if (t) parts.push(...(t.getDescendants(false) as Blockly.BlockSvg[]));
      }
      const rs = parts.map((x) => (x.pathObject?.svgPath as SVGElement | undefined)?.getBoundingClientRect()).filter((x): x is DOMRect => !!x && x.width > 0);
      const rr = root.getBoundingClientRect();
      const box = rs.length ? (() => {
        const l = Math.min(...rs.map((x) => x.left)), t = Math.min(...rs.map((x) => x.top)), r = Math.max(...rs.map((x) => x.right)), btm = Math.max(...rs.map((x) => x.bottom));
        return { x: Math.round(l - rr.left), y: Math.round(t - rr.top), w: Math.round(r - l), h: Math.round(btm - t) };
      })() : null;
      const k = JSON.stringify(box);
      if (k !== last) { last = k; setPointBox(box); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const onChange = (e: Blockly.Events.Abstract) => {
      if (e.isUiEvent) return;
      if (e.type === Blockly.Events.BLOCK_MOVE || e.type === Blockly.Events.BLOCK_CREATE || e.type === Blockly.Events.BLOCK_DELETE || e.type === Blockly.Events.BLOCK_CHANGE) setYardPoint(null);
    };
    ws.addChangeListener(onChange);
    return () => { cancelAnimationFrame(raf); ws.removeChangeListener(onChange); };
  }, [stageType, yardPoint, status]);
  useEffect(() => {
    if (stageType !== "yard" || !yardWin) return;
    const ws = workspaceRef.current; if (!ws) return;
    const onChange = (e: Blockly.Events.Abstract) => {
      if (e.isUiEvent) return;
      if (e.type !== Blockly.Events.BLOCK_MOVE && e.type !== Blockly.Events.BLOCK_CREATE && e.type !== Blockly.Events.BLOCK_DELETE && e.type !== Blockly.Events.BLOCK_CHANGE) return;
      if (programSig(ws) !== yardWinSig.current) setYardWin(null);
    };
    ws.addChangeListener(onChange);
    return () => ws.removeChangeListener(onChange);
  }, [stageType, yardWin]);
  // Teacher key popover (🗝️ next to Play) — facilitators only.
  const [showTeacherKey, setShowTeacherKey] = useState(false);
  // Role gate for the key: VERIFIED teachers/admins only (apiWhoami answers 200
  // solely for invited teacher accounts; admins are teachers with isAdmin).
  // /play students never ask; anonymous visitors stay false. The local-dev
  // bypass (never honored in production) keeps the key visible for sandbox demos.
  const [teacherKeyAllowed, setTeacherKeyAllowed] = useState(false);
  useEffect(() => {
    if (isStudentSession()) return;
    if (computeBypass()) { setTeacherKeyAllowed(true); return; }
    let alive = true;
    apiWhoami()
      .then((w) => { if (alive) setTeacherKeyAllowed(w.allowed); })
      .catch(() => { if (alive) setTeacherKeyAllowed(false); });
    return () => { alive = false; };
  }, []);
  // A new step's key starts closed (never leak the previous step's solution).
  useEffect(() => { setShowTeacherKey(false); }, [teacherSolution, teacherSolutionBlocks, teacherNote, teacherKey]);
  const [shareFlash, setShareFlash] = useState<string | null>(null);
  // Workshop-stage pre-Play validation. When the active task lists
  // requiredSlots (e.g. ["nose","body","fins"]), we scan the workspace for
  // workshop_paint_part blocks and block Play until each required slot has
  // a non-empty prompt. The set of missing slots drives a friendly modal.
  const [missingPaintSlots, setMissingPaintSlots] = useState<string[] | null>(null);
  // Set when the kid hits the per-step try cap. { cap, isAi } drives the
  // friendly "out of tries, ask your teacher" modal.
  const [outOfTries, setOutOfTries] = useState<{ cap: number; isAi: boolean } | null>(null);
  // Bin / trashcan hover tooltip, position is captured from the trashcan
  // SVG's bounding rect on mouseenter so the bubble follows wherever
  // Blockly anchored it (bottom-right by default).
  const [trashHover, setTrashHover] = useState<{ x: number; y: number } | null>(null);
  // Width of the stage column in pixels; the kid can drag the divider between
  // the Blockly editor and the stage to grow either side. We default to the
  // same "~46% of viewport, capped at 520px" rule the old layout used so the
  // first paint matches what kids already saw before resize shipped.
  const [stageWidth, setStageWidth] = useState<number>(() => {
    if (typeof window === "undefined") return 360;
    // Smaller default than v1.2 (was 42% of viewport). The continuous-
    // toolbox palette eats ~280-360px from the left edge of the BlockLab
    // area, so the workspace itself needs more room by default, give
    // the stage 28% (clamped 260–440) instead of 42%.
    // The doodle world needs room for a pad, a gate and a scene: ~46% of the
    // viewport (clamped 360–820) instead of the maze's 28%.
    if (stageType === "world") return Math.min(820, Math.max(360, Math.round(window.innerWidth * 0.46)));
    return Math.min(440, Math.max(260, Math.round(window.innerWidth * 0.28)));
  });

  const appLabState = project?.appLabProjects?.[projectId];
  const petUrl = appLabState?.petSpriteUrl;
  // Pet picker only matters for sprite-style stages (Magic Pet). Maze
  // projects (Robot Home) have a fixed protagonist drawn by the stage.
  // PARKED: pet picker belongs to magic-pet (sprite stage). No catalog
  // project uses the sprite stage today, so this is always false.
  // Toolbar hint popover, progressive reveal, resets per step.
  const [hintOpen, setHintOpen] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(0);
  useEffect(() => { setHintRevealed(0); setHintOpen(false); }, [hints]);

  const showPetPicker = stageType === "sprite" && !petUrl;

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
    // Base inject config shared by both authoring surfaces.
    const injectConfig: Record<string, unknown> = {
      renderer: "zelos",
      theme: CLASSLAB_THEME,
      trashcan: true,
      grid: { spacing: 28, length: 2, colour: "rgba(203,166,247,0.18)", snap: true },
      // Zoom OFF. Kids accidentally pinch/ctrl+scroll and end up at 0.5×
      // (blocks too small to drop) or 2× (blocks fall off-screen) and
      // can't get back. By locking startScale=1 with no controls/wheel/
      // pinch, the block geometry is always what the kid sees in the
      // palette, no surprise resizing mid-drag.
      zoom: { controls: false, wheel: false, pinch: false, startScale: 1.0, minScale: 1.0, maxScale: 1.0 },
      // scrollbars: true is REQUIRED for grab-and-pan to work, Blockly
      // tracks pan position via the scrollbar machinery even when the
      // scrollbar itself is hidden via CSS. With scrollbars: false the
      // workspace becomes panless (drag becomes a no-op past viewport
      // edges). We hide the visible bar via CSS instead, see index.css.
      //
      // TAP mode (Level-1): drag + wheel OFF so a 5-year-old can't pan the
      // program off-screen; there's no flyout to drag from anyway.
      move: tapMode
        ? { scrollbars: true, drag: false, wheel: false }
        : { scrollbars: true, drag: true, wheel: true },
      sounds: false,
    };
    // The wanted palette may contain the SHOOTOUT_VARIABLES custom category,
    // whose flyout callback can only be registered on a live workspace — but
    // inject() builds (and shows) the continuous flyout synchronously and
    // THROWS on an unregistered custom key. So: inject with a custom-free
    // stub, register the callbacks, then swap the real palette in.
    const wantedToolbox = toolboxForProject(projectId, toolboxName) as unknown as Blockly.utils.toolbox.ToolboxDefinition;
    const needsVarFlyout = JSON.stringify(wantedToolbox).includes("SHOOTOUT_VARIABLES");
    if (!tapMode) {
      // Native drag surface (every existing project): continuous-toolbox
      // category rail + always-open flyout as the drag source.
      injectConfig.toolbox = needsVarFlyout
        ? ({ kind: "categoryToolbox", contents: [] } as unknown as Blockly.utils.toolbox.ToolboxDefinition)
        : wantedToolbox;
      // Swap in the continuous-toolbox components by their REGISTERED
      // STRING NAMES (registerContinuousToolbox at module load registered
      // these for us). The flyout becomes always-open with every category
      // stacked; the category rail just scrolls to the right section.
      injectConfig.plugins = { ...CONTINUOUS_TOOLBOX_PLUGINS };
    }
    // TAP mode injects NO toolbox + NO toolbox plugins → a plain canvas with
    // no flyout; blocks arrive only via AppLabTapTray's tap→append→connect.
    const ws = injectBlockly(containerRef.current, injectConfig);
    workspaceRef.current = ws;
    // 📦 Variables (C2): wire the make-a-variable button + per-variable flyout
    // + VAR-event toolbox refresh, then apply the real palette (see above).
    if (!tapMode) {
      // Slot-aware drawer shadows: the flyout only offers aim-word shadows
      // when THIS task's sim actually has an aim slot (see toolbox.ts).
      setShootoutVariableSlots(stageConfig?.variableSlots as Array<"power" | "aim"> | undefined);
      setDoodleClasses((stageConfig as { classes?: { id: string; label: string; emoji: string }[] } | undefined)?.classes);
      registerShootoutVariablesFlyout(ws);
      if (needsVarFlyout) {
        try {
          ws.updateToolbox(wantedToolbox);
        } catch (e) {
          console.warn("[AppLab] variables palette failed to apply:", e);
        }
      }
    }
    // DEV-only: expose the live workspace + a loader for headless browser
    // verification (load a solution, Run, read the stage). Guarded by
    // import.meta.env.DEV so it is tree-shaken out of the production build.
    if (import.meta.env.DEV) {
      const w = window as unknown as { __ws?: Blockly.WorkspaceSvg; __loadWs?: (s: object) => number };
      w.__ws = ws;
      w.__loadWs = (s: object) => { ws.clear(); Blockly.serialization.workspaces.load(s, ws); return ws.getAllBlocks(false).length; };
    }
    // Expose the workspace to whatever parent passed an out-ref. Used by
    // AppLabSidebarToolbox so its category clicks can drive THIS workspace.
    if (workspaceRefOut) workspaceRefOut.current = ws;

    // continuous-toolbox is already always-open + auto-selects the first
    // category, no extra wiring needed here.

    // Shrink the flyout's render scale so more blocks fit in view + the
    // overall palette feels less massive next to the workspace. Workspace
    // scale stays at 1.0 (locked above), only the flyout scales down.
    try {
      const flyout = ws.getFlyout();
      const flyoutWs = (flyout as { getWorkspace?: () => Blockly.WorkspaceSvg } | null)?.getWorkspace?.();
      if (flyoutWs) {
        flyoutWs.setScale(0.85);
      }
    } catch (e) {
      console.warn("[AppLab] flyout scale failed:", e);
    }

    // Load any saved blocks for this project. If nothing's saved, fall back
    // to the lesson's seed workspace (a pre-wired template the kid can run
    // right away, pedagogy: play first, modify second).
    // In per-task retention mode the per-task load effect owns the canvas (it
    // loads this step's own blocks → debug starter → seed on every step, mount
    // included), so skip the legacy shared load here to avoid a double-load.
    if (!perTaskRetain) {
      const saved = appLabState?.blocks;
      const seed = saved ?? SEED_BY_PROJECT[projectId];
      if (seed) {
        try {
          Blockly.serialization.workspaces.load(seed as object, ws);
        } catch (e) {
          console.warn("[AppLab] failed to restore blocks:", e);
        }
      }
    }

    // Migration: an earlier build briefly shipped a single `workshop_paint_rocket`
    // block (three fields). We reverted to three `workshop_paint_part` blocks.
    // Strip any leftover paint_rocket block from a saved workspace so it
    // doesn't sit there as an unrunnable orphan (its generator/runtime RPC no
    // longer exist).
    try {
      const orphans = ws
        .getAllBlocks(false)
        .filter((b) => b.type === "workshop_paint_rocket");
      if (orphans.length > 0) {
        for (const b of orphans) b.dispose(false);
        setAppLabBlocks(projectId, Blockly.serialization.workspaces.save(ws));
      }
    } catch (e) {
      console.warn("[AppLab] paint_rocket cleanup failed:", e);
    }

    // Persist on every change (debounced via the existing project-state save).
    const handler = (event?: Blockly.Events.Abstract) => {
      // Ignore pure UI events (viewport scroll, block select, click, drag
      // highlight): they don't change the program, and, critically, the
      // view-reset auto-scroll fires one on every step change while the canvas
      // still holds the PREVIOUS step's blocks, which would otherwise persist
      // them under the new step.
      if (event?.isUiEvent) return;
      // Sorting Yard: the hint and the red ring belong to the run that failed. The first change to the program clears both
      // (the rail goes back to its tray), so a stale hint never nags a fix that is already made.
      if (stageTypeRef.current === "yard" && statusRef.current === "notyet") {
        setStatus("idle"); setErrorMsg(null);
        mazeStageRef.current?.reset();
      }
      const json = Blockly.serialization.workspaces.save(ws);
      // Per-task retention: stamp the step whose blocks are ACTUALLY on the
      // canvas (loadedTaskRef), NOT the live currentTaskId, the two differ for
      // a few ms during a step switch, and using the live id leaks the old
      // step's blocks into the new step's snapshot. Legacy projects (Robo) that
      // opt out of retention keep saving one shared buffer.
      const tid = perTaskRetain ? loadedTaskRef.current : undefined;
      setAppLabBlocks(projectId, json, tid);
      // A world program keeps running while it listens, so an edit made then
      // was silently ignored: the next test ran the OLD blocks and the child
      // concluded their fix was wrong (played audit L7-05). Start again with
      // the new blocks, once the dragging has settled.
      if (stageTypeRef.current === "world" && statusRef.current === "running") {
        window.clearTimeout(restartTimer.current);
        restartTimer.current = window.setTimeout(() => { if (statusRef.current === "running") onRunRef.current(); }, 700);
      }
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

    // Warm the Web Worker chunk now (on workspace mount) so the kid's first
    // Play doesn't pay cold-start latency, that cold fetch used to false-trip
    // the run watchdog with a scary "didn't start" error on a healthy first run.
    warmRuntimeWorker();

    // Bin tooltip: after Blockly has rendered, find its trashcan SVG group
    // and attach mouseenter/leave so we can pop a kid-friendly hint above
    // it. A small delay gives Blockly time to inject the group into the DOM.
    let trashEl: SVGGraphicsElement | null = null;
    const onTrashEnter = () => {
      if (!trashEl) return;
      const rect = trashEl.getBoundingClientRect();
      setTrashHover({ x: rect.left + rect.width / 2, y: rect.top });
    };
    const onTrashLeave = () => setTrashHover(null);
    const trashTimer = window.setTimeout(() => {
      const root = containerRef.current;
      if (!root) return;
      // Blockly v12 renders the trashcan as an SVG group with class
      // `blocklyTrash`. The selector also catches older / future variants
      // defensively.
      const found = root.querySelector(
        ".blocklyTrash, .blocklyTrashcan, [class*='Trash']",
      ) as SVGGraphicsElement | null;
      if (!found) return;
      trashEl = found;
      // Add a native SVG <title> as an accessibility fallback (slow tooltip
      // on hover, but always there for screen-readers and as a backup if
      // our React tooltip is hidden behind something).
      if (!found.querySelector("title")) {
        const t = document.createElementNS("http://www.w3.org/2000/svg", "title");
        t.textContent = "Drag a block here to delete it";
        found.insertBefore(t, found.firstChild);
      }
      found.addEventListener("mouseenter", onTrashEnter);
      found.addEventListener("mouseleave", onTrashLeave);
    }, 250);

    return () => {
      ro.disconnect();
      ws.removeChangeListener(handler);
      window.clearTimeout(trashTimer);
      if (trashEl) {
        trashEl.removeEventListener("mouseenter", onTrashEnter);
        trashEl.removeEventListener("mouseleave", onTrashLeave);
      }
      ws.dispose();
      workspaceRef.current = null;
      if (workspaceRefOut) workspaceRefOut.current = null;
    };
    // Intentionally only run once per mount, we don't want to recreate the
    // workspace when assets change (that would dump the kid's blocks).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  /* ── Per-task TOOLBOX swap ─────────────────────────────────────────────
   *  A lesson can override the palette per step (task.toolbox → toolboxName).
   *  When it changes (without remounting the workspace, which would dump the
   *  kid's blocks), re-apply it in place. The mount effect already set the
   *  initial toolbox, so this is a no-op on first paint and only fires on a
   *  genuine per-task palette change. */
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;
    // TAP mode has no Blockly toolbox to swap — the tap tray reads the palette
    // directly per task. updateToolbox on a toolbox-less workspace would inject
    // a flyout we deliberately removed.
    if (tapMode) return;
    try {
      // Re-set the drawer's slot context BEFORE the toolbox swap: the flyout
      // rebuilds from a module global, and refreshing it only on panel mount
      // left a stale-slots window when tasks change without a remount (the
      // audit's L2→L3 aim-chooser-missing blocker).
      setShootoutVariableSlots(stageConfig?.variableSlots as Array<"power" | "aim"> | undefined);
      ws.updateToolbox(
        toolboxForProject(projectId, toolboxName) as unknown as Blockly.utils.toolbox.ToolboxDefinition,
      );
      // updateToolbox rebuilds the flyout, re-apply our shrunk flyout scale.
      const flyout = ws.getFlyout();
      const flyoutWs = (flyout as { getWorkspace?: () => Blockly.WorkspaceSvg } | null)?.getWorkspace?.();
      if (flyoutWs) flyoutWs.setScale(0.85);
      } catch (e) {
      console.warn("[AppLab] per-task updateToolbox failed:", e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolboxName]);

  /* ── Run / Stop ───────────────────────────────────────────────────────── */
  const onRun = useCallback(() => {
    const stage = activeStageRef();
    if (!workspaceRef.current || !stage) return;
    // Dismiss any open Blockly field editor BEFORE running or showing a splash.
    // Blockly renders the text-field editor as an HTML <input> in a WidgetDiv
    // appended to <body> at z-index 99999; if a kid taps Play while a field is
    // still open, that input survives and floats on top of the celebration
    // splash. NOTE: Blockly.hideChaff() does NOT work here, in v12 it only
    // hides the widget "if owner is in workspace", and that check fails in our
    // setup, so the widget stays open. WidgetDiv.hide() is the unconditional
    // force-close (display:none + dispose + clear). blur() commits the value.
    try { (document.activeElement as HTMLElement | null)?.blur?.(); } catch { /* ignore */ }
    Blockly.WidgetDiv.hide();
    Blockly.DropDownDiv.hideWithoutAnimation();
    // Workshop pre-Play validation: every requiredSlot must have a paint
    // block with a non-empty prompt. Otherwise we'd kick off the AI for
    // some slots and silently leave the rest blank, the kid would not
    // understand why the rocket didn't fully paint. Block Play and show
    // a friendly modal listing what's missing.
    const required = ((stageConfig?.requiredSlots as string[] | undefined) ?? []);
    if (stageType === "workshop" && required.length > 0) {
      const missing = findMissingPaintSlots(workspaceRef.current, required);
      if (missing.length > 0) {
        setMissingPaintSlots(missing);
        return;
      }
    }
    // Per-step try cap. ONLY the AI step (paint/AI-image) is hard-capped ,
    // it costs real money per run, so 3 tries then "ask your teacher."
    // Free maze runs are NEVER blocked: a maze run costs nothing, and a
    // lockout punishes the most normal part of coding (run → see → fix →
    // run again). Locking a solo learner out with "ask your teacher" is a
    // dead end. Support for repeated misses comes from the hint ladder, not
    // a closed door. We still COUNT every attempt (a struggle signal for
    // hints + the teacher view); we just don't gate non-AI steps on it.
    const capTaskId = project?.currentTaskId;
    if (capTaskId) {
      const isAi = stageType === "workshop";
      if (isAi && taskAttemptCount(projectId, capTaskId) >= 3) {
        setOutOfTries({ cap: 3, isAi });
        return;
      }
      bumpTaskAttempt(projectId, capTaskId);
    }

    runRef.current?.stop();
    stage.reset();
    stage.handlers.resetScore?.();
    if (stageType === "yard") {
      setYardWin(null); setYardPoint(null);
      workspaceRef.current.highlightBlock(null); // the lit block of the last run
      (stage as { programInfo?: (c: YardProgramInfo) => void }).programInfo?.(yardProgramInfo(workspaceRef.current));
    }
    // Hat semantics: the flag is required (only the flag/tap stacks run, loose
    // blocks are ignored), EXCEPT Robo, whose live programs may predate it.
    const code = generateRunCode(workspaceRef.current, { strict: !isRoboProject(projectId) });
    setErrorMsg(null);
    onConsole?.({ kind: "info", text: "▶️ Running…", ts: Date.now() });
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
    // A run that was stopped or replaced (▶ again, or a world program
    // restarting after a block change) still reports "done" as it winds down.
    // It must not judge the new run's stage: it used to pop "Not there yet,
    // press ▶" while the fresh run was already listening.
    let thisRun: AppLabRun | null = null;
    thisRun = new AppLabRun(code, {
      stage: stage.handlers,
      ecosystem,
      // Kit designer (workshop theme "kit") flushes a football-jersey prompt.
      paintTheme: (stageConfig as { theme?: "rocket" | "kit" } | undefined)?.theme,
      // the Sorting Yard lights the block that is running (yard stages only; every other lesson passes nothing)
      onBlock: stageType === "yard" ? (id) => {
        // a stopped or replaced run must not light blocks on the new run's behalf
        if (thisRun && runRef.current !== thisRun) return;
        workspaceRef.current?.highlightBlock(id);
      } : undefined,
      onStatus: (s, err) => {
        // world stage only (Teach the Machine): every other stage keeps the old handling
        if ((stageTypeRef.current === "world" || stageTypeRef.current === "yard") && s !== "running" && thisRun && runRef.current !== thisRun) return;
        if (s === "running") setStatus("running");
        else if (s === "done") {
          setStatus("idle");
          // Maze stages: at program end, check whether the robot finished on
          // the target tile. If yes, mark the active task complete + notify
          // the parent so it can show the celebration splash and advance
          // to the next level. If no, just stop.
          if (hasGetResult(stageType)) {
            const result = mazeStageRef.current?.getResult(true);
            if (result === "win") {
              // MASTERY STAR, 3★ if the solution respects the lesson's forcing
              // budget (`maxBlocks` / `requireBlockType` on stageConfig); 2★ for
              // a brute-force win. No forcing declared ⇒ 3★.
              const stars = masteryStars(workspaceRef.current, stageConfig);
              const cfg = stageConfig as { maxBlocks?: number; requireBlockType?: unknown; forcingHint?: string } | undefined;
              const forced = !!cfg && (cfg.maxBlocks != null || Array.isArray(cfg.requireBlockType));
              if (forced && stars < 3) {
                // STRICT forcing: reached the goal, but a lesson whose whole
                // point is the loop / if-else was brute-forced. Don't pass ,
                // the win-glow already showed, so nudge the tidy way and leave
                // the task incomplete (no markTaskComplete / onWin). Fires on
                // levels that DECLARE forcing (L3 loops, L5 conditionals). The
                // nudge is concept-specific via `forcingHint`, else the loop msg.
                setStatus("notyet");
                setErrorMsg(cfg?.forcingHint ?? "You got there! Now do it the tidy way, use a Repeat loop 🔁");
              } else {
                const tid = project?.currentTaskId;
                if (tid) markTaskComplete(projectId, tid);
                onConsole?.({ kind: "info", text: "✓ Done!", ts: Date.now() });
                // the Sorting Yard says what the program did, where the hint was (a win was silent before)
                if (stageType === "yard") {
                  yardWinSig.current = programSig(workspaceRef.current);
                  setYardWin(mazeStageRef.current?.winLine?.() ?? null);
                }
                if (stageType === "workshop") {
                  // Workshop / AI flow: don't auto-pop the celebration splash.
                  onWin?.(stars);
                } else {
                  // Maze / movement: small delay so the kid sees the win-glow
                  // on the stage before the splash takes over.
                  setTimeout(() => onWin?.(stars), 450);
                }
              }
            } else if (result === "unforced") {
              // Shootout: the kid finished but the sim's forcing wasn't met
              // (e.g. a constant aim instead of reading the keeper each round).
              // Show the step's full forcingHint and leave the task incomplete.
              setStatus("notyet");
              const cfg = stageConfig as { forcingHint?: string } | undefined;
              setErrorMsg(cfg?.forcingHint ?? "So close! Read the keeper each kick, then aim away 🎯");
            } else {
              // Non-win finish (fell short, forgot a block, under-counted,
              // stopped early in the sink). Previously SILENT on non-crash
              // levels, the kid saw nothing and the "I did it" button stayed
              // locked. Give a kind, recoverable nudge.
              setStatus("notyet");
              // A stage that knows WHY says so (the world: "Your plan says 🌷
              // Garden. Your blocks open 🌊 Ocean."). A tick in the trace plus a
              // bare "Not there yet" was a contradiction a 6-year-old could not
              // resolve (played audit L7-03).
              const why = mazeStageRef.current?.whyNot?.(stageType === "yard" ? yardProgramInfo(workspaceRef.current) : undefined) ?? "Not there yet, press ▶ to try again!";
              setErrorMsg(why);
              if (stageType === "yard") setYardPoint(mazeStageRef.current?.pointAt?.() ?? null);
              onConsole?.({ kind: "info", text: why, ts: Date.now() });
            }
          }
        }
        else { setStatus("error"); setErrorMsg(err ?? "Something went wrong."); onConsole?.({ kind: "stderr", text: err ?? "Something went wrong.", ts: Date.now() }); }
      },
    });
    runRef.current = thisRun;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, assets, projectId, markTaskComplete, stageType, stageConfig, onWin, taskAttemptCount, bumpTaskAttempt, onConsole]);

  onRunRef.current = onRun;

  const onStop = useCallback(() => {
    runRef.current?.stop();
    runRef.current = null;
    if (stageType === "yard") { workspaceRef.current?.highlightBlock(null); setYardWin(null); setYardPoint(null); }
    activeStageRef()?.reset();
    setStatus("idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageType]);

  /* ── Reset: stop the program, reset the stage, and clear the kid's
   *  blocks back to the project's seed. For Robot Home this wipes the
   *  movement stack; for Magic Pet it restores the starter game. */
  const onReset = useCallback(() => {
    runRef.current?.stop();
    runRef.current = null;
    if (stageType === "yard") { workspaceRef.current?.highlightBlock(null); setYardWin(null); setYardPoint(null); }
    activeStageRef()?.reset();
    setStatus("idle");
    setErrorMsg(null);
    const ws = workspaceRef.current;
    if (ws) {
      ws.clear();
      // Restore the task's OWN starting state: a debug task's seeded broken
      // program (starterBlocks), else the project seed (a lone green-flag hat).
      // Without the starterBlocks fallback, Reset on a Tiny task wiped to blank.
      const restore = starterBlocks ?? SEED_BY_PROJECT[projectId];
      if (restore) {
        try {
          Blockly.serialization.workspaces.load(restore as object, ws);
        } catch (e) {
          console.warn("[applab] reset: failed to reload starter/seed", e);
        }
      }
      // never leave the canvas blank after a Reset — with the palette's own
      // driver hat on whistle-only steps (C4).
      ensureHat(ws, hatFor(toolboxName));
      requestAnimationFrame(() => placeTopBlock(ws));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, stageType, starterBlocks, toolboxName]);

  /* ── Tap forward → Worker ─────────────────────────────────────────────── */
  const onCharacterTap = useCallback((spriteId: string) => {
    runRef.current?.tap(spriteId);
  }, []);
  // Share the tap fn with the parent so a stage embedded in SproutSidebar
  // (e.g. the L4 SinkStage toy) can route taps into this panel's run.
  useEffect(() => {
    if (externalTapRef) externalTapRef.current = onCharacterTap;
    return () => { if (externalTapRef) externalTapRef.current = null; };
  }, [externalTapRef, onCharacterTap]);

  // Archery SPACE press → the kid's `when space` hat. ArcheryStage dispatches a
  // window "archery:key" event (works from either mount site without a ref);
  // route it into this panel's run. Harmless for non-archery lessons (no hat
  // is registered under "key:*", so the worker fire is a no-op).
  useEffect(() => {
    const onArcheryKey = (e: Event) => {
      const key = (e as CustomEvent<{ key: string }>).detail?.key ?? "space";
      runRef.current?.pressKey(key);
    };
    window.addEventListener("archery:key", onArcheryKey);
    return () => window.removeEventListener("archery:key", onArcheryKey);
  }, []);

  // Teach the Machine: a CONFIRMED label (or a Check-My-Code test event) from
  // the WorldStage's bench → the kid's `when a checked drawing is …` hat.
  // Window event, so the stage needs no ref to this panel.
  useEffect(() => {
    const onChecked = (e: Event) => {
      const label = (e as CustomEvent<{ label: string }>).detail?.label;
      if (label) runRef.current?.fire(`checked:${label}`);
    };
    window.addEventListener("doodle:checked", onChecked);
    return () => window.removeEventListener("doodle:checked", onChecked);
  }, []);

  /* ── Per-step palette LOCKING (Robo only) ─────────────────────────────
   *  All categories are always in the toolbox (the kid sees what's
   *  coming). Categories LOCK until the step that introduces them, and
   *  stay unlocked once reached. We gray + disable the locked category
   *  rows in the DOM rather than removing them, so the rail never
   *  reshuffles. Re-applied whenever the active task changes. */
  const currentTaskId = project?.currentTaskId;
  const completedTaskIds = project?.completedTaskIds;
  useEffect(() => {
    if (!isRoboProject(projectId)) return;
    const root = containerRef.current;
    if (!root) return;
    const locked = new Set(
      roboLockedCategoryLabels(currentTaskId, completedTaskIds ?? []),
    );
    const apply = () => {
      // The continuous-toolbox plugin renders each category as a labelled
      // row. We match by the label text (which carries the emoji prefix).
      const rows = root.querySelectorAll<HTMLElement>(
        ".blocklyToolboxCategory, .blocklyTreeRow",
      );
      rows.forEach((row) => {
        const label = (row.textContent ?? "").trim();
        // label may include extra whitespace; match by startsWith on the
        // known category names.
        const isLocked = [...locked].some((l) => label.startsWith(l));
        if (isLocked) {
          row.style.opacity = "0.32";
          row.style.filter = "grayscale(1)";
          row.style.pointerEvents = "none";
          row.setAttribute("data-locked", "true");
          row.setAttribute("title", "Unlock this by reaching a later step 🔒");
        } else {
          row.style.opacity = "";
          row.style.filter = "";
          row.style.pointerEvents = "";
          row.removeAttribute("data-locked");
          row.removeAttribute("title");
        }
      });
    };
    // Apply now + after a tick (Blockly may still be laying out the rail).
    apply();
    const t = window.setTimeout(apply, 120);
    return () => window.clearTimeout(t);
  }, [projectId, currentTaskId, completedTaskIds]);

  /* ── Reset the canvas view on every task change ───────────────────────
   *  The program should always START in the same place, top-left, when a
   *  step opens, instead of wherever the previous step left the scroll
   *  (which is why the green-flag block kept appearing off on the right).
   *  VIEW-ONLY: we scroll so the top-most block sits at a fixed top-left
   *  offset, WITHOUT rearranging the kid's blocks (no cleanUp). Their own
   *  layout is preserved exactly. */
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const reset = () => placeTopBlock(ws);
    // Let Blockly finish loading/laying out the task's blocks first.
    const t = window.setTimeout(reset, 60);
    return () => window.clearTimeout(t);
  }, [currentTaskId]);

  /* ── Stage state reset on step change ─────────────────────────────────────
   *  stage.reset() otherwise only runs on Run/Reset, so ENTERING a new step
   *  left the PREVIOUS puzzle's stage state on screen, stale "Safe 4/1"
   *  counters and even its "you won" overlay, until the kid pressed Run.
   *  Zero the stage's own position/score/win state on every step change so a
   *  fresh puzzle always opens clean. */
  useEffect(() => {
    activeStageRef()?.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTaskId]);

  /* ── Per-task workspace load ───────────────────────────────────────────
   *  perTaskRetain (teach lessons): entering a step loads THAT step's own
   *  canvas, its saved blocks → its debug starter (until solved) → the seed
   *  green-flag hat, and never a blank canvas. Each step keeps its own work,
   *  and `blocks` (mirrored to the server) always reflects the current step,
   *  so the teacher's per-level review (blocks_by_task) stays clean.
   *  Legacy (Robo etc.): the original behaviour, load a `starterBlocks`
   *  debug program on arrival until solved; a no-op for tasks without one. */
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const isDone = !!(currentTaskId && completedTaskIds?.includes(currentTaskId));

    if (perTaskRetain) {
      if (!currentTaskId) return;
      // Read the saved map FRESH (not via a hook dep) so this effect doesn't
      // re-fire, and reload the canvas, on every keystroke-save.
      const st = useStore.getState().projects[projectId]?.appLabProjects?.[projectId];
      const map = st?.blocksByTask;
      // THIS step's own saved work ONLY. Never fall back to the shared `blocks`
      // blob, it mirrors whatever step was last touched, so using it here leaks
      // one puzzle's program into another (blocks "retained" across puzzles).
      const savedForTask = map?.[currentTaskId];
      // A debug step ALWAYS shows its broken program until solved (a clean slate
      // to fix; Reset also restores it). Otherwise: retain THIS step's own saved
      // work, else open on THIS step's own starter/seed, never another step's.
      // A Teach-the-Machine block step with nothing saved yet starts from the
      // child's own plan, carrying the blocks they built on an earlier step
      // (played audit M-05: rule one used to vanish at "Build your SECOND rule").
      const seedCfg = stageType === "world" ? (stageConfig as { seed?: { carry?: string; add?: string } } | undefined)?.seed : undefined;
      const worldStart = seedCfg && !savedForTask
        ? worldSeed({ carried: seedCfg.carry ? (map?.[seedCfg.carry] as WorkspaceJson | undefined) : null, add: seedCfg.add, plan: savedDoodlePlan() })
        : undefined;
      // a yard step can open on the program the child built on an earlier step (Lesson 6's count-again: their count-it)
      const yardCarry = stageType === "yard" ? (stageConfig as { carry?: string } | undefined)?.carry : undefined;
      const yardStart = yardCarry && !savedForTask ? (map?.[yardCarry] as object | undefined) : undefined;
      const restore =
        starterBlocks && !isDone && stageType !== "yard"
          ? starterBlocks
          : (savedForTask ?? yardStart ?? worldStart ?? starterBlocks ?? SEED_BY_PROJECT[projectId]);
      const t = window.setTimeout(() => {
        try {
          // Mark the canvas as now belonging to THIS step BEFORE we swap it, so
          // the clear/load's own change events (and every edit after) stamp
          // blocksByTask under this step, not the one we just left.
          loadedTaskRef.current = currentTaskId;
          ws.clear();
          if (restore) Blockly.serialization.workspaces.load(restore as object, ws);
          ensureHat(ws, hatFor(toolboxName));
          // Blockly has to paint the block before we can measure its width,
          // and the panel may have just mounted (a tab switch remounts it, and
          // the step-change view reset below has already run against a null
          // workspace by then — that is how the wide Teach-the-Machine hat kept
          // opening underneath the toolbar).
          requestAnimationFrame(() => placeTopBlock(ws));
        } catch (e) {
          console.warn("[applab] per-task load failed:", e);
        }
      }, 40);
      return () => window.clearTimeout(t);
    }

    // Legacy: debug-starter only.
    if (!starterBlocks || isDone) return;
    const t = window.setTimeout(() => {
      try {
        ws.clear();
        Blockly.serialization.workspaces.load(starterBlocks as object, ws);
      } catch (e) {
        console.warn("[applab] failed to load task starter program:", e);
      }
    }, 40);
    return () => window.clearTimeout(t);
  }, [currentTaskId, starterBlocks, completedTaskIds, perTaskRetain, projectId, toolboxName, stageType, stageConfig]);

  /* ── Pet picker (first-open of magic-pet) ─────────────────────────────── */
  function pickPet(petSrc: string) {
    setAppLabPet(projectId, petSrc);
  }

  return (
    <div
      // applab-merged-toolbox: CSS hook in index.css hides Blockly's HTML
      // toolbox column inside this scope, since the categories are rendered
      // in the left sidebar (AppLabSidebarToolbox) instead. The flyout is
      // unaffected, Blockly renders it as a child of the workspace SVG,
      // not the toolbox HTML.
      // applab-tap-mode: a gated CSS scope (index.css) that hides any Blockly
      // toolbox/flyout for the Level-1 tap surface. Additive — only applied
      // when authoring==="tap"; every other project keeps the drag flyout.
      className={`h-full w-full flex flex-col applab-merged-toolbox${tapMode ? " applab-tap-mode" : ""}`}
      style={{ background: "var(--ctp-base)" }}
    >
      {/* Body: Blockly editor (left) + draggable divider + Stage (right).
       *  The top toolbar strip is gone, Play / Reset / Share now float
       *  inside the dark code canvas at top-left (mockup-style), so
       *  vertical space goes to the actual workspace.
       *
       *  CRITICAL: `overflow: hidden` on BOTH columns. Without it, the
       *  Blockly SVG renders its vertical scrollbar at the *visible* right
       *  edge of the SVG, which can sit a few px past the column boundary
       *  if the SVG hasn't redrawn for the new width yet, visibly leaking
       *  a thick grey vertical bar into the stage area. Clipping each
       *  column to its own box hides any overflow before it ever paints. */}
      <div className="flex min-h-0" style={{ flex: 1, minHeight: 0 }}>
        {/* The Blockly column. Buttons sit over it as absolutely-positioned
         *  overlays; the canvas itself fills the entire box via `inset: 0`
         *  on the inner container so Blockly measures the full available
         *  area on mount. */}
        <div
          className="relative min-w-0"
          style={{ flex: 1, minHeight: 0, overflow: "hidden", background: "var(--ctp-base)" }}
        >
          <div
            ref={containerRef}
            // CONTINUOUS_TOOLBOX_SCOPE is what makes the continuous-toolbox
            // stylesheet apply — it is registered app-wide (it has to be, the
            // Css latch is one-shot) but every rule is prefixed with this class,
            // so the DOM and the CSS travel together and no other workspace can
            // gain the look.
            className={`absolute ${CONTINUOUS_TOOLBOX_SCOPE}${stageType === "yard" ? " yard-lab" : ""}`}
            // TAP mode reserves the bottom strip for AppLabTapTray so blocks
            // never render underneath it; native mode fills the whole column.
            style={{ top: 0, left: 0, right: 0, bottom: tapMode ? TAP_TRAY_H : 0, background: "var(--ctp-base)" }}
          />

          {/* Level-1 tap-to-connect tray (gated). Big tap buttons for the
           *  current task's palette (auto-connect at the program tail) + Undo
           *  + GO. Only rendered for authoring==="tap"; native drag Blockly is
           *  untouched. */}
          {tapMode && (
            <AppLabTapTray
              workspaceRef={workspaceRef}
              projectId={projectId}
              toolboxName={toolboxName}
              onRun={onRun}
              running={status === "running"}
              height={TAP_TRAY_H}
            />
          )}

          {/* Floating action cluster, Play / Reset / Share. Anchored to the
           *  TOP-RIGHT of the workspace canvas: the seed "when green flag
           *  clicked" hat block always spawns at the top-LEFT, so right-
           *  aligning the buttons keeps them off the block instead of
           *  overlapping it on first load. The wrapper is pointer-events:
           *  none so the kid can still drag blocks underneath; each button
           *  opts back in with pointer-events-auto. */}
          {/* The 🗝️ key lives OUTSIDE the Play/Reset cluster: that cluster is
           *  hidden on TAP lessons (the tray owns the run control), and the key
           *  is not a run control — hiding it there left Robo Junior's six keys
           *  unreachable for a teacher. */}
          <div data-applab-toolbar className="absolute top-3 right-3 z-30 flex items-center pointer-events-none">
            {/* TEACHER KEY (🗝️, facilitators only — never /play students):
                the step's solution as blocks/code + the one-line idea. Steps
                whose solution was never authored (robo-big-day-out, planner)
                still show the key with their teacherNote prose, so no live
                demo LOSES a key it has today; migrating a lesson swaps that
                prose for the structured card. `create` steps are excluded
                upstream in ProjectWorkspacePage — nothing to be right about. */}
            {(teacherSolutionBlocks || teacherSolution || teacherNote) && teacherKeyAllowed && (
              <div className="pointer-events-auto relative">
                <button
                  onClick={() => setShowTeacherKey((v) => !v)}
                  aria-label="Teacher key — the intended solution"
                  className="group relative w-11 h-11 rounded-full inline-flex items-center justify-center press-bounce transition-all"
                  style={{
                    fontSize: 19,
                    background: "linear-gradient(135deg, #8b5cf6, #7c3aed)",
                    color: "white",
                    border: "3px solid white",
                    boxShadow: showTeacherKey
                      ? "0 0 0 3px rgba(124,58,237,0.4), 0 6px 18px rgba(124,58,237,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)"
                      : "0 6px 18px rgba(124,58,237,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)",
                  }}
                >
                  <IconKey />
                  <ToolbarTip>Teacher key</ToolbarTip>
                </button>
                {showTeacherKey && (
                  <div className="absolute right-0 top-full mt-2 w-[26rem] max-w-[80vw] rounded-2xl p-3 text-left z-30 overflow-y-auto" style={{ background: "var(--ctp-base)", border: "1px solid color-mix(in srgb, var(--ctp-mauve) 40%, transparent)", boxShadow: "0 16px 36px rgba(0,0,0,0.18)", maxHeight: "min(70vh, 560px)" }}>
                    <div className="text-[13px] font-extrabold mb-2" style={{ color: "var(--ctp-mauve)" }}>Teacher key</div>
                    {/* Two sections only — the solution (shown, not described)
                        and the one-line idea. Quiz answers do NOT live here:
                        a check step's answers belong on the teaching screen
                        where the questions are (LabConceptsPanel). */}
                    <TeacherKeyCard
                      solutionBlocks={teacherSolutionBlocks}
                      solutionCode={teacherSolution}
                      teaches={teacherKey?.teaches}
                    />
                    {/* Prose fallback for lessons not yet migrated to the
                        structured key — exactly the old rendering. */}
                    {!teacherKey && teacherNote && (
                      <div className={teacherSolutionBlocks || teacherSolution ? "mt-2 pt-2" : ""} style={teacherSolutionBlocks || teacherSolution ? { borderTop: "1px solid #efe9fb" } : undefined}>
                        <div className="text-[11px] font-extrabold mb-1" style={{ color: "#8a7aa8" }}>Why / watch for</div>
                        <p className="text-[12.5px] leading-snug whitespace-pre-wrap" style={{ color: "#6b5f85", margin: 0 }}>{teacherNote}</p>
                      </div>
                    )}
                    <div className="flex items-center justify-end mt-2">
                      <button onClick={() => setShowTeacherKey(false)} className="text-[12px] font-extrabold" style={{ color: "var(--ctp-overlay1)" }}>Got it</button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          <div
            /* TAP lessons run from the tray's single green GO button, so the
             *  floating Play/Reset/Share cluster is hidden to avoid a second,
             *  differently-named run control (two run buttons confused kids). */
            data-applab-toolbar
            className={`absolute top-3 z-20 flex items-center gap-3 pointer-events-none${tapMode ? " hidden" : ""}`}
            style={{ right: teacherKeyAllowed && (teacherSolutionBlocks || teacherSolution || teacherNote) ? 60 : 12 }}
          >
            {/* Play / Reset / Hint, all icon-only, name shown on hover. */}
            <button
              onClick={status === "running" ? onStop : onRun}
              disabled={showPetPicker}
              aria-label={status === "running" ? "Stop" : "Play"}
              className="group pointer-events-auto relative w-11 h-11 rounded-full inline-flex items-center justify-center transition-all press-bounce disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                fontSize: 19,
                background: status === "running"
                  ? "linear-gradient(135deg, #FF3344, #E03060)"
                  : "linear-gradient(135deg, #00C853, #2EBC4F)",
                color: "white",
                border: "3px solid white",
                boxShadow: status === "running"
                  ? "0 6px 18px rgba(255,51,68,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)"
                  : "0 6px 18px rgba(0,200,83,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)",
              }}
            >
              <span aria-hidden>{status === "running" ? "⏹" : "▶️"}</span>
              <ToolbarTip>{status === "running" ? "Stop" : "Play"}</ToolbarTip>
            </button>
            <button
              onClick={onReset}
              disabled={showPetPicker || status === "running"}
              aria-label="Reset"
              className="group pointer-events-auto relative w-11 h-11 rounded-full inline-flex items-center justify-center text-[18px] press-bounce transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: "rgba(255,255,255,0.12)",
                color: "white",
                border: "2px solid rgba(255,255,255,0.25)",
                backdropFilter: "blur(4px)",
                WebkitBackdropFilter: "blur(4px)",
              }}
            >
              <span aria-hidden>↺</span>
              <ToolbarTip>Reset</ToolbarTip>
            </button>
            {hints && hints.length > 0 && (
              <div className="pointer-events-auto relative">
                <button
                  onClick={() => { setHintOpen((o) => !o); if (hintRevealed === 0) setHintRevealed(1); }}
                  aria-label="Need help?"
                  className="group relative w-11 h-11 rounded-full inline-flex items-center justify-center text-[18px] press-bounce transition-all"
                  style={{ background: "rgba(251,191,36,0.15)", color: "#fcd34d", border: "1px solid rgba(251,191,36,0.30)" }}
                >
                  <span aria-hidden>💡</span>
                  {hintRevealed < hints.length && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold inline-flex items-center justify-center" style={{ background: "#d97706", color: "#fff", border: "1.5px solid #1e1e2e" }}>{hints.length - hintRevealed}</span>
                  )}
                  <ToolbarTip>Need help?</ToolbarTip>
                </button>
                {hintOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl p-3 text-left z-30" style={{ background: "#fff", border: "1px solid #f0d9a8", boxShadow: "0 16px 36px rgba(180,120,20,0.22)" }}>
                    <div className="text-[13px] font-extrabold mb-1.5" style={{ color: "#b45309" }}>💡 Hint {Math.max(1, hintRevealed)} of {hints.length}</div>
                    <p className="text-[13px] leading-snug" style={{ color: "#5a4a2a" }}>{hints[Math.max(0, hintRevealed - 1)]}</p>
                    <div className="flex items-center justify-between mt-3">
                      <button onClick={() => setHintOpen(false)} className="text-[12px] font-extrabold" style={{ color: "#a4856a" }}>Got it</button>
                      {hintRevealed < hints.length && (
                        <button onClick={() => setHintRevealed((r) => r + 1)} className="px-3.5 py-1.5 rounded-[10px] text-[12px] font-extrabold press-bounce" style={{ background: "#f59e0b", color: "#fff", boxShadow: "0 3px 0 #d97706" }}>Next hint →</button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            {/* [share-ui] Share button hidden, the /u/<handle>/a/<projectId>
                share flow isn't built yet. To restore: un-comment this
                block. The supporting state (shareFlash, handle lookup) and
                the AppPlayerPage route are left intact. */}
            {/*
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
                    setShareFlash("Copy failed, long-press to copy manually");
                    setTimeout(() => setShareFlash(null), 2400);
                  },
                );
              }}
              disabled={showPetPicker}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-extrabold transition-all press-bounce disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: "linear-gradient(135deg, #cba6f7 0%, #f5c2e7 100%)",
                color: "var(--ctp-crust)",
                border: "2px solid white",
                boxShadow: "0 3px 10px rgba(203,166,247,0.45), inset 0 -2px 0 rgba(0,0,0,0.12)",
              }}
              title="Copy a share link so friends can play your game"
            >
              🔗 Share
            </button>
            */}
          </div>

          {/* Flash toast, share-link feedback OR error message. Bottom-
           *  center of the canvas so it never collides with the action
           *  cluster (now top-right). Slides in, auto-dismisses. */}
          {/* the Sorting Yard: a ring around the block the hint names (on the canvas or in the palette) */}
          {stageType === "yard" && pointBox ? (
            <div data-testid="yard-point" aria-hidden className="absolute z-20 pointer-events-none yard-point-ring"
              style={{ left: pointBox.x - 6, top: pointBox.y - 6, width: pointBox.w + 12, height: pointBox.h + 12, borderRadius: 14, border: "4px solid #FF9F43", boxShadow: "0 0 0 3px rgba(255,159,67,.35)" }} />
          ) : null}
          {(shareFlash || ((status === "error" || status === "notyet") && errorMsg) || (stageType === "yard" && yardWin && status === "idle")) && (
            <div
              // the Sorting Yard's pill is THE one hint (a 6-8 year old reads it): bigger, and it wraps. Every other
              // lesson keeps the 12px one-line pill.
              data-testid={stageType === "yard" ? "yard-pill" : undefined}
              data-yard-win={stageType === "yard" && yardWin && status === "idle" ? "1" : undefined}
              className={stageType === "yard"
                ? "absolute bottom-3 z-20 px-5 py-2 rounded-3xl text-[17px] leading-snug text-center font-extrabold pointer-events-none animate-fade-in line-clamp-2"
                : "absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-full text-[12px] font-bold max-w-[80%] truncate pointer-events-none animate-fade-in"}
              style={{
                // yard: centred on the canvas area (right of the palette), never wider than it
                ...(stageType === "yard" ? { left: palW + 8, right: 8, margin: "0 auto", width: "fit-content", maxWidth: `calc(100% - ${palW + 16}px)` } : {}),
                background: status === "error"
                  ? "linear-gradient(135deg, #E71D36, #FF6680)"
                  : status === "notyet"
                  ? "linear-gradient(135deg, #FF9F43, #FFC048)"
                  : "linear-gradient(135deg, var(--ctp-mauve), var(--snap-pink))",
                color: status === "notyet" ? "#5a3d00" : "white",
                boxShadow: "0 8px 18px rgba(0,0,0,0.4)",
              }}
            >
              {shareFlash ?? (stageType === "yard" && yardWin && status === "idle" ? yardWin : errorMsg)}
            </div>
          )}
          {/* Workshop pre-Play modal, "you need a prompt for these parts
           *  before Play". Centered over the canvas, kid-friendly tone,
           *  one-click dismiss. */}
          {missingPaintSlots && (
            <MissingPromptsModal
              missing={missingPaintSlots}
              onClose={() => setMissingPaintSlots(null)}
              kit={(stageConfig as { theme?: string } | undefined)?.theme === "kit"}
            />
          )}
          {outOfTries && (
            <OutOfTriesModal
              cap={outOfTries.cap}
              isAi={outOfTries.isAi}
              onClose={() => setOutOfTries(null)}
            />
          )}
        </div>
        {/* When embedded mode is on, the stage lives in SproutSidebar, skip
         *  the resize handle + stage column here entirely so the Blockly
         *  editor stretches to fill the freed space. */}
        {!embeddedStage && <><ResizeHandle
          direction="vertical"
          value={stageWidth}
          onResize={setStageWidth}
          minPx={260}
          maxPx={820}
        />
        <div
          className="shrink-0 flex flex-col relative"
          style={{
            width: stageWidth,
            minHeight: 0,
            overflow: "hidden",
            // Subtle inner gradient so the stage feels its own zone, not a
            // grey flat slab. Mantle base + a hint of mauve up top to echo
            // the platform's identity.
            background:
              "linear-gradient(180deg, rgba(203,166,247,0.06) 0%, var(--ctp-mantle) 26%, var(--ctp-mantle) 100%)",
          }}
        >
          {/* Decorative left edge, a soft gradient bar instead of a plain
           *  1px border. Reads as "the stage is a special zone." */}
          <div
            aria-hidden
            className="absolute top-0 bottom-0"
            style={{
              left: 0,
              width: 3,
              background:
                "linear-gradient(180deg, #cba6f7 0%, #f5c2e7 50%, #fab387 100%)",
              opacity: 0.7,
              pointerEvents: "none",
            }}
          />
          {/* WOW header, gradient pill with arcade vibe, not a flat caption. */}
          <div
            className="shrink-0 px-3 py-2 flex items-center justify-between"
            style={{ borderBottom: "1px solid var(--ctp-surface0)" }}
          >
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider"
              style={{
                background:
                  "linear-gradient(135deg, #cba6f7 0%, #f5c2e7 60%, #fab387 100%)",
                color: "var(--ctp-crust)",
                boxShadow: "0 2px 8px rgba(203,166,247,0.35), inset 0 -2px 0 rgba(0,0,0,0.12)",
                letterSpacing: 1,
              }}
            >
              🎮 Stage
            </div>
            <span
              className="text-[10px] uppercase tracking-wider font-bold"
              style={{ color: "var(--ctp-overlay0)" }}
            >
              {status === "running" ? "● LIVE" : "READY"}
            </span>
          </div>
          <div className="flex-1 min-h-0 px-2 pb-2">
            {/* Inner stage frame, rounded chrome + soft gradient border so
             *  the live area pops like a real arcade screen. */}
            <div
              className="h-full w-full rounded-2xl overflow-hidden relative"
              style={{
                background: "var(--ctp-base)",
                boxShadow:
                  "0 0 0 2px rgba(203,166,247,0.35), 0 12px 28px rgba(17,17,27,0.55), inset 0 0 0 1px rgba(245,194,231,0.18)",
              }}
            >
              {showPetPicker ? (
                <PetPicker onPick={pickPet} />
              ) : stageType === "workshop" ? (
                <WorkshopStage
                  ref={mazeStageRef}
                  config={(stageConfig ?? {}) as WorkshopConfig}
                  projectId={projectId}
                />
              ) : stageType === "shootout" ? (
                <ShootoutStage
                  ref={mazeStageRef}
                  // Same striker personalization as SproutSidebar (one shared helper),
                  // so parity can't depend on which render path a project uses.
                  config={resolveStrikerConfig((stageConfig ?? { winMode: "tally", goalTarget: 3 }) as ShootoutConfig, project?.characterSheet)}
                />
              ) : stageType === "archery" ? (
                <ArcheryStage
                  ref={mazeStageRef}
                  config={(stageConfig ?? {}) as ArcheryConfig}
                />
              ) : stageType === "world" ? (
                <WorldStage
                  ref={mazeStageRef}
                  config={(stageConfig ?? { mode: "check", classes: [{ id: "circle", label: "Circle", emoji: "⭕" }, { id: "triangle", label: "Triangle", emoji: "🔺" }] }) as WorldConfig}
                  projectId={projectId}
                  taskId={project?.currentTaskId ?? ""}
                  running={status === "running"}
                />
              ) : stageType === "maze" ? (
                <MazeStage
                  ref={mazeStageRef}
                  config={(stageConfig ?? {
                    gridSize: { cols: 4, rows: 4 },
                    startPos: { x: 0, y: 3 },
                    targetPos: { x: 0, y: 0 },
                    obstacles: [],
                  }) as MazeConfig}
                />
              ) : stageType === "sink" ? (
                <SinkStage
                  ref={mazeStageRef}
                  config={(stageConfig ?? { length: 6, drips: [3] }) as SinkConfig}
                  onToyTap={onCharacterTap}
                />
              ) : (
                <StagePreview ref={spriteStageRef} petUrl={petUrl} onCharacterTap={onCharacterTap} />
              )}
            </div>
          </div>
        </div></>}
      </div>

      {/* Hover hint over Blockly's bin. Position is captured from the
       *  trashcan's bounding rect on mouseenter so the bubble follows
       *  Blockly's anchor (bottom-right by default). Fixed-positioned so
       *  flex layouts above don't clip it. */}
      {trashHover && (
        <div
          className="fixed z-[100] px-3 py-1.5 rounded-full text-[12px] font-bold pointer-events-none animate-fade-in"
          style={{
            left: trashHover.x,
            top: trashHover.y - 10,
            transform: "translate(-50%, -100%)",
            background: "linear-gradient(135deg, var(--ctp-mauve), var(--snap-pink))",
            color: "var(--ctp-crust)",
            boxShadow: "0 8px 18px rgba(0,0,0,0.45), 0 0 16px rgba(203,166,247,0.4)",
          }}
        >
          🗑 Drag a block here to delete
        </div>
      )}
    </div>
  );
}

/**
 * Initial pet-picker overlay shown the first time AppLabPanel mounts for a
 * project that hasn't picked a pet yet. 4 big cards + a tiny "✨ Make my own"
 * link that opens the existing Image wizard for adventurous older kids.
 *
 * (The "Make my own" path is wired in Phase 2, for now it shows a hint.)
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

/** Friendly pre-Play modal for the rocket-paint step. Lists the slots that
 *  still need a prompt. Single CTA closes; the kid then fills the empty
 *  blocks and taps Play again. */
/** Shown when a kid hits the per-step try cap (AI: 3, non-AI: 5). Friendly,
 *  kid-readable, points them to their teacher. For the demo this is a soft
 *  dead-end, the unlock is a teacher project-reset. */
function OutOfTriesModal({
  cap,
  isAi,
  onClose,
}: {
  cap: number;
  isAi: boolean;
  onClose: () => void;
}) {
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(17,17,27,0.55)", backdropFilter: "blur(2px)" }}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="rounded-2xl p-6 max-w-[420px] w-full text-center animate-fab-pop"
        style={{
          background: "var(--ctp-base)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="text-[40px] mb-2" aria-hidden>{isAi ? "🎨" : "🚀"}</div>
        <h2 className="text-[18px] font-extrabold mb-2" style={{ color: "var(--ctp-text)" }}>
          That's all your tries for now!
        </h2>
        <p className="text-[13px] mb-5 leading-snug" style={{ color: "var(--ctp-subtext0)" }}>
          {isAi
            ? `You've used all ${cap} of your paint tries for this step. Keep your favorite rocket, or ask your teacher to unlock more! 💛`
            : `You've used all ${cap} of your tries for this level. Ask your teacher to help you out! 💛`}
        </p>
        <button
          onClick={onClose}
          className="w-full px-4 py-2.5 rounded-full font-extrabold text-[14px] press-bounce"
          style={{
            background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
            color: "#11111b",
            boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
          }}
        >
          Okay!
        </button>
      </div>
    </div>
  );
}

function MissingPromptsModal({
  missing,
  onClose,
  kit = false,
}: {
  missing: string[];
  onClose: () => void;
  kit?: boolean;
}) {
  // The kit designer reuses the rocket's nose/body/fins slot IDs internally,
  // but the child only ever sees colours/pattern/badge — so surface THOSE, not
  // "Fins", when the missing-prompt modal fires on the kit step.
  const labels: Record<string, { icon: string; name: string }> = kit
    ? {
        nose: { icon: "🎨", name: "Colours" },
        body: { icon: "✨", name: "Pattern" },
        fins: { icon: "⭐", name: "Badge" },
      }
    : {
        rocket: { icon: "🚀", name: "Rocket" },
        nose:   { icon: "🔺", name: "Nose" },
        body:   { icon: "🚀", name: "Body" },
        fins:   { icon: "🪽", name: "Fins" },
        window: { icon: "👀", name: "Window" },
        decal:  { icon: "⭐", name: "Decal" },
      };
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(17,17,27,0.55)", backdropFilter: "blur(2px)" }}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="rounded-2xl p-6 max-w-[420px] w-full animate-fab-pop"
        style={{
          background: "var(--ctp-base)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="text-[10px] font-extrabold uppercase tracking-[0.18em] mb-2"
          style={{ color: "var(--snap-pink)" }}
        >
          Almost!
        </div>
        <h2 className="text-[18px] font-extrabold mb-2" style={{ color: "var(--ctp-text)" }}>
          Tell AI what to paint
        </h2>
        <p className="text-[13px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
          Type a prompt for {missing.length === 1 ? "this part" : "each part"} before you tap Play:
        </p>
        <div className="space-y-1.5 mb-5">
          {missing.map((slot) => {
            const m = labels[slot] ?? { icon: "✨", name: slot };
            return (
              <div
                key={slot}
                className="flex items-center gap-2 px-3 py-2 rounded-lg"
                style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
              >
                <span className="text-[18px]" aria-hidden>{m.icon}</span>
                <span className="text-[14px] font-bold" style={{ color: "var(--ctp-text)" }}>
                  {m.name}
                </span>
                <span className="ml-auto text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>
                  needs a prompt
                </span>
              </div>
            );
          })}
        </div>
        <button
          onClick={onClose}
          className="w-full px-4 py-2.5 rounded-full font-extrabold text-[14px] press-bounce"
          style={{
            background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
            color: "#11111b",
            boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
          }}
        >
          Got it ✨
        </button>
      </div>
    </div>
  );
}

/** Walk every workshop_paint_part block in the workspace and check which
 *  required slots are either (a) missing a block or (b) have a block with
 *  an empty PROMPT input. Used pre-Play to block the run with a clear
 *  message about which parts still need a prompt. */
function findMissingPaintSlots(
  ws: Blockly.WorkspaceSvg,
  requiredSlots: string[],
): string[] {
  const have = new Set<string>();
  for (const blk of ws.getAllBlocks(false)) {
    // the football kit uses workshop_paint_kit; check both the rocket + kit block.
    if ((blk.type !== "workshop_paint_part" && blk.type !== "workshop_paint_kit") || blk.isInsertionMarker()) continue;
    const slot = String(blk.getFieldValue("SLOT") ?? "");
    if (!slot) continue;
    // PROMPT is a value input, read the connected text block, OR a shadow
    // text block (the default seed), and trim. Empty / whitespace-only
    // counts as missing.
    const target = blk.getInput("PROMPT")?.connection?.targetBlock();
    const rawText =
      target?.getFieldValue?.("TEXT") ??
      target?.getFieldValue?.("VALUE") ??
      "";
    if (String(rawText).trim().length > 0) have.add(slot);
  }
  return requiredSlots.filter((s) => !have.has(s));
}
