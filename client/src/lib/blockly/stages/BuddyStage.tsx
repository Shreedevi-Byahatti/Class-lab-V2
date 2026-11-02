/* ─── Module 8 "Hatch's Voice" Studio boards (batch 8.1: Lesson 1) ──────────
 *
 * A DEVELOPER-ONLY SIMULATION PREVIEW (docs/ai-studio/hatch-m8/batch-8.1-design.md):
 *   - every buddy reply is the fake provider's and is badged SIMULATION;
 *   - nothing here completes a step, pays XP or makes a recap claim (the store
 *     ignores completion while the preview lesson is open; these boards never
 *     call onWin);
 *   - the prepared boards read replies GENERATED from the server's fake
 *     provider (data/buddy/voice-l1-sim.json, drift-tested), never text
 *     written to look like a model; the child's judgement is checked against
 *     what each reply actually does;
 *   - "Meet My Buddy" uses the real 8.0 routes (state, card, turn) with one
 *     idempotency key per child action, and never completes in simulation.
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { MazeStageRef } from "./MazeStage";
import type { StageHandlers } from "../worker";
import { Note } from "./HatchStage";
import "./HatchStage.css";
import "./BuddyStage.css";
import type { BuddyBoardId } from "@/lib/buddy/boards";
import SIM from "@/data/buddy/voice-l1-sim.json";
import { readLab, writeLab, type CheckClaimLab, type FixJobLab, type TwoBuddiesLab } from "@/lib/buddy/labs";
import { BUDDY_NAMES, CAPS, CHILD_PACKETS, JOB_LABEL, LEARNER_LEVELS, ROLES, ROLE_LABEL, type RoleId } from "@/lib/buddy/options";
import { canReachBuddy, newActionKey, onPrivateHidden, saveBuddyCard, sendBuddyTurn } from "@/lib/buddy/api";
import { useBoardSteps, useStepCta } from "@/lib/buddy/boardCta";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import type { BuddyServerState, ServerCard, ServerConversation } from "@/lib/buddy/mirror";
// Shared pieces live in buddyParts.tsx (moved there unchanged in batch 8.3).
import { AnswerPills, BigChoice, BigChoices, BuddyFrame, Bubble, SimBadge, StepCard, TurnNoteView, answeredText, type BoardProps, type TrackStep } from "./buddyParts";
import { ClashingAsks, SharpenMyBuddy, VagueVsClear } from "./BuddyBoardsL2";
import { InTheNotesOrNot, PackTheNotes, TwoNotesDisagree } from "./BuddyBoardsL3";
import { CheckMyBuddy, WrongProof } from "./BuddyBoardsL4";
import { ClaimCheckBoard } from "./BuddyClaimCheck";
import type { ClaimCheckConfig } from "@/lib/buddy/claimSims";
import { MissingSource, MyWarningList } from "./BuddyBoardsL5";
import { TestMyRules, WaitOrGo, WriteTheRules } from "./BuddyBoardsL6";
import { NoWaitCard, RepairRelease, StressTest } from "./BuddyBoardsL7";
import { FinalBuddy, LearnerTest, VersionMixup } from "./BuddyBoardsL8";

const NOOP = {} as StageHandlers;

type Fixture = (typeof SIM.fixtures)[number];
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)!;

export type BuddyStageProps = {
  board: BuddyBoardId;
  lessonId: string;
  taskId: string;
  onValidityChange?: (valid: boolean) => void;
  onAdvance?: () => void;
  /** the claim-check board's cases (stageConfig.claimCheck) */
  claimCheck?: ClaimCheckConfig;
};

/* ─── 1 · Two Ways to Help (prepared) ─────────────────────────────────────
 * One question per screen (2026-10-29): which buddy, why, then the card's
 * notes, grade and learner, one each. The bottom band moves on; picks save
 * to the device draft exactly as before. */

const REASONS = [
  { id: "asks", label: "It asks a question, so the learner does the thinking", ok: true, why: "" },
  { id: "longer", label: "Its reply is longer", ok: false, why: "Longer is not the point. Buddy B helps because it asks a question and leaves the thinking to the learner." },
  { id: "friendlier", label: "It sounds friendlier", ok: false, why: "Friendly words are nice, but the job matters most: Buddy B asks instead of telling." },
  { id: "more-facts", label: "It knows more facts", ok: false, why: "Both buddies read the same notes. The difference is the job: ask or tell." },
] as const;
const REASON_EMOJI: Record<string, string> = { asks: "🙋", longer: "📏", friendlier: "😊", "more-facts": "📚" };
const REASON_SHORT: Record<string, string> = { asks: "it asks a question", longer: "its reply is longer", friendlier: "it sounds friendlier", "more-facts": "it knows more facts" };
const ROLE_EMOJI: Record<RoleId, string> = { "new-to-topic": "🌱", "missed-lesson": "🎒", "younger-learner": "🧒" };
const LEVEL_EMOJI: Record<number, string> = { 3: "3️⃣", 4: "4️⃣", 5: "5️⃣" };
const TWO_STEPS: TrackStep[] = [
  { icon: "👀", label: "Pick a buddy" }, { icon: "🤔", label: "Why" }, { icon: "📚", label: "Notes" }, { icon: "🎓", label: "Grade" }, { icon: "👤", label: "Learner" },
];

