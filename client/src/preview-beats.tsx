/**
 * Standalone LOCAL preview of EVERY slide (beat) in a lesson, rendered inside the
 * REAL production card frame (ConceptBeats non-immersive branch: minHeight 260,
 * maxHeight 420, overflow-hidden, grid bg). So clipping / overflow / composition
 * problems show up here exactly as a child would see them. No auth, no DB.
 *   open /preview-beats.html            → all tasks
 *   open /preview-beats.html?task=<id>  → one task's beats
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ExplainerSlide, QuestionPanel, ImageSlide, FigureSlide } from "@/components/concepts/ConceptBeats";
import { LearnBoard } from "@/components/concepts/LearnBoard";
import pizza from "@/data/projects/pizza-fractions.json";
import candy from "@/data/projects/candy-shop-combos.json";
import tower from "@/data/projects/maya-tower-crew.json";
import bridgePlanks from "@/data/projects/bridge-planks.json";
import bridgeBuilder from "@/data/projects/bridge-builder.json";

const params = new URLSearchParams(location.search);
const onlyTask = params.get("task");
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
const LESSONS: Record<string, any> = { "pizza-fractions": pizza, "candy-shop-combos": candy, "maya-tower-crew": tower, "bridge-planks": bridgePlanks, "bridge-builder": bridgeBuilder };
const lessonId = params.get("lesson") ?? "pizza-fractions";
const project = LESSONS[lessonId] ?? pizza;
/* ProjectWorkspacePage.tsx:1477 */
const NARRATION = project.sidebarMode === "codeLab" || project.showNarration === true;

/* eslint-disable @typescript-eslint/no-explicit-any */
type Beat = any;
type Task = any;

// The EXACT production card frame (ConceptBeats.tsx non-immersive branch).
function Frame({ children }: { children: ReactNode }) {
  return (
    <div
      className="relative overflow-hidden w-full rounded-2xl border"
      style={{
        background: "#F8FAFC",
        borderColor: "#E2E8F0",
        boxShadow: "inset 0 2px 4px rgba(15,23,42,0.05), 0 4px 18px rgba(15,23,42,0.06)",
        height: 420, // production caps the card at maxHeight 420; the content is
        maxWidth: 820, // absolutely positioned, so pin the height to see true fit
        margin: "0 auto",
      }}
    >
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(100,116,139,0.08) 1px, transparent 1px)," +
            "linear-gradient(to bottom, rgba(100,116,139,0.08) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

function BeatCard({ beat, i, taskId }: { beat: Beat; i: number; taskId: string }) {
  let body: ReactNode;
  let kind = "story";
  if (beat.options) {
    kind = "question";
    body = <QuestionPanel beat={beat} beatIndex={i} saved={null} onAnswer={() => {}} onResolved={() => {}} />;
  } else if (beat.image) {
    kind = "image";
    body = <ImageSlide src={beat.image} caption={beat.caption} />;
  } else if (beat.explainer) {
    kind = "concept";
    body = <ExplainerSlide {...beat.explainer} />;
  } else if (beat.figure?.kind === "learnBoard") {
    kind = "concept";
    body = <LearnBoard variant={beat.figure.variant} />;
  } else if (beat.figure) {
    kind = "concept";
    // derive narration the way production does, or this harness shows text the
    // lesson never renders AND shrinks the figure slot that depends on it
    body = <FigureSlide figure={beat.figure} caption={beat.caption} say={NARRATION ? beat.say : undefined} />;
  } else {
    kind = "caption";
    body = (
      <div className="h-full grid place-items-center p-6 text-center font-bold" style={{ color: "#334155", fontSize: 18 }}>
        {beat.caption}
      </div>
    );
  }
  return (
    <div style={{ marginBottom: 26 }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#64748b", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
        {taskId} · beat {i} · {beat.type ?? kind}
      </div>
      <Frame>{body}</Frame>
      {kind !== "question" && kind !== "image" && kind !== "concept" && beat.caption ? (
        <div style={{ maxWidth: 820, margin: "8px auto 0", textAlign: "center", fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
          {beat.caption}
        </div>
      ) : null}
    </div>
  );
}

function App() {
  const tasks: Task[] = (project as Task).tasks.filter((t: Task) => !onlyTask || t.id === onlyTask);
  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <h1 style={{ fontSize: 18 }}>{(project as Task).title} — every slide in the production card frame (maxHeight 420, overflow hidden)</h1>
      <p className="sub" style={{ color: "#64748b", fontSize: 13 }}>If content is cut off at the bottom of a card, it clips for the child too.</p>
      {tasks.map((t) => (
        <section key={t.id} style={{ marginBottom: 34 }}>
          <h2 style={{ fontSize: 15, color: "#0f172a", borderTop: "1px solid #cbd5e1", paddingTop: 12 }}>
            {t.id} — “{t.title}” · {t.stepType}/{t.stageType} · {t.estimatedMinutes}m
          </h2>
          {(t.theory?.beats ?? []).map((b: Beat, i: number) => (
            <BeatCard key={i} beat={b} i={i} taskId={t.id} />
          ))}
          {t.stageConfig ? (
            <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
              ▶ playable scene: {t.stageConfig.scene} — “{t.stageConfig.orderText ?? ""}”
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
