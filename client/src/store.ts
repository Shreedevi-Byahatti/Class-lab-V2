// Zustand store mirroring Supabase rows + in-memory dataUrls cache.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { apiGetState, apiSaveState, LibraryAsset } from "./lib/api";

export type ProjectStateLocal = {
  projectId: string;
  currentTaskId?: string;
  completedTaskIds: string[];
  taskTimings: Record<string, { startedAt: number; completedAt: number | null; elapsedMs: number }>;
  totalElapsedMs: number;
  assetIds: string[]; // references to library_assets.id
  outputIds: string[];
  codeBuffers: Record<string, string>;
  designCanvases: Record<string, { konvaJson: unknown; lastEditedAt: number }>;
  startedAt: number;
  completedAt: number | null;
  totalCostCents: number;
};

export type StoreState = {
  // session
  userId: string | null;
  studentName: string;

  // assets indexed by id — populated from /api/library and on tool returns
  assets: Record<string, LibraryAsset>;

  // per-project local state
  projects: Record<string, ProjectStateLocal>;

  // ui
  rightSidebarOpen: boolean;
  chatbotOpen: boolean;
  costCents: number;
  pyodideReady: boolean;

  // ──── actions
  setUser(userId: string | null, studentName?: string): void;
  setPyodideReady(ready: boolean): void;
  toggleSidebar(): void;
  toggleChatbot(): void;

  putAsset(asset: LibraryAsset): void;
  putAssets(assets: LibraryAsset[]): void;

  ensureProject(projectId: string): void;
  setCurrentTask(projectId: string, taskId: string): void;
  markTaskComplete(projectId: string, taskId: string): void;
  setCode(projectId: string, taskId: string, code: string): void;
  addAssetToProject(projectId: string, assetId: string): void;
  addOutputToProject(projectId: string, assetId: string): void;
  bumpCost(projectId: string, cents: number): void;
  markProjectComplete(projectId: string): void;

  startTimer(projectId: string, taskId: string): void;
  stopTimer(projectId: string, taskId: string): void;

  // persistence
  loadProject(projectId: string): Promise<void>;
  saveProject(projectId: string): Promise<void>;
};

const newProject = (projectId: string): ProjectStateLocal => ({
  projectId,
  currentTaskId: undefined,
  completedTaskIds: [],
  taskTimings: {},
  totalElapsedMs: 0,
  assetIds: [],
  outputIds: [],
  codeBuffers: {},
  designCanvases: {},
  startedAt: Date.now(),
  completedAt: null,
  totalCostCents: 0,
});

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      userId: null,
      studentName: "",
      assets: {},
      projects: {},
      rightSidebarOpen: true,
      chatbotOpen: false,
      costCents: 0,
      pyodideReady: false,

      setUser: (userId, studentName) =>
        set((s) => ({ userId, studentName: studentName ?? s.studentName })),
      setPyodideReady: (ready) => set({ pyodideReady: ready }),
      toggleSidebar: () => set((s) => ({ rightSidebarOpen: !s.rightSidebarOpen })),
      toggleChatbot: () => set((s) => ({ chatbotOpen: !s.chatbotOpen })),

      putAsset: (asset) => set((s) => ({ assets: { ...s.assets, [asset.id]: asset } })),
      putAssets: (assets) =>
        set((s) => {
          const next = { ...s.assets };
          for (const a of assets) next[a.id] = a;
          return { assets: next };
        }),

      ensureProject: (projectId) => {
        if (get().projects[projectId]) return;
        set((s) => ({ projects: { ...s.projects, [projectId]: newProject(projectId) } }));
      },

      setCurrentTask: (projectId, taskId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return { projects: { ...s.projects, [projectId]: { ...p, currentTaskId: taskId } } };
        }),

      markTaskComplete: (projectId, taskId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.completedTaskIds.includes(taskId)) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, completedTaskIds: [...p.completedTaskIds, taskId] },
            },
          };
        }),

      setCode: (projectId, taskId, code) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, codeBuffers: { ...p.codeBuffers, [taskId]: code } },
            },
          };
        }),

      addAssetToProject: (projectId, assetId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.assetIds.includes(assetId)) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, assetIds: [...p.assetIds, assetId] },
            },
          };
        }),

      addOutputToProject: (projectId, assetId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.outputIds.includes(assetId)) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, outputIds: [...p.outputIds, assetId] },
            },
          };
        }),

      bumpCost: (projectId, cents) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return {
            costCents: s.costCents + cents,
            projects: {
              ...s.projects,
              [projectId]: { ...p, totalCostCents: p.totalCostCents + cents },
            },
          };
        }),

      markProjectComplete: (projectId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.completedAt) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, completedAt: Date.now() },
            },
          };
        }),

      startTimer: (projectId, taskId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.taskTimings[taskId]?.startedAt) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                taskTimings: {
                  ...p.taskTimings,
                  [taskId]: { startedAt: Date.now(), completedAt: null, elapsedMs: 0 },
                },
              },
            },
          };
        }),

      stopTimer: (projectId, taskId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const t = p.taskTimings[taskId];
          if (!t || t.completedAt) return s;
          const now = Date.now();
          const elapsedMs = now - t.startedAt;
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                totalElapsedMs: p.totalElapsedMs + elapsedMs,
                taskTimings: {
                  ...p.taskTimings,
                  [taskId]: { ...t, completedAt: now, elapsedMs },
                },
              },
            },
          };
        }),

      loadProject: async (projectId) => {
        try {
          const { projectState } = await apiGetState(projectId);
          if (projectState?.state) {
            set((s) => ({
              projects: {
                ...s.projects,
                [projectId]: {
                  ...newProject(projectId),
                  ...(projectState.state as Partial<ProjectStateLocal>),
                  projectId,
                  totalCostCents: projectState.total_cost_cents,
                  startedAt: new Date(projectState.started_at).getTime(),
                  completedAt: projectState.completed_at
                    ? new Date(projectState.completed_at).getTime()
                    : null,
                },
              },
            }));
          } else {
            get().ensureProject(projectId);
          }
        } catch (e) {
          console.error("[store] loadProject failed:", e);
          get().ensureProject(projectId);
        }
      },

      saveProject: async (projectId) => {
        const p = get().projects[projectId];
        if (!p) return;
        try {
          await apiSaveState(projectId, {
            state: p as unknown as Record<string, unknown>,
            totalCostCents: p.totalCostCents,
            completed: p.completedAt !== null,
          });
        } catch (e) {
          console.error("[store] saveProject failed:", e);
        }
      },
    }),
    {
      name: "class-lab-v1",
      partialize: (s) => ({
        studentName: s.studentName,
        projects: s.projects,
        rightSidebarOpen: s.rightSidebarOpen,
        costCents: s.costCents,
      }),
    },
  ),
);

// Debounce server saves on local state changes.
let saveTimer: ReturnType<typeof setTimeout> | null = null;
useStore.subscribe((s, prev) => {
  if (s.projects === prev.projects) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    // Save whichever project changed most recently — naive: save all that exist
    for (const projectId of Object.keys(s.projects)) {
      if (s.projects[projectId] !== prev.projects?.[projectId]) {
        s.saveProject(projectId).catch(() => {});
      }
    }
  }, 500);
});
