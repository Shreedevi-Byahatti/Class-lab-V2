/**
 * Local showcase of the play template library (components/templates): every template in every state it
 * has, each played by script inside the REAL lesson player (ConceptBeatsPlayer, the play look) with its
 * real feedback strip and band, on the real lesson panel, with the step title row above it. No auth, no DB.
 *
 *   /preview-templates.html                    every case, every state, the 1470x695 panel
 *   ?screen=big|mid|laptop · ?case=match · ?states=0 (waiting only)    (toolbar)
 * A panel wider than the window is scaled down AS A WHOLE, so what you see keeps a child's proportions.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import { QuizLookContext } from "@/components/concepts/quizLook";
import { ActivityTitleContext, type ActivityHeading } from "@/components/concepts/ActivityFrame";
import { ChoiceTiles, MatchLinks, RevealTiles, RoundChoice, TemplateDemoContext, type TemplateOption } from "@/components/templates";
import { ExampleInk, GroupLabel, PlayTile } from "@/components/concepts/PlayBoard";
import { practicePictureAI } from "@/lib/doodle/m8l3Activities";

const D = (ref: string, name?: string): TemplateOption["contents"] => [{ type: "drawing", ref, alt: name ?? "a drawing" }, ...(name ? [{ type: "text" as const, value: name }] : [])];
const C1 = "doodle-l1-teacher/l1teach-circle-1", C3 = "doodle-l1-teacher/l1teach-circle-3", T1 = "doodle-l1-teacher/l1teach-triangle-1", T3 = "doodle-l1-teacher/l1teach-triangle-3";
const TC = "doodle-l1-tray/l1tray-circle-1", TT = "doodle-l1-tray/l1tray-triangle-1", OV = "doodle-l1-tray/l1tray-oval-1";
const NC = "doodle-l1-name-check/l1n-namer-circle", NT = "doodle-l1-name-check/l1n-namer-triangle", GT = "doodle-l1-name-check/l1n-guest-triangle";

/** the picture AI's examples, as the sort board shows them beside the drawing (same size: compare by eye) */
function Examples() {
  const ai = practicePictureAI();
  return (
    <div className="flex flex-col items-center" style={{ gap: 14 }}>
      <GroupLabel>Its examples</GroupLabel>
      <div className="flex" style={{ gap: 12 }}>{ai.examples.map((e) => <PlayTile key={e.id} name={e.name === "circle" ? "Circle" : "Triangle"}><ExampleInk e={e} size={56} /></PlayTile>)}</div>
    </div>
  );
}

