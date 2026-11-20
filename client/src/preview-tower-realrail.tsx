/**
 * Standalone LOCAL preview of the REAL SproutSidebar rail for Maya's Tower Crew —
 * proves the actual sidebar render path shows the new TowerRail story scene (not
 * the ambient board). Seeds the store directly, no auth/DB. open /preview-tower-realrail.html
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { useStore } from "@/store";
import { SproutSidebar } from "@/components/workspace/SproutSidebar";
import tower from "@/data/projects/maya-tower-crew.json";
import candy from "@/data/projects/candy-shop-combos.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
const baseEntry = (projectId: string, currentTaskId: string, done: string[], won: string[]): any => ({
  projectId, currentTaskId, completedTaskIds: done, taskTimings: {}, totalElapsedMs: 0,
  assetIds: [], outputIds: [], codeBuffers: {}, designCanvases: {}, notesPerTask: {},
  chatMessages: [], whiteboardSnapshots: [], xpAwardedTaskIds: [], checkpointsSeen: [],
  wonTaskIds: won, taskAttempts: {}, introSeen: true, appLabProjects: {}, startedAt: 0, completedAt: null,
});

// three states: a TEACH step (meet-maya), an interactive BUILD step (build-406),
// and build-406 WON (Maya should cheer + city grown by prior wins).
const seeds: Array<[string, string, string, string[], string[]]> = [
  ["mtc-teach", "meet-maya", "Teach step (meet-maya)", [], []],
  ["mtc-build", "build-406", "Interactive build step (build-406)", ["build-14", "build-32"], ["build-14", "build-32"]],
  ["mtc-won", "build-406", "build-406 WON (Maya cheers)", ["build-14", "build-32", "build-130", "build-406"], ["build-14", "build-32", "build-130", "build-406"]],
];
useStore.setState((s: any) => {
  const projects = { ...s.projects };
  for (const [id, cur, , done, won] of seeds) projects[id] = baseEntry(id, cur, done, won);
  projects["candy-ctrl"] = baseEntry("candy-ctrl", "open-the-shop", [], []);
  return { projects };
});

const noop = () => {};

function Rail({ id, title, base }: { id: string; title: string; base?: any }) {
  const ref = useRef(null);
  const lesson = { ...((base ?? tower) as any), id };
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#b6bcc6", margin: "0 0 6px", textTransform: "uppercase", letterSpacing: ".04em" }}>{title}</div>
      <div style={{ display: "flex", alignItems: "stretch", height: 720, background: "#fff", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.35)" }}>
        <SproutSidebar lesson={lesson} mazeStageRef={ref} onSelectTask={noop} onMarkDone={noop} onUnmark={noop} onOpenConcept={noop} />
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 20, background: "#20242b", minHeight: "100vh" }}>
      <h1 style={{ fontSize: 18, color: "#fff" }}>Maya's Tower Crew — REAL SproutSidebar rail (should show the living site, not the board)</h1>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <Rail id="candy-ctrl" title="CONTROL: candy (open-the-shop)" base={candy} />
        {seeds.map(([id, , title]) => <Rail key={id} id={id} title={title} />)}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
