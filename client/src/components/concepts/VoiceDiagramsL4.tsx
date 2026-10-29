/* ── Module 8 L4 "Check It" (batch 8.4): the teaching pictures ─────────────
 * Same rules as L1-L3: a reply drawn here is a labelled example, never a
 * model's words; no picture gives a board's answer away (every example here
 * is about LEAVES or a made-up note, while the boards check roots, stems and a
 * cactus); the recap READS the child's buddy and this device, and claims
 * nothing in a simulation preview. */
import type { ComponentType } from "react";
import { fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE } from "./LessonDiagrams";
import { D, EDGE, MUTED, PAPER } from "./BlipDiagrams";
import { Bub, Buddy, ParentLinePreview, buddyUnreadLines, wrap } from "./VoiceDiagrams";
import { useBuddyState } from "@/lib/buddy/useBuddyState";
import { claimBoardDone, readLab, type CheckMineLab, type CheckThreeLab, type WrongProofLab } from "@/lib/buddy/labs";
import { getQuizAnswer, quizKey } from "@/lib/quizProgress";

const L4 = "voice-l4-check";
const AMBER = "#ea580c";

function Card({ x, y, w, label, text, tone = EDGE }: { x: number; y: number; w: number; label: string; text: string; tone?: string }) {
  const lines = wrap(text, Math.floor((w - 20) / 6.9));
  return (
    <g>
      <rect x={x} y={y} width={w} height={30 + lines.length * 16} rx={9} fill={PAPER} stroke={tone} strokeWidth={2.2} />
      <text x={x + 10} y={y + 17} fontSize={10} fontWeight="900" fill={tone === EDGE ? MUTED : tone} letterSpacing=".06em">{label}</text>
      {lines.map((l, i) => <text key={i} x={x + 10} y={y + 35 + i * 16} fontSize={12.5} fontWeight="700" fill={INK}>{l}</text>)}
    </g>
  );
}

/* ─── paper-claims (unplugged, on screen: nothing to print) ───────────── */
function PaperClaims() {
  const claims = ["A snail leaves a trail of slime.", "A snail has two feet.", "Snails like to eat lettuce."];
  return (
    <D h={214}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">ON SCREEN · A SHORT REFERENCE AND THREE CLAIMS</text>
      {claims.map((c, i) => (
        <g key={c} style={fx("ld-pop", i * 0.15)}>
          <rect x={20} y={34 + i * 40} width={246} height={32} rx={7} fill={PAPER} stroke={EDGE} strokeWidth={1.8} />
          <text x={32} y={55 + i * 40} fontSize={11} fontWeight="900" fill={BLOCK_PURPLE}>{i + 1}</text>
          <text x={48} y={54 + i * 40} fontSize={12} fontWeight="700" fill={INK}>{c}</text>
        </g>
      ))}
      <g style={fx("ld-pop", 0.5)}>
        <Card x={290} y={34} w={190} label="REFERENCE" text="A snail has one foot. A snail leaves a trail of slime. Most snails live two or three years." tone={OPEN_GREEN} />
      </g>
      <Caption cx={250} y={172} text="1 finger: the same · 2 fingers: the opposite · 3 fingers: not there" fs={11.5} />
      <Caption cx={250} y={196} text="not in this reference is not the same as false" fs={11} />
    </D>
  );
}

