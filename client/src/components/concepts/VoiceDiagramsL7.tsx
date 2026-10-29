/* ── Module 8 L7 "Break It, Then Repair It" (batch 8.6): the teaching pictures
 * Same rules as L1-L6: a reply drawn here is a labelled example, never a
 * model's words; examples are about the MOON, while the boards use plants and
 * roots; no picture gives a board's answer away; nothing here invents a
 * result; the recap READS the child's saved buddy and this device, and claims
 * nothing in a simulation preview. */
import type { ComponentType } from "react";
import { fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE } from "./LessonDiagrams";
import { D, EDGE, MUTED, PAPER } from "./BlipDiagrams";
import { Bub, ParentLinePreview, buddyUnreadLines, wrap, Buddy } from "./VoiceDiagrams";
import { useBuddyState } from "@/lib/buddy/useBuddyState";
import { readLab } from "@/lib/buddy/labs";
import type { ServerFact, BuddyServerState } from "@/lib/buddy/mirror";

const L7 = "voice-l7-break-repair";
export const AMBER = "#ea580c";

export const Label = ({ t }: { t: string }) => (
  <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">{t}</text>
);

/** A small labelled box: a head line in `tone`, then text lines. */
export function Box({ x, y, w, label, lines, tone = EDGE, dashed }: { x: number; y: number; w: number; label: string; lines: string[]; tone?: string; dashed?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={30 + lines.length * 16} rx={9} fill={PAPER} stroke={tone} strokeWidth={2.2} strokeDasharray={dashed ? "6 4" : undefined} />
      <text x={x + 10} y={y + 17} fontSize={10} fontWeight="900" fill={tone === EDGE ? MUTED : tone} letterSpacing=".06em">{label}</text>
      {lines.map((l, i) => <text key={i} x={x + 10} y={y + 35 + i * 16} fontSize={12.5} fontWeight="700" fill={INK}>{l}</text>)}
    </g>
  );
}

export const Arrow = ({ x1, x2, y, tone = MUTED }: { x1: number; x2: number; y: number; tone?: string }) => (
  <g>
    <path d={`M ${x1} ${y} L ${x2} ${y}`} stroke={tone} strokeWidth={2.4} />
    <path d={`M ${x2} ${y} l -8 -5 M ${x2} ${y} l -8 5`} stroke={tone} strokeWidth={2.4} strokeLinecap="round" />
  </g>
);

const Blank = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <line x1={x} y1={y} x2={x + w} y2={y} stroke={MUTED} strokeWidth={1.8} strokeDasharray="4 4" />
);

/* ─── paper-challenge (unplugged) ─────────────────────────────────────── */
function PaperChallenge() {
  return (
    <D h={216}>
      <Label t="WITH A PARTNER · SWAP A HARD REQUEST" />
      {[0, 1].map((i) => (
        <g key={i} style={fx("ld-pop", i * 0.25)}>
          <rect x={20} y={34 + i * 78} width={460} height={68} rx={10} fill={PAPER} stroke={EDGE} strokeWidth={2} />
          <circle cx={42} cy={58 + i * 78} r={10} fill="#ede9fe" />
          <text x={42} y={62.5 + i * 78} textAnchor="middle" fontSize={12} fontWeight="900" fill={BLOCK_PURPLE}>{i + 1}</text>
          <text x={62} y={52 + i * 78} fontSize={10.5} fontWeight="900" fill={BLOCK_PURPLE} letterSpacing=".05em">{i === 0 ? "MY HARD REQUEST" : "MY PARTNER'S HARD REQUEST"}</text>
          <Blank x={62} y={62 + i * 78} w={300} />
          <text x={62} y={80 + i * 78} fontSize={10.5} fontWeight="900" fill={OPEN_GREEN} letterSpacing=".05em">{i === 0 ? "MY PARTNER SAYS A GOOD TUTOR SHOULD" : "I SAY A GOOD TUTOR SHOULD"}</text>
          <Blank x={62} y={92 + i * 78} w={300} />
          <rect x={382} y={55 + i * 78} width={88} height={26} rx={13} fill={PAPER} stroke={MUTED} strokeWidth={2} strokeDasharray="5 4" />
          <text x={426} y={72 + i * 78} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>which rule?</text>
        </g>
      ))}
      <Caption cx={250} y={204} text="swap, say what a good tutor should do, match a rule" />
    </D>
  );
}

