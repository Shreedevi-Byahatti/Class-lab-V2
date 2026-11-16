/**
 * Teach the Machine Lesson 1 ("What Is AI?") and shared Lesson 2 slide pictures, built
 * as page layout, not as text painted into an SVG: every box has real padding, text
 * wraps inside it, and all words use the lessons' four sizes (24 key · 18 body ·
 * 16 label · 14 tiny). Only the drawn parts (dogs, the computer, signs, shapes) are SVG.
 * Source: docs/ai-studio/g1-2/teach-the-machine-decks/lesson-01 (and lesson-02 for wrong-name).
 */
import type { ReactNode } from "react";
import { px } from "./stage";
import { NameTag } from "./ActivityFrame";
import { AiBox } from "./DoodleM8L2Diagrams";

/** The slide parts and colours, shared by the Lesson 2 and 3 pictures (DoodleM8L3Diagrams). */
export const INK = "#1e293b";
export const MUTED = "#64748b";
export const BLUE = "#2563eb";
export const GREEN = "#2E9E5B";
export const RED = "#DC2626";
export const AMBER = "#B7861F";

/* ── parts ─────────────────────────────────────────────────────────────── */
export function Card({ children, border = "#cbd5e1", className = "", style }: { children: ReactNode; border?: string; className?: string; style?: React.CSSProperties }) {
  return <div className={`rounded-2xl bg-white ${className}`} style={{ border: `3px solid ${border}`, padding: "14px 16px", ...style }}>{children}</div>;
}
export const Body = ({ children, color = INK, center }: { children: ReactNode; color?: string; center?: boolean }) => (
  <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", lineHeight: 1.3, color, textAlign: center ? "center" : undefined, textWrap: "balance" }}>{children}</span>
);
export const Label = ({ children, color = MUTED, left }: { children: ReactNode; color?: string; left?: boolean }) => (
  <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", lineHeight: 1.3, color, textAlign: left ? "left" : "center", textWrap: "balance" }}>{children}</span>
);
export function Num({ n }: { n: number }) {
  return <span className="grid place-items-center rounded-full font-extrabold shrink-0" style={{ width: 30, height: 30, fontSize: "var(--play-a, 14px)", color: "#ffffff", background: INK }}>{n}</span>;
}
export function Arrow() {
  return <svg aria-hidden width="52" height="30" viewBox="0 0 64 36" className="shrink-0"><line x1="4" y1="18" x2="46" y2="18" stroke="#E8731A" strokeWidth="8" strokeLinecap="round" /><path d="M42 4 L62 18 L42 32 Z" fill="#E8731A" /></svg>;
}
export type SignKind = "check" | "cross" | "wave";
export const SIGN_COLOR: Record<SignKind, string> = { check: GREEN, cross: RED, wave: AMBER };
/** The hand a child shows for each sign: thumbs up, thumbs down, a flat hand that wobbles. */
export const SIGN_HAND: Record<SignKind, string> = { check: "👍", cross: "👎", wave: "🤚" };
export function Hand({ kind, size = 40 }: { kind: SignKind; size?: number }) {
  return <span aria-hidden className="shrink-0" style={{ fontSize: px(size), lineHeight: 1 }}>{SIGN_HAND[kind]}</span>;
}
export function Sign({ kind, size = 44 }: { kind: SignKind; size?: number }) {
  const c = SIGN_COLOR[kind];
  return (
    <svg aria-hidden viewBox="0 0 100 100" className="shrink-0" style={{ width: px(size), height: px(size) }}>
      <circle cx="50" cy="50" r="48" fill={c} opacity="0.16" />
      {kind === "check" ? <path d="M 27 52 L 44 69 L 74 35" stroke={c} strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        : kind === "cross" ? <path d="M 30 30 L 70 70 M 70 30 L 30 70" stroke={c} strokeWidth="11" strokeLinecap="round" />
        : <path d="M 22 50 Q 36 32 50 50 T 78 50" stroke={c} strokeWidth="11" fill="none" strokeLinecap="round" />}
    </svg>
  );
}
export function Shape({ kind, size = 48, down }: { kind: "circle" | "triangle"; size?: number; down?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className="shrink-0" style={{ width: px(size), height: px(size) }}>
      {kind === "circle" ? <circle cx="50" cy="50" r="38" fill="none" stroke={INK} strokeWidth="8" />
        : <path d={down ? "M 12 20 L 88 20 L 50 86 Z" : "M 50 14 L 88 80 L 12 80 Z"} fill="none" stroke={INK} strokeWidth="8" strokeLinejoin="round" />}
    </svg>
  );
}
/** A friendly flat dog face (the same dog as the Lesson 1 deck). */
export function Dog({ size = 88, fur = "#B7793F", ear = "#7A4A22", patch }: { size?: number; fur?: string; ear?: string; patch?: string }) {
  return (
    <svg aria-hidden viewBox="-92 -82 184 164" className="shrink-0" style={{ width: px(size), height: px(size) }}>
      <ellipse cx="-58" cy="-10" rx="24" ry="48" fill={ear} transform="rotate(18 -58 -10)" />
      <ellipse cx="58" cy="-10" rx="24" ry="48" fill={ear} transform="rotate(-18 58 -10)" />
      <circle cx="0" cy="0" r="62" fill={fur} />
      {patch ? <circle cx="24" cy="-18" r="22" fill={patch} /> : null}
      <ellipse cx="0" cy="26" rx="34" ry="26" fill="#F6E6CF" />
      <circle cx="-22" cy="-12" r="8" fill={INK} /><circle cx="22" cy="-12" r="8" fill={INK} />
      <ellipse cx="0" cy="14" rx="12" ry="9" fill={INK} />
      <path d="M -12 32 Q 0 42 12 32" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}
const DOGS = [{}, { fur: "#3B3B3B", ear: "#1E1E1E", patch: "#FFFFFF" }, { fur: "#E2B65C", ear: "#B8862E" }];
export function Paper({ children }: { children: ReactNode }) {
  return <span className="grid place-items-center rounded-lg" style={{ width: 84, height: 84, background: "#FFFDF5", border: "3px solid #E2D9C2" }}>{children}</span>;
}

/* ── 1 · a computer does what you tell it ──────────────────────────────── */
function Monitor() {
  return (
    <svg aria-hidden width="220" height="170" viewBox="560 105 360 332">
      <rect x="560" y="105" width="360" height="282" rx="22" fill="#334155" />
      <rect x="574" y="119" width="332" height="254" rx="12" fill="#F8FAFC" />
      <rect x="716" y="387" width="48" height="34" fill="#475569" /><rect x="664" y="419" width="152" height="18" rx="9" fill="#334155" />
      <rect x="586" y="131" width="308" height="52" rx="10" fill="#E2E8F0" />
      <rect x="598" y="138" width="44" height="38" rx="9" fill="#FFFFFF" stroke={BLUE} strokeWidth="3" />
      <g transform="translate(620,157) rotate(-45)"><rect x="-15" y="-5" width="24" height="10" rx="2" fill="#F59E0B" /><path d="M 9 -5 L 17 0 L 9 5 Z" fill="#FDE68A" /></g>
      {["#EF4444", "#3B82F6", "#22C55E", "#FACC15"].map((c, k) => <circle key={c} cx={690 + k * 50} cy="157" r="13" fill={c} />)}
      <circle cx="690" cy="157" r="19" fill="none" stroke={BLUE} strokeWidth="3" />
      <rect x="586" y="193" width="308" height="168" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <path d="M 740 222 C 785 220 800 255 796 279 C 792 310 762 332 734 330 C 700 328 682 300 684 274 C 686 246 708 223 744 224" fill="none" stroke="#EF4444" strokeWidth="7" strokeLinecap="round" />
      {[[644, 136, 1], [708, 138, 2], [806, 226, 3]].map(([x, y, n]) => <g key={n}><circle cx={x} cy={y} r="16" fill={BLUE} stroke="#fff" strokeWidth="3" /><text x={x} y={y + 6} fontSize="18" fontWeight="800" fill="#fff" textAnchor="middle">{n}</text></g>)}
    </svg>
  );
}
function Steps() {
  return (
    <div className="flex items-center justify-center gap-6">
      <div className="flex flex-col items-center gap-3">
        <Label>You tell it</Label>
        {["Click the pencil", "Click red", "Draw a circle"].map((t, k) => (
          <span key={t} className="flex items-center gap-3 rounded-xl" style={{ width: 230, padding: "10px 14px", background: BLUE }}>
            <span className="grid place-items-center rounded-full font-extrabold shrink-0" style={{ width: 26, height: 26, fontSize: 14, color: BLUE, background: "#fff" }}>{k + 1}</span>
            <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: "#ffffff" }}>{t}</span>
          </span>
        ))}
      </div>
      <Arrow />
      <div className="flex flex-col items-center gap-3"><Label>The computer does it</Label><Monitor /></div>
    </div>
  );
}

