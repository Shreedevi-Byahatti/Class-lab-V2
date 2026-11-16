/**
 * Local showcase of the "play" quiz look (lesson quizLook, 2026-11-12): every layout (row, list, grid,
 * pictures) and every question format (two answers, a figure, a question picture, Check mode, an unmarked
 * prediction, a long question), each played by the REAL quiz player (ConceptBeatsPlayer) inside the play
 * look, with the real feedback strip. Real beats come from preview-quiz-cases.json (copied from lesson
 * JSON) or straight from a lesson; the rest are made up to show a format no lesson uses yet. No auth, no DB.
 *
 *   /preview-quiz.html                 every case in EVERY state it has (wrong, answer shown, right, Check
 *                                      mode selected / checked right / checked wrong, prediction locked),
 *                                      played by script, on the real 1470x695 lesson panel
 *   ?screen=big|mid|laptop             the real panel at 1920x907, 1470x695 or 1194x834 (toolbar buttons)
 *   ?case=grid                         one format;  ?look=classic  the classic rows;  ?states=0  waiting only
 *   ?w=&h=                             any other panel size (the band included)
 * A panel wider than the window is scaled down AS A WHOLE, so what you see keeps a child's proportions.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import { QuizLookContext, playLayoutFor } from "@/components/concepts/quizLook";
import real from "./preview-quiz-cases.json";
import l5 from "./data/projects/doodle-l5-make-better.json";

type Beat = Record<string, unknown> & { options?: { label: string; correct?: boolean; image?: string }[] };
type Case = { id: string; from: string; beat: Beat };
const opt = (label: string, correct = false, feedback = correct ? "Yes!" : "Look again.") => ({ label, correct, feedback });
// the longest question any play-look lesson asks today (84 characters): two lines on the laptop
const longest = (l5 as { tasks: { id: string; theory?: { beats?: Beat[] } }[] }).tasks.find((t) => t.id === "checkpoint-1")!
  .theory!.beats!.find((b) => String(b.caption).startsWith("For “after”"))!;
const made: Case[] = [
  { id: "pictures", from: "made up: answers with pictures", beat: { type: "question", caption: "Which picture shows children testing their picture AI?", options: [
    { ...opt("Testing it", true), image: "/tiny/doodle/l1-3.webp" }, { ...opt("Drawing"), image: "/tiny/doodle/l1-1.webp" }, { ...opt("Waving hello"), image: "/tiny/doodle/l1-2.webp" }] } },
  { id: "question-picture", from: "made up: a picture with the question", beat: { type: "question", caption: "What are they doing?", image: "/tiny/doodle/l1-4.webp", options: [opt("Making examples", true), opt("Eating lunch"), opt("Going home")] } },
  { id: "check-mode", from: "made up: submit \"confirm\" (tap selects, Check submits)", beat: { type: "question", submit: "confirm", caption: "Which one teaches it the right name?", options: [opt("A circle named “Circle”", true), opt("A circle with no name"), opt("A circle named “Triangle”")] } },
  { id: "check-grid", from: "made up: Check mode with 4 answers (grid)", beat: { type: "question", submit: "confirm", caption: "Which drawing is a fair test?", options: [opt("One it has seen"), opt("A brand new one", true), opt("A copy of an example"), opt("A blank page")] } },
  { id: "prediction", from: "made up: commit (an unmarked prediction)", beat: { type: "question", commit: true, caption: "Before we run it: what will it say?", options: [opt("Circle", false, "Locked in. Let's run it!"), opt("Triangle", false, "Locked in. Let's run it!"), opt("Not sure", false, "Locked in. Let's run it!")] } },
  { id: "longest-real", from: "real: doodle-l5-make-better / checkpoint-1, the longest play-look question (84 characters)", beat: longest },
  { id: "three-lines", from: "made up: the longest question the slot takes (3 lines on the laptop)", beat: { type: "question", caption: "Ava drew ten circles and named them all Circle. Then she drew one triangle and named it Circle too. Now the picture AI says Circle for her triangle. What should Ava do?", options: [opt("Fix the wrong name", true), opt("Draw more circles"), opt("Start again")] } },
];
const cases: Case[] = [...(real as Case[]), ...made];

type State = "idle" | "wrong" | "answer-shown" | "right" | "selected" | "checked-right" | "checked-wrong" | "check-answer-shown" | "locked";
const LABEL: Record<State, string> = {
  idle: "waiting for a tap", wrong: "wrong pick, one try left", "answer-shown": "tries used up, the answer shown", right: "right pick",
  selected: "selected, not checked yet", "checked-right": "checked: right", "checked-wrong": "checked: wrong, one try left",
  "check-answer-shown": "checked wrong twice, the answer shown", locked: "prediction locked in",
};
const statesOf = (c: Case): State[] =>
  c.beat.commit ? ["idle", "locked"]
  : c.beat.submit === "confirm" ? ["idle", "selected", "checked-right", "checked-wrong", "check-answer-shown"]
  // two answers: one wrong pick already shows the answer, there is no "one try left"
  : (c.beat.options?.length ?? 0) <= 2 ? ["idle", "answer-shown", "right"]
  : ["idle", "wrong", "answer-shown", "right"];

/** the taps that reach a state: answer labels (a lesson shuffles its answers, so never a position), "check" for the Check button */
function tapsFor(c: Case, s: State): (string | "check")[] {
  const o = c.beat.options ?? [], R = o.find((x) => x.correct)?.label ?? o[0]?.label, W = o.map((x) => x.label).filter((l) => l !== R);
  switch (s) {
    case "wrong": return [W[0]];
    case "answer-shown": return W.length > 1 ? [W[0], W[1]] : [W[0]];
    case "right": case "selected": return [R];
    case "checked-right": return [R, "check"];
    case "checked-wrong": return [W[0], "check"];
    case "check-answer-shown": return [W[0], "check", W[1], "check"];
    case "locked": return [o[1].label];
    default: return [];
  }
}

