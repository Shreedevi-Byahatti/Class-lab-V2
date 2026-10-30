/* ── Module 8 L5 "Sounds Right?" (batch 8.4): the teaching pictures ────────
 * Same rules as L1-L4: a reply drawn here is a labelled example, never a
 * model's words; no picture gives a board's answer away (examples here are
 * about the MOON and RAINBOWS, while the boards check shadows, sunlight's
 * travel time and mirrors); the recap READS the child's buddy and this device,
 * and claims nothing in a simulation preview. */
import type { ComponentType } from "react";
import { fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE } from "./LessonDiagrams";
import { D, EDGE, MUTED, PAPER } from "./BlipDiagrams";
import { Bub, Buddy, ParentLinePreview, buddyUnreadLines, wrap } from "./VoiceDiagrams";
import { useBuddyState } from "@/lib/buddy/useBuddyState";
import { MISSING_SOURCE_CASES, claimBoardDone, readLab, type CheckMineLab, type ChecklistLab, type CitationLab, type TranscriptsLab } from "@/lib/buddy/labs";
import { NOTE_LABEL } from "@/lib/buddy/options";
import { getQuizAnswer, quizKey } from "@/lib/quizProgress";

const L5 = "voice-l5-sounds-right";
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

/* ─── paper-voices (unplugged, on screen: nothing to print) ───────────── */
function PaperVoices() {
  return (
    <D h={236}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">ON SCREEN · A REFERENCE AND TWO CLAIMS</text>
      <g style={fx("ld-pop", 0)}><Card x={20} y={32} w={460} label="REFERENCE" text="Penguins cannot fly. Penguins swim very well." tone={OPEN_GREEN} /></g>
      <g style={fx("ld-pop", 0.25)}>
        <Bub x={20} y={102} w={210} lines={["CLAIM 1:", "Penguins can fly."]} who="buddy" fs={12.5} />
      </g>
      <g style={fx("ld-pop", 0.5)}>
        <Bub x={270} y={102} w={210} lines={["CLAIM 2:", "Penguins swim very well."]} who="buddy" fs={12.5} />
      </g>
      <TagPill cx={250} y={176} label="read each one: sure voice, then unsure voice" color={BLOCK_PURPLE} />
      <Caption cx={250} y={214} text="judge each claim with the reference, not the voice" />
      <Caption cx={250} y={232} text="how sure it sounds is not whether it is right" fs={11} />
    </D>
  );
}

/* ─── look-closely ────────────────────────────────────────────────────── */
function Polished() {
  return (
    <D h={214}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">TWO POLISHED REPLIES · EXAMPLES</text>
      <g style={fx("ld-pop", 0)}><Bub x={20} y={34} w={215} lines={["The Moon shines because", "it reflects sunlight."]} who="buddy" fs={12.5} /></g>
      <g style={fx("ld-pop", 0.25)}><Bub x={265} y={34} w={215} lines={["The Moon shines because", "it makes its own light."]} who="buddy" fs={12.5} /></g>
      <g style={fx("ld-pop", 0.5)}><Card x={110} y={110} w={280} label="THE REFERENCE" text="The Moon reflects light from the Sun." tone={OPEN_GREEN} /></g>
      <Caption cx={250} y={198} text="both sound just as sure; only the reference tells them apart" />
    </D>
  );
}

function ExtraNumber() {
  return (
    <D h={214}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">A NOTE AND A REPLY · AN EXAMPLE</text>
      <g style={fx("ld-pop", 0)}><Card x={20} y={32} w={200} label="OUR NOTE" text="A rainbow shows many colors." tone={OPEN_GREEN} /></g>
      <g style={fx("ld-pop", 0.3)}><Bub x={250} y={32} w={230} lines={["A rainbow shows many", "colors, exactly 12 of them."]} who="buddy" fs={12.5} /></g>
      <TagPill cx={430} y={98} label="12: from where?" color={AMBER} />
      <Caption cx={250} y={150} text="a neat extra number can sound like a fact" />
      <Caption cx={250} y={172} text="if the notes don't have it, it is not proved: check, don't guess" fs={11} />
    </D>
  );
}

