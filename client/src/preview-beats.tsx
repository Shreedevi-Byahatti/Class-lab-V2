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
import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ExplainerSlide, QuestionPanel, ImageSlide, FigureSlide } from "@/components/concepts/ConceptBeats";
import { LearnBoard } from "@/components/concepts/LearnBoard";
import pizza from "@/data/projects/pizza-fractions.json";
import candy from "@/data/projects/candy-shop-combos.json";
import tower from "@/data/projects/maya-tower-crew.json";
import prob from "@/data/projects/probability-claims-g7.json";
import { LESSON_INTERACTIONS } from "@/components/concepts/LessonInteractions";
import { PROBABILITY_INTERACTIONS } from "@/components/concepts/ProbabilityInteractions";

const ALL_I = { ...LESSON_INTERACTIONS, ...PROBABILITY_INTERACTIONS } as Record<string, React.ComponentType<{ onDone: () => void; projectId?: string }>>;

const params = new URLSearchParams(location.search);
const onlyTask = params.get("task");
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
const LESSONS: Record<string, any> = { "pizza-fractions": pizza, "candy-shop-combos": candy, "maya-tower-crew": tower, "probability-claims-g7": prob };
const lessonId = params.get("lesson") ?? "pizza-fractions";
const project = LESSONS[lessonId] ?? pizza;
/* ProjectWorkspacePage.tsx:1477 */
const NARRATION = project.sidebarMode === "codeLab" || project.showNarration === true;
const PROJECT_ID: string = project.id;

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
    body = <FigureSlide figure={beat.figure} caption={beat.caption} say={NARRATION ? beat.say : undefined} projectId={PROJECT_ID} />;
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

/** Layout audit, shown in the page so it cannot be "verified" by glancing.
 *  Checks four failure modes I have actually shipped on this lesson set:
 *  a figure rendering at ZERO size, a figure overflowing its slot, text spilling
 *  its frame, and text drawn on top of other text. */
function FigureAudit() {
  const [bad, setBad] = useState<string[] | null>(null);
  useEffect(() => {
    const id = setTimeout(() => {
      const bb = (e: Element) => e.getBoundingClientRect();
      const out: string[] = [];
      document.querySelectorAll("svg[viewBox]").forEach((s) => {
        const sb = bb(s);
        const host = s.parentElement?.parentElement;
        if (sb.width < 2 || sb.height < 2) { out.push(`figure "${s.getAttribute("viewBox")}" rendered at ZERO size`); return; }
        if (host) {
          const fr = bb(s.parentElement!), hr = bb(host);
          const ox = Math.max(0, fr.right - hr.right, hr.left - fr.left);
          if (ox > 1) out.push(`figure overflows its slot by ${Math.round(ox)}px`);
        }
        const texts = [...s.querySelectorAll("text")];
        texts.forEach((t) => {
          const tb = bb(t);
          const d = Math.max(0, sb.left - tb.left, tb.right - sb.right, tb.bottom - sb.bottom, sb.top - tb.top);
          if (d > 1) out.push(`"${t.textContent?.slice(0, 18)}" spills its frame by ${Math.round(d)}px`);
        });
        for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
          const a = bb(texts[i]), b = bb(texts[j]);
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 2 && oy > 2) out.push(`"${texts[i].textContent?.slice(0, 12)}" overlaps "${texts[j].textContent?.slice(0, 12)}"`);
        }
      });
      setBad([...new Set(out)]);
    }, 900);
    return () => clearTimeout(id);
  }, []);
  if (bad === null) return <div style={{ font: "700 12px system-ui", color: "#64748b", margin: "0 0 14px" }}>measuring figures…</div>;
  const ok = bad.length === 0;
  return (
    <div style={{ margin: "0 0 18px", padding: "10px 14px", borderRadius: 10, border: `1.5px solid ${ok ? "#86c9a4" : "#e07a6f"}`, background: ok ? "#eef8f2" : "#fdeeec", color: ok ? "#1b6a4e" : "#a33226", font: "800 13px system-ui" }}>
      {ok ? "✓ figures: none zero-sized, none overflowing, no spill, no text on text" : `✗ figures: ${bad.length} problem(s)`}
      {ok ? null : <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontWeight: 600 }}>{bad.map((b, i) => <li key={i}>{b}</li>)}</ul>}
    </div>
  );
}

function App() {
  const tasks: Task[] = (project as Task).tasks.filter((t: Task) => !onlyTask || t.id === onlyTask);
  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <h1 style={{ fontSize: 18 }}>{(project as Task).title} — every slide in the production card frame (maxHeight 420, overflow hidden)</h1>
      <p className="sub" style={{ color: "#64748b", fontSize: 13 }}>If content is cut off at the bottom of a card, it clips for the child too.</p>
      <FigureAudit />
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