/** plays the taps on its own panel once the quiz is on screen, like a child would, a beat apart */
function Driven({ taps, children }: { taps: (string | "check")[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let k = 0;
    const id = window.setInterval(() => {
      const root = ref.current;
      if (!root || k >= taps.length) { window.clearInterval(id); return; }
      const t = taps[k];
      const el = t === "check" ? root.querySelector<HTMLElement>("[data-quiz-check]")
        : [...root.querySelectorAll<HTMLElement>("[data-quiz-option]")].find((e) => e.textContent?.includes(t.replace(/\*\*/g, "")));
      if (!el) return; // not on screen yet: try again next beat
      el.click(); k++;
    }, 700);
    return () => window.clearInterval(id);
  }, [taps]);
  return <div ref={ref} style={{ height: "100%" }}>{children}</div>;
}

const params = new URLSearchParams(location.search);
const look = params.get("look") === "classic" ? "classic" : "play";
const only = params.get("case");
// every state is the default; ?states=0 shows each case waiting for a tap only
const allStates = params.get("states") !== "0";
// the REAL lesson panel at Suneet's three screens (measured 2026-11-12 in the lesson): the quiz area plus
// the 64px band under it. ?w=&h= sets any other size.
const SCREENS = { big: { label: "1920 × 907", w: 1227, h: 690 + 64 }, mid: { label: "1470 × 695", w: 850, h: 478 + 64 }, laptop: { label: "1194 × 834", w: 814, h: 611 + 64 } } as const;
type Screen = keyof typeof SCREENS;
const asked = params.get("screen");
const screen: Screen = asked === "big" || asked === "laptop" ? asked : "mid";
const W = Number(params.get("w") ?? SCREENS[screen].w), H = Number(params.get("h") ?? SCREENS[screen].h);
// answers are saved per question: a fresh id per page load, so every visit starts from the untouched quiz
const run = Date.now().toString(36);

/** the panel at its REAL size, scaled down AS A WHOLE to fit the window (like a device preview), so text,
 *  tiles and space keep the proportions a child sees; never squeezed narrower with the text left full size */