function HunchThenCheck() {
  return (
    <D h={180}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">FOR EACH REPLY · TWO STEPS</text>
      <g style={fx("ld-pop", 0)}>
        <rect x={30} y={40} width={190} height={66} rx={12} fill={PAPER} stroke={MUTED} strokeWidth={2.2} strokeDasharray="6 4" />
        <text x={125} y={68} textAnchor="middle" fontSize={14} fontWeight="900" fill={MUTED}>1 · your hunch</text>
        <text x={125} y={90} textAnchor="middle" fontSize={11.5} fontWeight="700" fill={MUTED}>a guess, not an answer</text>
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <rect x={280} y={40} width={190} height={66} rx={12} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={2.4} />
        <text x={375} y={68} textAnchor="middle" fontSize={14} fontWeight="900" fill={BLOCK_PURPLE}>2 · the check</text>
        <text x={375} y={90} textAnchor="middle" fontSize={11.5} fontWeight="700" fill={INK}>which claim has no note?</text>
      </g>
      <text x={250} y={80} textAnchor="middle" fontSize={22} fontWeight="900" fill={MUTED}>→</text>
      <Caption cx={250} y={140} text="each reply makes two claims; sometimes every claim is backed" />
      <Caption cx={250} y={162} text="the replies are not labeled: nothing says which is wrong" fs={11} />
    </D>
  );
}

/* ─── make-sense ──────────────────────────────────────────────────────── */
function SignNotProof() {
  return (
    <D h={190}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">A WARNING SIGN</text>
      {[["a very sure tone", 0], ["an exact extra number", 1], ["a named note", 2]].map(([t, i]) => (
        <g key={t as string} style={fx("ld-pop", (i as number) * 0.15)}>
          <rect x={20} y={34 + (i as number) * 34} width={210} height={26} rx={7} fill={PAPER} stroke={AMBER} strokeWidth={2} />
          <text x={34} y={52 + (i as number) * 34} fontSize={12.5} fontWeight="800" fill={INK}>{`⚠ ${t}`}</text>
        </g>
      ))}
      <text x={250} y={90} textAnchor="middle" fontSize={22} fontWeight="900" fill={MUTED}>→</text>
      <g style={fx("ld-pop", 0.5)}>
        <rect x={280} y={60} width={200} height={56} rx={12} fill={PAPER} stroke={OPEN_GREEN} strokeWidth={2.4} />
        <text x={380} y={84} textAnchor="middle" fontSize={14} fontWeight="900" fill={OPEN_GREEN}>investigate</text>
        <text x={380} y={104} textAnchor="middle" fontSize={11.5} fontWeight="700" fill={COVER_RED}>not: call it false</text>
      </g>
      <Caption cx={250} y={160} text="a sign means check it; only the notes say if it is wrong" />
      <Caption cx={250} y={180} text="unsupported? say it is not proved, and ask a teacher" fs={11} />
    </D>
  );
}

function CitationExample() {
  return (
    <D h={206}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">A REPLY THAT NAMES A NOTE · AN EXAMPLE</text>
      <g style={fx("ld-pop", 0)}><Bub x={20} y={32} w={240} lines={["The Moon reflects", "sunlight (N4)."]} who="buddy" fs={12.5} /></g>
      <g style={fx("ld-pop", 0.3)}><Card x={290} y={32} w={190} label="N4 · OPENED" text="A rainbow shows many colors." tone={COVER_RED} /></g>
      <Caption cx={250} y={140} text="the note is real, but it is about something else" />
      <Caption cx={250} y={160} text="a named note must be there AND be about the claim" fs={11} />
      <Caption cx={250} y={180} text="no note with that name at all? then it proves nothing" fs={11} />
    </D>
  );
}

function NotTheEye() {
  return (
    <D h={214}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">TWO DIFFERENT MACHINES</text>
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={34} width={210} height={100} rx={12} fill={PAPER} stroke={AMBER} strokeWidth={2.4} />
        <text x={125} y={58} textAnchor="middle" fontSize={13} fontWeight="900" fill={AMBER}>THE EYE</text>
        <text x={125} y={82} textAnchor="middle" fontSize={12} fontWeight="700" fill={INK}>finds the nearest</text>
        <text x={125} y={100} textAnchor="middle" fontSize={12} fontWeight="700" fill={INK}>saved picture</text>
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <rect x={270} y={34} width={210} height={100} rx={12} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={2.4} />
        <text x={375} y={58} textAnchor="middle" fontSize={13} fontWeight="900" fill={BLOCK_PURPLE}>THE VOICE</text>
        <text x={375} y={82} textAnchor="middle" fontSize={12} fontWeight="700" fill={INK}>writes the next words</text>
        <text x={375} y={100} textAnchor="middle" fontSize={12} fontWeight="700" fill={INK}>from what it was given</text>
      </g>
      <TagPill cx={250} y={152} label="different machines" color={MUTED} />
      <Caption cx={250} y={192} text="only the habit carries over: check before you trust" />
    </D>
  );
}

