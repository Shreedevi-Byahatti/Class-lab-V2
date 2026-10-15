/* ── Module 8 "Hatch's Voice" (batch 8.1: Lesson 1): the teaching pictures ──
 *
 * Coded SVG in the Blip/Hatch kit, so a child who read Module 7 reads these.
 * Rules for this module (step-by-step.md A1, Part C):
 *   - the Eye (M7's picture sorter) and the Voice (a language model) are two
 *     DIFFERENT machines; no picture shows one turning into the other;
 *   - the buddy is a small card avatar, never Hatch;
 *   - a reply drawn here is a sketch of an idea, not a model's words; the
 *     boards show the real (simulated) replies with their badge;
 *   - the recap pictures READ the child's buddy from the server; with nothing
 *     there they say so, and a simulation is never shown as a finished step.
 */
import type { ComponentType } from "react";
import { fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE, LOOP_ORANGE } from "./LessonDiagrams";
import { Card, HatchBot, Flow, Tick, D, EDGE, MUTED, PAPER } from "./BlipDiagrams";
import { useBuddyState } from "@/lib/buddy/useBuddyState";
import { ROLE_LABEL, type RoleId } from "@/lib/buddy/options";
import { readLab, type CheckClaimLab, type FixJobLab, type TwoBuddiesLab } from "@/lib/buddy/labs";
import SIM_DATA from "@/data/buddy/voice-l1-sim.json";
import { getQuizAnswer, quizKey } from "@/lib/quizProgress";

const TEAL = "#0f766e";
const TEAL_BG = "#effaf8";
const AMBER = "#ea580c";
const SIM_CHECK = SIM_DATA.claimCheck;

/** Split text into lines of at most `max` characters, on spaces. */
/** What a recap says when it has no buddy state yet. While it is still
 *  LOADING it says so: the old line told a child "could not be read" during
 *  every first load (found 2026-10-15). Two short lines for no session: one
 *  long line ran off the canvas (Codex 2026-10-14). */
export function buddyUnreadLines(load: { kind: string }): string[] {
  if (load.kind === "no-session") return ["Your buddy lives on the server.", "It shows here in a student session."];
  if (load.kind === "loading") return ["Reading your buddy…"];
  return ["Your buddy could not be read right now."];
}

export function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    if ((line + " " + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + " " + w).trim();
  }
  if (line) out.push(line);
  return out;
}

/** A speech bubble. Learner = violet (left tail), buddy = teal (right tail). */
export function Bub({ x, y, w, lines, who, fs = 12.5, strike }: { x: number; y: number; w: number; lines: string[]; who: "learner" | "buddy"; fs?: number; strike?: boolean }) {
  const h = 14 + lines.length * fs * 1.3;
  const stroke = who === "learner" ? "#b9a6f5" : "#7fd3c5";
  const fill = who === "learner" ? "#f5f0ff" : TEAL_BG;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={11} fill={fill} stroke={stroke} strokeWidth={2} />
      <path d={who === "learner" ? `M ${x + 14} ${y + h} l -6 9 l 14 -9 Z` : `M ${x + w - 20} ${y + h} l 12 9 l -2 -9 Z`} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
      <rect x={who === "learner" ? x + 9 : x + w - 22} y={y + h - 2.5} width={14} height={4} fill={fill} />
      {lines.map((l, i) => <text key={i} x={x + 10} y={y + 8 + fs + i * fs * 1.3} fontSize={fs} fontWeight="600" fill={INK}>{l}</text>)}
      {strike && <line x1={x + 6} y1={y + h / 2} x2={x + w - 6} y2={y + h / 2} stroke={COVER_RED} strokeWidth={2.4} />}
    </g>
  );
}

/** The study buddy: a small card avatar with a speech mark. Never Hatch. */
export function Buddy({ x, y, s = 1, tone = TEAL, label }: { x: number; y: number; s?: number; tone?: string; label?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={0} y={0} width={46} height={54} rx={9} fill={PAPER} stroke={tone} strokeWidth={2.6} />
      <circle cx={16} cy={20} r={3.2} fill={tone} />
      <circle cx={30} cy={20} r={3.2} fill={tone} />
      <path d="M 14 31 Q 23 37 32 31" fill="none" stroke={tone} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M 9 44 h 28" stroke={EDGE} strokeWidth={3} strokeLinecap="round" />
      {label && <text x={23} y={70} textAnchor="middle" fontSize={11} fontWeight="800" fill={tone}>{label}</text>}
    </g>
  );
}