type Tap = string;                       // a data-testid to tap, or "check" for the band's Check
type Case = { id: string; template: string; from: string; render: (onDone: () => void) => ReactNode; states: Record<string, Tap[]> };
const CASES: Case[] = [
  { id: "choice-single", template: "ChoiceTiles · single", from: "Adhyayan mcq-tiles · Figma Single Choice - image",
    render: (onDone) => <ChoiceTiles task="Find the triangle" instruction="Which one is a triangle? Tap it." onDone={onDone}
      options={[{ id: "a", contents: D(C1, "A"), feedback: "That one is round." }, { id: "b", contents: D(T1, "B"), isCorrect: true, feedback: "Yes! Three straight sides." }, { id: "c", contents: D(OV, "C"), feedback: "That one has no corners." }]} />,
    states: { "waiting": [], "wrong, one try left": ["tpl-opt-a"], "tries used, answer shown": ["tpl-opt-a", "tpl-opt-c"], "right": ["tpl-opt-b"] } },
  { id: "choice-confirm", template: "ChoiceTiles · Check mode", from: "Adhyayan mcq-tiles + Submit · the band's Check",
    render: (onDone) => <ChoiceTiles task="Is it fair?" instruction="Which drawing makes a fair test? Tap one, then Check." check="confirm" onDone={onDone}
      options={[{ id: "seen", contents: D(C3, "Seen before"), feedback: "It has seen that one." }, { id: "new", contents: D(GT, "Brand new"), isCorrect: true, feedback: "Yes! A new drawing is a fair test." }]} />,
    states: { "waiting": [], "selected": ["tpl-opt-new"], "checked: right": ["tpl-opt-new", "check"], "checked: wrong (answer shown)": ["tpl-opt-seen", "check"] } },
  { id: "choice-multi", template: "ChoiceTiles · pick all", from: "Adhyayan mcq-tiles multiSelect + selectUntilCorrect · Figma Multiple Choice - image",
    render: (onDone) => <ChoiceTiles task="Find every circle" instruction="Tap every circle, then Check." multi onDone={onDone}
      options={[{ id: "1", contents: D(C1, "1"), isCorrect: true }, { id: "2", contents: D(T1, "2"), feedback: "2 has corners." }, { id: "3", contents: D(TC, "3"), isCorrect: true }, { id: "4", contents: D(TT, "4") }, { id: "5", contents: D(NC, "5"), isCorrect: true }, { id: "6", contents: D(NT, "6") }]} />,
    states: { "waiting": [], "two picked": ["tpl-opt-1", "tpl-opt-3"], "checked: one wrong, keep looking": ["tpl-opt-1", "tpl-opt-2", "check"], "all found": ["tpl-opt-1", "tpl-opt-3", "tpl-opt-5", "check"] } },
  { id: "choice-words", template: "ChoiceTiles · words", from: "Adhyayan mcq-tiles, text options",
    render: (onDone) => <ChoiceTiles task="Could it say it?" instruction="It only knows Circle and Triangle. Which could it say? Tap them, then Check." multi onDone={onDone}
      options={[{ id: "circle", contents: [{ type: "text", value: "Circle" }], isCorrect: true }, { id: "star", contents: [{ type: "text", value: "Star" }], feedback: "It never saw a star." }, { id: "triangle", contents: [{ type: "text", value: "Triangle" }], isCorrect: true }, { id: "dog", contents: [{ type: "text", value: "Dog" }], feedback: "It never saw a dog." }]} />,
    states: { "waiting": [], "picked": ["tpl-opt-circle", "tpl-opt-star"], "checked: one wrong": ["tpl-opt-circle", "tpl-opt-star", "check"], "all found": ["tpl-opt-circle", "tpl-opt-triangle", "check"] } },
  { id: "match", template: "MatchLinks", from: "Adhyayan linking · Figma Match the following (tap, not mouse-drag)",
    render: (onDone) => <MatchLinks task="Name each drawing" instruction="Tap a drawing, then tap its name." onDone={onDone} doneText="Every drawing has its name."
      left={[{ id: "x", contents: D(C1) }, { id: "y", contents: D(T1) }, { id: "z", contents: D(TC) }]}
      right={[{ id: "tri", contents: [{ type: "text", value: "Triangle" }] }, { id: "cir", contents: [{ type: "text", value: "Circle" }] }, { id: "cir2", contents: [{ type: "text", value: "Circle" }] }]}
      pairs={{ x: "cir", y: "tri", z: "cir2" }} wrongText={{ x: "Look again. It is round." }} />,
    states: { "waiting": [], "one held": ["tpl-left-x"], "wrong pair": ["tpl-left-x", "tpl-right-tri"], "one joined": ["tpl-left-y", "tpl-right-tri"], "all joined": ["tpl-left-x", "tpl-right-cir", "tpl-left-y", "tpl-right-tri", "tpl-left-z", "tpl-right-cir2"] } },
  { id: "reveal", template: "RevealTiles", from: "Adhyayan hover / card-flip · Figma Hovering on Image (tap, not hover)",
    render: (onDone) => <RevealTiles task="What does it say?" instruction="Tap each drawing. What does the picture AI say?" doneText="It got three right and one wrong." onDone={onDone}
      items={[{ id: "1", front: D(C1, "a circle"), back: "Circle", mark: "right" }, { id: "2", front: D(T1, "a triangle"), back: "Triangle", mark: "right" }, { id: "3", front: D(OV, "an oval"), back: "Triangle", mark: "wrong" }, { id: "4", front: D(TC, "a circle"), back: "Circle", mark: "right" }]} />,
    states: { "waiting": [], "one open": ["tpl-reveal-1"], "three open": ["tpl-reveal-1", "tpl-reveal-2", "tpl-reveal-3"], "all open": ["tpl-reveal-1", "tpl-reveal-2", "tpl-reveal-3", "tpl-reveal-4"] } },
  { id: "rounds", template: "RoundChoice", from: "Adhyayan pick-items rounds + bucketing's boxes (no drag)",
    render: (onDone) => <RoundChoice task="Taught with, or new to try?" subjectLabel="Is it one of these?" aside={<Examples />} onDone={onDone}
      doneText="Only a new drawing makes a fair test." doneInstruction="A fair test is a new drawing."
      boxes={[{ id: "taught", icon: "📚", label: "Taught with" }, { id: "new", icon: "🆕", label: "New to try" }]}
      rounds={[
        { id: "a", prompt: "Is drawing A one of its examples? Tap a box.", subject: D("doodle-l1-teacher/l1teach-circle-3"), name: "Drawing A", answer: "taught", right: "Yes! One of its examples.", wrong: "Look again. Find it in its examples." },
        { id: "b", prompt: "Is drawing B one of its examples? Tap a box.", subject: D(GT), name: "Drawing B", answer: "new", right: "Yes! A new drawing to try.", wrong: "Is the very same drawing there? No." },
        { id: "c", prompt: "Is drawing C one of its examples? Tap a box.", subject: D(NC), name: "Drawing C", answer: "new" },
      ]} />,
    states: { "waiting": [], "wrong box": ["tpl-box-new"], "one sorted": ["tpl-box-taught"], "all sorted": ["tpl-box-taught", "tpl-box-new", "tpl-box-new"] } },
];