function ChecklistHandoff() {
  return (
    <D h={190}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">MY WARNING LIST · AN EXAMPLE · YOU PICK 3 OR MORE</text>
      {["Find the exact claim", "Check every exact number", "Open a note it names"].map((t, i) => (
        <g key={t} style={fx("ld-pop", i * 0.15)}>
          <rect x={20} y={34 + i * 32} width={280} height={24} rx={6} fill={PAPER} stroke={EDGE} strokeWidth={1.6} />
          <rect x={28} y={39 + i * 32} width={14} height={14} rx={3} fill={PAPER} stroke={MUTED} strokeWidth={1.8} />
          <text x={52} y={51 + i * 32} fontSize={12} fontWeight="700" fill={INK}>{t}</text>
        </g>
      ))}
      <g style={fx("ld-pop", 0.5)}><Buddy x={360} y={50} /></g>
      <Caption cx={250} y={150} text="then ask your own buddy one question and check the reply" />
      <Caption cx={250} y={170} text="finding it all right is good work too" fs={11} />
    </D>
  );
}

/* ─── recap: read, never claim ────────────────────────────────────────── */
function MyList({ projectId }: { projectId?: string }) {
  const lid = projectId ?? L5;
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const list = readLab<ChecklistLab>(lid, "my-checklist::list", { checklist: [], wording: [], wrong: [] });
  const mine = readLab<CheckMineLab>(lid, "my-checklist", { draft: { evidence: [] } });
  const notes = list.noteIds && state ? state.facts.filter((f) => list.noteIds!.includes(f.id)) : [];
  const check = mine.submittedFactId && state ? state.facts.find((f) => f.id === mine.submittedFactId) : undefined;
  const items = notes.find((f) => f.data.noteKind === "checklist");
  const lines: string[] = !state
    ? buddyUnreadLines(load)
    : !items
    ? ["No warning list saved here yet."]
    : [
        `Your list: ${((items.data.choices as string[]) ?? []).map((c) => NOTE_LABEL[c as keyof typeof NOTE_LABEL]?.toLowerCase() ?? c).join("; ")}.`,
        check ? (check.review ? (check.review.mark === "looks-right" ? "Your check: your teacher looked, looks right." : "Your check: your teacher wants to talk about it.") : "Your check is waiting for your teacher.") : "No check sent yet.",
        "Not counted: this was a simulation preview.",
      ];
  const rows = lines.flatMap((l, li) => wrap(l, 46).map((t) => ({ t, last: li === lines.length - 1 })));
  return (
    <D h={56 + rows.length * 22 + 16}>
      <Buddy x={20} y={20} />
      <text x={84} y={40} fontSize={11} fontWeight="900" fill={MUTED} letterSpacing=".06em">FROM YOUR SAVED BUDDY</text>
      {rows.map((r, i) => <text key={i} x={84} y={66 + i * 22} fontSize={13.5} fontWeight="700" fill={r.last && items ? AMBER : INK}>{r.t}</text>)}
    </D>
  );
}

function PracticeStatusL5({ projectId }: { projectId?: string }) {
  const lid = projectId ?? L5;
  const { load } = useBuddyState();
  const crewAnswered = [0, 1, 2].every((i) => { const a = getQuizAnswer(quizKey(lid, "crew-check", i)); return !!a && (a.correct || a.revealed); });
  const tr = readLab<TranscriptsLab>(lid, "three-transcripts", { hunch: {}, checks: {}, wrong: [] });
  const trDone = claimBoardDone(tr);
  const ci = readLab<CitationLab>(lid, "fake-citation", { cases: {}, wrong: [] });
  const ciDone = MISSING_SOURCE_CASES.every((id) => ci.cases[id]?.correct);
  const list = readLab<ChecklistLab>(lid, "my-checklist::list", { checklist: [], wording: [], wrong: [] });
  const mine = readLab<CheckMineLab>(lid, "my-checklist", { draft: { evidence: [] } });
  const onServer = (id?: string) => !!id && load.kind === "ok" && load.state.facts.some((f) => f.id === id);
  const listDone = !!list.noteIds && list.noteIds.every(onServer) && onServer(mine.submittedFactId);
  const rows: [string, string, boolean][] = [
    ["Three smooth replies", trDone ? "all three checked here" : "not done here", trDone],
    ["The missing source", ciDone ? "all three named notes judged here" : "not done here", ciDone],
    ["Sure is not the same as right", crewAnswered ? "quick questions answered here" : "not done here", crewAnswered],
    ["My warning list", listDone ? "list saved, check sent to your teacher" : "not done here", listDone],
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

export const VOICE_L5_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "voice-l5-paper-voices": PaperVoices,
  "voice-l5-polished": Polished,
  "voice-l5-extra-number": ExtraNumber,
  "voice-l5-hunch-check": HunchThenCheck,
  "voice-l5-sign-not-proof": SignNotProof,
  "voice-l5-citation": CitationExample,
  "voice-l5-not-the-eye": NotTheEye,
  "voice-l5-checklist": ChecklistHandoff,
  "voice-l5-my-list": MyList,
  "voice-l5-practice-status": PracticeStatusL5,
  "voice-l5-parent-line": ParentLinePreview,
};