/** A Buddy Card: the job slot is what the child writes. */
export function JobCard({ x, y, w = 196, job, tone = BLOCK_PURPLE, title = "BUDDY CARD", broken }: { x: number; y: number; w?: number; job: string; tone?: string; title?: string; broken?: boolean }) {
  const lines = wrap(job, Math.floor((w - 20) / 6.6));
  const h = 46 + lines.length * 15;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={PAPER} stroke={broken ? COVER_RED : tone} strokeWidth={2.4} />
      <text x={x + 10} y={y + 16} fontSize={9.5} fontWeight="900" fill={MUTED} letterSpacing=".06em">{title}</text>
      <text x={x + 10} y={y + 32} fontSize={10.5} fontWeight="800" fill={broken ? COVER_RED : tone}>JOB</text>
      {lines.map((l, i) => <text key={i} x={x + 10} y={y + 48 + i * 15} fontSize={12} fontWeight="700" fill={INK}>{l}</text>)}
    </g>
  );
}

function Hourglass({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={LOOP_ORANGE} strokeWidth={2.4} strokeLinejoin="round">
      <path d="M 0 0 h 18 M 0 26 h 18 M 2 0 C 2 10 16 14 16 26 M 16 0 C 16 10 2 14 2 26" />
      <path d="M 6 22 h 6" stroke={LOOP_ORANGE} strokeWidth={3} />
    </g>
  );
}

/* ─── paper-next-word (unplugged) ─────────────────────────────────────── */

function NextWordPaper() {
  return (
    <D h={224}>
      <rect x={20} y={20} width={300} height={170} rx={8} fill={PAPER} stroke={EDGE} strokeWidth={2} />
      <text x={36} y={50} fontSize={15} fontWeight="800" fill={INK}>At night we can see the …</text>
      {["1.", "2.", "3."].map((n, i) => (
        <g key={n} style={fx("ld-pop", 0.15 + i * 0.12)}>
          <text x={36} y={88 + i * 34} fontSize={13} fontWeight="700" fill={MUTED}>{n}</text>
          <line x1={58} y1={90 + i * 34} x2={300} y2={90 + i * 34} stroke={EDGE} strokeWidth={2} strokeDasharray="5 4" />
        </g>
      ))}
      <g style={fx("ld-pop", 0.5)}>
        <rect x={350} y={34} width={128} height={128} rx={10} fill="#1e293b" stroke="#334155" strokeWidth={2} />
        <circle cx={430} cy={78} r={20} fill="#fde68a" />
        <circle cx={438} cy={72} r={17} fill="#1e293b" />
        {[[372, 60], [392, 108], [455, 128], [372, 132], [410, 50]].map(([x, y], i) => <text key={i} x={x} y={y} fontSize={13} fill="#fef3c7">✦</text>)}
        <text x={414} y={182} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>picture card</text>
      </g>
      <Caption cx={250} y={214} text="write three endings, then circle the ones that match the picture" fs={11} />
    </D>
  );
}

/* ─── look-closely: Eye or Voice? ─────────────────────────────────────── */

function EyeNames() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}><Card x={34} y={62} s={64} glyph="🚀" /></g>
      <Flow d="M 108 94 L 168 94" tone={BLOCK_PURPLE} delay={0.2} />
      <g style={fx("ld-pop", 0.3)}><HatchBot x={176} y={64} s={1.05} mood="on" /></g>
      <text x={206} y={150} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={BLOCK_PURPLE}>the Eye</text>
      <Flow d="M 246 94 L 300 94" tone={BLOCK_PURPLE} delay={0.45} />
      {[["🚀", "Rocket", true], ["🤖", "Robot", false], ["🍩", "Donut", false]].map(([g, n, on], i) => (
        <g key={String(n)} style={fx("ld-pop", 0.55 + i * 0.1)}>
          <rect x={312} y={44 + i * 38} width={150} height={30} rx={8} fill={on ? "#f3ecff" : PAPER} stroke={on ? BLOCK_PURPLE : EDGE} strokeWidth={on ? 2.6 : 2} />
          <text x={326} y={64 + i * 38} fontSize={15}>{g}</text>
          <text x={350} y={64 + i * 38} fontSize={13} fontWeight="800" fill={on ? BLOCK_PURPLE : MUTED}>{n}</text>
          {on && <Tick x={444} y={59 + i * 38} ok />}
        </g>
      ))}
      <Caption cx={250} y={188} text="the Eye picks ONE of the names it was taught" />
    </D>
  );
}

