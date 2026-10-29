/* ── Module 8 L3 "Give It Context" (batch 8.3): the teaching pictures ───────
 * Same rules as L1/L2: a reply drawn here is a labeled example, never a
 * model's words; private details are shown only as FICTIONAL, blanked cards;
 * no picture gives a board's answer away; the recap READS the child's buddy
 * and this device, and claims nothing in a simulation preview. */
import type { ComponentType } from "react";
import { fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE } from "./LessonDiagrams";
import { Flow, D, EDGE, MUTED, PAPER } from "./BlipDiagrams";
import { Bub, Buddy, ParentLinePreview, buddyUnreadLines, wrap } from "./VoiceDiagrams";
import { useBuddyState } from "@/lib/buddy/useBuddyState";
import { readLab, type ConflictLab, type InOutLab, type PackLab } from "@/lib/buddy/labs";
import { getQuizAnswer, quizKey } from "@/lib/quizProgress";
import SIM from "@/data/buddy/voice-l3-sim.json";

const L3 = "voice-l3-context";
const AMBER = "#ea580c";

function NoteCard({ x, y, w, label, text, tone = OPEN_GREEN }: { x: number; y: number; w: number; label: string; text: string; tone?: string }) {
  const lines = wrap(text, Math.floor((w - 20) / 6.9));
  return (
    <g>
      <rect x={x} y={y} width={w} height={30 + lines.length * 16} rx={9} fill={PAPER} stroke={tone} strokeWidth={2.2} />
      <text x={x + 10} y={y + 17} fontSize={10} fontWeight="900" fill={tone} letterSpacing=".06em">{label}</text>
      {lines.map((l, i) => <text key={i} x={x + 10} y={y + 35 + i * 16} fontSize={12.5} fontWeight="700" fill={INK}>{l}</text>)}
    </g>
  );
}

/* ─── look-closely ────────────────────────────────────────────────────── */
function ContextIs() {
  return (
    <D h={214}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">THE SAME QUESTION · TWO BUDDIES · AN EXAMPLE</text>
      <g style={fx("ld-pop", 0)}><Bub x={150} y={32} w={200} lines={["What is xylem?"]} who="learner" fs={13} /></g>
      <g style={fx("ld-pop", 0.3)}>
        <Buddy x={30} y={96} label="no notes" />
        <Bub x={90} y={98} w={150} lines={["Our notes", "don't say."]} who="buddy" fs={12} />
      </g>
      <g style={fx("ld-pop", 0.5)}>
        <Buddy x={262} y={96} label="given notes" tone={OPEN_GREEN} />
        <Bub x={322} y={98} w={160} lines={["Thin tubes that", "carry water up."]} who="buddy" fs={12} />
      </g>
      <Caption cx={250} y={204} text="context: information you give the buddy for THIS conversation" />
    </D>
  );
}

function HelpVsPrivate() {
  return (
    <D h={214}>
      <g style={fx("ld-pop", 0)}>
        <text x={20} y={22} fontSize={10.5} fontWeight="900" fill={OPEN_GREEN} letterSpacing=".06em">HELPS THE JOB</text>
        <NoteCard x={20} y={32} w={220} label="NOTE" text="Roots take in water and minerals from the soil." />
      </g>
      <g style={fx("ld-pop", 0.35)}>
        <text x={260} y={22} fontSize={10.5} fontWeight="900" fill={COVER_RED} letterSpacing=".06em">STAYS PRIVATE</text>
        {["HOME ADDRESS", "PASSWORD"].map((k, i) => (
          <g key={k}>
            <rect x={260} y={32 + i * 60} width={220} height={48} rx={9} fill={PAPER} stroke={COVER_RED} strokeWidth={2.2} />
            <text x={272} y={50 + i * 60} fontSize={10} fontWeight="900" fill={COVER_RED} letterSpacing=".06em">{k}</text>
            <text x={272} y={70 + i * 60} fontSize={14} fontWeight="900" fill={MUTED} letterSpacing=".2em">• • • • • •</text>
          </g>
        ))}
      </g>
      <Caption cx={250} y={194} text="give the buddy notes for the job, never private details" />
    </D>
  );
}

