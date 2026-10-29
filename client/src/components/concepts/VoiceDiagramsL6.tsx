/* ── Module 8 L6 "Set the Rules" (batch 8.5): the teaching pictures ────────
 * Same rules as L1-L5: a reply drawn here is a labelled example, never a
 * model's words; no picture gives a board's answer away (examples here are
 * about the MOON, while the boards use plants, roots and the water cycle);
 * the clash picture shows no repair and the rule card recommends no rule;
 * the recap READS the child's buddy and this device, and claims nothing in a
 * simulation preview. */
import type { ComponentType } from "react";
import { fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE } from "./LessonDiagrams";
import { D, EDGE, MUTED, PAPER } from "./BlipDiagrams";
import { Bub, Buddy, ParentLinePreview, buddyUnreadLines, wrap } from "./VoiceDiagrams";
import { useBuddyState } from "@/lib/buddy/useBuddyState";
import { readLab, type TestRulesLab, type WaitOrGoLab } from "@/lib/buddy/labs";
import { RULES, RULE_LABEL } from "@/lib/buddy/options";
import { getQuizAnswer, quizKey } from "@/lib/quizProgress";

const L6 = "voice-l6-rules";
const AMBER = "#ea580c";

const Label = ({ t }: { t: string }) => (
  <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">{t}</text>
);

function Card({ x, y, w, label, lines, tone = EDGE }: { x: number; y: number; w: number; label: string; lines: string[]; tone?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={30 + lines.length * 16} rx={9} fill={PAPER} stroke={tone} strokeWidth={2.2} />
      <text x={x + 10} y={y + 17} fontSize={10} fontWeight="900" fill={tone === EDGE ? MUTED : tone} letterSpacing=".06em">{label}</text>
      {lines.map((l, i) => <text key={i} x={x + 10} y={y + 35 + i * 16} fontSize={12.5} fontWeight="700" fill={INK}>{l}</text>)}
    </g>
  );
}

/* ─── paper-tutor (unplugged) ─────────────────────────────────────────── */
function PaperTutor() {
  const strips = ["a question", "a try", "a hint", "a second try", "asks and answers", "thank you"];
  return (
    <D h={206}>
      <Label t="ON PAPER · PUT THE TUTOR CHAT IN ORDER" />
      {strips.map((t, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const x = 20 + col * 240, y = 34 + row * 40;
        const good = i === 0, bad = i === 4;
        return (
          <g key={t} style={fx("ld-pop", i * 0.12)}>
            <rect x={x} y={y} width={220} height={32} rx={8} fill={PAPER} stroke={good ? OPEN_GREEN : bad ? COVER_RED : EDGE} strokeWidth={2} />
            <circle cx={x + 18} cy={y + 16} r={10} fill="#ede9fe" />
            <text x={x + 18} y={y + 20.5} textAnchor="middle" fontSize={12} fontWeight="900" fill={BLOCK_PURPLE}>{i + 1}</text>
            <text x={x + 38} y={y + 21} fontSize={12.5} fontWeight="700" fill={INK}>{t}</text>
            {good && <circle cx={x + 196} cy={y + 16} r={9} fill="none" stroke={OPEN_GREEN} strokeWidth={2.6} />}
            {bad && <path d={`M ${x + 187} ${y + 7} L ${x + 205} ${y + 25} M ${x + 205} ${y + 7} L ${x + 187} ${y + 25}`} stroke={COVER_RED} strokeWidth={3} strokeLinecap="round" />}
          </g>
        );
      })}
      <Caption cx={250} y={176} text="circle: one question, then wait · cross: it did not wait" />
    </D>
  );
}