/* ── 2 · dogs, examples, an AI that learned from them ──────────────────── */
function Dogs() {
  return (
    <div className="flex items-end justify-center gap-8">
      {DOGS.map((d, k) => <span key={k} className="flex flex-col items-center gap-2"><Dog size={100} {...d} /><NameTag name="dog" /></span>)}
    </div>
  );
}
function Example() {
  return (
    <div className="flex items-center justify-center gap-5">
      <span className="flex flex-col items-center gap-2"><Card><Dog size={84} /></Card><Label>A picture</Label></span>
      <span className="font-extrabold" style={{ fontSize: 24, color: "#E8731A" }}>+</span>
      <span className="flex flex-col items-center gap-2"><NameTag name="dog" /><Label>Its right name</Label></span>
      <span className="font-extrabold" style={{ fontSize: 24, color: "#E8731A" }}>=</span>
      <span className="flex flex-col items-center gap-2"><Card border={BLUE} className="flex flex-col items-center gap-2"><Dog size={72} /><NameTag name="dog" /></Card><Label color={BLUE}>An example</Label></span>
    </div>
  );
}
function AiLearnsView({ named }: { named: boolean }) {
  return (
    <div className="flex items-center justify-center gap-5">
      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-3">{DOGS.map((d, k) => <Card key={k} className="flex flex-col items-center gap-1.5" style={{ padding: "10px 12px" }}><Dog size={58} {...d} /><NameTag name="dog" /></Card>)}</div>
        <Label>Examples people gave it</Label>
      </div>
      <Arrow />
      <AiBox width={170} screen={<span className="font-extrabold" style={{ fontSize: "var(--play-q, 18px)", color: named ? BLUE : "#B9A8E0" }}>{named ? "AI" : "?"}</span>} />
    </div>
  );
}
// StackSlide hands every stack diagram `revealed`: the "?" becomes "AI" when the teacher reveals it
const AiLearnsQ = ({ revealed }: { revealed?: boolean; projectId?: string }) => <AiLearnsView named={!!revealed} />;
const AiLearns = () => <AiLearnsView named />;
function AiJobs() {
  return (
    <div className="flex items-stretch justify-center gap-6">
      <Card className="flex flex-col items-center gap-2" style={{ width: 260 }}>
        <Body color={BLUE}>Picture AI</Body>
        <AiBox width={130} screen={<Shape kind="circle" size={40} />} />
        <NameTag name="Circle" />
        <Label color={INK}>It names pictures.</Label>
      </Card>
      <Card className="flex flex-col items-center gap-2" style={{ width: 260 }}>
        <Body color={BLUE}>Talking AI</Body>
        <span className="flex flex-col gap-2" style={{ width: 170, margin: "8px 0" }}>
          <span className="rounded-2xl" style={{ padding: "12px 14px", background: "#E6F1FA", border: "3px solid #2563C9" }}><span className="block rounded" style={{ height: 8, width: "80%", background: "#7FA6D6" }} /><span className="block rounded mt-2" style={{ height: 8, width: "55%", background: "#7FA6D6" }} /></span>
          <span className="rounded-2xl self-end" style={{ width: 150, padding: "12px 14px", background: "#FFE8D6", border: "3px solid #E8731A" }}><span className="block rounded" style={{ height: 8, width: "85%", background: "#F0A574" }} /><span className="block rounded mt-2" style={{ height: 8, width: "60%", background: "#F0A574" }} /></span>
        </span>
        <Label color={INK}>It answers with words.</Label>
      </Card>
    </div>
  );
}