/* ─── look-closely ────────────────────────────────────────────────────── */
function OneClaim() {
  const s = ["Leaves are green.", "They make food from sunlight.", "Leaves are the best part!"];
  return (
    <D h={206}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">AN EXAMPLE REPLY · PICK ONE CLAIM</text>
      <g style={fx("ld-pop", 0)}><Buddy x={20} y={40} /></g>
      {s.map((t, i) => (
        <g key={t} style={fx("ld-pop", 0.15 + i * 0.15)}>
          <rect x={82} y={34 + i * 34} width={300} height={28} rx={7} fill={i === 1 ? "#efe9ff" : PAPER} stroke={i === 1 ? BLOCK_PURPLE : EDGE} strokeWidth={i === 1 ? 2.4 : 1.6} />
          <text x={94} y={53 + i * 34} fontSize={12.5} fontWeight="700" fill={INK}>{t}</text>
        </g>
      ))}
      <TagPill cx={432} y={70} label="one claim" color={BLOCK_PURPLE} />
      <Caption cx={250} y={160} text="check one claim at a time, not the whole reply" />
      <Caption cx={250} y={180} text="an opinion like 'the best part' is not a fact the notes can check" fs={11} />
    </D>
  );
}

function ThreeVerdicts() {
  const rows: [string, string, string][] = [
    ["Leaves are green.", "Supported", OPEN_GREEN],
    ["Leaves are blue.", "Contradicted", COVER_RED],
    ["Leaves smell sweet.", "Not in the notes", MUTED],
  ];
  return (
    <D h={226}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">AN EXAMPLE NOTE · THREE CLAIMS</text>
      <g style={fx("ld-pop", 0)}><Card x={20} y={30} w={460} label="EXAMPLE NOTE" text="Leaves are green because they hold chlorophyll." /></g>
      {rows.map(([claim, v, c], i) => (
        <g key={claim} style={fx("ld-pop", 0.25 + i * 0.15)}>
          <text x={30} y={110 + i * 30} fontSize={13} fontWeight="700" fill={INK}>{`“${claim}”`}</text>
          <TagPill cx={400} y={98 + i * 30} label={v} color={c} />
        </g>
      ))}
      <Caption cx={250} y={212} text="opposite is contradicted; not there at all is not in the notes" />
    </D>
  );
}

function CheckerSteps() {
  // 8.4a: the board asks only for what is a real decision; the entry still has four parts
  const steps = [
    { s: "the claim", who: "the one sentence", you: false },
    { s: "what notes say", who: "YOU PICK", you: true },
    { s: "the proof note", who: "YOU TAP", you: true },
    { s: "why", who: "follows your pick", you: false },
  ];
  return (
    <D h={180}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">A CHECK · FOUR PARTS</text>
      {steps.map(({ s, who, you }, i) => (
        <g key={s} style={fx("ld-pop", i * 0.15)}>
          <rect x={20 + i * 118} y={40} width={106} height={66} rx={10} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={you ? 3 : 1.4} strokeDasharray={you ? undefined : "5 4"} />
          <text x={73 + i * 118} y={62} textAnchor="middle" fontSize={18} fontWeight="900" fill={BLOCK_PURPLE}>{i + 1}</text>
          <text x={73 + i * 118} y={82} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>{s}</text>
          <text x={73 + i * 118} y={98} textAnchor="middle" fontSize={9.5} fontWeight={you ? "900" : "700"} fill={you ? BLOCK_PURPLE : MUTED}>{who}</text>
        </g>
      ))}
      <Caption cx={250} y={140} text="you pick what the notes say and tap the note; the rest follows" />
      <Caption cx={250} y={162} text="one reply at a time · wrong? look again first" fs={11} />
    </D>
  );
}

/* ─── make-sense ──────────────────────────────────────────────────────── */
function SameAiNotProof() {
  return (
    <D h={214}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">ASKING THE SAME BUDDY TWICE · AN EXAMPLE</text>
      <g style={fx("ld-pop", 0)}>
        <Buddy x={30} y={44} />
        <Bub x={90} y={40} w={170} lines={["Leaves are blue."]} who="buddy" fs={12} />
        <Bub x={90} y={84} w={170} lines={["Yes, leaves are blue."]} who="buddy" fs={12} />
      </g>
      <TagPill cx={175} y={138} label="not a check" color={COVER_RED} />
      <g style={fx("ld-pop", 0.4)}>
        <Card x={290} y={40} w={190} label="CHECK WITH" text="the notes, a trusted book, or a teacher" tone={OPEN_GREEN} />
      </g>
      <Caption cx={250} y={190} text="your buddy agreeing with itself is not a second source" />
    </D>
  );
}