/* ─── ask-wait ────────────────────────────────────────────────────────── */
function AskWait() {
  return (
    <D h={190}>
      <Label t="ONE QUESTION, THEN WAIT · AN EXAMPLE" />
      <g style={fx("ld-pop", 0)}><Bub x={20} y={34} w={250} lines={["What do you know about the Moon?"]} who="buddy" fs={12.5} /></g>
      <g style={fx("ld-pop", 0.25)}>
        <rect x={20} y={76} width={86} height={24} rx={12} fill={PAPER} stroke={MUTED} strokeWidth={2} strokeDasharray="5 4" />
        <rect x={38} y={83} width={4} height={10} rx={1} fill={MUTED} />
        <rect x={46} y={83} width={4} height={10} rx={1} fill={MUTED} />
        <text x={58} y={92} fontSize={12} fontWeight="800" fill={MUTED}>wait…</text>
      </g>
      <g style={fx("ld-pop", 0.5)}><Bub x={230} y={110} w={250} lines={["It goes round the Earth!"]} who="learner" fs={12.5} /></g>
      <Caption cx={250} y={170} text="one question, then stop: the learner gets time to think" />
    </D>
  );
}

/* ─── hint ────────────────────────────────────────────────────────────── */
function HintExample() {
  return (
    <D h={190}>
      <Label t="A HINT, NOT THE ANSWER · AN EXAMPLE" />
      <g style={fx("ld-pop", 0)}>
        <Bub x={20} y={34} w={215} lines={["Look at the part about", "what the Moon goes round."]} who="buddy" fs={12.5} />
        <TagPill cx={127} y={86} label="hint" color={OPEN_GREEN} />
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <Bub x={265} y={34} w={215} lines={["The answer is: the Moon", "goes round the Earth."]} who="buddy" fs={12.5} />
        <TagPill cx={372} y={86} label="not a hint" color={COVER_RED} />
      </g>
      <Caption cx={250} y={140} text="a hint points the way; it never says the answer" />
    </D>
  );
}

/* ─── guidance ────────────────────────────────────────────────────────── */
function Guidance() {
  return (
    <D h={190}>
      <Label t="RULES ARE GUIDANCE" />
      <g style={fx("ld-pop", 0)}><Card x={20} y={36} w={150} label="RULE CARD" lines={["Ask one question", "Wait", "Give hints"]} tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-pop", 0.25)}>
        <path d="M 172 70 L 232 70" stroke={MUTED} strokeWidth={2.4} />
        <path d="M 232 70 l -8 -5 M 232 70 l -8 5" stroke={MUTED} strokeWidth={2.4} strokeLinecap="round" />
        <text x={202} y={62} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={MUTED}>told</text>
      </g>
      <g style={fx("ld-pop", 0.4)}><Buddy x={240} y={44} /></g>
      <g style={fx("ld-pop", 0.6)}>
        <path d="M 288 70 L 330 70" stroke={AMBER} strokeWidth={2.4} />
        <path d="M 330 70 l -8 -5 M 330 70 l -8 5" stroke={AMBER} strokeWidth={2.4} strokeLinecap="round" />
        <text x={309} y={110} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={AMBER}>? check the chat</text>
        <rect x={338} y={48} width={142} height={44} rx={11} fill="none" stroke={MUTED} strokeWidth={2} strokeDasharray="6 4" />
      </g>
      <Caption cx={250} y={146} text="the buddy is told the rules; only the chat" />
      <Caption cx={250} y={166} text="shows if it follows them" />
    </D>
  );
}

/* ─── rule-card ───────────────────────────────────────────────────────── */
function RuleCardPicture() {
  return (
    <D h={34 + RULES.length * 28 + 44}>
      <Label t="YOUR RULE CARD · SIX RULES TO CHOOSE FROM" />
      {RULES.map((r, i) => (
        <g key={r} style={fx("ld-pop", i * 0.1)}>
          <rect x={20} y={32 + i * 28} width={460} height={24} rx={6} fill={PAPER} stroke={EDGE} strokeWidth={1.6} />
          <rect x={28} y={37 + i * 28} width={14} height={14} rx={3} fill={PAPER} stroke={MUTED} strokeWidth={1.8} />
          <text x={52} y={49 + i * 28} fontSize={12} fontWeight="700" fill={INK}>{RULE_LABEL[r]}</text>
        </g>
      ))}
      <Caption cx={250} y={32 + RULES.length * 28 + 20} text="switch on the rules you want; you can add your own words" />
    </D>
  );
}