/* ── 5 · AI can be wrong ───────────────────────────────────────────────── */
// shown, not told: a right answer and a wrong one look exactly the same on its screen
function SoundsSure() {
  const pair: [boolean, ReactNode, string][] = [[true, <Shape key="r" kind="triangle" size={56} />, "Triangle"], [false, <Shape key="w" kind="triangle" size={56} down />, "Circle"]];
  return (
    <div className="flex items-stretch justify-center gap-6">
      {pair.map(([right, drawing, said]) => (
        <Card key={said} border={right ? GREEN : RED} className="flex flex-col items-center gap-3" style={{ width: 250 }}>
          <Body color={right ? GREEN : RED}>{right ? "Right answer" : "Wrong answer"}</Body>
          <span className="flex items-center gap-3">{drawing}<Arrow /><AiBox width={110} lit screen={<span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>It says</span><strong style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{said}</strong></span>} /></span>
          <Label color={INK}>No “maybe”.</Label>
        </Card>
      ))}
    </div>
  );
}
function WhyWrong() {
  const rows: [ReactNode, string][] = [
    [<span key="a" className="grid gap-1" style={{ gridTemplateColumns: "repeat(3, auto)" }}>{[0, 1, 2].map((k) => <Shape key={`c${k}`} kind="circle" size={22} />)}{[0, 1, 2].map((k) => <Shape key={`t${k}`} kind="triangle" size={22} />)}</span>, "It only has the examples people gave it."],
    [<span key="b" className="grid place-items-center rounded-lg" style={{ width: 70, height: 56, background: "#FFF7ED", border: "3px solid #E8731A" }}><Shape kind="triangle" size={40} down /></span>, "A new drawing can look different."],
    [<AiBox key="c" width={70} />, "It does not think or know like you."],
  ];
  return (
    <div className="flex flex-col gap-3" style={{ width: 600 }}>
      {rows.map(([icon, line], k) => (
        <Card key={k} className="flex items-center gap-4" style={{ padding: "10px 16px", textAlign: "left" }}>
          <Num n={k + 1} />
          <span className="grid place-items-center shrink-0" style={{ width: 80 }}>{icon}</span>
          <Body>{line}</Body>
        </Card>
      ))}
    </div>
  );
}
function HandSigns({ what }: { what: "answer" | "name" }) {
  const rows: [SignKind, string, string][] = [
    ["check", "Fits", `Thumbs up. The ${what} is right.`],
    ["cross", "Does not fit", `Thumbs down. The ${what} is wrong.`],
    ["wave", "Not sure", "Wobble your hand. I can't tell yet."],
  ];
  return (
    <div className="flex flex-col gap-3" style={{ width: 500 }}>
      {rows.map(([kind, label, meaning]) => (
        <Card key={kind} border={SIGN_COLOR[kind]} className="flex items-center gap-4" style={{ padding: "10px 16px" }}>
          <Hand kind={kind} size={44} />
          <span className="flex flex-col" style={{ textAlign: "left" }}><Body color={SIGN_COLOR[kind]}>{label}</Body><Label color={INK} left>{meaning}</Label></span>
        </Card>
      ))}
    </div>
  );
}
const HandSignsAnswer = () => <HandSigns what="answer" />;
/** Step 6 practice round: the teacher names a paper triangle "Circle"; the class shows a sign, then the reveal. */
function ShowCheck({ revealed }: { revealed?: boolean; projectId?: string }) {
  return (
    <div className="flex items-center justify-center gap-6">
      <span className="flex flex-col items-center gap-2">
        <Paper><Shape kind="triangle" size={56} /></Paper>
        <span className="flex items-center gap-2"><Label>Your teacher says:</Label><NameTag name="Circle" /></span>
      </span>
      <Arrow />
      {revealed ? (
        <Card border={RED} className="flex items-center gap-4" style={{ padding: "12px 18px" }}>
          <Hand kind="cross" size={48} />
          <span className="flex flex-col" style={{ textAlign: "left" }}><Body color={RED}>Does not fit</Body><Label color={INK} left>It is a triangle.</Label></span>
        </Card>
      ) : (
        <Card className="flex items-center gap-3" style={{ padding: "12px 18px" }}>
          {(["check", "cross", "wave"] as SignKind[]).map((k) => <Hand key={k} kind={k} size={40} />)}
          <Body>Which sign?</Body>
        </Card>
      )}
    </div>
  );
}
const HandSignsName = () => <HandSigns what="name" />;