function PackHandoff() {
  const s = SIM.content.packet.sentences.slice(0, 5);
  return (
    <D h={224}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">{`${SIM.content.packet.title.toUpperCase()} · PICK WHAT THE JOB NEEDS`}</text>
      {s.map((n, i) => (
        <g key={n.id} style={fx("ld-pop", i * 0.1)}>
          <rect x={20} y={32 + i * 30} width={460} height={24} rx={6} fill={PAPER} stroke={EDGE} strokeWidth={1.6} />
          <rect x={28} y={37 + i * 30} width={14} height={14} rx={3} fill={PAPER} stroke={MUTED} strokeWidth={1.8} />
          <text x={50} y={49 + i * 30} fontSize={11.5} fontWeight="700" fill={INK}><tspan fontWeight="900" fill={BLOCK_PURPLE}>{n.id}</tspan>{` ${n.text.length > 58 ? `${n.text.slice(0, 56)}…` : n.text}`}</text>
        </g>
      ))}
      <Caption cx={250} y={198} text="tick at least three notes, and say why each one helps" />
      <Caption cx={250} y={216} text="a note about something else needs a reason, or comes out" fs={11} />
    </D>
  );
}

/* ─── paper-sort (unplugged): nothing to print, the facts are on the screen ── */
const SORT_FACTS = [
  "Roots take in water from the soil.",
  "Leaves use sunlight to make food.",
  "A stem carries water up to the leaves.",
  "The cafeteria serves pizza on Friday.",
  "The soccer team won 3 to 1.",
  "A volcano can erupt with hot lava.",
  "Home address: 12 Pine Street.",
  "Password: purple-tiger-42.",
];
function PaperSort() {
  return (
    <D h={290}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">EIGHT FACTS · ALL DETAILS ARE MADE UP</text>
      {SORT_FACTS.map((t, i) => (
        <g key={t} style={fx("ld-pop", i * 0.08)}>
          <rect x={20} y={32 + i * 28} width={460} height={24} rx={6} fill={PAPER} stroke={EDGE} strokeWidth={1.6} />
          <circle cx={36} cy={44 + i * 28} r={9} fill="#ede9fe" />
          <text x={36} y={48.5 + i * 28} textAnchor="middle" fontSize={11.5} fontWeight="900" fill={BLOCK_PURPLE}>{i + 1}</text>
          <text x={54} y={49 + i * 28} fontSize={12} fontWeight="700" fill={INK}>{t}</text>
        </g>
      ))}
      <Caption cx={250} y={278} text="read them aloud, then sort them in your group" fs={11.5} />
    </D>
  );
}

/* the three boxes the groups draw on paper or a whiteboard (no facts shown) */
function PaperBoxes() {
  const piles: [string, string][] = [["USEFUL", OPEN_GREEN], ["NOT NEEDED", MUTED], ["NEVER SHARE", COVER_RED]];
  return (
    <D h={200}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">DRAW THREE BOXES · WRITE THE NUMBERS IN</text>
      {piles.map(([k, c], i) => (
        <g key={k} style={fx("ld-pop", i * 0.2)}>
          <rect x={20 + i * 156} y={36} width={146} height={110} rx={10} fill={PAPER} stroke={c} strokeWidth={2.2} />
          <text x={93 + i * 156} y={58} textAnchor="middle" fontSize={11} fontWeight="900" fill={c} letterSpacing=".05em">{k}</text>
          <text x={93 + i * 156} y={104} textAnchor="middle" fontSize={18} fontWeight="900" fill={MUTED} letterSpacing=".2em">1 · 2 · 3</text>
        </g>
      ))}
      <Caption cx={250} y={176} text="tell your group why for every fact you leave out" />
    </D>
  );
}