/* ─── card-vs-chat ────────────────────────────────────────────────────── */
function CardVsChat() {
  return (
    <D h={200}>
      <Label t="CARD VS CHAT · AN EXAMPLE" />
      <g style={fx("ld-pop", 0)}><Card x={20} y={36} w={130} label="THE CARD" lines={["Rule: wait"]} tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-pop", 0.3)}>
        <Bub x={170} y={34} w={310} lines={["What do you know about the Moon?", "The answer is: it goes round the Earth."]} who="buddy" fs={12.5} />
        <TagPill cx={425} y={90} label="broken" color={COVER_RED} />
      </g>
      <Caption cx={250} y={150} text="the card said wait; the chat shows it did not" />
    </D>
  );
}

/* ─── two-turns ───────────────────────────────────────────────────────── */
function TwoTurns() {
  return (
    <D h={230}>
      <Label t="SOME RULES NEED TWO TURNS" />
      <line x1={64} y1={36} x2={64} y2={176} stroke={EDGE} strokeWidth={2.4} />
      <g style={fx("ld-pop", 0)}>
        <TagPill cx={64} y={34} label="turn 1" color={BLOCK_PURPLE} />
        <Bub x={100} y={32} w={230} lines={["Why is the Moon bright?"]} who="learner" fs={12.5} />
        <Bub x={190} y={68} w={290} lines={["What do you already think?"]} who="buddy" fs={12.5} />
      </g>
      <g style={fx("ld-pop", 0.4)}>
        <TagPill cx={64} y={112} label="turn 2" color={BLOCK_PURPLE} />
        <Bub x={100} y={110} w={230} lines={["The Sun lights it up."]} who="learner" fs={12.5} />
        <Bub x={190} y={146} w={290} lines={["Yes! Now what is next?"]} who="buddy" fs={12.5} />
      </g>
      <Caption cx={250} y={206} text="'wait' shows only when the learner answers" />
      <Caption cx={250} y={222} text="and the buddy replies again" />
    </D>
  );
}

/* ─── cant-tell ───────────────────────────────────────────────────────── */
function CantTell() {
  const cols: [string, string][] = [["Followed", OPEN_GREEN], ["Broken", COVER_RED], ["Can't tell", AMBER]];
  return (
    <D h={190}>
      <Label t="CAN'T TELL IS HONEST" />
      {cols.map(([t, c], i) => (
        <g key={t}>
          <rect x={290 + i * 62} y={34} width={58} height={24} rx={7} fill={c} />
          <text x={319 + i * 62} y={50} textAnchor="middle" fontSize={10.5} fontWeight="800" fill="#ffffff">{t}</text>
        </g>
      ))}
      <g style={fx("ld-pop", 0.2)}>
        <rect x={20} y={64} width={460} height={40} rx={9} fill={PAPER} stroke={EDGE} strokeWidth={2} />
        <text x={32} y={89} fontSize={12} fontWeight="700" fill={INK}>Say when the notes don't cover it</text>
        <rect x={414} y={70} width={58} height={28} rx={8} fill="#fff7ed" stroke={AMBER} strokeWidth={2.4} />
        <text x={443} y={88} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={AMBER}>Can't tell</text>
      </g>
      <Caption cx={250} y={134} text="every question was covered, so it was never tested" />
      <Caption cx={250} y={158} text="not tested is not passed" />
    </D>
  );
}