function CitationMustSupport() {
  return (
    <D h={214}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">A CLAIM AND ITS PROOF · AN EXAMPLE</text>
      <g style={fx("ld-pop", 0)}><Card x={20} y={32} w={200} label="CLAIM" text="Leaves make food from sunlight." /></g>
      <g style={fx("ld-pop", 0.25)}><Card x={260} y={32} w={220} label="PROOF ✗ · ABOUT SOMETHING ELSE" text="Roots hold a plant in the soil." tone={COVER_RED} /></g>
      <g style={fx("ld-pop", 0.45)}><Card x={260} y={104} w={220} label="PROOF ✓ · ABOUT THIS CLAIM" text="Leaves use sunlight to make food." tone={OPEN_GREEN} /></g>
      <Caption cx={250} y={186} text="proof must be there AND be about the claim" />
      <Caption cx={250} y={204} text="when the notes aren't enough, ask a teacher" fs={11} />
    </D>
  );
}

function CheckLogExample() {
  const rows: [string, number][] = [["Claim", 260], ["Notes say", 120], ["Proof", 200], ["Why", 160]];
  return (
    <D h={196}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">A CHECK LOG ENTRY · AN EXAMPLE</text>
      <rect x={20} y={32} width={460} height={110} rx={10} fill={PAPER} stroke={OPEN_GREEN} strokeWidth={2.2} />
      {rows.map(([r, w], i) => (
        <g key={r} style={fx("ld-pop", i * 0.12)}>
          <text x={36} y={56 + i * 24} fontSize={12} fontWeight="900" fill={BLOCK_PURPLE}>{r}</text>
          <rect x={124} y={46 + i * 24} width={w} height={10} rx={5} fill="#ece8f7" />
        </g>
      ))}
      <circle cx={450} cy={87} r={16} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2.4} />
      <text x={450} y={94} textAnchor="middle" fontSize={20} fontWeight="900" fill={OPEN_GREEN}>✓</text>
      <Caption cx={250} y={166} text="every claim you check goes in, right ones too" />
      <Caption cx={250} y={186} text="checking a right answer is good work" fs={11} />
    </D>
  );
}

function WrongProofHandoff() {
  const rows = ["Claim", "Notes say", "Proof", "Why"];
  return (
    <D h={190}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">A CHECK LOG ENTRY · SOMETHING IS WRONG</text>
      <rect x={20} y={32} width={460} height={110} rx={10} fill={PAPER} stroke={EDGE} strokeWidth={1.8} />
      {rows.map((r, i) => (
        <g key={r} style={fx("ld-pop", i * 0.12)}>
          <text x={36} y={56 + i * 24} fontSize={12} fontWeight="900" fill={BLOCK_PURPLE}>{r}</text>
          <rect x={120} y={46 + i * 24} width={300} height={10} rx={5} fill="#ece8f7" />
        </g>
      ))}
      <text x={450} y={98} textAnchor="middle" fontSize={26} fontWeight="900" fill={AMBER}>?</text>
      <Caption cx={250} y={166} text="find the part that is wrong, repair it, then resubmit" />
    </D>
  );
}

function CheckMineHandoff() {
  const steps = ["ask your buddy", "pick one claim", "check it", "send to teacher"];
  return (
    <D h={170}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">YOUR OWN BUDDY · ONE CLAIM</text>
      {steps.map((s, i) => (
        <g key={s} style={fx("ld-pop", i * 0.15)}>
          <rect x={20 + i * 118} y={44} width={106} height={50} rx={10} fill={PAPER} stroke={i === 3 ? OPEN_GREEN : BLOCK_PURPLE} strokeWidth={2.2} />
          <text x={73 + i * 118} y={74} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>{s}</text>
        </g>
      ))}
      <Caption cx={250} y={128} text="your teacher looks at it; software does not mark it" />
      <Caption cx={250} y={148} text="no claim in the reply? then there is nothing to check, and that is fine" fs={11} />
    </D>
  );
}