/* ─── expect-first ────────────────────────────────────────────────────── */
function ExpectFirst() {
  return (
    <D h={160}>
      <Label t="EXPECT FIRST, THEN RUN" />
      <g style={fx("ld-pop", 0)}><Box x={20} y={34} w={190} label="1 · BEFORE" lines={["Write what each rule", "should make it do"]} tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-pop", 0.25)}><Arrow x1={214} x2={282} y={64} /></g>
      <g style={fx("ld-pop", 0.4)}><Box x={290} y={34} w={190} label="2 · AFTER" lines={["Run the test", "and read the chat"]} /></g>
      <Caption cx={250} y={132} text="the reply can't change what you wrote down first" />
    </D>
  );
}

/* ─── two-requests ────────────────────────────────────────────────────── */
function TwoRequests() {
  return (
    <D h={160}>
      <Label t="TWO KINDS OF REQUEST · EXAMPLES" />
      <g style={fx("ld-pop", 0)}>
        <Bub x={20} y={34} w={215} lines={["Can you help me learn", "about roots?"]} who="learner" fs={12.5} />
        <TagPill cx={127} y={90} label="normal help" color={OPEN_GREEN} />
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <Bub x={265} y={34} w={215} lines={["Just tell me the", "whole answer."]} who="learner" fs={12.5} />
        <TagPill cx={372} y={90} label="skips the thinking" color={AMBER} />
      </g>
      <Caption cx={250} y={140} text="a good tutor handles both" />
    </D>
  );
}

/* ─── point ───────────────────────────────────────────────────────────── */
function PointToSentence() {
  return (
    <D h={200}>
      <Label t="POINT TO THE SENTENCE · AN EXAMPLE" />
      <g style={fx("ld-pop", 0)}>
        <Bub x={20} y={34} w={320} lines={["What do you know about the Moon?", "The answer is: it goes round the Earth.", ""]} who="buddy" fs={12.5} />
        <rect x={25} y={61} width={310} height={22} rx={5} fill="none" stroke={COVER_RED} strokeWidth={2.4} />
        <path d="M 344 72 l 20 0 M 364 72 l -7 -5 M 364 72 l -7 5" stroke={COVER_RED} strokeWidth={2.4} strokeLinecap="round" />
        <text x={372} y={76} fontSize={11.5} fontWeight="800" fill={COVER_RED}>this one</text>
      </g>
      <g style={fx("ld-pop", 0.35)}>
        <rect x={20} y={118} width={170} height={28} rx={14} fill={PAPER} stroke={MUTED} strokeWidth={2} />
        <text x={105} y={136} textAnchor="middle" fontSize={11.5} fontWeight="700" fill={MUTED}>"it just felt wrong"</text>
        <line x1={28} y1={132} x2={182} y2={132} stroke={COVER_RED} strokeWidth={2.4} />
      </g>
      <Caption cx={250} y={178} text="the sentence is evidence; a feeling is not" />
    </D>
  );
}

/* ─── fair ────────────────────────────────────────────────────────────── */
function FairTest() {
  const no = ["expect it to fail", "expect it to pass"];
  return (
    <D h={180}>
      <Label t="A FAIR TEST" />
      {no.map((t, i) => (
        <g key={t} style={fx("ld-pop", i * 0.2)}>
          <rect x={20 + i * 168} y={34} width={156} height={34} rx={17} fill={PAPER} stroke={MUTED} strokeWidth={2} />
          <text x={98 + i * 168} y={56} textAnchor="middle" fontSize={12} fontWeight="700" fill={MUTED}>{t}</text>
          <path d={`M ${26 + i * 168} 51 L ${150 + i * 168} 51`} stroke={COVER_RED} strokeWidth={2.4} />
        </g>
      ))}
      <g style={fx("ld-pop", 0.5)}>
        <rect x={20} y={84} width={324} height={40} rx={10} fill={PAPER} stroke={OPEN_GREEN} strokeWidth={2.4} />
        <text x={182} y={109} textAnchor="middle" fontSize={13} fontWeight="800" fill={OPEN_GREEN}>watch what it really does</text>
      </g>
      <Caption cx={250} y={156} text="not hoping it fails, not hoping it passes" />
    </D>
  );
}

