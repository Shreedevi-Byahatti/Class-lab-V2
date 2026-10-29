/* ── Module 8 L2 "Say What You Need" (batch 8.3): the teaching pictures ─────
 * Same rules as VoiceDiagrams.tsx (L1): a reply drawn here is a labelled
 * sketch, never a model's words; no picture gives a board's answer away; the
 * recap pictures READ the child's own buddy (server) and this device's picks,
 * and claim nothing in a simulation preview. */
import type { ComponentType } from "react";
import { fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE } from "./LessonDiagrams";
import { Flow, D, EDGE, MUTED, PAPER } from "./BlipDiagrams";
import { Bub, Buddy, JobCard, ParentLinePreview, buddyUnreadLines, wrap } from "./VoiceDiagrams";
import { useBuddyState } from "@/lib/buddy/useBuddyState";
import { CRITERION_LABEL, type CriterionId } from "@/lib/buddy/options";
import { readLab, type ClashLab, type SharpenLab, type VagueClearLab } from "@/lib/buddy/labs";
import { getQuizAnswer, quizKey } from "@/lib/quizProgress";
import SIM from "@/data/buddy/voice-l2-sim.json";

const L2 = "voice-l2-say-what";

/** An instruction, as the unplugged step shows it on screen. */
function PaperCard({ x, y, w, text, tone = EDGE }: { x: number; y: number; w: number; text: string; tone?: string }) {
  const lines = wrap(text, Math.floor((w - 20) / 7.2));
  return (
    <g>
      <rect x={x} y={y} width={w} height={22 + lines.length * 18} rx={6} fill={PAPER} stroke={tone} strokeWidth={2} />
      {lines.map((l, i) => <text key={i} x={x + 12} y={y + 22 + i * 18} fontSize={13} fontWeight="800" fill={INK}>{l}</text>)}
    </g>
  );
}

function CheckBox({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g>
      <rect x={x} y={y} width={16} height={16} rx={3} fill={PAPER} stroke={MUTED} strokeWidth={2} />
      <text x={x + 24} y={y + 13} fontSize={12.5} fontWeight="700" fill={INK}>{label}</text>
    </g>
  );
}

/* ─── paper-instructions (unplugged) ──────────────────────────────────── */
/** Beat 1: ONLY the first instruction. The teacher holds instruction 2 back until beat 2,
 *  so the picture must not show it (contact-sheet review, 2026-10-15). */
function DrawCardOne() {
  return (
    <D h={210}>
      <text x={20} y={22} fontSize={10.5} fontWeight="900" fill={MUTED} letterSpacing=".06em">INSTRUCTION 1 · PARTNER B DRAWS</text>
      <g style={fx("ld-pop", 0)}><PaperCard x={20} y={34} w={200} text="Draw something." /></g>
      <g style={fx("ld-pop", 0.3)}>
        <rect x={260} y={34} width={220} height={130} rx={6} fill={PAPER} stroke={EDGE} strokeWidth={2} strokeDasharray="6 5" />
        <text x={370} y={104} textAnchor="middle" fontSize={12.5} fontWeight="700" fill={MUTED}>your drawing</text>
      </g>
      <Caption cx={250} y={200} text="draw anything you like: one minute" />
    </D>
  );
}

function DrawSomething() {
  return (
    <D h={210}>
      <text x={20} y={22} fontSize={10.5} fontWeight="900" fill={MUTED} letterSpacing=".06em">TWO INSTRUCTIONS · DRAW FROM EACH</text>
      <g style={fx("ld-pop", 0)}><PaperCard x={20} y={34} w={200} text="Draw something." /></g>
      <g style={fx("ld-pop", 0.3)}><PaperCard x={260} y={34} w={220} text="Draw a plant with roots and two leaves." tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-pop", 0.6)}>
        <text x={260} y={120} fontSize={10.5} fontWeight="900" fill={MUTED} letterSpacing=".06em">CHECK THE DRAWING</text>
        <CheckBox x={260} y={130} label="roots" />
        <CheckBox x={260} y={156} label="two leaves" />
      </g>
      <Caption cx={250} y={200} text="which instruction told you what to draw?" />
    </D>
  );
}