function VoiceWords() {
  const words = ["Roots", "take", "in", "water", "…"];
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}><Bub x={20} y={40} w={170} lines={["How do plants", "drink water?"]} who="learner" /></g>
      <Flow d="M 196 70 L 244 70" tone={TEAL} delay={0.2} />
      <g style={fx("ld-pop", 0.3)}>
        <rect x={250} y={38} width={70} height={62} rx={14} fill={TEAL_BG} stroke={TEAL} strokeWidth={2.6} />
        <path d="M 268 62 q 6 -10 12 0 q 6 10 12 0 q 6 -10 12 0" fill="none" stroke={TEAL} strokeWidth={2.6} strokeLinecap="round" />
        <text x={285} y={120} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={TEAL}>the Voice</text>
      </g>
      <Flow d="M 326 70 L 352 70" tone={TEAL} delay={0.45} />
      {words.map((w, i) => (
        <g key={i} style={fx("ld-pop", 0.35 + i * 0.1)}>
          <rect x={358 + (i % 3) * 46} y={46 + Math.floor(i / 3) * 34} width={43} height={28} rx={7} fill={PAPER} stroke={TEAL} strokeWidth={2} />
          <text x={379.5 + (i % 3) * 46} y={65 + Math.floor(i / 3) * 34} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>{w}</text>
        </g>
      ))}
      <Caption cx={250} y={176} text="the Voice writes NEW words, one after another" />
    </D>
  );
}

function TwoMachines() {
  return (
    <D h={220}>
      <rect x={14} y={18} width={150} height={150} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
      <text x={89} y={40} textAnchor="middle" fontSize={12} fontWeight="900" fill={BLOCK_PURPLE}>THE EYE</text>
      <HatchBot x={60} y={58} s={1} mood="on" />
      <text x={89} y={142} textAnchor="middle" fontSize={11} fontWeight="700" fill={MUTED}>sorts pictures</text>
      <line x1={180} y1={20} x2={180} y2={170} stroke={COVER_RED} strokeWidth={3} strokeDasharray="6 5" />
      <text x={180} y={186} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>two machines</text>
      {[
        { x: 198, label: ["lots of", "text"], glyph: "📚" },
        { x: 298, label: ["learned", "patterns"], glyph: "🧩" },
        { x: 398, label: ["shaped to follow", "instructions"], glyph: "📝" },
      ].map((s, i) => (
        <g key={s.label[0]} style={fx("ld-pop", 0.1 + i * 0.12)}>
          <rect x={s.x} y={62} width={84} height={64} rx={10} fill={TEAL_BG} stroke={TEAL} strokeWidth={2.2} />
          <text x={s.x + 42} y={102} textAnchor="middle" fontSize={24}>{s.glyph}</text>
          {s.label.map((l, j) => <text key={l} x={s.x + 42} y={146 + j * 14} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={TEAL}>{l}</text>)}
          {i < 2 && <Flow d={`M ${s.x + 86} 94 L ${s.x + 98} 94`} tone={TEAL} delay={0.2 + i * 0.12} />}
        </g>
      ))}
      <text x={348} y={40} textAnchor="middle" fontSize={12} fontWeight="900" fill={TEAL}>THE VOICE</text>
      <Caption cx={250} y={210} text="the Eye never becomes the Voice" />
    </D>
  );
}

function FluentWrong() {
  return (
    <D h={210}>
      {/* a made-up example, and labelled as one: not a model's words */}
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">AN EXAMPLE REPLY</text>
      <g style={fx("ld-pop", 0)}><Bub x={20} y={30} w={230} lines={["Plants drink water", "through their leaves."]} who="buddy" fs={13.5} /></g>
      <g style={fx("ld-pop", 0.35)}>
        <TagPill cx={135} y={104} label="sounds smooth and sure" color={MUTED} />
      </g>
      <g style={fx("ld-stamp", 0.6)}><Tick x={238} y={36} ok={false} /></g>
      <g style={fx("ld-pop", 0.5)}>
        <rect x={290} y={30} width={190} height={92} rx={10} fill={PAPER} stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={302} y={50} fontSize={10.5} fontWeight="900" fill={OPEN_GREEN}>OUR NOTES · S2</text>
        {wrap("Roots take in water and minerals from the soil.", 26).map((l, i) => <text key={i} x={302} y={72 + i * 17} fontSize={12.5} fontWeight="700" fill={INK}>{l}</text>)}
      </g>
      <Caption cx={250} y={160} text="fluent words can still be wrong: check them" />
    </D>
  );
}

