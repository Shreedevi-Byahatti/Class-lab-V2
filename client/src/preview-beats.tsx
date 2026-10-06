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
import { ExplainerSlide, QuestionPanel, ImageSlide, FigureSlide, SCENES, SlideDensityCtx } from "@/components/concepts/ConceptBeats";
import { BeatCaptionContext } from "@/components/concepts/scenes/tinyScenes";
import { LESSON_INTERACTIONS } from "@/components/concepts/LessonInteractions";
import { PROBABILITY_INTERACTIONS } from "@/components/concepts/ProbabilityInteractions";
import { LINEAR_INTERACTIONS } from "@/components/concepts/LinearInteractions";

const ALL_I = { ...LESSON_INTERACTIONS, ...PROBABILITY_INTERACTIONS, ...LINEAR_INTERACTIONS } as Record<string, React.ComponentType<{ onDone: () => void; projectId?: string }>>;
import pizzaProject from "@/data/projects/pizza-fractions.json";
import probProject from "@/data/projects/probability-claims-g7.json";
import blipL1 from "@/data/projects/blip-l1-hatch.json";
import blipL2 from "@/data/projects/blip-l2-feed-it.json";
import blipL3 from "@/data/projects/blip-l3-train-test.json";
import blipL4 from "@/data/projects/blip-l4-new-eyes.json";
import blipL5 from "@/data/projects/blip-l5-break-it.json";
import blipL6 from "@/data/projects/blip-l6-unfair.json";
import blipL7 from "@/data/projects/blip-l7-ghosts.json";
import blipL8 from "@/data/projects/blip-l8-ghost-map.json";
import blipL9 from "@/data/projects/blip-l9-drop-day.json";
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
// Every lesson this harness can walk, by id and by short alias. A lesson you
// cannot open here is a lesson whose slides nobody has actually looked at.
const LESSONS: Record<string, unknown> = {
  "pizza-fractions": pizzaProject, pizza: pizzaProject,
  "probability-claims-g7": probProject, prob: probProject,
  "blip-l1-hatch": blipL1, l1: blipL1,
  "blip-l2-feed-it": blipL2, l2: blipL2,
  "blip-l3-train-test": blipL3, l3: blipL3,
  "blip-l4-new-eyes": blipL4, l4: blipL4,
  "blip-l5-break-it": blipL5, l5: blipL5,
  "blip-l6-unfair": blipL6, l6: blipL6,
  "blip-l7-ghosts": blipL7, l7: blipL7,
  "blip-l8-ghost-map": blipL8, l8: blipL8,
  "blip-l9-drop-day": blipL9, l9: blipL9,
  "linear-plans-g8": linearProject, linear: linearProject,
};
const project = (wanted && LESSONS[wanted]) ?? pizzaProject;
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
  } else if (beat.scene) {
    // Scene beats used to fall through to a bare caption here, so a whole
    // module's diagram slides could not be looked at in the frame they ship
    // in — the same blind spot this harness's figure branch exists to close.
    const Scene = SCENES[beat.scene as string];
    kind = "scene";
    body = Scene ? (
      <BeatCaptionContext.Provider value={beat.caption ?? null}>
        <Scene projectId={PROJECT_ID} />
      </BeatCaptionContext.Provider>
    ) : (
      <div className="h-full grid place-items-center font-bold" style={{ color: "#c02626" }}>
        missing scene: {String(beat.scene)}
      </div>
    );
  } else if (beat.explainer) {
    kind = "concept";
    body = <ExplainerSlide {...beat.explainer} projectId={PROJECT_ID} />;
  } else {
    // MIRROR PRODUCTION. A beat with no visual does not render its caption in
    // a tidy panel — ConceptBeats.tsx:558 draws a 96px floating dragon and the
    // caption goes underneath. This harness used to draw the tidy panel, which
    // is exactly how a pass that stripped 27 scenes looked fine here.
    kind = "BARE — production draws the 🐲 fallback";
    body = (
      <div className="h-full w-full grid place-items-center" style={{ background: "#fff5f5" }}>
        <div style={{ fontSize: 96 }} aria-hidden>🐲</div>
        <div style={{ position: "absolute", bottom: 10, left: 0, right: 0, textAlign: "center", fontSize: 12, fontWeight: 900, color: "#c02626" }}>
          no visual on this beat
        </div>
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
      <h1 style={{ fontSize: 18 }}>{(project as { title: string }).title} — every slide in the production card frame (maxHeight 420, overflow hidden)</h1>
      <p style={{ color: "#8a8f98", fontSize: 12 }}>
        {["l1", "l2", "l3", "l4", "l5", "pizza", "prob"].map((k) => (
          <a key={k} href={`?lesson=${k}`} style={{ color: "#a78bfa", marginRight: 10, fontWeight: 800 }}>{k}</a>
        ))}
      </p>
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
