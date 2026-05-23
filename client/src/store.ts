// Zustand store mirroring Supabase rows + in-memory dataUrls cache.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { apiGetState, apiSaveState, LibraryAsset } from "./lib/api";
import {
  AvatarId,
  BadgeId,
  Status,
  XP_AWARDS,
  generateTag,
  levelOf,
  sanitizeHandle,
} from "./lib/profile";

export type Profile = {
  handle: string;       // student-chosen, sanitized — e.g. "paul"
  tag: string;          // 4-digit discriminator — e.g. "4711"
  avatarId: AvatarId | null;  // null until onboarded
  status: Status;
  customStatus: string;
  xp: number;
  badges: BadgeId[];
  streakDays: number;
  lastActiveDay: string;       // YYYY-MM-DD
  onboarded: boolean;          // true once they've picked an avatar
};

export type ToastEntry =
  | { id: number; kind: "xp";    amount: number; reason: string }
  | { id: number; kind: "level"; level: number }
  | { id: number; kind: "badge"; badgeId: BadgeId };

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

  // profile / gamification
  profile: Profile;

  // toast queue (in-memory, not persisted)
  toasts: ToastEntry[];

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

  // profile actions
  setHandle(handle: string): void;
  setAvatar(avatarId: AvatarId): void;
  setStatus(status: Status): void;
  setCustomStatus(text: string): void;
  finishOnboarding(): void;
  awardXp(amount: number, reason: string): void;
  unlockBadge(id: BadgeId): void;
  tickStreak(): void;

  // toasts
  pushToast(t: Omit<ToastEntry, "id">): void;
  dismissToast(id: number): void;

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

const newProfile = (): Profile => ({
  handle: "",
  tag: generateTag(),
  avatarId: null,
  status: "online",
  customStatus: "",
  xp: 0,
  badges: [],
  streakDays: 0,
  lastActiveDay: "",
  onboarded: false,
});

const todayStr = () => new Date().toISOString().slice(0, 10);