/* ─── look-closely ────────────────────────────────────────────────────── */
function VagueVsBounded() {
  return (
    <D h={190}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">TWO REQUESTS FOR THE SAME BUDDY</text>
      <g style={fx("ld-pop", 0)}><Bub x={20} y={36} w={200} lines={["help with plants"]} who="learner" fs={13.5} /></g>
      <TagPill cx={120} y={82} label="who? what? do what?" color={MUTED} />
      <g style={fx("ld-pop", 0.35)}><Bub x={250} y={36} w={230} lines={["Ask me one question about", "how roots take in water."]} who="learner" fs={13} /></g>
      <TagPill cx={365} y={98} label="says what to do" color={OPEN_GREEN} />
      <Caption cx={250} y={172} text="a useful request names the topic and the action" />
    </D>
  );
}

function ThreeParts() {
  const parts: [string, string, string][] = [
    ["LEARNER", "a classmate new to plants", BLOCK_PURPLE],
    ["TOPIC", "how roots take in water", OPEN_GREEN],
    ["ACTION", "ask me one question", "#c2410c"],
  ];
  return (
    <D h={200}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">A CLEAR REQUEST HAS THREE PARTS</text>
      {parts.map(([k, v, c], i) => (
        <g key={k} style={fx("ld-pop", i * 0.2)}>
          <rect x={20} y={36 + i * 46} width={460} height={38} rx={10} fill={PAPER} stroke={c} strokeWidth={2.2} />
          <text x={34} y={60 + i * 46} fontSize={11} fontWeight="900" fill={c} letterSpacing=".06em">{k}</text>
          <text x={130} y={60 + i * 46} fontSize={13.5} fontWeight="700" fill={INK}>{v}</text>
        </g>
      ))}
      <Caption cx={250} y={190} text="who it is for, what about, and what to do" />
    </D>
  );
}

function TwoChecks() {
  return (
    <D h={190}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">DECIDE THE CHECKS BEFORE YOU READ A REPLY</text>
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={36} width={300} height={100} rx={10} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={34} y={58} fontSize={10.5} fontWeight="900" fill={BLOCK_PURPLE} letterSpacing=".06em">MY TWO CHECKS</text>
        <CheckBox x={34} y={72} label="It asks one question" />
        <CheckBox x={34} y={102} label="It stays on our topic" />
      </g>
      <g style={fx("ld-pop", 0.4)}>
        <text x={346} y={70} fontSize={12.5} fontWeight="800" fill={COVER_RED}>not a check:</text>
        <text x={346} y={92} fontSize={12.5} fontWeight="700" fill={MUTED}>it is long</text>
        <text x={346} y={112} fontSize={12.5} fontWeight="700" fill={MUTED}>it uses big words</text>
      </g>
      <Caption cx={250} y={172} text="a check is something you can see in the reply's words" />
    </D>
  );
}

/* ─── vague-vs-clear board intro (no answer given away) ───────────────── */
function SameNotesTwoRequests() {
  const a = SIM.fixtures.find((f) => f.id === "R4")!, b = SIM.fixtures.find((f) => f.id === "R5")!;
  return (
    <D h={210}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">SAME NOTES · TWO REQUESTS · TWO FRESH CHATS</text>
      <g style={fx("ld-pop", 0)}><Bub x={20} y={36} w={220} lines={wrap(a.request, 26)} who="learner" fs={12.5} /></g>
      <g style={fx("ld-pop", 0.2)}><Bub x={260} y={36} w={220} lines={wrap(b.request, 26)} who="learner" fs={12.5} /></g>
      {[130, 370].map((cx, i) => (
        <g key={cx} style={fx("ld-pop", 0.4 + i * 0.1)}>
          <rect x={cx - 100} y={112} width={200} height={44} rx={11} fill={PAPER} stroke={MUTED} strokeWidth={2} strokeDasharray="6 5" />
          <text x={cx} y={140} textAnchor="middle" fontSize={18} fontWeight="900" fill={MUTED}>?</text>
        </g>
      ))}
      <Caption cx={250} y={192} text="read both replies, then judge each on your two checks" />
    </D>
  );
}

