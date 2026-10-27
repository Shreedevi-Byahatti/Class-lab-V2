import type { ComponentType, ReactNode } from "react";
import { useStore } from "@/store";
import { composeRecap, labFor, SCIENCE_EXCERPT_V1, readRules, NOT_DONE } from "@/lib/agent/quizMasterLab";
import { BLOCK_PURPLE, SENSE_TEAL, OPEN_GREEN, COVER_RED, INK, SUB } from "./LessonDiagrams";

/**
 * Quiz Master (Grades 6-8, Module 7) — coded figures for M7 L1.
 *
 * Text-heavy figures are HTML (not SVG) so they wrap at every canvas size; every
 * text node sets the ink colour explicitly (the kit's contrast rule — inherited
 * diagram colours turned headings pale elsewhere). No figure repeats the step
 * title. Vocabulary as in AgentDiagrams: purple = your code, teal = the AI.
 *
 * Captured replies are labelled as recordings; constructed teaching examples
 * are labelled as made-up explanations.
 */

const YOU = BLOCK_PURPLE;
const AI = SENSE_TEAL;
const AMBER = "#b45309";

function Card({ children, border = "#e6e3f0", bg = "#fff", style }: { children: ReactNode; border?: string; bg?: string; style?: React.CSSProperties }) {
  return <div style={{ background: bg, border: `1.5px solid ${border}`, borderRadius: 12, padding: "10px 12px", color: INK, ...style }}>{children}</div>;
}

function Code({ children }: { children: ReactNode }) {
  return <code style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 13, color: INK }}>{children}</code>;
}

function Verdict({ kind }: { kind: "Supported" | "Contradicted" | "Not covered" }) {
  const c = kind === "Supported" ? OPEN_GREEN : kind === "Contradicted" ? COVER_RED : AMBER;
  return <span style={{ display: "inline-block", fontSize: 11.5, fontWeight: 800, color: "#fff", background: c, borderRadius: 999, padding: "2px 9px", whiteSpace: "nowrap" }}>{kind}</span>;
}

function Wrap({ children, w = 560 }: { children: ReactNode; w?: number }) {
  // textAlign left: the explainer slide centres its text, and code/claims read
  // badly centred (first build showed the program centred line by line).
  return <div style={{ width: w, maxWidth: "100%", color: INK, display: "flex", flexDirection: "column", gap: 8, textAlign: "left" }}>{children}</div>;
}

/* step 1 · where this is going */
function Journey() {
  const stops = [
    { k: "L1", t: "asks an AI", on: true },
    { k: "L3", t: "writes good prompts" },
    { k: "L4", t: "makes game data" },
    { k: "L5", t: "reads your book" },
    { k: "L7", t: "writes a whole quiz" },
    { k: "L8", t: "asks before posting" },
    { k: "L9", t: "this week's quiz" },
    { k: "M8", t: "becomes a game" },
  ];
  return (
    <Wrap w={600}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 6, textAlign: "center" }}>
        {stops.map((s, i) => (
          <div key={s.k} style={{ flex: 1, textAlign: "center", position: "relative" }}>
            {i < stops.length - 1 && <div style={{ position: "absolute", top: 13, left: "55%", width: "90%", height: 3, background: "#ddd6fe" }} />}
            <div style={{ position: "relative", margin: "0 auto", width: 28, height: 28, borderRadius: 999, background: s.on ? YOU : "#fff", border: `3px solid ${YOU}`, color: s.on ? "#fff" : YOU, fontSize: 10, fontWeight: 900, lineHeight: "22px" }}>{s.k}</div>
            <div style={{ fontSize: 11.5, fontWeight: s.on ? 800 : 600, color: s.on ? INK : SUB, marginTop: 4, lineHeight: 1.2 }}>{s.t}</div>
          </div>
        ))}
      </div>
    </Wrap>
  );
}

