/**
 * Standalone LOCAL preview of the REAL Modules home and module page with the
 * store seeded to a known state. No auth, no DB, no TopNav.
 *
 *   /preview-dashboard.html?page=home&scenario=mid
 *   /preview-dashboard.html?page=module&module=how-ai-works&scenario=fresh
 *
 * scenario: fresh (nothing touched) · mid (three lessons done, the fourth in
 * progress at step 4) · done (every open lesson finished).
 * scripts/dashboard-check.mjs drives this in a browser and asserts the rules.
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { useStore } from "@/store";
import { ModulesHomePage } from "@/pages/ModulesHomePage";
import { ModulePage } from "@/pages/ModulePage";
import blipL1 from "@/data/projects/blip-l1-hatch.json";
import blipL2 from "@/data/projects/blip-l2-feed-it.json";
import blipL3 from "@/data/projects/blip-l3-train-test.json";
import blipL4 from "@/data/projects/blip-l4-new-eyes.json";
import blipL5 from "@/data/projects/blip-l5-break-it.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
const q = new URLSearchParams(window.location.search);
const scenario = q.get("scenario") ?? "mid";
const page = q.get("page") ?? "home";
const moduleId = q.get("module") ?? "how-ai-works";
const NOW = Date.now();
const H = 3600_000;

const taskIds = (p: any): string[] => (p.tasks as { id: string }[]).map((t) => t.id);

const entry = (p: any, doneCount: number, opts: { finishedAgo?: number; startedAgo?: number }): any => {
  const ids = taskIds(p);
  const done = ids.slice(0, doneCount);
  const finished = opts.finishedAgo != null;
  return {
    projectId: p.id,
    currentTaskId: finished ? ids[ids.length - 1] : ids[Math.min(doneCount, ids.length - 1)],
    completedTaskIds: finished ? ids : done,
    taskTimings: {},
    totalElapsedMs: 0,
    assetIds: [],
    outputIds: [],
    codeBuffers: {},
    designCanvases: {},
    notesPerTask: {},
    chatMessages: [],
    whiteboardSnapshots: [],
    xpAwardedTaskIds: [],
    checkpointsSeen: [],
    wonTaskIds: finished ? ids : done,
    taskAttempts: {},
    introSeen: true,
    appLabProjects: {},
    startedAt: NOW - (opts.startedAgo ?? opts.finishedAgo ?? 0) - H,
    completedAt: finished ? NOW - (opts.finishedAgo ?? 0) : null,
  };
};

const SCENARIOS: Record<string, Record<string, any>> = {
  fresh: {},
  mid: {
    [blipL1.id]: entry(blipL1, 0, { finishedAgo: 72 * H }),
    [blipL2.id]: entry(blipL2, 0, { finishedAgo: 48 * H }),
    [blipL3.id]: entry(blipL3, 0, { finishedAgo: 24 * H }),
    [blipL4.id]: entry(blipL4, 3, { startedAgo: 1 * H }),
  },
  done: {
    [blipL1.id]: entry(blipL1, 0, { finishedAgo: 120 * H }),
    [blipL2.id]: entry(blipL2, 0, { finishedAgo: 96 * H }),
    [blipL3.id]: entry(blipL3, 0, { finishedAgo: 72 * H }),
    [blipL4.id]: entry(blipL4, 0, { finishedAgo: 48 * H }),
    [blipL5.id]: entry(blipL5, 0, { finishedAgo: 24 * H }),
  },
};

useStore.setState((s: any) => ({
  profile: { ...s.profile, handle: "coder", onboarded: true },
  projects: SCENARIOS[scenario] ?? {},
}));

/** Where a click would have taken the child: the check reads this. */
function Where() {
  const loc = useLocation();
  return (
    <div data-testid="where" style={{ padding: 20, color: "#fff", fontFamily: "monospace" }}>
      → {loc.pathname}
    </div>
  );
}

const path = page === "module" ? `/modules/${moduleId}` : "/modules";
createRoot(document.getElementById("root")!).render(
  <MemoryRouter initialEntries={[path]}>
    <div style={{ height: "100%" }}>
      <Routes>
        <Route path="/modules" element={<ModulesHomePage />} />
        <Route path="/modules/:moduleId" element={<ModulePage />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </div>
  </MemoryRouter>,
);
(window as any).__dashboardReady = true;