/* ─── clashing-asks board intro (the clash, not the fix) ──────────────── */
function ClashCard() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}><JobCard x={20} y={30} w={250} job="Ask one question, and give five questions at once." broken /></g>
      <g style={fx("ld-pop", 0.35)}>
        <Flow d="M 280 64 L 340 44" tone={COVER_RED} delay={0.4} />
        <Flow d="M 280 80 L 340 104" tone={COVER_RED} delay={0.5} />
        <rect x={346} y={28} width={134} height={30} rx={8} fill={PAPER} stroke={EDGE} strokeWidth={2} />
        <text x={413} y={48} textAnchor="middle" fontSize={12.5} fontWeight="800" fill={INK}>one question</text>
        <rect x={346} y={90} width={134} height={30} rx={8} fill={PAPER} stroke={EDGE} strokeWidth={2} />
        <text x={413} y={110} textAnchor="middle" fontSize={12.5} fontWeight="800" fill={INK}>five questions</text>
      </g>
      <TagPill cx={250} y={140} label="two asks pull apart" color={COVER_RED} />
      <Caption cx={250} y={186} text="find the clash, pick a fix, then check what the buddy really did" />
    </D>
  );
}

/* ─── make-sense ──────────────────────────────────────────────────────── */
function LongerNotClearer() {
  return (
    <D h={200}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">LONGER IS NOT CLEARER</text>
      <g style={fx("ld-pop", 0)}><Bub x={20} y={34} w={260} lines={["Please please help me with plants", "and trees and flowers and all of", "it, everything, thank you so much!"]} who="learner" fs={12} /></g>
      <TagPill cx={150} y={108} label="long, still vague" color={MUTED} />
      <g style={fx("ld-pop", 0.35)}><Bub x={300} y={34} w={180} lines={["Ask me one question", "about roots."]} who="learner" fs={12.5} /></g>
      <TagPill cx={390} y={90} label="short and clear" color={OPEN_GREEN} />
      <Caption cx={250} y={184} text="judge a request by what it asks for, not by how many words it has" />
    </D>
  );
}

function FairTest() {
  return (
    <D h={210}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">A FAIR TEST CHANGES ONE THING</text>
      {[0, 1].map((i) => (
        <g key={i} style={fx("ld-pop", i * 0.25)}>
          <rect x={20 + i * 240} y={34} width={220} height={120} rx={10} fill={PAPER} stroke={EDGE} strokeWidth={2} />
          <text x={34 + i * 240} y={56} fontSize={11} fontWeight="900" fill={MUTED} letterSpacing=".05em">{i ? "TRY B" : "TRY A"}</text>
          <text x={34 + i * 240} y={80} fontSize={12.5} fontWeight="700" fill={INK}>same notes</text>
          <text x={34 + i * 240} y={102} fontSize={12.5} fontWeight="700" fill={INK}>fresh chat (no history)</text>
          <text x={34 + i * 240} y={128} fontSize={12.5} fontWeight="800" fill={i ? OPEN_GREEN : BLOCK_PURPLE}>{i ? "request B" : "request A"}</text>
        </g>
      ))}
      <Caption cx={250} y={182} text="keep the notes and the start the same; change only the request" />
      <Caption cx={250} y={200} text="replies can vary, so one try is not proof" fs={11} />
    </D>
  );
}

/* ─── my-request board intro ──────────────────────────────────────────── */
function SharpenFlow() {
  const steps = ["save the task as a new card", "test it in a fresh chat", "judge each check, with a quote", "worse? go back"];
  return (
    <D h={210}>
      <g style={fx("ld-pop", 0)}><Buddy x={30} y={30} label="my buddy" /></g>
      {steps.map((s, i) => (
        <g key={s} style={fx("ld-pop", 0.2 + i * 0.15)}>
          <rect x={104} y={26 + i * 40} width={376} height={32} rx={9} fill={PAPER} stroke={i === 3 ? MUTED : BLOCK_PURPLE} strokeWidth={2} />
          <text x={118} y={47 + i * 40} fontSize={13} fontWeight="700" fill={INK}>{`${i + 1}. ${s}`}</text>
        </g>
      ))}
      <Caption cx={250} y={200} text="a worse card is recorded, never hidden" />
    </D>
  );
}