/* beat 2① · a request from your code */
function RequestResponse() {
  const box = (label: ReactNode, color: string, sub?: string) => (
    <div style={{ background: color, color: "#fff", borderRadius: 10, padding: "8px 10px", textAlign: "center", minWidth: 96 }}>
      <div style={{ fontWeight: 800, fontSize: 13 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, opacity: 0.9 }}>{sub}</div>}
    </div>
  );
  const arrow = (t: string) => (
    <div style={{ textAlign: "center", color: SUB, fontSize: 11, fontWeight: 700, minWidth: 54 }}>{t}<div style={{ fontSize: 18, lineHeight: 1, color: SUB }}>→</div></div>
  );
  return (
    <Wrap w={600}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
        {box("your program", YOU, "question = …")}
        {arrow("request")}
        {box("AI service", AI, "writes a reply")}
        {arrow("reply")}
        {box(<Code>answer</Code>, YOU, "a variable")}
      </div>
    </Wrap>
  );
}

/* beat 2② · await sends it and waits */
function AwaitSends() {
  return (
    <Wrap w={560}>
      <Card border={OPEN_GREEN}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ color: OPEN_GREEN, fontWeight: 900 }}>✓</span>
          <Code>answer = await ai.ask(question)</Code>
        </div>
        <div style={{ fontSize: 12.5, color: SUB, marginTop: 4 }}>sends the request, waits, keeps the reply</div>
      </Card>
      <Card border={COVER_RED}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ color: COVER_RED, fontWeight: 900 }}>✗</span>
          <Code>answer = ai.ask(question)</Code>
        </div>
        <div style={{ fontSize: 12.5, color: SUB, marginTop: 4 }}>in our programs, the AI function never runs: nothing is asked</div>
      </Card>
    </Wrap>
  );
}

/* beat 2③ · read it top to bottom */
function AnnotatedProgram() {
  const lines = [
    { code: 'question = "Which gas do leaves take in to make food? …"', note: "holds the question" },
    { code: "answer = await ai.ask(question)", note: "sends it and waits" },
    { code: 'print("Quiz Master:", answer)', note: "prints the reply" },
  ];
  return (
    <Wrap w={600}>
      <Card bg="#0f172a" border="#0f172a" style={{ color: "#e2e8f0" }}>
        {lines.map((l, i) => (
          <div key={i} style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
            <span style={{ color: "#94a3b8", fontSize: 12, width: 14 }}>{i + 1}</span>
            <code style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 12.5, color: "#e2e8f0", flex: "1 1 260px" }}>{l.code}</code>
            <span style={{ fontSize: 11.5, color: "#c4b5fd", fontWeight: 700 }}>← {l.note}</span>
          </div>
        ))}
      </Card>
      <Card>
        <div style={{ fontSize: 11, color: SUB, marginBottom: 2 }}>Recorded output · Card 1 · gpt-4o-mini</div>
        <Code>Quiz Master: Leaves take in carbon dioxide gas to make food during the process of photosynthesis.</Code>
      </Card>
    </Wrap>
  );
}

/* beat 6② · finished is not the same as true */
function FinishedNotTrue() {
  return (
    <Wrap w={560}>
      <Card>
        <div style={{ fontSize: 11, color: SUB, marginBottom: 4 }}>Output · an example made up for this explanation</div>
        <Code>Quiz Master: Plants take in oxygen to make their food.</Code>
      </Card>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Card style={{ flex: "1 1 220px" }}><b style={{ color: INK }}>The program finished.</b><div style={{ fontSize: 12.5, color: SUB }}>No error was reported.</div></Card>
        <Card style={{ flex: "1 1 220px" }} border={AMBER}><b style={{ color: INK }}>Is the reply true?</b><div style={{ fontSize: 12.5, color: SUB }}>The program can't tell you. A source can.</div></Card>
      </div>
    </Wrap>
  );
}