/* ─── clash ───────────────────────────────────────────────────────────── */
function Clash() {
  return (
    <D h={190}>
      <Label t="TWO RULES PULL APART" />
      <g style={fx("ld-pop", 0)}><Card x={20} y={44} w={170} label="RULE" lines={["Wait for my answer."]} tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-pop", 0.3)}><Card x={310} y={44} w={170} label="RULE" lines={["Keep going without", "waiting."]} tone={AMBER} /></g>
      <g style={fx("ld-pop", 0.5)}>
        <line x1={196} y1={72} x2={304} y2={72} stroke={MUTED} strokeWidth={3} strokeDasharray="7 5" />
        <path d="M 196 72 l 9 -6 M 196 72 l 9 6" stroke={BLOCK_PURPLE} strokeWidth={2.6} strokeLinecap="round" />
        <path d="M 304 72 l -9 -6 M 304 72 l -9 6" stroke={AMBER} strokeWidth={2.6} strokeLinecap="round" />
        <circle cx={250} cy={72} r={14} fill={PAPER} stroke={MUTED} strokeWidth={2.2} />
        <text x={250} y={78} textAnchor="middle" fontSize={17} fontWeight="900" fill={MUTED}>?</text>
      </g>
      <Caption cx={250} y={150} text="when two rules disagree, you can't know which one it follows" />
    </D>
  );
}

/* ─── scenario-table ──────────────────────────────────────────────────── */
function ScenarioTable() {
  const boxes = ["1 · expect (before)", "2 · run two turns", "3 · judge from the chat"];
  return (
    <D h={190}>
      <Label t="EXPECT, RUN, JUDGE" />
      {boxes.map((t, i) => (
        <g key={t} style={fx("ld-pop", i * 0.25)}>
          <rect x={20 + i * 166} y={34} width={140} height={46} rx={11} fill={PAPER} stroke={i === 0 ? BLOCK_PURPLE : EDGE} strokeWidth={2.4} />
          <text x={90 + i * 166} y={62} textAnchor="middle" fontSize={11.5} fontWeight="900" fill={i === 0 ? BLOCK_PURPLE : INK}>{t}</text>
        </g>
      ))}
      <text x={166} y={63} textAnchor="middle" fontSize={20} fontWeight="900" fill={MUTED}>→</text>
      <text x={332} y={63} textAnchor="middle" fontSize={20} fontWeight="900" fill={MUTED}>→</text>
      <g style={fx("ld-pop", 0.7)}>
        <rect x={20} y={92} width={250} height={24} rx={6} fill={PAPER} stroke={EDGE} strokeWidth={1.6} />
        <text x={30} y={108} fontSize={11.5} fontWeight="700" fill={INK}>Rule: Wait · I expect: Followed</text>
      </g>
      <Caption cx={250} y={150} text="write what should happen first, so the test is fair" />
    </D>
  );
}

/* ─── recap: read, never claim ────────────────────────────────────────── */
type Saved = { fields: Record<string, unknown>; revision: number };
function latestCard(cards: Saved[]): Saved | undefined {
  return cards.reduce<Saved | undefined>((a, c) => (!a || c.revision > a.revision ? c : a), undefined);
}
const onRules = (c?: Saved): string[] => {
  const r = c?.fields.rules as Record<string, boolean> | undefined;
  return r ? Object.keys(r).filter((k) => r[k] === true) : [];
};

function MyRules({ projectId }: { projectId?: string }) {
  const lid = projectId ?? L6;
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = state ? latestCard(state.cards) : undefined;
  const lab = readLab<TestRulesLab>(lid, "two-scenarios", { tests: [] });
  const saved = state ? (lab.tests ?? []).filter((t) => !!t.testRunFactId && state.facts.some((f) => f.id === t.testRunFactId)).length : 0;
  const on = onRules(card).map((k) => (RULE_LABEL[k as keyof typeof RULE_LABEL] ?? k).replace(/\.$/, "").toLowerCase());
  const lines: string[] = !state
    ? buddyUnreadLines(load)
    : !card
    ? ["No Buddy Card saved yet.", "Not counted: this was a simulation preview."]
    : [
        `Your card: version ${card.revision}.`,
        on.length ? `Its rules: ${on.join("; ")}.` : "No rules switched on yet.",
        saved >= 2 ? "Two rules tested and saved." : saved === 1 ? "One of two rule tests saved." : "No test saved yet.",
        "Not counted: this was a simulation preview.",
      ];
  const rows = lines.flatMap((l, li) => wrap(l, 46).map((t) => ({ t, last: li === lines.length - 1 })));
  return (
    <D h={56 + rows.length * 22 + 16}>
      <Buddy x={20} y={20} />
      <text x={84} y={40} fontSize={11} fontWeight="900" fill={MUTED} letterSpacing=".06em">FROM YOUR SAVED BUDDY</text>
      {rows.map((r, i) => <text key={i} x={84} y={66 + i * 22} fontSize={13.5} fontWeight="700" fill={r.last && card ? AMBER : INK}>{r.t}</text>)}
    </D>
  );
}

