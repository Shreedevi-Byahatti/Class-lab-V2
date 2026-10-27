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
/* ── step 9 · the end-step pattern of the live lessons (Teach the Machine):
 *  ① a painted moment, ② "🎉 what you made" (this figure), ③ "➡️ next time".
 *  Light, centred pieces with a label under each, a "saved" pill and a green
 *  tick line. Built ONLY from finished steps (§7.1): a missing piece says
 *  "Not done yet" with a way back. */
const QmPill = ({ text, color }: { text: string; color: string }) => (
  <span style={{ background: color, color: "#fff", fontSize: 10.5, fontWeight: 800, letterSpacing: 0.2, padding: "4px 11px", borderRadius: 999, whiteSpace: "nowrap" }}>{text}</span>
);
const QmUnder = ({ label, children, after }: { label: string; children: ReactNode; after?: ReactNode }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
    {children}
    <span style={{ fontSize: 11, fontWeight: 600, color: SUB, textAlign: "center", maxWidth: 190, lineHeight: 1.3 }}>{label}</span>
    {after}
  </div>
);
const QmArrow = () => (
  <svg viewBox="0 0 38 16" width={38} height={16} aria-hidden>
    <path d="M 2 8 H 27" stroke={BLOCK_PURPLE} strokeWidth={2.6} strokeLinecap="round" />
    <path d="M 25 3.5 L 33 8 L 25 12.5 z" fill={BLOCK_PURPLE} />
  </svg>
);
/** A quiz card: the question the child chose, or an empty dashed card. */
const QuizCard = ({ text, w = 210 }: { text?: string; w?: number }) => (
  <div style={{ width: w, minHeight: 74, background: text ? "#fff" : "#faf9fe", border: text ? `2px solid ${BLOCK_PURPLE}` : `1.8px dashed ${BLOCK_PURPLE}`, borderRadius: 12, padding: "8px 10px", textAlign: "left" }}>
    <div style={{ fontSize: 10.5, fontWeight: 800, color: BLOCK_PURPLE, marginBottom: 3 }}>card 1</div>
    {text
      ? <div style={{ fontSize: 12.5, fontWeight: 700, color: INK, lineHeight: 1.35, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{text}</div>
      : <><div style={{ height: 2, background: "#e4e0f0", margin: "8px 0" }} /><div style={{ height: 2, background: "#e4e0f0", width: "60%" }} /></>}
  </div>
);

function MadeL1({ projectId }: { projectId?: string }) {
  const state = useStore((s) => (projectId ? s.projects[projectId]?.agentLab : undefined));
  const completed = useStore((s) => (projectId ? s.projects[projectId]?.completedTaskIds : undefined));
  const lab = labFor(projectId ?? "agent-l1-full-command");
  if (!lab) return null;
  const r = composeRecap(state, lab, completed ?? []);
  const caught = r.caught !== NOT_DONE;
  const back = (taskId: string) => projectId && (
    <button type="button" data-testid={`qm-recap-back-${taskId}`} onClick={() => useStore.getState().setCurrentTask(projectId, taskId)}
      style={{ fontSize: 11.5, fontWeight: 700, color: BLOCK_PURPLE, border: "1px solid #ddd6fe", background: "#fff", borderRadius: 999, padding: "2px 10px" }}>
      Not done yet · go back
    </button>
  );
  return (
    <div aria-label="What you made today" style={{ width: 500, maxWidth: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "8px 0" }}>
      {(r.card1 || caught) && <QmPill text="saved for Quiz Master" color={OPEN_GREEN} />}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "flex-start", gap: 18 }}>
        <QmUnder label="Quiz Master's first question" after={!r.card1 && back(lab.ids.repeat)}>
          <div data-testid="qm-recap-card1"><QuizCard text={r.card1?.text} /></div>
        </QmUnder>
        <QmUnder label="your Mistake Log" after={!caught && back(lab.ids.check)}>
          <div data-testid="qm-made-log" style={{ width: 130, minHeight: 74, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, background: caught ? "#fff" : "#faf9fe", border: caught ? `2px solid ${COVER_RED}` : `1.8px dashed ${COVER_RED}`, borderRadius: 12, padding: 8 }}>
            <span style={{ fontSize: 24, lineHeight: 1 }}>📓</span>
            <span style={{ fontSize: 12, fontWeight: 800, color: caught ? INK : SUB }}>{caught ? "1 mistake caught" : "empty"}</span>
          </div>
        </QmUnder>
      </div>
      {r.card1 && caught && (
        <span style={{ display: "flex", alignItems: "center", gap: 8, background: "#f2fbf4", border: `2px solid ${OPEN_GREEN}`, borderRadius: 10, padding: "7px 14px" }}>
          <span style={{ color: OPEN_GREEN, fontWeight: 900 }}>✓</span>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: INK }}>your code asked an AI, and you checked it</span>
        </span>
      )}
    </div>
  );
}

