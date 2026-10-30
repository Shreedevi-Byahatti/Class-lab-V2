/* ── Module 8 L8 "Be the Learner" (batch 8.6): the teaching pictures ───────
 * Same rules as L1-L7: examples are labelled, never a model's words; nothing
 * here invents a result; everything about the child's own test is a
 * SELF-REVIEW (one child, never a classmate); the recap READS the saved buddy
 * and this device, and claims nothing in a simulation preview. */
import type { ComponentType } from "react";
import { fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE } from "./LessonDiagrams";
import { D, EDGE, MUTED, PAPER } from "./BlipDiagrams";
import { ParentLinePreview, buddyUnreadLines, wrap } from "./VoiceDiagrams";
import { AMBER, Arrow, Box, Label, NoBuddyLines, RecapRows, noteOf, lastOf, type RecapRow } from "./VoiceDiagramsL7";
import { useBuddyState } from "@/lib/buddy/useBuddyState";
import { readLab } from "@/lib/buddy/labs";
import { RULES, RULE_LABEL } from "@/lib/buddy/options";

const L8 = "voice-l8-learner";

const Blank = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <line x1={x} y1={y} x2={x + w} y2={y} stroke={MUTED} strokeWidth={1.8} strokeDasharray="4 4" />
);

/* ─── whole-buddy ─────────────────────────────────────────────────────── */
function WholeBuddy() {
  const parts: [string, string][] = [["WHO", "the learner"], ["JOB", "its job"], ["NOTES", "its notes"], ["RULES", "its rules"]];
  return (
    <D h={170}>
      <Label t="YOUR WHOLE BUDDY" />
      {parts.map(([h, t], i) => (
        <g key={h} style={fx("ld-pop", i * 0.15)}>
          <rect x={20 + i * 118} y={34} width={106} height={50} rx={10} fill={PAPER} stroke={i === 0 ? BLOCK_PURPLE : EDGE} strokeWidth={2.2} />
          <text x={73 + i * 118} y={54} textAnchor="middle" fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">{h}</text>
          <text x={73 + i * 118} y={72} textAnchor="middle" fontSize={12.5} fontWeight="700" fill={INK}>{t}</text>
        </g>
      ))}
      <g style={fx("ld-pop", 0.7)}>
        <path d="M 20 94 L 20 102 L 478 102 L 478 94" fill="none" stroke={BLOCK_PURPLE} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        <text x={250} y={122} textAnchor="middle" fontSize={13} fontWeight="800" fill={BLOCK_PURPLE}>all tested together</text>
      </g>
      <Caption cx={250} y={152} text="today you test the whole buddy, not one part" />
    </D>
  );
}

/* ─── hats ────────────────────────────────────────────────────────────── */
function Hats() {
  return (
    <D h={180}>
      <Label t="THE LEARNER'S HAT" />
      <g style={fx("ld-pop", 0)}>
        <Box x={20} y={34} w={216} label="THE BUILDER'S HAT" lines={["the tricky things", "you already know"]} tone={MUTED} />
        <TagPill cx={128} y={106} label="not this one" color={COVER_RED} />
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <Box x={264} y={34} w={216} label="THE LEARNER'S HAT" lines={["what a new learner", "would ask"]} tone={OPEN_GREEN} />
        <TagPill cx={372} y={106} label="ask like this" color={OPEN_GREEN} />
      </g>
      <Caption cx={250} y={160} text="ask like someone new, not like the builder" />
    </D>
  );
}

/* ─── saw-think ───────────────────────────────────────────────────────── */
function SawThink() {
  return (
    <D h={200}>
      <Label t="WHAT YOU SAW · WHAT YOU THINK · EXAMPLES" />
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={34} width={460} height={52} rx={10} fill={PAPER} stroke={OPEN_GREEN} strokeWidth={2.4} />
        <text x={32} y={52} fontSize={10} fontWeight="900" fill={OPEN_GREEN} letterSpacing=".06em">AN OBSERVATION · WHAT YOU SAW</text>
        <text x={32} y={74} fontSize={13} fontWeight="700" fill={INK}>It asked me one question, then waited.</text>
        <circle cx={452} cy={60} r={11} fill="none" stroke={OPEN_GREEN} strokeWidth={2.6} />
      </g>
      <g style={fx("ld-pop", 0.35)}>
        <rect x={20} y={98} width={460} height={52} rx={10} fill={PAPER} stroke={EDGE} strokeWidth={2.2} />
        <text x={32} y={116} fontSize={10} fontWeight="900" fill={MUTED} letterSpacing=".06em">AN INTERPRETATION · WHAT YOU THINK IT MEANS</text>
        <text x={32} y={138} fontSize={13} fontWeight="700" fill={MUTED}>It is a smart buddy.</text>
      </g>
      <Caption cx={250} y={180} text="write observations" />
    </D>
  );
}