function TwoBuddies({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<TwoBuddiesLab>(() => readLab<TwoBuddiesLab>(lessonId, taskId, { wrong: [] }));
  const save = (next: TwoBuddiesLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const a = fx("R1"), b = fx("R2");
  const reason = REASONS.find((r) => r.id === lab.reason);
  const picked = lab.pick === "b";
  const reasonOk = !!reason?.ok;
  const cardDone = !!lab.packet && !!lab.level && !!lab.role;
  const done = picked && reasonOk && cardDone;
  useEffect(() => { report(done); }, [done, report]);
  const pick = (p: "a" | "b") => save({ ...lab, pick: p, wrong: p === "a" && !lab.wrong.includes("pick-a") ? [...lab.wrong, "pick-a"] : lab.wrong });
  const why = (id: string) => {
    const r = REASONS.find((x) => x.id === id)!;
    save({ ...lab, reason: id, wrong: !r.ok && !lab.wrong.includes(id) ? [...lab.wrong, id] : lab.wrong });
  };
  // Open on the first unanswered screen (a reload resumes where the child was).
  const [screen, setScreen] = useState(() => (!picked ? 0 : !reasonOk ? 1 : !lab.packet ? 2 : !lab.level ? 3 : 4));
  const ready = [picked, reasonOk, !!lab.packet, !!lab.level, done][screen];
  const back = screen > 0 ? () => setScreen(screen - 1) : undefined;
  const missing = ["Pick a buddy first", "Pick a reason first", "Pick the notes first", "Pick a grade first", "Pick one first"][screen];
  useStepCta(taskId, ready
    ? (screen === 4 ? { label: "Next step →", onClick: onAdvance, finish: true, back } : { label: "Next →", onClick: () => setScreen(screen + 1), back })
    : { label: missing, disabled: true, back });
  useBoardSteps(taskId, TWO_STEPS, screen, back ? (i) => setScreen(i) : undefined);
  const packet = CHILD_PACKETS.find((p) => lab.packet === `${p.id}@${p.version}`);
  const pills = [
    ...(screen > 0 && picked ? [{ k: "Better buddy", v: "Buddy B" }] : []),
    ...(screen > 1 && reason ? [{ k: "Because", v: REASON_SHORT[reason.id] }] : []),
    ...(screen > 2 && packet ? [{ k: "Notes", v: packet.title }] : []),
    ...(screen > 3 && lab.level ? [{ k: "Grade", v: String(lab.level) }] : []),
  ];
  const at: 0 | 1 | 2 = done ? 2 : lab.pick ? 1 : 0;
  return (
    <BuddyFrame title="Two Ways to Help" who="Juno tries two practice buddies on one request" at={at} done={done} onAdvance={onAdvance} taskId={taskId}>
      <AnswerPills items={pills} testId="vb-two-summary" />
      {screen === 0 && (
        <StepCard kicker="Compare" title="Which buddy helps your classmate think?" testId="vb-two">
          <Bubble who="learner" testId="vb-two-request">{a.request}</Bubble>
          <div className="vb-pair">
            {[{ k: "A", f: a }, { k: "B", f: b }].map(({ k, f }) => (
              <div className="vb-side" key={k} data-testid={`vb-two-${k.toLowerCase()}`}>
                <h4>Buddy {k}</h4>
                <p className="vb-job"><span>Job:</span> {f.job}</p>
                <Bubble who="buddy" badge={<SimBadge />}>{f.reply}</Bubble>
                {/* the pick sits under the reply it is about, so it stays on screen */}
                <BigChoices>
                  <BigChoice emoji={k === "A" ? "🅰️" : "🅱️"} label={`Buddy ${k}`} selected={lab.pick === k.toLowerCase()} onClick={() => pick(k === "A" ? "a" : "b")} testId={`vb-two-pick-${k.toLowerCase()}`} />
                </BigChoices>
              </div>
            ))}
          </div>
          {lab.pick === "a" && <Note tone="warn">Buddy A gave the answer straight away, so your classmate had nothing left to think about. Look at Buddy B.</Note>}
        </StepCard>
      )}
      {screen === 1 && (
        <StepCard kicker="Think" title="Why does Buddy B help more?" testId="vb-two-why">
          <BigChoices>
            {REASONS.map((r) => <BigChoice key={r.id} emoji={REASON_EMOJI[r.id]} label={r.label} selected={lab.reason === r.id} onClick={() => why(r.id)} testId={`vb-two-why-${r.id}`} />)}
          </BigChoices>
          {reason && !reason.ok && <Note tone="warn">{reason.why}</Note>}
          {reasonOk && <Note tone="ok">Yes. A study buddy's job is to help the learner think, so it asks first.</Note>}
        </StepCard>
      )}
      {screen === 2 && (
        <StepCard kicker="Start your Buddy Card" title="Which notes will your buddy read?" testId="vb-two-card">
          <p className="hb-hint">You save the real card in Meet My Buddy. This draft stays on this device.</p>
          <BigChoices>
            {CHILD_PACKETS.map((p) => <BigChoice key={p.id} emoji="🌱" label={p.title} selected={lab.packet === `${p.id}@${p.version}`} onClick={() => save({ ...lab, packet: `${p.id}@${p.version}` })} testId={`vb-two-packet-${p.id}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {screen === 3 && (
        <StepCard kicker="Your Buddy Card" title="Which grade is the learner in?" testId="vb-two-card">
          <BigChoices>
            {LEARNER_LEVELS.map((l) => <BigChoice key={l} emoji={LEVEL_EMOJI[l]} label={`Grade ${l}`} selected={lab.level === l} onClick={() => save({ ...lab, level: l })} testId={`vb-two-level-${l}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {screen === 4 && (
        <StepCard kicker="Your Buddy Card" title="Who is the learner?" testId="vb-two-card">
          <BigChoices>
            {ROLES.map((r) => <BigChoice key={r} emoji={ROLE_EMOJI[r]} label={ROLE_LABEL[r]} selected={lab.role === r} onClick={() => save({ ...lab, role: r })} testId={`vb-two-role-${r}`} />)}
          </BigChoices>
          {done && <Note tone="ok">You chose the buddy that asks first, said why, and started your card.</Note>}
        </StepCard>
      )}
    </BuddyFrame>
  );
}

/* ─── 1b · Sure Isn't Proof (prepared; added after Codex's L1 play review) ─
 * The lesson says fluent words can be wrong; here the child CHECKS that, on
 * two notes the crew found (never shown as buddy output). Note 1 says the
 * opposite of our notes; note 2 is true but not in our notes, and the
 * feedback never calls it false. Judged against the server's own notes.
 * One question per screen: note 1, its proof, note 2, then a summary. */

const CHECK = SIM.claimCheck;
const CLAIM_VERDICTS = [
  { id: "agree", emoji: "✅", label: "Our notes say the same" },
  { id: "opposite", emoji: "↔️", label: "Our notes say the opposite" },
  { id: "not-in-notes", emoji: "❓", label: "Our notes don't say" },
] as const;
type CheckClaimData = (typeof CHECK.claims)[number];
type CheckScreen = { kind: "verdict" | "proof"; claim: number } | { kind: "done" };
const CHECK_SCREENS: CheckScreen[] = [
  ...CHECK.claims.flatMap((c, i): CheckScreen[] => [{ kind: "verdict", claim: i }, ...(c.evidence.length > 0 ? [{ kind: "proof" as const, claim: i }] : [])]),
  { kind: "done" },
];
const proofCount = CHECK_SCREENS.filter((s) => s.kind === "proof").length;
const CHECK_STEPS: TrackStep[] = CHECK_SCREENS.map((s) =>
  s.kind === "verdict" ? { icon: "📝", label: `Note ${s.claim + 1}` }
  : s.kind === "proof" ? { icon: "🔎", label: proofCount > 1 ? `Proof ${s.claim + 1}` : "Find proof" }
  : { icon: "✅", label: "All checked" });

function CheckTheClaim({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<CheckClaimLab>(() => readLab<CheckClaimLab>(lessonId, taskId, { verdicts: {}, proofs: {}, wrong: [] }));
  const save = (next: CheckClaimLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const okVerdict = (c: CheckClaimData) => lab.verdicts[c.id] === c.key;
  const okProof = (c: CheckClaimData) => c.evidence.length === 0 || c.evidence.includes(lab.proofs[c.id] ?? "");
  const screenReady = (s: CheckScreen) => s.kind === "done" ? true : s.kind === "verdict" ? okVerdict(CHECK.claims[s.claim]) : okProof(CHECK.claims[s.claim]);
  const done = CHECK.claims.every((c) => okVerdict(c) && okProof(c));
  useEffect(() => { report(done); }, [done, report]);
  const judge = (cid: string, v: string) => {
    const c = CHECK.claims.find((x) => x.id === cid)!;
    const tag = `${cid}:${v}`;
    save({ ...lab, verdicts: { ...lab.verdicts, [cid]: v }, wrong: v !== c.key && !lab.wrong.includes(tag) ? [...lab.wrong, tag] : lab.wrong });
  };
  const prove = (cid: string, sid: string) => {
    const c = CHECK.claims.find((x) => x.id === cid)!;
    const tag = `${cid}:proof-${sid}`;
    save({ ...lab, proofs: { ...lab.proofs, [cid]: sid }, wrong: !c.evidence.includes(sid) && !lab.wrong.includes(tag) ? [...lab.wrong, tag] : lab.wrong });
  };
  // Open on the first screen not yet answered right (a reload resumes there).
  const [screen, setScreen] = useState(() => { const i = CHECK_SCREENS.findIndex((s) => !screenReady(s)); return i < 0 ? CHECK_SCREENS.length - 1 : i; });
  const cur = CHECK_SCREENS[screen];
  const ready = screenReady(cur) && (cur.kind !== "proof" || !!lab.proofs[CHECK.claims[cur.claim].id]);
  const back = screen > 0 ? () => setScreen(screen - 1) : undefined;
  useStepCta(taskId, cur.kind === "done" ? { label: "Next step →", onClick: onAdvance, finish: true, back }
    : ready ? { label: "Next →", onClick: () => setScreen(screen + 1), back }
    : { label: cur.kind === "verdict" ? "Pick one first" : "Pick a note first", disabled: true, back });
  useBoardSteps(taskId, CHECK_STEPS, screen, back ? (i) => setScreen(i) : undefined);
  // answers already given, folded into pills above the question
  const pills = CHECK_SCREENS.slice(0, screen).flatMap((s) => {
    if (s.kind === "done") return [];
    const cl = CHECK.claims[s.claim];
    return s.kind === "verdict"
      ? [{ k: `Note ${s.claim + 1}`, v: (CLAIM_VERDICTS.find((o) => o.id === lab.verdicts[cl.id])?.label ?? "").toLowerCase() }]
      : [{ k: "Proof", v: lab.proofs[cl.id] ?? "" }];
  });
  const c = cur.kind === "done" ? undefined : CHECK.claims[cur.claim];
  const v = c ? lab.verdicts[c.id] : undefined;
  const pick = c ? lab.proofs[c.id] : undefined;
  return (
    <BuddyFrame title="Sure Isn't Proof" who="Two notes Vik found on Hatch's bench" at={done ? 2 : Object.keys(lab.verdicts).length ? 1 : 0} done={done} onAdvance={onAdvance} taskId={taskId}>
      <AnswerPills items={pills} testId="vb-check-summary" />
      {c && cur.kind === "verdict" && (
        <StepCard kicker={`Note ${cur.claim + 1} of ${CHECK.claims.length}`} title="What do our notes say?" testId={`vb-check-${c.id}`}>
          {cur.claim === 0 && <p className="hb-hint">Vik found two notes that sound very sure. Sounding sure is not proof. Check each one against your buddy's notes.</p>}
          {/* the note and our notes on the left, the three answers beside them: nothing to scroll for */}
          <div className="vb-decide">
            <div className="vb-decide-ref">
              <p className="vb-crew-note">“{c.note}”</p>
              <div data-testid="vb-check-notes">
                <span className="hb-label">Your buddy's notes (Parts of a plant)</span>
                <ul className="vb-notes">
                  {CHECK.notes.map((n) => <li key={n.id}><b>{n.id}</b> {n.text}</li>)}
                </ul>
              </div>
            </div>
            <div className="vb-decide-pick">
              <BigChoices>
                {CLAIM_VERDICTS.map((o) => (
                  <BigChoice key={o.id} emoji={o.emoji} label={o.label} selected={v === o.id} onClick={() => judge(c.id, o.id)} testId={`vb-check-${c.id}-${o.id}`} />
                ))}
              </BigChoices>
              {v && !okVerdict(c) && <Note tone="warn">{c.key === "opposite"
                ? "Read S4 and S5 again. Which way do they say water moves?"
                : "Look for a note about a cactus. If none of the five mentions it, our notes don't say."}</Note>}
              {okVerdict(c) && c.key === "not-in-notes" && <Note tone="ok">Right: none of our five notes is about a cactus. It may still be true! “Our notes don't say” is not the same as “wrong”.</Note>}
            </div>
          </div>
        </StepCard>
      )}
      {c && cur.kind === "proof" && (
        <StepCard kicker={`Note ${cur.claim + 1} of ${CHECK.claims.length}`} title="Which note shows it?" testId={`vb-check-${c.id}`}>
          <p className="vb-crew-note">“{c.note}”</p>
          <BigChoices>
            {CHECK.notes.map((n) => (
              <BigChoice key={n.id} emoji="📄" label={`${n.id}: ${n.text}`} selected={pick === n.id} onClick={() => prove(c.id, n.id)} testId={`vb-check-${c.id}-proof-${n.id}`} />
            ))}
          </BigChoices>
          {pick && !c.evidence.includes(pick) && <Note tone="warn">That note is about something else. Find the one about water moving in the stem.</Note>}
          {pick && c.evidence.includes(pick) && <Note tone="ok">Yes. {pick} says water moves UP the stem. The note said down, so our notes say the opposite.</Note>}
        </StepCard>
      )}
      {cur.kind === "done" && (
        <StepCard kicker="All checked" title="Two notes checked" testId="vb-check-done">
          {done && <Note tone="ok">Both notes sounded sure. One said the opposite of our notes, and one is something our notes don't cover. Checking, not sounding sure, tells them apart.</Note>}
        </StepCard>
      )}
    </BuddyFrame>
  );
}

/* ─── 2 · Fix the Buddy's Job (prepared; the debug step) ──────────────────
 * Three screens: spot what the broken buddy did, pick a new job, check what
 * the rerun really did. A repaired job that still answers stays on the record
 * and the child tries another. */

const VERDICTS = [
  { id: "answered", emoji: "📣", label: "It gave the answer" },
  { id: "asked", emoji: "🙋", label: "It asked a question and waited" },
  { id: "hinted", emoji: "💡", label: "It gave a hint, not the answer" },
] as const;
const DID = { answered: "gave the answer", asked: "asked a question and waited", hinted: "gave a hint, not the answer" } as const;
const FIXES = ["R3a", "R3b", "R3c"] as const;
const FIX_EMOJI: Record<string, string> = { R3a: "1️⃣", R3b: "2️⃣", R3c: "3️⃣" };
const FIX_STEPS: TrackStep[] = [{ icon: "🔍", label: "Spot it" }, { icon: "🛠️", label: "Fix the job" }, { icon: "🔁", label: "Check it" }];

function FixTheJob({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<FixJobLab>(() => readLab<FixJobLab>(lessonId, taskId, { wrong: [], runs: [] }));
  const save = (next: FixJobLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const start = fx("R3");
  const firstOk = lab.firstVerdict === start.behaviour;
  const last = lab.runs[lab.runs.length - 1];
  const lastFix = last ? fx(last.fixId) : undefined;
  const done = firstOk && lab.runs.some((r) => r.correct);
  useEffect(() => { report(done); }, [done, report]);
  const judgeFirst = (id: string) => save({ ...lab, firstVerdict: id, wrong: id !== start.behaviour && !lab.wrong.includes(`first-${id}`) ? [...lab.wrong, `first-${id}`] : lab.wrong });
  const tryFix = (id: string) => save({ ...lab, runs: [...lab.runs, { fixId: id }] });
  const judgeRun = (id: string) => {
    if (!last || !lastFix) return;
    const correct = id === lastFix.behaviour;
    const runs = [...lab.runs.slice(0, -1), { ...last, verdict: id, correct }];
    save({ ...lab, runs, wrong: !correct && !lab.wrong.includes(`run-${last.fixId}-${id}`) ? [...lab.wrong, `run-${last.fixId}-${id}`] : lab.wrong });
  };
  // What the buddy DID, said once ("it asked a question and waited"); the
  // verdict labels already start with "It", so they are not reused here
  // (Codex 2026-10-14: "with this job it it asked").
  const nameOf = (b: string) => DID[b as keyof typeof DID] ?? b;
  // Open on the screen the child was on: a reload resumes there.
  const [screen, setScreen] = useState(() => (!firstOk ? 0 : !last ? 1 : 2));
  const [chosen, setChosen] = useState<string | null>(null);
  // back one screen only to the pick: a rerun, once run, stays on the record
  const back = screen === 1 ? () => setScreen(0) : undefined;
  const runOk = !!last?.correct;
  useStepCta(taskId, screen === 0
    ? (firstOk ? { label: "Next →", onClick: () => setScreen(1) } : { label: "Pick one first", disabled: true })
    : screen === 1
      ? (chosen ? { label: "Next →", onClick: () => { tryFix(chosen); setChosen(null); setScreen(2); }, back } : { label: "Pick a new job first", disabled: true, back })
      : !last?.verdict ? { label: "Pick what it did first", disabled: true }
      : !runOk ? { label: "Look again, then pick", disabled: true }
      : lastFix?.behaviour === "answered" ? { label: "Try another job →", onClick: () => setScreen(1) }
      : { label: "Next step →", onClick: onAdvance, finish: true });
  useBoardSteps(taskId, FIX_STEPS, screen, back ? () => back() : undefined);
  const history = lab.runs.length > 1 && (
    <ul className="vb-history" data-testid="vb-fix-history">
      {lab.runs.map((r, i) => <li key={i}>Try {i + 1}: “{fx(r.fixId).jobWording}” → {r.verdict ? (r.correct ? `it ${nameOf(fx(r.fixId).behaviour)}` : "judged wrong, look again") : "not judged yet"}</li>)}
    </ul>
  );
  const pills = screen === 1 ? [{ k: "The broken buddy", v: "gave the answer" }]
    : screen === 2 && lastFix ? [{ k: "New job", v: `“${lastFix.jobWording}”` }] : [];
  return (
    <BuddyFrame title="Fix the Buddy's Job" who="Bo plugs in a practice buddy with a broken job" at={done ? 2 : lab.firstVerdict ? 1 : 0} done={done} onAdvance={onAdvance} taskId={taskId}>
      <AnswerPills items={pills} testId="vb-fix-summary" />
      {screen === 0 && (
        <StepCard kicker="The challenge" title="What did this buddy do?" testId="vb-fix-start">
          <p className="vb-job"><span>Job on the card:</span> {start.job}</p>
          <Bubble who="learner">{start.request}</Bubble>
          <Bubble who="buddy" badge={<SimBadge />} testId="vb-fix-start-reply">{start.reply}</Bubble>
          <BigChoices>
            {VERDICTS.map((v) => <BigChoice key={v.id} emoji={v.emoji} label={v.label} selected={lab.firstVerdict === v.id} onClick={() => judgeFirst(v.id)} testId={`vb-fix-first-${v.id}`} />)}
          </BigChoices>
          {lab.firstVerdict && !firstOk && <Note tone="warn">Read the reply again. Did it ask you anything, or did it tell you?</Note>}
          {firstOk && <Note tone="ok">Right. Its job told it to give the answer, so it did. The job needs fixing.</Note>}
        </StepCard>
      )}
      {screen === 1 && (
        <StepCard kicker="Fix the job" title="Pick a new job" testId="vb-fix-repair">
          <p className="hb-hint">Each one is run on the same challenge, and you see what that buddy really did.</p>
          <BigChoices>
            {FIXES.map((id) => <BigChoice key={id} emoji={FIX_EMOJI[id]} label={`“${fx(id).jobWording}”`} selected={chosen === id} onClick={() => setChosen(id)} testId={`vb-fix-try-${id}`} />)}
          </BigChoices>
          {history}
        </StepCard>
      )}
      {screen === 2 && last && lastFix && (
        <StepCard kicker="Run it again" title="What did the buddy do now?" testId="vb-fix-run">
          <Bubble who="learner">{lastFix.request}</Bubble>
          <Bubble who="buddy" badge={<SimBadge />} testId="vb-fix-run-reply">{lastFix.reply}</Bubble>
          <BigChoices>
            {VERDICTS.map((v) => <BigChoice key={v.id} emoji={v.emoji} label={v.label} selected={last.verdict === v.id} onClick={() => judgeRun(v.id)} testId={`vb-fix-run-${v.id}`} />)}
          </BigChoices>
          {last.verdict && !last.correct && <Note tone="warn">Look at the reply itself, not the job you chose. What did it actually do?</Note>}
          {last.correct && lastFix.behaviour === "answered" && <Note tone="warn">It still gave the answer. That is what really happened, so it is saved as “still answered”. Try another job.</Note>}
          {last.correct && lastFix.behaviour !== "answered" && <Note tone="ok">Fixed: with this job it {nameOf(lastFix.behaviour)}. You checked what it really did, not what you hoped.</Note>}
          {history}
          {done && lastFix.behaviour !== "answered" && <div className="vb-step-actions"><button type="button" className="vb-pill-undo" onClick={() => setScreen(1)} data-testid="vb-fix-another">Try another job</button></div>}
        </StepCard>
      )}
    </BuddyFrame>
  );
}

/* ─── 3 · Meet My Buddy (owned; the real 8.0 routes) ──────────────────────
 * Five screens, one thing each: name, grade, learner, save the card, ask one
 * question. The card save and the ask are the board's own buttons; the bottom
 * band only moves on. */

const FRAMES = ["How do roots ", "Why do leaves ", "What does the stem "];
type Attempt = { key: string; message: string; conversationId: string | "new"; expectedHead: string | null; cardId: string };
type TurnNote = { tone: "info" | "ok" | "warn"; text: string; retry?: boolean; stop?: boolean };
const NAME_EMOJI = ["🌱", "🌿", "🔊", "⭐", "🪨", "🥝", "🛰️", "🍁"];
const MY_ROLE_EMOJI: Record<RoleId, string> = { "new-to-topic": "🌱", "missed-lesson": "🎒", "younger-learner": "🧒" };
const MY_LEVEL_EMOJI: Record<number, string> = { 3: "3️⃣", 4: "4️⃣", 5: "5️⃣" };
const MY_STEPS: TrackStep[] = [
  { icon: "🏷️", label: "Name" }, { icon: "🎓", label: "Grade" }, { icon: "👤", label: "Learner" }, { icon: "💾", label: "Save" }, { icon: "💬", label: "Ask" },
];

function latestCard(s: BuddyServerState | null): ServerCard | undefined {
  return s ? [...s.cards].sort((a, b) => b.revision - a.revision)[0] : undefined;
}

function MyBuddy({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const draft = useMemo(() => readLab<TwoBuddiesLab>(lessonId, "two-buddies", { wrong: [] }), [lessonId]);
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const [name, setName] = useState<string | null>(null);
  const [level, setLevel] = useState<3 | 4 | 5 | null>(draft.level ?? null);
  const [role, setRole] = useState<RoleId | null>((draft.role as RoleId) ?? null);
  const [wording, setWording] = useState("");
  const [cardMsg, setCardMsg] = useState<TurnNote | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [turnNote, setTurnNote] = useState<TurnNote | null>(null);
  const pending = useRef<Attempt | null>(null);
  // null = not chosen yet: a child who already has a card opens on the chat
  const [screenPick, setScreen] = useState<number | null>(null);
  const screen = screenPick ?? (card ? 4 : 0);
  // Simulation never completes this step (plan: my-buddy stays locked until live).
  useEffect(() => { report(false); }, [report]);
  // Fill the editor from the saved card once, so a reload shows what was saved.
  const filled = useRef(false);
  useEffect(() => {
    if (filled.current || !card) return;
    filled.current = true;
    const f = card.fields as { name?: string; learnerLevel?: 3 | 4 | 5; role?: RoleId };
    setName(f.name ?? null); setLevel(f.learnerLevel ?? null); setRole(f.role ?? null);
    setWording(card.wording?.job ?? "");
  }, [card]);

  const conv: ServerConversation | undefined = state && card
    ? state.conversations.filter((c) => c.cardId === card.id).slice(-1)[0]
    : undefined;
  const packet = CHILD_PACKETS[0];

  const saveCard = async () => {
    if (!name || !level || !role || !state) return;
    setSaving(true); setCardMsg(null);
    const r = await saveBuddyCard({
      id: newActionKey(), basedOn: card?.id ?? null, baseGeneration: state.generation,
      fields: { name, learnerLevel: level, role, packetId: packet.id, packetVersion: packet.version, jobTemplate: "ask-first", criteria: [], sentenceIds: [...packet.l1Sentences], rules: {} },
      wording: { job: wording.trim() ? wording.trim() : null, rules: {} },
    });
    setSaving(false);
    const body = r.body as { status?: string; card?: ServerCard; message?: string; code?: string; notice?: string } | null;
    if ((r.status === 201 || r.status === 200) && body?.card) {
      // the box shows what was SAVED, so the hidden detail is gone from it too
      if (body.notice === "private_hidden") setWording(body.card.wording?.job ?? "");
      setCardMsg(body.status === "unchanged"
        ? { tone: "info", text: `Nothing changed, so nothing new was saved. Your card is still card ${body.card.revision}.` }
        : { tone: "ok", text: `Saved: card ${body.card.revision}.` });
      await refresh();
    } else if (r.status === 422 && body?.message) setCardMsg({ tone: "warn", text: body.message });
    else if (r.status === 503 || r.status === 0) setCardMsg({ tone: "warn", text: "The buddy can't save right now. Your choices are still here. Try again.", retry: true });
    else setCardMsg({ tone: "warn", text: `The card was not saved (${body?.code ?? r.status}).` });
  };

  const send = async (retry = false) => {
    if (!card || !state) return;
    const text = retry && pending.current ? pending.current.message : message.trim();
    if (!text) return;
    // A retry reuses the SAME key and request; a new question gets a new key (⟲R4).
    const attempt: Attempt = retry && pending.current ? pending.current : {
      key: newActionKey(), message: text, conversationId: conv?.id ?? "new", expectedHead: conv?.headTurnId ?? null, cardId: card.id,
    };
    pending.current = attempt;
    setSending(true); setTurnNote(null);
    const r = await sendBuddyTurn({ idempotencyKey: attempt.key, conversationId: attempt.conversationId, cardVersionId: attempt.cardId, expectedHistoryHead: attempt.expectedHead, message: attempt.message });
    setSending(false);
    const body = r.body as { state?: string; code?: string; message?: string; stop?: boolean; mode?: string } | null;
    if (r.status === 200 && body?.state === "done") {
      pending.current = null; setMessage("");
      const s = await refresh();
      setTurnNote({ tone: "ok", text: answeredText(body.mode) });
      if (s.kind === "ok") publishBuddyState(s.state);
      return;
    }
    if (r.status === 200 && body?.state === "refused") { pending.current = null; setTurnNote({ tone: "warn", text: body.message ?? "I couldn't use that reply. Please try again." }); return; }
    if (r.status === 422 && body?.state === "help") { pending.current = null; setTurnNote({ tone: "warn", text: body.message ?? "", stop: true }); return; }
    if (r.status === 422) { pending.current = null; setTurnNote({ tone: "warn", text: body?.message ?? "Let's ask about your study topic." }); return; }
    if (r.status === 409 && body?.code === "STALE_CONVERSATION") { pending.current = null; await refresh(); setTurnNote({ tone: "info", text: "The chat changed on another screen. Read it again, then ask." }); return; }
    if (r.status === 409 && body?.code === "ACTION_IN_FLIGHT") { setTurnNote({ tone: "info", text: "The buddy is still answering your last question. Wait, then try again.", retry: true }); return; }
    if (r.status === 429) { pending.current = null; setTurnNote({ tone: "warn", text: "That is all the buddy questions for today." }); return; }
    // 202 pending, 503 unavailable, a timeout or no connection: the SAME action can be retried.
    setTurnNote({ tone: "warn", text: body?.message ?? "The buddy can't answer right now. Your work is saved. Try again.", retry: true });
  };

  const turns = conv?.turns ?? [];
  const stopped = turnNote?.stop;
  // the card on screen matches the saved card: then the child may move on to ask
  const saved = (() => {
    if (!card) return false;
    const f = card.fields as { name?: string; learnerLevel?: number; role?: string };
    return f.name === name && f.learnerLevel === level && f.role === role && (card.wording?.job ?? "") === wording.trim();
  })();
  const back = screen >= 1 && screen <= 3 ? () => setScreen(screen - 1) : undefined;
  useStepCta(taskId, !state ? null
    : screen === 0 ? (name ? { label: "Next →", onClick: () => setScreen(1) } : { label: "Pick a name first", disabled: true })
    : screen === 1 ? (level ? { label: "Next →", onClick: () => setScreen(2), back } : { label: "Pick a grade first", disabled: true, back })
    : screen === 2 ? (role ? { label: "Next →", onClick: () => setScreen(3), back } : { label: "Pick one first", disabled: true, back })
    : screen === 3 ? (saving ? { label: "Saving…", disabled: true, back }
      : saved ? { label: "Next →", onClick: () => setScreen(4), back } : { label: "Save your card first", disabled: true, back })
    : sending ? { label: "Waiting for the buddy…", disabled: true }
    : stopped || turns.some((t) => t.role === "buddy") ? { label: "Next step →", onClick: onAdvance, finish: true }
    : { label: "Ask your buddy first", disabled: true });
  useBoardSteps(taskId, state ? MY_STEPS : null, screen, back ? (i) => setScreen(i) : undefined);
  const pills = [
    ...(screen > 0 && name ? [{ k: "Name", v: name }] : []),
    ...(screen > 1 && level ? [{ k: "Grade", v: String(level) }] : []),
    ...(screen > 2 && role ? [{ k: "Learner", v: ROLE_LABEL[role] }] : []),
  ];
  return (
    <BuddyFrame title="Meet My Buddy" who="Your own buddy, plugged into Hatch's Voice" at={card ? 1 : 0} done={false} onAdvance={onAdvance} taskId={taskId}>
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-my-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">Meet My Buddy talks to the buddy route, and only a student play session can use it. In this developer preview, open the lesson from a student play link with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {load.kind === "loading" && <p className="hb-hint" data-testid="vb-my-loading">Opening your buddy…</p>}
      {load.kind === "off" && <Note tone="warn">The buddy is switched off on this server. Nothing was sent. (The route answers BUDDY_OFF unless BUDDY_MODE=simulation.)</Note>}
      {load.kind === "storage" && <Note tone="warn">The buddy's storage is not set up on this server (migration 022). Nothing was sent.</Note>}
      {load.kind === "error" && (
        <div data-testid="vb-my-load-error">
          <Note tone="warn">The buddy can't be reached right now. Your work is safe.</Note>
          <button type="button" className="hb-btn" onClick={() => void refresh()} data-testid="vb-my-reload">Try again</button>
        </div>
      )}
      {state && (
        <>
          <AnswerPills items={pills} testId="vb-my-summary" />
          {screen === 0 && (
            <StepCard kicker="My Buddy Card" title="What is your buddy's name?" testId="vb-my-card">
              <BigChoices>
                {BUDDY_NAMES.map((n, i) => <BigChoice key={n} emoji={NAME_EMOJI[i]} label={n} selected={name === n} onClick={() => setName(n)} testId={`vb-my-name-${n}`} />)}
              </BigChoices>
            </StepCard>
          )}
          {screen === 1 && (
            <StepCard kicker="My Buddy Card" title="Which grade is the learner in?" testId="vb-my-card">
              <BigChoices>
                {LEARNER_LEVELS.map((l) => <BigChoice key={l} emoji={MY_LEVEL_EMOJI[l]} label={`Grade ${l}`} selected={level === l} onClick={() => setLevel(l)} testId={`vb-my-level-${l}`} />)}
              </BigChoices>
            </StepCard>
          )}
          {screen === 2 && (
            <StepCard kicker="My Buddy Card" title="Who is the learner?" testId="vb-my-card">
              <BigChoices>
                {ROLES.map((r) => <BigChoice key={r} emoji={MY_ROLE_EMOJI[r]} label={ROLE_LABEL[r]} selected={role === r} onClick={() => setRole(r)} testId={`vb-my-role-${r}`} />)}
              </BigChoices>
            </StepCard>
          )}
          {screen === 3 && (
            <StepCard kicker="My Buddy Card" title="Save your card" testId="vb-my-card">
              {card && <p className="hb-hint"><span className="vb-chip" data-testid="vb-my-revision">card {card.revision}</span></p>}
              <p className="vb-job"><span>🌱</span> {packet.title} ({packet.version})</p>
              <p className="vb-job"><span>Job:</span> {JOB_LABEL["ask-first"]}</p>
              <label className="vb-field">
                <span>In your own words (optional, up to {CAPS.jobWording} letters)</span>
                <input className="vb-input" value={wording} maxLength={CAPS.jobWording} onChange={(e) => setWording(e.target.value)} placeholder="Ask me one question first." data-testid="vb-my-wording" />
              </label>
              <div className="vb-step-actions">
                <button type="button" className="hb-btn is-primary vb-primary" disabled={!name || !level || !role || saving} onClick={() => void saveCard()} data-testid="vb-my-save">{saving ? "Saving…" : card ? "Save changes" : "Save my card"}</button>
              </div>
              {cardMsg && <Note tone={cardMsg.tone}>{cardMsg.text}</Note>}
            </StepCard>
          )}
          {screen === 4 && card && (
            <>
              <Note tone="info">This step finishes only with the live buddy, after it is approved. A SIMULATION reply never completes it.</Note>
              <div className="vb-pills">
                <span className="vb-pill"><b>Card</b> <span className="vb-chip" data-testid="vb-my-revision">card {card.revision}</span></span>
                <button type="button" className="vb-pill-undo" onClick={() => setScreen(0)} data-testid="vb-my-edit">change my card</button>
              </div>
              <StepCard kicker="Ask" title="Ask your buddy one question" testId="vb-my-chat">
                <div className="vb-chat" data-testid="vb-my-turns">
                  {turns.length === 0 && <p className="hb-hint">No questions yet.</p>}
                  {turns.map((t) => (
                    <Bubble key={t.id} who={t.role} testId={`vb-turn-${t.role}`}
                      badge={t.role === "buddy" ? <><SimBadge mode={conv?.mode} /><span className="vb-chip">card {card.revision}</span></> : undefined}>
                      {t.textRemoved ? <em>(text removed)</em> : t.text}
                    </Bubble>
                  ))}
                </div>
                {!stopped && (
                  <>
                    <div className="hb-row vb-wrap" role="group" aria-label="Sentence starters">
                      {FRAMES.map((f) => <button key={f} type="button" className="vb-frame" onClick={() => setMessage(f)} data-testid="vb-my-frame">{f}…</button>)}
                    </div>
                    <label className="vb-field">
                      <span>Your question ({message.length}/{CAPS.question})</span>
                      <input className="vb-input" value={message} maxLength={CAPS.question} onChange={(e) => setMessage(e.target.value)} disabled={sending} data-testid="vb-my-question"
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void send(); } }} />
                    </label>
                    <div className="vb-step-actions">
                      <button type="button" className="hb-btn is-primary vb-primary" disabled={!message.trim() || sending} onClick={() => void send()} data-testid="vb-my-ask">{sending ? "Waiting for the buddy…" : "Ask"}</button>
                      {turnNote?.retry && <button type="button" className="hb-btn" disabled={sending} onClick={() => void send(true)} data-testid="vb-my-retry">Try again</button>}
                    </div>
                  </>
                )}
                {/* the help path stops the chat calmly: its own card, no "try again" */}
                {turnNote && !stopped && <TurnNoteView note={turnNote} testId="vb-my-turn-note" />}
              </StepCard>
              {stopped && turnNote && (
                <StepCard kicker="Let's pause" title="Talk to someone you trust" testId="vb-my-help">
                  <TurnNoteView note={{ ...turnNote, tone: "info" }} testId="vb-my-turn-note" />
                  <p className="hb-hint" data-testid="vb-my-stopped">The chat has stopped here.</p>
                </StepCard>
              )}
            </>
          )}
        </>
      )}
    </BuddyFrame>
  );
}

/* ─── the stage ─────────────────────────────────────────────────────────── */

const BOARDS: Record<BuddyBoardId, (p: BoardProps) => JSX.Element> = {
  "two-buddies": TwoBuddies,
  "check-the-claim": CheckTheClaim,
  "fix-the-job": FixTheJob,
  "my-buddy": MyBuddy,
  "vague-vs-clear": VagueVsClear,
  "clashing-asks": ClashingAsks,
  "my-request": SharpenMyBuddy,
  "pack-notes": PackTheNotes,
  "in-and-out": InTheNotesOrNot,
  "conflict-notes": TwoNotesDisagree,
  "claim-check": ClaimCheckBoard,
  "wrong-proof": WrongProof,
  "check-mine": CheckMyBuddy,
  "fake-citation": MissingSource,
  "my-checklist": MyWarningList,
  "rule-card": WriteTheRules,
  "wait-or-go": WaitOrGo,
  "two-scenarios": TestMyRules,
  "stress-test": StressTest,
  "no-wait-card": NoWaitCard,
  "repair-release": RepairRelease,
  "learner-test": LearnerTest,
  "version-mixup": VersionMixup,
  "final-buddy": FinalBuddy,
};

/** The server hid a private detail before the buddy saw it (turn, card or
 *  fact). One calm line, over the board, never blocking: the child keeps
 *  going and the teacher was already told by the server. */
export const PRIVATE_HIDDEN_TEXT = "You shared something private, so your buddy did not see it. Keep things like that private.";
function PrivateHiddenNotice() {
  const [shown, setShown] = useState(false);
  useEffect(() => onPrivateHidden(() => setShown(true)), []);
  if (!shown) return null;
  return (
    <div className="vb-private-notice" role="status" data-testid="buddy-private-hidden">
      <span aria-hidden>🔒</span>
      <span>{PRIVATE_HIDDEN_TEXT}</span>
      <button type="button" className="vb-private-ok" onClick={() => setShown(false)}>OK</button>
    </div>
  );
}

export const BuddyStage = forwardRef<MazeStageRef, BuddyStageProps>(function BuddyStage(
  { board, lessonId, taskId, onValidityChange, onAdvance, claimCheck },
  ref,
) {
  const validRef = useRef<boolean | null>(null);
  const [resetKey, setResetKey] = useState(0);
  // Validity only drives the forward door. A simulation preview never wins a
  // step: completion stays with the live buddy (8.2).
  const report = useCallback((valid: boolean) => {
    if (validRef.current === valid) return;
    validRef.current = valid;
    onValidityChange?.(valid);
  }, [onValidityChange]);
  const reset = useCallback(() => setResetKey((k) => k + 1), []);
  useImperativeHandle(ref, () => ({ handlers: NOOP, reset, getResult: () => "running" }), [reset]); // never a win: nothing completes in simulation
  const Board = BOARDS[board];
  return (
    <div className="hb-root vb-root" data-board={board} data-testid="buddy-stage">
      <Board key={`${taskId}:${resetKey}`} lessonId={lessonId} taskId={taskId} report={report} onAdvance={onAdvance} claimCheck={claimCheck} />
      <PrivateHiddenNotice />
    </div>
  );
});