/** plays the taps on its own panel once it is on screen, a beat apart (Check = the band's button) */
function Driven({ taps, children }: { taps: Tap[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let k = 0;
    const id = window.setInterval(() => {
      const root = ref.current;
      if (!root || k >= taps.length) { window.clearInterval(id); return; }
      const t = taps[k];
      const el = root.querySelector<HTMLElement>(t === "check" ? "[data-quiz-check]" : `[data-testid="${t}"]`);
      if (!el || (el as HTMLButtonElement).disabled) return; // not ready yet: next beat
      el.click(); k++;
    }, 650);
    return () => window.clearInterval(id);
  }, [taps]);
  return <div ref={ref} style={{ height: "100%" }}>{children}</div>;
}

const params = new URLSearchParams(location.search);
const only = params.get("case");
const allStates = params.get("states") !== "0";
const SCREENS = { big: { label: "1920 × 907", w: 1227, h: 690 + 64 }, mid: { label: "1470 × 695", w: 850, h: 478 + 64 }, laptop: { label: "1194 × 834", w: 1097, h: 617 + 64 } } as const;
type Screen = keyof typeof SCREENS;
const asked = params.get("screen");
const screen: Screen = asked === "big" || asked === "laptop" ? asked : "mid";
const W = Number(params.get("w") ?? SCREENS[screen].w), BODY = Number(params.get("h") ?? SCREENS[screen].h);
// answers are saved per question: a fresh id per page load, so every visit starts untouched (never per
// render: the title row re-renders the panel)
const RUN = Date.now().toString(36);
const HEAD = 48; // the step title row above the board, as LabConcepts draws it
const H = BODY + HEAD;

function useFit() {
  const [fit, setFit] = useState(() => Math.min(1, (window.innerWidth - 48) / W));
  useEffect(() => { const on = () => setFit(Math.min(1, (window.innerWidth - 48) / W)); window.addEventListener("resize", on); return () => window.removeEventListener("resize", on); }, []);
  return fit;
}