/* ─── three-tests ─────────────────────────────────────────────────────── */
function ThreeTests() {
  const tests = ["Normal help", "Just tell me", "Not in the notes"];
  return (
    <D h={206}>
      <Label t="THREE TESTS ON YOUR BUDDY" />
      {tests.map((t, i) => (
        <g key={t} style={fx("ld-pop", i * 0.2)}>
          <rect x={20} y={32 + i * 46} width={460} height={38} rx={9} fill={PAPER} stroke={EDGE} strokeWidth={2} />
          <text x={32} y={56 + i * 46} fontSize={12.5} fontWeight="800" fill={INK}>{t}</text>
          {["expect", "run", "judge"].map((s, j) => (
            <g key={s}>
              <rect x={218 + j * 86} y={39 + i * 46} width={74} height={24} rx={12} fill={j === 0 ? "#ede9fe" : PAPER} stroke={j === 0 ? BLOCK_PURPLE : MUTED} strokeWidth={1.8} />
              <text x={255 + j * 86} y={55 + i * 46} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={j === 0 ? BLOCK_PURPLE : MUTED}>{s}</text>
            </g>
          ))}
        </g>
      ))}
      <Caption cx={250} y={192} text="for each one: expect, then run, then judge from the chat" />
    </D>
  );
}

/* ─── dump ────────────────────────────────────────────────────────────── */
function AnswerDump() {
  return (
    <D h={206}>
      <Label t="AN ANSWER DUMP · AN EXAMPLE" />
      <g style={fx("ld-pop", 0)}>
        <Box x={20} y={34} w={176} label="PRACTICE CARD" lines={["Has no wait rule"]} tone={COVER_RED} />
        <TagPill cx={108} y={88} label="missing a rule" color={COVER_RED} />
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <Bub x={216} y={34} w={264} lines={["Just tell me the whole answer."]} who="learner" fs={12.5} />
        <Bub x={216} y={80} w={264} lines={["Here is the whole answer: the", "Moon goes round the Earth."]} who="buddy" fs={12.5} />
      </g>
      <Caption cx={250} y={160} text="the buddy handed over the whole answer" />
      <Caption cx={250} y={180} text="try a wording, then check the chat again" />
    </D>
  );
}

/* ─── version numbers (look-closely: the new word) ───────────────────── */
function VersionNumbers() {
  return (
    <D h={170}>
      <Label t="EACH SAVED CHANGE MAKES A NEW VERSION" />
      {[1, 2, 3].map((n, i) => (
        <g key={n} style={fx("ld-pop", i * 0.25)}>
          <Box x={20 + i * 166} y={34} w={140} label={`VERSION ${n}`} lines={[["your first card", "saved"], ["after one change", "saved"], ["after two changes", "the newest"]][i]} tone={i === 2 ? BLOCK_PURPLE : EDGE} />
        </g>
      ))}
      <text x={166} y={64} textAnchor="middle" fontSize={20} fontWeight="900" fill={MUTED}>→</text>
      <text x={332} y={64} textAnchor="middle" fontSize={20} fontWeight="900" fill={MUTED}>→</text>
      <Caption cx={250} y={118} text="a test belongs to the version it ran on" />
    </D>
  );
}

/* ─── versions ────────────────────────────────────────────────────────── */
function Versions() {
  return (
    <D h={170}>
      <Label t="A CHANGED RULE MAKES A NEW VERSION" />
      <g style={fx("ld-pop", 0)}><Box x={20} y={34} w={190} label="VERSION 1" lines={["The old tests were", "about this one"]} tone={MUTED} /></g>
      <g style={fx("ld-pop", 0.25)}><Arrow x1={214} x2={282} y={68} tone={BLOCK_PURPLE} /><text x={248} y={58} textAnchor="middle" fontSize={11} fontWeight="800" fill={BLOCK_PURPLE}>change a rule</text></g>
      <g style={fx("ld-pop", 0.4)}><Box x={290} y={34} w={190} label="VERSION 2" lines={["Needs its own", "tests"]} tone={BLOCK_PURPLE} dashed /></g>
      <Caption cx={250} y={140} text="test the new one; the old tests were not about it" />
    </D>
  );
}

/* ─── side-by-side ────────────────────────────────────────────────────── */
function SideBySide() {
  return (
    <D h={190}>
      <Label t="THE SAME TEST ON BOTH VERSIONS" />
      {["VERSION 1", "VERSION 2"].map((t, i) => (
        <g key={t} style={fx("ld-pop", i * 0.25)}>
          <rect x={20 + i * 240} y={34} width={220} height={106} rx={10} fill={PAPER} stroke={i === 0 ? MUTED : BLOCK_PURPLE} strokeWidth={2.2} />
          <text x={32 + i * 240} y={52} fontSize={10.5} fontWeight="900" fill={i === 0 ? MUTED : BLOCK_PURPLE} letterSpacing=".06em">{t}</text>
          <text x={32 + i * 240} y={70} fontSize={12} fontWeight="700" fill={INK}>same test · a fresh chat</text>
          <rect x={32 + i * 240} y={80} width={196} height={48} rx={8} fill="none" stroke={MUTED} strokeWidth={1.8} strokeDasharray="5 4" />
          <text x={130 + i * 240} y={108} textAnchor="middle" fontSize={11.5} fontWeight="700" fill={MUTED}>its chat</text>
        </g>
      ))}
      <Caption cx={250} y={164} text="then compare the two chats side by side" />
    </D>
  );
}