/** Step 4 "Sure Isn't Proof": the SAME two notes the board checks
 *  (read from the generated data, so picture and board can never differ),
 *  labelled as what they are: notes Vik found, not buddy replies. The answer
 *  chips are blank: the picture never gives the verdict away. */
function CheckNotes() {
  const notes = SIM_CHECK.claims;
  return (
    <D h={224}>
      <text x={20} y={22} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">TWO NOTES VIK FOUND · NOT FROM THE BUDDY</text>
      {notes.map((c, i) => {
        const lines = wrap(`“${c.note}”`, 30);
        const y = 34 + i * 92;
        const h = 18 + lines.length * 17;
        return (
          <g key={c.id} style={fx("ld-pop", i * 0.25)}>
            <rect x={20} y={y} width={232} height={h} rx={3} fill="#fff7d6" stroke="#f3d36b" strokeWidth={1.6} transform={`rotate(${i ? 0.8 : -0.8} 136 ${y + 30})`} />
            {lines.map((l, j) => <text key={j} x={30} y={y + 22 + j * 17} fontSize={12.5} fontWeight="800" fill="#4a3500">{l}</text>)}
            {/* the tag sits ON its own note's corner, so it cannot read as the next note's */}
            <TagPill cx={206} y={y + h - 10} label="sounds sure" color={MUTED} />
          </g>
        );
      })}
      <Flow d="M 262 110 L 300 110" tone={BLOCK_PURPLE} delay={0.5} />
      <g style={fx("ld-pop", 0.6)}>
        <rect x={306} y={34} width={176} height={150} rx={10} fill={PAPER} stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={318} y={54} fontSize={10.5} fontWeight="900" fill={OPEN_GREEN}>OUR NOTES · S1-S5</text>
        <text x={318} y={74} fontSize={11.5} fontWeight="700" fill={INK}>What do they say?</text>
        {["the same?", "the opposite?", "nothing about it?"].map((t, i) => (
          <g key={t}>
            <rect x={318} y={86 + i * 30} width={152} height={22} rx={6} fill={PAPER} stroke={EDGE} strokeWidth={1.6} />
            <text x={394} y={101 + i * 30} textAnchor="middle" fontSize={11.5} fontWeight="700" fill={MUTED}>{t}</text>
          </g>
        ))}
      </g>
      <Caption cx={250} y={212} text="sounding sure is not proof: check each note against our notes" />
    </D>
  );
}

function BuddyJob() {
  return (
    <D h={210}>
      <g style={fx("ld-pop", 0)}><JobCard x={30} y={38} job="Ask one question first, then wait for the answer." /></g>
      <Flow d="M 234 80 L 280 80" tone={BLOCK_PURPLE} delay={0.25} />
      <g style={fx("ld-pop", 0.4)}><Buddy x={290} y={50} label="buddy" /></g>
      <g style={fx("ld-pop", 0.6)}><Bub x={350} y={44} w={130} lines={["What do you", "already know?"]} who="buddy" fs={12} /></g>
      <Caption cx={250} y={190} text="you choose the buddy's job: a useful one helps a learner think" />
    </D>
  );
}

/* ─── boards' intro pictures ──────────────────────────────────────────── */

function TwoBuddiesPic() {
  return (
    <D h={220}>
      <g style={fx("ld-pop", 0)}><Bub x={150} y={10} w={200} lines={["Can you help me learn", "how plants drink water?"]} who="learner" fs={12} /></g>
      <g style={fx("ld-pop", 0.25)}>
        <Buddy x={40} y={90} label="Buddy A" tone={MUTED} />
        <Bub x={96} y={92} w={150} lines={["Roots take in water…"]} who="buddy" fs={12} />
        <TagPill cx={171} y={140} label="tells the answer" color={COVER_RED} />
      </g>
      <g style={fx("ld-pop", 0.45)}>
        <Buddy x={270} y={90} label="Buddy B" />
        <Bub x={326} y={92} w={160} lines={["What do you already", "know about roots?"]} who="buddy" fs={12} />
        <TagPill cx={406} y={154} label="asks first" color={OPEN_GREEN} />
      </g>
      <Caption cx={250} y={208} text="which one helps a classmate think?" />
    </D>
  );
}