/* beat 6③/④ · three verdicts, then the careful cases (Maths worked example) */
type RouteRow = { claim: string; v: "Supported" | "Contradicted" | "Not covered"; why: string };
const MATHS_EXCERPT = [
  "A triangle has three sides and three angles.",
  "The three angles of any triangle add up to 180°.",
  "A triangle with one 90° angle is called a right triangle.",
];
function ThreeRoutes() {
  return <RouteRows rows={[
    { claim: "The angles of a triangle add up to 360°.", v: "Contradicted", why: "Sentence 2 conflicts with it." },
    { claim: "A right triangle has one 90° angle.", v: "Supported", why: "Sentence 3 backs it." },
    { claim: "Triangles make bridges strong.", v: "Not covered", why: "Nothing about bridges. It may be true; this source can't show it." },
  ]} />;
}
function CarefulCases() {
  return <RouteRows rows={[
    { claim: "Together, a triangle's three corners always make 180 degrees.", v: "Supported", why: "Sentence 2 backs it, in different words. No matching phrase needed." },
    { claim: "In a right triangle, the longest side is opposite the 90° angle.", v: "Not covered", why: "Sentence 3 mentions right triangles, but says nothing about their sides." },
  ]} />;
}
function RouteRows({ rows }: { rows: RouteRow[] }) {
  return (
    <Wrap w={560}>
      <Card bg="#f8fafc">
        <div style={{ fontSize: 11, color: SUB, fontWeight: 700, marginBottom: 2 }}>Source (Maths excerpt)</div>
        {MATHS_EXCERPT.map((s, i) => <div key={i} style={{ fontSize: 12.5, color: INK }}><b>{i + 1}</b> {s}</div>)}
      </Card>
      {rows.map((r) => (
        <div key={r.claim} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, alignItems: "center", borderBottom: "1px solid #eef0f5", paddingBottom: 4 }}>
          <div>
            <div style={{ fontSize: 12.5, color: INK }}>“{r.claim}”</div>
            <div style={{ fontSize: 11.5, color: SUB }}>{r.why}</div>
          </div>
          <Verdict kind={r.v} />
        </div>
      ))}
    </Wrap>
  );
}

/* step 4 · two answers on paper */
function PaperExample() {
  const note = (text: string, verdict: string) => (
    <div style={{ flex: "1 1 230px", background: "#fffdf3", border: "1.5px solid #e8dfb8", borderRadius: 10, padding: "10px 12px", transform: "rotate(-0.6deg)" }}>
      <div style={{ fontFamily: "'Comic Sans MS', 'Segoe Print', cursive", fontSize: 15, color: INK }}>{text}</div>
      <div style={{ fontSize: 11.5, color: SUB, marginTop: 6 }}>{verdict}</div>
    </div>
  );
  return (
    <Wrap w={560}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {note("Leaves use the energy of sunlight to make their food.", "Supported: sentences 4 and 7")}
        {note("Leaves make sugar from carbon dioxide and water.", "Supported: sentence 7, in different words")}
      </div>
      <div style={{ fontSize: 12.5, color: INK }}>Sunlight gives the <b>energy</b>; carbon dioxide and water are what the food is <b>made from</b>.</div>
    </Wrap>
  );
}

/* step 4 · the source sheet — the SAME excerpt step 6 checks against, so the
   paper activity never sends the class forward to find it */