/** ③ "➡️ next time": what you have today, then what is coming. */
function NextL1() {
  return (
    <div style={{ width: 500, maxWidth: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "8px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <QmPill text="today" color={SUB} />
        <span style={{ width: 120 }} />
        <QmPill text="next time" color={BLOCK_PURPLE} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <QmUnder label="your card 1"><QuizCard w={150} text="?" /></QmUnder>
        <QmArrow />
        <QmUnder label="what Ms. Carter's Friday quiz needs">
          <div style={{ width: 150, minHeight: 74, background: "#fdf6ec", border: "2px solid #e7dcc0", borderRadius: 12, padding: "8px 10px" }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: "#92400e", marginBottom: 6 }}>Friday's quiz</div>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 5 }}>
                <span style={{ width: 10, height: 10, border: "1.5px solid #b8a37a", borderRadius: 2 }} />
                <span style={{ height: 2, flex: 1, background: "#e7dcc0" }} />
              </div>
            ))}
          </div>
        </QmUnder>
      </div>
    </div>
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

/* ---------- M7 L1 rebuild ("Ask It Anything") figures ---------- */

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

function Tiny({ children, color = SUB, bold = false }: { children: ReactNode; color?: string; bold?: boolean }) {
  return <div style={{ fontSize: 12, fontWeight: bold ? 800 : 600, color, lineHeight: 1.25 }}>{children}</div>;
}

/** A blank question card: a label, two empty lines and a "?" mark. */
function BlankCard({ label, color }: { label: string; color: string }) {
  return (
    <div style={{ flex: "1 1 0", minWidth: 0, background: "#fffdf6", border: `2px solid ${color}`, borderRadius: 12, padding: "10px 14px 14px", position: "relative", minHeight: 96 }}>
      <div style={{ fontSize: 13, fontWeight: 800, color, marginBottom: 14 }}>{label}</div>
      <div style={{ height: 2, background: "#d9d4c0", marginBottom: 16, width: "82%" }} />
      <div style={{ height: 2, background: "#d9d4c0", width: "64%" }} />
      <div style={{ position: "absolute", right: 14, bottom: 6, fontSize: 30, fontWeight: 900, color, lineHeight: 1 }}>?</div>
    </div>
  );
}

/* step 1 · where this is going */
function L1Map() {
  const stops: { k: string; t: string; on?: boolean; badge?: string }[] = [
    { k: "L1", t: "talks to an AI", on: true },
    { k: "L2", t: "learns the rules" },
    { k: "L3", t: "game-ready" },
    { k: "L4", t: "sharper asking" },
    { k: "L5", t: "reads your book" },
    { k: "L6", t: "copes with surprises" },
    { k: "L7", t: "a whole quiz" },
    { k: "L8", t: "safe rules" },
    { k: "L9", t: "this week's quiz" },
    { k: "L10", t: "hand it over", badge: "portfolio" },
  ];
  const row = (items: typeof stops) => (
    <div style={{ display: "flex", alignItems: "flex-start" }}>
      {items.map((s, i) => (
        <div key={s.k} style={{ flex: 1, textAlign: "center", position: "relative" }}>
          {i < items.length - 1 && <div style={{ position: "absolute", top: 15, left: "56%", width: "88%", height: 3, background: "#ddd6fe" }} />}
          <div style={{ position: "relative", margin: "0 auto", width: 32, height: 32, borderRadius: 999, background: s.on ? YOU : "#fff", border: `3px solid ${YOU}`, boxShadow: s.on ? "0 0 0 4px #ede9fe" : "none", color: s.on ? "#fff" : YOU, fontSize: 11, fontWeight: 900, lineHeight: "26px" }}>{s.k}</div>
          <div style={{ fontSize: 11.5, fontWeight: s.on ? 800 : 600, color: s.on ? INK : SUB, marginTop: 5, lineHeight: 1.2, padding: "0 2px" }}>{s.t}</div>
          {s.on && <div style={{ fontSize: 10.5, fontWeight: 800, color: YOU, marginTop: 2 }}>today</div>}
          {s.badge && <span style={{ display: "inline-block", marginTop: 3, fontSize: 10.5, fontWeight: 800, color: "#fff", background: AMBER, borderRadius: 999, padding: "1px 8px" }}>{s.badge}</span>}
        </div>
      ))}
    </div>
  );
  return (
    <Wrap w={600}>
      <Card bg="#f0fdf4" border={OPEN_GREEN} style={{ textAlign: "center" }}>
        <div style={{ fontSize: 11.5, fontWeight: 800, color: SUB, textTransform: "uppercase", letterSpacing: 0.6 }}>Life Science</div>
        <div style={{ fontSize: 20, fontWeight: 900, color: INK }}>How plants make food</div>
      </Card>
      <Card style={{ display: "flex", flexDirection: "column", gap: 14, padding: "14px 10px" }}>
        {row(stops.slice(0, 5))}
        {row(stops.slice(5))}
      </Card>
    </Wrap>
  );
}

