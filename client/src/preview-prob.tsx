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
        <Board title="race — back a sum, then race eleven of them to the summit"
               config={{"scene": "race", "toWin": 12, "orderText": "Back a sum, then race. First to the top wins."} as never} />
        <Board title="buildSpinner — build P(blue)=1/3 from 12 sectors, then test it"
               config={{"scene": "buildSpinner", "segments": 12, "targetFraction": [1, 3], "trials": 300, "orderText": "Paint sectors blue until the chance is 1/3. Then test it."} as never} />
        <Board title="inspector — spin as long as you like, then COMMIT to a verdict"
               config={{"scene": "inspector", "orderText": "Spin as many times as you need. Then call it.", "cases": [{"name": "COIN FLIP CORNER", "claim": 0.5, "truth": 0.5, "trials": 300, "lesson": "An honest game misses its claim constantly. Clearing one is a real verdict.", "confidentAt": 60}, {"name": "GEM DROP", "claim": 0.4, "truth": 0.18, "trials": 300, "lesson": "A gap that wide shows up fast. You did not need hundreds of spins.", "confidentAt": 40}, {"name": "LUCKY STAR", "claim": 0.4, "truth": 0.4, "trials": 400, "coldOpen": {"window": 20, "hits": 4}, "lesson": "It opened at 20% and was honest all along. Small samples mislead most at the start.", "confidentAt": 120}, {"name": "PRIZE VAULT", "claim": 0.25, "truth": 0.19, "trials": 600, "lesson": "Six points is a real gap, and it still took hundreds of spins to be safe to say.", "confidentAt": 350}]} as never} />
        <Board title="capDrop — tap through 10 drops, then the 40-drop set reveals" config={{ scene: "capDrop", drops: 10, revealSet: { trials: 40, up: 14 }, orderText: "Press Drop it. Ten drops, and watch the tally build." }} />
        <Board
          title="diceLab (step 7) — count the ways to make 7, then roll 30 x3"
          config={{ scene: "diceLab", target: 7, freeRun: true,
            rounds: [{ n: 30, blue: 3 }, { n: 30, blue: 7 }, { n: 30, blue: 6 }],
            orderText: "Tap every way to make 7. Then roll." }}
        />
        <Board
          title="diceLab (step 8) — startAt 3, then 120 and 1,200"
          config={{ scene: "diceLab", target: 7, startAt: 3,
            rounds: [{ n: 30, blue: 3 }, { n: 30, blue: 7 }, { n: 30, blue: 6 }, { n: 120, blue: 23 }, { n: 1200, blue: 208 }],
            orderText: "Now 120 rolls. Then 1,200." }}
        />
        <Board
          title="designer — set the slice, run 1,000 plays, live with it"
          config={{ scene: "designer", price: 1, prize: 5, plays: 1000, sliderMax: 0.5, orderText: "Set your winning slice, then run 1,000 plays." }}
        />
        <Board
          title="sealedBox — 500 spins from a setting you cannot see"
          config={{ scene: "sealedBox", hidden: 0.8, trials: 500, blue: 404, orderText: "Spin the sealed box 500 times." }}
        />
        <Board
          title="twoCompanies — row at a time, smallest sample first"
          config={{
            scene: "twoCompanies", claim: 0.4, calibration: [409, 386, 397],
            orderText: "Both companies claim 40%. Look at the evidence.",
            companies: [
              { name: "GemSpin", rows: [{ plays: 20, wins: 7 }, { plays: 100, wins: 38 }, { plays: 1000, wins: 412 }] },
              { name: "LuckyDrop", rows: [{ plays: 20, wins: 7 }, { plays: 100, wins: 31 }, { plays: 1000, wins: 287 }] },
            ],
          }}
        />
        <Card title="commit beat → commitRecall (play beat 2, then advance to beat 3)">
          {/* fill mode stretches to the PARENT's height, so the parent has to be a
              flex column with a real height — exactly how ProjectWorkspacePage
              mounts it. Without this the canvas collapses to the button row. */}
          <div style={{ height: 400, display: "flex", flexDirection: "column" }}>
            <ConceptBeatsPlayer beats={BEATS} projectId={PROJECT} taskId={TASK} fill showNarration className="flex-1 min-h-0" />
          </div>
        </Card>
        <Card title="interaction · drag the 0-to-1 scale">
          <div style={{ height: 400, display: "flex", flexDirection: "column" }}>
            <ConceptBeatsPlayer beats={SCALE_BEAT} projectId={PROJECT} taskId="i-scale" fill showNarration className="flex-1 min-h-0" />
          </div>
        </Card>
        <Card title="interaction · count the winning sectors">
          <div style={{ height: 400, display: "flex", flexDirection: "column" }}>
            <ConceptBeatsPlayer beats={SECTOR_BEAT} projectId={PROJECT} taskId="i-sectors" fill showNarration className="flex-1 min-h-0" />
          </div>
        </Card>
        <Card title="ProbLine — the one 0-to-1 line, in each of its modes">
          <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center", padding: "8px 4px" }}>
            <ProbLine state="empty" words />
            <ProbLine value={0.03} valueLabel=".03" state="incorrect" />
            <ProbLine value={0.808} valueLabel="80.8%" state="correct" trail={[1, 1, 0.82, 0.82, 0.8]} />
            <ProbLine
              claim={0.4}
              band={[0.386, 0.409]}
              marks={[
                { at: 0.412, label: "GemSpin .41", tone: "good" },
                { at: 0.287, label: "LuckyDrop .29", tone: "bad" },
              ]}
            />
          </div>
        </Card>
        <Card title="dataTable — the convergence rows the lesson actually ships">
          <div style={{ display: "flex", flexDirection: "column", gap: 18, alignItems: "center" }}>
            <QuestionFigure
              figure={{
                kind: "dataTable",
                cols: ["Rolls", "Expected", "Got", "Off by (count)", "Off by (pts)"],
                rows: [
                  ["30 (run 1)", "5", "3", "2", "6.67"],
                  ["30 (run 2)", "5", "7", "2", "6.67"],
                  ["30 (run 3)", "5", "6", "1", "3.33"],
                  ["120", "20", "23", "3", "2.50"],
                  ["1,200", "200", "208", "8", "0.67"],
                ],
                highlight: 4,
              } as never}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
