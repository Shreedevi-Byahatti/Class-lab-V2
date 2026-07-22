/**
 * Standalone LOCAL preview of the REAL SproutSidebar rail at a "completed" state
 * (the bug: after a puzzle is done the CTA must carry the child FORWARD, not
 * dead-end on "Done!"). Seeds the store directly, no auth/DB. open /preview-rail.html
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { useStore } from "@/store";
import { SproutSidebar } from "@/components/workspace/SproutSidebar";
import pizza from "@/data/projects/pizza-fractions.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
const baseEntry = (projectId: string, currentTaskId: string, done: string[], won: string[]): any => ({
  projectId,
  currentTaskId,
  completedTaskIds: done,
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
  wonTaskIds: won,
  taskAttempts: {},
  introSeen: true,
  appLabProjects: {},
  startedAt: 0,
  completedAt: null,
});

// A pizza puzzle step, marked DONE (completed) — the exact "changed to done" state.
const DONE_ID = "pf-done";
const doneLesson = { ...(pizza as any), id: DONE_ID };
useStore.setState((s: any) => ({
  projects: { ...s.projects, [DONE_ID]: baseEntry(DONE_ID, "order-the-family", ["order-the-family"], ["order-the-family"]) },
}));

const noop = () => {};

function Rail({ lesson, title }: { lesson: any; title: string }) {
  const ref = useRef(null);
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#b6bcc6", margin: "0 0 6px", textTransform: "uppercase", letterSpacing: ".04em" }}>{title}</div>
      <div style={{ width: 380, height: 720, background: "#fff", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.35)" }}>
        <SproutSidebar
          lesson={lesson}
          mazeStageRef={ref}
          onSelectTask={(id) => { console.log("selectTask", id); }}
          onMarkDone={(id) => { console.log("markDone", id); }}
          onUnmark={noop}
          onOpenConcept={noop}
        />
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 20 }}>
      <h1 style={{ fontSize: 18 }}>SproutSidebar rail — a COMPLETED puzzle step (does the CTA move forward?)</h1>
      <p className="sub" style={{ color: "#8a8f98", fontSize: 13 }}>Bottom CTA should read "Next order →" (advance), NOT a dead-end "Done!".</p>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <Rail lesson={doneLesson} title="order-the-family · DONE (completed)" />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