/* step 2① · two blank cards */
function TwoCards() {
  return (
    <Wrap w={560}>
      <div style={{ display: "flex", gap: 14 }}>
        <BlankCard label="you" color={YOU} />
        <BlankCard label="your teacher" color={AI} />
      </div>
    </Wrap>
  );
}

/* step 2② · same question? */
function SameQuestion() {
  return (
    <Wrap w={560}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <BlankCard label="you" color={YOU} />
        <div style={{ textAlign: "center", flexShrink: 0, width: 86 }}>
          <div style={{ margin: "0 auto", width: 46, height: 46, borderRadius: 999, background: "#fff", border: `3px solid ${AMBER}`, color: AMBER, fontSize: 26, fontWeight: 900, lineHeight: "40px" }}>=</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: INK, marginTop: 4 }}>same question?</div>
        </div>
        <BlankCard label="your teacher" color={AI} />
      </div>
    </Wrap>
  );
}

/* step 2③ · the guess sheet */
function GuessBox() {
  const tick = (t: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ display: "inline-block", width: 22, height: 22, border: `2px solid ${INK}`, borderRadius: 4, background: "#fff" }} />
      <span style={{ fontSize: 15, fontWeight: 700, color: INK }}>{t}</span>
    </div>
  );
  return (
    <Wrap w={460}>
      <div style={{ background: "#fffdf3", border: "1.5px solid #e8dfb8", borderRadius: 10, padding: "16px 18px", transform: "rotate(-0.5deg)" }}>
        <div style={{ fontFamily: "'Comic Sans MS', 'Segoe Print', cursive", fontSize: 17, color: INK, marginBottom: 14 }}>Will the AI write the same question 3 times?</div>
        <div style={{ display: "flex", gap: 34 }}>{tick("same")}{tick("different")}</div>
      </div>
    </Wrap>
  );
}

/* step 3① · prompt flow */
function PromptFlow() {
  // One row at every slide width (it wrapped at 1024: the reply arrow pointed at
  // nothing), so the pieces shrink rather than wrap.
  const box = (label: ReactNode, color: string, sub?: string) => (
    <div style={{ background: color, color: "#fff", borderRadius: 10, padding: "8px 8px", textAlign: "center", flex: "0 1 auto", minWidth: 0 }}>
      <div style={{ fontWeight: 800, fontSize: 13, color: "#fff" }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: "#fff", opacity: 0.92 }}>{sub}</div>}
    </div>
  );
  const arrow = (t?: string) => (
    <div style={{ textAlign: "center", color: SUB, fontSize: 11, fontWeight: 700, flex: "0 0 auto", minWidth: 26 }}>{t ?? " "}<div style={{ fontSize: 18, lineHeight: 1, color: SUB }}>→</div></div>
  );
  return (
    <Wrap w={600}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 2, flexWrap: "nowrap" }}>
        {box("your program", YOU)}
        {arrow()}
        <div style={{ background: "#fff", border: `2px solid ${YOU}`, borderRadius: 14, padding: "6px 8px", flex: "0 1 140px", minWidth: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: YOU }}>prompt</div>
          <div style={{ fontSize: 12.5, color: INK }}>“What do roots do?”</div>
        </div>
        {arrow()}
        {box("the AI", AI)}
        {arrow("reply")}
        {box(<span style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", color: "#fff" }}>answer</span>, YOU, "a variable")}
      </div>
    </Wrap>
  );
}

/* step 3② · await */
function AwaitArrows() {
  const tag = (t: string, color: string) => (
    <div style={{ flex: 1, textAlign: "center" }}>
      <div style={{ fontSize: 18, lineHeight: 1, color }}>↑</div>
      <div style={{ fontSize: 12.5, fontWeight: 800, color }}>{t}</div>
    </div>
  );
  return (
    <Wrap w={560}>
      <Card style={{ padding: "14px 14px 10px" }}>
        <div style={{ textAlign: "center", marginBottom: 6 }}>
          <code style={{ fontFamily: MONO, fontSize: 17, color: INK }}>answer = await ai.ask(prompt)</code>
        </div>
        {/* Numbered in the order it happens (the line reads right to left). */}
        <div style={{ display: "flex" }}>
          {tag("3 · keeps the reply", YOU)}
          {tag("2 · waits", AMBER)}
          {tag("1 · sends", AI)}
        </div>
      </Card>
      <Card bg="#fffbeb" border={AMBER}>
        <div style={{ fontSize: 13, fontWeight: 700, color: INK }}>No await? Then step 1 never happens.</div>
      </Card>
    </Wrap>
  );
}