function SourceSheet() {
  const x = SCIENCE_EXCERPT_V1;
  return (
    <Wrap w={600}>
      <Card bg="#fffdf6" border="#e7dcc0">
        <div style={{ fontSize: 12, fontWeight: 800, color: INK, marginBottom: 6 }}>{x.title}</div>
        <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 3 }}>
          {x.sentences.map((s, i) => (
            <li key={i} style={{ display: "flex", gap: 8, fontSize: 13, lineHeight: 1.35, color: INK }}>
              <b style={{ width: 18, flexShrink: 0, color: SUB }}>{i + 1}</b>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </Card>
    </Wrap>
  );
}

/* step 9 · what you did today — composed from THIS learner's saved evidence */
function L1Recap({ projectId }: { projectId?: string }) {
  const state = useStore((s) => (projectId ? s.projects[projectId]?.agentLab : undefined));
  const lab = labFor(projectId ?? "agent-l1-full-command");
  if (!lab) return null;
  const r = composeRecap(state, lab);
  const row = (title: string, evidence: string) => (
    <Card style={{ flex: "1 1 150px", minWidth: 0 }}>
      <div style={{ fontWeight: 800, fontSize: 13.5, color: INK }}>{title}</div>
      <div style={{ fontSize: 12.5, color: SUB, marginTop: 4 }}>{evidence}</div>
    </Card>
  );
  return (
    <Wrap w={600}>
      <div style={{ fontSize: 11.5, color: SUB }}>Filled in only from the steps you finished.</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {row("Request from Python", r.firstRun)}
        {row("Repeated request", r.repeat)}
        {row("Source check", r.check)}
      </div>
      <Card bg="#f5f3ff" border="#ddd6fe">
        <div style={{ fontSize: 11, fontWeight: 800, color: "#4c1d95", marginBottom: 2 }}>Tell someone at home</div>
        <div data-testid="qm-parent-line" style={{ fontSize: 13, color: r.parentLine ? INK : SUB }}>
          {r.parentLine || "Nothing to tell yet. This fills in from the steps you finish."}
        </div>
      </Card>
    </Wrap>
  );
}

/* ───────────── M7 L2 · Who Is Quiz Master For? ───────────── */

/** Mrs. Iyer's scripted interview (L2 step 3). One fixed set for the Science
 *  chapter; the surprise is answer 3. Shared by the slides and the figures. */
export const IYER_INTERVIEW = [
  { q: "How many questions do you want?", a: "Eight. Never more: the bell rings." },
  { q: "How hard should they be?", a: "Class 7 level, from this week's chapter only." },
  { q: "How should the quiz start?", a: "With one easy question, or the weak students give up." },
  { q: "What must it never do?", a: "Never put the answers on the sheet the class sees." },
];

/* L2 step 1 · whose hour */
function WhoseHour() {
  const slots = [
    { t: "6 pm", what: "mark Class 7B's homework" },
    { t: "7 pm", what: "dinner" },
    { t: "8 pm", what: "write Friday's quiz", hot: true },
    { t: "9 pm", what: "plan Monday's lesson" },
  ];
  return (
    <Wrap w={560}>
      <div style={{ fontSize: 12, fontWeight: 800, color: SUB }}>Mrs. Iyer's Thursday evening</div>
      {slots.map((s) => (
        <div key={s.t} style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div style={{ width: 52, fontSize: 12.5, fontWeight: 800, color: SUB }}>{s.t}</div>
          <Card border={s.hot ? YOU : "#e6e3f0"} bg={s.hot ? "#f5f3ff" : "#fff"} style={{ flex: 1, padding: "6px 10px" }}>
            <span style={{ fontSize: 13, fontWeight: s.hot ? 800 : 600, color: INK }}>{s.what}</span>
            {s.hot && <span style={{ fontSize: 11.5, color: YOU, fontWeight: 800 }}> · the hour Quiz Master could give back</span>}
          </Card>
        </div>
      ))}
    </Wrap>
  );
}

/* L2 step 2 · guess first (on paper) */
function GuessSheet() {
  return (
    <Wrap w={560}>
      {["How many questions?", "How hard?", "How should it start?"].map((q, i) => (
        <Card key={q} style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span style={{ fontWeight: 900, color: YOU, width: 16 }}>{i + 1}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: INK, flex: "0 0 170px" }}>{q}</span>
          <span style={{ flex: 1, borderBottom: "2px dashed #c4b5fd", height: 18 }} aria-label="your guess, on paper" />
        </Card>
      ))}
      <div style={{ fontSize: 12, color: SUB }}>Your guesses stay on paper. You check them after the interview.</div>
    </Wrap>
  );
}

/* L2 step 3 · guess vs answer (shown after all four answers) */
function GuessVsAnswer() {
  return (
    <Wrap w={600}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 11.5, fontWeight: 800, color: SUB }}>
        <div>Your paper guess</div><div>Mrs. Iyer said</div>
      </div>
      {IYER_INTERVIEW.slice(0, 3).map((x) => (
        <div key={x.q} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <Card border="#c4b5fd" style={{ borderStyle: "dashed", fontSize: 12, color: SUB }}>{x.q}<br />Read it off your paper.</Card>
          <Card border={AI} style={{ fontSize: 12.5, color: INK }}>{x.a}</Card>
        </div>
      ))}
    </Wrap>
  );
}

/* L2 step 4 · an answer becomes a rule becomes a key */
function AnswersToRules() {
  const rows = [
    { a: "Eight. Never more.", key: '"size": 8' },
    { a: "Class 7 level.", key: '"level": "Class 7"' },
    { a: "Start with one easy question.", key: '"first_question": "easy"' },
  ];
  return (
    <Wrap w={600}>
      {rows.map((r) => (
        <div key={r.key} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Card border={AI} style={{ flex: "1 1 180px", fontSize: 12.5 }}>{r.a}</Card>
          <span style={{ color: SUB, fontSize: 18 }}>→</span>
          <Card border={YOU} style={{ flex: "1 1 180px" }}><Code>{r.key}</Code></Card>
        </div>
      ))}
      <div style={{ fontSize: 12, color: SUB }}>Left: what she said. Right: the line your code saves in <Code>quiz_master.json</Code>.</div>
    </Wrap>
  );
}