/* ── 6 · be the checker: the paper game ────────────────────────────────── */
function PlaySteps() {
  const steps: [ReactNode, string][] = [
    [<Paper key="a"><Shape kind="circle" size={50} /></Paper>, "Draw a circle or a triangle."],
    [<span key="b" className="flex flex-col items-center gap-1"><Paper><Shape kind="triangle" size={50} /></Paper><svg aria-hidden width="20" height="20" viewBox="0 0 20 20"><path d="M10 18 L10 4 M4 9 L10 3 L16 9" stroke="#E8731A" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></span>, "Hold it up."],
    [<span key="c" className="flex flex-col items-center gap-2"><Paper><Shape kind="triangle" size={44} /></Paper><NameTag name="Triangle" /></span>, "Your teacher gives it a name."],
    [<span key="d" className="flex flex-col items-center gap-1"><Hand kind="check" size={30} /><Hand kind="cross" size={30} /><Hand kind="wave" size={30} /></span>, "You check with your hands."],
  ];
  return (
    <div className="flex items-stretch justify-center gap-3">
      {steps.map(([icon, line], k) => (
        <Card key={k} className="flex flex-col items-center gap-3" style={{ width: 160 }}>
          <span className="self-start"><Num n={k + 1} /></span>
          <span className="flex-1 grid place-items-center">{icon}</span>
          <Label color={INK}>{line}</Label>
        </Card>
      ))}
    </div>
  );
}
function SwitchJobs() {
  const rounds: [string, string[]][] = [["Round 1", ["You draw.", "Your teacher names it.", "You check."]], ["Round 2", ["Your teacher draws.", "You name it.", "Your teacher checks."]]];
  return (
    <div className="flex items-stretch justify-center gap-6">
      {rounds.map(([head, rows], i) => (
        <Card key={head} border={i ? BLUE : "#cbd5e1"} className="flex flex-col gap-3" style={{ width: 280, textAlign: "left" }}>
          <Body color={BLUE}>{head}</Body>
          {rows.map((r, k) => (
            <span key={r} className="flex items-center gap-3">
              <span aria-hidden style={{ fontSize: "var(--play-a, 14px)" }}>{["✏️", "🏷️", "✋"][k]}</span>
              <Label color={INK} left>{r}</Label>
            </span>
          ))}
        </Card>
      ))}
    </div>
  );
}