function useFit() {
  const [fit, setFit] = useState(() => Math.min(1, (window.innerWidth - 48) / W));
  useEffect(() => {
    const on = () => setFit(Math.min(1, (window.innerWidth - 48) / W));
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return fit;
}

function Panel({ c, state, fit }: { c: Case; state: State; fit: number }) {
  const layout = playLayoutFor(c.beat.options ?? [], c.beat.layout as never);
  return (
    <section data-case={c.id} data-state={state} style={{ width: W * fit, display: "flex", flexDirection: "column", gap: 8 }}>
      <header style={{ font: "700 16px system-ui", color: "#334155" }}>
        {allStates ? <>{LABEL[state]} </> : <>{c.id} </>}
        <span style={{ fontWeight: 500, color: "#64748b" }}>· layout {look === "play" ? layout : "classic"}</span>
      </header>
      <div style={{ width: W * fit, height: H * fit }}>
        <div data-box="" style={{ position: "relative", width: W, height: H, transform: fit < 1 ? `scale(${fit})` : undefined, transformOrigin: "top left", background: "var(--lc-stage)", border: "1px solid #e2e8f0", borderRadius: 16, overflow: "hidden" }}>
          <QuizLookContext.Provider value={look}>
            <Driven taps={tapsFor(c, state)}>
              <ConceptBeatsPlayer beats={[c.beat as never]} projectId={`preview-quiz-${c.id}`} taskId={`case-${c.id}-${state}-${run}`} fill className="h-full w-full" />
            </Driven>
          </QuizLookContext.Provider>
        </div>
      </div>
    </section>
  );
}

/** switch screen, format, look and states without typing a URL */
function Toolbar({ fit }: { fit: number }) {
  const go = (k: string, v: string) => { const p = new URLSearchParams(location.search); if (v === "") p.delete(k); else p.set(k, v); p.delete("w"); p.delete("h"); location.search = `?${p}`; };
  const pick: CSSProperties = { font: "700 14px system-ui", color: "#334155", padding: "4px 8px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#ffffff" };
  const label: CSSProperties = { font: "800 14px system-ui", color: "#1e1b4b", display: "inline-flex", alignItems: "center", gap: 6 };
  return (
    <nav style={{ position: "sticky", top: 0, zIndex: 50, background: "#eef0f6", padding: "10px 24px", display: "flex", flexWrap: "wrap", gap: "8px 16px", alignItems: "center", borderBottom: "1px solid #dfe3ee" }}>
      <label style={label}>Screen
        <select style={pick} value={params.get("w") ? "" : screen} onChange={(e) => go("screen", e.target.value)}>
          {(Object.keys(SCREENS) as Screen[]).map((k) => <option key={k} value={k}>{SCREENS[k].label}</option>)}
        </select>
      </label>
      <label style={label}>Format
        <select style={pick} value={only ?? ""} onChange={(e) => go("case", e.target.value)}>
          <option value="">all</option>
          {cases.map((c) => <option key={c.id} value={c.id}>{c.id}</option>)}
        </select>
      </label>
      <label style={label}>States
        <select style={pick} value={allStates ? "" : "0"} onChange={(e) => go("states", e.target.value)}>
          <option value="">every state</option><option value="0">waiting only</option>
        </select>
      </label>
      <label style={label}>Look
        <select style={pick} value={look === "play" ? "" : "classic"} onChange={(e) => go("look", e.target.value)}>
          <option value="">play</option><option value="classic">classic</option>
        </select>
      </label>
      <span style={{ font: "500 14px system-ui", color: "#64748b" }}>quiz panel {W} × {H - 64}{fit < 1 ? `, shown at ${Math.round(fit * 100)}%` : ""}</span>
    </nav>
  );
}

function App() {
  const fit = useFit();
  const shown = only ? cases.filter((c) => c.id === only) : cases;
  return (
    <>
      <Toolbar fit={fit} />
      <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 40 }}>
        {shown.map((c) => (
          <div key={c.id} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 style={{ margin: 0, font: "800 20px system-ui", color: "#1e1b4b" }}>
              {c.id} <span style={{ font: "500 14px system-ui", color: "#64748b" }}>{c.from}</span>
            </h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
              {(allStates ? statesOf(c) : (["idle"] as State[])).map((s) => <Panel key={s} c={c} state={s} fit={fit} />)}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