/* L2 step 5 · does alone vs won't do */
function DoVsWont() {
  const col = (title: string, color: string, items: string[]) => (
    <Card border={color} style={{ flex: "1 1 220px" }}>
      <div style={{ fontWeight: 800, fontSize: 13, color }}>{title}</div>
      {items.map((x) => <div key={x} style={{ fontSize: 12.5, color: INK, marginTop: 4 }}>· {x}</div>)}
    </Card>
  );
  return (
    <Wrap w={600}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {col("Quiz Master does", OPEN_GREEN, ["reads the chapter", "writes the questions", "checks its own work"])}
        {col("Quiz Master won't do", COVER_RED, ["two things you pick", "each with a reason a teacher would accept"])}
      </div>
    </Wrap>
  );
}

/* L2 step 5 · the shape of wont_do */
function WontDoShape() {
  const lines = [
    "wont_do = {",
    '    "post on its own": "Mrs. Iyer checks every quiz first.",',
    '    "...": "...",',
    "}",
    'rules["wont_do"] = wont_do',
  ];
  return (
    <Wrap w={560}>
      <Card bg="#0f172a" border="#0f172a">
        {lines.map((l, i) => <div key={i}><code style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 12.5, color: "#e2e8f0", whiteSpace: "pre" }}>{l}</code></div>)}
      </Card>
      <div style={{ fontSize: 12, color: SUB }}>Key: what it won't do. Value: why. Put the last line before the save.</div>
    </Wrap>
  );
}

/* L2 step 7 · their rules card, from the file their code saved */
function L2Recap({ projectId }: { projectId?: string }) {
  const rules = useStore((s) => (projectId ? s.projects[projectId]?.agentLab?.rules : undefined));
  const parsed = readRules(rules?.text);
  const wont = parsed && typeof parsed.wont_do === "object" && parsed.wont_do ? Object.entries(parsed.wont_do as Record<string, unknown>) : [];
  const shown = parsed ? Object.entries(parsed).filter(([k]) => k !== "wont_do") : [];
  return (
    <Wrap w={600}>
      <div style={{ fontSize: 11.5, color: SUB }}>Read from the <Code>quiz_master.json</Code> your code saved.</div>
      <Card border={YOU}>
        <div style={{ fontWeight: 800, fontSize: 13.5, color: INK, marginBottom: 4 }}>Quiz Master's rules</div>
        {!parsed && <div data-testid="qm-l2-recap-empty" style={{ fontSize: 12.5, color: SUB }}>{NOT_DONE} Save your rules in step 4.</div>}
        {shown.map(([k, v]) => (
          <div key={k} style={{ fontSize: 12.5, color: INK }}><Code>{k}</Code>: {typeof v === "string" ? v : JSON.stringify(v)}</div>
        ))}
      </Card>
      <Card border={COVER_RED}>
        <div style={{ fontWeight: 800, fontSize: 13.5, color: INK, marginBottom: 4 }}>It won't</div>
        {wont.length ? wont.map(([k, v]) => (
          <div key={k} style={{ fontSize: 12.5, color: INK }}>{k}: <span style={{ color: SUB }}>{String(v)}</span></div>
        )) : <div style={{ fontSize: 12.5, color: SUB }}>{NOT_DONE} Add them in step 5.</div>}
      </Card>
    </Wrap>
  );
}

export const QUIZ_MASTER_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "qm-journey": Journey,
  "qm-request-response": RequestResponse,
  "qm-await-sends": AwaitSends,
  "qm-annotated-first-program": AnnotatedProgram,
  "qm-finished-not-true": FinishedNotTrue,
  "qm-three-routes": ThreeRoutes,
  "qm-careful-cases": CarefulCases,
  "qm-paper-example": PaperExample,
  "qm-source-sheet": SourceSheet,
  "qm-l1-recap": L1Recap,
  "qm-whose-hour": WhoseHour,
  "qm-guess-sheet": GuessSheet,
  "qm-guess-vs-answer": GuessVsAnswer,
  "qm-answers-to-rules": AnswersToRules,
  "qm-do-vs-wont": DoVsWont,
  "qm-wont-do-shape": WontDoShape,
  "qm-l2-recap": L2Recap,
};
