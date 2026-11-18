import { currentlyComplete, registerLessonRevisions } from "@/lib/taskRevision";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { isCheckCleared, onQuizAnswer } from "@/lib/quizProgress";
import { lazyRetry } from "@/lib/lazyRetry";
import { errorLine } from "@/lib/teacherTrace";
import { LevelCompleteSplash } from "@/components/workspace/LevelCompleteSplash";
import { ChapterCompleteSplash } from "@/components/workspace/ChapterCompleteSplash";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "@/store";
import { takePendingFlush } from "@/lib/wipeGuard";
import { setRunOutput } from "@/lib/reportContext";
import { FilesPanel } from "@/components/workspace/FilesPanel";
import { EditorTabs, EditorTab, PSEUDO_TAB } from "@/components/workspace/EditorTabs";
import { ConsolePanel, ConsoleEntry } from "@/components/workspace/ConsolePanel";
import { LessonSidebar, LessonProject, LessonTask } from "@/components/workspace/LessonSidebar";
import { SproutSidebar } from "@/components/workspace/SproutSidebar";
import { ShellSidebar } from "@/components/workspace/ShellSidebar";
import { CodeLabSidebar } from "@/components/workspace/CodeLabSidebar";
import { PhonePreview, type PhonePreviewHandle, type PreviewMsg, type ReloadInfo } from "@/components/workspace/PhonePreview";
import { assembleDoc, fillPreviewPlaceholders, previewDefaults, type WebFile } from "@/lib/webPreview";
import { probeWebApp } from "@/lib/webBehaviour";
import { downloadWebApp } from "@/lib/webDownload";
import { parseValidatorRule } from "@/lib/validatorOps";
import { helpForClause } from "@/lib/blockly/webClauseHelp";
import type { MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import type { PizzaConfig } from "@/lib/blockly/stages/PizzaStage";
import type { CandyConfig } from "@/lib/blockly/stages/CandyStage";
import type { TowerStageConfig } from "@/lib/blockly/stages/TowerStage";
import type { ProbabilityConfig } from "@/lib/blockly/stages/ProbabilityStage";
import type { LinearConfig } from "@/lib/blockly/stages/LinearStage";
import type { BridgeConfig } from "@/lib/blockly/stages/BridgeStage";
import type { CoordConfig } from "@/lib/blockly/stages/CoordStage";
import { TrainerStage, resolveTrainerConfig, packPixels, type TrainerConfig } from "@/lib/blockly/stages/TrainerStage";
import { DoodleStage } from "@/lib/blockly/stages/DoodleStage";
import { HatchStage } from "@/lib/blockly/stages/HatchStage";
import { BuddyStage } from "@/lib/blockly/stages/BuddyStage";
import { devPreviewOpensForStudent } from "@/lib/buddy/boards";
import type { DoodleConfig } from "@/data/projects/schema";
import { emptyLedger, type DoodleLedger } from "@/lib/doodle/types";
import { isDoodleProject, toastCornerFor } from "@/lib/doodleWorld";
import { seededL2Ledger, seededL7Plan } from "@/lib/doodle/devSeed";
import { ProjectIntroOverlay } from "@/components/workspace/ProjectIntroOverlay";
import { LessonMilestones } from "@/components/workspace/LessonMilestones";
import { RoboOnboardingOverlay } from "@/components/workspace/RoboOnboardingOverlay";
import { getOnboarding } from "@/data/projects/onboarding";
import { QuizModal } from "@/components/workspace/QuizModal";
import { ChatPanel } from "@/components/workspace/ChatPanel";
// (AppLabSidebarToolbox kept in repo for reference; not used now that
// continuous-toolbox renders the category rail + palette natively.)
// NotesPanel intentionally un-mounted (P0.2): Notes was dropped from the bottom
// panel (Console · Problems · Tips); the component stays for later relocation.
import { WhiteboardPanel } from "@/components/workspace/WhiteboardPanel";
import { LabConceptsPanel, LabConceptsContent } from "@/components/workspace/LabConceptsPanel";
import { usesStandardSizes } from "@/lib/standardSizes";
import { QuizLookContext } from "@/components/concepts/quizLook";
import { LabBoardNavContext, type LabBoardNav } from "@/components/workspace/LabBoardChrome";
import { ConceptDetail } from "@/components/concepts/ConceptDetail";
import { categoryMeta, completedTaskIdSet, conceptProgress, getConcept } from "@/lib/concepts";
import { deriveQuizAnswers } from "@/lib/teacherKey";
import { ResizeHandle } from "@/components/shared/ResizeHandle";
import { GenerateImageModal } from "@/components/tools/GenerateImageModal";
import { ArtCheckCard } from "@/components/workspace/ArtCheckCard";
import { artCard, artStepComplete, preferredAssetId, type ArtAssetRef, type ArtTask, type FailedGen } from "@/lib/artReview";
import { runImageGeneration } from "@/lib/imageGeneration";
import type { LibraryAsset } from "@/lib/api";
import { CharacterSheetModal } from "@/components/tools/CharacterSheetModal";

/** Fill {key} placeholders from a Character Sheet — ONLY known sheet keys are
 *  substituted, so Python f-string braces like f'panel{i}.png' are never touched. */
function fillTemplate(tmpl: string, sheet: Record<string, string>): string {
  let out = tmpl;
  for (const [k, v] of Object.entries(sheet)) {
    if (v) out = out.split(`{${k}}`).join(v);
  }
  return out;
}

/* ── AI Studio Module 7: the child raises ONE Blip, across nine lessons ─────
 * Every lesson is its own projectId and both slots the bench depends on are
 * per-project, so the name and the cards have to be gathered across the whole
 * module on every read — and gathered from the SERVER, not just this device's
 * store. lib/blipCarry.ts holds that logic and the reasoning behind it; this
 * page is one of its three readers (SproutSidebar and the bench are the
 * others), and they must resolve identically.
 */
/** Only the cards labelled with a class THIS bench actually has.
 *
 *  The buckets draw `examples.filter((e) => e.classId === c.id)`
 *  (TrainerStage.tsx:868) and `classify` only ever answers from `classOrder`
 *  (engine.ts:174-183) - so an example wearing a class the bench does not
 *  list would be invisible on screen and still able to win the k=1 nearest-
 *  neighbour vote, which then falls through to whichever class is listed
 *  first, for a reason no child can see. L1's buckets are stars and hearts;
 *  L2-L5's are rockets, robots and donuts, so pooling the module without this
 *  filter would put a child's star into a rocket bench. */
function blipCardsForBench(
  saved: { classId: string; b64: string }[] | undefined,
  config: TrainerConfig | undefined,
): { classId: string; b64: string }[] | undefined {
  if (!saved?.length) return saved;
  const ids = new Set((config?.classes ?? []).map((c) => c.id));
  return saved.filter((d) => ids.has(d.classId));
}
import { GenerateVideoModal } from "@/components/tools/GenerateVideoModal";
import { NewCodeFileModal } from "@/components/tools/NewCodeFileModal";
import { UploadModal } from "@/components/tools/UploadModal";
import { getPyodide, isPyodideReady, runPython, gradeSolution, uint8ToBase64, uint8ToDataUrl, tracebackLine } from "@/lib/pyodide";
import { sheetCheck, errorHint, type PyRun, type SheetGoal } from "@/components/workspace/PySheet";
import { getCassette } from "@/lib/agent/cassettes";
import { devCassette } from "@/lib/agent/devFixtures";
import { PREDICT_FIRST, agentGate, aiFailureLine, boardAnswers, brokenKey, cardForRun, hashText, isBrokenRun, isQuizMasterLesson, labFor, RULES_FILE, milestoneKey, precheckFor, questionSource, runBlock, stepsLeftToShip, type AgentPanelKind, type AgentRunRecord } from "@/lib/agent/quizMasterLab";
import { QmBoard, QmOpenCodeContext, QmRunNoteContext } from "@/components/workspace/AgentLabPanel";
import { QuizPreview } from "@/components/workspace/QuizPreview";
import { LastReplies, MistakeLogChip } from "@/components/workspace/MistakeLog";
import { QUIZ_FILE, quizRecord, type ReplySource } from "@/lib/agent/quizPreview";
import { AgentSession } from "@/lib/agent/session";
import { installAgentRuntime, uninstallAgentRuntime } from "@/lib/agent/runtime";
import { shouldPersist } from "@/lib/runOutputs";
import { apiLessonAsk, apiListLibrary, apiPlayListOutputs, apiSaveOutput, apiWhoami } from "@/lib/api";
import { isStudentSession, getStudentInfo } from "@/lib/studentSession";
import { canOpenStep } from "@/lib/stepGate";
import { getQuizAnswer as getStrictQuizAnswer, quizKey as strictQuizKey } from "@/lib/quizProgress";
import { computeBypass } from "@/components/auth/AuthGate";
import { isK2AgeBand } from "@/lib/gradeMode";
import { unlockToll } from "@/lib/unlockToll";
import { isPaidContent, isStudentVisible } from "@/lib/catalog";
import { TeacherKeyFab } from "@/components/workspace/TeacherKeyCard";
import { CelebrateWatcher } from "@/components/templates/CelebrateWatcher";
import projectIndex from "@/data/projects/index.json";
import { HATCH_NAME, resolveBlipCards } from "@/lib/blipCarry";
import { GhostMapModal } from "@/components/workspace/GhostMapModal";

// The two Blockly hosts are their own chunks: every lesson used to download
// Blockly (+ every custom block set) inside this page's chunk, including the
// math lessons that never show a block. Module scope, so the components keep
// their identity across renders.
const AppLabPanel = lazy(() => lazyRetry(() => import("@/components/workspace/AppLabPanel").then((m) => ({ default: m.AppLabPanel }))));
const WebBlockLab = lazy(() => lazyRetry(() => import("@/components/workspace/WebBlockLab").then((m) => ({ default: m.WebBlockLab }))));
const PyBlockLab = lazy(() => lazyRetry(() => import("@/components/workspace/PyBlockLab").then((m) => ({ default: m.PyBlockLab }))));

// The math/game stage boards are code-split for the same reason: a pizza lesson
// no longer ships the tower, coord, probability, linear, … boards it never
// renders (they used to all sit in this page's chunk). Each is a named export,
// hence the default-remap shim; lazyRetry survives a mid-download wifi blip the
// same way the two hosts above do. (TrainerStage stays static for now — its
// helpers are called synchronously in render; it splits in a follow-up.)
const PizzaStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/PizzaStage").then((m) => ({ default: m.PizzaStage }))));
const CandyStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/CandyStage").then((m) => ({ default: m.CandyStage }))));
const TowerStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/TowerStage").then((m) => ({ default: m.TowerStage }))));
const ProbabilityStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/ProbabilityStage").then((m) => ({ default: m.ProbabilityStage }))));
const LinearStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/LinearStage").then((m) => ({ default: m.LinearStage }))));
const BridgeStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/BridgeStage").then((m) => ({ default: m.BridgeStage }))));
const CoordStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/CoordStage").then((m) => ({ default: m.CoordStage }))));

/** Fills the BlockLab tab slot while its chunk downloads (first open per session). */
function BlockLabLoading() {
  return (
    <div className="flex-1 min-h-0 w-full h-full flex items-center justify-center text-sm" style={{ color: "var(--ctp-subtext0)" }}>
      Loading BlockLab…
    </div>
  );
}

/** Only catalog-listed projects are loadable, parked projects keep their
 *  code + JSON in the repo (see data/projects/PARKED.md) but can't be
 *  reached by direct URL. */
const VISIBLE_PROJECT_IDS = new Set(projectIndex as string[]);

/** G7 — durable ⬇ Download for generated PDFs (comic.pdf). Small PDFs persist
 *  their dataUrl in the store (localStorage); PDFs above this cap would blow
 *  the ~5MB localStorage quota, so their bytes stay ONLY in this module-level
 *  session cache (chip works until reload; after a reload the chip falls back
 *  to the saved Output asset's public URL). Keyed `${projectId}/${filename}`. */
const PDF_PERSIST_MAX_CHARS = 2 * 1024 * 1024; // ~2MB of base64 dataUrl
const bigPdfSessionCache = new Map<string, string>();

/** Which branded activity-template a beat-less activity step should show. */
function activityTypeOf(t: LessonTask): "puzzle" | "draw" | "create" {
  const cfg = t.stageConfig as { drawTarget?: unknown; drawFree?: unknown } | undefined;
  if (cfg?.drawFree) return "create";
  if (cfg?.drawTarget) return "draw";
  return "puzzle";
}
/** A beat-less step that's a real activity (has a stage to play) gets the
 *  branded activity template instead of a plain title slide. */
function isActivityStep(t: LessonTask): boolean {
  return !t.theory && !!t.stageType && t.stageType !== "teach" && !!t.stageConfig;
}

export function ProjectWorkspacePage() {
  const { projectId = "" } = useParams<{ projectId: string }>();
  // Kids' Blockly lessons (Tiny L1-L10 + Robo): white bottom rail + rounded
  // Notes/Console drawer. Code/Python projects keep the theme-aware chrome so
  // their dark-mode console text stays readable.
  const tinyDesign = /^tiny-l\d/.test(projectId) || projectId === "robo-big-day-out";
  // DEV-only hooks for the browser playtests (tree-shaken out of prod, like
  // AppLabPanel's __ws): jump to a step, and seed a taught Lesson-2 learner.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const w = window as unknown as { __selectTask?: (id: string) => void; __doodleSeed?: () => void };
    w.__selectTask = (id: string) => useStore.getState().setCurrentTask(projectId, id);
    w.__doodleSeed = () => {
      useStore.getState().doodleApply("doodle-l2-teach-it", () => seededL2Ledger());
      // L8-L10 read the Lesson-7 plan; seed it too, or those steps correctly
      // refuse to run (they no longer invent one).
      useStore.getState().doodleApply("doodle-l7-make-it-do", () => seededL7Plan());
    };
    return () => { delete w.__selectTask; delete w.__doodleSeed; };
  }, [projectId]);
  // Route-level gate for Tiny lessons (mirrors the LandingPage grid + the
  // server's PUT /progress 403 and AI-endpoint checks):
  //   • DEMO student  → never allowed into tiny-* at all.
  //   • PAID student  → only lessons the teacher has UNLOCKED. A locked or
  //     deep-linked lesson falls through to the "unavailable" screen, so the
  //     workspace (and its AI blocks) never renders for a locked lesson.
  const routeStudent = isStudentSession() ? getStudentInfo() : null;
  const routeIsPaid = routeStudent?.type === "paid";
  const projectVisible =
    VISIBLE_PROJECT_IDS.has(projectId) &&
    // Content-safety (P2.1): a student never opens a teacher-preview / draft
    // lesson (e.g. Grade 7-8 Python + real AI spend), by grid OR
    // deep-link. Teachers / sandbox are unaffected (published = student-visible).
    // Module 8 batch 8.1: a dev build may open the simulation preview in a
    // student session (the buddy route is student-only). Compiled out of prod.
    !(isStudentSession() && !isStudentVisible(projectId) && !devPreviewOpensForStudent(projectId)) &&
      // NOTE: there is deliberately NO "a demo student may only open their own
      // room's project" gate here. Its server twin was removed from
      // api/_routes/play.routes.ts for a measured reason: 20.3% of demo progress
      // rows point at a project that is NOT their room's, because a teacher
      // changing the room lesson leaves every earlier row behind. Enforcing the
      // same rule on the CLIENT is worse, not safer — three of the seven visible
      // lessons end on a visit-portfolio finale, /portfolio lists every project
      // that child has opened, and each card deep-links straight back here. The
      // gate turned a child's own finished work into "This project isn't
      // available", at the moment of celebration. Both halves land together,
      // log-only behind PROJECTID_ENFORCE, once the real rate is known.
    // Paid content, paid students. `startsWith("tiny-")` was the whole test, so
    // every paid module added after Tiny was unguarded. BOTH clauses ask the
    // catalog now, through one predicate — an earlier pass fixed only the first
    // and left the teacher-unlock backstop on the prefix, which let a paid child
    // deep-link an un-unlocked doodle or blip lesson (see isPaidContent).
    !(isStudentSession() && isPaidContent(projectId) && !routeIsPaid) &&
    !(
      routeIsPaid &&
      isPaidContent(projectId) &&
      !(routeStudent?.unlocked ?? []).includes(projectId)
    );
  const [lesson, setLesson] = useState<LessonProject | null>(null);
  // Module 8 batch 8.1: while a `preview: "simulation"` lesson is open the
  // store records no completion, win, concept unlock or XP (batch-8.1-design).
  useEffect(() => {
    if (!lesson || lesson.id !== projectId || lesson.preview !== "simulation") return;
    useStore.getState().setSimulationPreview(projectId);
    return () => useStore.getState().setSimulationPreview(null);
  }, [lesson, projectId]);

  // Per-page browser title: the lesson name, so tabs are identifiable (teachers
  // often run several ClassLab tabs at once) and any distilled/reader-mode view
  // shows the lesson instead of the generic "build, code, ship" tagline. Restore
  // the default on unmount.
  useEffect(() => {
    const prev = document.title;
    document.title = lesson?.title ? `${lesson.title} · ClassLab` : "ClassLab";
    return () => { document.title = prev; };
  }, [lesson?.title]);

  const navigate = useNavigate();
  const markProjectComplete = useStore((s) => s.markProjectComplete);
  const saveProject = useStore((s) => s.saveProject);
  const userId = useStore((s) => s.userId);
  const project = useStore((s) => s.projects[projectId]);
  const allProjects = useStore((s) => s.projects);
  // Concept drawer opened from the right-rail "📚 Learn" button — the SAME
  // ConceptDetail panel the top-bar concept chip opens. Lifted to the page so
  // it can float over any tab (the rail is always visible; the chip's own
  // drawer lives inside the LabConcepts panel).
  const [conceptDrawerId, setConceptDrawerId] = useState<string | null>(null);
  const assets = useStore((s) => s.assets);
  const pendingGenerations = useStore((s) => s.pendingGenerations);
  const rightOpen = useStore((s) => s.rightSidebarOpen);
  const leftOpen = useStore((s) => s.leftSidebarOpen);
  // Does this lesson involve FILES at all: code files, seed assets, a typed
  // code step, or a step that opens/makes/uploads a file? Only then is the
  // left Files panel shown (Suneet 2026-09-25: default closed, enabled only
  // where there is a file to open or assets involved).
  const lessonUsesFiles = useMemo(() => {
    if (!lesson) return false;
    if ((lesson.files?.length ?? 0) > 0 || (lesson.seedAssets?.length ?? 0) > 0) return true;
    const fileActions = new Set(["image", "upload", "open-file", "open-editor", "character-sheet", "download-app"]);
    return lesson.tasks.some((t) => (!t.blockCanvas && t.starterCode !== undefined) || fileActions.has(t.cta?.action ?? ""));
  }, [lesson]);
  const toggleSidebar = useStore((s) => s.toggleSidebar);
  const toggleLeftSidebar = useStore((s) => s.toggleLeftSidebar);
  const loadProject = useStore((s) => s.loadProject);
  const loadBlipCarry = useStore((s) => s.loadBlipCarry);
  const ensureProject = useStore((s) => s.ensureProject);
  const setCurrentTask = useStore((s) => s.setCurrentTask);
  const markTaskComplete = useStore((s) => s.markTaskComplete);
  // teacher's live view only: each code step's runs (lib/teacherTrace)
  const noteCodeRun = useStore((s) => s.noteCodeRun);
  // Every completion path records a revised step's revision (store.ts
  // markTaskComplete reads this registry; lib/taskRevision).
  // Synchronous (useMemo, not useEffect): quizKey reads this registry while
  // the child panels RENDER, which is before any parent effect runs.
  useMemo(() => { if (lesson) registerLessonRevisions(projectId, lesson.tasks); }, [lesson, projectId]);
  const unmarkTaskComplete = useStore((s) => s.unmarkTaskComplete);
  // A saved quick-check answer re-renders the workspace, so every completing
  // path below reads the gate fresh (see schema.ts quickCheck).
  const [, setQuizTick] = useState(0);
  useEffect(() => onQuizAnswer(() => setQuizTick((n) => n + 1)), []);
  const markCheckpointSeen = useStore((s) => s.markCheckpointSeen);
  const startTimer = useStore((s) => s.startTimer);
  const stopTimer = useStore((s) => s.stopTimer);
  const setCode = useStore((s) => s.setCode);
  const setAppLabBlocks = useStore((s) => s.setAppLabBlocks);
  const setLastPdf = useStore((s) => s.setLastPdf);
  const putAsset = useStore((s) => s.putAsset);
  const addAssetToProject = useStore((s) => s.addAssetToProject);
  const acceptArt = useStore((s) => s.acceptArt);
  const decideArt = useStore((s) => s.decideArt);
  const finishGeneration = useStore((s) => s.finishGeneration);
  const setPyodideReady = useStore((s) => s.setPyodideReady);
  const putAssets = useStore((s) => s.putAssets);
  const addOutputToProject = useStore((s) => s.addOutputToProject);
  const noteOutputHash = useStore((s) => s.noteOutputHash);
  const forgetOutputHash = useStore((s) => s.forgetOutputHash);
  const unlockConcepts = useStore((s) => s.unlockConcepts);
  const addAiStudioDrawing = useStore((s) => s.addAiStudioDrawing);
  const spendCredits = useStore((s) => s.spendCredits);
  const canAfford = useStore((s) => s.canAfford);

  /** The cards the child has drawn anywhere in the module, over this device's
   *  rows AND the sibling lessons fetched from the server. The Blip's NAME
   *  used to be resolved here too; the bot is called Hatch for everyone now,
   *  so only the drawings still have to travel. */
  const blipCarry = useStore((s) => s.blipCarry);
  const blipDrawings = useMemo(
    () => resolveBlipCards(projectId, project?.aiStudioDrawings, allProjects, blipCarry),
    [projectId, project, allProjects, blipCarry],
  );

  // Default top-tab is the Chatbot, students land in conversation mode, not
  // staring at a CodeMirror buffer.
  const [activeTabId, setActiveTabId] = useState<string>(PSEUDO_TAB.chatbot);
  // For Sprout-tier projects (sidebarMode "stepFocus") the MazeStage is
  // mounted inside SproutSidebar, this ref is shared with AppLabPanel so
  // AppLabRun can still read the stage's handlers at run time.
  const mazeStageRef = useRef<MazeStageRef | null>(null);
  // Shared tap fn, AppLabPanel points this at its run.tap so a stage embedded
  // in the sidebar (e.g. L4 ToyRoomStage toy) can fire taps into the worker.
  const characterTapRef = useRef<((spriteId: string) => void) | null>(null);
  const onCharacterTap = useCallback((spriteId: string) => characterTapRef.current?.(spriteId), []);
  // Which code files are currently open as tabs. Closed by default, student
  // opens a file by clicking it in the left Files panel (or via the lesson
  // sidebar's "Open …" CTA).
  const [openTabIds, setOpenTabIds] = useState<string[]>([]);
  const [consoleEntries, setOutput] = useState<ConsoleEntry[]>([]);
  // Mirror what the program printed into the report buffer, so Report-a-problem
  // can say what HAPPENED and not only that the step was unsolved. One effect
  // rather than a prop threaded through the tab strip, matching how the same
  // module already collects console errors and the open beat. setRunOutput
  // sanitises and caps — an image/pdf entry's base64 dataUrl never goes with it.
  useEffect(() => { setRunOutput(consoleEntries); }, [consoleEntries]);
  const [running, setRunning] = useState(false);
  // Quiz Master: "Finish" on the last step with earlier steps still open.
  // Shown in the slide player's verdict strip above the bottom bar, the same
  // place a wrong quiz answer is explained (not a floating box).
  const [qmFinishNotice, setQmFinishNotice] = useState<{ id: number; text: string } | null>(null);
  // Quiz Master: why the last Run of a step isn't done yet, shown on its Lab
  // (the console is on the code tab). Cleared when a Run passes.
  const [qmRunNote, setQmRunNote] = useState<{ taskId: string; text: string } | null>(null);
  // "Make your guess first" is answered by making the guess: clear it then.
  const qmPredictionTs = project?.agentLab?.predictionTs;
  useEffect(() => { setQmRunNote((n) => (n && n.text === PREDICT_FIRST ? null : n)); }, [qmPredictionTs]);
  // Gate Run on hydration: after a reload the editor is interactive long before
  // the Output files are restored, and a program that opens one then fails with
  // FileNotFoundError on inputs that were only moments away.
  /** Asset RECORDS restored (teacher library, or trivially true for students).
   *  Run waits on this as well as project state: ids without records stage no
   *  input files. `assetsFailed` keeps the failure visible instead of silently
   *  running without inputs. */
  const [assetsReady, setAssetsReady] = useState(false);
  const [assetsFailed, setAssetsFailed] = useState(false);
  // Announce a library failure when it HAPPENS. It used to be reported only
  // inside the pending-run guard, but that branch is skipped once hydration
  // settles -- and the failure path deliberately sets assetsReady so Run is not
  // dead forever, which meant the note could never render. A teacher would have
  // seen a normal Run button and silently missing inputs.
  const announcedAssetFailure = useRef(false);
  useEffect(() => {
    if (!assetsFailed || announcedAssetFailure.current) return;
    announcedAssetFailure.current = true;
    setOutput((c) => [...c, {
      kind: "info",
      text: "Your saved files could not be loaded, so a Run may not find them. Reload the page to try again.",
      ts: Date.now(),
    }]);
  }, [assetsFailed]);
  const hydratedNow = useStore((s) => !!s.projectHydrated[projectId]);
  /** Both halves, because either alone leaves a run without its inputs. */
  const runReady = hydratedNow && assetsReady;
  // Block steps hide the Console, so their Check result shows in the WebBlockLab
  // header instead (green on pass, amber "not done yet" on a miss).
  const [webCheckMsg, setWebCheckMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // Python-blocks steps: the last Run, replayed on PyBlockLab's machine card.
  const [pyRun, setPyRun] = useState<PyRun | null>(null);
  // The homework sheet's live preview: runs the child's program with the
  // sheet's answers, capped, and NEVER grades, completes or writes Output.
  const liveSeqRef = useRef(0);
  // The current Python-blocks step's validator, for the live sheet (set below
  // each render; a ref so runPyLive stays stable for PyBlockLab's debounce).
  const pyValidatorRef = useRef<string | undefined>(undefined);
  const runPyLive = useCallback(async (code: string, answers: string[]): Promise<PyRun | null> => {
    try {
      const r = await runPython(code, [], { stdin: answers, maxOutputLines: 200, maxSteps: 200_000 });
      // Live runs never grade, but the sheet must not say "Looks right!" when
      // the rows match only because the PREVIOUS step's program prints them.
      const v = pyValidatorRef.current;
      const stepReady = r.ok && v ? (await gradeSolution(v, { stdout: r.stdout, producedNames: [], files: [], code })).ok : undefined;
      return { id: ++liveSeqRef.current, live: true, stdout: r.stdout, ok: r.ok, traceback: r.traceback, errorLine: tracebackLine(r.traceback), inputs: r.inputs, passed: null, stepReady };
    } catch {
      return null;
    }
  }, []);
  // runtime:"web" — imperative handle to the phone-frame preview (set a fresh
  // srcDoc + resolve on load/error). Logs/errors from the sandbox flow here.
  const phonePreviewRef = useRef<PhonePreviewHandle | null>(null);
  const appendPreviewMsg = useCallback((m: PreviewMsg) => {
    setOutput((c) => [...c, { kind: m.kind === "error" ? "stderr" : "stdout", text: m.text, ts: Date.now() }]);
  }, []);
  // The line on the phone after an acted-out reload (a form send nothing
  // stopped; see webPreview.ts shim). Worded from the child's own script so it
  // never blames a missing 🚫 that is actually there.
  const explainReload = useCallback((info: ReloadInfo) => {
    const js = (useStore.getState().projects[projectId]?.codeBuffers ?? {})["script.js"] ?? "";
    if (!js.includes('form.addEventListener("submit"')) return "Add isn't wired up yet, so the page just reloaded. JavaScript makes it work.";
    if (info.errored) return "Your Add code hit an error, so the page reloaded. Check the order of your blocks.";
    if (js.includes("e.preventDefault();")) return "The page reloaded. Put 🚫 stop the page reloading FIRST inside ▶ when the Add form is sent.";
    return "Your page reloaded and wiped your task. The 🚫 stop the page reloading block fixes that.";
  }, [projectId]);
  // LabConcepts tab content: theory or quiz to render inline. Cleared via the
  // panel's "Close" button.
  const [labConcepts, setLabConcepts] = useState<LabConceptsContent>(null);
  // Set when the user pages slides via the LabConcepts ‹ › arrows, so the
  // step-change auto-switch keeps them on LabConcepts (smooth slide-to-slide
  // browsing) instead of bouncing to BlockLab on a beat-less step.
  const browsingConceptsRef = useRef(false);
  const useLegacyPopups = useStore((s) => !!s.profile.useLegacyPopups);
  // Bottom panel tab: Notes is default; auto-flips to Console when output arrives.
  const [bottomTab, setBottomTab] = useState<"console" | "problems" | "tips">("console");

  // First-time unlock: deduct a few credits when the student opens a project
  // they've never started. Returning to an existing project is free.
  // Who skips the toll is decided in ONE tested place (lib/unlockToll.ts):
  // K-2 lessons, and a paid student's own unlocked paid-curriculum lessons
  // (the module is already paid for; charging per lesson emptied the
  // 25-credit lifetime wallet at G3-5 lesson 6).
  const [unlockBlocked, setUnlockBlocked] = useState(false);
  useEffect(() => {
    if (!projectId || !projectVisible) return;
    const exists = !!useStore.getState().projects[projectId];
    if (exists) { setUnlockBlocked(false); return; }
    // Peek at the lesson JSON for ageBand without waiting on the full mount
    // sequence, Vite caches the dynamic import so the lesson load below
    // re-uses this fetch.
    let cancelled = false;
    // ONE charge path for both outcomes of the lesson-JSON peek (the ageBand
    // is simply unknown when the peek fails). The fallback used to charge the
    // browser wallet directly, which in server mode recorded the unlock under
    // a random key instead of the lesson id, so another device could charge
    // the same lesson again.
    const charge = async (ageBand: string | undefined) => {
      if (cancelled) return;
      if (unlockToll(projectId, ageBand, routeStudent).free) { setUnlockBlocked(false); return; } // K-2, or a paid student's own unlocked paid lesson: no charge, so no server call
      // A student's unlock is decided by the SERVER, keyed by lesson: the
      // same lesson is charged once, on any device.
      if (isStudentSession()) {
        const st = useStore.getState();
        if (st.profile.credits.mode !== "server") await st.loadServerCredits();
        const unlock = () => useStore.getState().spendCreditsNow("project-unlock", projectId, `Unlocked ${projectId}`);
        let r = await unlock();
        // No answer: the charge may already have landed, so retry with the
        // SAME key (it cannot charge twice) and never fall back to the
        // browser wallet, which would charge again under a new key.
        if (r === "error") r = await unlock();
        if (cancelled) return;
        if (r === "paid") { setUnlockBlocked(false); return; }
        if (r === "insufficient") { setUnlockBlocked(true); return; }
        // Still no answer: let the child in. A class locked out by our own
        // outage is worse than one uncharged unlock.
        if (r === "error") { setUnlockBlocked(false); return; }
        // "unavailable": the server has no credits yet, so the browser
        // wallet below decides, exactly as before.
      }
      if (!canAfford("project-unlock")) { setUnlockBlocked(true); return; }
      spendCredits("project-unlock", `Unlocked ${projectId}`);
      setUnlockBlocked(false);
    };
    // .then(ok, failed), NOT .then().catch(): an unexpected error inside a
    // charge must never fall through into a second charge.
    void import(`@/data/projects/${projectId}.json`)
      .then(
        (m) => charge((m.default as { ageBand?: string }).ageBand),
        () => charge(undefined),
      )
      .catch(() => { /* never re-charge on an unexpected error; the child is let in */ });
    return () => { cancelled = true; };
  }, [projectId, spendCredits, canAfford]);

  // Load lesson JSON + project state + library assets on mount
  useEffect(() => {
    if (!projectId || !projectVisible || unlockBlocked) return;
    ensureProject(projectId);
    // Track when project state has actually loaded (server for students,
    // local/room for teachers). The onboarding gate waits for this so it
    // doesn't flash the overlay open on optimistic "fresh" state and then
    // yank it shut a second later when real progress arrives, the Safari
    // student-view flash. settle on both success and failure (the store
    // falls back to local state on network error, so it's still "ready").
    setStateReady(false);
    // The Blip's name and cards live in the SIBLING lessons' rows, which
    // loadProject never fetches (it takes one id). Fire alongside, not after:
    // it feeds a fallback, so nothing waits on it and a failure costs nothing.
    void loadBlipCarry(projectId);
    loadProject(projectId).finally(() => {
      // wipe-guard W1: if a save was blocked while this project was still
      // hydrating, flush it once now that it's hydrated (see lib/wipeGuard.ts).
      if (takePendingFlush(projectId)) void saveProject(projectId);
      setStateReady(true);
    });

    // Pull this user's library assets so the project's asset IDs resolve to
    // real LibraryAsset rows (needed for FilesPanel + image-source picker).
    // TEACHER-ONLY: library_assets is written exclusively by the teacher
    // tools/* paths; the student play path never writes it (see
    // api/_utils/limits.ts, the two sources are disjoint). Students have no
    // Supabase JWT, so calling this for a student session always 401s with
    // "missing Bearer token". Skip it entirely for students, there's nothing
    // to list, and it just adds a guaranteed-failing request on every load.
    // Readiness must include THIS, not just loadProject. The project row
    // restores the output IDS; this restores the asset records those ids point
    // at. Gating Run on loadProject alone let a teacher run a program whose
    // inputs had not arrived, which fails on a missing file for reasons that
    // have nothing to do with their code. Settles on failure too, with a
    // visible note, so a library outage degrades to "run anyway" instead of a
    // permanently dead Run button.
    if (!isStudentSession()) {
      apiListLibrary({ projectId })
        .then((r) => { putAssets(r.assets); setAssetsReady(true); })
        .catch((e) => {
          console.warn("[workspace] loadLibrary failed:", e);
          setAssetsFailed(true);
          setAssetsReady(true);
        });
    } else {
      // Students have no library; their saved outputs are restored inside
      // loadProject via apiPlayListOutputs, so that flag already covers them.
      setAssetsReady(true);
    }

    (async () => {
      try {
        const mod = await import(`@/data/projects/${projectId}.json`);
        const l = mod.default as LessonProject;
        setLesson(l);
        // Pick a task if there is none — OR if the stored one no longer exists.
        // Lesson content is data and steps do get renamed, merged or removed
        // between deploys; a student mid-lesson keeps `currentTaskId` in local
        // state, and a stale id resolves `currentTaskDef` to undefined, which
        // renders the step with NO activity at all (no board, no title, empty
        // rail cell) and no way back. Falling forward to the first step the
        // student has not completed keeps their place as closely as the new
        // shape allows; otherwise start at the beginning.
        const storedTaskId = useStore.getState().projects[projectId]?.currentTaskId;
        const storedStillExists = !!storedTaskId && l.tasks.some((t) => t.id === storedTaskId);
        if (!storedStillExists && l.tasks[0]) {
          const ps0 = useStore.getState().projects[projectId];
          const doneNow = currentlyComplete(ps0?.completedTaskIds, ps0?.taskRevisions, l.tasks);
          const resume = l.tasks.find((t) => !doneNow.has(t.id)) ?? l.tasks[0];
          if (storedTaskId) console.warn(`[lesson] stored step "${storedTaskId}" no longer exists; resuming at "${resume.id}"`);
          setCurrentTask(projectId, resume.id);
          startTimer(projectId, resume.id);
        }
        // K-2 routing on mount: never sit on the LabChat default (kids can't
        // discover the tab strip). Land on the current step's OWN panel ,
        // BlockLab if it's a coding step, else its LabConcepts story/concept
        // slide. A FRESH arrival's first tab is decided by the intro overlay's
        // "Let's start" (onLetsStart, also step-aware); this governs RETURNING
        // students (reload mid-lesson). For Tiny (has teach steps) the
        // step-change effect below then makes every step-entry concept-first;
        // Robo (no teach steps) is NOT touched by that effect, so this mount
        // must keep Robo on BlockLab, hence step-aware, not always-concepts.
        // codeLab (grade 7-8 text-coding): the center is editor-only + a
        // LabConcepts reader; land on the reader so a fresh arrival sees the
        // current step's content rather than a blank editor. The rail's THIS
        // STEP cell carries the same instructions.
        if (l.sidebarMode === "codeLab") {
          // A block step lands on the canvas (BlockLab); every other codeLab step
          // lands on its LabConcepts reader.
          const cur = l.tasks.find((t) => t.id === useStore.getState().projects[projectId]?.currentTaskId);
          // A Python-blocks step with slides plays them first (Hawkeye style);
          // their finish button then drops the child onto the canvas.
          const onBlockStep = !!cur?.blockCanvas && !(l.runtime !== "web" && cur?.theory?.beats?.length);
          setActiveTabId(onBlockStep ? PSEUDO_TAB.applab : PSEUDO_TAB.concepts);
          return;
        }
        const k2 = isK2AgeBand(l.ageBand);
        const usesBlockLab = !!l.stage || l.tasks.some((t) => t.cta?.action === "applab");
        if (k2 && usesBlockLab) {
          const cur = l.tasks.find((t) => t.id === useStore.getState().projects[projectId]?.currentTaskId);
          const stepHasBlockLab = !!cur?.stageType && cur.stageType !== "teach" && !(cur.stageType === "doodle" && cur.theory?.beats?.length);
          setActiveTabId(stepHasBlockLab ? PSEUDO_TAB.applab : PSEUDO_TAB.concepts);
        }
      } catch (e) {
        console.error("failed to load lesson:", e);
      }
    })();
  }, [projectId, ensureProject, loadProject, loadBlipCarry, putAssets, setCurrentTask, startTimer]);

  // Warm Pyodide on workspace entry, but ONLY when this lesson can actually run
  // Python: a python-runtime lesson with a python code tab (same rule as the
  // tab list below: starterCode or a saved buffer, language python/default), or
  // a project that already holds a free `code:` file. Math and Blockly lessons
  // (pizza, tiny, robo, ...) never run Python, and the multi-MB CDN wasm was
  // competing with their lesson art on classroom networks. run() and
  // gradeSolution() call getPyodide() themselves, so a lesson that needs Python
  // later still works: it just pays the download on its first Run (with a
  // console note, see run()). getPyodide() is a window singleton, so re-mounts
  // and repeat warms are no-ops.
  const lessonCanRunPython = useMemo(() => {
    if (!lesson || lesson.runtime === "web") return false;
    const buffers = project?.codeBuffers ?? {};
    const hasPythonTask = lesson.tasks.some(
      (t) => (t.language ?? "python") === "python" && (t.starterCode !== undefined || buffers[t.id] !== undefined || !!t.blockCanvas),
    );
    // Same suffix rule as the free-file tabs below: .html and .js files are not
    // Python, so creating one must not pull the runtime.
    const hasFreeFile = Object.keys(buffers).some((id) => id.startsWith("code:") && !id.endsWith(".html") && !id.endsWith(".js"));
    return hasPythonTask || hasFreeFile;
  }, [lesson, project?.codeBuffers]);
  useEffect(() => {
    if (!lessonCanRunPython) return;
    getPyodide()
      .then(() => setPyodideReady(true))
      .catch((e) => console.warn("[pyodide] warm-up failed:", e));
  }, [lessonCanRunPython, setPyodideReady]);

  // All code files that EXIST in this project (used by FilesPanel for the
  // explorer list). Includes lesson tasks with starterCode + any "free"
  // files created via the 💻 Code modal.
  const allFiles: EditorTab[] = useMemo(() => {
    if (!lesson) return [];
    // runtime:"web": files are PROJECT-level (index.html/style.css/script.js),
    // not per-task. The file NAME is the tab id (so cta.openFile / the grader
    // both address a file by name). Steps are graded on currentTaskId.
    if (lesson.runtime === "web") {
      return (lesson.files ?? []).map((f) => ({
        id: f.name,
        filename: f.name,
        language: f.language,
      }));
    }
    const taskTabs: EditorTab[] = lesson.tasks
      .filter((t) => !t.blockCanvas && (t.starterCode !== undefined || project?.codeBuffers[t.id] !== undefined))
      // A seedFromTask step is listed only once it has been seeded on arrival:
      // before that its file would open EMPTY (the eager starter seed skips it)
      // and its name would spoil a step the child has not reached.
      .filter((t) => !t.seedFromTask || project?.codeBuffers[t.id] !== undefined)
      .map((t) => ({
        id: t.id,
        filename: `${t.id}.${(t.language ?? "python") === "python" ? "py" : "js"}`,
        language: t.language ?? "python",
      }));
    const freeTabs: EditorTab[] = Object.keys(project?.codeBuffers ?? {})
      .filter((id) => id.startsWith("code:"))
      .map((id) => ({
        id,
        filename: id.slice("code:".length),
        language: id.endsWith(".html") ? "html" : id.endsWith(".js") ? "javascript" : "python",
      }));
    return [...taskTabs, ...freeTabs];
  }, [lesson, project?.codeBuffers]);

  // Files that are CURRENTLY OPEN as tabs in the top strip, a subset of
  // allFiles, ordered by user open-action.
  const tabs: EditorTab[] = useMemo(
    () => openTabIds.map((id) => allFiles.find((f) => f.id === id)).filter((t): t is EditorTab => !!t),
    [openTabIds, allFiles],
  );

  function openTab(id: string) {
    setOpenTabIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setActiveTabId(id);
  }
  function closeTab(id: string) {
    // A Quiz Master card-lab step's code: closing it goes back to the step's
    // board in the Lab, and opens the left Files panel, where the file is.
    const labStepFile = !!labFor(projectId) && !!(lesson?.tasks.find((t) => t.id === id) as { agentPanel?: string } | undefined)?.agentPanel;
    if (labStepFile) useStore.setState({ leftSidebarOpen: true });
    setOpenTabIds((prev) => {
      const idx = prev.indexOf(id);
      if (idx === -1) return prev;
      const next = [...prev.slice(0, idx), ...prev.slice(idx + 1)];
      if (activeTabId === id) {
        // Fall back to the neighbor tab or LabChat.
        const fallback = labStepFile ? PSEUDO_TAB.applab : next[Math.max(0, idx - 1)] ?? PSEUDO_TAB.chatbot;
        setActiveTabId(fallback);
      }
      return next;
    });
  }

  // NOTE: no implicit currentTaskId → activeTabId sync. Students explicitly
  // switch tabs (LabChat / Whiteboard / file) or the lesson sidebar's
  // "Open …" CTA does it via handleTaskCta. Earlier we re-ran this effect on
  // every activeTabId change and immediately yanked clicks on the LabChat
  // tab back to the current code task, which felt broken.

  // Eagerly initialize starter code for EVERY code task, so switching tabs
  // (or running before opening a task) doesn't show an empty editor.
  useEffect(() => {
    if (!lesson || !project) return;
    const sheet = project.characterSheet ?? {};
    for (const task of lesson.tasks) {
      if (!task.starterCode) continue;
      // A seedFromTask step is seeded on ARRIVAL from the child's own program
      // (below); filling it here at mount would hand them the canonical starter.
      if (task.seedFromTask) continue;
      const buf = project.codeBuffers[task.id];
      if (buf === undefined) {
        // Fill {hero_name} etc. from the Character Sheet (known keys only, so a
        // Python f-string like f'panel{i}.png' is never touched).
        setCode(projectId, task.id, fillTemplate(task.starterCode, sheet));
      } else {
        // Buffers seed at MOUNT — often before the Character Sheet is captured
        // in step 1 — leaving literal {hero_name} placeholders behind. Once the
        // sheet has values, fill them into the existing buffer. Only untouched
        // {placeholders} change, so student edits are preserved.
        const filled = fillTemplate(buf, sheet);
        if (filled !== buf) setCode(projectId, task.id, filled);
      }
    }
  }, [lesson, projectId, project, setCode]);

  // runtime:"web": seed the PROJECT-level files (index.html/style.css/script.js)
  // into codeBuffers keyed by file NAME, filling {planner_title}/{theme_color}/
  // {first_item}/… from the Character Sheet pick. Same re-fill-on-sheet-change
  // pattern as the task-seed effect above: the pick (step 2) captures the sheet,
  // this re-runs and fills the placeholders; student edits are preserved because
  // fillTemplate only swaps still-literal {placeholders}. Converges (a filled
  // buffer re-fills to itself → no setCode).
  useEffect(() => {
    if (!lesson || lesson.runtime !== "web" || !project) return;
    const sheet = project.characterSheet ?? {};
    for (const f of lesson.files ?? []) {
      const buf = project.codeBuffers[f.name];
      if (buf === undefined) {
        setCode(projectId, f.name, fillTemplate(f.starter ?? "", sheet));
      } else {
        const filled = fillTemplate(buf, sheet);
        if (filled !== buf) setCode(projectId, f.name, filled);
      }
    }
  }, [lesson, projectId, project, setCode]);

  // Where reward toasts go for this lesson (lib/doodleWorld toastCornerFor):
  // ONE value from one effect. Three separate effects raced: "held" was set
  // from the route id on the first render, then the lesson loaded and the
  // strict-order effect overwrote it with "raised".
  const toastCorner = toastCornerFor(projectId, lesson);
  useEffect(() => {
    if (toastCorner === "right") return;
    useStore.getState().setToastCorner(toastCorner);
    return () => useStore.getState().setToastCorner("right");
  }, [toastCorner]);

  // codeLab: the artifact chain lives in Files (Assets → Code → Output), so the
  // panel opens as soon as there is something IN it — a first-timer must see
  // where hero.png lands and where comic.pdf appears, not hunt for a 9px
  // chevron.
  //
  // It used to open on EVERY codeLab lesson, unconditionally. That was written
  // for the comic, where a picture is waiting on arrival; on a lesson that has
  // no assets and no outputs yet it spent a whole column restating the step
  // files the rail already opens for you. Empty panels teach nothing and the
  // editor is what the child came for, so the default is collapsed and the
  // panel earns its space by having contents.
  //
  // Auto-opens ONCE per project per visit, so collapsing it during a lesson
  // sticks for the rest of that lesson however many files the next Run writes.
  // A fresh visit to a project that ALREADY has artifacts opens it again, which
  // is the behaviour asked for: the panel is open when it has something to
  // show. Direct setState (not the toggle) so a StrictMode double-run cannot
  // flip it back shut.
  const filesAutoOpenedFor = useRef<string | null>(null);
  useEffect(() => {
    if (lesson?.sidebarMode !== "codeLab") return;
    // A lesson with no files at all never shows the panel (lessonUsesFiles,
    // Suneet 2026-09-25: default closed, enabled only where there is a file
    // to open or assets involved), so there is nothing to open.
    if (!lessonUsesFiles) return;
    // Already auto-opened once this visit: never again, so a child who
    // collapses it afterwards keeps it collapsed however many files the next
    // Run writes.
    if (filesAutoOpenedFor.current === projectId) return;

    // "Something in it" means something OTHER than this lesson's own step
    // files, which the rail already opens for you:
    //   • assets    a picture they uploaded or generated
    //   • outputs   a file their program wrote
    //   • seedAssets  art the LESSON stages for them (the comic's hero.png) —
    //     missed on the first cut, which collapsed the panel on
    //     hero-comic-studio where production opened it, and the upload CTA
    //     lives inside that panel
    //   • files     a runtime:"web" lesson's own app files (planner-blocks),
    //     which ARE the artifact there, not scaffolding
    const hasArtifacts =
      (project?.assetIds?.length ?? 0) > 0 ||
      (project?.outputIds?.length ?? 0) > 0 ||
      (lesson?.seedAssets?.length ?? 0) > 0 ||
      (lesson?.files?.length ?? 0) > 0;
    // Nothing yet. Do NOT arm: the one auto-open is still owed, and it should
    // land the moment the first Run produces a file — that is the "watch where
    // comic.pdf appears" moment this whole behaviour exists for.
    if (!hasArtifacts) return;

    filesAutoOpenedFor.current = projectId;
    if (!useStore.getState().leftSidebarOpen) {
      useStore.setState({ leftSidebarOpen: true });
    }
  }, [lesson?.sidebarMode, lesson?.seedAssets?.length, lesson?.files?.length, lessonUsesFiles,
      projectId, project?.assetIds?.length, project?.outputIds?.length]);

  /** Returns false when strict order refused the move, so a caller that does
   *  more than move (the reader's ‹ › pager) can stop too. */
  function selectTask(taskId: string): boolean {
    // strictOrder (lib/stepGate.ts): a student cannot open a step past the
    // first board they have not finished, whichever control asked for it.
    if (lesson?.strictOrder && isStudentSession()) {
      const st = useStore.getState().projects[projectId];
      const answered = (tid: string, i: number) => !!getStrictQuizAnswer(strictQuizKey(projectId, tid, i));
      if (!canOpenStep(lesson.tasks, taskId, currentlyComplete(st?.completedTaskIds, st?.taskRevisions, lesson.tasks), new Set(st?.wonTaskIds ?? []), answered)) return false;
    }
    // Stop previous timer, start this one's
    if (project?.currentTaskId && project.currentTaskId !== taskId) {
      stopTimer(projectId, project.currentTaskId);
    }
    setCurrentTask(projectId, taskId);
    startTimer(projectId, taskId);
    // AI Studio (trainer): every step opens with its beats and "Train time!"
    // enters the bench, so changing step always returns to the teaching view.
    // This is the handoff the win-splash's "Next Level" used to perform for
    // puzzle lessons — the trainer suppresses that splash (see handleMazeWin).
    if (lesson?.stage === "trainer") setActiveTabId(PSEUDO_TAB.concepts);
    return true;
  }

  // runtime:"web" preview files: the buffers, with any still-literal
  // {placeholder} a character-sheet field declares a `default` for filled in
  // (step 1 used to show a raw "{planner_title}" before the pick). Preview
  // only: buffers and the block seed keep their placeholders so the pick still
  // fills them. EVERY preview caller goes through here, so the same source
  // always assembles to the same doc (PhonePreview dedupes by hash).
  function previewFiles(files: WebFile[]): WebFile[] {
    const defaults = previewDefaults(lesson?.tasks ?? []);
    if (!Object.keys(defaults).length) return files;
    return fillPreviewPlaceholders(files, defaults, project?.characterSheet ?? {});
  }
  function previewDoc(files: WebFile[]): string {
    return assembleDoc(previewFiles(files));
  }

  // runtime:"web" Run: assemble the 3 project files → render in the phone-frame
  // preview → grade the CURRENT step (web files are project-level, so we grade
  // currentTaskId, NOT the focused file tab). Source-based validators read the
  // buffers; `preview_ok` reflects whether the sandbox reported an uncaught JS
  // error. Kept entirely separate so the Python path (below) is byte-for-byte
  // unchanged for the comic + all 15 existing lessons.
  async function runWeb() {
    if (!lesson || !project) return;
    // Read the LATEST buffers from the store (not the render-closure `project`),
    // so a block step's Check grades the source WebBlockLab just flushed.
    const bufs = useStore.getState().projects[projectId]?.codeBuffers ?? project.codeBuffers;
    const webFiles: WebFile[] = (lesson.files ?? []).map((f) => ({
      name: f.name,
      language: f.language,
      text: bufs[f.name] ?? "",
    }));
    const doc = previewDoc(webFiles);
    const byLang = (lang: string) =>
      webFiles.filter((f) => f.language === lang).map((f) => f.text).join("\n");
    const web = { html: byLang("html"), css: byLang("css"), js: byLang("javascript") };

    setRunning(true);
    setWebCheckMsg(null); // clear any prior "not done yet" before re-grading
    setBottomTab("console");
    setOutput((c) => [...c, { kind: "info", text: "▶️ Running your app…", ts: Date.now() }]);
    let previewOk = true;
    try {
      const res = await phonePreviewRef.current?.run(doc, { force: true });
      previewOk = res?.ok ?? true;
    } catch {
      previewOk = false;
    }

    const curId = project.currentTaskId;
    const taskDef = lesson.tasks.find((t) => t.id === curId);
    try {
      if (curId && taskDef?.validator) {
        // Behaviour ops: really use the app (hidden frame) before grading, so
        // "Add works" means Add works, not "the code contains the words".
        const behaviour = /\b(add|crossoff|remember)_works\b/.test(taskDef.validator)
          ? await probeWebApp(previewFiles(webFiles))
          : undefined;
        const gradeCtx = { stdout: "", files: [], code: "", web, previewOk, behaviour };
        const verdict = await gradeSolution(taskDef.validator, gradeCtx);
        noteCodeRun(projectId, curId, {
          ok: verdict.ok,
          error: previewOk ? undefined : "The app hit a runtime error.",
          note: verdict.ok ? undefined : verdict.message,
        });
        if (verdict.ok) {
          stopTimer(projectId, curId);
          markTaskComplete(projectId, curId);
          unlockConcepts(taskDef.conceptIds ?? [], projectId, curId);
          setOutput((c) => [
            ...c,
            { kind: "info", text: `✓ Step complete: ${taskDef.title}`, ts: Date.now() },
          ]);
          const idx = lesson.tasks.findIndex((t) => t.id === curId);
          const nextT = lesson.tasks[idx + 1];
          if (nextT) selectTask(nextT.id);
        } else {
          const blockStep = lesson.runtime === "web" && !!taskDef?.blockCanvas;
          const why = verdict.message ?? "your app ran, but it doesn't meet this step's goal yet.";
          // Block steps hide the Console, so surface the miss in the canvas
          // header, naming the block. The grader stops at the FIRST failing
          // clause, so grading clause by clause in order finds that same one.
          if (blockStep) {
            let help: string | null = null;
            for (const c of parseValidatorRule(taskDef.validator)) {
              const one = await gradeSolution(c.payload ? `${c.op}:${c.payload}` : c.op, gradeCtx);
              if (!one.ok) { help = helpForClause(c); break; }
            }
            setWebCheckMsg({
              ok: false,
              text: help
                ? `Not done yet. ${help}`
                : "Not done yet. Peek at the 💡 hints, add the missing block, then tap ✓ Check again.",
            });
          }
          setOutput((c) => [
            ...c,
            {
              kind: "info",
              text: blockStep
                ? `Not done yet: ${why} Peek at the 💡 hints, add the missing block, then tap ✓ Check again.`
                : `Not done yet: ${why} Tap ✨ AI next to Run if you want help, then Run again.`,
              ts: Date.now(),
            },
          ]);
        }
      } else if (!previewOk) {
        setOutput((c) => [
          ...c,
          { kind: "info", text: "Your app hit a runtime error. Check the Console, fix it, then Run again.", ts: Date.now() },
        ]);
      }
    } finally {
      setRunning(false);
    }
  }

  // Block steps: write generated source into the SAME buffers the grader reads,
  // then refresh the live phone preview WITHOUT grading (grading is on Check →
  // run()). Files without a block-hat (e.g. style.css) keep their seeded starter.
  function handleBlockSource(g: { html?: string; css?: string; js?: string }) {
    // The child is acting on a "Not done yet. Missing: ..." line: once the
    // blocks change, that line may already be wrong (it named 🧹 while 🧹 sat
    // right there on the canvas), so clear it until the next Check.
    setWebCheckMsg((m) => (m && !m.ok ? null : m));
    // Fill the pick ({planner_title}/{theme_color}) into the block-generated
    // source, so the base CSS's `--theme` + the title reflect the student's pick.
    const sheet = project?.characterSheet ?? {};
    const filled = {
      html: g.html === undefined ? undefined : fillTemplate(g.html, sheet),
      css: g.css === undefined ? undefined : fillTemplate(g.css, sheet),
      js: g.js === undefined ? undefined : fillTemplate(g.js, sheet),
    };
    const pick = (lang: string) => (lang === "html" ? filled.html : lang === "css" ? filled.css : lang === "javascript" ? filled.js : undefined);
    for (const f of lesson?.files ?? []) {
      const genText = pick(f.language);
      if (genText !== undefined) setCode(projectId, f.name, genText);
    }
    const bufs = useStore.getState().projects[projectId]?.codeBuffers ?? {};
    const webFiles: WebFile[] = (lesson?.files ?? []).map((f) => {
      const genText = pick(f.language);
      return { name: f.name, language: f.language, text: genText ?? bufs[f.name] ?? "" };
    });
    void phonePreviewRef.current?.run(previewDoc(webFiles)).catch(() => {});
  }

  // `sheetAnswers`: a Python-blocks step's answers for input(), from the
  // homework sheet. run() is also wired straight to onClick handlers elsewhere,
  // so anything that is not an array (a click event) means "no answers".
  async function run(sheetAnswers?: unknown) {
    const stdinAnswers = Array.isArray(sheetAnswers) ? sheetAnswers.map(String) : undefined;
    // Set when the agent runtime goes in, read by the `finally` that takes it
    // back out. Declared here, not inside the try, so the cleanup can see it.
    // A step with no cassette never installs and never cleans up.
    let installedAgentRuntime = false;
    // The run's AgentSession, kept so grading can read which tools executed.
    let agentSession: AgentSession | null = null;
    // Time this Run spent waiting on live AI, left off the Run's time limit.
    let aiWaited = 0;
    // runtime:"web": entirely separate assemble→preview→grade path. Early return
    // so the Python runner below is never touched for web lessons (and vice-versa
    // for the comic + all existing lessons, which have no `runtime`).
    if (lesson?.runtime === "web") {
      await runWeb();
      return;
    }
    // Prefer the tab the student is looking at; if they Run from a non-file
    // pseudo-tab (Concepts / LabChat), fall back to THIS step's code file.
    // NO tabs[0] fallback beyond that: silently running some OTHER step's file
    // grades the wrong task — better to say "open your file" than lie.
    // Python block step: the blocks own the program (there is no file tab), so
    // grade the CURRENT step's generated buffer, which PyBlockLab flushes right
    // before Check. Everything below then runs the unchanged Pyodide path.
    // (runtime:"web" returned above, so a blockCanvas step here is a Python one.)
    const pyBlockTask = lesson?.tasks.find((t) => t.id === project?.currentTaskId && !!t.blockCanvas);
    const activeTab: EditorTab | undefined = pyBlockTask
      ? { id: pyBlockTask.id, filename: `${pyBlockTask.id}.py`, language: "python" }
      : (tabs.find((t) => t.id === activeTabId) ??
        tabs.find((t) => t.id === project?.currentTaskId));
    if (!activeTab) {
      setOutput((c) => [
        ...c,
        {
          kind: "stderr",
          text: "No code file to run. Click 💻 Code → New File, or open a code task from the lesson sidebar.",
          ts: Date.now(),
        },
      ]);
      return;
    }
    // A Python block step flushes its program into the store synchronously right
    // before calling run(), so read the buffer FRESH: the `project` this closure
    // captured is from the last render and, on a step the child just arrived at,
    // still holds an empty buffer (Run printed nothing and graded "define a
    // function" against a program that plainly defined one).
    const code = (pyBlockTask ? useStore.getState().projects[projectId]?.codeBuffers[activeTab.id] : undefined) ?? project?.codeBuffers[activeTab.id] ?? "";
    // Guard: a lesson that seeds {placeholder}s from the Character Sheet
    // leaves literal {hero_name}/{color}/etc. in the buffer if a student jumps
    // to a later code step BEFORE step 1 captured the sheet. Running that
    // throws a raw Python error (e.g. PIL "unknown color specifier: '{color}'").
    // Catch it here with a friendly nudge instead of a traceback. Scoped to
    // codeLab so a legit f-string like f"{color}" in any future free-code
    // Python surface can never be mistaken for an unfilled Character Sheet slot.
    const unfilled =
      lesson?.sidebarMode === "codeLab" ? code.match(/\{(hero_name|detail|power|color)\}/) : null;
    if (unfilled) {
      setOutput((c) => [
        ...c,
        {
          kind: "info",
          text: `Finish "Create your hero" (step 1) first. This code still needs your ${unfilled[1].replace("_", " ")}. ✨`,
          ts: Date.now(),
        },
      ]);
      return;
    }
    // Guard execution itself, not only the button: a keyboard shortcut or any
    // other entry point would otherwise start a run whose inputs are still
    // restoring, and fail on a missing file for reasons that are not the
    // learner's code.
    if (!runReady) {
      setOutput((c) => [...c, {
        kind: "info",
        text: assetsFailed
          ? "Your saved files could not be loaded. Reload the page, then Run again."
          : "Still restoring your saved files. Try Run again in a moment.",
        ts: Date.now(),
      }]);
      return;
    }
    setRunning(true);
    setOutput((c) => [...c, { kind: "info", text: "▶️ Running…", ts: Date.now() }]);
    // Surface the bottom Console tab so the student sees Run output without
    // having to click around. They can flip back to Notes any time. Also
    // EXPAND the drawer if collapsed — "watch them pop out" must actually be
    // visible; a 32px tab strip hid every image/pdf result.
    setBottomTab("console");
    // A machine lesson shows its result on the rail sheet; the log waits,
    // collapsed, behind the Console tab's unread badge.
    if (!lesson?.pyMachine) setConsoleHeight((h) => (h < 80 ? preferredExpandedH.current : h));
    try {
      if (activeTab.language !== "python") {
        setOutput((c) => [
          ...c,
          {
            kind: "stderr",
            text: `Runtime "${activeTab.language}" is in v2, only Python is wired in v1.`,
            ts: Date.now(),
          },
        ]);
        return;
      }

      // The runtime is warmed on entry only for lessons that declare Python
      // (see lessonCanRunPython); a free file created in any other lesson pays
      // the CDN download here on its first Run, so say so instead of sitting
      // silent behind "Running…".
      if (!isPyodideReady()) {
        setOutput((c) => [...c, { kind: "info", text: "🐍 Starting Python… the first run downloads the runtime, this can take a minute.", ts: Date.now() }]);
      }

      // Fetch project files as input files for Pyodide. Precedence: real assets
      // (AI-generated / uploaded) → code outputs from earlier steps → bundled
      // fallbacks. So a reload can't wipe the coding chain, and a lesson can run
      // offline / without live AI when seedAssets are provided.
      const inputFiles: { name: string; bytes: Uint8Array }[] = [];
      const seenInput = new Set<string>();
      const fetchInput = async (url: string, name: string) => {
        if (seenInput.has(name)) return;
        try {
          const r = await fetch(url);
          const buf = new Uint8Array(await r.arrayBuffer());
          inputFiles.push({ name, bytes: buf });
          seenInput.add(name);
        } catch (e) {
          console.warn("[run] could not fetch input", name, e);
        }
      };
      // The learner's ACCEPTED picture for a name wins over anything newer: a
      // late-arriving regeneration must not swap the picture they built on.
      for (const id of Object.values(project?.acceptedArt ?? {})) {
        const a = assets[id];
        if (a) await fetchInput(a.public_url, a.filename);
      }
      // NEWEST first. assetIds is appended in generation order and fetchInput is
      // first-wins by filename, so walking it oldest-first handed Python the
      // PREVIOUS strip after a regeneration -- the child fixed a bad strip, saw
      // the good one in the preview, and the comic was still cut from the bad
      // one. The remix picker already takes the newest (mine[mine.length-1]);
      // staging now agrees with it.
      const newestFirst = [...(project?.assetIds ?? [])].reverse();
      const setAside = (id: string) => project?.artDecisions?.[id] === "reject";
      for (const id of newestFirst.filter((id) => !setAside(id))) {
        const a = assets[id];
        if (a) await fetchInput(a.public_url, a.filename);
      }
      // A picture the learner set aside ("make it again") stands in only when
      // nothing else by that name exists; the step is not complete in that state.
      for (const id of newestFirst.filter(setAside)) {
        const a = assets[id];
        if (a) await fetchInput(a.public_url, a.filename);
      }
      for (const id of project?.outputIds ?? []) {
        const a = assets[id];
        if (a) await fetchInput(a.public_url, a.filename);
      }
      // THE LEDGER: files an earlier lesson's program wrote, so the child's own
      // code can open work they did last week. Staged AFTER this project's own
      // outputs, and fetchInput is first-wins by name, so anything they have
      // already written in THIS lesson beats the carried copy.
      //
      // A missing carried file is deliberately NOT an error. A child who missed
      // the earlier class still has to be able to work, so the lesson's code
      // copes with absence and this just logs.
      for (const c of lesson?.carryFiles ?? []) {
        if (seenInput.has(c.file)) continue;
        try {
          const rows = isStudentSession()
            ? (await apiPlayListOutputs(c.from)).assets
            : (await apiListLibrary({ projectId: c.from })).assets;
          const a = rows.find((x) => x.filename === c.file);
          if (a?.public_url) await fetchInput(a.public_url, c.file);
          else console.info(`[run] nothing carried: ${c.file} from ${c.from}`);
        } catch (e) {
          console.warn(`[run] could not carry ${c.file} from ${c.from}:`, e);
        }
      }

      for (const s of lesson?.seedAssets ?? []) {
        await fetchInput(s.url, s.filename);
      }

      // A step that names a cassette gets the classlab.ai runtime installed
      // BEFORE its code runs, with a FRESH session each Run: the recording has
      // to replay from the top every time, or a second Run reads the first
      // one's leftovers and the child sees a different lesson than their
      // neighbour. Steps without a cassette are untouched.
      // Keyed on activeTab, NOT currentTaskId. The code that runs is
      // codeBuffers[activeTab.id] (:780) and the code that GRADES is
      // activeTab's task (:1005), so the recorded conversation has to belong to
      // the same file. Keying it on the rail's current step meant a student who
      // opened a different file got the wrong cassette, or none at all, and
      // their correct solution failed on an import they never wrote.
      const runTask = lesson?.tasks.find((t) => t.id === activeTab.id) as
        | { cassette?: string; agentPanel?: AgentPanelKind }
        | undefined;
      // Quiz Master lab (M7 L1): the prompt card picks the recording (the
      // program's `prompt = "..."` line, else the card picked on the board), and
      // a scoped precheck refuses any prompt that isn't that card's exact text
      // (a recording never answers a different question). The debug step's
      // practice program always uses the lab's debug card.
      const qmLab = runTask?.agentPanel ? labFor(projectId) : undefined;
      const qmPromptLine = /^prompt\s*=\s*(["'])(.*)\1\s*(#.*)?$/m.exec(code)?.[2];
      const qmCard = qmLab
        ? cardForRun(qmLab, activeTab.id, runTask?.agentPanel, { prompt: qmPromptLine, picked: useStore.getState().projects[projectId]?.agentLab?.selectedCard })
        : undefined;
      // Stop BEFORE Python runs when the step needs something first (the repeat
      // step's prediction): running would print the replies the learner is
      // about to predict, and a choice made after seeing them predicts nothing.
      const qmBlock = qmLab ? runBlock(runTask?.agentPanel, useStore.getState().projects[projectId]?.agentLab, { taskId: activeTab.id, code }) : "";
      if (qmBlock) {
        // Nothing ran: drop the "Running…" line this Run just added.
        setOutput((c) => [...c.filter((e, i) => !(i === c.length - 1 && e.kind === "info" && e.text === "▶️ Running…")), { kind: "info", text: `Not yet: ${qmBlock}`, ts: Date.now() }]);
        setRunning(false);
        // The Lab says why too. A Run waiting on the guess goes to the Lab
        // (the guess is there); one that must change the code first (step 7:
        // take the await back out) stays on the code, where it is fixed.
        setQmRunNote({ taskId: activeTab.id, text: qmBlock });
        if (runTask?.agentPanel === "repeat") setActiveTabId(PSEUDO_TAB.applab);
        return;
      }
      const cassetteId = qmCard ? qmCard.cassette : runTask?.cassette;
      if (cassetteId) {
        const cassette = getCassette(cassetteId) ?? devCassette(cassetteId);
        if (!cassette && qmCard) {
          setOutput((c) => [...c, {
            kind: "stderr",
            text: `This practice isn't ready yet: ${qmCard.label}'s replies haven't been recorded. Tell your teacher.`,
            ts: Date.now(),
          }]);
          setRunning(false);
          return;
        }
        if (!cassette) {
          // Fail loudly and stop. Running the step anyway would hand the child
          // a NameError from inside classlab.ai and send them debugging their
          // own correct code.
          setOutput((c) => [...c, {
            kind: "stderr",
            text: `This step's recorded conversation ("${cassetteId}") is missing. Tell your teacher.`,
            ts: Date.now(),
          }]);
          setRunning(false);
          return;
        }
        const py = await getPyodide();
        // A live lab sends the child's own prompt to the live model (LESSON-RULES
        // R1); the card's recording only says the card is real. Each failed call
        // comes back as an error step, so the child's own code raises a plain
        // AIUnavailable and the Run records why.
        const liveLab = !!qmCard && !!qmLab?.live;
        const askTask = activeTab.id;
        const askTitle = lesson?.tasks.find((t) => t.id === askTask)?.title;
        agentSession = liveLab
          ? new AgentSession({
              mode: "live",
              live: async (prompt) => {
                const t0 = Date.now();
                try {
                  const r = await apiLessonAsk({ projectId, taskId: askTask, taskTitle: askTitle, prompt });
                  return { kind: "text", text: r.reply };
                } catch (e) {
                  // What the child reads is always a calm line: the route's own
                  // child line (it comes with a `reason`), a locked lesson's own
                  // line, else the AI-is-down line. Never a raw "500 Internal
                  // Server Error" or a developer message.
                  const err = e as { status?: number; message?: string; body?: { error?: string; reason?: string } };
                  // the real cause, for whoever looks (the child gets the calm line)
                  console.warn("[lesson ai] call failed:", err.status ?? "network", err.body ?? err.message);
                  return { kind: "error", status: err.status ?? 0, message: aiFailureLine(err) };
                } finally {
                  aiWaited += Date.now() - t0;
                }
              },
            })
          : new AgentSession({ mode: "replay", cassette, precheck: qmCard ? precheckFor(qmCard) : undefined });
        await installAgentRuntime(py, agentSession);
        installedAgentRuntime = true;
      }

      const result = await runPython(code, inputFiles, {
        ...(pyBlockTask && stdinAnswers ? { stdin: stdinAnswers, maxOutputLines: 400, maxSteps: 400_000 } : {}),
        ...(agentSession && qmLab?.live ? { aiWaitMs: () => aiWaited } : {}),
      });
      // Quiz Master lab: record this Run as evidence (mode, provenance, reply
      // hashes, honest call counts) BEFORE grading, so the gate reads it.
      let qmRun: AgentRunRecord | undefined;
      if (qmLab && qmCard && agentSession && runTask?.agentPanel) {
        const trace = agentSession.trace;
        const prompts = trace.map((e) => e.prompt ?? "");
        const refusedPrompts = [...agentSession.refusedPrompts];
        const asked = prompts[0] ?? refusedPrompts[0];
        const src = asked !== undefined ? questionSource(qmLab, asked) : undefined;
        const failed = trace.find((e) => e.step.type === "error")?.step as { message: string } | undefined;
        const lastLine = !result.ok && result.traceback ? result.traceback.trim().split("\n").pop() ?? "" : "";
        qmRun = {
          id: `run-${Date.now().toString(36)}`,
          taskId: activeTab.id,
          ts: Date.now(),
          mode: qmLab.live ? "LIVE" : "REC",
          ...(lastLine && !failed ? { crashed: lastLine.slice(0, 300) } : {}),
          ...(failed ? { aiFailed: failed.message } : {}),
          cassetteId: qmCard.cassette,
          cardId: qmCard.id,
          prompts,
          refusedPrompts: refusedPrompts.length ? refusedPrompts : undefined,
          source: src?.kind,
          learnerText: src?.kind === "learner" ? src.text : undefined,
          replies: trace
            .filter((e) => e.step.type === "text")
            .map((e) => {
              const text = (e.step as { text: string }).text;
              return { turnId: e.turnId, source: e.source, text, hash: hashText(text) };
            }),
          calls: agentSession.callCount,
          newModelRequests: 0,
          sawCoroutine: /<coroutine object/.test(result.stdout),
        };
        const rec = qmRun;
        // The debug step's broken Run is evidence the board needs later, so it is
        // kept outside the capped Run history too.
        const brokenK = runTask.agentPanel === "debug" && isBrokenRun(rec) ? brokenKey(rec.taskId) : null;
        useStore.getState().agentLabUpdate(projectId, (l) => ({
          ...l,
          runs: [...(l.runs ?? []), rec],
          ...(brokenK && !l.milestones?.[brokenK] ? { milestones: { ...(l.milestones ?? {}), [brokenK]: rec } } : {}),
        }));
        // The Lab works on what this Run brought back (the replies, or the
        // broken Run's clues), so go there. A crash, or a Run that sent
        // nothing, stays on the code, where the console says what to fix.
        if (!rec.crashed && (rec.replies.length > 0 || brokenK)) setActiveTabId(PSEUDO_TAB.applab);
        // A Run that never reached grading (the AI didn't answer, or the
        // program stopped) says why on the Lab too. A graded Run sets it below.
        if (rec.aiFailed) setQmRunNote({ taskId: rec.taskId, text: rec.aiFailed });
        else if (rec.crashed) setQmRunNote({ taskId: rec.taskId, text: "your program stopped with an error. Read the red error on the code tab, fix that line, then Run again." });
      }
      const entries: ConsoleEntry[] = [];
      if (result.stdout) entries.push({ kind: "stdout", text: result.stdout, ts: Date.now() });
      if (result.stderr) entries.push({ kind: "stderr", text: result.stderr, ts: Date.now() });
      if (!result.ok && result.traceback && qmRun?.aiFailed) {
        // The AI didn't answer (our side, not the child's code): one calm line
        // with what to do, not an AIUnavailable traceback.
        entries.push({ kind: "info", text: `⚠️ ${qmRun.aiFailed}`, ts: Date.now() });
      } else if (!result.ok && result.traceback) {
        entries.push({
          kind: "traceback",
          text: result.traceback,
          code,
          language: "python",
          ts: Date.now(),
        });
        // Machine lessons: the sheet only says "Jammed"; the reason in plain
        // words sits under the traceback, in the one place output lives.
        const last = result.traceback.trim().split("\n").pop() ?? "";
        const plain = lesson?.pyMachine ? errorHint(/^Run stopped/.test(result.traceback) ? result.traceback : last, code) : null;
        if (plain) entries.push({ kind: "info", text: `💡 ${plain}`, ts: Date.now() });
      }

      // Quiz Master: the quiz preview shows what THIS Run wrote to quiz.json,
      // labelled with where the words came from (recording, fixture, none).
      if (isQuizMasterLesson(projectId)) {
        const qf = result.newFiles.find((f) => f.name === QUIZ_FILE);
        if (qf) {
          const trace = agentSession?.trace ?? [];
          const src: ReplySource = !trace.length ? "none" : trace.some((e) => e.source === "fixture") ? "fixture" : qmRun?.mode === "LIVE" ? "live" : "recorded";
          const rec = quizRecord(new TextDecoder().decode(qf.bytes), activeTab.id, src);
          useStore.getState().agentLabUpdate(projectId, (l) => ({ ...l, quiz: rec }));
        }
        // M7 L2's rules file, kept so the recap can show what the child saved.
        const rf = result.newFiles.find((f) => f.name === RULES_FILE);
        if (rf) {
          const rules = { ts: Date.now(), text: new TextDecoder().decode(rf.bytes) };
          useStore.getState().agentLabUpdate(projectId, (l) => ({ ...l, rules }));
        }
      }

      // Save new files as outputs
      for (const f of result.newFiles) {
        const dataUrl = uint8ToDataUrl(f.bytes, f.mimeType);
        if (f.mimeType.startsWith("image/")) {
          entries.push({ kind: "image", name: f.name, dataUrl, ts: Date.now() });
        } else if (f.mimeType === "application/pdf") {
          // Carry the bytes as a data URL so the console can offer an instant
          // ⬇ Download — the payoff moment must not depend on finding the
          // (collapsed) Output folder.
          entries.push({ kind: "pdf", name: f.name, dataUrl, ts: Date.now() });
          // G7: ALSO persist the payoff outside the ephemeral console entries —
          // they die on any clear/remount/navigation, but step 10 ("ship-it")
          // still needs the ⬇. Small PDFs keep their dataUrl in the store
          // (localStorage); big ones park the bytes in the session cache and
          // persist just {name, ts} (the durable chip then uses the cache or
          // the saved Output asset URL).
          if (dataUrl.length <= PDF_PERSIST_MAX_CHARS) {
            setLastPdf(projectId, { name: f.name, ts: Date.now(), dataUrl });
          } else {
            bigPdfSessionCache.set(`${projectId}/${f.name}`, dataUrl);
            setLastPdf(projectId, { name: f.name, ts: Date.now() });
          }
        } else {
          entries.push({ kind: "info", text: `Saved: ${f.name} (${f.bytes.length} bytes)`, ts: Date.now() });
        }
        // Persist to the Output folder unless we can positively establish that
        // these exact bytes are the ones already stored under this name. A
        // same-name output does NOT establish that: the input loader prefers a
        // source asset over an output of the same name, so the program can
        // rewrite source content A while output B sits in storage; and a failed
        // replacement upload leaves an older same-name output in place. So the
        // comparison is against the hash recorded on the last SUCCESSFUL upload,
        // and anything unknown saves. See shouldPersist().
        const storedPresent = (project?.outputIds ?? []).some((id) => assets[id]?.filename === f.name);
        const storedHash = project?.outputHashes?.[f.name];
        if (!shouldPersist({ producedHash: f.contentHash, storedHash, storedPresent })) continue;
        try {
          const dataBase64 = uint8ToBase64(f.bytes);
          const r = await apiSaveOutput({
            projectId,
            filename: f.name,
            mimeType: f.mimeType,
            dataBase64,
            kind: f.mimeType === "application/pdf" ? "pdf" : f.mimeType.startsWith("image/") ? "image" : "other",
            source: "code-output",
          });
          // Every reconciled row, not just the returned one: any other alias
          // already in the cache still points at its old URL and would render
          // the pre-correction version in the Files panel.
          if (r.assets?.length) putAssets(r.assets); else putAsset(r.asset);
          addOutputToProject(projectId, r.asset.id);
          // Only after the upload RESOLVED: this hash is the promise that these
          // exact bytes are in storage, so it must never be recorded on a path
          // where the save threw.
          noteOutputHash(projectId, f.name, f.contentHash);
        } catch (e) {
          // The save may have replaced the stored object before failing -- the
          // teacher route uploads bytes BEFORE inserting the row, so a rejected
          // call does not mean storage is untouched. Whatever we believed about
          // this filename is no longer evidence; drop it so the next run saves
          // rather than trusting a hash that may now describe nothing.
          forgetOutputHash(projectId, f.name);
          console.warn("[run] failed to save output", f.name, e);
        }
      }
      setOutput((c) => [...c, ...entries]);

      // If task has a validator and the run passed → grade it. Grade the task
      // whose FILE actually ran (activeTab), NOT the focused tab: running from
      // the Concepts pseudo-tab used to look up a non-task id → the step graded
      // nothing and silently never completed.
      const activeTaskDef = lesson?.tasks.find((t) => t.id === activeTab.id);
      if (pyBlockTask) setWebCheckMsg(result.ok ? null : { ok: false, text: "Python hit an error. Read the red message in Output, fix that block, then Run again." });
      let pyVerdict: { ok: boolean; message?: string } | null = null;
      if (result.ok && activeTaskDef?.validator) {
        const verdict = await gradeSolution(activeTaskDef.validator, {
          stdout: result.stdout,
          // which tools actually executed, for tool_ran / tool_not_run
          toolsRan: agentSession?.ranTools,
          // The pixel ops (png_quadrants, png_diff_bands) only accept a subject
          // this run wrote, so a stale correct artifact can't carry a no-write run.
          producedNames: result.newFiles.map((f) => f.name),
          // Grade against the WHOLE post-run FS because a step legitimately
          // READS files earlier steps produced (assemble-page opens the four
          // sealed panels it did not write), so files_exist/png_valid must see
          // them. NOTE: this alone cannot establish that the CURRENT attempt
          // succeeded -- a correct artifact left by an earlier attempt is also
          // in here. Tying success to this run's own output is task 2
          // (semantic validation), a separate slice; runPython now reports
          // which files this execution produced (RunResult.newFiles).
          files: result.allFiles,
          code,
        });
        // Python blocks: the sheet is part of the grade (see sheetCheck).
        const sheetGoal = pyBlockTask ? (activeTaskDef as { pySheet?: { goal?: SheetGoal } }).pySheet?.goal : undefined;
        if (sheetGoal) {
          const answers = stdinAnswers ?? ((lesson as { pyMachine?: { answers?: string[] } } | undefined)?.pyMachine?.answers ?? []);
          const sheet = sheetCheck(result.stdout, result.inputs, sheetGoal, answers, code);
          // The sheet's reason names the child's actual mistake ("row 7 x 8 is
          // missing", "the call is INSIDE the def"); prefer it over the
          // validator's generic "your output is missing: x 10 =".
          if (!sheet.complete) {
            verdict.ok = false;
            verdict.message = sheet.why;
          } else if (!verdict.ok && !/INSIDE .*mouth|as ingredients|needs Anya's answers/.test(verdict.message ?? "")) {
            // Rows right, structure missing (e.g. no def yet): the validator's own
            // wording is written for older coders; say what is actually wrong.
            // (The def-structure ops already say exactly that, in kid words.)
            verdict.message = "the rows look right, but this step's new block is missing.";
          }
        }
        // Quiz Master lab gate: on top of the validator. A "check" step never
        // completes on a Run (only on an accepted judgment in the panel); the
        // others need the AI function to have actually run (and, for "repeat",
        // a prediction and three calls on one question).
        const qmKind = (activeTaskDef as { agentPanel?: AgentPanelKind }).agentPanel;
        let qmSilentMsg: string | null = null;
        // The Run did everything it can: passed, or passed and waits on a board answer.
        let qmRunDidItsPart = false;
        if (qmKind) {
          const g = agentGate(qmKind, qmRun, useStore.getState().projects[projectId]?.agentLab);
          if (!g.ok) {
            // A "board answer still needed" message only stands when the
            // step's own checks passed; otherwise the validator's message wins.
            // Other gate messages (nothing sent, no guess) are the more exact
            // ones and always win.
            const validatorOk = verdict.ok;
            verdict.ok = false;
            if (validatorOk || !g.pending) {
              verdict.message = g.message;
              verdict.op = undefined;
              // The Run did its part: say so, then what is next.
              if (g.pending) qmSilentMsg = `Your code worked. ${g.message}`;
              else if (g.silent) qmSilentMsg = g.message;
            }
            // Everything in this Run passed except a board answer (card 1, the
            // check, the diagnosis): the board completes the step from here.
            if (validatorOk && g.pending && qmRun) {
              qmRunDidItsPart = true;
              const waiting = qmRun.id, tid = activeTab.id;
              useStore.getState().agentLabUpdate(projectId, (l) => ({ ...l, pending: { ...(l.pending ?? {}), [tid]: waiting } }));
            }
          }
        }
        pyVerdict = verdict;
        // The Lab says the same thing the console does when this Run isn't
        // done (D4: step 3 with its print line gone, step 7 changed before
        // its first Run); a passing Run, or one waiting on the board, clears it.
        if (qmKind && qmRun) {
          const reason = (verdict.op === "stdout_regex" && activeTaskDef.failHint) || verdict.message || "your code ran, but it doesn't meet this step's goal.";
          // Step 7's broken Run is the Run the lesson asks for: its board's
          // "What happened?" explains it, so no note repeats it there.
          const expected = qmKind === "debug" && isBrokenRun(qmRun);
          setQmRunNote(verdict.ok || qmRunDidItsPart || expected ? null : { taskId: activeTab.id, text: qmSilentMsg ?? `not done yet: ${reason}` });
        }
        // The recap reads these milestones. A step that finishes on the board
        // (card 1, the check, the diagnosis) still has the Run that did its part.
        if ((verdict.ok || qmRunDidItsPart) && qmKind && qmRun) {
          // Durable evidence for the recap: the first passing Run of this step,
          // kept outside the capped Run history.
          const passed = qmRun;
          const key = milestoneKey.step(activeTab.id);
          useStore.getState().agentLabUpdate(projectId, (l) =>
            l.milestones?.[key] ? l : { ...l, milestones: { ...(l.milestones ?? {}), [key]: passed } });
        }
        if (verdict.ok) {
          stopTimer(projectId, activeTab.id);
          markTaskComplete(projectId, activeTab.id);
          unlockConcepts(activeTaskDef.conceptIds ?? [], projectId, activeTab.id);
          setOutput((c) => [
            ...c,
            { kind: "info", text: `✓ Task complete: ${activeTaskDef.title}`, ts: Date.now() },
          ]);
          // codeLab: carry the student forward like the image steps do — a
          // passing Run advances the rail/story to the next step (the editor
          // tab stays put so they can still admire their code).
          if (lesson?.sidebarMode === "codeLab" && activeTab.id === project?.currentTaskId) {
            const idx = lesson.tasks.findIndex((t) => t.id === activeTab.id);
            const nextT = lesson.tasks[idx + 1];
            // Python blocks: HOLD on the canvas after a pass, so the child sees
            // the finished homework sheet and Anya's reaction; the sheet's
            // "Next →" opens the next step's slides. Auto-advancing swapped the
            // canvas away before the payoff was ever seen.
            // Quiz Master lab steps hold too: the panel's result (honest
            // counters, the three-reply comparison) IS the step's payoff.
            const holdOnMachine = !!pyBlockTask || !!qmKind;
            if (nextT && !holdOnMachine) {
              selectTask(nextT.id);
              // hero-comic-studio (outputInRail): the step is DONE (code ran +
              // validator passed), so carry the student to the next step's
              // LabConcepts reader instead of stranding them on the finished file.
              // Gated to outputInRail so other codeLab lessons keep the tab put.
              // Inside `if (nextT)` → the last step (ship) never auto-advances.
              if (lesson.outputInRail) setActiveTabId(PSEUDO_TAB.concepts);
            }
          }
        } else if (pyBlockTask) {
          setWebCheckMsg({ ok: false, text: verdict.message ? `Not done yet: ${verdict.message} Fix it, then tap ▶ Run & Check again.` : "Not done yet. Peek at the 💡 hints, add the missing block, then tap ▶ Run & Check again." });
          setOutput((c) => [
            ...c,
            {
              kind: "info",
              // The "add the missing block" nudge only when a block IS missing (or
              // we can't say what is wrong); a named mistake says "Fix it".
              text: !verdict.message
                ? "Not done yet. Your code ran, but it doesn't meet this step's goal. Peek at the 💡 hints, add the missing block, then Run again."
                : /block is missing/.test(verdict.message)
                  ? `Not done yet: ${verdict.message} Peek at the 💡 hints, add it, then Run again.`
                  : `Not done yet: ${verdict.message} Fix it, then tap ▶ Run & Check again.`,
              ts: Date.now(),
            },
          ]);
        } else if (lesson?.sidebarMode === "codeLab") {
          // Visible failure nudge, the old path silently showed nothing when a
          // validator failed, so a gameable/near-miss run looked like success.
          // Scoped to codeLab so classic editor lessons keep their prior
          // (silent-on-fail) behavior, this stays additive.
          setOutput((c) => [
            ...c,
            {
              kind: "info",
              // A failed regex cannot explain itself; the step's own hint can.
              text: qmSilentMsg ?? (qmKind
                ? `Not done yet: ${(verdict.op === "stdout_regex" && activeTaskDef.failHint) || verdict.message || "your code ran, but it doesn't meet this step's goal."}`
                // Quiz Master lessons have no ✨ AI helper (hideAi), so never point at it.
                : `Not done yet, ${(verdict.op === "stdout_regex" && activeTaskDef.failHint) || verdict.message || "your code ran, but it doesn't meet this step's goal."}${isQuizMasterLesson(projectId) ? " Fix it, then Run again." : " Tap ✨ AI next to Run if you want help, then Run again."}`),
              ts: Date.now(),
            },
          ]);
        }
      } else if (result.ok && !activeTaskDef?.validator && !(activeTaskDef as { agentPanel?: string } | undefined)?.agentPanel) {
        // No validator → run-success counts (never for a Quiz Master lab step,
        // whose completion is gated above or by the panel)
        stopTimer(projectId, activeTab.id);
        markTaskComplete(projectId, activeTab.id);
        unlockConcepts(activeTaskDef?.conceptIds ?? [], projectId, activeTab.id);
      }
      // The teacher sees this run (the console is screen state): passed, not
      // yet, or the error, with the end of what it printed.
      if (activeTaskDef) {
        noteCodeRun(projectId, activeTab.id, {
          ok: !result.ok ? false : pyVerdict ? pyVerdict.ok : activeTaskDef.validator ? null : true,
          out: [result.stdout, result.stderr].filter(Boolean).join("\n"),
          error: result.ok ? undefined : errorLine(result.traceback),
          note: pyVerdict && !pyVerdict.ok ? pyVerdict.message : undefined,
        });
      }
      if (pyBlockTask) {
        setPyRun((prev) => ({
          id: (prev?.id ?? 0) + 1,
          stdout: result.stdout,
          ok: result.ok,
          traceback: result.traceback,
          errorLine: tracebackLine(result.traceback),
          inputs: result.inputs,
          passed: pyVerdict ? pyVerdict.ok : null,
          reaction: pyBlockTask.success,
          note: pyVerdict && !pyVerdict.ok ? `Not done yet: ${pyVerdict.message ?? "the program ran, but this step wants something more."}` : undefined,
        }));
      }
    } catch (e: any) {
      setOutput((c) => [...c, { kind: "stderr", text: e?.message ?? "run failed", ts: Date.now() }]);
    } finally {
      // Withdraw the agent runtime. getPyodide() is a tab-wide SINGLETON, so
      // without this an agent lesson leaves `classlab` in sys.modules and seven
      // names bound for every lesson the child opens next in the same tab.
      // Nothing collides today — but that is the guarantee the Blockly plugin
      // had the day before it broke production for every teacher, and this is
      // the cheap way to make it an invariant instead.
      //
      // In `finally`, so a crashed Run cleans up too, and inside its own guard
      // because a cleanup failure must never replace the child's real error.
      if (installedAgentRuntime) {
        try {
          await uninstallAgentRuntime(await getPyodide());
        } catch (e) {
          console.warn("[run] agent runtime cleanup failed:", e);
        }
      }
      setRunning(false);
    }
  }

  // Quick-action modal state, shared between the FAB and the per-step CTA
  // buttons rendered by LessonSidebar.
  const [fabOpen, setFabOpen] = useState<"image" | "video" | "code" | "upload" | "character-sheet" | null>(null);
  // Module 7's Ghost Map (cta.action "ghost-map"): the task whose map is open.
  const [ghostMapTask, setGhostMapTask] = useState<LessonTask | null>(null);
  // When an image step declares cta.saveAs (e.g. "hero.png"), force the wizard to
  // that filename so downstream code steps can open it by a stable name.
  const [forcedImageName, setForcedImageName] = useState<string | null>(null);
  // The generate-wizard idea box, pre-seeded from a task's promptTemplate with
  // the Character Sheet filled in (so the hero/strip look like THEM). null = off.
  const [forcedSeedIdea, setForcedSeedIdea] = useState<string | null>(null);
  // Remix source pre-selected from cta.sourceAsset (e.g. the student's own
  // hero.png feeds the strip generation -> likeness locked). null = off.
  const [forcedSourceUrls, setForcedSourceUrls] = useState<string[] | null>(null);
  // The learner's PREVIOUS words for this file (make it again / retry after a
  // failure), so the wizard reopens with their prompt, not the template.
  const [forcedSeedPrompt, setForcedSeedPrompt] = useState<{ prompt: string; aspect?: string } | null>(null);
  // The task whose Character Sheet capture modal is open (cta.action "character-sheet").
  const [characterTask, setCharacterTask] = useState<LessonTask | null>(null);
  const [quizTask, setQuizTask] = useState<LessonTask | null>(null);

  function handleTaskCta(action: string, task: LessonTask) {
    switch (action) {
      case "image": {
        setForcedImageName(task.cta?.saveAs ?? null);
        // Seed the wizard's idea box from the task's promptTemplate, filling the
        // Character Sheet placeholders so the art looks like THIS student's hero.
        // If the sheet is missing values (step 1 skipped), do NOT seed — a blank
        // box beats a prompt with literal {hero_name} braces in it.
        const tmpl = task.cta?.promptTemplate;
        const filled = tmpl ? fillTemplate(tmpl, project?.characterSheet ?? {}) : null;
        setForcedSeedIdea(filled && !/\{[a-z_]+\}/.test(filled) ? filled : null);
        // Resolve cta.sourceAsset ("hero.png") to a public URL fal can fetch:
        // prefer the student's NEWEST generated/uploaded asset by that name,
        // else the lesson's bundled seed (absolute URL). No match -> no seed.
        const wantSrc = task.cta?.sourceAsset;
        if (wantSrc) {
          // The learner's ACCEPTED picture by that name, else the newest, else
          // the lesson's bundled seed (absolute URL). No match -> no seed.
          const chosenId = project ? preferredAssetId(project, artAssets, wantSrc) : null;
          const seed = lesson?.seedAssets?.find((sa) => sa.filename === wantSrc);
          const url = chosenId && assets[chosenId]
            ? assets[chosenId].public_url
            : seed ? new URL(seed.url, window.location.origin).href : null;
          setForcedSourceUrls(url ? [url] : null);
        } else {
          setForcedSourceUrls(null);
        }
        // Making it again (or retrying after a failure) brings THEIR last words
        // back, not the template: a failure used to throw the prompt away.
        const prev = task.cta?.saveAs ? project?.artRequests?.[task.cta.saveAs] : undefined;
        setForcedSeedPrompt(prev ? { prompt: prev.prompt, aspect: prev.aspectRatio } : null);
        setFabOpen("image");
        return;
      }
      case "character-sheet": setCharacterTask(task); setFabOpen("character-sheet"); return;
      case "ghost-map": setGhostMapTask(task); return;
      case "video":  setFabOpen("video"); return;
      case "upload": setFabOpen("upload"); return;
      case "code":   setFabOpen("code"); return;
      case "applab":
        // App Lab pseudo-tab, Blockly-based projects (Grade 1-3+).
        // Routed to PSEUDO_TAB.applab once the engine ships in Phase 1.
        setActiveTabId(PSEUDO_TAB.applab);
        return;
      case "design":
      case "whiteboard":
        // V2, open coming-soon modal
        return;
      case "watch-video":
        if (!task.cta?.videoUrl) return;
        setLabConcepts({
          kind: "video",
          title: task.title,
          videoUrl: task.cta.videoUrl,
          poster: task.cta.videoPoster,
          projectId,
          taskId: task.id,
        });
        setActiveTabId(PSEUDO_TAB.concepts);
        return;
      case "quiz":
        if (!task.quiz) return;
        if (useLegacyPopups) {
          setQuizTask(task);
        } else {
          setLabConcepts({
            kind: "quiz",
            quiz: task.quiz,
            conceptIds: task.conceptIds,
            projectId,
            taskId: task.id,
            onCompleted: () => {
              stopTimer(projectId, task.id);
              markTaskComplete(projectId, task.id);
              unlockConcepts(task.conceptIds ?? [], projectId, task.id);
            },
          });
          setActiveTabId(PSEUDO_TAB.concepts);
        }
        return;
      case "open-editor":
        // Open + focus the code tab whose id matches the task id (if any).
        // A Quiz Master card-lab step starts on its board in the Lab tab, with
        // its code tab open beside it (the board's band opens the code).
        if (allFiles.some((t) => t.id === task.id)) {
          if (labFor(projectId) && (task as { agentPanel?: string }).agentPanel) {
            setOpenTabIds((prev) => (prev.includes(task.id) ? prev : [...prev, task.id]));
            setActiveTabId(PSEUDO_TAB.applab);
          } else openTab(task.id);
        }
        return;
      case "open-file": {
        // runtime:"web" — open + focus the project-level file named by
        // cta.openFile (tab id === file name).
        const name = task.cta?.openFile;
        if (name && allFiles.some((t) => t.id === name)) openTab(name);
        return;
      }
      case "next": {
        // A gated quick check that is not cleared: complete nothing, and show
        // the page the check is on instead.
        if (lesson?.quickCheck === "gate" && task.theory?.check && !isCheckCleared(projectId, task.id)) {
          setActiveTabId(PSEUDO_TAB.concepts);
          return;
        }
        // Advance to the next task. A "next" step is a teach/read page (no
        // block canvas), so mark it done + unlock its concepts here too — the
        // rail Continue button then records real progress (completion + concept
        // unlocks move the header counters), not just navigation.
        if (!task.blockCanvas) {
          stopTimer(projectId, task.id);
          markTaskComplete(projectId, task.id);
          unlockConcepts(task.conceptIds ?? [], projectId, task.id);
        }
        const idx = lesson?.tasks.findIndex((t) => t.id === task.id) ?? -1;
        const nextTask = lesson?.tasks[idx + 1];
        if (nextTask) selectTask(nextTask.id);
        return;
      }
      case "download-app": {
        // runtime:"web" ship: assemble the student's files into ONE
        // self-contained .html and download it (a real app they can keep +
        // open anywhere), THEN ship to Portfolio like visit-portfolio does.
        const webFiles: WebFile[] = (lesson?.files ?? []).map((f) => ({
          name: f.name,
          language: f.language,
          text: project?.codeBuffers[f.name] ?? "",
        }));
        // Filled like the phone (a child who skipped the pick must not ship a
        // literal "{planner_title}").
        downloadWebApp(previewFiles(webFiles), project?.characterSheet?.planner_title);
        stopTimer(projectId, task.id);
        markTaskComplete(projectId, task.id);
        unlockConcepts(task.conceptIds ?? [], projectId, task.id);
        markProjectComplete(projectId);
        void saveProject(projectId).finally(() => navigate("/portfolio"));
        return;
      }
      case "visit-portfolio": {
        // Final-step CTA: mark the step done + the whole project as shipped
        // (so it appears in /portfolio with completedAt set), then route.
        // CRITICAL: await saveProject before navigating, otherwise the
        // PortfolioPage's apiListStates() fetch races the 500ms debounced
        // save and the kid lands on an empty portfolio.
        stopTimer(projectId, task.id);
        markTaskComplete(projectId, task.id);
        unlockConcepts(task.conceptIds ?? [], projectId, task.id);
        markProjectComplete(projectId);
        void saveProject(projectId).finally(() => navigate("/portfolio"));
        return;
      }
    }
  }

  // Console / Notes panel height, draggable via ResizeHandle. COLLAPSED by
  // default: only the bottom tab strip shows; the kid (or older student)
  // expands it by clicking a tab or dragging the handle. Just 32px so the
  // tab strip is visible but the content area is hidden until wanted.
  // Storage key is -v2 so the old default (192, auto-saved before this
  // change) doesn't override the new collapsed default.
  const COLLAPSED_CONSOLE_H = 32;
  // ALWAYS start collapsed. This used to restore the saved height, so any value
  // over 80 reopened the drawer on every lesson, for ever — and the old
  // run-start auto-expand wrote 220 into every teacher's browser without them
  // ever asking for it. That is why the console still "showed open" for
  // teachers after the auto-expand itself was removed: the damage was already
  // persisted in localStorage and kept restoring itself.
  //
  // The dragged height is still remembered — as the height to reopen AT, not as
  // a reason to be open. Opening is now always a deliberate act.
  const [consoleHeight, setConsoleHeight] = useState<number>(COLLAPSED_CONSOLE_H);
  // Console tab badge = entries the child has NOT seen yet (normal console UX):
  // everything logged while the drawer was open counts as read.
  const [consoleSeen, setConsoleSeen] = useState(0);
  const consoleOpenNow = consoleHeight > 80 && bottomTab === "console";
  useEffect(() => {
    if (consoleOpenNow || consoleEntries.length < consoleSeen) setConsoleSeen(consoleEntries.length);
  }, [consoleOpenNow, consoleEntries.length, consoleSeen]);
  const consoleUnread = consoleOpenNow ? 0 : consoleEntries.length - consoleSeen;
  // Python-blocks machine lessons: the rail's Live preview band is an empty
  // slot; PyBlockLab portals the homework sheet into it (its live-run and
  // answer state stay inside PyBlockLab).
  const [pySheetSlot, setPySheetSlot] = useState<HTMLDivElement | null>(null);
  const preferredExpandedH = useRef<number>(
    (() => {
      if (typeof window === "undefined") return 220;
      const saved = Number(localStorage.getItem("classlab-console-h-v2"));
      return saved && saved > 80 ? saved : 220;
    })(),
  );
  useEffect(() => {
    // Persist only a real expand, so a collapse never overwrites the remembered
    // height with 32 (which would lose the teacher's sizing on the next open).
    if (typeof window !== "undefined" && consoleHeight > 80) {
      preferredExpandedH.current = consoleHeight;
      localStorage.setItem("classlab-console-h-v2", String(consoleHeight));
    }
  }, [consoleHeight]);
  // Bottom drawer open/close. The drawer is an OVERLAY (floats over the content
  // instead of squeezing it), so the only way to collapse it is the tab: click
  // a tab to open it to a comfy height; click the already-open tab to close.
  const toggleBottomPanel = (tab: "console" | "problems" | "tips") => {
    if (consoleHeight > 80 && bottomTab === tab) {
      setConsoleHeight(COLLAPSED_CONSOLE_H); // clicking the open tab collapses it
    } else {
      setBottomTab(tab);
      // Reopen at whatever height they last dragged it to, not a fixed 220.
      if (consoleHeight < 80) setConsoleHeight(preferredExpandedH.current);
    }
  };

  // P0: mirror Blockly (Web Worker) run status + errors into the shared console
  // stream so the bottom Console shows block-run output too. AppLabPanel's
  // onStatus (which worker.ts funnels every load/timeout/{type:error}/done
  // through) calls onConsole → here. Pop the console open on run-start / error
  // so the child sees output land; the stage-header banner still fires too.
  const pushBlocklyConsole = useCallback((e: ConsoleEntry) => {
    setOutput((c) => [...c, e]);
    // Select the tab so that OPENING the drawer lands on the right one — but do
    // NOT expand it. Every Blockly run emits an "▶️ Running…" info line, so
    // expanding here made the console shove itself open on EVERY run of EVERY
    // block lesson (Hawkeye, World Cup, Robo…), including the many where the
    // console is not part of the lesson at all: the stage is what the child
    // watches, and the drawer overlays it.
    //
    // Nothing is hidden by this. A real crash still raises the ⚠️ Problems tab
    // (it only renders when problemEntries is non-empty) with a count badge, the
    // 💻 Console tab carries its own entry-count badge, and the stage-header
    // banner fires independently. The child (or teacher) opens the drawer when
    // they want it — which is the behaviour everywhere else: the web-lesson run
    // path sets the tab without expanding too. The one place expanding IS right
    // is the Python codeLab run, where the output IS the lesson; that path has
    // its own expand and is untouched.
    if ((e.kind === "info" && e.text.startsWith("▶️")) || e.kind === "stderr" || e.kind === "traceback") {
      setBottomTab("console");
    }
  }, []);

  // First-time intro overlay, driven by project.introSeen, which is
  // PER NAMESPACE (sandbox vs each room vs each student). A teacher who
  // saw the story in sandbox still gets it when she enters a new room.
  // Reset by resetProject() so the project's Refresh CTA replays it.
  const markIntroSeen = useStore((s) => s.markIntroSeen);
  const [introOpen, setIntroOpen] = useState(false);
  // Set true once loadProject settles (see mount effect). Gating the intro
  // decision on this prevents the Safari student-view flash where the overlay
  // opened on optimistic local state and then closed when server progress
  // arrived.
  const [stateReady, setStateReady] = useState(false);

  // Quiz Master: each step starts with a clean console. Output from an earlier
  // step (the debug step's deliberately wrong reply, old warnings) must not sit
  // beside later teaching. The first render is skipped so a load-time warning
  // (e.g. saved files failing to load) is never wiped.
  const qmPrevTaskRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const cur = project?.currentTaskId;
    const prev = qmPrevTaskRef.current;
    qmPrevTaskRef.current = cur;
    if (!isQuizMasterLesson(projectId) || prev === undefined || prev === cur) return;
    setOutput([]);
  }, [project?.currentTaskId, projectId]);

  // comic-code (outputInRail): mirror a freshly GENERATED image (hero.png /
  // strip.png) into the Output rail, so an AI-image step SHOWS its result there,
  // like a code step shows its run output. Baseline the existing assets once
  // state is loaded (so a reload doesn't re-dump old art); only assets added
  // AFTER that push a preview entry into the console.
  const surfacedAssetsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!lesson?.outputInRail || !stateReady) return;
    const ids = project?.assetIds ?? [];
    if (surfacedAssetsRef.current === null) { surfacedAssetsRef.current = new Set(ids); return; }
    const seen = surfacedAssetsRef.current;
    const freshImgs = ids
      .filter((id) => !seen.has(id))
      .map((id) => assets[id])
      .filter((a): a is NonNullable<typeof a> => !!a && /\.(png|webp|jpe?g|gif)$/i.test(a.filename));
    ids.forEach((id) => seen.add(id));
    if (freshImgs.length > 0) {
      setOutput((c) => [
        ...c,
        ...freshImgs.map((a) => ({ kind: "image" as const, name: a.filename, dataUrl: a.public_url, ts: Date.now() })),
      ]);
    }
  }, [project?.assetIds, assets, lesson?.outputInRail, stateReady]);

  // comic-code (outputInRail): while an AI image is generating (the modal closes
  // immediately, so the ~5-10s network wait has no feedback in the rail the child
  // is watching), show a transient "drawing…" line in the Output rail; clear it
  // when the generation finishes (store.finishGeneration removes the pending row).
  const genMsgShownRef = useRef(false);
  useEffect(() => {
    if (!lesson?.outputInRail) return;
    const rows = (pendingGenerations ?? []).filter((g) => g.projectId === projectId);
    const active = rows.some((g) => !g.error); // still drawing (no error yet)
    // "Drawing…" shows only while ACTIVELY generating; clears the instant a gen
    // finishes OR fails (a failed row keeps .error set, so active flips false).
    // A FAILURE is not a console line any more: it is the ArtCheckCard above the
    // console, which stays until the learner retries, changes the words, takes
    // the sample or dismisses it (the old line self-erased with the row).
    if (active && !genMsgShownRef.current) {
      genMsgShownRef.current = true;
      setOutput((c) => [...c, { kind: "info", text: "✨ Drawing your picture… this can take a minute.", ts: Date.now() }]);
    } else if (!active && genMsgShownRef.current) {
      genMsgShownRef.current = false;
      setOutput((c) => c.filter((e) => !(e.kind === "info" && typeof e.text === "string" && e.text.startsWith("✨ Drawing your picture"))));
    }
  }, [pendingGenerations, lesson?.outputInRail, projectId]);

  // Teacher key (🗝️) role gate — VERIFIED teacher/admin only, resolved once. Only
  // bother when the lesson actually authored an intendedSolution (the key's
  // content); every other lesson skips the whoami and never shows a key. A /play
  // student early-returns → stays false, so a student never sees the key button.
  const [teacherKeyAllowed, setTeacherKeyAllowed] = useState(false);
  useEffect(() => {
    // teacherNote counts as key content too: a solution-less step with only a
    // facilitation note still shows the 🗝️ (the popover then holds just the note).
    // So do solutionBlocks / teacherKey: they ARE what the BlockLab key shows, and
    // a block lesson with neither intendedSolution nor teacherNote (the
    // Times-Table Machine) otherwise never got its key. No other lesson flips.
    if (!lesson?.tasks?.some((t) => t.intendedSolution || t.teacherNote || (t as { solutionBlocks?: unknown }).solutionBlocks || (t as { teacherKey?: unknown }).teacherKey)) return;
    if (isStudentSession()) return;
    if (computeBypass()) { setTeacherKeyAllowed(true); return; }
    let alive = true;
    apiWhoami().then((w) => { if (alive) setTeacherKeyAllowed(w.allowed); }).catch(() => { if (alive) setTeacherKeyAllowed(false); });
    return () => { alive = false; };
  }, [lesson]);

  // Teacher gate for FOCUS-mode lessons' per-slide notes. SEPARATE from
  // teacherKeyAllowed (which requires TASK-level key content — candy's notes are
  // per-BEAT, so that gate never flips true here), and kept separate on purpose
  // so enabling notes never surfaces the 🗝️ quiz-answer key. Same teacher check:
  // a /play student is locked out; a verified teacher (or ?bypass=on / dev)
  // passes. Only runs for a focusMode lesson, so no other project pays a whoami.
  const [focusTeacherAllowed, setFocusTeacherAllowed] = useState(false);
  useEffect(() => {
    if (!lesson?.focusMode) return;
    if (isStudentSession()) return;
    if (computeBypass()) { setFocusTeacherAllowed(true); return; }
    let alive = true;
    apiWhoami().then((w) => { if (alive) setFocusTeacherAllowed(w.allowed); }).catch(() => { if (alive) setFocusTeacherAllowed(false); });
    return () => { alive = false; };
  }, [lesson]);

  useEffect(() => {
    // Wait until the real project state is loaded before deciding, otherwise
    // we'd open on optimistic "fresh" state and flash closed when the server
    // says the student already saw it.
    if (!project || !stateReady) return;
    const fresh = (project.completedTaskIds?.length ?? 0) === 0 && !project.introSeen;
    // ONLY ever OPEN from this effect; never auto-close. Closing is owned by
    // the user (Skip / Let's start → markIntroSeen). A background project
    // update that flips `fresh` to false must NOT yank an open overlay shut.
    // Re-opening after a reset still works: resetProject() clears introSeen,
    // `fresh` becomes true again, and this re-runs to open it.
    if (fresh) setIntroOpen(true);
  }, [project?.introSeen, project?.completedTaskIds?.length, project, stateReady]);
  // The "getting ready" cover below lifts after 8 s even if the load never answers: a teacher's request()
  // has no timeout, and a covered lesson is worse than a story card that arrives late.
  const [holdExpired, setHoldExpired] = useState(false);
  useEffect(() => {
    setHoldExpired(false);
    const t = setTimeout(() => setHoldExpired(true), 8000);
    return () => clearTimeout(t);
  }, [projectId]);
  // Manual story replay (📖 in SproutSidebar OR 🎬 button in the TopNav next
  // to the lesson title), bypasses the once-only gate above so the intro can
  // be re-watched at any point of progress. The TopNav button writes to the
  // store's ephemeral replayIntroFor; we mirror it into the local flag so the
  // existing mount condition / onClose plumbing keeps working unchanged.
  const [storyReplay, setStoryReplay] = useState(false);
  const replayIntroFor = useStore((s) => s.replayIntroFor);
  const clearReplayIntro = useStore((s) => s.clearReplayIntro);
  useEffect(() => {
    if (replayIntroFor && replayIntroFor === projectId) {
      setStoryReplay(true);
      clearReplayIntro();
    }
  }, [replayIntroFor, projectId, clearReplayIntro]);

  // K-2 auto-narration: when the current task changes (and the splash isn't
  // mid-flight), have Concy speak the title + instructions. Non-readers can
  // play independently without tapping 🔊 Read aloud on every step. Cancels
  // in-flight speech on switch/unmount so we never queue stale utterances.
  useEffect(() => {
    if (!lesson || !project?.currentTaskId) return;
    if (introOpen) return; // splash plays its own video; skip narration
    if (!isK2AgeBand(lesson.ageBand)) return;
    const t = lesson.tasks.find((x) => x.id === project.currentTaskId);
    if (!t) return;
    const text = t.instructions ? `${t.title}. ${t.instructions}` : t.title;
    let cancelled = false;
    void import("@/lib/voice").then(({ speak, cancel }) => {
      if (cancelled) return;
      cancel();
      // Tiny delay so back-to-back task switches don't pile up.
      setTimeout(() => { if (!cancelled) void speak(text).catch(() => {}); }, 80);
    });
    return () => {
      cancelled = true;
      void import("@/lib/voice").then(({ cancel }) => cancel());
    };
  }, [lesson, project?.currentTaskId, introOpen]);

  // Keep LabConcepts IN SYNC with the active step. When the kid moves to a
  // step that has theory, the LabConcepts tab auto-loads that step's
  // concept, so switching to the tab always shows the concept for the
  // step you're on (no more stale empty state). Only swaps when the
  // concept actually differs, so it doesn't fight the kid scrolling a
  // video/quiz within the same task.
  const currentTaskIdForSync = project?.currentTaskId;
  useEffect(() => {
    if (!lesson || !currentTaskIdForSync) return;
    const t = lesson.tasks.find((x) => x.id === currentTaskIdForSync);
    if (!t) return;
    // Always keep a LabConcepts entry for the current step, real beats if it
    // has them, else a simple title slide (title + what-to-do), so the
    // LabConcepts "of N" count always matches the step count.
    setLabConcepts((prev) => {
      if (prev && prev.taskId === t.id) return prev; // already in sync
      if (isActivityStep(t)) {
        return { kind: "activity", activityType: activityTypeOf(t), title: t.title, instructions: t.instructions, projectId, taskId: t.id };
      }
      // a Studio puzzle with no slides (Teach the Machine) is the same kind of step: its work is in the workspace tab
      const isStudio = t.stageType === "doodle" && !t.theory?.beats?.length;
      const isBuild = (!!t.blockCanvas || isStudio) && !t.theory?.beats?.length;
      return {
        kind: "theory",
        theory: t.theory ?? { title: t.title, body: t.instructions ?? "" },
        conceptIds: t.conceptIds,
        introducesConcept: t.introducesConcept,
        projectId,
        taskId: t.id,
        // Block-canvas step viewed in the reader → a compact "build step" card
        // (goal + go-to-canvas), not the bare title fallback.
        ...(isBuild ? { buildStep: true, goal: t.whatYoullLearn ?? t.instructions, onBuild: () => setActiveTabId(PSEUDO_TAB.applab), ...(isStudio ? { buildWhere: (lesson.railTeacherBrief ? "lab" : "studio") as "lab" | "studio" } : {}) } : {}),
      };
    });
    // Every Tiny step plays its LabConcepts beats first in the center; the
    // last beat's "Let's try!" then switches to BlockLab, teaching and
    // activity live in ONE step (the Robo model).
    // Gated to lessons that use teach steps so Robo (no teach steps) is
    // untouched and keeps its own no-auto-sync flow.
    // Land each step on the right center tab, on step change only (deps below),
    // never on tab clicks — so it can't yank the kid off their canvas mid-step.
    // A block step → the canvas (BlockLab); a teach/story/concept step → its
    // LabConcepts reader. Applies to lessons that use teach steps (Tiny) OR block
    // steps (planner-blocks); Robo (neither) keeps its own no-auto-sync flow.
    // Typed graduation step: seed its buffer ONCE, on arrival, from the child's
    // own block-generated program (first listed source with a buffer), else the
    // authored starterCode. Their program, in the real editor.
    if (t.seedFromTask) {
      const bufs = useStore.getState().projects[projectId]?.codeBuffers ?? {};
      if (bufs[t.id] === undefined) {
        const src = t.seedFromTask.map((id) => bufs[id]).find((c) => typeof c === "string" && c.trim().length > 0);
        const seed = src ?? t.starterCode;
        if (seed !== undefined) setCode(projectId, t.id, seed);
      }
    }
    // A Python-blocks step with slides lands on its slides first (see above). A
    // Doodle step with NO slides is all board (Teach the Machine L1 "Find the
    // wrong answer", 2026-11-12): it lands in Studio, as the lesson-load routing
    // already does, never on an empty LabConcepts.
    const onBlockStep = (!!t.blockCanvas && !(lesson.runtime !== "web" && t.theory?.beats?.length))
      || (t.stageType === "doodle" && !t.theory?.beats?.length);
    const usesTeachOrBlocks = lesson.stage === "doodle" || lesson.tasks.some((x) => x.stageType === "teach" || !!x.blockCanvas);
    // browsingConceptsRef is set by the reader's ‹ › arrows/dots (loadAt): the
    // child chose to PAGE within the reader, so honor the concepts tab instead
    // of yanking them onto the canvas. Consume-once — a later real step change
    // (rail selection / primary button) has the flag false and lands normally.
    // (Previously the flag was written but never read — arrowing onto any block
    // step force-flipped to the canvas, the erratic-arrow bug.)
    if (browsingConceptsRef.current) {
      browsingConceptsRef.current = false;
    } else if (onBlockStep) {
      setWebCheckMsg(null);
      setActiveTabId(PSEUDO_TAB.applab);
    } else if (usesTeachOrBlocks) {
      setActiveTabId(PSEUDO_TAB.concepts);
    }
  }, [lesson, currentTaskIdForSync, projectId]);

  // A Studio/Lab puzzle with no slides (Teach the Machine, K-2): the step's format IS the puzzle (the board in the
  // centre, the picture AI's TV in the rail). LabConcepts has no slide for it; the reader's fallback there is a
  // document-style card ("Lab puzzle … Go to Lab"), which is not a format this grade group uses (Suneet 2026-11-18).
  // So LabConcepts never rests on such a step: opening that tab on it, or paging onto it with the reader's ‹ ›,
  // lands on the puzzle. (Layout effect: the card is never painted.) Block-canvas lessons keep their build card.
  useLayoutEffect(() => {
    if (activeTabId !== PSEUDO_TAB.concepts || !lesson) return;
    const t = lesson.tasks.find((x) => x.id === currentTaskIdForSync);
    if (t && t.stageType === "doodle" && !t.theory?.beats?.length) setActiveTabId(PSEUDO_TAB.applab);
  }, [activeTabId, lesson, currentTaskIdForSync]);

  // Keep the live phone preview showing the LATEST built app on every step —
  // including teach steps ("watch it come alive") and the ship-it "look what you
  // built" payoff. WebBlockLab only re-renders the preview on BLOCK steps (on
  // block change), so on a teach step the phone would otherwise sit on stale/
  // blank glass. Re-assemble the saved code buffers and re-run on step change
  // AND on buffer change: this used to read codeBuffers via getState() with the
  // buffers missing from the deps, so a buffer edit never refreshed the preview
  // (H2). Now it subscribes via the reactive `project` selector; the 250ms
  // debounce coalesces per-keystroke/per-nudge writes, and PhonePreview's
  // doc-hash makes an unchanged re-run a no-op — so no remount storm, no loop
  // (this effect only READS buffers, it never writes them).
  const webCodeBuffers = lesson?.runtime === "web" ? project?.codeBuffers : undefined;
  useEffect(() => {
    if (lesson?.runtime !== "web") return;
    const bufs = webCodeBuffers ?? {};
    const webFiles: WebFile[] = (lesson.files ?? []).map((f) => ({ name: f.name, language: f.language, text: bufs[f.name] ?? "" }));
    if (webFiles.every((f) => !f.text)) return; // nothing built yet
    const t = window.setTimeout(() => {
      void phonePreviewRef.current?.run(previewDoc(webFiles)).catch(() => {});
    }, 250);
    return () => window.clearTimeout(t);
  }, [lesson, currentTaskIdForSync, projectId, webCodeBuffers]);


  // auto-complete the `pick-pet` task. They did the work, the lesson should
  // reflect it without an extra "I did it" tap. If pick-pet is the active
  // task, advance to the next task too.
  const petSpriteUrl = project?.appLabProjects?.[projectId]?.petSpriteUrl;
  useEffect(() => {
    if (!lesson || !petSpriteUrl) return;
    const pickTask = lesson.tasks.find((t) => t.id === "pick-pet");
    if (!pickTask) return;
    const ps = useStore.getState().projects[projectId];
    if (ps?.completedTaskIds.includes(pickTask.id)) return;
    stopTimer(projectId, pickTask.id);
    markTaskComplete(projectId, pickTask.id);
    unlockConcepts(pickTask.conceptIds ?? [], projectId, pickTask.id);
    if (ps?.currentTaskId === pickTask.id) {
      const idx = lesson.tasks.findIndex((t) => t.id === pickTask.id);
      const next = lesson.tasks[idx + 1];
      if (next) {
        setCurrentTask(projectId, next.id);
        startTimer(projectId, next.id);
      }
    }
  }, [petSpriteUrl, lesson, projectId, markTaskComplete, unlockConcepts, stopTimer, setCurrentTask, startTimer]);

  // ── AI art: which assets exist by name, and which steps are art steps ──
  // (lib/artReview.ts decides the rail card and step completion from these.)
  const artAssets = useMemo(() => {
    const m: Record<string, ArtAssetRef | undefined> = {};
    for (const id of project?.assetIds ?? []) {
      const a = assets[id];
      if (a) m[id] = { id, filename: a.filename, url: a.public_url };
    }
    return m;
  }, [project?.assetIds, assets]);
  const artTasks: ArtTask[] = useMemo(
    () =>
      (lesson?.tasks ?? [])
        .filter((t) => t.cta?.action === "image" && !!t.cta.saveAs)
        .map((t) => ({
          id: t.id,
          filename: t.cta!.saveAs!,
          check: t.cta!.artCheck,
          hasSample: !!lesson?.seedAssets?.some((sa) => sa.filename === t.cta!.saveAs),
        })),
    [lesson],
  );

  // Auto-complete an image step once its target file (cta.saveAs) exists as a
  // real asset (generated or uploaded) — no extra "I did it" tap. Only touches
  // tasks that declare cta.saveAs (comic-demo-style image steps); every other
  // lesson is unaffected. Advances to the next step if it's the current one.
  useEffect(() => {
    if (!lesson) return;
    const ps = useStore.getState().projects[projectId];
    if (!ps) return;
    for (const t of lesson.tasks) {
      if (t.cta?.action !== "image" || !t.cta.saveAs) continue;
      if (ps.completedTaskIds.includes(t.id)) continue;
      // With an artCheck the step is done when the LEARNER kept a picture (the
      // rail card), not when a file by that name exists (lib/artReview.ts).
      const art = artTasks.find((a) => a.id === t.id) ?? { id: t.id, filename: t.cta.saveAs, hasSample: false };
      if (!artStepComplete(art, ps, artAssets)) continue;
      stopTimer(projectId, t.id);
      markTaskComplete(projectId, t.id);
      unlockConcepts(t.conceptIds ?? [], projectId, t.id);
      if (ps.currentTaskId === t.id) {
        const idx = lesson.tasks.findIndex((x) => x.id === t.id);
        const next = lesson.tasks[idx + 1];
        if (next) { setCurrentTask(projectId, next.id); startTimer(projectId, next.id); }
      }
    }
  }, [project?.assetIds, project?.acceptedArt, lesson, projectId, artAssets, artTasks, markTaskComplete, unlockConcepts, stopTimer, setCurrentTask, startTimer]);

  /** The lesson's bundled sample art as a real (local) asset row, so taking the
   *  sample completes the step and the code chain runs on it exactly as on a
   *  generated picture. Deterministic id; the row is rebuilt from the lesson on
   *  every load (assets aren't persisted), so it survives a reload wherever the
   *  project does. */
  const sampleAssetFor = useCallback((filename: string): LibraryAsset | null => {
    const seed = lesson?.seedAssets?.find((sa) => sa.filename === filename);
    if (!seed) return null;
    return {
      id: `seed-${projectId}-${filename}`,
      user_id: "",
      filename,
      storage_path: "",
      public_url: new URL(seed.url, window.location.origin).href,
      mime_type: "image/png",
      kind: "image",
      source: "upload",
      source_project_id: projectId,
      cost_cents: 0,
      metadata: { sample: true },
      created_at: new Date(0).toISOString(),
    };
  }, [lesson, projectId]);
  function takeSampleArt(task: LessonTask) {
    const filename = task.cta?.saveAs;
    if (!filename) return;
    const a = sampleAssetFor(filename);
    if (!a) return;
    putAsset(a);
    addAssetToProject(projectId, a.id);
    decideArt(projectId, a.id, "keep");
    acceptArt(projectId, filename, a.id);
    for (const g of pendingGenerations) {
      if (g.projectId === projectId && g.filename === filename && g.error) finishGeneration(g.id);
    }
  }
  useEffect(() => {
    for (const id of project?.assetIds ?? []) {
      if (!id.startsWith("seed-") || assets[id]) continue;
      const a = sampleAssetFor(id.slice(`seed-${projectId}-`.length));
      if (a) putAsset(a);
    }
  }, [project?.assetIds, assets, projectId, sampleAssetFor, putAsset]);

  // The rail card: a failure waiting for the learner, or a fresh picture to check.
  const failedGens: FailedGen[] = useMemo(
    () =>
      pendingGenerations
        .filter((g) => g.projectId === projectId && g.error)
        .map((g) => ({ id: g.id, filename: g.filename, error: g.error!, canRetry: !!g.request })),
    [pendingGenerations, projectId],
  );
  const railArtCard = lesson?.outputInRail && project ? artCard(artTasks, project, artAssets, failedGens, project.currentTaskId) : null;
  // Quiz Master lab (M7 L1): the rail panel follows the file being worked on,
  // else the current step.
  const qmLabCfg = labFor(projectId);
  // Lesson behaviour for EVERY Quiz Master lesson, with or without a card lab
  // (docked console, Finish refused while open).
  const qmLesson = isQuizMasterLesson(projectId);
  const qmPanelTask = qmLabCfg && lesson
    ? (lesson.tasks.find((t) => t.id === activeTabId && (t as { agentPanel?: string }).agentPanel)
      ?? lesson.tasks.find((t) => t.id === project?.currentTaskId && (t as { agentPanel?: string }).agentPanel))
    : undefined;
  const qmPanelKind = (qmPanelTask as { agentPanel?: AgentPanelKind } | undefined)?.agentPanel;
  // Rule book R2: the rail is the step list and the instruction only. Every
  // choice the child makes in a code step sits on the BOARD under the editor.
  const qmRailTaskId = qmLesson ? (lesson?.tasks.some((t) => t.id === activeTabId) ? activeTabId : project?.currentTaskId) : undefined;
  const qmHasQuiz = qmLesson && !!project?.agentLab?.quiz;
  const qmRepliesOk = qmPanelKind !== "check" && qmPanelKind !== "debug";
  const qmHasReplies = qmLesson && qmRepliesOk && !!project?.agentLab?.runs?.some((r) => r.taskId === qmRailTaskId && r.replies.length > 0);
  const qmCodeTabOpen = qmLesson && !!lesson?.tasks.some((t) => t.id === activeTabId);
  const qmConsoleVisible = qmCodeTabOpen;
  // A card-lab step (L1) has its board in the Lab tab, so its code tab is the
  // code alone, full height. For lessons without a card lab, the code tab
  // carries the step's instruction, the quiz preview and the last replies
  // under the code.
  const qmLabBoard = qmCodeTabOpen && !!qmLabCfg && !!qmPanelKind && activeTabId === qmPanelTask?.id;
  const qmOtherBoard = qmCodeTabOpen && !qmLabBoard;
  const qmBoardInstruction = qmCodeTabOpen ? lesson?.tasks.find((t) => t.id === activeTabId)?.instructions : undefined;
  // The Lab tab (the BlockLab slot): the step's board, full height, working on
  // what the code printed. Its band's code buttons open the step's .py tab.
  const qmLabOn = qmLesson && !!qmLabCfg && !!qmPanelTask && !!qmPanelKind;
  // Whichever way the child reaches a step's Lab (Let's try, the rail, the
  // title bar's ‹ ›, a reload), the step's code opens in the tab beside it.
  // Once per VISIT to a step: a child who closes it with × keeps it closed
  // while they stay on that step (the file is in the left Files panel; closeTab
  // opens it for them), and it opens again when they come back to the step.
  // Only the current step's code stays open: the other lab steps' tabs close
  // (their code is kept in the store, not the tab), so the strip never piles up.
  const qmCodeOpenedFor = useRef<string | null>(null);
  useEffect(() => { qmCodeOpenedFor.current = null; }, [project?.currentTaskId]);
  const qmLabStepId = qmLabOn && activeTabId === PSEUDO_TAB.applab ? qmPanelTask?.id : undefined;
  useEffect(() => {
    if (!qmLabStepId || qmCodeOpenedFor.current === qmLabStepId || !lesson) return;
    qmCodeOpenedFor.current = qmLabStepId;
    const labSteps = new Set(lesson.tasks.filter((t) => (t as { agentPanel?: string }).agentPanel).map((t) => t.id));
    setOpenTabIds((prev) => {
      const kept = prev.filter((id) => id === qmLabStepId || !labSteps.has(id));
      return kept.includes(qmLabStepId) ? kept : [...kept, qmLabStepId];
    });
  }, [qmLabStepId]);
  // A Quiz Master step without a board has no Lab: never leave the child on
  // an empty Lab tab (the board's ‹ › or a step change can land there).
  useEffect(() => {
    if (qmLesson && activeTabId === PSEUDO_TAB.applab && !qmLabOn) setActiveTabId(PSEUDO_TAB.concepts);
  }, [qmLesson, activeTabId, qmLabOn]);
  // Where the Quiz Master board's step sits in the lesson, for the standard
  // Lab chrome's title bar (N of M, ‹ ›) and its "Next step".
  const qmBoardIdx = qmPanelTask && lesson ? lesson.tasks.findIndex((t) => t.id === qmPanelTask.id) : -1;
  const qmBoardNav: LabBoardNav = qmBoardIdx < 0 || !lesson ? {} : {
    position: { index: qmBoardIdx, total: lesson.tasks.length },
    // Like the rail: another step opens on its slides first (its own setup),
    // never straight onto its board or an empty Lab.
    onPrev: qmBoardIdx > 0 ? () => { selectTask(lesson.tasks[qmBoardIdx - 1].id); setActiveTabId(PSEUDO_TAB.concepts); } : undefined,
    onNext: qmBoardIdx < lesson.tasks.length - 1 ? () => { selectTask(lesson.tasks[qmBoardIdx + 1].id); setActiveTabId(PSEUDO_TAB.concepts); } : undefined,
    stepType: (qmPanelTask as { stepType?: string } | undefined)?.stepType,
    title: qmPanelTask?.title,
    railAdvances: true,
  };
  const qmOnAccepted = () => {
    if (!qmPanelTask) return;
    stopTimer(projectId, qmPanelTask.id);
    markTaskComplete(projectId, qmPanelTask.id);
    unlockConcepts(qmPanelTask.conceptIds ?? [], projectId, qmPanelTask.id);
    setOutput((c) => [...c, { kind: "info", text: `✓ Task complete: ${qmPanelTask.title}`, ts: Date.now() }]);
  };

  const artHandlers = {
    onRetry: (gen: FailedGen) => {
      const g = pendingGenerations.find((x) => x.id === gen.id);
      if (g?.request) void runImageGeneration(g.request, { retryOf: g.id });
    },
    // The failed row is NOT dismissed here: a new attempt supersedes it
    // (imageGeneration.ts), so cancelling the wizard leaves the card in place.
    onChangeWords: (task: ArtTask) => {
      const t = lesson?.tasks.find((x) => x.id === task.id);
      if (t) handleTaskCta("image", t);
    },
    onUseSample: (task: ArtTask) => {
      const t = lesson?.tasks.find((x) => x.id === task.id);
      if (t) takeSampleArt(t);
    },
    onDismiss: (gen: FailedGen) => finishGeneration(gen.id),
    onAccept: (task: ArtTask, asset: ArtAssetRef) => {
      decideArt(projectId, asset.id, "keep");
      acceptArt(projectId, task.filename, asset.id);
    },
    onRegenerate: (task: ArtTask, asset: ArtAssetRef) => {
      decideArt(projectId, asset.id, "reject");
      const t = lesson?.tasks.find((x) => x.id === task.id);
      if (t) handleTaskCta("image", t);
    },
    onKeepMine: (_task: ArtTask, asset: ArtAssetRef) => decideArt(projectId, asset.id, "reject"),
  };

  // ── Maze "level complete" splash + auto-advance ──────────────────────
  // Tracks the task the kid just won (snapshot at win time so the splash's
  // title stays correct even while currentTaskId is being advanced).
  const [mazeWinTaskId, setMazeWinTaskId] = useState<string | null>(null);
  /* The celebration overlay is `fixed inset-0 z-[200]`, and `mazeWinTaskId` was
   * cleared in exactly ONE place: `handleMazeNext`, wired only to the splash's own
   * "Next Level" button. A child who taps a step in the rail during the ~6s of
   * confetti navigates underneath a full-screen overlay that nothing then
   * dismisses — clicks land on the overlay, the page appears frozen, and only a
   * reload recovers. Any navigation away from the winning step must drop it. */
  useEffect(() => {
    setMazeWinTaskId((cur) => (cur && cur !== project?.currentTaskId ? null : cur));
  }, [project?.currentTaskId]);
  // Mastery star for the current win (3 = within the forcing budget / used the
  // required construct; 2 = a brute-force win). Shown on the splash.
  const [doodleValidity, setDoodleValidity] = useState<{taskId: string; valid: boolean} | null>(null);
  const [wonStars, setWonStars] = useState<number>(3);

  const addRescuedFriend = useStore((s) => s.addRescuedFriend);
  const markTaskWon = useStore((s) => s.markTaskWon);

  const handleMazeWin = useCallback((stars?: number) => {
    const tid = useStore.getState().projects[projectId]?.currentTaskId;
    if (!tid) return;
    setWonStars(stars ?? 3);
    // Stamp the task as 'genuinely solved', unlocks the 'I did it!' CTA
    // for this taskId so the kid can't fake completion without actually
    // running their code to a win state.
    markTaskWon(projectId, tid);
    // Rescue-arc bookkeeping: if this task rescues a friend AND the friend
    // isn't already in the crew, add them. The CrewPanel will re-render
    // immediately; the splash reads task.rescuesFriend below to play the
    // friend's voice line + show a banner.
    const winTask = lesson?.tasks.find((t) => t.id === tid);
    if (winTask?.rescuesFriend) {
      addRescuedFriend(projectId, winTask.rescuesFriend);
    }
    // Workshop / AI tasks: SUPPRESS the auto-splash so the kid gets a
    // moment with their painted rocket. The sidebar's "I did it!" CTA
    // (now enabled because we marked won) will trigger the splash via
    // handleSidebarMarkDone below.
    if (winTask?.stageType === "workshop") return;
    // TRAINER (AI Studio) — same decision as workshop, for a stronger reason.
    // The step ASKS the child to read what their Blip did (tray verdicts,
    // confidence bars, the score). A full-screen celebration blurs that
    // evidence away and its only exit navigates off the step, so the child
    // could never see their own result. Credit the step here (the record must
    // not depend on which door they leave by), then stay put: the board's own
    // success strip and the rail CTA carry them forward when they are ready.
    if (winTask?.stageType === "trainer" || winTask?.stageType === "doodle") {
      markTaskComplete(projectId, tid);
      unlockConcepts(winTask?.conceptIds ?? [], projectId, tid);
      return;
    }
    // SORTING YARD (Teach the Machine code steps): no splash either. A win only means the program finished; the child
    // then CHECKS the rows (L1's 👀, L5's before and after), and a blurred full-screen card would hide exactly those
    // rows. The green "Next step" in the rail is the win; credit the step here like the boards above.
    if (winTask?.stageType === "yard") {
      markTaskComplete(projectId, tid);
      unlockConcepts(winTask?.conceptIds ?? [], projectId, tid);
      return;
    }
    // Pizza (math) now gets the SAME "You did it!" celebration as every other
    // lesson. It used to opt out (the rail customer's cheer was meant to be
    // enough), but that left completion feeling flat with no clear handoff — the
    // splash's "Next" is the step-completion moment kids expect and other lessons
    // give. (Mascot is themed to 🍕, not the generic 🤖 = SliceBot the villain.)
    // Serving correctly IS completing the step: mark it done now (idempotent +
    // XP-guarded) so the step checks off and XP credits whether the kid advances
    // via the splash "Next" or the rail CTA.
    if (lesson?.stage === "pizza" || lesson?.stage === "candy" || lesson?.stage === "tower" || lesson?.stage === "bridge" || lesson?.stage === "coord" || lesson?.stage === "probability" || lesson?.stage === "linear") {
      markTaskComplete(projectId, tid);
      /* markTaskComplete alone does NOT credit the step's concepts — every other
       * completion path in this file pairs the two, and this one never did. On a
       * lesson whose steps are won on the BOARD rather than through the beats, any
       * concept taught only in a board step could never be earned: G7 probability
       * lost `experimental-probability` and `law-of-large-numbers`, i.e. the two
       * ideas its entire second half exists to teach. */
      unlockConcepts(winTask?.conceptIds ?? [], projectId, tid);
    }
    /* quietWin steps: the board's own held celebration (stamp, sweep, coach
     * cheer) IS the payoff — no full-screen splash. The step is already marked
     * complete above, so the rail's Next button arms and advances. Keeps the
     * splash special for a lesson's finale board instead of firing the same
     * modal after every mid-lesson win. */
    if ((winTask as { quietWin?: boolean } | undefined)?.quietWin) return;
    setMazeWinTaskId(tid);
  }, [projectId, lesson, addRescuedFriend, markTaskWon, markTaskComplete, unlockConcepts]);

  const handleMazeNext = useCallback(() => {
    if (!lesson || !mazeWinTaskId) { setMazeWinTaskId(null); return; }
    const idx = lesson.tasks.findIndex((t) => t.id === mazeWinTaskId);
    const nextTask = lesson.tasks[idx + 1];
    if (nextTask) {
      stopTimer(projectId, mazeWinTaskId);
      setCurrentTask(projectId, nextTask.id);
      startTimer(projectId, nextTask.id);
      // Land back on the LabConcept after finishing a puzzle, in EVERY project.
      // Completing an activity returns to the next step's concept (its teaching);
      // its "Let's try! →" then re-enters BlockLab, never straight puzzle→puzzle.
      // This is a view switch only: the kid keeps their winning program (no board
      // reset), so it's still there when they re-enter BlockLab.
      setActiveTabId(PSEUDO_TAB.concepts);
      // No board reset between levels: the kid keeps their winning program
      // and edits it for the next maze. AppLabPanel's currentTaskId effect
      // re-aligns the scroll to top-left so the green-flag stack is always
      // in view at the start of each step.
    }
    setMazeWinTaskId(null);
  }, [lesson, mazeWinTaskId, projectId, stopTimer, setCurrentTask, startTimer]);

  const winTask = lesson?.tasks.find((t) => t.id === mazeWinTaskId);
  const winTaskIdx = lesson && winTask ? lesson.tasks.findIndex((t) => t.id === winTask.id) : -1;
  const nextAfterWin = lesson && winTaskIdx >= 0 ? lesson.tasks[winTaskIdx + 1] : undefined;
  // "Finish" only when NO later task is still a playable stage. (Robo/tiny put
  // their puzzles contiguously then a wrap, so this matches the old check; pizza
  // interleaves teach steps between puzzles, where `!next.stageConfig` wrongly
  // read a mid-lesson teach step as the end.)
  // A strict-order lesson (Teach the Machine) ends on a quick check and a
  // celebration AFTER its last board, and Next goes to them: "Finish 🎉" there
  // made children stop before the quiz (played audit L7-14). Those lessons say
  // "Finish" only on the very last step.
  const isLastMazeLevel = !lesson || winTaskIdx < 0 || (lesson.strictOrder
    ? winTaskIdx >= lesson.tasks.length - 1
    : !lesson.tasks.slice(winTaskIdx + 1).some((t) => t.stageConfig && t.stageType !== "teach"));

  if (!userId) return null;
  if (!projectVisible) {
    return (
      <div className="p-8 text-center max-w-md mx-auto mt-16" style={{ color: "var(--ctp-text)" }}>
        <div className="text-5xl mb-3">🔭</div>
        <div className="text-xl font-extrabold mb-2">This project isn't available</div>
        <div className="text-[13px]" style={{ color: "var(--ctp-subtext0)" }}>
          Head back to the home page to see what's open right now.
        </div>
        {/* the workspace top bar hides the nav links, so this is the way back (a 6-year-old won't find the logo) */}
        <button
          onClick={() => navigate("/projects")}
          className="mt-5 px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce"
          style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}
        >
          ← Back to projects
        </button>
      </div>
    );
  }
  if (unlockBlocked) {
    return (
      <div className="p-8 text-center max-w-md mx-auto mt-16" style={{ color: "var(--ctp-text)" }}>
        <div className="text-5xl mb-3">💎</div>
        <div className="text-xl font-extrabold mb-2">Not enough credits to unlock this project</div>
        <div className="text-[13px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
          Each new project costs <strong>5 credits</strong> to unlock.{" "}
          {isStudentSession() ? "Ask your teacher or parent for more credits." : "Your credits refill tomorrow."}
        </div>
      </div>
    );
  }
  if (!lesson) return <div className="p-8 text-muted">Loading project…</div>;

  // codeLab (grade 7-8 text-coding): the standard editor chrome (left Files bar,
  // bottom Console drawer, center Concy + Concepts tabs) PLUS the CodeLabSidebar
  // accordion rail (This Step + Steps, and collapsed Files/Console/Concy cells
  // that mirror those panels for quick reach). Additive gate - every other
  // sidebarMode is untouched. Only the LabBoard + BlockLab center tabs stay
  // dropped (no drawing board / blocks in text-coding). Stays DARK (never the
  // tinyDesign light chrome).
  const isCodeLab = lesson.sidebarMode === "codeLab";
  // runtime:"web" block-authoring: this step swaps the code editor for the
  // Blockly canvas (WebBlockLab). Gated on the per-task `blockCanvas` flag, so
  // every other step / lesson / runtime is untouched.
  const currentTaskDef = lesson.tasks.find((t) => t.id === project?.currentTaskId);
  const isBlocksStep = lesson.runtime === "web" && !!currentTaskDef?.blockCanvas;
  // Python lesson (no `runtime:"web"`) whose step declares `blockCanvas`: the
  // EduBlocks-style Python canvas (PyBlockLab) replaces the code editor.
  const isPyBlocksStep = lesson.runtime !== "web" && !!currentTaskDef?.blockCanvas;
  // The 3-hat canvas seed (first block step's starterBlocks), with the pick's
  // {planner_title} filled so the block face + phone show the chosen title. Only
  // used on the FIRST canvas mount; the saved project-level `blocks` wins after.
  const blockSeedRaw = lesson.tasks.find((t) => t.blockCanvas && t.starterBlocks)?.starterBlocks;
  const blockSeed = (() => {
    if (!blockSeedRaw) return undefined;
    try {
      return JSON.parse(fillTemplate(JSON.stringify(blockSeedRaw), project?.characterSheet ?? {}));
    } catch {
      return blockSeedRaw;
    }
  })();

  // ── Panel nodes built ONCE and shared by both layouts: EditorTabs
  //    (stepList / stepFocus) and WorkspaceShell (the new "shell" mode).
  //    Same real panels, ChatPanel, WhiteboardPanel, LabConceptsPanel (the
  //    beat-slide player), AppLabPanel (real Blockly + its own stage), just
  //    arranged differently. Nothing is faked. ──
  const chatbotNode = (
    <ChatPanel
      projectId={projectId}
      projectTitle={lesson.title}
      currentTaskTitle={lesson.tasks.find((t) => t.id === project?.currentTaskId)?.title}
      currentTaskCode={project?.currentTaskId ? project?.codeBuffers[project.currentTaskId] : undefined}
      currentBlocksJson={project?.appLabProjects?.[projectId]?.blocks}
      completedTaskTitles={(project?.completedTaskIds ?? [])
        .map((id) => lesson.tasks.find((t) => t.id === id)?.title)
        .filter((t): t is string => !!t)}
      assetFilenames={(project?.assetIds ?? [])
        .map((id) => assets[id]?.filename)
        .filter((n): n is string => !!n)}
      openFileNames={tabs.map((t) => t.filename)}
      ageBand={lesson.ageBand}
    />
  );
  const whiteboardNode = (
    <WhiteboardPanel projectId={projectId} currentTaskId={project?.currentTaskId} />
  );
  const conceptsNode = (() => {
    // Every step gets a LabConcepts entry so the "of N" matches the step count.
    // A step with no beats falls back to a simple title slide (title + what-to-do).
    const titleTheory = (t: LessonTask) => ({ title: t.title, body: t.instructions ?? "" });
    const navigable = lesson.tasks.map((t) => ({
      task: t,
      kind: (t.quiz && !t.theory ? "quiz" : isActivityStep(t) ? "activity" : "theory") as "theory" | "quiz" | "activity",
    }));
    const currentConceptIdx = labConcepts
      ? navigable.findIndex((n) => n.task.id === labConcepts.taskId)
      : -1;
    // Concepts EARNED in earlier completed steps of this lesson — the 22px
    // medallion trail stacking left of the current concept in the beats
    // header, in learning order.
    const earnedConceptIds = currentConceptIdx > 0
      ? [...new Set(
          navigable.slice(0, currentConceptIdx)
            .filter((n) => (project?.completedTaskIds ?? []).includes(n.task.id))
            .flatMap((n) => n.task.conceptIds ?? []),
        )]
      : [];
    const loadAt = (idx: number) => {
      const n = navigable[idx];
      if (!n) return;
      // Arrows are REAL forward navigation, not peek-only: when advancing PAST a
      // pure READING page, mark it done + unlock its concepts (mirrors the rail
      // Continue button) so paging forward records progress instead of leaving
      // the header at "0/5". STRICTLY scoped so it can NEVER auto-complete a step
      // that carries a gated activity: codeLab lessons ONLY (excludes every
      // beats/stepFocus lesson — Tiny/pizza/robo/etc., where a maze/activity
      // step must be SOLVED, not paged past), and only a step with no
      // stageType, no blockCanvas, and a plain "next"/no cta (excludes
      // character-sheet/image/open-editor/download work steps).
      const leaving = currentConceptIdx >= 0 ? navigable[currentConceptIdx] : undefined;
      const leavingIsReadPage =
        !!leaving &&
        leaving.kind === "theory" &&
        lesson.sidebarMode === "codeLab" &&
        !leaving.task.blockCanvas &&
        !leaving.task.stageType &&
        (!leaving.task.cta || leaving.task.cta.action === "next");
      const leavingChecked =
        !leaving || lesson.quickCheck !== "gate" || !leaving.task.theory?.check || isCheckCleared(projectId, leaving.task.id);
      if (idx > currentConceptIdx && leavingIsReadPage && leaving && leavingChecked) {
        const lt = leaving.task;
        if (!(project?.completedTaskIds ?? []).includes(lt.id)) {
          stopTimer(projectId, lt.id);
          markTaskComplete(projectId, lt.id);
          unlockConcepts(lt.conceptIds ?? [], projectId, lt.id);
        }
      }
      // Slide-level browsing: stay on the LabConcepts tab even if this step is a
      // block step (the sync effect reads browsingConceptsRef and won't yank to
      // the canvas). onBuild lets the build-step card jump to the canvas.
      browsingConceptsRef.current = true;
      // strictOrder refused it (a student paging past an unfinished step):
      // show nothing of that step, or its finish button would act on the
      // step the student is really on.
      if (!selectTask(n.task.id)) { browsingConceptsRef.current = false; return; }
      setActiveTabId(PSEUDO_TAB.concepts);
      if (n.kind === "activity") {
        setLabConcepts({ kind: "activity", activityType: activityTypeOf(n.task), title: n.task.title, instructions: n.task.instructions, projectId, taskId: n.task.id });
      } else if (n.kind === "theory") {
        // a Studio puzzle with no slides (Teach the Machine): the same card, pointing at Studio, never an empty page
        const isStudio = n.task.stageType === "doodle" && !n.task.theory?.beats?.length;
        const isBuild = (lesson.runtime === "web" && !!n.task.blockCanvas) || isStudio;
        setLabConcepts({
          kind: "theory",
          theory: n.task.theory ?? titleTheory(n.task),
          conceptIds: n.task.conceptIds,
          introducesConcept: n.task.introducesConcept,
          projectId,
          taskId: n.task.id,
          ...(isBuild ? { buildStep: true, goal: n.task.whatYoullLearn ?? n.task.instructions, onBuild: () => setActiveTabId(PSEUDO_TAB.applab), ...(isStudio ? { buildWhere: (lesson.railTeacherBrief ? "lab" : "studio") as "lab" | "studio" } : {}) } : {}),
        });
      } else if (n.kind === "quiz" && n.task.quiz) {
        setLabConcepts({
          kind: "quiz",
          quiz: n.task.quiz,
          conceptIds: n.task.conceptIds,
          projectId,
          taskId: n.task.id,
          onCompleted: () => {
            stopTimer(projectId, n.task.id);
            markTaskComplete(projectId, n.task.id);
            unlockConcepts(n.task.conceptIds ?? [], projectId, n.task.id);
          },
        });
      }
    };
    return (
      <QuizLookContext.Provider value={(lesson as { quizLook?: "play" }).quizLook === "play" ? "play" : "classic"}>
      <LabConceptsPanel
        content={labConcepts}
        notice={qmFinishNotice}
        earnedConceptIds={earnedConceptIds}
        teacherKeyAllowed={teacherKeyAllowed}
        // The teaching/check screen's own key: this step's quiz answers
        // (derived from its question beats) + the one-line idea.
        teacherKey={(() => {
          // Gate BEFORE deriving: never materialise an answer list inside a
          // student's session, even as a prop nothing renders.
          if (!teacherKeyAllowed) return undefined;
          const cur = labConcepts ? lesson.tasks.find((x) => x.id === labConcepts.taskId) : undefined;
          if (!cur) return undefined;
          const quiz = deriveQuizAnswers(cur as { theory?: { beats?: unknown[] } });
          const teaches = (cur as { teacherKey?: { teaches?: string } }).teacherKey?.teaches;
          return quiz.length ? { quiz, teaches } : undefined;
        })()}
        immersive={!!lesson.immersiveBeats}
        showFinish={lesson.sidebarMode === "codeLab"}
        checkGate={lesson.quickCheck === "gate"}
        showNarration={lesson.sidebarMode === "codeLab" || lesson.showNarration === true}
        mentor={lesson.mentor}
        requireAllAnswers={!!lesson.strictOrder}
        slideDensity={lesson.slideLayout === "filled" ? "filled" : undefined}
        finishLabel={(() => {
          // If THIS step has its own activity (a non-teach stage), the last
          // beat's button drops into it in the SAME step. A pure teach step
          // (story/check) advances to the next step.
          const cur = labConcepts ? lesson.tasks.find((x) => x.id === labConcepts.taskId) : undefined;
          if (cur && cur.stageType && cur.stageType !== "teach") {
            // Math has no BlockLab, its activity IS the pizza kitchen, so name
            // it plainly ("Make the pizza") instead of the generic "Let's try".
            if (cur.stageType === "pizza") return "🍕 Make the pizza! →";
            if (cur.stageType === "trainer") return "⚡ Train time! →";
            if (cur.stageType === "doodle") return "✏️ Let's try! →";
            return "Let's try! →";
          }
          // Block step: the finish button sends the kid to the canvas — it never
          // advances (completion is via ✓ Check), so name it "Build it".
          if (cur && cur.blockCanvas) return "🧩 Build it →";
          // codeLab: the last beat's button IS the step's action, so name it for
          // that action (open the editor / capture the sheet / generate / ship).
          const act = cur?.cta?.action;
          const lbl = cur?.cta?.label;
          if (act === "open-editor") return "Let's try! →";
          if (act === "open-file") return `Open ${cur?.cta?.openFile ?? "the file"} →`;
          if (act === "character-sheet") return `${lbl ?? "Create my hero"} →`;
          if (act === "ghost-map") return `${lbl ?? "Open my Ghost Map"} 🗺️`;
          if (act === "image") return `${lbl ?? "Make it"} ✨`;
          if (act === "upload") return `${lbl ?? "Add it"} →`;
          if (act === "visit-portfolio") return `${lbl ?? "Finish"} →`;
          if (act === "download-app") return `${lbl ?? "Ship it"} →`;
          // A pure "next" story step advances from the beats' own button; if it
          // carries a label (e.g. "Start building"), use it so the rail needs no
          // duplicate CTA (the rail suppresses the button for "next").
          if (act === "next" && lbl) return `${lbl} →`;
          const i = cur ? lesson.tasks.findIndex((x) => x.id === cur.id) : -1;
          const next = i >= 0 ? lesson.tasks[i + 1] : undefined;
          return next ? "Next →" : "Finish →";
        })()}
        position={currentConceptIdx >= 0 ? { index: currentConceptIdx, total: navigable.length } : undefined}
        onPrev={currentConceptIdx > 0 ? () => loadAt(currentConceptIdx - 1) : undefined}
        onNext={currentConceptIdx >= 0 && currentConceptIdx < navigable.length - 1 ? () => loadAt(currentConceptIdx + 1) : undefined}
        onPlayVideo={(url, title) => {
          if (!labConcepts) return;
          setLabConcepts({
            kind: "video",
            title,
            videoUrl: url,
            projectId,
            taskId: labConcepts.taskId,
          });
        }}
        onClose={() => setLabConcepts(null)}
        onLetsTry={(() => {
          // A celebrate step's action IS the sidebar's finale CTA (SproutSidebar
          // / LessonSidebar "Visit my Portfolio"). Suppress the beat player's own
          // finish button so we don't render TWO identical CTAs (and here the
          // beat one wrongly flips to BlockLab).
          const lc = labConcepts ? lesson.tasks.find((x) => x.id === labConcepts.taskId) : undefined;
          // ONLY for the tap authoring surface (robo-junior): its celebrate step
          // shows the finale CTA in SproutSidebar, so the beat player's own finish
          // button is a duplicate. Gated to authoring==="tap" so NO other lesson's
          // celebrate finale is affected (some rely on the beat finish to advance).
          if (lesson.authoring === "tap" && (lc as { stepType?: string } | undefined)?.stepType === "celebrate") return undefined;
          return () => {
          // On a teach step, "Let's try!" means "done reading" → mark it + go to
          // the next step (no Blockly puzzle to try). On a puzzle step, go build.
          const t = lesson.tasks.find((x) => x.id === project?.currentTaskId);
          // A teach step can still carry a TOOL action. The Character Sheet is
          // the one that matters here: The Hatch tells the child to name their
          // Blip on step 1, and without this the finish button just marked the
          // step done and moved on, so the name was never captured and the
          // whole module said "Your Blip" instead. The modal's onSaved does the
          // complete + advance, so nothing is skipped. Only steps that opt in
          // with cta.action take this path.
          if (t?.stageType === "teach" && t.cta?.action === "character-sheet") {
            handleTaskCta("character-sheet", t);
          } else if (t?.stageType === "teach" && t.cta?.action === "ghost-map") {
            handleTaskCta("ghost-map", t);
          } else if (t?.stageType === "teach") {
            stopTimer(projectId, t.id);
            markTaskComplete(projectId, t.id);
            const idx = lesson.tasks.findIndex((x) => x.id === t.id);
            const nextT = lesson.tasks[idx + 1];
            if (nextT) selectTask(nextT.id);
            else { markProjectComplete(projectId); navigate("/projects"); } // last step → lesson complete → back to Projects (never the module page)
          } else if (t && t.cta?.action === "open-editor") {
            // codeLab: the beats deliver the student into the code — open + focus
            // the task's .py file. Completion still comes from running the code.
            handleTaskCta("open-editor", t);
          } else if (lesson.sidebarMode === "codeLab" && t && t.blockCanvas) {
            // Block step: the finish button sends the kid to the canvas to BUILD.
            // It must NEVER mark-complete/advance — that would skip the coding. The
            // step completes ONLY via ✓ Check (runWeb grading).
            setActiveTabId(PSEUDO_TAB.applab);
          } else if (lesson.sidebarMode === "codeLab" && t) {
            // codeLab steps carry no stageType. If the step has a TOOL action
            // (capture the Character Sheet, generate an image, upload, ship), the
            // board's forward button IS that action — completion + advance happen
            // when it finishes. A pure read step (intro / watch-video) marks done
            // + advances (or ships if it's the last step).
            const act = t.cta?.action;
            if (act === "character-sheet" || act === "image" || act === "upload" || act === "quiz" || act === "visit-portfolio" || act === "open-file" || act === "download-app") {
              // open-file: the beats hand the student into the code — OPEN + focus
              // the file (like the rail's "Open <file>" button). Completion still
              // comes from Running the code, so do NOT mark done here.
              handleTaskCta(act, t);
            } else if (lesson.quickCheck === "gate" && t.theory?.check && !isCheckCleared(projectId, t.id)) {
              // gated check not cleared: the page's button is disabled; refuse here too
              return;
            } else {
              stopTimer(projectId, t.id);
              markTaskComplete(projectId, t.id);
              unlockConcepts(t.conceptIds ?? [], projectId, t.id);
              const idx = lesson.tasks.findIndex((x) => x.id === t.id);
              const nextT = lesson.tasks[idx + 1];
              if (nextT) selectTask(nextT.id);
              else {
                // Quiz Master lessons ship only when every step is done: the
                // last slide's Finish must not put a lesson with skipped
                // coding steps into the portfolio. Other codeLab lessons keep
                // their existing behaviour (a separate, platform-wide decision).
                const left = isQuizMasterLesson(projectId)
                  ? stepsLeftToShip(lesson.tasks.map((x) => x.id), useStore.getState().projects[projectId]?.completedTaskIds ?? [])
                  : [];
                const open = lesson.tasks.filter((x) => left.includes(x.id));
                if (open.length) {
                  setQmFinishNotice({ id: Date.now(), text: `Not finished yet: ${open.length} step${open.length === 1 ? "" : "s"} still to do. Taking you to Step ${lesson.tasks.indexOf(open[0]!) + 1}: ${open[0]!.title}.` });
                  selectTask(open[0]!.id);
                  setActiveTabId(PSEUDO_TAB.concepts);
                  return;
                }
                markProjectComplete(projectId); void saveProject(projectId).finally(() => navigate("/portfolio"));
              }
            }
          } else {
            setActiveTabId(PSEUDO_TAB.applab);
          }
          };
        })()}
      />
      </QuizLookContext.Provider>
    );
  })();
  // MATH stages (e.g. "pizza") have no BlockLab, so the big CENTRE board hosts
  // the INTERACTIVE activity itself (drag to cut / drag toppings). It reuses the
  // App-Lab pseudo-tab slot: on a teach step the centre shows the beats, then
  // "Let's try!" flips the centre to this board, while the RIGHT rail runs the
  // story scene. The win-bearing mazeStageRef lives HERE (not in the rail).
  const isCandyStage = lesson.stage === "candy";
  const isTowerStage = lesson.stage === "tower";
  const isBridgeStage = lesson.stage === "bridge";
  const isCoordStage = lesson.stage === "coord";
  const isProbStage = lesson.stage === "probability";
  const isTrainerStage = lesson.stage === "trainer";
  const isLinearStage = lesson.stage === "linear";
  // Teach the Machine (G1-2): the doodle bench is a board like the trainer.
  //
  // Per TASK, not just per lesson. Lessons 7-10 are `stage: "world"` — BlockLab
  // in the centre, the world bench in the rail — which meant the capstone could
  // not ask the child to teach the machine at all: a module called Teach the
  // Machine whose final assessment exercised only its second half. A step that
  // declares `stageType: "doodle"` now opens the bench in the centre wherever
  // it lives, and every other step of that lesson is untouched.
  const currentTask = lesson.tasks.find((t) => t.id === project?.currentTaskId);
  // …and the other way round: a `yard` step (a Teach the Machine code step) in a doodle lesson is a REAL BlockLab
  // step, BlockLab in the centre and the Sorting Yard in the rail, like the world steps. Every other step keeps Studio.
  const isDoodleStage = (lesson.stage === "doodle" && currentTask?.stageType !== "yard") || currentTask?.stageType === "doodle";
  const isMathStage = lesson.stage === "pizza" || isCandyStage || isTowerStage || isBridgeStage || isCoordStage || isProbStage || isTrainerStage || isLinearStage || isDoodleStage;
  // The Console strip appears ONLY where a console is meaningful — the BlockLab
  // tab or an open code file — and is HIDDEN on the LabConcepts / LabBoard /
  // LabChat pseudo-tabs (they aren't code). It also stays off math boards and
  // comic (whose output lives in the rail), and off the youngest K-2 tap lessons.
  const onCodeSurface =
    activeTabId !== PSEUDO_TAB.chatbot &&
    activeTabId !== PSEUDO_TAB.whiteboard &&
    activeTabId !== PSEUDO_TAB.concepts;
  // The bottom console belongs to lessons whose OUTPUT IS THE LESSON — i.e. a
  // web runtime, where the child's own app prints messages and errors worth
  // reading. That is planner-blocks today, and any future web lesson.
  //
  // It is NOT for block lessons. Hawkeye, World Cup, Robo and the tiny module
  // teach through the STAGE: the arrow flies, the robot walks. A console there
  // is noise the teacher has to keep closing, and because the drawer OVERLAYS
  // the canvas it covers the very thing the class is watching. Teachers asked
  // for it gone; this is that.
  //
  // Unaffected surfaces, for the avoidance of doubt: the G7-8 Python codeLab
  // console lives in CodeLabSidebar, not this strip; hero-comic-studio puts its
  // output in the rail (outputInRail); trainer/doodle keep their teacher-only
  // Tips strip through teacherStripOnly below, which is a separate flag.
  // …plus a Python-blocks "machine" lesson (Times-Table Machine), laid out like
  // planner: its live preview (the homework sheet) sits in the rail, so the run
  // log goes HERE, collapsed until the child opens it (unread badge on the tab).
  const consolePanelVisible =
    ((lesson.runtime === "web" && !lesson.outputInRail) || !!lesson.pyMachine) &&
    !isMathStage && !isK2AgeBand(lesson.ageBand) && onCodeSurface;
  // A trainer lesson has no console, but its teacher layer (step notes, the
  // key line, the solution) still needs a home: the same bottom strip, with
  // only the teacher-gated 💡 Tips tab on it. focusTeacherAllowed is false for
  // every /play student, so a child never sees the strip on these lessons.
  // OFF, for trainer AND doodle. DECIDED — do not re-enable to "restore" it.
  //
  // The bottom strip was hidden on purpose on 2026-09-02; the render site says
  // "Tips → relocating to a new position + function (TBD)". A trainer commit and
  // then a doodle commit each re-enabled it for their own stage, which put
  // 💡 Tips back along the bottom of every AI Studio lesson — the one place it
  // had been decided it should not live.
  //
  // This DOES cost the Blip (trainer) lessons something real: `consolePanelVisible`
  // is false on a math stage, so this flag was the only producer of
  // `bottomStripVisible` there, and Blip teachers lose the say-this script,
  // `intendedSolution` and `commonError` on board steps. Raised with Suneet on
  // 2026-09-16 with exactly that cost stated. Answer: keep it off — the bottom
  // nav is the wrong home for tips, and the feature returns once a new location
  // is designed. Losing it for now is the intended trade, not an oversight.
  //
  // Nothing is deleted: TipsPanel, the tab strip and all the state stay wired.
  // This constant is the single switch that turns them back on.
  const TEACHER_TIPS_STRIP = false;
  const teacherStripOnly = TEACHER_TIPS_STRIP && (isTrainerStage || isDoodleStage) && focusTeacherAllowed && onCodeSurface;
  const bottomStripVisible = consolePanelVisible || teacherStripOnly;
  // Problems tab = the error subset of the same console stream (no new state).
  const problemEntries = consoleEntries.filter((e) => e.kind === "stderr" || e.kind === "traceback");
  const mathBoardTask = currentTask;
  // Only a PUZZLE step (a math stage with a stageConfig) shows an activity; a
  // teach/story step shows a friendly empty scene (the story plays on the left,
  // and "Let's try!" on a puzzle step brings the child in here).
  const isMathPuzzle = (mathBoardTask?.stageType === "pizza" || mathBoardTask?.stageType === "candy" || mathBoardTask?.stageType === "tower" || mathBoardTask?.stageType === "bridge" || mathBoardTask?.stageType === "coord" || mathBoardTask?.stageType === "probability" || mathBoardTask?.stageType === "trainer" || mathBoardTask?.stageType === "linear" || mathBoardTask?.stageType === "doodle") && !!mathBoardTask?.stageConfig;
  // Hoisted so the Blip's own cards can be filtered against this bench's
  // buckets before they are handed to the stage (see blipCardsForBench).
  const trainerCfg = mathBoardTask?.stageConfig as unknown as TrainerConfig;
  // The 🗝️ over a BOARD step. The concepts reader, BlockLab and the codeLab
  // editor each have their own key; a board step had none, and on trainer
  // lessons the key line rode along inside the Tips strip — so switching that
  // strip off took the key with it. A key is not a tip.
  const boardKey = (() => {
    if (!teacherKeyAllowed) return null;
    const t = mathBoardTask as { stepType?: string; intendedSolution?: string; teacherNote?: string; teacherKey?: { teaches?: string } } | undefined;
    // A `create` step is open-ended and offers no key, same as the other three surfaces.
    if (!t || t.stepType === "create") return null;
    // A railTeacherBrief lesson (Teach the Machine L1-L5) carries this chip's content, the teaches line and the
    // step's notes, on the rail's step card instead (Suneet 2026-11-13: "remove the tips chip now ... only for
    // the new 5 lessons"). Its board steps hold no answers, so nothing is lost; the quiz slides keep their key.
    if (lesson?.railTeacherBrief) return null;
    return <TeacherKeyFab teaches={t.teacherKey?.teaches} solution={t.intendedSolution} note={t.teacherNote} />;
  })();

  // The Studio boards (My Hatch, Teach the Machine, and the Buddy previews)
  // draw the standard Lab chrome (LabBoardChrome): its title bar shows where
  // this step sits, like the LabConcepts bar, and the 🗝️ moves below that bar.
  // Only these boards: the demo lessons' boards are untouched.
  const chromeBoard = (isTrainerStage && !!(trainerCfg?.owned || trainerCfg?.buddy)) || isDoodleStage;
  const boardIdx = mathBoardTask ? lesson.tasks.findIndex((t) => t.id === mathBoardTask.id) : -1;
  const labBoardNav: LabBoardNav = boardIdx < 0 ? {} : {
    position: { index: boardIdx, total: lesson.tasks.length },
    onPrev: boardIdx > 0 ? () => { selectTask(lesson.tasks[boardIdx - 1].id); } : undefined,
    onNext: boardIdx < lesson.tasks.length - 1 ? () => { selectTask(lesson.tasks[boardIdx + 1].id); } : undefined,
    stepType: (mathBoardTask as { stepType?: string } | undefined)?.stepType,
    title: mathBoardTask?.title,
    railAdvances: (lesson as { preview?: string }).preview !== "simulation",
  };

  const mathBoardNode = isMathStage ? (
    <LabBoardNavContext.Provider value={labBoardNav}>
    <div className="relative flex-1 min-h-0 w-full" style={{ background: isCandyStage ? "#ffe9dd" : isTowerStage ? "#efdcb6" : isBridgeStage ? "#e7f2fb" : isCoordStage ? "#8fd6cf" : isProbStage ? "#f1f5f9" : isTrainerStage ? "#f3f0fb" : isDoodleStage ? "#f7f3ff" : isLinearStage ? "#101432" : "#2a1a12" }}>
      {chromeBoard && boardKey ? <div style={{ position: "absolute", top: 53, right: 0, width: 0, height: 0, zIndex: 30 }}>{boardKey}</div> : boardKey}
      {isMathPuzzle ? (
        isDoodleStage ? (
          <DoodleStage
            key={mathBoardTask?.id ?? "doodle-board"}
            ref={mazeStageRef}
            config={mathBoardTask?.stageConfig as unknown as DoodleConfig}
            ledger={project?.doodle ?? emptyLedger(projectId)}
            // Lesson 3 tests the model Lesson 2 taught: hand the bench the
            // module's OTHER lessons' ledgers from the local store (the
            // server-side gather across devices comes with the play lane).
            siblings={Object.fromEntries(Object.values(useStore.getState().projects).filter((p) => isDoodleProject(p.projectId) && p.projectId !== projectId && p.doodle).map((p) => [p.projectId, p.doodle as DoodleLedger]))}
            onLedger={(next) => useStore.getState().doodleApply(projectId, () => next)}
            taskId={mathBoardTask?.id ?? ""}
            goal={mathBoardTask?.instructions}
            onValidityChange={(valid) => {
              const taskId = mathBoardTask?.id ?? "";
              setDoodleValidity(previous => previous?.taskId === taskId && previous.valid === valid ? previous : {taskId, valid});
            }}
            onWin={handleMazeWin}
            onAdvance={() => {
              const idx = lesson.tasks.findIndex((t) => t.id === mathBoardTask?.id);
              const nextT = lesson.tasks[idx + 1];
              if (nextT) selectTask(nextT.id);
            }}
          />
        ) : isTrainerStage && trainerCfg?.buddy ? (
          // Module 8 Studio boards (8.1: L1, a simulation preview). Validity
          // drives the forward door only; nothing here completes a step.
          <BuddyStage
            key={mathBoardTask?.id ?? "buddy-board"}
            ref={mazeStageRef}
            board={trainerCfg.buddy}
            claimCheck={trainerCfg.claimCheck}
            lessonId={projectId}
            taskId={mathBoardTask?.id ?? ""}
            onValidityChange={(valid) => {
              const taskId = mathBoardTask?.id ?? "";
              setDoodleValidity(previous => previous?.taskId === taskId && previous.valid === valid ? previous : {taskId, valid});
            }}
            onAdvance={() => {
              const idx = lesson.tasks.findIndex((t) => t.id === mathBoardTask?.id);
              const nextT = lesson.tasks[idx + 1];
              if (nextT) selectTask(nextT.id);
            }}
          />
        ) : isTrainerStage && trainerCfg?.owned ? (
          // The My Hatch boards (M7 L1-L3): the child's OWNED ledger, never
          // bench state re-seeded per mount. Validity is reported live, like
          // the doodle board, so a revised step re-locks both forward doors.
          <HatchStage
            key={mathBoardTask?.id ?? "hatch-board"}
            ref={mazeStageRef}
            board={trainerCfg.owned}
            classes={trainerCfg.classes}
            lessonId={projectId}
            taskId={mathBoardTask?.id ?? ""}
            onValidityChange={(valid) => {
              const taskId = mathBoardTask?.id ?? "";
              setDoodleValidity(previous => previous?.taskId === taskId && previous.valid === valid ? previous : {taskId, valid});
            }}
            onWin={handleMazeWin}
            onAdvance={() => {
              const idx = lesson.tasks.findIndex((t) => t.id === mathBoardTask?.id);
              const nextT = lesson.tasks[idx + 1];
              if (nextT) selectTask(nextT.id);
            }}
          />
        ) : isTrainerStage ? (
          <TrainerStage
            key={mathBoardTask?.id ?? "trainer-board"}
            ref={mazeStageRef}
            config={resolveTrainerConfig(trainerCfg, project?.characterSheet, blipCardsForBench(blipDrawings, trainerCfg), mathBoardTask?.instructions, mathBoardTask?.hints)}
            onDrawing={(classId, pixels) => addAiStudioDrawing(projectId, classId, packPixels(pixels))}
            onTrayScore={(right, misses) => {
              if (!mathBoardTask) return;
              useStore.getState().noteTrainerScore(projectId, mathBoardTask.id, right);
              if (misses?.length) useStore.getState().noteTrayMisses(projectId, misses);
            }}
            onJournal={(entries) => useStore.getState().noteGhostJournal(projectId, entries)}
            onGrid={(grid) => useStore.getState().noteGhostGrid(projectId, grid)}
            onWin={handleMazeWin}
            onAdvance={() => {
              // The board's own forward door (the rail CTA is the other one).
              // selectTask returns a trainer lesson to its beats, so the child
              // lands on the next step's teaching, exactly where the puzzle
              // lessons' "Next Level" used to put them.
              const idx = lesson.tasks.findIndex((t) => t.id === mathBoardTask?.id);
              const nextT = lesson.tasks[idx + 1];
              if (nextT) selectTask(nextT.id);
            }}
          />
        ) : isLinearStage ? (
          <LinearStage
            key={mathBoardTask?.id ?? "linear-board"}
            ref={mazeStageRef}
            config={mathBoardTask?.stageConfig as unknown as LinearConfig}
            onWin={handleMazeWin}
          />
        ) : isProbStage ? (
          <ProbabilityStage
            key={mathBoardTask?.id ?? "prob-board"}
            ref={mazeStageRef}
            config={mathBoardTask?.stageConfig as unknown as ProbabilityConfig}
            onWin={handleMazeWin}
          />
        ) : isBridgeStage ? (
          <BridgeStage
            key={mathBoardTask?.id ?? "bridge-board"}
            ref={mazeStageRef}
            config={mathBoardTask?.stageConfig as unknown as BridgeConfig}
            onWin={handleMazeWin}
          />
        ) : isCoordStage ? (
          <CoordStage
            key={mathBoardTask?.id ?? "coord-board"}
            ref={mazeStageRef}
            config={mathBoardTask?.stageConfig as unknown as CoordConfig}
            onWin={handleMazeWin}
          />
        ) : isCandyStage ? (
          <CandyStage
            key={mathBoardTask?.id ?? "candy-board"}
            ref={mazeStageRef}
            config={mathBoardTask?.stageConfig as unknown as CandyConfig}
            onWin={handleMazeWin}
          />
        ) : isTowerStage ? (
          <TowerStage
            key={mathBoardTask?.id ?? "tower-board"}
            ref={mazeStageRef}
            config={mathBoardTask?.stageConfig as unknown as TowerStageConfig}
            onWin={handleMazeWin}
          />
        ) : (
          <PizzaStage
            key={mathBoardTask?.id ?? "pizza-board"}
            ref={mazeStageRef}
            config={mathBoardTask?.stageConfig as unknown as PizzaConfig}
            onWin={handleMazeWin}
          />
        )
      ) : isCandyStage ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-8">
          <div style={{ fontSize: 56 }}>🍬</div>
          <div className="text-lg font-extrabold" style={{ color: "#4a2f22" }}>The shop is calm right now</div>
          <div className="text-sm max-w-xs" style={{ color: "#8a5a3a", lineHeight: 1.5 }}>
            Read Tiny's story on the left. When a customer comes in, tap{" "}
            <b style={{ color: "#c26a2b" }}>Let's try! →</b> to fill the trays and make the order.
          </div>
        </div>
      ) : isTowerStage ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-8">
          <div style={{ fontSize: 56 }}>🏗️</div>
          <div className="text-lg font-extrabold" style={{ color: "#22463a" }}>The site is quiet right now</div>
          <div className="text-sm max-w-xs" style={{ color: "#3a5a4a", lineHeight: 1.5 }}>
            Read Maya's story on the left. When an order comes in, tap{" "}
            <b style={{ color: "#0E7C7B" }}>Let's try! →</b> to run the crane and build the number.
          </div>
        </div>
      ) : isLinearStage ? (
        /* the calm desk world (ambient scene): every teach step lives in the
           same world the Lab plays in, instead of a blank rail */
        <div className="relative w-full h-full">
          <LinearStage
            key="linear-ambient"
            config={{ scene: "ambient", plan: { m: 2, b: 10, label: "Plan A" }, xMax: 12 }}
          />
        </div>
      ) : isProbStage ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-8">
          <div style={{ fontSize: 56 }}>🎲</div>
          <div className="text-lg font-extrabold" style={{ color: "#1e293b" }}>Nothing to run on this step</div>
          <div className="text-sm max-w-xs" style={{ color: "#64748b", lineHeight: 1.5 }}>
            Work through the panel on the left. When there is something to test, tap{" "}
            <b style={{ color: "#3b82f6" }}>Let's try! →</b> and the experiment opens here.
          </div>
        </div>
      ) : isBridgeStage ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-8">
          <div style={{ fontSize: 56 }}>🌉</div>
          <div className="text-lg font-extrabold" style={{ color: "#1e4b73" }}>The gorge is quiet right now</div>
          <div className="text-sm max-w-xs" style={{ color: "#3a6a8a", lineHeight: 1.5 }}>
            Read the story on the left. When there's a gap to span, tap{" "}
            <b style={{ color: "#3d7dca" }}>Let's try! →</b> to cut planks and build the bridge.
          </div>
        </div>
      ) : isCoordStage ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-8">
          <div style={{ fontSize: 56 }}>🗺️</div>
          <div className="text-lg font-extrabold" style={{ color: "#1e5a4e" }}>The map is waiting</div>
          <div className="text-sm max-w-xs" style={{ color: "#2f7a68", lineHeight: 1.5 }}>
            Read the story on the left. When there's a place to find, tap{" "}
            <b style={{ color: "#1f9e86" }}>Let's try! →</b> to read the grid and plot the point.
          </div>
        </div>
      ) : isDoodleStage ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-8">
          <div style={{ fontSize: 56 }}>🎨</div>
          <div className="text-lg font-extrabold" style={{ color: "#2e1065" }}>The studio bench is waiting</div>
          <div className="text-sm max-w-xs" style={{ color: "#6f688c", lineHeight: 1.5 }}>
            Read the story on the left. When there is drawing to do, tap{" "}
            <b style={{ color: "#7c3aed" }}>Let's try! →</b> and the bench opens here.
          </div>
        </div>
      ) : isTrainerStage ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-8">
          <div style={{ fontSize: 56 }}>🤖</div>
          <div className="text-lg font-extrabold" style={{ color: "#38324f" }}>
            {`${HATCH_NAME} is snoozing`}
          </div>
          <div className="text-sm max-w-xs" style={{ color: "#6f688c", lineHeight: 1.5 }}>
            Read the story on the left. When there's training to do, tap{" "}
            <b style={{ color: "#8839ef" }}>Train time! →</b> and the Lab opens here.
          </div>
        </div>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-8">
          <div style={{ fontSize: 56 }}>🍕</div>
          <div className="text-lg font-extrabold" style={{ color: "#ffe9c7" }}>The kitchen's quiet right now</div>
          <div className="text-sm max-w-xs" style={{ color: "#c9a888", lineHeight: 1.5 }}>
            Read Nonna's story on the left. When an order comes in, tap{" "}
            <b style={{ color: "#ffd98a" }}>Let's try! →</b> to jump in and make the pizza.
          </div>
        </div>
      )}
    </div>
    </LabBoardNavContext.Provider>
  ) : null;

  const appLabNode = isMathStage
    ? <Suspense fallback={<BlockLabLoading />}>{mathBoardNode}</Suspense>
    : (lesson.stage || lesson.tasks.some((t) => t.cta?.action === "applab")) ? (
      <Suspense fallback={<BlockLabLoading />}>
      <AppLabPanel
        projectId={projectId}
        authoring={lesson.authoring}
        toolboxName={
          lesson.tasks.find((t) => t.id === project?.currentTaskId)?.toolbox
            ?? lesson.toolbox
        }
        hints={lesson.tasks.find((t) => t.id === project?.currentTaskId)?.hints}
        // Facilitator-only teacher key for the current step (gated inside
        // AppLabPanel to verified teachers/admins). intendedSolution is prose;
        // solutionBlocks is the Blockly serialization rendered as a read-only key.
        // A `create` step is open-ended (any thoughtful answer wins), so it
        // gets no key at all — these props feed the 🗝️ popover only.
        teacherSolution={(() => { const t = lesson.tasks.find((x) => x.id === project?.currentTaskId) as { stepType?: string; intendedSolution?: string } | undefined; return t?.stepType === "create" ? undefined : t?.intendedSolution; })()}
        teacherSolutionBlocks={(() => { const t = lesson.tasks.find((x) => x.id === project?.currentTaskId) as { stepType?: string; solutionBlocks?: object } | undefined; return t?.stepType === "create" ? undefined : t?.solutionBlocks; })()}
        teacherNote={lesson.tasks.find((t) => t.id === project?.currentTaskId)?.teacherNote}
        teacherKey={(lesson.tasks.find((t) => t.id === project?.currentTaskId) as { teacherKey?: { teaches?: string } } | undefined)?.teacherKey}
        stageType={
          lesson.tasks.find((t) => t.id === project?.currentTaskId)?.stageType
            ?? lesson.stage
            ?? "sprite"
        }
        stageConfig={
          lesson.tasks.find((t) => t.id === project?.currentTaskId)?.stageConfig
        }
        starterBlocks={
          lesson.tasks.find((t) => t.id === project?.currentTaskId)?.starterBlocks
        }
        // Per-task retention is the DEFAULT for every BlockLab lesson: each step
        // (puzzle) keeps its OWN canvas and never goes blank, Tiny AND Robo,
        // whose steps are independent mazes. A lesson that genuinely wants one
        // shared/cumulative program can opt out with `sharedWorkspace: true`.
        perTaskRetain={(lesson as { sharedWorkspace?: boolean }).sharedWorkspace !== true}
        onWin={handleMazeWin}
        embeddedStage={lesson.sidebarMode === "stepFocus" || lesson.sidebarMode === "shell"}
        externalMazeStageRef={
          lesson.sidebarMode === "stepFocus" || lesson.sidebarMode === "shell" ? mazeStageRef : undefined
        }
        externalTapRef={characterTapRef}
        onConsole={pushBlocklyConsole}
      />
      </Suspense>
    ) : null;

  // runtime:"web" block steps host the block canvas as the BlockLab center TAB
  // (inside EditorTabs), so the tab strip, LabConcepts, LabChat, BugReport and
  // step navigation all stay — the canvas replaces only the editor, not the shell.
  const webBlockLabNode =
    isBlocksStep && currentTaskDef ? (
      <Suspense fallback={<BlockLabLoading />}>
      <WebBlockLab
        teacherKeyAllowed={teacherKeyAllowed}
        teacherSolutionBlocks={(() => { const t = lesson.tasks.find((x) => x.id === project?.currentTaskId) as { stepType?: string; solutionBlocks?: object } | undefined; return t?.stepType === "create" ? undefined : t?.solutionBlocks; })()}
        teacherKey={(lesson.tasks.find((t) => t.id === project?.currentTaskId) as { teacherKey?: { teaches?: string } } | undefined)?.teacherKey}
        key={projectId}
        projectId={projectId}
        toolbox={currentTaskDef.blockCanvas?.toolbox}
        initialBlocks={project?.appLabProjects?.[projectId]?.blocks}
        starterBlocks={blockSeed}
        onSource={handleBlockSource}
        fill={(src) => fillTemplate(src, project?.characterSheet ?? {})}
        onSaveBlocks={(b) => setAppLabBlocks(projectId, b)}
        onCheck={run}
        running={running}
        checkMsg={webCheckMsg}
        hints={currentTaskDef.hints}
      />
      </Suspense>
    ) : null;

  // Python block steps: the same BlockLab tab slot, the Python canvas. The
  // generated program is written into THIS step's codeBuffers entry (no file
  // tab); ▶ Run & Check grades it through the unchanged Pyodide run() path.
  // A finished Python-blocks step is held on the canvas (see run()); the
  // homework sheet's "Next →" carries the child on to the next step's slides.
  const pyNextIdx = isPyBlocksStep && currentTaskDef ? lesson.tasks.findIndex((t) => t.id === currentTaskDef.id) + 1 : -1;
  const pyNextTask = pyNextIdx > 0 ? lesson.tasks[pyNextIdx] : undefined;
  const pyContinue =
    currentTaskDef && pyNextTask && project?.completedTaskIds?.includes(currentTaskDef.id)
      ? { label: `Next: ${pyNextTask.title} →`, go: () => { selectTask(pyNextTask.id); if (lesson.outputInRail) setActiveTabId(PSEUDO_TAB.concepts); } }
      : undefined;
  pyValidatorRef.current = isPyBlocksStep ? currentTaskDef?.validator : undefined;
  const pyBlockLabNode =
    isPyBlocksStep && currentTaskDef ? (
      <Suspense fallback={<BlockLabLoading />}>
      <PyBlockLab
        teacherKeyAllowed={teacherKeyAllowed}
        teacherSolutionBlocks={(() => { const t = currentTaskDef as { stepType?: string; solutionBlocks?: object }; return t.stepType === "create" ? undefined : t.solutionBlocks; })()}
        teacherKey={(currentTaskDef as { teacherKey?: { teaches?: string } }).teacherKey}
        key={projectId}
        projectId={projectId}
        toolbox={currentTaskDef.blockCanvas?.toolbox}
        initialBlocks={project?.appLabProjects?.[projectId]?.blocks}
        starterBlocks={blockSeed}
        onSource={(code) => { const cur = useStore.getState().projects[projectId]?.currentTaskId; if (cur) setCode(projectId, cur, code); }}
        onSaveBlocks={(b) => setAppLabBlocks(projectId, b)}
        onCheck={(answers) => void run(answers)}
        runLive={runPyLive}
        sheetGoal={(currentTaskDef as { pySheet?: { goal?: SheetGoal } }).pySheet?.goal}
        defaultAnswers={lesson.pyMachine?.answers}
        running={running}
        // Machine lessons: the reason lives on the rail sheet and in the Console
        // (unread badge); a header copy went stale the moment the child fixed it.
        checkMsg={lesson.pyMachine ? null : webCheckMsg}
        hints={currentTaskDef.hints}
        lastRun={pyRun}
        machineTitle={lesson.pyMachine?.title}
        persona={lesson.pyMachine?.persona}
        // In the rail layout the standard bottom nav carries the child on;
        // the sheet keeps only Anya's reaction.
        onContinue={lesson.pyMachine && pySheetSlot ? undefined : pyContinue}
        sheetSlot={lesson.pyMachine ? pySheetSlot : null}
      />
      </Suspense>
    ) : null;

  // A block lesson's story/recap steps have nothing to build, but the BlockLab
  // tab stays (like every maths world's "quiet right now" board): one general
  // note, the same on every such step, instead of the tab vanishing and the centre
  // going blank when it was the selected one.
  const hasBlockSteps = lesson.tasks.some((t) => !!t.blockCanvas);
  const blockLabIdleNode =
    hasBlockSteps && !isBlocksStep && !isPyBlocksStep ? (
      <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-8" style={{ background: "#0f1424" }}>
        <div style={{ fontSize: 52 }}>🧩</div>
        <div className="text-lg font-extrabold" style={{ color: "#e6e9f5" }}>Nothing to build on this step</div>
        <div className="text-sm max-w-sm" style={{ color: "#9aa3c0", lineHeight: 1.55 }}>
          This step has no blocks. Read it in <b style={{ color: "#c4b5fd" }}>LabConcepts</b>, then carry on.
        </div>
        <button
          type="button"
          onClick={() => setActiveTabId(PSEUDO_TAB.concepts)}
          className="mt-1 rounded-full px-4 py-2 text-sm font-bold"
          style={{ background: "#3B82F6", color: "#fff" }}
        >
          Open LabConcepts →
        </button>
      </div>
    ) : null;

  // G7 — durable "Your comic.pdf ⬇" chip for the comic rail's Output band.
  // Backed by the persisted lastPdf (store), NOT the ephemeral console entries,
  // so it survives Clear / remounts / step navigation and is still there on the
  // ship-it step. Href precedence: persisted dataUrl (small PDFs) → session
  // cache (big PDFs, this session) → the saved Output asset's public URL
  // (any PDF, after a reload).
  const lastPdf = lesson?.outputInRail ? project?.appLabProjects?.[projectId]?.lastPdf : undefined;
  let lastPdfHref: string | undefined;
  if (lastPdf) {
    lastPdfHref = lastPdf.dataUrl ?? bigPdfSessionCache.get(`${projectId}/${lastPdf.name}`);
    if (!lastPdfHref) {
      const assetId = (project?.outputIds ?? []).find((id) => assets[id]?.filename === lastPdf.name);
      if (assetId) lastPdfHref = assets[assetId]?.public_url;
    }
  }
  const railPdfChip =
    lastPdf && lastPdfHref ? (
      <a
        href={lastPdfHref}
        {...(lastPdfHref.startsWith("data:")
          ? { download: lastPdf.name }
          : { target: "_blank", rel: "noreferrer" })}
        className="shrink-0 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[12px] font-bold no-underline"
        /* Hardcoded light colours to match this rail's white chrome (it never
           theme-flips), independent of the dark console below. */
        style={{ background: "#f0fdf4", color: "#15803d", borderBottom: "1px solid #dcfce7" }}
        title={`Download ${lastPdf.name}`}
      >
        <span aria-hidden>📕</span>
        <span className="truncate">Your {lastPdf.name}</span>
        <span aria-hidden>⬇</span>
      </a>
    ) : null;

  return (
    <div className="h-full flex">
      {lesson.preview === "simulation" && (
        // Module 8 batch 8.1: on every step, not only on the boards. Never
        // blocks a click (pointer-events none).
        <div
          data-testid="simulation-preview-banner"
          role="note"
          // Anchored just right of the lesson tabs (they are left-aligned and
          // end near 460px), so it never covers a tab at desktop or tablet widths.
          style={{ position: "fixed", top: 64, left: 480, zIndex: 60, pointerEvents: "none", maxWidth: "calc(100vw - 640px)", overflow: "hidden", textOverflow: "ellipsis",
            background: "#fff7ed", color: "#7c2d12", border: "1.5px solid #ea580c", borderRadius: 999, padding: "3px 12px",
            fontSize: 12, fontWeight: 800, letterSpacing: ".02em", whiteSpace: "nowrap", boxShadow: "0 1px 4px rgba(0,0,0,.08)" }}
        >
          SIMULATION PREVIEW · no progress or XP
        </div>
      )}
      {/* Files sidebar hides ENTIRELY on the BlockLab tab, the kid said
       *  they didn't want the Files+Assets column duplicating space next
       *  to the continuous-toolbox category rail + palette. So BlockLab
       *  becomes its OWN leftmost panel (categories + palette acts as
       *  the visual replacement for Files). On every other tab Files
       *  returns to its normal spot. */}
      {/* Files live in the LEFT column for every mode, including codeLab (the
       *  familiar Files/Assets sidebar the kid expects). The rail keeps its own
       *  collapsible Files cell too; this just restores the left bar. Hidden only
       *  on the BlockLab tab, whose palette visually replaces it. */}
      {/* Quiz Master: the panel stays beside the Lab too (a closed step file is
          found here), lists only the steps reached so far (no opening a later
          step's code out of order), and opening a file selects its step, as
          a click on its tab does. */}
      {(activeTabId !== PSEUDO_TAB.applab || qmLabOn) && lessonUsesFiles && (
        <FilesPanel
          projectId={projectId}
          open={leftOpen}
          onToggle={toggleLeftSidebar}
          codeFiles={qmLesson ? allFiles.filter((f) => !lesson?.tasks.some((t) => t.id === f.id) || f.id === project?.currentTaskId || !!project?.completedTaskIds?.includes(f.id)) : allFiles}
          openTabIds={openTabIds}
          activeTabId={activeTabId}
          onOpenFile={qmLesson ? (id) => { openTab(id); if (lesson?.tasks.some((t) => t.id === id)) selectTask(id); } : openTab}
          // Quiz Master, per step: ASSETS (upload, made pictures) only on a step
          // whose own action makes or takes a picture or file. Other lessons:
          // unchanged (shown).
          showAssets={qmLesson ? (() => {
            const t = lesson?.tasks.find((x) => x.id === activeTabId) ?? lesson?.tasks.find((x) => x.id === project?.currentTaskId);
            return ["image", "upload", "character-sheet"].includes(t?.cta?.action ?? "");
          })() : undefined}
        />
      )}
      <div className="flex-1 min-w-0 flex flex-col relative">
        <div className="flex-1 min-h-0 flex flex-col" style={qmOtherBoard ? { minHeight: 180 } : undefined}>
          <EditorTabs
            projectId={projectId}
            /* Block steps: the blocks own the code, so hide the editable file tabs
             * (the read-only "See the code" panel lives inside the canvas). */
            tabs={isBlocksStep || isPyBlocksStep ? [] : tabs}
            activeTabId={activeTabId}
            onActivate={(id) => {
              setActiveTabId(id);
              if (lesson.tasks.some((t) => t.id === id)) {
                selectTask(id);
              }
            }}
            onCloseTab={closeTab}
            onRun={run}
            running={running}
            restoring={!runReady}
            /* Concy (LabChat) is a center tab in codeLab too; LabBoard stays dropped
             * in text-coding. On a block step the BlockLab tab hosts WebBlockLab (the
             * canvas), so the tab strip / LabConcepts / LabChat / nav all remain. */
            // Quiz Master lessons get Concy too, like every other lesson: only the
            // lesson's own ai.ask runs on recordings, never the chat helper.
            chatbotPanel={chatbotNode}
            whiteboardPanel={isCodeLab ? undefined : whiteboardNode}
            conceptsPanel={conceptsNode}
            // Quiz Master card-lab step: the Lab tab (the BlockLab slot) holds
            // the step's board, full height; the code has its own .py tab.
            appLabPanel={qmLabOn && qmPanelTask && qmPanelKind && qmLabCfg ? (
              <div key={`board-${qmPanelTask.id}`} data-testid="qm-lab" className="relative flex-1 min-h-0 flex flex-col overflow-hidden" style={{ background: "#faf9fe" }}>
                {/* The 🗝️ on the Lab too (a teacher looking at the board has the
                    answers), below the title bar like the other Lab boards'.
                    Same gate as the code tab's key: teachers only, no create step. */}
                {teacherKeyAllowed && (qmPanelTask as { stepType?: string }).stepType !== "create" && (
                  <div style={{ position: "absolute", top: 53, right: 0, width: 0, height: 0, zIndex: 30 }}>
                    <TeacherKeyFab
                      teaches={(qmPanelTask as { teacherKey?: { teaches?: string } }).teacherKey?.teaches}
                      solution={(qmPanelTask as { intendedSolution?: string }).intendedSolution}
                      answers={boardAnswers(qmLabCfg, qmPanelTask.id)}
                    />
                  </div>
                )}
                <LabBoardNavContext.Provider value={qmBoardNav}>
                  <QmOpenCodeContext.Provider value={() => openTab(qmPanelTask.id)}>
                    <QmRunNoteContext.Provider value={qmRunNote?.taskId === qmPanelTask.id ? qmRunNote.text : undefined}>
                      <QmBoard projectId={projectId} taskId={qmPanelTask.id} kind={qmPanelKind} lab={qmLabCfg} onAccepted={qmOnAccepted} />
                    </QmRunNoteContext.Provider>
                  </QmOpenCodeContext.Provider>
                </LabBoardNavContext.Provider>
              </div>
            ) : isBlocksStep ? webBlockLabNode : isPyBlocksStep ? pyBlockLabNode : blockLabIdleNode ?? (isCodeLab ? undefined : appLabNode)}
            appLabTab={
              qmLabOn
                ? { label: "🔧 Lab", text: "Lab", tint: "#8839ef" } // the same Lab tab as the paid Hatch boards
                : isBlocksStep || isPyBlocksStep || blockLabIdleNode
                ? { label: "🧩 Build with blocks", text: "BlockLab", tint: lesson.runtime !== "web" ? "#3B82F6" : "#7C4DFF" } // "BlockLab", as in every other lesson (EditorTabs' default)
                : isMathStage
                  ? isCandyStage
                    ? { label: "🍬 Tiny's Candy Shop", text: "Candy Shop", tint: "#f5588f" }
                    : isTowerStage
                      ? { label: "🏗️ Maya's Tower Crew", text: "Tower Crew", tint: "#0E7C7B" }
                      : isBridgeStage
                        ? { label: "🌉 Bridge-Builder", text: "Bridge", tint: "#3d7dca" }
                        : isCoordStage
                          ? { label: "🗺️ City Map", text: "Map", tint: "#1f9e86" }
                          : isProbStage
                            ? { label: "🎲 Probability Lab", text: "Probability Lab", tint: "#3b82f6" }
                            : isDoodleStage
                              // Teach the Machine L1-L5 (railTeacherBrief) call this tab "Lab" (Suneet 2026-11-16); every other lesson keeps "Studio"
                              ? (lesson.railTeacherBrief ? { label: "🎨 Doodle Lab", text: "Lab", tint: "#7c3aed" } : { label: "🎨 Doodle Studio", text: "Studio", tint: "#7c3aed" })
                            : isLinearStage
                              ? { label: "📈 The Line Lab", text: "Line Lab", tint: "#4f46e5" }
                            : lesson.stage === "pizza"
                              ? { label: "🍕 Nonna's Pizza", text: "Nonna's Pizza", tint: "#e8853a" }
                              // Every world names its own workspace — the candy
                              // shop, the gorge, Nonna's kitchen. The Hatch was
                              // the only one calling it "Activity".
                              : isTrainerStage
                                ? { label: "🔧 Lab", text: "Lab", tint: "#8839ef" }
                                : { label: "🧪 Activity", text: "Activity", tint: "#3b82f6" }
                  : undefined
            }
            /* Block/no-typing lessons don't generate code, and recorded (offline) practice must
               not reach a live model, so both drop the ✨ AI helper. */
            hideAi={lesson.tasks.some((t) => !!t.blockCanvas) || qmLesson}
            editorFontSize={lesson.outputInRail ? 15 : undefined}
            // Quiz Master prompts are long strings; wrap so the whole prompt is in view.
            editorWrap={qmLesson}
            teacherKeyAllowed={teacherKeyAllowed}
            // Same create-step exclusion as the other three key surfaces: an
            // open-ended step has no right answer, so it offers none here either.
            teacherSolution={(() => { const t = lesson.tasks.find((x) => x.id === activeTabId) as { stepType?: string; intendedSolution?: string } | undefined; return t?.stepType === "create" ? undefined : t?.intendedSolution; })()}
            teacherNote={(() => { const t = lesson.tasks.find((x) => x.id === activeTabId) as { stepType?: string; teacherNote?: string } | undefined; return t?.stepType === "create" ? undefined : t?.teacherNote; })()}
            // Quiz Master: the answer key also covers the board (derived from the lab).
            teacherBoardAnswers={qmLesson && qmLabCfg ? boardAnswers(qmLabCfg, activeTabId) : undefined}
          />
        </div>
        {/* Quiz Master lessons without a card lab: the step's instruction, the
            quiz preview and the last replies under the code. (Lab board steps
            have their board in the Lab tab, and the code tab is the code alone.) */}
        {qmOtherBoard && (
          <div key={`board-${qmRailTaskId}`} className="shrink-0 overflow-y-auto"
            style={{ borderTop: "1px solid #e6e3f0", background: "#faf9fe", maxHeight: "46vh" }}>
            <div className="p-3" style={{ background: "#faf9fe" }}>
              <div className="mb-2 flex items-start justify-between gap-3">
                <div data-testid="qm-board-instruction" className="text-[14px] font-extrabold" style={{ color: "#1f2937" }}>{qmBoardInstruction}</div>
                <MistakeLogChip projectId={projectId} />
              </div>
              {qmHasQuiz && <QuizPreview projectId={projectId} />}
              {qmHasReplies && qmRailTaskId && <LastReplies projectId={projectId} taskId={qmRailTaskId} />}
            </div>
          </div>
        )}
        {/* Quiz Master: the console docks under the editor, shown only while a
            code file is open (never beside teaching, quizzes or the recap). */}
        {qmConsoleVisible && (
          <div data-testid="qm-console" className="shrink-0 flex flex-col" style={{ height: qmOtherBoard ? 140 : 176, borderTop: "1px solid var(--ctp-surface0)", background: "var(--panel-bg)" }}>
            <div className="shrink-0 px-3 pt-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em]" style={{ color: "var(--ctp-subtext0)" }}>Console</div>
            <div className="flex-1 min-h-0">
              <ConsolePanel entries={consoleEntries} onClear={() => setOutput([])} emptyHint="Press Run. What your program prints shows up here." />
            </div>
          </div>
        )}
        {/* Notes/Console drawer, restored for codeLab too (the console at the
         *  bottom is the familiar coding spot; it also keeps a collapsed cell in
         *  the rail). Hidden only on the BlockLab tab (kids dropping blocks don't
         *  need a stdout log, and the reclaimed height lets Blockly breathe). It's
         *  an OVERLAY drawer: the tab strip stays pinned at the bottom (~28px) and
         *  the expanded body FLOATS above it, collapsed until you click a tab.
         *  Suppressed entirely for `outputInRail` lessons (comic-code) — their
         *  run output is pinned in the CodeLabSidebar rail instead. */}
        {/* The Notes/Console strip was hidden on the block canvas, so a planner
            student on a Blocks step never saw the console that was actively
            filling with "Running your app…" and "Step complete" (reported from a
            real session, step 7). Web lessons keep the strip on the canvas: the
            phone preview shows the RESULT, the console shows what RAN, and a
            child debugging their own JavaScript needs both. Block lessons that
            teach without a console (Tiny, Robo) are unchanged. */}
        {/* ── Bottom strip (📝 Notes · 💻 Console · 💡 Tips) — HIDDEN 2026-09-02 ──
         *  Removed from the UI on purpose. Kept fully intact and gated off (not
         *  deleted) so each piece can return independently:
         *    • Notes   → to be brought back (position TBD).
         *    • Console → relocating to a new position + function (TBD).
         *    • Tips    → relocating to a new position + function (TBD).
         *  The drawer body, the tab strip, and all supporting state
         *  (bottomTab / consoleHeight / toggleBottomPanel / the run→console
         *  auto-flip) are still wired — they're just not rendered.
         *  RESTORE: delete the leading `(false as boolean) &&` to re-show the
         *  whole strip exactly as before, then trim to whichever tabs you want.
         *  (`as boolean` keeps TS narrowing `lesson` non-null inside the block;
         *  a bare `false` would trip a spurious "possibly null" on it.)
         *  (Note: the G7–8 codeLab console lives in CodeLabSidebar, not here,
         *  so text-coding lessons are unaffected by this.) */}
        {/* P0.1 SLICE: console visibility now driven by consolePanelVisible
         *  (was hard-gated off 2026-09-02). P0.2 extracts this into <CodePanel>
         *  with profile-driven panelMode; here it's the minimal un-gate. */}
        {bottomStripVisible && (
          <div className="shrink-0 relative" style={{ zIndex: 60 }}>
            {/* Expanded body OVERLAYS the tab body (absolute bottom-full): it
             *  floats ON TOP of the blocks canvas / LabConcepts reader without
             *  shrinking them. zIndex is lifted above Blockly's palette/flyout so
             *  the overlay is never clipped by it. Collapse by clicking the tab. */}
            {consoleHeight > 80 && (
              <div
                className="absolute left-0 right-0 bottom-full flex flex-col"
                style={{
                  height: consoleHeight,
                  backgroundColor: tinyDesign ? "#ffffff" : "var(--panel-bg)",
                  borderTop: tinyDesign ? "1px solid #ece9f4" : "1px solid var(--ctp-surface0)",
                  boxShadow: tinyDesign ? "0 -12px 28px rgba(60,60,90,0.10)" : "0 -12px 28px rgba(0,0,0,0.30)",
                }}
              >
                <ResizeHandle value={consoleHeight} onResize={setConsoleHeight} minPx={120} maxPx={600} />
                {tinyDesign ? (
                  // L1 preview: white drawer, a header row + a light rounded
                  // content box (matches the mockup design).
                  <div className="flex-1 min-h-0 flex flex-col px-4 pt-3 pb-4">
                    <div className="flex justify-between items-center mb-2.5 px-0.5">
                      <h3 className="text-[13px] font-extrabold flex items-center gap-1.5" style={{ color: "#4a4f63" }}>
                        {bottomTab === "problems" ? "⚠️ Problems" : "💻 Console"}
                      </h3>
                      <button
                        onClick={() => toggleBottomPanel(bottomTab)}
                        className="p-1 rounded-md hover:bg-slate-100 transition-colors"
                        style={{ color: "#9aa0ad" }}
                        title="Close" aria-label="Close panel"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                      </button>
                    </div>
                    <div className="flex-1 min-h-0 rounded-xl overflow-hidden" style={{ border: "1px solid #e9e9f0", background: "#ffffff", boxShadow: "inset 0 1px 3px rgba(0,0,0,0.04)" }}>
                      {bottomTab === "problems" ? (
                        <ConsolePanel entries={problemEntries} onClear={() => setOutput([])} light emptyHint="No problems yet 🎉. Errors from a run show up here." />
                      ) : (
                        <ConsolePanel entries={consoleEntries} onClear={() => setOutput([])} light emptyHint={lesson.runtime === "web" ? "Nothing here yet. Drag blocks and press ✓ Check. Messages from your app show up here." : undefined} />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 overflow-hidden">
                    {bottomTab === "tips" || teacherStripOnly ? (
                      <TipsPanel
                        stepTitle={lesson.tasks.find((x) => x.id === project?.currentTaskId)?.title}
                        tips={(() => {
                          const cur = lesson.tasks.find((x) => x.id === project?.currentTaskId) as
                            | { theory?: { beats?: unknown[] }; teacherNote?: string; intendedSolution?: string; commonError?: string; teacherKey?: { teaches?: string } }
                            | undefined;
                          const beatTips = ((cur?.theory?.beats ?? []) as { teacherNote?: string; say?: string }[])
                            .map((b) => ({ say: b.say, note: b.teacherNote }))
                            .filter((t) => t.say || t.note);
                          if (!isTrainerStage || !cur) return beatTips;
                          // Trainer steps: the step-level key line, note, solution and
                          // watch-for have no other surface (no AppLabPanel key here),
                          // so they lead the list, beat notes follow.
                          const stepTips: { say?: string; note?: string }[] = [];
                          if (cur.teacherKey?.teaches) stepTips.push({ note: `Key idea: ${cur.teacherKey.teaches}` });
                          if (cur.teacherNote) stepTips.push({ note: cur.teacherNote });
                          if (cur.intendedSolution) stepTips.push({ note: `Solution: ${cur.intendedSolution}` });
                          if (cur.commonError) stepTips.push({ note: `Watch for: ${cur.commonError}` });
                          return [...stepTips, ...beatTips];
                        })()}
                      />
                    ) : bottomTab === "problems" ? (
                      <ConsolePanel entries={problemEntries} onClear={() => setOutput([])} emptyHint="No problems yet 🎉. Errors from a run show up here." />
                    ) : (
                      <ConsolePanel entries={consoleEntries} onClear={() => setOutput([])} emptyHint={lesson.runtime === "web" ? "Nothing here yet. Drag blocks and press ✓ Check. Messages from your app show up here." : undefined} />
                    )}
                  </div>
                )}
              </div>
            )}
            {/* Tab strip, always in flow at the bottom. Click a tab to open the
             *  drawer; click the already-open tab to close it. */}
            <div
              className="flex items-center shrink-0 gap-1.5"
              style={{
                backgroundColor: tinyDesign ? "#ffffff" : "var(--ctp-mantle)",
                borderTop: tinyDesign ? "1px solid #ece9f4" : "1px solid var(--ctp-surface0)",
                borderBottom: tinyDesign ? "1px solid #ece9f4" : "1px solid var(--ctp-surface0)",
                height: tinyDesign ? 44 : 28,
                paddingLeft: tinyDesign ? 12 : 0,
                paddingRight: tinyDesign ? 12 : 0,
              }}
            >
              {!teacherStripOnly && (
                <BottomTab
                  label="💻 Console"
                  active={bottomTab === "console" && consoleHeight > 80}
                  tint={tinyDesign ? "#10b981" : "var(--ctp-green)"}
                  light={tinyDesign}
                  onClick={() => toggleBottomPanel("console")}
                  badge={consoleUnread > 0 ? consoleUnread : undefined}
                />
              )}
              {/* Problems only appears when there IS a problem — a real crash /
               *  error (stderr/traceback). Block lessons rarely produce one, so
               *  the tab stays hidden instead of sitting empty and confusing.
               *  Machine lessons: never. Their errors are already in the Console
               *  (output in ONE place), and this subset outlives the fix. */}
              {problemEntries.length > 0 && !lesson?.pyMachine && (
                <BottomTab
                  label="⚠️ Problems"
                  active={bottomTab === "problems" && consoleHeight > 80}
                  tint={tinyDesign ? "#ef4444" : "var(--ctp-red)"}
                  light={tinyDesign}
                  onClick={() => toggleBottomPanel("problems")}
                  badge={problemEntries.length}
                />
              )}
              {/* Teacher-ONLY Tips tab (focus lessons). focusTeacherAllowed is
               *  false for any /play student, so a child never sees this tab. */}
              {focusTeacherAllowed && (
                <BottomTab
                  label="💡 Tips"
                  active={bottomTab === "tips" && consoleHeight > 80}
                  tint={tinyDesign ? "#f59e0b" : "#e8a54a"}
                  light={tinyDesign}
                  onClick={() => toggleBottomPanel("tips")}
                />
              )}
            </div>
          </div>
        )}
      </div>
      {/* right-answer and all-done celebrations, for a lesson that opts in (schema.ts celebrations) */}
      {lesson.celebrations ? <CelebrateWatcher projectId={projectId} tasks={lesson.tasks} /> : null}
      {lesson.sidebarMode === "codeLab" ? (
        // Grade 7-8 text-coding: editor-only center (left) + this accordion
        // rail. Console/Files/Concy were relocated here from the drawer/left
        // column/center pseudo-tabs; the run()/gradeSolution loop + all data
        // flow (consoleEntries, codeBuffers, chat context) stays intact.
        <CodeLabSidebar
          lesson={lesson}
          projectId={projectId}
          consoleEntries={consoleEntries}
          onClearConsole={() => setOutput([])}
          // Quiz Master: picking a step in the rail (or its Next) opens that
          // step's slides, never the previous step's code file.
          onSelectTask={qmLesson ? (id: string) => { selectTask(id); setActiveTabId(PSEUDO_TAB.concepts); } : selectTask}
          onCtaAction={handleTaskCta}
          onOpenFile={openTab}
          codeFiles={allFiles}
          openTabIds={openTabIds}
          activeTabId={activeTabId}
          // Machine lessons: nothing live off the BlockLab canvas, so the rail
          // shows the whole-lesson step list there, like every other rail.
          railIdle={!!lesson.pyMachine && !(isPyBlocksStep && activeTabId === PSEUDO_TAB.applab)}
          // Rule book R2: Quiz Master's rail is the step list only.
          activityRail={qmLesson ? "empty" : undefined}
          previewSlot={
            lesson.runtime === "web" ? (
              <PhonePreview ref={phonePreviewRef} onMessage={appendPreviewMsg} storageKey={projectId} explainReload={explainReload} />
            ) : lesson.pyMachine ? (
              // Always mounted (PyBlockLab portals the sheet in); hidden while the
              // rail is idle, when the step list fills the rail instead.
              <div ref={setPySheetSlot} className="mt-1 relative flex-1 min-h-[300px] flex flex-col" style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #e6e3f0" }} />
            ) : qmLesson ? (
              // Quiz Master: nothing in the rail but the steps (the board is under the editor).
              <></>
            ) : lesson.outputInRail ? (
              // comic-code: the run output console sits in the pinned band where a
              // web lesson shows its phone preview, so the code rail matches planner.
              // Height is viewport-aware (G5): full 426px on tall monitors
              // (100vh-420 ≥ 426 from ~846px viewports up, i.e. unchanged there),
              // shrinking to 300px on short laptops so the step instructions above
              // never collapse. ConsolePanel scrolls internally either way.
              <div className="mt-1 flex flex-col" style={{ height: "clamp(300px, calc(100vh - 420px), 426px)", borderRadius: 12, overflow: "hidden", border: "1px solid #e6e3f0" }}>
                {railPdfChip}
                {railArtCard && <ArtCheckCard card={railArtCard} {...artHandlers} />}
                <div className="flex-1 min-h-0">
                  <ConsolePanel entries={consoleEntries} onClear={() => setOutput([])} emptyHint="Make a picture or run your code, and it shows up here." fillWidth />
                </div>
              </div>
            ) : undefined
          }
        />
      ) : lesson.sidebarMode === "shell" ? (
        // Next-gen: horizontal tabs (EditorTabs, left) + this resizable, cohesive
        // right rail. embeddedStage routes the stage into ShellSidebar.
        <ShellSidebar
          lesson={lesson}
          mazeStageRef={mazeStageRef}
          onSelectTask={selectTask}
          onMarkDone={(taskId) => {
            const t = lesson.tasks.find((x) => x.id === taskId);
            stopTimer(projectId, taskId);
            markTaskComplete(projectId, taskId);
            if (t?.conceptIds) unlockConcepts(t.conceptIds, projectId, taskId);
            if (t?.stageType === "workshop") setMazeWinTaskId(taskId);
          }}
          onUnmark={(taskId) => unmarkTaskComplete(projectId, taskId)}
          onOpenConcept={(task) => {
            if (!task.theory) return;
            setLabConcepts({
              kind: "theory",
              theory: task.theory,
              conceptIds: task.conceptIds,
              introducesConcept: task.introducesConcept,
              projectId,
              taskId: task.id,
            });
            if (task.conceptIds?.length) unlockConcepts(task.conceptIds, projectId, task.id);
            setActiveTabId(PSEUDO_TAB.concepts);
          }}
          onCtaAction={handleTaskCta}
        />
      ) : lesson.sidebarMode === "stepFocus" ? (
        // Sprout-tier: one step at a time + embedded stage + prev/next arrows.
        // Robot Home et al.
        <SproutSidebar
          doodleValidity={doodleValidity}
          // the teacher's brief on the step cards: verified teacher (the 🗝️ gate) AND an opted-in lesson
          teacherBrief={teacherKeyAllowed && !!lesson.railTeacherBrief}
          lesson={lesson}
          mazeStageRef={mazeStageRef}
          onCharacterTap={onCharacterTap}
          onReplayStory={getOnboarding(projectId) ? () => setStoryReplay(true) : undefined}
          onSelectTask={selectTask}
          onMarkDone={(taskId) => {
            const t = lesson.tasks.find((x) => x.id === taskId);
            stopTimer(projectId, taskId);
            markTaskComplete(projectId, taskId);
            if (t?.conceptIds) unlockConcepts(t.conceptIds, projectId, taskId);
            // Workshop / AI tasks: the auto-splash was suppressed in
            // handleMazeWin so the kid could admire their painted rocket.
            // The "Done!" tap is the kid's deliberate move to advance ,
            // pop the celebration splash NOW so they get a proper "next
            // step" handoff.
            if (t?.stageType === "workshop") setMazeWinTaskId(taskId);
          }}
          onUnmark={(taskId) => {
            unmarkTaskComplete(projectId, taskId);
            // "tap to redo" → PIZZA ONLY: reset the board so the rail customer
            // returns to WAITING (not celebrating). Live L1-L5/robo mazes must NOT
            // reset here (prod leaves the solved board in place on a redo tap).
            if (lesson?.stage === "pizza" || lesson?.stage === "candy" || lesson?.stage === "tower" || lesson?.stage === "probability" || lesson?.stage === "linear") mazeStageRef.current?.reset?.();
          }}
          onOpenConcept={(task) => {
            // 📚 Learn button → open the concept DRAWER (the same ConceptDetail
            // panel the top-bar concept chip opens), floating over the current
            // view — NOT a tab switch (which did nothing when already on the
            // LabConcepts reader). A deliberate "I want to learn this", so it
            // still unlocks the concept.
            const cid = task.introducesConcept ?? task.conceptIds?.[0];
            if (!cid) return;
            if (task.conceptIds?.length) unlockConcepts(task.conceptIds, projectId, task.id);
            setConceptDrawerId(cid);
          }}
          onCtaAction={(action, task) => handleTaskCta(action, task)}
        />
      ) : (
        <LessonSidebar
          project={lesson}
          open={rightOpen}
          onToggle={toggleSidebar}
          onSelectTask={selectTask}
          onCtaAction={handleTaskCta}
          onTheoryOpen={useLegacyPopups ? undefined : (task) => {
            if (!task.theory) return;
            setLabConcepts({
              kind: "theory",
              theory: task.theory,
              conceptIds: task.conceptIds,
              introducesConcept: task.introducesConcept,
              projectId,
              taskId: task.id,
            });
            // Deliberate "Learn the concept" click → unlock it.
            if (task.conceptIds?.length) unlockConcepts(task.conceptIds, projectId, task.id);
            setActiveTabId(PSEUDO_TAB.concepts);
          }}
        />
      )}

      {fabOpen === "image"  && <GenerateImageModal projectId={projectId} ageBand={lesson?.ageBand} forcedFilename={forcedImageName ?? undefined} seedIdea={forcedSeedIdea ?? undefined} seedSourceUrls={forcedSourceUrls ?? undefined} seedPrompt={forcedSeedPrompt?.prompt} seedAspect={forcedSeedPrompt?.aspect} onClose={() => { setFabOpen(null); setForcedSeedIdea(null); setForcedSourceUrls(null); setForcedSeedPrompt(null); }} />}
      {fabOpen === "video"  && <GenerateVideoModal projectId={projectId} onClose={() => setFabOpen(null)} />}
      {fabOpen === "code"   && <NewCodeFileModal   projectId={projectId} onClose={() => setFabOpen(null)} />}
      {fabOpen === "upload" && <UploadModal        projectId={projectId} onClose={() => setFabOpen(null)} />}
      {/* Concept drawer opened by the right-rail 📚 Learn button — same
       *  ConceptDetail panel the top-bar chip opens, floating over any tab. */}
      {conceptDrawerId && (() => {
        const c = getConcept(conceptDrawerId);
        if (!c) return null;
        return (
          <ConceptDetail
            concept={c}
            progress={conceptProgress(completedTaskIdSet(allProjects), c.id)}
            meta={categoryMeta(c.category)}
            onClose={() => setConceptDrawerId(null)}
            alwaysOpen
          />
        );
      })()}
      {ghostMapTask && lesson && (
        <GhostMapModal
          onClose={() => {
            // Opening and reading the map IS this step, like saving a sheet.
            const t = ghostMapTask;
            setGhostMapTask(null);
            stopTimer(projectId, t.id);
            markTaskComplete(projectId, t.id);
            unlockConcepts(t.conceptIds ?? [], projectId, t.id);
            const idx = lesson.tasks.findIndex((x) => x.id === t.id);
            const nextT = lesson.tasks[idx + 1];
            if (nextT) selectTask(nextT.id);
          }}
        />
      )}
      {/* Learner-level milestones from the lesson JSON (Minimum / Core). */}
      {lesson && lesson.tasks.some((t) => t.milestone) && <LessonMilestones lesson={lesson} projectId={projectId} />}
      {fabOpen === "character-sheet" && characterTask && lesson && (
        <CharacterSheetModal
          projectId={projectId}
          fields={characterTask.cta?.fields ?? []}
          title={characterTask.cta?.title}
          kicker={characterTask.cta?.kicker}
          saveLabel={characterTask.cta?.label ? `${characterTask.cta.label} →` : undefined}
          onClose={() => { setFabOpen(null); setCharacterTask(null); }}
          onSaved={() => {
            // Saving the Character Sheet completes step 1 + advances (like an
            // image step auto-completing on the saved asset).
            const t = characterTask;
            setFabOpen(null); setCharacterTask(null);
            stopTimer(projectId, t.id);
            markTaskComplete(projectId, t.id);
            unlockConcepts(t.conceptIds ?? [], projectId, t.id);
            const idx = lesson.tasks.findIndex((x) => x.id === t.id);
            const nextT = lesson.tasks[idx + 1];
            if (nextT) selectTask(nextT.id);
          }}
        />
      )}

      {/* A first visit to a lesson with a story onboarding waits for the server
       *  load before deciding to open it (stateReady, above). Until then the
       *  lesson is covered with the onboarding's own backdrop, so the story card
       *  can never arrive on top of a lesson the child has already started
       *  (staging play 2026-11-11: it landed 9-15 s in, over a step in progress).
       *  Standard-size lessons only (lib/standardSizes): the demo lessons open exactly as they always have. */}
      {!stateReady && !holdExpired && usesStandardSizes(projectId) && !storyReplay && !!getOnboarding(projectId) && !!project
        && (project.completedTaskIds?.length ?? 0) === 0 && !project.introSeen && (
        <div
          data-onboarding-hold=""
          className="fixed inset-0 z-[150] flex items-center justify-center"
          style={{
            background:
              "radial-gradient(ellipse at 30% 20%, rgba(124,58,237,0.45) 0%, transparent 55%), " +
              "radial-gradient(ellipse at 70% 80%, rgba(236,72,153,0.30) 0%, transparent 55%), " +
              "rgba(8,8,18,0.98)",
          }}
        >
          <span className="font-bold animate-pulse" style={{ fontSize: 18, color: "rgba(255,255,255,0.8)" }}>Getting your lesson ready…</span>
        </div>
      )}
      {(() => {
        // Per-project story onboarding (storyboard slider + narration + chips),
        // driven by the registry, Robo, Tiny, and any future lesson with an
        // entry. Also opened on demand via the 📖 replay button (storyReplay).
        const ob = getOnboarding(projectId);
        if (!((introOpen || storyReplay) && ob)) return null;
        return (
          <RoboOnboardingOverlay
            project={lesson}
            slides={ob.slides}
            chips={ob.chips}
            titleEmoji={ob.titleEmoji}
            kicker={ob.kicker}
            storyLabel={ob.storyLabel}
            ctaLabel={ob.ctaLabel}
            introVideo={ob.introVideo}
            onClose={() => {
              setIntroOpen(false);
              setStoryReplay(false);
              markIntroSeen(projectId);
            }}
            onLetsStart={() => {
              // Land where the FIRST step wants: a story/teach step (no BlockLab
              // puzzle) opens on its LabConcepts story; a coding step opens on
              // BlockLab. (Was: always BlockLab, so a story first-step, e.g. L4
              // "The Dripping Sink", opened the empty canvas instead of the
              // story. This fires AFTER the mount tab-routing, so it, not the
              // mount, decides the first tab. Report 8cb889f4.)
              const usesBlockLab = lesson.tasks.some((t) => t.cta?.action === "applab") || !!lesson.stage;
              if (!usesBlockLab) return;
              const cur = lesson.tasks.find((t) => t.id === project?.currentTaskId);
              const stepHasBlockLab = !!cur?.stageType && cur.stageType !== "teach" && !(cur.stageType === "doodle" && cur.theory?.beats?.length);
              setActiveTabId(stepHasBlockLab ? PSEUDO_TAB.applab : PSEUDO_TAB.concepts);
            }}
          />
        );
      })()}
      {(introOpen || storyReplay) && !getOnboarding(projectId) && (
        <ProjectIntroOverlay
          project={lesson}
          onClose={() => { setIntroOpen(false); setStoryReplay(false); markIntroSeen(projectId); }}
          onLetsStart={() => {
            // K-2 path: the splash already carried task 1's video, so clicking
            // "Let's start" credits task 1, advances to the next task and
            // lands the student on BlockLab in one motion.
            const firstVideoTask = lesson.tasks.find((t) => t.cta?.videoUrl);
            if (firstVideoTask) {
              stopTimer(projectId, firstVideoTask.id);
              markTaskComplete(projectId, firstVideoTask.id);
              unlockConcepts(firstVideoTask.conceptIds ?? [], projectId, firstVideoTask.id);
              const idx = lesson.tasks.findIndex((t) => t.id === firstVideoTask.id);
              const nextTask = lesson.tasks[idx + 1];
              if (nextTask) {
                setCurrentTask(projectId, nextTask.id);
                startTimer(projectId, nextTask.id);
              }
            }
            if (lesson.tasks.some((t) => t.cta?.action === "applab")) {
              setActiveTabId(PSEUDO_TAB.applab);
            }
          }}
        />
      )}

      {quizTask?.quiz && (
        <QuizModal
          quiz={quizTask.quiz}
          onClose={() => setQuizTask(null)}
          onCompleted={() => {
            stopTimer(projectId, quizTask.id);
            markTaskComplete(projectId, quizTask.id);
            unlockConcepts(quizTask.conceptIds ?? [], projectId, quizTask.id);
          }}
        />
      )}

      {(() => {
        // Chapter checkpoint, fires AFTER the per-step LevelCompleteSplash
        // has been dismissed AND the kid has advanced from sparkys-cave to
        // the next step. Gating on currentTaskId (rather than just winTask
        // being null) avoids a race where this splash flashes for one frame
        // right after 'I did it!' before winTask gets set.
        if (winTask) return null;
        if (!lesson || !project) return null;
        const CHECKPOINT_TASK = "sparkys-cave";
        const NEXT_TASK = "sparkys-flashlight";
        if (project.currentTaskId !== NEXT_TASK) return null;
        if (!project.completedTaskIds.includes(CHECKPOINT_TASK)) return null;
        if ((project.checkpointsSeen ?? []).includes(CHECKPOINT_TASK)) return null;
        const rescuedIds =
          project.appLabProjects?.[projectId]?.rescuedFriends ?? [];
        const rescuedNames = (lesson.crew ?? [])
          .filter((c) => rescuedIds.includes(c.id))
          .map((c) => c.name);
        const safeLine = rescuedNames.length === 0
          ? "You earned a flashlight!"
          : rescuedNames.length === 1
            ? `${rescuedNames[0]} is safe.`
            : `${rescuedNames.slice(0, -1).join(", ")} & ${rescuedNames[rescuedNames.length - 1]} are safe.`;
        return (
          <ChapterCompleteSplash
            partLabel="Part 1 complete"
            title={safeLine}
            story="At the back of the cave, Sparky pressed a gift into your hand, a tiny flashlight. Glimmer's meadow is dark and tangled. We'll need light to find her."
            crew={lesson.crew ?? []}
            rescuedIds={rescuedIds}
            reward={{ emoji: "🔦", label: "Flashlight, look before you leap" }}
            onKeepGoing={() => markCheckpointSeen(projectId, CHECKPOINT_TASK)}
            onTakeBreak={() => markCheckpointSeen(projectId, CHECKPOINT_TASK)}
          />
        );
      })()}

      {winTask && (() => {
        // If this winning task rescued a friend, hand the splash the
        // friend's name/emoji/voiceLine so it can render the "You saved X!"
        // banner + speak the line.
        const rescuedId = winTask.rescuesFriend;
        const friend = rescuedId
          ? lesson?.crew?.find((m) => m.id === rescuedId)
          : undefined;
        return (
          <LevelCompleteSplash
            taskTitle={winTask.title}
            isLastLevel={isLastMazeLevel}
            stars={wonStars}
            mascot={lesson?.stage === "pizza" ? "🍕" : lesson?.stage === "archery" ? "🎯" : lesson?.stage === "candy" ? "🍬" : lesson?.stage === "tower" ? "🏗️" : lesson?.stage === "coord" ? "🗺️" : lesson?.stage === "probability" ? "🎲" : lesson?.stage === "linear" ? "📈" : lesson?.stage === "doodle" || lesson?.stage === "world" ? "🎨" : undefined}
            onNext={handleMazeNext}
            rescuedFriend={friend ? {
              name: friend.name,
              emoji: friend.emoji,
              voiceLine: friend.voiceLine,
            } : undefined}
          />
        );
      })()}
    </div>
  );
}

// Teacher-only tips for the CURRENT step, one line per slide in the order she
// teaches them. Plain, short, live-lesson guidance — never shown to a student
// (the tab that mounts this is gated on focusTeacherAllowed).
function TipsPanel({ tips, stepTitle }: { tips: { say?: string; note?: string }[]; stepTitle?: string }) {
  return (
    <div className="h-full overflow-y-auto px-4 py-3.5" style={{ background: "#fffdf7" }}>
      <div className="text-[11px] font-extrabold uppercase mb-2.5" style={{ color: "#b0864a", letterSpacing: "0.05em" }}>
        💡 Teacher tips{stepTitle ? ` · ${stepTitle}` : ""}
      </div>
      {tips.length ? (
        <ol className="space-y-2.5">
          {tips.map((tip, i) => (
            <li key={i} className="flex gap-2.5 items-start">
              <span className="shrink-0 inline-grid place-items-center rounded-full font-extrabold tabular-nums" style={{ width: 20, height: 20, fontSize: 11, background: "#f4e2bf", color: "#8a6a2f" }}>{i + 1}</span>
              <span className="min-w-0">
                {/* The beat's `say` is the READ-ALOUD script. On a stepFocus lesson
                 *  it is rendered nowhere else (showNarration is codeLab-only and
                 *  voice.speak is a no-op), so it was authored and then lost — 4.4k
                 *  characters in the candy lesson alone. It belongs to the teacher,
                 *  so it belongs here, beside the guidance rather than instead of it:
                 *  `say` is what to READ, teacherNote is what to DO. */}
                {tip.say ? (
                  <span className="block text-[13.5px] leading-relaxed" style={{ color: "#3a3320" }}>
                    <span className="font-extrabold" style={{ color: "#b0864a" }}>Read aloud · </span>
                    <span style={{ fontStyle: "italic" }}>“{tip.say}”</span>
                  </span>
                ) : null}
                {tip.note ? (
                  <span className={`block text-[13px] leading-relaxed${tip.say ? " mt-1" : ""}`} style={{ color: tip.say ? "#6b6350" : "#3a3320" }}>
                    {tip.say ? <span className="font-extrabold" style={{ color: "#b0864a" }}>Then · </span> : null}
                    {tip.note}
                  </span>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-[13px] italic" style={{ color: "#a99880" }}>No tips for this step.</p>
      )}
    </div>
  );
}

function BottomTab({
  label, active, tint, badge, onClick, light = false,
}: { label: string; active: boolean; tint: string; badge?: number; onClick: () => void; light?: boolean }) {
  // `light` = the L1 design preview: a rounded, tinted pill on a white rail
  // (colorful instead of the gray Catppuccin strip).
  return (
    <button
      onClick={onClick}
      className={
        light
          ? "relative px-3 py-1 text-[11px] font-bold rounded-full border transition-colors flex items-center gap-1"
          : "relative px-3 py-1.5 text-[11px] font-semibold transition-colors -mb-px border-b-2"
      }
      style={
        light
          ? {
              color: active ? tint : "#8b93a7",
              backgroundColor: active ? `${tint}18` : "transparent",
              borderColor: active ? `${tint}55` : "transparent",
            }
          : {
              color: active ? "var(--ctp-text)" : "var(--ctp-subtext0)",
              backgroundColor: active ? "var(--ctp-base)" : "transparent",
              borderBottomColor: active ? tint : "transparent",
            }
      }
    >
      {label}
      {badge !== undefined && (
        <span
          className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold tabular-nums"
          style={{ background: tint, color: light ? "#fff" : "var(--ctp-crust)" }}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

// The validator/grader now lives in lib/pyodide.ts (`gradeSolution`) because a
// real grade needs the Pyodide substrate (ast.parse) and the produced file
// bytes, not just stdout + filenames. See client/src/lib/validatorOps.ts for
// the DSL.