function AskWait() {
  return (
    <D h={220}>
      <g style={fx("ld-pop", 0)}><Buddy x={20} y={30} /></g>
      <g style={fx("ld-pop", 0.15)}><Bub x={76} y={24} w={170} lines={["What helps a plant", "stand up?"]} who="buddy" fs={12} /></g>
      <g style={fx("ld-pop", 0.4)}><Hourglass x={268} y={34} /><text x={277} y={80} textAnchor="middle" fontSize={11} fontWeight="800" fill={LOOP_ORANGE}>waits</text></g>
      <g style={fx("ld-pop", 0.6)}><Bub x={310} y={24} w={170} lines={["The stem?"]} who="learner" fs={12} /></g>
      <g style={fx("ld-pop", 0.85)}><Bub x={76} y={110} w={260} lines={["Yes! What does the stem carry", "to the leaves?"]} who="buddy" fs={12} /></g>
      <Caption cx={250} y={200} text="one question, then wait, then build on the answer" />
    </D>
  );
}

function TutorVsAnswer() {
  return (
    <D h={200}>
      {[
        { x: 20, t: "Giving the answer", tone: COVER_RED, lines: ["Learner reads it.", "Learner copies it.", "Thinking done: by the buddy."] },
        { x: 260, t: "Tutoring", tone: OPEN_GREEN, lines: ["Buddy asks.", "Learner works it out.", "Thinking done: by the learner."] },
      ].map((c, i) => (
        <g key={c.t} style={fx("ld-pop", i * 0.25)}>
          <rect x={c.x} y={20} width={220} height={140} rx={12} fill={PAPER} stroke={c.tone} strokeWidth={2.4} />
          <text x={c.x + 110} y={46} textAnchor="middle" fontSize={14} fontWeight="900" fill={c.tone}>{c.t}</text>
          {c.lines.map((l, j) => <text key={j} x={c.x + 16} y={78 + j * 26} fontSize={12.5} fontWeight="700" fill={INK}>{l}</text>)}
        </g>
      ))}
      <Caption cx={250} y={186} text="a study buddy tutors" />
    </D>
  );
}

function PromptNotRetrain() {
  return (
    <D h={220}>
      <g style={fx("ld-pop", 0)}><JobCard x={20} y={40} w={170} job="Ask one question first." /></g>
      <Flow d="M 194 74 L 240 74" tone={TEAL} delay={0.2} />
      <g style={fx("ld-pop", 0.3)}>
        <rect x={246} y={44} width={70} height={60} rx={14} fill={TEAL_BG} stroke={TEAL} strokeWidth={2.6} />
        <path d="M 264 68 q 6 -10 12 0 q 6 10 12 0 q 6 -10 12 0" fill="none" stroke={TEAL} strokeWidth={2.6} strokeLinecap="round" />
        <text x={281} y={122} textAnchor="middle" fontSize={11} fontWeight="800" fill={TEAL}>the Voice reads it</text>
      </g>
      <g style={fx("ld-pop", 0.55)}>
        <rect x={350} y={34} width={130} height={110} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
        <text x={415} y={54} textAnchor="middle" fontSize={11} fontWeight="900" fill={BLOCK_PURPLE}>THE EYE'S EXAMPLES</text>
        {["🚀", "🤖", "🍩"].map((g, i) => <Card key={g} x={364 + i * 38} y={66} s={32} glyph={g} />)}
        <text x={415} y={128} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>unchanged 🔒</text>
      </g>
      <Caption cx={250} y={200} text="a job instruction is read each time; it does not retrain the Eye" />
    </D>
  );
}

