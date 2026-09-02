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
import { ExplainerSlide, QuestionPanel, ImageSlide, FigureSlide, SlideDensityCtx } from "@/components/concepts/ConceptBeats";
import { LESSON_INTERACTIONS } from "@/components/concepts/LessonInteractions";
import { PROBABILITY_INTERACTIONS } from "@/components/concepts/ProbabilityInteractions";
import { LINEAR_INTERACTIONS } from "@/components/concepts/LinearInteractions";

const ALL_I = { ...LESSON_INTERACTIONS, ...PROBABILITY_INTERACTIONS, ...LINEAR_INTERACTIONS } as Record<string, React.ComponentType<{ onDone: () => void; projectId?: string }>>;
import pizzaProject from "@/data/projects/pizza-fractions.json";
import probProject from "@/data/projects/probability-claims-g7.json";
import linearProject from "@/data/projects/linear-plans-g8.json";

const params = new URLSearchParams(location.search);
const onlyTask = params.get("task");
// ?lesson=prob walks the G7 probability lesson instead of the pizza one. Every
// beat rendered in the REAL card frame is the only way to catch a figure that
// validates clean and draws nothing — which is exactly how pizza shipped an
// `eaten: 3` whole pizza past typecheck, validate AND build.
// Accepts the lesson id (what staging's richer harness uses) or the short alias,
// so the same URL works on both branches.
const wanted = params.get("lesson");
const project = wanted === "prob" || wanted === "probability-claims-g7" ? probProject : wanted === "linear" || wanted === "linear-plans-g8" ? linearProject : pizzaProject;
const PROJECT_ID = (project as { id: string }).id;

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
      <div className="relative z-10 h-full"><SlideDensityCtx.Provider value={(project as { slideLayout?: string }).slideLayout === "filled" ? "filled" : "classic"}>{children}</SlideDensityCtx.Provider></div>
    </div>
  );
}

function BeatCard({ beat, i, taskId }: { beat: Beat; i: number; taskId: string }) {
  let body: ReactNode;
  let kind = "story";
  if (beat.interaction) {
    // Production routes these through the LESSON_INTERACTIONS registry; without
    // a branch here they fell through to the caption fallback and — since an
    // interaction beat carries `say` and no caption — rendered as an empty card,
    // which a blank-slide sweep would report as a content bug.
    kind = "interaction";
    const P = ALL_I[beat.interaction as string];
    body = P ? <P onDone={() => {}} projectId={PROJECT_ID} /> : <div className="h-full grid place-items-center text-sm">unregistered interaction: {beat.interaction}</div>;
  } else if (beat.options) {
    kind = "question";
    body = <QuestionPanel beat={beat} beatIndex={i} saved={null} onAnswer={() => {}} onResolved={() => {}} projectId={PROJECT_ID} />;
  } else if (beat.figure) {
    // Production routes a figure beat to FigureSlide (ConceptBeats' branch order
    // is interaction → question → recipe → image → learnBoard → placeChart →
    // FIGURE → explainer). The harness used to fall through to a bare caption,
    // which meant a figure that renders NOTHING looked fine here.
    kind = "figure";
    body = <FigureSlide figure={beat.figure} caption={beat.caption} say={beat.say} projectId={PROJECT_ID} />;
  } else if (beat.image) {
    kind = "image";
    body = <ImageSlide src={beat.image} caption={beat.caption} />;
  } else if (beat.explainer) {
    kind = "concept";
    body = <ExplainerSlide {...beat.explainer} />;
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
      <div style={{ fontSize: 12, fontWeight: 800, color: "#b6bcc6", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
        {taskId} · beat {i} · {beat.type ?? kind}
      </div>
      <Frame>{body}</Frame>
      {kind !== "question" && kind !== "image" && kind !== "figure" && beat.caption ? (
        <div style={{ maxWidth: 820, margin: "8px auto 0", textAlign: "center", fontSize: 17, fontWeight: 800, color: "#e6e6e6" }}>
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
      <h1 style={{ fontSize: 18 }}>Fraction Pizzeria — every slide in the production card frame (maxHeight 420, overflow hidden)</h1>
      <p className="sub" style={{ color: "#8a8f98", fontSize: 13 }}>If content is cut off at the bottom of a card, it clips for the child too.</p>
      {tasks.map((t) => (
        <section key={t.id} style={{ marginBottom: 34 }}>
          <h2 style={{ fontSize: 15, color: "#e6e6e6", borderTop: "1px solid #2a2f3a", paddingTop: 12 }}>
            {t.id} — “{t.title}” · {t.stepType}/{t.stageType} · {t.estimatedMinutes}m
          </h2>
          {(t.theory?.beats ?? []).map((b: Beat, i: number) => (
            <BeatCard key={i} beat={b} i={i} taskId={t.id} />
          ))}
          {t.stageConfig ? (
            <div style={{ fontSize: 12, color: "#8a8f98", marginTop: 4 }}>
              ▶ playable scene: {t.stageConfig.scene} — “{t.stageConfig.orderText ?? ""}”
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