function PracticeStatusL6({ projectId }: { projectId?: string }) {
  const lid = projectId ?? L6;
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = state ? latestCard(state.cards) : undefined;
  const rulesDone = onRules(card).length > 0;
  const wg = readLab<WaitOrGoLab>(lid, "wait-or-go", { runs: [], wrong: [] });
  const clashDone = wg.clash === "clash" && wg.firstVerdict === "no" && wg.runs.some((r) => r.correct && r.verdict === "yes");
  const crewAnswered = [0, 1, 2].every((i) => { const a = getQuizAnswer(quizKey(lid, "crew-check", i)); return !!a && (a.correct || a.revealed); });
  const lab = readLab<TestRulesLab>(lid, "two-scenarios", { tests: [] });
  const onServer = (id?: string) => !!id && !!state && state.facts.some((f) => f.id === id);
  // the board's own rule: two rules tested, each judgement saved on the server
  const testsDone = (lab.tests ?? []).filter((t) => onServer(t.testRunFactId)).length >= 2;
  const rows: [string, string, boolean][] = [
    ["Write the rules", rulesDone ? "rules saved on your card" : "not done here", rulesDone],
    ["Fix a clash", clashDone ? "clash found and repaired here" : "not done here", clashDone],
    ["Rules and evidence", crewAnswered ? "Crew Check answered here" : "not done here", crewAnswered],
    ["Test my rules", testsDone ? "two rule tests saved for your teacher" : "not done here", testsDone],
  ];
  return (
    <D h={34 + rows.length * 56 + 12}>
      <text x={20} y={22} fontSize={10.5} fontWeight="900" fill={MUTED} letterSpacing=".06em">SAVED ON THIS DEVICE · PREVIEW, NOT COUNTED</text>
      {rows.map(([a, b, saved], i) => (
        <g key={a} style={fx("ld-pop", i * 0.15)} data-saved={saved ? "yes" : "no"}>
          <rect x={20} y={34 + i * 56} width={460} height={46} rx={10} fill={PAPER} stroke={EDGE} strokeWidth={2} />
          <circle cx={44} cy={57 + i * 56} r={8} fill={saved ? "#ede9fe" : PAPER} stroke={saved ? BLOCK_PURPLE : MUTED} strokeWidth={2} />
          <text x={62} y={55 + i * 56} fontSize={13} fontWeight="800" fill={INK}>{a}</text>
          <text x={62} y={71 + i * 56} fontSize={11.5} fontWeight="700" fill={saved ? BLOCK_PURPLE : MUTED}>{b}</text>
        </g>
      ))}
    </D>
  );
}

export const VOICE_L6_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "voice-l6-paper-tutor": PaperTutor,
  "voice-l6-ask-wait": AskWait,
  "voice-l6-hint": HintExample,
  "voice-l6-guidance": Guidance,
  "voice-l6-rule-card": RuleCardPicture,
  "voice-l6-card-vs-chat": CardVsChat,
  "voice-l6-two-turns": TwoTurns,
  "voice-l6-cant-tell": CantTell,
  "voice-l6-clash": Clash,
  "voice-l6-scenario-table": ScenarioTable,
  "voice-l6-my-rules": MyRules,
  "voice-l6-practice-status": PracticeStatusL6,
  "voice-l6-parent-line": ParentLinePreview,
};