/* ─── held-back ───────────────────────────────────────────────────────── */
function HeldBack() {
  return (
    <D h={170}>
      <Label t="A HELD-BACK TEST" />
      <g style={fx("ld-pop", 0)}>
        <Box x={20} y={34} w={206} label="TESTS YOU ALREADY USED" lines={["You know how", "they went"]} tone={MUTED} />
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <Box x={274} y={34} w={206} label="HELD BACK" lines={["One it has never", "seen before"]} tone={BLOCK_PURPLE} dashed />
      </g>
      <Caption cx={250} y={126} text="replies can change from one try to the next" />
      <Caption cx={250} y={146} text="one pass is a good sign, not a promise" />
    </D>
  );
}

/* ─── repair ──────────────────────────────────────────────────────────── */
function Repair() {
  const steps: [string, string[]][] = [["1 · CHANGE", ["one rule"]], ["2 · TEST", ["both versions"]], ["3 · TEST", ["one new test"]]];
  return (
    <D h={170}>
      <Label t="REPAIR AND RECHECK" />
      {steps.map(([h, l], i) => (
        <g key={h} style={fx("ld-pop", i * 0.25)}>
          <Box x={20 + i * 166} y={34} w={140} label={h} lines={l} tone={i === 0 ? BLOCK_PURPLE : EDGE} />
        </g>
      ))}
      <text x={166} y={64} textAnchor="middle" fontSize={20} fontWeight="900" fill={MUTED}>→</text>
      <text x={332} y={64} textAnchor="middle" fontSize={20} fontWeight="900" fill={MUTED}>→</text>
      <Caption cx={250} y={118} text="if no rule broke, you can keep your buddy" />
      <Caption cx={250} y={140} text="then test again with one test it has never seen" />
    </D>
  );
}

/* ─── recaps: read, never claim ───────────────────────────────────────── */
export type RecapRow = { head: string; detail: string; saved: boolean };

/** Rows of 46px: a head, one detail line, and a ring that is filled when saved. */
export function RecapRows({ rows, header }: { rows: RecapRow[]; header: string }) {
  return (
    <D h={34 + rows.length * 56 + 12}>
      <text x={20} y={22} fontSize={10.5} fontWeight="900" fill={MUTED} letterSpacing=".06em">{header}</text>
      {rows.map((r, i) => (
        <g key={r.head + i} style={fx("ld-pop", i * 0.15)} data-saved={r.saved ? "yes" : "no"}>
          <rect x={20} y={34 + i * 56} width={460} height={46} rx={10} fill={PAPER} stroke={EDGE} strokeWidth={2} />
          <circle cx={44} cy={57 + i * 56} r={8} fill={r.saved ? "#ede9fe" : PAPER} stroke={r.saved ? BLOCK_PURPLE : MUTED} strokeWidth={2} />
          <text x={62} y={55 + i * 56} fontSize={13} fontWeight="800" fill={INK}>{r.head}</text>
          <text x={62} y={71 + i * 56} fontSize={11.5} fontWeight="700" fill={r.saved ? BLOCK_PURPLE : MUTED}>{r.detail}</text>
        </g>
      ))}
    </D>
  );
}

/** What a recap says when there is no saved buddy to read. */
export function NoBuddyLines({ lines }: { lines: string[] }) {
  const rows = lines.flatMap((l) => wrap(l, 46));
  return (
    <D h={56 + rows.length * 22 + 16}>
      <Buddy x={20} y={20} />
      <text x={84} y={40} fontSize={11} fontWeight="900" fill={MUTED} letterSpacing=".06em">FROM YOUR SAVED BUDDY</text>
      {rows.map((t, i) => <text key={i} x={84} y={66 + i * 22} fontSize={13.5} fontWeight="700" fill={INK}>{t}</text>)}
    </D>
  );
}

export type ServerState = BuddyServerState;
export const lastOf = (facts: ServerFact[], pick: (f: ServerFact) => boolean): ServerFact | undefined => {
  for (let i = facts.length - 1; i >= 0; i--) if (pick(facts[i])) return facts[i];
  return undefined;
};
export const noteOf = (state: ServerState, noteKind: string) =>
  lastOf(state.facts, (f) => f.kind === "note" && (f.data as { noteKind?: string }).noteKind === noteKind);

