/**
 * Standalone LOCAL preview of the 🗝️ teacher key, rendered through the REAL
 * TeacherKeyCard against the REAL lesson JSON — no auth, no DB, no AI. The
 * product path gates this card behind a verified teacher (apiWhoami), which a
 * preview harness can't have; this page shows exactly what she sees once the
 * gate passes.
 *
 *   open /preview-key.html                → every World Cup step's key
 *   open /preview-key.html?task=qualify   → one step
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { installBlocklyLocale } from "@/lib/blockly/locale";
import "blockly/blocks";
import "@/lib/blockly/blocks";
import "@/lib/blockly/blocks-shootout";
import "@/lib/blockly/blocks-shootout-events";
import "@/lib/blockly/blocks-workshop";
import "@/lib/blockly/blocks-archery";
import "@/lib/blockly/blocks-movement";
import "@/lib/blockly/blocks-web";
import { TeacherKeyCard, hasTeacherKey, IconKey } from "@/components/workspace/TeacherKeyCard";
import { deriveQuizAnswers } from "@/lib/teacherKey";
import worldCup from "@/data/projects/world-cup-penalties.json";
import archery from "@/data/projects/archery-game.json";
import roboJunior from "@/data/projects/robo-junior.json";
import roboBigDay from "@/data/projects/robo-big-day-out.json";
import comic from "@/data/projects/hero-comic-studio.json";
import planner from "@/data/projects/planner-blocks.json";
import blipL1 from "@/data/projects/blip-l1-hatch.json";
import blipL2 from "@/data/projects/blip-l2-feed-it.json";
import blipL3 from "@/data/projects/blip-l3-train-test.json";
import blipL4 from "@/data/projects/blip-l4-new-eyes.json";
import blipL5 from "@/data/projects/blip-l5-break-it.json";
import blipL6 from "@/data/projects/blip-l6-unfair.json";
import blipL7 from "@/data/projects/blip-l7-ghosts.json";
import blipL8 from "@/data/projects/blip-l8-ghost-map.json";
import blipL9 from "@/data/projects/blip-l9-drop-day.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
const LESSONS: Record<string, any> = {
  "world-cup-penalties": worldCup,
  "archery-game": archery,
  "robo-junior": roboJunior,
  "robo-big-day-out": roboBigDay,
  "hero-comic-studio": comic,
  "planner-blocks": planner,
  "blip-l1-hatch": blipL1,
  "blip-l2-feed-it": blipL2,
  "blip-l3-train-test": blipL3,
  "blip-l4-new-eyes": blipL4,
  "blip-l5-break-it": blipL5,
  "blip-l6-unfair": blipL6,
  "blip-l7-ghosts": blipL7,
  "blip-l8-ghost-map": blipL8,
  "blip-l9-drop-day": blipL9,
};

installBlocklyLocale();


const params = new URLSearchParams(location.search);
const only = params.get("task");
const lessonId = params.get("lesson") ?? "world-cup-penalties";
const project = LESSONS[lessonId] ?? worldCup;
const tasks = project.tasks.filter((t: any) => !only || t.id === only);

function KeyPopover({ task }: { task: any }) {
  const quiz = deriveQuizAnswers(task);
  const solutionCode = task.solutionBlocks ? undefined : task.intendedSolution;
  if (!hasTeacherKey({ solutionBlocks: task.solutionBlocks, solutionCode, quiz, stepType: task.stepType })) return null;
  return (
    <section style={{ marginBottom: 28 }}>
      <div style={{ fontSize: 12, color: "#9aa3b2", marginBottom: 8 }}>
        {task.id} · “{task.title}”
      </div>
      {/* The popover chrome, exactly as the workspace renders it. */}
      <div
        style={{
          width: 416, maxWidth: "100%", background: "#fff", border: "1px solid #ddd0f7",
          borderRadius: 16, padding: 12, boxShadow: "0 16px 36px rgba(90,40,180,0.22)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <button className="tk-key w-9 h-9 rounded-full inline-flex items-center justify-center" aria-expanded={false} aria-haspopup="dialog" aria-label="Teacher key">
            <IconKey size={17} weight={1.9} />
          </button>
          <button className="tk-key w-9 h-9 rounded-full inline-flex items-center justify-center" aria-expanded aria-haspopup="dialog" aria-label="Teacher key (open)">
            <IconKey size={17} weight={1.9} />
          </button>
          <span style={{ fontSize: 11, color: "#9aa3b2" }}>default · open (hover/focus/press are live)</span>
        </div>
        <div style={{ fontSize: 13, fontWeight: 800, color: "var(--ctp-mauve)", marginBottom: 8 }}>Teacher key</div>
        <TeacherKeyCard
          solutionBlocks={task.solutionBlocks}
          solutionCode={solutionCode}
          quiz={quiz.length ? quiz : undefined}
          teaches={task.teacherKey?.teaches}
          blocksHeight={220}
        />
      </div>
    </section>
  );
}

createRoot(document.getElementById("root")!).render(
  <main style={{ padding: 24 }}>
    <h1 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 4px" }}>Teacher key · {project.title ?? lessonId}</h1>
    <p style={{ fontSize: 13, color: "#9aa3b2", margin: "0 0 24px" }}>
      Real card, real lesson data. Block steps show the solution canvas; check steps show
      the answers derived from their own questions. ?lesson= switches lesson, ?task= focuses one step.
    </p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
      {tasks.map((t: any) => <KeyPopover key={t.id} task={t} />)}
    </div>
  </main>,
);