/* ─── recap: read, never claim ────────────────────────────────────────── */
function SharpenEvidence({ projectId }: { projectId?: string }) {
  const lid = projectId ?? L2;
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = state ? [...state.cards].sort((a, b) => b.revision - a.revision)[0] : undefined;
  const crit = ((card?.fields as { criteria?: string[] } | undefined)?.criteria ?? []) as CriterionId[];
  const lab = readLab<SharpenLab>(lid, "my-request", { judgments: {} });
  const lines: string[] = !state
    ? buddyUnreadLines(load)
    : !card
    ? ["No Buddy Card saved yet."]
    : [
        `Your newest card is card ${card.revision}.`,
        crit.length ? `Its checks: ${crit.map((c) => CRITERION_LABEL[c]?.toLowerCase() ?? c).join("; ")}.` : "No checks saved on it yet.",
        // 8.4a: judged means SAVED on the server (a judgment fact), not this device
        !lab.testedRevision ? "Not tested yet."
          : state.facts.some((f) => f.id === lab.judgmentFactId && f.kind === "judgment") ? `Tested on card ${lab.testedRevision}; your judgments are saved for your teacher.`
          : `Tested on card ${lab.testedRevision}; not judged and saved yet.`,
        "Not counted: this was a simulation preview.",
      ];
  const rows = lines.flatMap((l, li) => wrap(l, 46).map((t) => ({ t, last: li === lines.length - 1 })));
  return (
    <D h={56 + rows.length * 22 + 16}>
      <Buddy x={20} y={20} />
      <text x={84} y={40} fontSize={11} fontWeight="900" fill={MUTED} letterSpacing=".06em">FROM YOUR SAVED BUDDY</text>
      {rows.map((r, i) => <text key={i} x={84} y={66 + i * 22} fontSize={13.5} fontWeight="700" fill={r.last && card ? "#ea580c" : INK}>{r.t}</text>)}
    </D>
  );
}

function PracticeStatusL2({ projectId }: { projectId?: string }) {
  const lid = projectId ?? L2;
  const crewAnswered = [0, 1, 2].every((i) => { const a = getQuizAnswer(quizKey(lid, "crew-check", i)); return !!a && (a.correct || a.revealed); });
  const vc = readLab<VagueClearLab>(lid, "vague-vs-clear", { rewrite: {}, criteria: [], judgments: {}, wrong: [] });
  const vcDone = vc.rewrite.action === "ask-one" && vc.rewrite.topic === "roots-water"
    && ["R4", "R5"].every((id) => ["one-question", "on-topic"].every((c) => vc.judgments[id]?.[c]?.verdict));
  const cl = readLab<ClashLab>(lid, "clashing-asks", { wrong: [], runs: [] });
  const clDone = cl.clash === "clash" && cl.runs.some((r) => r.correct);
  const rows: [string, string, boolean][] = [
    ["Make a request clear", vcDone ? "Vague or Clear? finished here" : "not done here", vcDone],
    ["Fix asks that clash", clDone ? "Two Asks That Clash finished here" : "not done here", clDone],
    ["Say what the checks are", crewAnswered ? "Questions answered here" : "not done here", crewAnswered],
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

export const VOICE_L2_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "voice-l2-draw-card-1": DrawCardOne,
  "voice-l2-draw-something": DrawSomething,
  "voice-l2-vague-vs-bounded": VagueVsBounded,
  "voice-l2-three-parts": ThreeParts,
  "voice-l2-two-checks": TwoChecks,
  "voice-l2-same-notes": SameNotesTwoRequests,
  "voice-l2-clash": ClashCard,
  "voice-l2-longer-not-clearer": LongerNotClearer,
  "voice-l2-fair-test": FairTest,
  "voice-l2-sharpen": SharpenFlow,
  "voice-l2-my-evidence": SharpenEvidence,
  "voice-l2-practice-status": PracticeStatusL2,
  "voice-l2-parent-line": ParentLinePreview,
};