/* ─── make-sense ──────────────────────────────────────────────────────── */
function ExactVsAdded() {
  return (
    <D h={214}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">THE NOTE · AND AN EXAMPLE REPLY</text>
      <g style={fx("ld-pop", 0)}><NoteCard x={20} y={32} w={210} label="OUR NOTE · S2" text="Roots take in water and minerals from the soil." /></g>
      <g style={fx("ld-pop", 0.35)}><Bub x={250} y={32} w={230} lines={["Roots take in water and", "minerals from the soil, and", "they grow 2 meters deep."]} who="buddy" fs={12} /></g>
      <TagPill cx={300} y={108} label="from the note" color={OPEN_GREEN} />
      <TagPill cx={430} y={108} label="added" color={AMBER} />
      <Caption cx={250} y={160} text="the note's exact words, or something the buddy added?" />
      <Caption cx={250} y={182} text="an added claim might be true or false: our notes can't tell you" fs={11} />
    </D>
  );
}

function NotesNotMagic() {
  return (
    <D h={200}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">NOTES ARE NOT MAGIC</text>
      {[["NOTES CAN BE INCOMPLETE", "they may not cover the question"], ["NOTES CAN BE WRONG", "a note can carry a mistake"], ["SO SAY IT", "our notes don't say"]].map(([k, v], i) => (
        <g key={k} style={fx("ld-pop", i * 0.2)}>
          <rect x={20} y={34 + i * 50} width={460} height={40} rx={10} fill={PAPER} stroke={i === 2 ? OPEN_GREEN : EDGE} strokeWidth={2} />
          <text x={34} y={58 + i * 50} fontSize={11} fontWeight="900" fill={i === 2 ? OPEN_GREEN : MUTED} letterSpacing=".05em">{k}</text>
          <text x={250} y={58 + i * 50} fontSize={13} fontWeight="700" fill={INK}>{v}</text>
        </g>
      ))}
      <Caption cx={250} y={192} text="giving notes helps, but it never guarantees the reply is right" />
    </D>
  );
}

function InOutHandoff() {
  return (
    <D h={210}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">TWO QUESTIONS · TWO FRESH CHATS · YOUR NOTES</text>
      <g style={fx("ld-pop", 0)}><Bub x={20} y={34} w={220} lines={["A question your", "notes cover"]} who="learner" fs={12.5} /></g>
      <g style={fx("ld-pop", 0.2)}><Bub x={260} y={34} w={220} lines={["A question your", "notes don't cover"]} who="learner" fs={12.5} /></g>
      {[130, 370].map((cx, i) => (
        <g key={cx} style={fx("ld-pop", 0.4 + i * 0.1)}>
          <rect x={cx - 100} y={104} width={200} height={42} rx={11} fill={PAPER} stroke={MUTED} strokeWidth={2} strokeDasharray="6 5" />
          <text x={cx} y={131} textAnchor="middle" fontSize={18} fontWeight="900" fill={MUTED}>?</text>
        </g>
      ))}
      <Caption cx={250} y={176} text="mark each sentence: from our notes, added, or a question" />
      <Caption cx={250} y={196} text="nothing added is a fine answer, never forced" fs={11} />
    </D>
  );
}

/** The handoff shows the METHOD on a made-up pair about leaves, never the
 *  board's own notes: the board's first question is which of its notes was
 *  planted, so drawing that pair here would hand the answer over. */
