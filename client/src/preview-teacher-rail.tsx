/**
 * Local play: the lesson rail's step list with the teacher's brief (railTeacher.tsx, Suneet 2026-11-13).
 * The REAL StepListCard on a real lesson's tasks, in a rail-wide column. Hover a step to open its brief; the
 * step the class is on stays open. "Student" shows the rail exactly as a child sees it (no brief at all).
 *   /preview-teacher-rail.html   ?lesson=<project id>   ?view=teacher|student
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { StepListCard } from "@/components/workspace/railParts";
import { teacherBriefOf } from "@/components/workspace/railTeacher";
import type { LessonTask } from "@/components/workspace/LessonSidebar";
import l1 from "./data/projects/doodle-l1-meet-ai.json";
import l2 from "./data/projects/doodle-l2-make-examples.json";
import l3 from "./data/projects/doodle-l3-how-it-answers.json";

const LESSONS: Record<string, { title: string; tasks: LessonTask[] }> = {
  "doodle-l1-meet-ai": l1 as never, "doodle-l2-make-examples": l2 as never, "doodle-l3-how-it-answers": l3 as never,
};
const params = new URLSearchParams(location.search);
const lessonId = params.get("lesson") && LESSONS[params.get("lesson")!] ? params.get("lesson")! : "doodle-l1-meet-ai";

function App() {
  const lesson = LESSONS[lessonId];
  const [view, setView] = useState<"teacher" | "student">(params.get("view") === "student" ? "student" : "teacher");
  const [cur, setCur] = useState(3);
  const pick: CSSProperties = { font: "700 14px system-ui", color: "#334155", padding: "4px 8px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff" };
  return (
    <>
      <nav style={{ position: "sticky", top: 0, zIndex: 50, background: "#eef0f6", padding: "10px 24px", display: "flex", gap: 16, alignItems: "center", borderBottom: "1px solid #dfe3ee", font: "800 14px system-ui", color: "#1e1b4b", flexWrap: "wrap" }}>
        Lesson <select style={pick} value={lessonId} onChange={(e) => { const p = new URLSearchParams(location.search); p.set("lesson", e.target.value); location.search = `?${p}`; }}>{Object.entries(LESSONS).map(([id, l]) => <option key={id} value={id}>{l.title}</option>)}</select>
        View <select style={pick} value={view} onChange={(e) => setView(e.target.value as "teacher" | "student")}><option value="teacher">Teacher</option><option value="student">Student (/play)</option></select>
        <span style={{ fontWeight: 500, color: "#64748b" }}>Hover a step to see its brief. Click a step to make it the current one.</span>
      </nav>
      <div style={{ padding: 24, display: "flex", justifyContent: "center" }}>
        {/* the rail: its real width and ground */}
        <aside style={{ width: 360, background: "#f7f5fc", border: "1px solid #ece8f6", borderRadius: 16, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ font: "800 13px system-ui", color: "#3a3f55", padding: "2px 4px 6px" }}>Step {cur + 1} of {lesson.tasks.length}</div>
          {lesson.tasks.map((t, i) => (
            <StepListCard key={t.id} task={t} index={i} currentIdx={cur} done={i < cur} onPick={() => setCur(i)}
              brief={view === "teacher" ? teacherBriefOf(t) : undefined} briefOpen={i === cur} />
          ))}
        </aside>
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