/* ─── self-review (look-closely: the new word) ───────────────────────── */
function SelfReview() {
  return (
    <D h={170}>
      <Label t="A SELF-REVIEW" />
      <g style={fx("ld-pop", 0)}><Box x={20} y={34} w={206} label="YOU BUILT IT" lines={["your own buddy", "your own work"]} tone={MUTED} /></g>
      <g style={fx("ld-pop", 0.3)}><Box x={274} y={34} w={206} label="YOU TEST IT" lines={["your own check", "a self-review"]} tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-pop", 0.5)}>
        <path d="M 230 68 L 268 68 M 268 68 l -8 -5 M 268 68 l -8 5" stroke={MUTED} strokeWidth={2.4} strokeLinecap="round" />
      </g>
      <Caption cx={250} y={128} text="say it is your own check, not a classmate's test" />
    </D>
  );
}

/* ─── plan (two beats) ────────────────────────────────────────────────── */
function Plan() {
  return (
    <D h={216}>
      <Label t="MY TEST PLAN · A PREDICTION, NOT A RESULT" />
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={34} width={460} height={156} rx={10} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={2.4} />
        <text x={32} y={54} fontSize={10.5} fontWeight="900" fill={BLOCK_PURPLE} letterSpacing=".06em">MY QUESTION, AS A NEW LEARNER</text>
        <Blank x={32} y={70} w={436} />
        <text x={32} y={96} fontSize={10.5} fontWeight="900" fill={MUTED} letterSpacing=".06em">FOR EACH RULE: A GOOD REPLY SHOULD</text>
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={32} y={106 + i * 24} width={14} height={14} rx={3} fill={PAPER} stroke={MUTED} strokeWidth={1.8} />
            <text x={54} y={118 + i * 24} fontSize={11.5} fontWeight="700" fill={MUTED}>rule</text>
            <Blank x={92} y={118 + i * 24} w={376} />
          </g>
        ))}
      </g>
      <Caption cx={250} y={208} text="a plan says what you expect; the test shows what happens" />
    </D>
  );
}

/* ─── learner-test ────────────────────────────────────────────────────── */
function LearnerTest() {
  const steps: [string, string[]][] = [["1 · PLAN", ["write it first"]], ["2 · CHAT", ["as a new learner"]], ["3 · OBSERVE", ["write what you saw"]]];
  return (
    <D h={170}>
      <Label t="PLAN, CHAT, OBSERVE" />
      {steps.map(([h, l], i) => (
        <g key={h} style={fx("ld-pop", i * 0.25)}>
          <Box x={20 + i * 166} y={34} w={140} label={h} lines={l} tone={i === 0 ? BLOCK_PURPLE : EDGE} />
        </g>
      ))}
      <text x={166} y={64} textAnchor="middle" fontSize={20} fontWeight="900" fill={MUTED}>→</text>
      <text x={332} y={64} textAnchor="middle" fontSize={20} fontWeight="900" fill={MUTED}>→</text>
      <g style={fx("ld-pop", 0.8)}><TagPill cx={250} y={108} label="your own test: a self-review" color={BLOCK_PURPLE} fs={11.5} /></g>
    </D>
  );
}

/* ─── feedback ────────────────────────────────────────────────────────── */
function Feedback() {
  return (
    <D h={180}>
      <Label t="ONE TEST IS FEEDBACK" />
      <g style={fx("ld-pop", 0)}>
        <Box x={20} y={34} w={200} label="WHAT YOU HAVE" lines={["one question", "one try"]} tone={BLOCK_PURPLE} />
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <Arrow x1={226} x2={280} y={64} />
        <rect x={288} y={44} width={90} height={32} rx={16} fill="#ede9fe" stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={333} y={65} textAnchor="middle" fontSize={12.5} fontWeight="800" fill={BLOCK_PURPLE}>feedback</text>
        <rect x={388} y={44} width={92} height={32} rx={16} fill={PAPER} stroke={MUTED} strokeWidth={2} />
        <text x={434} y={65} textAnchor="middle" fontSize={12.5} fontWeight="700" fill={MUTED}>proof</text>
        <line x1={394} y1={60} x2={474} y2={60} stroke={COVER_RED} strokeWidth={2.4} />
      </g>
      <Caption cx={250} y={128} text="it shows what happened once, with one question" />
    </D>
  );
}