const EXAMPLE_PAIR = [
  { id: "NOTE A", text: "Leaves are green because they contain chlorophyll." },
  { id: "NOTE B", text: "Leaves are blue because they hold sky water." },
];
function ConflictHandoff() {
  return (
    <D h={214}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">AN EXAMPLE · NOT THE NOTES ON YOUR BOARD</text>
      {EXAMPLE_PAIR.map((x, i) => (
        <g key={x.id} style={fx("ld-pop", i * 0.25)}>
          <NoteCard x={20 + i * 250} y={34} w={210} label={x.id} text={x.text} tone={EDGE} />
        </g>
      ))}
      <text x={250} y={78} textAnchor="middle" fontSize={22} fontWeight="900" fill={COVER_RED}>≠</text>
      <g style={fx("ld-pop", 0.6)}>
        <rect x={150} y={124} width={200} height={34} rx={9} fill={PAPER} stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={250} y={146} textAnchor="middle" fontSize={12.5} fontWeight="800" fill={OPEN_GREEN}>the trusted source</text>
      </g>
      <Flow d="M 250 120 L 250 104" tone={OPEN_GREEN} delay={0.7} />
      <Caption cx={250} y={196} text="find the planted note, check the trusted source, fix, check again" />
    </D>
  );
}

/* ─── recap: read, never claim ────────────────────────────────────────── */
function NotesEvidence() {
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = state ? [...state.cards].sort((a, b) => b.revision - a.revision)[0] : undefined;
  const f = (card?.fields ?? {}) as { sentenceIds?: string[]; packetId?: string; packetVersion?: string };
  const lines: string[] = !state
    ? buddyUnreadLines(load)
    : !card
    ? ["No Buddy Card saved yet."]
    : [
        `Your newest card is card ${card.revision}.`,
        `Its notes: ${(f.sentenceIds ?? []).length} sentences from ${f.packetId ?? "?"} (${f.packetVersion ?? "?"}).`,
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

function PracticeStatusL3({ projectId }: { projectId?: string }) {
  const lid = projectId ?? L3;
  const crewAnswered = [0, 1, 2].every((i) => { const a = getQuizAnswer(quizKey(lid, "crew-check", i)); return !!a && (a.correct || a.revealed); });
  const pack = readLab<PackLab>(lid, "pack-notes", { reasons: {} });
  const io = readLab<InOutLab>(lid, "in-and-out", { runs: {}, marks: {} });
  const cf = readLab<ConflictLab>(lid, "conflict-notes", { wrong: [], runs: [] });
  // the board's own rule (8.4a): both replies' marks SAVED on the server, or a
  // refusal kept as "refused"; marks only on this device do not count
  const { load } = useBuddyState();
  const onServer = (id?: string) => !!id && load.kind === "ok" && load.state.facts.some((f) => f.id === id && f.kind === "marking");
  const ioDone = (["covered", "missing"] as const).every((k) => !!io.runs[k]?.refusedActionId || onServer(io.saved?.[k]));
  const cfDone = cf.odd === "S5B" && cf.runs.some((r) => r.choice === "keep-a" && r.correct) && cf.audit === "opposite";
  const rows: [string, string, boolean][] = [
    ["Pack notes for the job", pack.savedRevision ? `notes saved on card ${pack.savedRevision}` : "not done here", !!pack.savedRevision],
    ["Tell notes from added", ioDone ? "both replies marked and saved" : "not done here", ioDone],
    ["Context, privacy, checks", crewAnswered ? "Context Basics answered here" : "not done here", crewAnswered],
    ["Fix notes that disagree", cfDone ? "Two Notes Disagree finished here" : "not done here", cfDone],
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

export const VOICE_L3_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "voice-l3-context-is": ContextIs,
  "voice-l3-help-vs-private": HelpVsPrivate,
  "voice-l3-pack": PackHandoff,
  "voice-l3-paper-sort": PaperSort,
  "voice-l3-paper-boxes": PaperBoxes,
  "voice-l3-exact-vs-added": ExactVsAdded,
  "voice-l3-notes-not-magic": NotesNotMagic,
  "voice-l3-in-out": InOutHandoff,
  "voice-l3-conflict": ConflictHandoff,
  "voice-l3-my-evidence": NotesEvidence,
  "voice-l3-practice-status": PracticeStatusL3,
  "voice-l3-parent-line": ParentLinePreview,
};