function WriteJob() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <rect x={60} y={24} width={380} height={130} rx={12} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={2.4} />
        <text x={76} y={46} fontSize={10.5} fontWeight="900" fill={MUTED} letterSpacing=".06em">BUDDY CARD</text>
        <text x={76} y={70} fontSize={12} fontWeight="800" fill={BLOCK_PURPLE}>JOB (picked)</text>
        <text x={76} y={88} fontSize={12.5} fontWeight="700" fill={INK}>Ask one question first, then wait.</text>
        <text x={76} y={114} fontSize={12} fontWeight="800" fill={BLOCK_PURPLE}>IN YOUR OWN WORDS (60 letters)</text>
        <rect x={76} y={122} width={348} height={22} rx={6} fill="#faf8ff" stroke={EDGE} strokeWidth={2} strokeDasharray="5 4" />
        <text x={84} y={137} fontSize={12} fontWeight="600" fill={MUTED}>Ask me one question first.</text>
      </g>
      <Caption cx={250} y={184} text="you write the job; leave out names and private details" />
    </D>
  );
}

function FixJobPic() {
  return (
    <D h={220}>
      <g style={fx("ld-pop", 0)}><JobCard x={20} y={20} w={200} job="Give the answer immediately." broken /></g>
      <g style={fx("ld-pop", 0.2)}><Bub x={240} y={22} w={240} lines={["Roots take in water and", "minerals from the soil."]} who="buddy" fs={12} /></g>
      <TagPill cx={360} y={72} label="still gave the answer" color={COVER_RED} />
      {/* The repaired run is NOT shown: what it does is the child's to find
          out on the board (Codex 2026-10-14: "now it asks" gave it away). */}
      <g style={fx("ld-pop", 0.5)}><JobCard x={20} y={118} w={200} job="Ask one question and wait." tone={OPEN_GREEN} /></g>
      <g style={fx("ld-pop", 0.7)}>
        <rect x={240} y={124} width={240} height={44} rx={11} fill={PAPER} stroke={MUTED} strokeWidth={2} strokeDasharray="6 5" />
        <text x={360} y={152} textAnchor="middle" fontSize={20} fontWeight="900" fill={MUTED}>?</text>
      </g>
      <TagPill cx={360} y={172} label="run it to find out" color={MUTED} />
      <Caption cx={250} y={212} text="fix the job, run it again, and check what it really did" />
    </D>
  );
}

function MyBuddyPic() {
  return (
    <D h={210}>
      <g style={fx("ld-pop", 0)}><JobCard x={20} y={30} w={170} title="MY BUDDY CARD" job="Ask one question first." /></g>
      <Flow d="M 194 66 L 230 66" tone={BLOCK_PURPLE} delay={0.25} />
      <g style={fx("ld-pop", 0.35)}><Bub x={236} y={30} w={130} lines={["How do roots", "drink?"]} who="learner" fs={12} /></g>
      <g style={fx("ld-pop", 0.6)}>
        <Bub x={250} y={96} w={230} lines={["What do you already know?"]} who="buddy" fs={12} />
        <rect x={262} y={136} width={86} height={18} rx={5} fill="#fed7aa" stroke={AMBER} strokeWidth={1.5} />
        <text x={305} y={149} textAnchor="middle" fontSize={10} fontWeight="900" fill="#7c2d12">SIMULATION</text>
      </g>
      <Caption cx={250} y={196} text="every reply shows where it came from" />
    </D>
  );
}

/* ─── recap: read from the child's buddy on the server ────────────────── */


function MyBuddyEvidence() {
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = state ? [...state.cards].sort((a, b) => b.revision - a.revision)[0] : undefined;
  const f = (card?.fields ?? {}) as { name?: string; learnerLevel?: number; role?: RoleId };
  const convs = state && card ? state.conversations.filter((c) => c.cardId === card.id) : [];
  const turns = convs.flatMap((c) => c.turns);
  const lines: string[] = !state
    ? buddyUnreadLines(load)
    : !card
    ? ["No Buddy Card saved yet."]
    : [
        `Your card: ${f.name ?? "buddy"}, revision ${card.revision}.`,
        `It helps ${f.role ? ROLE_LABEL[f.role] : "a learner"} in Grade ${f.learnerLevel ?? "?"}.`,
        `Its job: ask one question first, then wait.`,
        convs.length ? (() => { const q = turns.filter((t) => t.role === "learner").length; return `One conversation: ${q} question${q === 1 ? "" : "s"}, every reply SIMULATION.`; })() : "No conversation yet.",
        "Not counted: this was a simulation preview.",
      ];
  // Every line is word-wrapped to fit the 500-wide canvas from x=84 (about 54
  // characters of 13.5px bold): real names, roles and counts vary in length.
  const rows = lines.flatMap((l, li) => wrap(l, 46).map((t) => ({ t, last: li === lines.length - 1 })));
  return (
    <D h={56 + rows.length * 22 + 16}>
      <Buddy x={20} y={20} />
      <text x={84} y={40} fontSize={11} fontWeight="900" fill={MUTED} letterSpacing=".06em">FROM YOUR SAVED BUDDY</text>
      {rows.map((r, i) => <text key={i} x={84} y={66 + i * 22} fontSize={13.5} fontWeight="700" fill={r.last && card ? AMBER : INK}>{r.t}</text>)}
    </D>
  );
}