/* ─── evidence-link ───────────────────────────────────────────────────── */
function EvidenceLink() {
  return (
    <D h={190}>
      <Label t="A CHANGE LINKED TO WHAT YOU SAW · AN EXAMPLE" />
      <g style={fx("ld-pop", 0)}><Box x={20} y={34} w={190} label="I SAW" lines={["It didn't wait."]} tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-pop", 0.25)}><Arrow x1={214} x2={282} y={60} tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-pop", 0.4)}><Box x={290} y={34} w={190} label="SO I CHANGED" lines={["I added a wait rule."]} tone={OPEN_GREEN} /></g>
      <g style={fx("ld-pop", 0.7)}>
        <rect x={20} y={100} width={460} height={30} rx={9} fill={PAPER} stroke={EDGE} strokeWidth={2} strokeDasharray="6 4" />
        <text x={250} y={120} textAnchor="middle" fontSize={12} fontWeight="700" fill={MUTED}>or keep your buddy, with a reason</text>
      </g>
      <Caption cx={250} y={160} text="the change comes from the evidence" />
    </D>
  );
}

/* ─── history ─────────────────────────────────────────────────────────── */
function History() {
  return (
    <D h={170}>
      <Label t="OLD TESTS ARE HISTORY" />
      <g style={fx("ld-pop", 0)}><Box x={20} y={34} w={190} label="OLD VERSION" lines={["its old tests", "are kept"]} tone={MUTED} /></g>
      <g style={fx("ld-pop", 0.25)}><Arrow x1={214} x2={282} y={68} tone={BLOCK_PURPLE} /><text x={248} y={58} textAnchor="middle" fontSize={11} fontWeight="800" fill={BLOCK_PURPLE}>change a rule</text></g>
      <g style={fx("ld-pop", 0.4)}><Box x={290} y={34} w={190} label="NEW VERSION" lines={["test it again"]} tone={BLOCK_PURPLE} dashed /></g>
      <Caption cx={250} y={128} text="kept, but they were about the old version" />
    </D>
  );
}

/* ─── mixup ───────────────────────────────────────────────────────────── */
function Mixup() {
  return (
    <D h={180}>
      <Label t="A MISMATCH · AN EXAMPLE" />
      <g style={fx("ld-pop", 0)}><Box x={20} y={34} w={206} label="THE BUDDY SHOWN" lines={["one version"]} tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-pop", 0.3)}><Box x={274} y={34} w={206} label="THE TEST REPORT" lines={["a different version"]} tone={AMBER} /></g>
      <g style={fx("ld-pop", 0.5)}>
        <circle cx={250} cy={58} r={14} fill={PAPER} stroke={COVER_RED} strokeWidth={2.4} />
        <text x={250} y={65} textAnchor="middle" fontSize={20} fontWeight="900" fill={COVER_RED}>≠</text>
      </g>
      <Caption cx={250} y={128} text="the report is not about the buddy on screen" />
      <Caption cx={250} y={148} text="match the buddy to the test made on it" />
    </D>
  );
}

/* ─── final ───────────────────────────────────────────────────────────── */
function Final() {
  return (
    <D h={190}>
      <Label t="MY FINAL BUDDY" />
      <g style={fx("ld-pop", 0)}>
        <Box x={20} y={34} w={206} label="CHOOSE ONE" lines={["one change your test", "points to"]} tone={BLOCK_PURPLE} />
        <text x={250} y={74} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={MUTED}>or</text>
        <Box x={274} y={34} w={206} label="OR KEEP IT" lines={["keep your buddy", "and say why"]} tone={BLOCK_PURPLE} />
      </g>
      <g style={fx("ld-pop", 0.4)}>
        <path d="M 250 98 L 250 118" stroke={MUTED} strokeWidth={2.4} />
        <path d="M 250 118 l -5 -8 M 250 118 l 5 -8" stroke={MUTED} strokeWidth={2.4} strokeLinecap="round" />
        <rect x={150} y={124} width={200} height={32} rx={10} fill={PAPER} stroke={EDGE} strokeWidth={2} />
        <text x={250} y={145} textAnchor="middle" fontSize={12.5} fontWeight="800" fill={INK}>test the final version</text>
      </g>
    </D>
  );
}

/* ─── recaps: read, never claim ───────────────────────────────────────── */
const ITEM_LABEL: Record<string, string> = {
  "asked-one-question": "asked one question", waited: "waited", "gave-a-hint": "gave a hint", "gave-the-answer": "gave the answer",
  "stayed-with-notes": "stayed with the notes", "said-what-is-missing": "said what was missing", "was-confusing": "was confusing", "helped-me-think": "helped me think",
};
const CHOICE_LABEL: Record<string, string> = {
  "keep-it": "kept my buddy", "change-a-rule": "changed a rule", "add-notes": "added notes", "change-the-job": "changed the job",
};
const one = (t: string, n = 58) => { const l = wrap(t, n)[0] ?? ""; return l.length < t.length ? `${l}…` : l; };