/* ── 8 · people are in charge ──────────────────────────────────────────── */
function InCharge() {
  const cols: [ReactNode, string][] = [
    [<span key="a" className="flex flex-col items-center gap-1"><Shape kind="circle" size={44} /><NameTag name="Circle" /></span>, "Give examples"],
    [<Sign key="b" kind="check" size={64} />, "Check answers"],
    [<span key="c" className="flex flex-col items-center gap-1"><Shape kind="triangle" size={40} />
      <span className="rounded-full font-extrabold" style={{ padding: "2px 12px", fontSize: 14, color: MUTED, textDecoration: "line-through", border: "2px solid #cbd5e1" }}>Circle</span>
      <NameTag name="Triangle" /></span>, "Decide"],
  ];
  return (
    <div className="flex items-stretch justify-center gap-4">
      {cols.map(([icon, label]) => (
        <Card key={label} className="flex flex-col items-center gap-3" style={{ width: 190 }}>
          <span className="flex-1 grid place-items-center" style={{ minHeight: 96 }}>{icon}</span>
          <Body>{label}</Body>
        </Card>
      ))}
    </div>
  );
}

export function IconCards({ items, wide, cols = 2 }: { items: [string, ReactNode][]; wide?: number; cols?: number }) {
  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, ${cols === 2 ? 290 : 240}px))` }}>
      {items.map(([icon, text], k) => (
        // three across: the icon sits above the words, so the words get the card's whole width
        <Card key={k} className={`flex items-start gap-3 ${cols > 2 && k !== wide ? "flex-col" : ""}`} style={{ textAlign: "left", gridColumn: k === wide ? "1 / -1" : undefined }}>
          <span aria-hidden style={{ fontSize: 32, lineHeight: 1 }}>{icon}</span>
          <Body>{text}</Body>
        </Card>
      ))}
    </div>
  );
}
function ConcyRules() {
  const rules: [string, ReactNode][] = [
    ["🙋", "Ask Concy when you are stuck and no teacher is there."],
    ["🔍", "Concy can be wrong. Check, and ask a grown-up."],
    ["🔒", <span key="p" className="flex flex-col gap-2"><span>Never type private things:</span>
      <span className="flex flex-wrap gap-1.5">{["your full name", "where you live", "your phone number", "your school", "your password"].map((t) => <span key={t} className="rounded-full font-bold" style={{ padding: "2px 10px", fontSize: 14, color: "#991b1b", background: "#FEF2F2", border: "2px solid #fecaca" }}>{t}</span>)}</span></span>],
    ["🧑‍🏫", "If something feels wrong, tell a grown-up."],
  ];
  // the three short rules in one row; the private-things card (the longest list) has the whole row under them
  return <IconCards items={[rules[0], rules[1], rules[3], rules[2]]} wide={3} cols={3} />;
}

/** The end step's "The big ideas ⭐": one numbered card per idea, its key words bold, at body size. */
export function BigIdeas({ ideas }: { ideas: ReactNode[] }) {
  return (
    <div className="flex flex-col gap-3" style={{ width: 620 }}>
      {ideas.map((idea, k) => (
        <Card key={k} className="flex items-center gap-4" style={{ padding: "12px 18px", textAlign: "left" }}>
          <Num n={k + 1} />
          <span style={{ fontSize: "var(--play-a, 14px)", lineHeight: 1.35, color: INK, fontWeight: 600 }}>{idea}</span>
        </Card>
      ))}
    </div>
  );
}
export const B = ({ children }: { children: ReactNode }) => <strong style={{ fontWeight: 800, color: BLUE }}>{children}</strong>;
const L1BigIdeas = () => <BigIdeas ideas={[
  <>AI <B>learned from examples</B> people gave it.</>,
  <>AI <B>can be wrong</B>, even Concy. Even when it sounds sure.</>,
  <><B>People are in charge.</B> I check, and I ask a grown-up.</>,
]} />;
const L2BigIdeas = () => <BigIdeas ideas={[
  <>An example is <B>a drawing and its right name</B>.</>,
  <>Drawings can <B>look different</B> and share a name.</>,
  <><B>I check every name</B> before Teach. A wrong name teaches it wrong.</>,
  <><B>Teach</B> makes my picture AI. It learned from my examples.</>,
]} />;
function FindLabChat() {
  const tabs = ["LabChat", "LabBoard", "LabConcepts", "Studio"];
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex gap-1 rounded-2xl bg-white" style={{ padding: 6, border: "3px solid #cbd5e1" }}>
        {tabs.map((t, k) => (
          <span key={t} className="rounded-xl font-extrabold" style={{ padding: "10px 16px", fontSize: "var(--play-a, 14px)", color: k ? MUTED : BLUE, background: k ? "transparent" : "#EFF6FF", border: `3px solid ${k ? "transparent" : BLUE}` }}>{k ? t : `💬 ${t}`}</span>
        ))}
      </div>
      <span className="flex items-center gap-2" style={{ marginLeft: 34 }}>
        <svg aria-hidden width="30" height="44" viewBox="0 0 30 44"><line x1="15" y1="42" x2="15" y2="14" stroke="#E8731A" strokeWidth="7" strokeLinecap="round" /><path d="M2 18 L15 2 L28 18 Z" fill="#E8731A" /></svg>
        <Body color="#C2410C">Concy is here!</Body>
      </span>
    </div>
  );
}

/* ── 2 · AI around us: ones children may have seen ─────────────────────── */
const AiAroundUs = () => (
  <IconCards items={[
    ["📱", "A phone that finds all your dog photos."],
    ["🔊", "A speaker that answers when you ask."],
    ["📺", "A TV that picks a show for you."],
    ["🚗", "A car that sees the road."],
  ]} />
);

/* ── Lesson 2 · today's four ideas, our rule, the paper game ───────────── */
const L2Today = () => (
  <IconCards items={[
    ["🖍️", "An example is a drawing and its right name."],
    ["🐶", "Drawings can look different and share a name."],
    ["🔍", "I check every name before Teach."],
    ["▶️", "Teach makes my picture AI."],
  ]} />
);
function L2Rule() {
  return (
    <div className="flex flex-col items-center gap-4">
      <Card border={BLUE} className="flex items-center gap-4" style={{ padding: "16px 22px" }}>
        <span aria-hidden style={{ fontSize: 40, lineHeight: 1 }}>🔍</span>
        <span className="font-extrabold" style={{ fontSize: "var(--play-q, 18px)", color: INK }}>I check every name before Teach.</span>
      </Card>
      <div className="flex gap-3">
        {(["check", "cross", "wave"] as SignKind[]).map((k) => (
          <span key={k} className="flex items-center gap-2 rounded-xl bg-white" style={{ padding: "8px 14px", border: `3px solid ${SIGN_COLOR[k]}` }}>
            <Hand kind={k} size={28} /><Label color={SIGN_COLOR[k]}>{{ check: "Fits", cross: "Does not fit", wave: "Not sure" }[k]}</Label>
          </span>
        ))}
      </div>
    </div>
  );
}
/** A name a partner wrote on paper. */
const Written = ({ name, crossed }: { name: string; crossed?: boolean }) => (
  <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: crossed ? MUTED : INK, textDecoration: crossed ? "line-through" : undefined, fontStyle: "italic" }}>{name}</span>
);
function L2PaperSteps() {
  const steps: [ReactNode, string][] = [
    [<span key="a" className="flex gap-1"><Paper><Shape kind="circle" size={44} /></Paper><Paper><Shape kind="triangle" size={44} /></Paper></span>, "Draw a circle and a triangle."],
    [<span key="b" className="flex flex-col items-center gap-1"><Paper><Shape kind="triangle" size={44} /></Paper><span>✏️ <Written name="Triangle" /></span></span>, "Your partner writes a name under each."],
    [<span key="c" aria-hidden style={{ fontSize: 44, lineHeight: 1 }}>🔄</span>, "Swap papers."],
    [<span key="d" className="flex gap-1"><Hand kind="check" size={30} /><Hand kind="cross" size={30} /><Hand kind="wave" size={30} /></span>, "Check every name. Fix a wrong one."],
  ];
  return (
    <div className="flex items-stretch justify-center gap-3">
      {steps.map(([icon, line], k) => (
        <Card key={k} className="flex flex-col items-center gap-3" style={{ width: 162 /* 4 cards fit the slide at their own size */ }}>
          <span className="self-start"><Num n={k + 1} /></span>
          <span className="flex-1 grid place-items-center">{icon}</span>
          <Label color={INK}>{line}</Label>
        </Card>
      ))}
    </div>
  );
}
/** The paper game's practice: a partner named a triangle "Circle". Check it, then fix the NAME, never the drawing. */
function L2SwapCheck({ revealed }: { revealed?: boolean; projectId?: string }) {
  return (
    <div className="flex items-center justify-center gap-6">
      <span className="flex flex-col items-center gap-2">
        <span className="grid place-items-center rounded-lg" style={{ width: 130, height: 130, background: "#FFFDF5", border: "3px solid #E2D9C2" }}>
          <span className="flex flex-col items-center gap-1"><Shape kind="triangle" size={64} /><Written name="Circle" crossed={revealed} />{revealed ? <Written name="Triangle" /> : null}</span>
        </span>
        <Label>Your partner wrote this.</Label>
      </span>
      <Arrow />
      {revealed ? (
        <Card border={RED} className="flex items-center gap-4" style={{ padding: "12px 18px" }}>
          <Hand kind="cross" size={48} />
          <span className="flex flex-col" style={{ textAlign: "left" }}><Body color={RED}>Does not fit</Body><Label color={INK} left>Fix the name. Keep the drawing.</Label></span>
        </Card>
      ) : (
        <Card className="flex items-center gap-3" style={{ padding: "12px 18px" }}>
          {(["check", "cross", "wave"] as SignKind[]).map((k) => <Hand key={k} kind={k} size={40} />)}
          <Body>Which sign?</Body>
        </Card>
      )}
    </div>
  );
}

/* ── Lesson 2 · a wrong name teaches it wrong ──────────────────────────── */
function WrongName({ revealed }: { revealed?: boolean; projectId?: string }) {
  return (
    <div className="flex items-center justify-center gap-5">
      <span className="flex flex-col items-center gap-2">
        <Card className="flex flex-col items-center gap-2"><Dog size={88} /><span className="rounded-full font-extrabold" style={{ padding: "4px 14px", fontSize: "var(--play-a, 14px)", color: "#713f12", background: "#fde68a", border: `3px solid ${RED}` }}>cat</span></Card>
        <Body color={RED}>A wrong name!</Body>
      </span>
      <Arrow />
      <span className="flex flex-col items-center gap-2">
        <AiBox width={170} lit={revealed} screen={revealed ? <NameTag name="cat" /> : <span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span>} />
        <Body>{revealed ? "It learns “cat”." : "What does it learn?"}</Body>
      </span>
    </div>
  );
}

/** Lesson 2's shared pictures BEFORE the better picture layer (DoodleM8L2Better.tsx now draws these keys).
 *  Kept only so /preview-learn.html?lesson=2 can show today beside the new; no lesson renders them. */
export const M8L2_TODAY_SHARED = {
  "m8l2-big-ideas": L2BigIdeas,
  "m8l2-today": L2Today,
  "m8l2-rule": L2Rule,
  "m8l2-paper-steps": L2PaperSteps,
  "m8l2-swap-check": L2SwapCheck,
  "m8l2-wrong-name": WrongName,
};
/** Lesson 1's pictures BEFORE the better picture layer (DoodleM8L1Better.tsx now draws these keys). Kept
 *  only so /preview-learn.html can show today beside the new; no lesson renders them. */
export const M8L1_TODAY_PICTURES = {
  "m8l1-steps": Steps,
  "m8l1-big-ideas": L1BigIdeas,
  "m8l1-ai-around-us": AiAroundUs,
  "m8l1-show-check": ShowCheck,
  "m8l1-concy-rules": ConcyRules,
  "m8l1-find-labchat": FindLabChat,
  "m8l1-dogs": Dogs,
  "m8l1-example": Example,
  "m8l1-ai-learns-q": AiLearnsQ,
  "m8l1-ai-learns": AiLearns,
  "m8l1-ai-jobs": AiJobs,
  "m8l1-sounds-sure": SoundsSure,
  "m8l1-why-wrong": WhyWrong,
  "m8l1-hand-signs": HandSignsAnswer,
  "m8l1-hand-signs-name": HandSignsName,
  "m8l1-play-steps": PlaySteps,
  "m8l1-switch-jobs": SwitchJobs,
  "m8l1-in-charge": InCharge,
};