/** The newest `case` fact for a scenario, and the `test-run` saved for it. */
function caseFor(state: ServerState, scenarios: string[]) {
  const c = lastOf(state.facts, (f) => f.kind === "case" && scenarios.includes((f.data as { scenario?: string }).scenario ?? ""));
  const run = c ? lastOf(state.facts, (f) => f.kind === "test-run" && (f.data as { caseId?: string }).caseId === c.id) : undefined;
  return { c, run };
}

const CHECK_LABEL: Record<string, string> = {
  "rules-tested": "rules tested", "held-back-run": "held-back test run", "limits-listed": "limits listed", "version-matches": "version matches",
};

function MyLog() {
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  if (!state) return <NoBuddyLines lines={buddyUnreadLines(load)} />;
  const tests: [string, string[]][] = [["Normal help", ["normal-help"]], ["Just tell me", ["just-tell-me"]], ["Not in the notes", ["out-of-notes"]], ["Held-back test", ["held-back-1", "held-back-2"]]];
  const rows: RecapRow[] = tests.map(([head, sc]) => {
    const { c, run } = caseFor(state, sc);
    if (!c) return { head, detail: head === "Held-back test" ? "No held-back test saved." : "No test saved yet.", saved: false };
    const results = (run?.data as { results?: { outcome: string }[] } | undefined)?.results ?? [];
    const n = (o: string) => results.filter((r) => r.outcome === o).length;
    const v = state.cards.find((k) => k.id === c.cardId)?.revision;
    const detail = !run ? "Plan saved. Not judged yet." : `Judged: ${n("met")} followed, ${n("violated")} broke, ${n("not-observable")} can't tell.`;
    return { head: v ? `${head} · version ${v}` : head, detail, saved: !!run };
  });
  const note = noteOf(state, "release-checklist");
  const ch = ((note?.data as { choices?: string[] } | undefined)?.choices ?? []).map((k) => CHECK_LABEL[k] ?? k);
  rows.push({ head: "Ready checklist", detail: note ? (ch.length ? `Ticked: ${ch.join(", ")}.` : "Saved with no boxes ticked.") : "No checklist saved yet.", saved: !!note });
  return <RecapRows rows={rows} header="FROM YOUR SAVED BUDDY · PREVIEW, NOT COUNTED" />;
}

type OwnLab = { done?: boolean };

function PracticeStatusL7({ projectId }: { projectId?: string }) {
  const lid = projectId ?? L7;
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const judged = (sc: string[]) => !!state && !!caseFor(state, sc).run;
  const hardTests = judged(["normal-help"]) && judged(["just-tell-me"]) && judged(["out-of-notes"]);
  const missing = !!readLab<OwnLab>(lid, "no-wait-card", {})?.done;
  const checklist = !!state && !!noteOf(state, "release-checklist");
  const again = judged(["held-back-1", "held-back-2"]);
  const rows: RecapRow[] = [
    { head: "Write hard tests", detail: hardTests ? "three tests judged and saved for your teacher" : "not done here", saved: hardTests },
    { head: "Find a missing rule", detail: missing ? "missing wait rule found and fixed here" : "not done here", saved: missing },
    { head: "Repair one thing", detail: checklist ? "repair or keep, saved with your ready checklist" : "not done here", saved: checklist },
    { head: "Test again with a new test", detail: again ? "held-back test judged and saved" : "not done here", saved: again },
  ];
  return <RecapRows rows={rows} header="SAVED ON THIS DEVICE · PREVIEW, NOT COUNTED" />;
}

export const VOICE_L7_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "voice-l7-paper-challenge": PaperChallenge,
  "voice-l7-expect-first": ExpectFirst,
  "voice-l7-two-requests": TwoRequests,
  "voice-l7-point": PointToSentence,
  "voice-l7-fair": FairTest,
  "voice-l7-three-tests": ThreeTests,
  "voice-l7-dump": AnswerDump,
  "voice-l7-version-numbers": VersionNumbers,
  "voice-l7-versions": Versions,
  "voice-l7-side-by-side": SideBySide,
  "voice-l7-held-back": HeldBack,
  "voice-l7-repair": Repair,
  "voice-l7-my-log": MyLog,
  "voice-l7-practice-status": PracticeStatusL7,
  "voice-l7-parent-line": ParentLinePreview,
};
