import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LevelCompleteSplash } from "@/components/workspace/LevelCompleteSplash";
import { ChapterCompleteSplash } from "@/components/workspace/ChapterCompleteSplash";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "@/store";
import { FilesPanel } from "@/components/workspace/FilesPanel";
import { EditorTabs, EditorTab, PSEUDO_TAB } from "@/components/workspace/EditorTabs";
import { ConsolePanel, ConsoleEntry } from "@/components/workspace/ConsolePanel";
import { LessonSidebar, LessonProject, LessonTask } from "@/components/workspace/LessonSidebar";
import { SproutSidebar } from "@/components/workspace/SproutSidebar";
import type { MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import { ProjectIntroOverlay } from "@/components/workspace/ProjectIntroOverlay";
import { RoboOnboardingOverlay } from "@/components/workspace/RoboOnboardingOverlay";
import { QuizModal } from "@/components/workspace/QuizModal";
import { ChatPanel } from "@/components/workspace/ChatPanel";
import { AppLabPanel } from "@/components/workspace/AppLabPanel";
// (AppLabSidebarToolbox kept in repo for reference; not used now that
// continuous-toolbox renders the category rail + palette natively.)
import { NotesPanel } from "@/components/workspace/NotesPanel";
import { WhiteboardPanel } from "@/components/workspace/WhiteboardPanel";
import { LabConceptsPanel, LabConceptsContent } from "@/components/workspace/LabConceptsPanel";
import { ResizeHandle } from "@/components/shared/ResizeHandle";
import { GenerateImageModal } from "@/components/tools/GenerateImageModal";
import { GenerateVideoModal } from "@/components/tools/GenerateVideoModal";
import { NewCodeFileModal } from "@/components/tools/NewCodeFileModal";
import { UploadModal } from "@/components/tools/UploadModal";
import { runPython, uint8ToBase64, uint8ToDataUrl } from "@/lib/pyodide";
import { apiListLibrary, apiSaveOutput } from "@/lib/api";
import { isStudentSession } from "@/lib/studentSession";
import { isK2AgeBand } from "@/lib/gradeMode";
import { isRoboProject } from "@/lib/blockly/toolbox";
import projectIndex from "@/data/projects/index.json";

/** Only catalog-listed projects are loadable — parked projects keep their
 *  code + JSON in the repo (see data/projects/PARKED.md) but can't be
 *  reached by direct URL. */
const VISIBLE_PROJECT_IDS = new Set(projectIndex as string[]);

export function ProjectWorkspacePage() {
  const { projectId = "" } = useParams<{ projectId: string }>();
  const projectVisible = VISIBLE_PROJECT_IDS.has(projectId);
  const [lesson, setLesson] = useState<LessonProject | null>(null);

  const navigate = useNavigate();
  const markProjectComplete = useStore((s) => s.markProjectComplete);
  const saveProject = useStore((s) => s.saveProject);
  const userId = useStore((s) => s.userId);
  const project = useStore((s) => s.projects[projectId]);
  const assets = useStore((s) => s.assets);
  const rightOpen = useStore((s) => s.rightSidebarOpen);
  const leftOpen = useStore((s) => s.leftSidebarOpen);
  const toggleSidebar = useStore((s) => s.toggleSidebar);
  const toggleLeftSidebar = useStore((s) => s.toggleLeftSidebar);
  const loadProject = useStore((s) => s.loadProject);
  const ensureProject = useStore((s) => s.ensureProject);
  const setCurrentTask = useStore((s) => s.setCurrentTask);
  const markTaskComplete = useStore((s) => s.markTaskComplete);
  const unmarkTaskComplete = useStore((s) => s.unmarkTaskComplete);
  const markCheckpointSeen = useStore((s) => s.markCheckpointSeen);
  const startTimer = useStore((s) => s.startTimer);
  const stopTimer = useStore((s) => s.stopTimer);
  const setCode = useStore((s) => s.setCode);
  const putAsset = useStore((s) => s.putAsset);
  const putAssets = useStore((s) => s.putAssets);
  const addOutputToProject = useStore((s) => s.addOutputToProject);
  const unlockConcepts = useStore((s) => s.unlockConcepts);
  const spendCredits = useStore((s) => s.spendCredits);
  const canAfford = useStore((s) => s.canAfford);

  // Default top-tab is the Chatbot — students land in conversation mode, not
  // staring at a CodeMirror buffer.
  const [activeTabId, setActiveTabId] = useState<string>(PSEUDO_TAB.chatbot);
  // For Sprout-tier projects (sidebarMode "stepFocus") the MazeStage is
  // mounted inside SproutSidebar — this ref is shared with AppLabPanel so
  // AppLabRun can still read the stage's handlers at run time.
  const mazeStageRef = useRef<MazeStageRef | null>(null);
  // Which code files are currently open as tabs. Closed by default — student
  // opens a file by clicking it in the left Files panel (or via the lesson
  // sidebar's "Open …" CTA).
  const [openTabIds, setOpenTabIds] = useState<string[]>([]);
  const [consoleEntries, setOutput] = useState<ConsoleEntry[]>([]);
  const [running, setRunning] = useState(false);
  // LabConcepts tab content: theory or quiz to render inline. Cleared via the
  // panel's "Close" button.
  const [labConcepts, setLabConcepts] = useState<LabConceptsContent>(null);
  const useLegacyPopups = useStore((s) => !!s.profile.useLegacyPopups);
  // Bottom panel tab: Notes is default; auto-flips to Console when output arrives.
  const [bottomTab, setBottomTab] = useState<"notes" | "console">("notes");

  // First-time unlock: deduct a few credits when the student opens a project
  // they've never started. Returning to an existing project is free.
  // K-2 lessons (ageBand "1-*", "2-*", "K-2") skip the toll entirely — credits
  // are an abstract concept first-graders can't recover from, and a wallet-
  // empty wall of text is the lethal stretch we explicitly avoid.
  const [unlockBlocked, setUnlockBlocked] = useState(false);
  useEffect(() => {
    if (!projectId || !projectVisible) return;
    const exists = !!useStore.getState().projects[projectId];
    if (exists) { setUnlockBlocked(false); return; }
    // Peek at the lesson JSON for ageBand without waiting on the full mount
    // sequence — Vite caches the dynamic import so the lesson load below
    // re-uses this fetch.
    let cancelled = false;
    void import(`@/data/projects/${projectId}.json`)
      .then((m) => {
        if (cancelled) return;
        const ageBand = (m.default as { ageBand?: string }).ageBand;
        if (isK2AgeBand(ageBand)) { setUnlockBlocked(false); return; } // free for K-2
        if (!canAfford("project-unlock")) { setUnlockBlocked(true); return; }
        spendCredits("project-unlock", `Unlocked ${projectId}`);
        setUnlockBlocked(false);
      })
      .catch(() => {
        // Fall back to old behaviour if the lesson JSON fails to load.
        if (cancelled) return;
        if (!canAfford("project-unlock")) { setUnlockBlocked(true); return; }
        spendCredits("project-unlock", `Unlocked ${projectId}`);
        setUnlockBlocked(false);
      });
    return () => { cancelled = true; };
  }, [projectId, spendCredits, canAfford]);

  // Load lesson JSON + project state + library assets on mount
  useEffect(() => {
    if (!projectId || !projectVisible || unlockBlocked) return;
    ensureProject(projectId);
    // Track when project state has actually loaded (server for students,
    // local/room for teachers). The onboarding gate waits for this so it
    // doesn't flash the overlay open on optimistic "fresh" state and then
    // yank it shut a second later when real progress arrives — the Safari
    // student-view flash. settle on both success and failure (the store
    // falls back to local state on network error, so it's still "ready").
    setStateReady(false);
    loadProject(projectId).finally(() => setStateReady(true));

    // Pull this user's library assets so the project's asset IDs resolve to
    // real LibraryAsset rows (needed for FilesPanel + image-source picker).
    // TEACHER-ONLY: library_assets is written exclusively by the teacher
    // tools/* paths; the student play path never writes it (see
    // api/_utils/limits.ts — the two sources are disjoint). Students have no
    // Supabase JWT, so calling this for a student session always 401s with
    // "missing Bearer token". Skip it entirely for students — there's nothing
    // to list, and it just adds a guaranteed-failing request on every load.
    if (!isStudentSession()) {
      apiListLibrary({ projectId })
        .then((r) => putAssets(r.assets))
        .catch((e) => console.warn("[workspace] loadLibrary failed:", e));
    }

    (async () => {
      try {
        const mod = await import(`@/data/projects/${projectId}.json`);
        const l = mod.default as LessonProject;
        setLesson(l);
        // If no current task yet, select first
        if (!useStore.getState().projects[projectId]?.currentTaskId && l.tasks[0]) {
          setCurrentTask(projectId, l.tasks[0].id);
          startTimer(projectId, l.tasks[0].id);
        }
        // K-2 routing: land the student directly in BlockLab when the lesson
        // is block-based, so they don't have to discover the tab strip. We
        // only do this on first arrival (no completed tasks) — returning
        // students get whatever tab they had open last.
        const k2 = isK2AgeBand(l.ageBand);
        const usesBlockLab = !!l.stage || l.tasks.some((t) => t.cta?.action === "applab");
        const ps = useStore.getState().projects[projectId];
        const fresh = !ps || ps.completedTaskIds.length === 0;
        if (k2 && usesBlockLab && fresh) {
          setActiveTabId(PSEUDO_TAB.applab);
        }
      } catch (e) {
        console.error("failed to load lesson:", e);
      }
    })();
  }, [projectId, ensureProject, loadProject, putAssets, setCurrentTask, startTimer]);

  // All code files that EXIST in this project (used by FilesPanel for the
  // explorer list). Includes lesson tasks with starterCode + any "free"
  // files created via the 💻 Code modal.
  const allFiles: EditorTab[] = useMemo(() => {
    if (!lesson) return [];
    const taskTabs: EditorTab[] = lesson.tasks
      .filter((t) => t.starterCode !== undefined || project?.codeBuffers[t.id] !== undefined)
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

  // Files that are CURRENTLY OPEN as tabs in the top strip — a subset of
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
    setOpenTabIds((prev) => {
      const idx = prev.indexOf(id);
      if (idx === -1) return prev;
      const next = [...prev.slice(0, idx), ...prev.slice(idx + 1)];
      if (activeTabId === id) {
        // Fall back to the neighbor tab or LabChat.
        const fallback = next[Math.max(0, idx - 1)] ?? PSEUDO_TAB.chatbot;
        setActiveTabId(fallback);
      }
      return next;
    });
  }

  // NOTE: no implicit currentTaskId → activeTabId sync. Students explicitly
  // switch tabs (LabChat / Whiteboard / file) or the lesson sidebar's
  // "Open …" CTA does it via handleTaskCta. Earlier we re-ran this effect on
  // every activeTabId change and immediately yanked clicks on the LabChat
  // tab back to the current code task — which felt broken.

  // Eagerly initialize starter code for EVERY code task, so switching tabs
  // (or running before opening a task) doesn't show an empty editor.
  useEffect(() => {
    if (!lesson || !project) return;
    for (const task of lesson.tasks) {
      if (task.starterCode && project.codeBuffers[task.id] === undefined) {
        setCode(projectId, task.id, task.starterCode);
      }
    }
  }, [lesson, projectId, project, setCode]);

  function selectTask(taskId: string) {
    // Stop previous timer, start this one's
    if (project?.currentTaskId && project.currentTaskId !== taskId) {
      stopTimer(projectId, project.currentTaskId);
    }
    setCurrentTask(projectId, taskId);
    startTimer(projectId, taskId);
  }

  async function run() {
    const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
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
    const code = project?.codeBuffers[activeTab.id] ?? "";
    setRunning(true);
    setOutput((c) => [...c, { kind: "info", text: "▶️ Running…", ts: Date.now() }]);
    // Surface the bottom Console tab so the student sees Run output without
    // having to click around. They can flip back to Notes any time.
    setBottomTab("console");
    try {
      if (activeTab.language !== "python") {
        setOutput((c) => [
          ...c,
          {
            kind: "stderr",
            text: `Runtime "${activeTab.language}" is in v2 — only Python is wired in v1.`,
            ts: Date.now(),
          },
        ]);
        return;
      }

      // Fetch any project assets as input files for Pyodide
      const inputFiles: { name: string; bytes: Uint8Array }[] = [];
      for (const id of project?.assetIds ?? []) {
        const a = assets[id];
        if (!a) continue;
        try {
          const r = await fetch(a.public_url);
          const buf = new Uint8Array(await r.arrayBuffer());
          inputFiles.push({ name: a.filename, bytes: buf });
        } catch (e) {
          console.warn("[run] could not fetch asset", a.filename, e);
        }
      }

      const result = await runPython(code, inputFiles);
      const entries: ConsoleEntry[] = [];
      if (result.stdout) entries.push({ kind: "stdout", text: result.stdout, ts: Date.now() });
      if (result.stderr) entries.push({ kind: "stderr", text: result.stderr, ts: Date.now() });
      if (!result.ok && result.traceback) {
        entries.push({
          kind: "traceback",
          text: result.traceback,
          code,
          language: "python",
          ts: Date.now(),
        });
      }

      // Save new files as outputs
      for (const f of result.newFiles) {
        const dataUrl = uint8ToDataUrl(f.bytes, f.mimeType);
        if (f.mimeType.startsWith("image/")) {
          entries.push({ kind: "image", name: f.name, dataUrl, ts: Date.now() });
        } else if (f.mimeType === "application/pdf") {
          entries.push({ kind: "pdf", name: f.name, ts: Date.now() });
        } else {
          entries.push({ kind: "info", text: `Saved: ${f.name} (${f.bytes.length} bytes)`, ts: Date.now() });
        }
        // Persist to Supabase Output folder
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
          putAsset(r.asset);
          addOutputToProject(projectId, r.asset.id);
        } catch (e) {
          console.warn("[run] failed to save output", f.name, e);
        }
      }
      setOutput((c) => [...c, ...entries]);

      // If task has a validator and the run passed → mark complete
      const activeTaskDef = lesson?.tasks.find((t) => t.id === activeTabId);
      if (result.ok && activeTaskDef?.validator) {
        if (validate(activeTaskDef.validator, result.stdout, result.newFiles.map((f) => f.name))) {
          stopTimer(projectId, activeTabId);
          markTaskComplete(projectId, activeTabId);
          unlockConcepts(activeTaskDef.conceptIds ?? [], projectId, activeTabId);
          setOutput((c) => [
            ...c,
            { kind: "info", text: `✓ Task complete: ${activeTaskDef.title}`, ts: Date.now() },
          ]);
        }
      } else if (result.ok && !activeTaskDef?.validator) {
        // No validator → run-success counts
        stopTimer(projectId, activeTabId);
        markTaskComplete(projectId, activeTabId);
        unlockConcepts(activeTaskDef?.conceptIds ?? [], projectId, activeTabId);
      }
    } catch (e: any) {
      setOutput((c) => [...c, { kind: "stderr", text: e?.message ?? "run failed", ts: Date.now() }]);
    } finally {
      setRunning(false);
    }
  }

  // Quick-action modal state — shared between the FAB and the per-step CTA
  // buttons rendered by LessonSidebar.
  const [fabOpen, setFabOpen] = useState<"image" | "video" | "code" | "upload" | null>(null);
  const [quizTask, setQuizTask] = useState<LessonTask | null>(null);

  function handleTaskCta(action: string, task: LessonTask) {
    switch (action) {
      case "image":  setFabOpen("image"); return;
      case "video":  setFabOpen("video"); return;
      case "upload": setFabOpen("upload"); return;
      case "code":   setFabOpen("code"); return;
      case "applab":
        // App Lab pseudo-tab — Blockly-based projects (Grade 1-3+).
        // Routed to PSEUDO_TAB.applab once the engine ships in Phase 1.
        setActiveTabId(PSEUDO_TAB.applab);
        return;
      case "design":
      case "whiteboard":
        // V2 — open coming-soon modal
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
        if (allFiles.some((t) => t.id === task.id)) openTab(task.id);
        return;
      case "next": {
        // Advance to the next task in the lesson
        const idx = lesson?.tasks.findIndex((t) => t.id === task.id) ?? -1;
        const nextTask = lesson?.tasks[idx + 1];
        if (nextTask) selectTask(nextTask.id);
        return;
      }
      case "visit-portfolio": {
        // Final-step CTA: mark the step done + the whole project as shipped
        // (so it appears in /portfolio with completedAt set), then route.
        // CRITICAL: await saveProject before navigating — otherwise the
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

  // Console / Notes panel height — draggable via ResizeHandle. COLLAPSED by
  // default: only the bottom tab strip shows; the kid (or older student)
  // expands it by clicking a tab or dragging the handle. Just 32px so the
  // tab strip is visible but the content area is hidden until wanted.
  // Storage key is -v2 so the old default (192, auto-saved before this
  // change) doesn't override the new collapsed default.
  const COLLAPSED_CONSOLE_H = 32;
  const [consoleHeight, setConsoleHeight] = useState<number>(() => {
    if (typeof window === "undefined") return COLLAPSED_CONSOLE_H;
    const saved = Number(localStorage.getItem("classlab-console-h-v2"));
    // Only an explicit expand (> 80) is remembered; otherwise stay collapsed.
    return saved && saved > 80 ? saved : COLLAPSED_CONSOLE_H;
  });
  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem("classlab-console-h-v2", String(consoleHeight));
  }, [consoleHeight]);

  // First-time intro overlay — driven by project.introSeen, which is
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
  useEffect(() => {
    // Wait until the real project state is loaded before deciding — otherwise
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
  // Manual story replay (📖 in SproutSidebar OR 🎬 button in the TopNav next
  // to the lesson title) — bypasses the once-only gate above so the intro can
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
  // concept — so switching to the tab always shows the concept for the
  // step you're on (no more stale empty state). Only swaps when the
  // concept actually differs, so it doesn't fight the kid scrolling a
  // video/quiz within the same task.
  const currentTaskIdForSync = project?.currentTaskId;
  useEffect(() => {
    if (!lesson || !currentTaskIdForSync) return;
    const t = lesson.tasks.find((x) => x.id === currentTaskIdForSync);
    if (!t?.theory) return;
    setLabConcepts((prev) => {
      if (prev && prev.taskId === t.id) return prev; // already in sync
      return {
        kind: "theory",
        theory: t.theory!,
        conceptIds: t.conceptIds,
        introducesConcept: t.introducesConcept,
        projectId,
        taskId: t.id,
      };
    });
  }, [lesson, currentTaskIdForSync, projectId]);


  // auto-complete the `pick-pet` task. They did the work — the lesson should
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

  // ── Maze "level complete" splash + auto-advance ──────────────────────
  // Tracks the task the kid just won (snapshot at win time so the splash's
  // title stays correct even while currentTaskId is being advanced).
  const [mazeWinTaskId, setMazeWinTaskId] = useState<string | null>(null);

  const addRescuedFriend = useStore((s) => s.addRescuedFriend);
  const markTaskWon = useStore((s) => s.markTaskWon);

  const handleMazeWin = useCallback(() => {
    const tid = useStore.getState().projects[projectId]?.currentTaskId;
    if (!tid) return;
    // Stamp the task as 'genuinely solved' — unlocks the 'I did it!' CTA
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
    setMazeWinTaskId(tid);
  }, [projectId, lesson, addRescuedFriend, markTaskWon]);

  const handleMazeNext = useCallback(() => {
    if (!lesson || !mazeWinTaskId) { setMazeWinTaskId(null); return; }
    const idx = lesson.tasks.findIndex((t) => t.id === mazeWinTaskId);
    const nextTask = lesson.tasks[idx + 1];
    if (nextTask) {
      stopTimer(projectId, mazeWinTaskId);
      setCurrentTask(projectId, nextTask.id);
      startTimer(projectId, nextTask.id);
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
  const isLastMazeLevel = !nextAfterWin || !nextAfterWin.stageConfig;

  if (!userId) return null;
  if (!projectVisible) {
    return (
      <div className="p-8 text-center max-w-md mx-auto mt-16" style={{ color: "var(--ctp-text)" }}>
        <div className="text-5xl mb-3">🔭</div>
        <div className="text-xl font-extrabold mb-2">This project isn't available</div>
        <div className="text-[13px]" style={{ color: "var(--ctp-subtext0)" }}>
          Head back to the home page to see what's open right now.
        </div>
      </div>
    );
  }
  if (unlockBlocked) {
    return (
      <div className="p-8 text-center max-w-md mx-auto mt-16" style={{ color: "var(--ctp-text)" }}>
        <div className="text-5xl mb-3">💎</div>
        <div className="text-xl font-extrabold mb-2">Not enough credits to unlock this project</div>
        <div className="text-[13px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
          Each new project costs <strong>5 credits</strong> to unlock. Refresh your wallet from the 💎 pill in the top nav.
        </div>
      </div>
    );
  }
  if (!lesson) return <div className="p-8 text-muted">Loading project…</div>;

  return (
    <div className="h-full flex">
      {/* Files sidebar hides ENTIRELY on the BlockLab tab — the kid said
       *  they didn't want the Files+Assets column duplicating space next
       *  to the continuous-toolbox category rail + palette. So BlockLab
       *  becomes its OWN leftmost panel (categories + palette acts as
       *  the visual replacement for Files). On every other tab Files
       *  returns to its normal spot. */}
      {activeTabId !== PSEUDO_TAB.applab && (
        <FilesPanel
          projectId={projectId}
          open={leftOpen}
          onToggle={toggleLeftSidebar}
          codeFiles={allFiles}
          openTabIds={openTabIds}
          activeTabId={activeTabId}
          onOpenFile={openTab}
        />
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex-1 min-h-0 flex flex-col">
          <EditorTabs
            projectId={projectId}
            tabs={tabs}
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
            chatbotPanel={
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
              />
            }
            whiteboardPanel={
              <WhiteboardPanel
                projectId={projectId}
                currentTaskId={project?.currentTaskId}
              />
            }
            conceptsPanel={(() => {
              // Build the list of navigable concept entries — every lesson task
              // that has theory or a quiz. Prev/next jumps between them.
              const navigable = lesson.tasks
                .map((t) => {
                  if (t.theory) return { task: t, kind: "theory" as const };
                  if (t.quiz)   return { task: t, kind: "quiz"   as const };
                  return null;
                })
                .filter((x): x is { task: LessonTask; kind: "theory" | "quiz" } => !!x);
              const currentIdx = labConcepts
                ? navigable.findIndex((n) => n.task.id === labConcepts.taskId)
                : -1;
              const loadAt = (idx: number) => {
                const n = navigable[idx];
                if (!n) return;
                // Keep the right-side step IN SYNC: navigating concepts with
                // the prev/next arrows also moves the active task, so the
                // sidebar (and stage) follow along.
                selectTask(n.task.id);
                if (n.kind === "theory" && n.task.theory) {
                  setLabConcepts({
                    kind: "theory",
                    theory: n.task.theory,
                    conceptIds: n.task.conceptIds,
                    introducesConcept: n.task.introducesConcept,
                    projectId,
                    taskId: n.task.id,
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
                <LabConceptsPanel
                  content={labConcepts}
                  position={currentIdx >= 0 ? { index: currentIdx, total: navigable.length } : undefined}
                  onPrev={currentIdx > 0 ? () => loadAt(currentIdx - 1) : undefined}
                  onNext={currentIdx >= 0 && currentIdx < navigable.length - 1 ? () => loadAt(currentIdx + 1) : undefined}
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
                  onLetsTry={() => setActiveTabId(PSEUDO_TAB.applab)}
                />
              );
            })()}
            appLabPanel={
              // Only mount when this lesson actually uses App Lab — either a
              // task explicitly opens it via cta.action === "applab", OR the
              // lesson declares a Stage component (Sprout-tier projects like
              // Robot Home that live entirely in BlockLab). Saves Blockly's
              // ~2MB load for projects that don't need it.
              (lesson.stage || lesson.tasks.some((t) => t.cta?.action === "applab")) ? (
                <AppLabPanel
                  projectId={projectId}
                  stageType={
                    // Per-task override > lesson default — lets a project
                    // mix stage flavors step-by-step (Robo uses scavenge
                    // for path-walking, future workshop/cockpit for builds).
                    lesson.tasks.find((t) => t.id === project?.currentTaskId)?.stageType
                      ?? lesson.stage
                      ?? "sprite"
                  }
                  stageConfig={
                    lesson.tasks.find((t) => t.id === project?.currentTaskId)?.stageConfig
                  }
                  onWin={handleMazeWin}
                  embeddedStage={lesson.sidebarMode === "stepFocus"}
                  externalMazeStageRef={
                    lesson.sidebarMode === "stepFocus" ? mazeStageRef : undefined
                  }
                />
              ) : null
            }
          />
        </div>
        {/* Hide Notes/Console rail entirely on BlockLab tab — kids dropping
         *  blocks don't need a Python stdout log or a code-notes pad, and
         *  reclaiming the vertical space gives the Blockly workspace + stage
         *  room to breathe. The rail comes back on every other tab. */}
        {activeTabId !== PSEUDO_TAB.applab && (
          <ResizeHandle value={consoleHeight} onResize={setConsoleHeight} minPx={32} maxPx={600} />
        )}
        <div
          style={{
            height: activeTabId === PSEUDO_TAB.applab ? 0 : consoleHeight,
            flexShrink: 0,
            overflow: "hidden",
          }}
          className="flex flex-col"
        >
          {/* Bottom tab strip — always visible (lives inside the height-bound
           *  container with shrink-0, so even when content collapses to 0 the
           *  student still has the tabs to click). */}
          <div
            className="flex items-center shrink-0"
            style={{
              backgroundColor: "var(--ctp-mantle)",
              borderTop: "1px solid var(--ctp-surface0)",
              borderBottom: "1px solid var(--ctp-surface0)",
              height: 28,
            }}
          >
            <BottomTab
              label="📝 Notes"
              active={bottomTab === "notes"}
              tint="var(--ctp-mauve)"
              onClick={() => {
                setBottomTab("notes");
                if (consoleHeight < 80) setConsoleHeight(192);
              }}
            />
            <BottomTab
              label="💻 Console"
              active={bottomTab === "console"}
              tint="var(--ctp-green)"
              onClick={() => {
                setBottomTab("console");
                if (consoleHeight < 80) setConsoleHeight(192);
              }}
              badge={consoleEntries.length > 0 ? consoleEntries.length : undefined}
            />
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            {bottomTab === "notes" ? (
              <NotesPanel
                projectId={projectId}
                tasks={lesson.tasks.map((t) => ({ id: t.id, title: t.title }))}
                defaultTaskId={project?.currentTaskId}
              />
            ) : (
              <ConsolePanel entries={consoleEntries} onClear={() => setOutput([])} />
            )}
          </div>
        </div>
      </div>
      {lesson.sidebarMode === "stepFocus" ? (
        // Sprout-tier: one step at a time + embedded stage + prev/next arrows.
        // Robot Home et al.
        <SproutSidebar
          lesson={lesson}
          mazeStageRef={mazeStageRef}
          onReplayStory={isRoboProject(projectId) ? () => setStoryReplay(true) : undefined}
          onSelectTask={selectTask}
          onMarkDone={(taskId) => {
            const t = lesson.tasks.find((x) => x.id === taskId);
            stopTimer(projectId, taskId);
            markTaskComplete(projectId, taskId);
            if (t?.conceptIds) unlockConcepts(t.conceptIds, projectId, taskId);
            // Workshop / AI tasks: the auto-splash was suppressed in
            // handleMazeWin so the kid could admire their painted rocket.
            // The "Done!" tap is the kid's deliberate move to advance —
            // pop the celebration splash NOW so they get a proper "next
            // step" handoff.
            if (t?.stageType === "workshop") setMazeWinTaskId(taskId);
          }}
          onUnmark={(taskId) => unmarkTaskComplete(projectId, taskId)}
          onOpenConcept={(task) => {
            // 📚 Learn button → LabConcepts tab. Loads the task's theory
            // inline. This is a DELIBERATE "I want to learn this" action,
            // so it unlocks the concept (vs. the passive auto-sync below,
            // which only shows it without unlocking).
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

      {fabOpen === "image"  && <GenerateImageModal projectId={projectId} onClose={() => setFabOpen(null)} />}
      {fabOpen === "video"  && <GenerateVideoModal projectId={projectId} onClose={() => setFabOpen(null)} />}
      {fabOpen === "code"   && <NewCodeFileModal   projectId={projectId} onClose={() => setFabOpen(null)} />}
      {fabOpen === "upload" && <UploadModal        projectId={projectId} onClose={() => setFabOpen(null)} />}

      {(introOpen || storyReplay) && isRoboProject(projectId) && (
        // Robo-specific splash: storyboard slider + narration + concept chips.
        // Replaces the generic ProjectIntroOverlay for this project only.
        // Also opened on demand via the 📖 replay button (storyReplay).
        <RoboOnboardingOverlay
          project={lesson}
          onClose={() => {
            setIntroOpen(false);
            setStoryReplay(false);
            // Persist the dismiss to project state so we don't re-pop it
            // on every workspace mount.
            markIntroSeen(projectId);
          }}
          onLetsStart={() => {
            if (lesson.tasks.some((t) => t.cta?.action === "applab") || lesson.stage) {
              setActiveTabId(PSEUDO_TAB.applab);
            }
          }}
        />
      )}
      {introOpen && !isRoboProject(projectId) && (
        <ProjectIntroOverlay
          project={lesson}
          onClose={() => { setIntroOpen(false); markIntroSeen(projectId); }}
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
        // Chapter checkpoint — fires AFTER the per-step LevelCompleteSplash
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
            story="At the back of the cave, Sparky pressed a gift into your hand — a tiny flashlight. Glimmer's meadow is dark and tangled. We'll need light to find her."
            crew={lesson.crew ?? []}
            rescuedIds={rescuedIds}
            reward={{ emoji: "🔦", label: "Flashlight — look before you leap" }}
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

function BottomTab({
  label, active, tint, badge, onClick,
}: { label: string; active: boolean; tint: string; badge?: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="relative px-3 py-1.5 text-[11px] font-semibold transition-colors -mb-px border-b-2"
      style={{
        color: active ? "var(--ctp-text)" : "var(--ctp-subtext0)",
        backgroundColor: active ? "var(--ctp-base)" : "transparent",
        borderBottomColor: active ? tint : "transparent",
      }}
    >
      {label}
      {badge !== undefined && (
        <span
          className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold tabular-nums"
          style={{ background: tint, color: "var(--ctp-crust)" }}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

function validate(rule: string, stdout: string, newFileNames: string[]): boolean {
  // Minimal validator language. Examples:
  //   "stdout_contains_all:strip,cover"
  //   "files_exist:panel1.png,panel2.png,panel3.png,panel4.png"
  //   "files_exist:comic.pdf"
  const [op, payload = ""] = rule.split(":");
  if (op === "stdout_contains_all") {
    const needles = payload.split(",").map((s) => s.trim()).filter(Boolean);
    return needles.every((n) => stdout.includes(n));
  }
  if (op === "files_exist") {
    const wanted = payload.split(",").map((s) => s.trim()).filter(Boolean);
    return wanted.every((w) => newFileNames.includes(w));
  }
  return true;
}