function Panel({ c, state, fit }: { c: Case; state: string; fit: number }) {
  const [heading, setHeading] = useState<ActivityHeading | null>(null);
  return (
    <section data-case={c.id} data-state={state} style={{ width: W * fit, display: "flex", flexDirection: "column", gap: 8 }}>
      <header style={{ font: "700 16px system-ui", color: "#334155" }}>{state}</header>
      <div style={{ width: W * fit, height: H * fit }}>
        <div data-box="" style={{ position: "relative", width: W, height: H, transform: fit < 1 ? `scale(${fit})` : undefined, transformOrigin: "top left", background: "var(--lc-stage)", border: "1px solid #e2e8f0", borderRadius: 16, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          {/* the step title row, the way LabConceptsPanel draws it: the task, then the part pill */}
          <div style={{ height: HEAD, flex: "none", display: "flex", alignItems: "center", gap: 10, padding: "0 20px", borderBottom: "1px solid var(--lc-hairline)", background: "#fff" }}>
            <h2 style={{ margin: 0, font: "800 20px system-ui", color: "#7c3aed" }}>{heading?.title ?? c.template}</h2>
            {heading && heading.of > 1 ? <span style={{ padding: "3px 10px", fontSize: 14, fontWeight: 800, color: "#334155", background: "#f1f5f9", border: "1.5px solid #cbd5e1", borderRadius: 999 }}>{heading.step} of {heading.of}</span> : null}
          </div>
          <div style={{ position: "relative", flex: 1 }}>
            <QuizLookContext.Provider value="play">
              <ActivityTitleContext.Provider value={setHeading}>
                <TemplateDemoContext.Provider value={c.render}>
                  <Driven taps={c.states[state] ?? []}>
                    <ConceptBeatsPlayer // activityLayout, like every real board: the player then never scales the board (its fit box
                    // did, x1.6 on the big panel, 2026-11-12)
                    beats={[{ interaction: "play-template-demo", activityLayout: true } as never]} projectId={`preview-tpl-${c.id}-${state}`} taskId={`t-${c.id}-${RUN}`} fill className="h-full w-full" />
                  </Driven>
                </TemplateDemoContext.Provider>
              </ActivityTitleContext.Provider>
            </QuizLookContext.Provider>
          </div>
        </div>
      </div>
    </section>
  );
}

function Toolbar({ fit }: { fit: number }) {
  const go = (k: string, v: string) => { const p = new URLSearchParams(location.search); if (v === "") p.delete(k); else p.set(k, v); p.delete("w"); p.delete("h"); location.search = `?${p}`; };
  const pick: CSSProperties = { font: "700 14px system-ui", color: "#334155", padding: "4px 8px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#ffffff" };
  const label: CSSProperties = { font: "800 14px system-ui", color: "#1e1b4b", display: "inline-flex", alignItems: "center", gap: 6 };
  return (
    <nav style={{ position: "sticky", top: 0, zIndex: 50, background: "#eef0f6", padding: "10px 24px", display: "flex", flexWrap: "wrap", gap: "8px 16px", alignItems: "center", borderBottom: "1px solid #dfe3ee" }}>
      <label style={label}>Screen<select style={pick} value={params.get("w") ? "" : screen} onChange={(e) => go("screen", e.target.value)}>{(Object.keys(SCREENS) as Screen[]).map((k) => <option key={k} value={k}>{SCREENS[k].label}</option>)}</select></label>
      <label style={label}>Template<select style={pick} value={only ?? ""} onChange={(e) => go("case", e.target.value)}><option value="">all</option>{CASES.map((c) => <option key={c.id} value={c.id}>{c.template}</option>)}</select></label>
      <label style={label}>States<select style={pick} value={allStates ? "" : "0"} onChange={(e) => go("states", e.target.value)}><option value="">every state</option><option value="0">waiting only</option></select></label>
      <span style={{ font: "500 14px system-ui", color: "#64748b" }}>lesson panel {W} × {BODY - 64}{fit < 1 ? `, shown at ${Math.round(fit * 100)}%` : ""}</span>
    </nav>
  );
}

function App() {
  const fit = useFit();
  const shown = only ? CASES.filter((c) => c.id === only) : CASES;
  return (
    <>
      <Toolbar fit={fit} />
      <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 40 }}>
        {shown.map((c) => (
          <div key={c.id} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 style={{ margin: 0, font: "800 20px system-ui", color: "#1e1b4b" }}>{c.template} <span style={{ font: "500 14px system-ui", color: "#64748b" }}>{c.from}</span></h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
              {(allStates ? Object.keys(c.states) : ["waiting"]).map((s) => <Panel key={s} c={c} state={s} fit={fit} />)}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