/* step 4 · three unknowns */
function ThreeUnknowns() {
  return (
    <Wrap w={560}>
      <Card border={YOU} style={{ textAlign: "center" }}>
        <Tiny color={YOU} bold>same prompt</Tiny>
        <div style={{ fontSize: 13, color: INK, marginTop: 2 }}>sent 3 times</div>
      </Card>
      <div style={{ textAlign: "center", fontSize: 18, color: SUB, lineHeight: 1 }}>↓ ↓ ↓</div>
      <div style={{ display: "flex", gap: 10 }}>
        {["1:", "2:", "3:"].map((n) => (
          <div key={n} style={{ flex: 1, background: "#f0fdfa", border: `2px dashed ${AI}`, borderRadius: 10, padding: "8px 12px", textAlign: "center" }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: INK, textAlign: "left" }}>{n}</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: AI, lineHeight: 1.1 }}>?</div>
          </div>
        ))}
      </div>
    </Wrap>
  );
}

/* step 6 · reply unknown */
function ReplyUnknown() {
  return (
    <Wrap w={560}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <div style={{ background: "#0f172a", borderRadius: 10, padding: "10px 16px", minWidth: 140, textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "#94a3b8", textAlign: "left" }}>reply</div>
          <div style={{ fontSize: 34, fontWeight: 900, color: "#e2e8f0", lineHeight: 1.1 }}>?</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: SUB, background: "#f1f5f9", border: "1.5px solid #cbd5e1", borderRadius: 999, padding: "2px 10px" }}>No error</span>
          <div style={{ fontSize: 16, fontWeight: 800, color: INK }}>Will it warn you if it's wrong?</div>
        </div>
      </div>
    </Wrap>
  );
}

/* step 7 · the program with a bug (the missing await is deliberately not marked) */
function DebugProgram() {
  const lines = [
    "from classlab import ai",
    'prompt = "..."',
    "answer = ai.ask(prompt)",
    'print("Quiz Master:", answer)',
  ];
  return (
    <Wrap w={560}>
      <Card bg="#0f172a" border="#0f172a" style={{ color: "#e2e8f0", padding: "12px 14px" }}>
        {lines.map((l, i) => (
          <div key={i} style={{ display: "flex", gap: 10, alignItems: "baseline" }}>
            <span style={{ color: "#94a3b8", fontSize: 12, width: 14 }}>{i + 1}</span>
            <code style={{ fontFamily: MONO, fontSize: 13.5, color: "#e2e8f0" }}>{l}</code>
          </div>
        ))}
      </Card>
      <div style={{ display: "flex", alignItems: "stretch", gap: 10 }}>
        <div style={{ alignSelf: "flex-start", background: OPEN_GREEN, color: "#fff", fontWeight: 800, fontSize: 13, borderRadius: 8, padding: "6px 16px" }}>▶ Run</div>
        <div style={{ flex: 1, background: "#fff", border: "1.5px dashed #cbd5e1", borderRadius: 8, padding: "6px 10px", minHeight: 52 }}>
          <Tiny>output</Tiny>
        </div>
      </div>
    </Wrap>
  );
}

export const QUIZ_MASTER_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "qm-l1-map": L1Map,
  "qm-two-cards": TwoCards,
  "qm-same-question": SameQuestion,
  "qm-guess-box": GuessBox,
  "qm-prompt-flow": PromptFlow,
  "qm-await-arrows": AwaitArrows,
  "qm-three-unknowns": ThreeUnknowns,
  "qm-reply-unknown": ReplyUnknown,
  "qm-debug-program": DebugProgram,
  "qm-next-l1": NextL1,
  "qm-journey": Journey,
  "qm-request-response": RequestResponse,
  "qm-await-sends": AwaitSends,
  "qm-annotated-first-program": AnnotatedProgram,
  "qm-finished-not-true": FinishedNotTrue,
  "qm-three-routes": ThreeRoutes,
  "qm-careful-cases": CarefulCases,
  "qm-paper-example": PaperExample,
  "qm-source-sheet": SourceSheet,
  "qm-made-l1": MadeL1,
  "qm-whose-hour": WhoseHour,
  "qm-guess-sheet": GuessSheet,
  "qm-guess-vs-answer": GuessVsAnswer,
  "qm-answers-to-rules": AnswersToRules,
  "qm-do-vs-wont": DoVsWont,
  "qm-wont-do-shape": WontDoShape,
  "qm-l2-recap": L2Recap,
};
