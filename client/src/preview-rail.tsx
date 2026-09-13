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
import blipL2 from "@/data/projects/blip-l2-feed-it.json";
import blipL5 from "@/data/projects/blip-l5-break-it.json";
import { getPack } from "@/lib/trainer/packs";
import { rasterize } from "@/lib/trainer/raster";
import { packPixels } from "@/lib/blockly/stages/TrainerStage";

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

// The trainer rail: HATCH'S MIND mid-module. Real cards (crate doodles
// rasterized exactly as the bench does), real best-scores, three jobs won.
const cardFor = (packId: string, classId: string, n: number) =>
  (getPack(packId)?.cards ?? [])
    .filter((c) => c.classId === classId)
    .slice(0, n)
    .map((c) => ({ classId, b64: packPixels(rasterize(c.doodle, 1.8)) }));

const BLIP_ID = "blip-l2-feed-it";
const blipLesson = blipL2 as any;
useStore.setState((s: any) => ({
  projects: {
    ...s.projects,
    [BLIP_ID]: {
      ...baseEntry(BLIP_ID, "tricky-ones",
        ["rocket-bucket", "robot-bucket", "donut-bucket"],
        ["rocket-bucket", "robot-bucket", "donut-bucket"]),
      aiStudioDrawings: [
        ...cardFor("blip-l2-crate", "rocket", 3),
        ...cardFor("blip-l2-crate", "robot", 2),
        ...cardFor("blip-l2-crate", "donut", 2),
      ],
      trainerBest: { "rocket-bucket": 9, "robot-bucket": 7, "donut-bucket": 9, "tricky-ones": 5 },
      // tricky-ones got WORSE on its last run: the bar drops, the tick stays
      trainerLast: { "rocket-bucket": 9, "robot-bucket": 7, "donut-bucket": 9, "tricky-ones": 3 },
      trainerMisses: { "l2tray-robot-2": { n: 3, gotEmoji: "🚀", expEmoji: "🤖" } },
    },
    "blip-l5-break-it": {
      ...baseEntry("blip-l5-break-it", "poison-it", [], []),
      trainerBest: { "poison-it": 6 },
      trainerMisses: { "l5tray-rocket-2": { n: 2, gotEmoji: "🤖", expEmoji: "🚀" } },
    },
    "blip-l1-hatch": {
      ...baseEntry("blip-l1-hatch", "first-shift", [], []),
      aiStudioDrawings: [
        ...cardFor("blip-l1-crate", "star", 2),
        ...cardFor("blip-l1-crate", "heart", 2),
      ],
      trainerMisses: { "tray-heart-3": { n: 1, gotEmoji: "⭐", expEmoji: "❤️" } },
    },
  },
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
        <Rail lesson={blipLesson} title="blip-l2 · HATCH'S MIND (3 jobs won, 7 own cards, +4 carried)" />
        <Rail lesson={blipL5 as any} title="blip-l5 · SHIP DAY (the confusion report pools every lesson)" />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