let toastIdSeq = 1;

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      userId: null,
      studentName: "",
      profile: newProfile(),
      toasts: [],
      assets: {},
      projects: {},
      rightSidebarOpen: true,
      chatbotOpen: false,
      costCents: 0,
      pyodideReady: false,

      setUser: (userId, studentName) =>
        set((s) => {
          // Seed the profile handle from studentName on first sign-in
          const handle = s.profile.handle || sanitizeHandle(studentName ?? s.studentName);
          return {
            userId,
            studentName: studentName ?? s.studentName,
            profile: { ...s.profile, handle },
          };
        }),

      // ── Profile / gamification ────────────────────────────────
      setHandle: (handle) =>
        set((s) => ({ profile: { ...s.profile, handle: sanitizeHandle(handle) } })),
      setAvatar: (avatarId) =>
        set((s) => ({ profile: { ...s.profile, avatarId } })),
      setStatus: (status) =>
        set((s) => ({ profile: { ...s.profile, status } })),
      setCustomStatus: (customStatus) =>
        set((s) => ({ profile: { ...s.profile, customStatus } })),
      finishOnboarding: () =>
        set((s) => ({ profile: { ...s.profile, onboarded: true } })),

      awardXp: (amount, reason) =>
        set((s) => {
          const oldLevel = levelOf(s.profile.xp);
          const newXp = s.profile.xp + amount;
          const newLevel = levelOf(newXp);
          const toasts: ToastEntry[] = [
            ...s.toasts,
            { id: toastIdSeq++, kind: "xp", amount, reason },
          ];
          if (newLevel > oldLevel) {
            toasts.push({ id: toastIdSeq++, kind: "level", level: newLevel });
          }
          // Level milestone badges
          const newBadges: BadgeId[] = [...s.profile.badges];
          if (newLevel >= 5 && !newBadges.includes("level-5")) {
            newBadges.push("level-5");
            toasts.push({ id: toastIdSeq++, kind: "badge", badgeId: "level-5" });
          }
          if (newLevel >= 10 && !newBadges.includes("level-10")) {
            newBadges.push("level-10");
            toasts.push({ id: toastIdSeq++, kind: "badge", badgeId: "level-10" });
          }
          return { profile: { ...s.profile, xp: newXp, badges: newBadges }, toasts };
        }),

      unlockBadge: (badgeId) =>
        set((s) => {
          if (s.profile.badges.includes(badgeId)) return s;
          return {
            profile: { ...s.profile, badges: [...s.profile.badges, badgeId] },
            toasts: [...s.toasts, { id: toastIdSeq++, kind: "badge", badgeId }],
          };
        }),

      tickStreak: () =>
        set((s) => {
          const today = todayStr();
          if (s.profile.lastActiveDay === today) return s;
          const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
          const streakDays =
            s.profile.lastActiveDay === yesterday ? s.profile.streakDays + 1 : 1;
          const toasts = [...s.toasts];
          if (streakDays === 3 && !s.profile.badges.includes("streak-3")) {
            toasts.push({ id: toastIdSeq++, kind: "badge", badgeId: "streak-3" });
          }
          return {
            profile: {
              ...s.profile,
              streakDays,
              lastActiveDay: today,
              badges: streakDays === 3 && !s.profile.badges.includes("streak-3")
                ? [...s.profile.badges, "streak-3"]
                : s.profile.badges,
            },
            toasts,
          };
        }),

      pushToast: (t) =>
        set((s) => ({ toasts: [...s.toasts, { ...t, id: toastIdSeq++ } as ToastEntry] })),
      dismissToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      setPyodideReady: (ready) => set({ pyodideReady: ready }),
      toggleSidebar: () => set((s) => ({ rightSidebarOpen: !s.rightSidebarOpen })),
      toggleChatbot: () => set((s) => ({ chatbotOpen: !s.chatbotOpen })),

      putAsset: (asset) => {
        // Cache it first
        set((s) => ({ assets: { ...s.assets, [asset.id]: asset } }));
        // Award XP + badge for new asset (skip if it's just being re-cached)
        const existing = get().assets[asset.id];
        if (existing && existing.created_at === asset.created_at) return;
        get().awardXp(XP_AWARDS.assetCreated, `Created ${asset.kind}`);
        if (asset.source === "ai-image") get().unlockBadge("first-image");
        if (asset.source === "ai-video") get().unlockBadge("first-video");
        if (asset.kind === "pdf")        get().unlockBadge("first-pdf");
        get().tickStreak();
      },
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

      markTaskComplete: (projectId, taskId) => {
        let firstCode = false;
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.completedTaskIds.includes(taskId)) return s;
          // First-ever completed task (across all projects) = first-code badge
          const anyCompleted = Object.values(s.projects).some((proj) => proj.completedTaskIds.length > 0);
          if (!anyCompleted) firstCode = true;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, completedTaskIds: [...p.completedTaskIds, taskId] },
            },
          };
        });
        get().awardXp(XP_AWARDS.taskComplete, "Task complete");
        if (firstCode) get().unlockBadge("first-code");
        get().tickStreak();
      },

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

      markProjectComplete: (projectId) => {
        let firstProject = false;
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.completedAt) return s;
          const anyCompleted = Object.values(s.projects).some((proj) => proj.completedAt);
          if (!anyCompleted) firstProject = true;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, completedAt: Date.now() },
            },
          };
        });
        get().awardXp(XP_AWARDS.projectComplete, "Project shipped");
        if (firstProject) get().unlockBadge("first-project");
      },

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
        // Always ensure local row exists first so persisted state survives.
        get().ensureProject(projectId);
        try {
          const { projectState } = await apiGetState(projectId);
          if (!projectState?.state) return;
          // Merge server state in — but local wins for anything that has
          // already been edited (so we don't lose unsaved local progress).
          set((s) => {
            const local = s.projects[projectId];
            const serverState = projectState.state as Partial<ProjectStateLocal>;
            // If local has more completed tasks OR a more recent timing
            // entry, treat local as fresher and keep it.
            const localTaskCount = local?.completedTaskIds.length ?? 0;
            const serverTaskCount = serverState.completedTaskIds?.length ?? 0;
            const localHasMoreWork = localTaskCount > serverTaskCount;
            const merged: ProjectStateLocal = localHasMoreWork
              ? { ...local }
              : {
                  ...newProject(projectId),
                  ...serverState,
                  // Merge codeBuffers: keep any local edit if present
                  codeBuffers: {
                    ...(serverState.codeBuffers ?? {}),
                    ...(local?.codeBuffers ?? {}),
                  },
                  projectId,
                  totalCostCents: projectState.total_cost_cents,
                  startedAt: new Date(projectState.started_at).getTime(),
                  completedAt: projectState.completed_at
                    ? new Date(projectState.completed_at).getTime()
                    : null,
                };
            return { projects: { ...s.projects, [projectId]: merged } };
          });
        } catch (e) {
          // Network/auth failure — local persisted state is already in place.
          console.warn("[store] loadProject network failed, using local:", e);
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
        profile: s.profile,
        projects: s.projects,
        rightSidebarOpen: s.rightSidebarOpen,
        costCents: s.costCents,
      }),
    },
  ),
);

// Debounce server saves on local state changes.
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const dirtyProjects = new Set<string>();
useStore.subscribe((s, prev) => {
  if (s.projects === prev.projects) return;
  for (const projectId of Object.keys(s.projects)) {
    if (s.projects[projectId] !== prev.projects?.[projectId]) {
      dirtyProjects.add(projectId);
    }
  }
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flushPendingSaves, 500);
});

function flushPendingSaves() {
  const s = useStore.getState();
  for (const projectId of Array.from(dirtyProjects)) {
    s.saveProject(projectId).catch(() => {});
    dirtyProjects.delete(projectId);
  }
}

// Flush any pending saves before the tab closes — best-effort.
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => {
    if (saveTimer) clearTimeout(saveTimer);
    flushPendingSaves();
  });
  // Also flush on tab hide (mobile / switch tab)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (saveTimer) clearTimeout(saveTimer);
      flushPendingSaves();
    }
  });
}