function MyEvidence({ projectId }: { projectId?: string }) {
  void projectId;
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  if (!state) return <NoBuddyLines lines={buddyUnreadLines(load)} />;
  const card = state.cards.reduce<(typeof state.cards)[number] | undefined>((a, c) => (!a || c.revision > a.revision ? c : a), undefined);
  const on = card ? Object.entries((card.fields.rules ?? {}) as Record<string, boolean>).filter(([, v]) => v === true).map(([k]) => (RULE_LABEL[k as keyof typeof RULE_LABEL] ?? k).replace(/\.$/, "").toLowerCase()) : [];
  const obs = lastOf(state.facts, (f) => f.kind === "observation");
  const items = ((obs?.data as { items?: string[] } | undefined)?.items ?? []).map((k) => ITEM_LABEL[k] ?? k);
  const conv = obs?.conversationId ? state.conversations.find((c) => c.id === obs.conversationId) : undefined;
  const ask = conv?.turns.find((t) => t.role === "learner" && t.text)?.text;
  const choice = noteOf(state, "design-choice");
  const picked = ((choice?.data as { choices?: string[] } | undefined)?.choices ?? []).map((k) => CHOICE_LABEL[k] ?? k);
  const rows: RecapRow[] = [
    { head: card ? `Buddy Card · version ${card.revision}` : "Buddy Card", detail: !card ? "No Buddy Card saved yet." : on.length ? one(`Rules: ${on.join("; ")}.`) : "No rules switched on yet.", saved: !!card },
    { head: "One real chat", detail: !obs ? "No test chat saved yet." : ask ? one(`You asked: ${ask}`) : "Chat saved.", saved: !!obs },
    { head: "Self-review (your own test)", detail: !obs ? "No self-review saved yet." : items.length ? one(`You saw: ${items.join(", ")}.`) : "Saved with nothing ticked.", saved: !!obs },
    { head: "My final choice", detail: !choice ? "No choice saved yet." : picked.length ? one(`Choice: ${picked.join(", ")}.`) : "Saved.", saved: !!choice },
  ];
  return <RecapRows rows={rows} header="FROM YOUR SAVED BUDDY · SELF-REVIEW · NOT COUNTED" />;
}

type OwnLab = { done?: boolean };

function PracticeStatusL8({ projectId }: { projectId?: string }) {
  const lid = projectId ?? L8;
  const { load } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = state?.cards[0];
  const hasRules = !!card && RULES.some((r) => (state?.cards ?? []).some((c) => (c.fields.rules as Record<string, boolean> | undefined)?.[r] === true));
  const hasNotes = !!state && state.cards.some((c) => Array.isArray(c.fields.sentenceIds) && (c.fields.sentenceIds as unknown[]).length > 0);
  const checked = !!state && state.facts.some((f) => f.kind === "check");
  const selfReview = !!state && state.facts.some((f) => f.kind === "observation");
  const mixup = !!readLab<OwnLab>(lid, "version-mixup", {})?.done;
  const honest = selfReview && mixup;
  const rows: RecapRow[] = [
    { head: "Build a buddy", detail: card ? "buddy card saved for your teacher" : "not done here", saved: !!card },
    { head: "Give it notes and rules", detail: hasNotes && hasRules ? "notes and rules saved on your card" : "not done here", saved: hasNotes && hasRules },
    { head: "Check its claims", detail: checked ? "a claim check saved for your teacher" : "not done here", saved: checked },
    { head: "Test it honestly", detail: honest ? "self-review saved; version mix-up fixed here" : selfReview ? "self-review saved; mix-up not done here" : "not done here", saved: honest },
  ];
  return <RecapRows rows={rows} header="SAVED ON THIS DEVICE · PREVIEW, NOT COUNTED" />;
}

export const VOICE_L8_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "voice-l8-whole-buddy": WholeBuddy,
  "voice-l8-hats": Hats,
  "voice-l8-saw-think": SawThink,
  "voice-l8-self-review": SelfReview,
  "voice-l8-plan": Plan,
  "voice-l8-learner-test": LearnerTest,
  "voice-l8-feedback": Feedback,
  "voice-l8-evidence-link": EvidenceLink,
  "voice-l8-history": History,
  "voice-l8-mixup": Mixup,
  "voice-l8-final": Final,
  "voice-l8-my-evidence": MyEvidence,
  "voice-l8-practice-status": PracticeStatusL8,
  "voice-l8-parent-line": ParentLinePreview,
};