/* ─── recap: read, never claim ────────────────────────────────────────── */
const VERDICT_WORD: Record<string, string> = { supported: "supported", contradicted: "contradicted", "not-in-notes": "not in the notes" };

function MyCheck({ projectId }: { projectId?: string }) {
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const lab = readLab<CheckMineLab>(projectId ?? L4, "check-mine", { draft: { evidence: [] } });
  const f = lab.submittedFactId && state ? state.facts.find((x) => x.id === lab.submittedFactId) : undefined;
  const lines: string[] = !state
    ? buddyUnreadLines(load)
    : !f
    ? ["No check submitted here yet."]
    : [
        `You checked one claim: ${VERDICT_WORD[String(f.data.verdict)] ?? "checked"}.`,
        f.review ? (f.review.mark === "looks-right" ? "Your teacher looked: looks right." : "Your teacher wants to talk about it.") : "It is waiting for your teacher.",
        "Not counted: this was a simulation preview.",
      ];
  const rows = lines.flatMap((l, li) => wrap(l, 46).map((t) => ({ t, last: li === lines.length - 1 })));
  return (
    <D h={56 + rows.length * 22 + 16}>
      <Buddy x={20} y={20} />
      <text x={84} y={40} fontSize={11} fontWeight="900" fill={MUTED} letterSpacing=".06em">FROM YOUR SAVED BUDDY</text>
      {rows.map((r, i) => <text key={i} x={84} y={66 + i * 22} fontSize={13.5} fontWeight="700" fill={r.last && f ? AMBER : INK}>{r.t}</text>)}
    </D>
  );
}

function PracticeStatusL4({ projectId }: { projectId?: string }) {
  const lid = projectId ?? L4;
  const { load } = useBuddyState();
  const crewAnswered = [0, 1, 2].every((i) => { const a = getQuizAnswer(quizKey(lid, "crew-check", i)); return !!a && (a.correct || a.revealed); });
  const three = readLab<CheckThreeLab>(lid, "check-three", { checks: {}, wrong: [] });
  const threeDone = claimBoardDone(three);
  const wrong = readLab<WrongProofLab>(lid, "wrong-proof", { repair: { evidence: [] }, wrong: [] });
  const mine = readLab<CheckMineLab>(lid, "check-mine", { draft: { evidence: [] } });
  // submitted means the server has it, not just this device
  const mineDone = !!mine.submittedFactId && load.kind === "ok" && load.state.facts.some((f) => f.id === mine.submittedFactId);
  const rows: [string, string, boolean][] = [
    ["Check three replies", threeDone ? "all three checked here" : "not done here", threeDone],
    ["Repair a wrong proof", wrong.resubmitted ? "repaired and resubmitted here" : "not done here", !!wrong.resubmitted],
    ["Claims and proof", crewAnswered ? "quick questions answered here" : "not done here", crewAnswered],
    ["Check my own buddy", mineDone ? "submitted for your teacher" : "not done here", mineDone],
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

export const VOICE_L4_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "voice-l4-paper-claims": PaperClaims,
  "voice-l4-one-claim": OneClaim,
  "voice-l4-three-verdicts": ThreeVerdicts,
  "voice-l4-checker-steps": CheckerSteps,
  "voice-l4-same-ai": SameAiNotProof,
  "voice-l4-citation": CitationMustSupport,
  "voice-l4-check-log": CheckLogExample,
  "voice-l4-wrong-proof": WrongProofHandoff,
  "voice-l4-check-mine": CheckMineHandoff,
  "voice-l4-my-check": MyCheck,
  "voice-l4-practice-status": PracticeStatusL4,
  "voice-l4-parent-line": ParentLinePreview,
};
