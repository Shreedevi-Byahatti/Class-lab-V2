/**
 * Standalone LOCAL preview for the G7 probability work. No auth, no DB, no API.
 *   open /preview-prob.html
 *
 * Exists to answer the three questions typecheck cannot:
 *   1. does the capDrop board actually PLAY to a win?
 *   2. does a `commit` beat record a pick and unlock Next WITHOUT marking it?
 *   3. does `commitRecall` read that pick back on a LATER beat?
 * (3) is the one that needs a real harness: it crosses a persistence boundary,
 * so a component test that stubs the store would pass on a broken feature.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ProbabilityStage, type ProbabilityConfig } from "@/lib/blockly/stages/ProbabilityStage";
import { ProbLine } from "@/components/concepts/ProbabilityDiagrams";
import { ConceptBeatsPlayer, QuestionFigure } from "@/components/concepts/ConceptBeats";
import { getQuizAnswer, quizKey } from "@/lib/quizProgress";

/* eslint-disable @typescript-eslint/no-explicit-any */
// ?board=<scene> renders ONE board on its own. Six boards on a page means the one
// you actually want to look at is always somewhere off-screen.
const ONLY = new URLSearchParams(location.search).get("board");
const PROJECT = "prob-preview";
const TASK = "commit-demo";

function Board({ title, config }: { title: string; config: ProbabilityConfig }) {
  const ref = useRef(null);
  const [won, setWon] = useState(false);
  if (ONLY && ONLY !== config.scene) return null;
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#334155", margin: "0 0 6px" }}>
        {title} {won ? <span style={{ color: "#16a34a" }}>· WIN ✓</span> : null}
      </div>
      <div style={{ width: 560, height: 430, borderRadius: 14, overflow: "hidden", boxShadow: "0 8px 24px rgba(30,41,59,.18)" }}>
        <ProbabilityStage ref={ref} config={config} onWin={() => setWon(true)} />
      </div>
    </div>
  );
}

/** Beats 0-1 are a commit; beat 2 quotes it back. Exactly the shape the lesson
 *  uses at the bottle cap and again at the minute-44 callback. */
// the two hands-on beats, playable in isolation — an interaction that cannot be
// completed soft-locks its step, so it has to be driven, not just rendered
// one card each, so a panel can be driven without playing through the one before it
const SCALE_BEAT: any[] = [{ type: "unplugged", interaction: "prob-scale-drag", say: "Drag the marker, then press Place it." }];
const SECTOR_BEAT: any[] = [{ type: "unplugged", interaction: "prob-count-sectors", say: "Tap every blue sector." }];

const BEATS: any[] = [
  {
    caption: "Somebody tossed this coin 8 times.",
    say: "Seven heads. One tail.",
    figure: { kind: "coinRow", results: [true, true, true, true, false, true, true, true] },
  },
  {
    caption: "Would you tell your captain to use this coin?",
    commit: true,
    options: [
      { label: "Don't use it — this coin is not fair." },
      { label: "Use it — 8 tosses tells us nothing." },
      { label: "I need more information before I decide." },
    ],
  },
  {
    caption: "At the start you said that. What would you say now?",
    figure: { kind: "commitRecall", fromTask: TASK, fromBeat: 1 },
    options: [
      { label: "8 tosses is nowhere near enough to judge a coin.", correct: true, feedback: "Right." },
      { label: "Still don't use it — 7 heads is too many.", feedback: "Unusual, but how big is an ordinary miss in 8 tosses?" },
    ],
    reveal: "To judge a coin you would want hundreds of tosses, not eight.",
  },
];

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  if (ONLY && ONLY !== "beats") return null;
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#334155", margin: "0 0 6px" }}>{title}</div>
      <div style={{ width: 560, background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 16, padding: 14 }}>{children}</div>
    </div>
  );
}

function App() {
  const [, bump] = useState(0);
  const saved = getQuizAnswer(quizKey(PROJECT, TASK, 1));
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 18, color: "#1e293b" }}>G7 probability — stage + commit beat</h1>
      <p style={{ fontSize: 13, color: "#475569", maxWidth: 760, lineHeight: 1.5 }}>
        Durable record for the commit beat right now:{" "}
        <code style={{ background: "#e2e8f0", padding: "2px 6px", borderRadius: 4 }}>
          {saved ? JSON.stringify(saved) : "null (nothing committed yet)"}
        </code>{" "}
        <button type="button" onClick={() => bump((n) => n + 1)} style={{ marginLeft: 8 }}>refresh</button>
        <button
          type="button"
          onClick={() => { localStorage.removeItem("classlab.quiz.v1"); bump((n) => n + 1); }}
          style={{ marginLeft: 6 }}
        >
          clear
        </button>
      </p>
      <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "flex-start" }}>
        <Board title="mystery wheel — rebuild it from the record: 150 of 600 spins"
               config={{"scene": "buildSpinner", "segments": 12, "trials": 200, "evidence": {"spins": 600, "blue": 150}, "orderText": "Read the record book, then rebuild the wheel it came from."} as never} />
        <Board title="buildSpinner — three wheels: 1/2, 1/4, 1/3 of twelve sectors"
               config={{"scene": "buildSpinner", "segments": 12, "targetFractions": [[1, 2], [1, 4], [1, 3]], "trials": 200, "orderText": "Three wheels. Paint each one until blue matches the target, then spin it."} as never} />
        <Board title="inspector — spin as long as you like, then COMMIT to a verdict"
               config={{"scene": "inspector", "orderText": "Spin as many times as you need. Then call it.", "cases": [{"name": "COIN FLIP CORNER", "claim": 0.5, "truth": 0.5, "trials": 300, "lesson": "An honest game misses its claim constantly. Clearing one is a real verdict."}, {"name": "GEM DROP", "claim": 0.4, "truth": 0.18, "trials": 300, "lesson": "A gap that wide shows up fast. You did not need hundreds of spins."}, {"name": "LUCKY STAR", "claim": 0.4, "truth": 0.4, "trials": 400, "coldOpen": {"window": 20, "hits": 4}, "lesson": "It opened at 20% and was honest all along. Small samples mislead most at the start."}, {"name": "PRIZE VAULT", "claim": 0.25, "truth": 0.19, "trials": 600, "lesson": "Six points is a real gap, and it took over four hundred spins before it was safe to say."}]} as never} />
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