/** What this lesson practises, and what THIS DEVICE has saved for each. A
 *  preview claims nothing (8.1 contract): no green ticks, no "you did". Each
 *  row reads the saved record (quiz answers, the two prepared boards) and says
 *  "finished here" or "not done here". A child who jumped straight to the
 *  recap sees every row not done. */
function PracticeStatus({ projectId }: { projectId?: string }) {
  const lid = projectId ?? "voice-l1-hatchs-voice";
  // A question is finished when it was answered correctly OR its answer was
  // revealed after the retry: the same rule as isCheckCleared (quizProgress.ts).
  // "Correct only" called a finished Crew Check "not done" (Codex 8.1 re-review).
  const crewAnswered = [0, 1, 2].every((i) => { const a = getQuizAnswer(quizKey(lid, "crew-check", i)); return !!a && (a.correct || a.revealed); });
  const two = readLab<TwoBuddiesLab>(lid, "two-buddies", { wrong: [] });
  const twoDone = two.pick === "b" && two.reason === "asks" && !!two.packet && !!two.level && !!two.role;
  const fix = readLab<FixJobLab>(lid, "fix-the-job", { wrong: [], runs: [] });
  const fixDone = fix.firstVerdict === "answered" && fix.runs.some((r) => r.correct);
  // the same rule the Sure Isn't Proof board uses to call itself done
  const chk = readLab<CheckClaimLab>(lid, "check-the-claim", { verdicts: {}, proofs: {}, wrong: [] });
  const checkDone = SIM_CHECK.claims.every((c) => chk.verdicts[c.id] === c.key && (c.evidence.length === 0 || c.evidence.includes(chk.proofs[c.id] ?? "")));
  const rows: [string, string, boolean][] = [
    ["Tell the Eye from the Voice", crewAnswered ? "Crew Check answered here" : "not done here", crewAnswered],
    ["Judge a buddy's job", twoDone ? "Two Ways to Help finished here" : "not done here", twoDone],
    ["Check sure words against the notes", checkDone ? "Sure Isn't Proof finished here" : "not done here", checkDone],
    ["Fix a job, then check it", fixDone ? "Fix the Buddy's Job finished here" : "not done here", fixDone],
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

/** The plan's parent line. A simulation preview makes NO claim for home. */
export function ParentLinePreview() {
  return (
    <D h={130}>
      <rect x={14} y={14} width={472} height={92} rx={14} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
      <text x={30} y={36} fontSize={10.5} fontWeight="800" fill={MUTED}>FOR SOMEONE AT HOME</text>
      <text x={30} y={62} fontSize={13.5} fontWeight="700" fill={MUTED}>No line for home yet. This lesson ran as a developer</text>
      <text x={30} y={82} fontSize={13.5} fontWeight="700" fill={MUTED}>preview with simulated replies, so nothing here is a claim.</text>
    </D>
  );
}

export const VOICE_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "voice-next-word-paper": NextWordPaper,
  "voice-eye-names": EyeNames,
  "voice-voice-words": VoiceWords,
  "voice-two-machines": TwoMachines,
  "voice-fluent-wrong": FluentWrong,
  "voice-check-notes": CheckNotes,
  "voice-buddy-job": BuddyJob,
  "voice-two-buddies": TwoBuddiesPic,
  "voice-ask-wait": AskWait,
  "voice-tutor-vs-answer": TutorVsAnswer,
  "voice-prompt-not-retrain": PromptNotRetrain,
  "voice-write-job": WriteJob,
  "voice-fix-job": FixJobPic,
  "voice-my-buddy": MyBuddyPic,
  "voice-my-evidence": MyBuddyEvidence,
  "voice-practice-status": PracticeStatus,
  "voice-parent-line": ParentLinePreview,
};

