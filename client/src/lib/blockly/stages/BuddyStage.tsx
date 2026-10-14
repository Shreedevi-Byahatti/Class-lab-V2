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
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode } from "react";
import type { MazeStageRef } from "./MazeStage";
import type { StageHandlers } from "../worker";
import { Choice, Note, Phases } from "./HatchStage";
import "./HatchStage.css";
import "./BuddyStage.css";
import type { BuddyBoardId } from "@/lib/buddy/boards";
import SIM from "@/data/buddy/voice-l1-sim.json";
import { readLab, writeLab, type CheckClaimLab, type FixJobLab, type TwoBuddiesLab } from "@/lib/buddy/labs";
import { BUDDY_NAMES, CAPS, CHILD_PACKETS, JOB_LABEL, LEARNER_LEVELS, ROLES, ROLE_LABEL, type RoleId } from "@/lib/buddy/options";
import { canReachBuddy, newActionKey, saveBuddyCard, sendBuddyTurn } from "@/lib/buddy/api";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import type { BuddyServerState, ServerCard, ServerConversation } from "@/lib/buddy/mirror";

const NOOP = {} as StageHandlers;

type Fixture = (typeof SIM.fixtures)[number];
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)!;

export type BuddyStageProps = {
  board: BuddyBoardId;
  lessonId: string;
  taskId: string;
  onValidityChange?: (valid: boolean) => void;
  onAdvance?: () => void;
};
type BoardProps = { lessonId: string; taskId: string; report: (valid: boolean) => void; onAdvance?: () => void };

/* ─── shared pieces ──────────────────────────────────────────────────────── */

/** The mode badge every reply carries. Never omitted (P16). */
export function SimBadge() {
  return (
    <span className="vb-sim" data-testid="vb-sim" title="Made by the practice machine (fake-buddy-1). Not a real AI reply.">
      SIMULATION
    </span>
  );
}

function Bubble({ who, children, badge, testId }: { who: "learner" | "buddy"; children: ReactNode; badge?: ReactNode; testId?: string }) {
  return (
    <div className={`vb-bubble is-${who}`} data-testid={testId}>
      <span className="vb-who">{who === "learner" ? "Learner" : "Buddy"}</span>
      <p>{children}</p>
      {badge && <div className="vb-bubble-meta">{badge}</div>}
    </div>
  );
}

function PreviewStrip() {
  return (
    <p className="vb-preview" data-testid="vb-preview-strip" role="note">
      <strong>Developer preview.</strong> Replies come from the practice machine and are marked SIMULATION.
      Nothing on this board counts as progress.
    </p>
  );
}

/** The board frame: Look / Do / Check follow what the child is doing. A
 *  finished preview board says "Done here", never "Saved" as progress. */
function BuddyFrame({ title, who, at, done, children, onAdvance }: { title: string; who: string; at: 0 | 1 | 2; done: boolean; children: ReactNode; onAdvance?: () => void }) {
  const [acted, setActed] = useState(false);
  const onAct = (e: { target: EventTarget }) => {
    if (!acted && e.target instanceof Element && e.target.closest("button, input, select, textarea, [role='button']")) setActed(true);
  };
  const shown: 0 | 1 | 2 = done ? 2 : (Math.max(at, acted ? 1 : 0) as 0 | 1 | 2);
  return (
    <div className="hb-board vb-board" data-phase={["look", "do", "check"][shown]}>
      <div className="hb-top">
        <div><h2>{title}</h2><span className="hb-who-big">{who}</span></div>
        <div className="hb-top-right">
          <Phases at={shown} />
          {done && <span className="vb-done" role="status" data-testid="vb-done">✓ Done here · preview, not counted</span>}
        </div>
      </div>
      <div className="hb-body" tabIndex={0} role="region" aria-label={title} onPointerDownCapture={onAct} onKeyDownCapture={onAct}>
        <PreviewStrip />
        {children}
      </div>
      <div className="hb-touch-nav">
        {onAdvance && <button type="button" className="hb-std-pill vb-continue" onClick={onAdvance}><span>{done ? "Next step  →" : "Continue the preview  →"}</span></button>}
      </div>
    </div>
  );
}

/* ─── 1 · Two Ways to Help (prepared) ───────────────────────────────────── */

const REASONS = [
  { id: "asks", label: "It asks a question, so the learner does the thinking", ok: true, why: "" },
  { id: "longer", label: "Its reply is longer", ok: false, why: "Longer is not the point. Buddy B helps because it asks a question and leaves the thinking to the learner." },
  { id: "friendlier", label: "It sounds friendlier", ok: false, why: "Friendly words are nice, but the job matters most: Buddy B asks instead of telling." },
  { id: "more-facts", label: "It knows more facts", ok: false, why: "Both buddies read the same notes. The difference is the job: ask or tell." },
] as const;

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
  const at: 0 | 1 | 2 = done ? 2 : lab.pick ? 1 : 0;
  return (
    <BuddyFrame title="Two Ways to Help" who="Juno tries two practice buddies on one request" at={at} done={done} onAdvance={onAdvance}>
      <section className="hb-panel" data-testid="vb-two">
        <h3>The same request goes to two buddies</h3>
        <Bubble who="learner" testId="vb-two-request">{a.request}</Bubble>
        <div className="vb-pair">
          {[{ k: "A", f: a }, { k: "B", f: b }].map(({ k, f }) => (
            <div className="vb-side" key={k} data-testid={`vb-two-${k.toLowerCase()}`}>
              <h4>Buddy {k}</h4>
              <p className="vb-job"><span>Job:</span> {f.job}</p>
              <Bubble who="buddy" badge={<SimBadge />}>{f.reply}</Bubble>
            </div>
          ))}
        </div>
      </section>
      <section className="hb-panel">
        <span className="hb-label">Which buddy helps your classmate think?</span>
        <div className="hb-row">
          <Choice label="Buddy A" selected={lab.pick === "a"} verdict={lab.pick === "a" ? "wrong" : undefined} onClick={() => pick("a")} testId="vb-two-pick-a" />
          <Choice label="Buddy B" selected={lab.pick === "b"} verdict={lab.pick === "b" ? "correct" : undefined} onClick={() => pick("b")} testId="vb-two-pick-b" />
        </div>
        {lab.pick === "a" && <Note tone="warn">Buddy A gave the answer straight away, so your classmate had nothing left to think about. Look at Buddy B.</Note>}
      </section>
      {picked && (
        <section className="hb-panel" data-testid="vb-two-why">
          <span className="hb-label">Why does Buddy B help more?</span>
          <div className="hb-col">
            {REASONS.map((r) => <Choice key={r.id} label={r.label} selected={lab.reason === r.id} verdict={lab.reason === r.id ? (r.ok ? "correct" : "wrong") : undefined} onClick={() => why(r.id)} testId={`vb-two-why-${r.id}`} />)}
          </div>
          {reason && !reason.ok && <Note tone="warn">{reason.why}</Note>}
          {reasonOk && <Note tone="ok">Yes. A study buddy's job is to help the learner think, so it asks first.</Note>}
        </section>
      )}
      {picked && reasonOk && (
        <section className="hb-panel" data-testid="vb-two-card">
          <h3>Start your Buddy Card</h3>
          <p className="hb-hint">Pick who your buddy helps. You save the real card in Meet My Buddy; this draft stays on this device.</p>
          <span className="hb-label">Subject notes</span>
          <div className="hb-row">
            {CHILD_PACKETS.map((p) => <Choice key={p.id} label={`🌱 ${p.title}`} selected={lab.packet === `${p.id}@${p.version}`} onClick={() => save({ ...lab, packet: `${p.id}@${p.version}` })} testId={`vb-two-packet-${p.id}`} />)}
          </div>
          <span className="hb-label">The learner is in</span>
          <div className="hb-row">
            {LEARNER_LEVELS.map((l) => <Choice key={l} label={`Grade ${l}`} selected={lab.level === l} onClick={() => save({ ...lab, level: l })} testId={`vb-two-level-${l}`} />)}
          </div>
          <span className="hb-label">The learner is</span>
          <div className="hb-col">
            {ROLES.map((r) => <Choice key={r} label={ROLE_LABEL[r]} selected={lab.role === r} onClick={() => save({ ...lab, role: r })} testId={`vb-two-role-${r}`} />)}
          </div>
        </section>
      )}
      {done && <Note tone="ok">You chose the buddy that asks first, said why, and started your card.</Note>}
    </BuddyFrame>
  );
}

/* ─── 1b · Sure Isn't Proof (prepared; added after Codex's L1 play review) ─
 * The lesson says fluent words can be wrong; here the child CHECKS that, on
 * two notes the crew found (never shown as buddy output). Note 1 says the
 * opposite of our notes; note 2 is true but not in our notes, and the
 * feedback never calls it false. Judged against the server's own notes. */

const CHECK = SIM.claimCheck;
const CLAIM_VERDICTS = [
  { id: "agree", label: "Our notes say the same" },
  { id: "opposite", label: "Our notes say the opposite" },
  { id: "not-in-notes", label: "Our notes don't say" },
] as const;

function CheckTheClaim({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<CheckClaimLab>(() => readLab<CheckClaimLab>(lessonId, taskId, { verdicts: {}, proofs: {}, wrong: [] }));
  const save = (next: CheckClaimLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const okVerdict = (c: (typeof CHECK.claims)[number]) => lab.verdicts[c.id] === c.key;
  const okProof = (c: (typeof CHECK.claims)[number]) => c.evidence.length === 0 || c.evidence.includes(lab.proofs[c.id] ?? "");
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
  const at: 0 | 1 | 2 = done ? 2 : Object.keys(lab.verdicts).length ? 1 : 0;
  return (
    <BuddyFrame title="Sure Isn't Proof" who="Two notes Vik found on Hatch's bench" at={at} done={done} onAdvance={onAdvance}>
      <section className="hb-panel" data-testid="vb-check-notes">
        <h3>Before the Voice uses them, check them</h3>
        <p className="hb-hint">Vik found two notes that sound very sure. Sounding sure is not proof. Check each one against your buddy's notes.</p>
        <span className="hb-label">Your buddy's notes (Parts of a plant)</span>
        <ul className="vb-notes">
          {CHECK.notes.map((n) => <li key={n.id}><b>{n.id}</b> {n.text}</li>)}
        </ul>
      </section>
      {CHECK.claims.map((c, i) => {
        const v = lab.verdicts[c.id];
        const vOk = okVerdict(c);
        const pick = lab.proofs[c.id];
        const showProof = vOk && c.evidence.length > 0;
        return (
          <section className="hb-panel" key={c.id} data-testid={`vb-check-${c.id}`}>
            <span className="hb-label">Note {i + 1}</span>
            <p className="vb-crew-note">“{c.note}”</p>
            <span className="hb-label">What do our notes say?</span>
            <div className="hb-col">
              {CLAIM_VERDICTS.map((o) => (
                <Choice key={o.id} label={o.label} selected={v === o.id} verdict={v === o.id ? (o.id === c.key ? "correct" : "wrong") : undefined}
                  onClick={() => judge(c.id, o.id)} testId={`vb-check-${c.id}-${o.id}`} />
              ))}
            </div>
            {v && !vOk && <Note tone="warn">{c.key === "opposite"
              ? "Read S4 and S5 again. Which way do they say water moves?"
              : "Look for a note about a cactus. If none of the five mentions it, our notes don't say."}</Note>}
            {showProof && (
              <>
                <span className="hb-label">Which note shows it?</span>
                <div className="hb-row">
                  {CHECK.notes.map((n) => (
                    <Choice key={n.id} label={n.id} selected={pick === n.id} verdict={pick === n.id ? (c.evidence.includes(n.id) ? "correct" : "wrong") : undefined}
                      onClick={() => prove(c.id, n.id)} testId={`vb-check-${c.id}-proof-${n.id}`} />
                  ))}
                </div>
                {pick && !c.evidence.includes(pick) && <Note tone="warn">That note is about something else. Find the one about water moving in the stem.</Note>}
                {pick && c.evidence.includes(pick) && <Note tone="ok">Yes. {pick} says water moves UP the stem. The note said down, so our notes say the opposite.</Note>}
              </>
            )}
            {vOk && c.key === "not-in-notes" && <Note tone="ok">Right: none of our five notes is about a cactus. It may still be true! “Our notes don't say” is not the same as “wrong”.</Note>}
          </section>
        );
      })}
      {done && <Note tone="ok">Both notes sounded sure. One said the opposite of our notes, and one is something our notes don't cover. Checking, not sounding sure, tells them apart.</Note>}
    </BuddyFrame>
  );
}

/* ─── 2 · Fix the Buddy's Job (prepared; the debug step) ────────────────── */

const VERDICTS = [
  { id: "answered", label: "It gave the answer" },
  { id: "asked", label: "It asked a question and waited" },
  { id: "hinted", label: "It gave a hint, not the answer" },
] as const;
const DID = { answered: "gave the answer", asked: "asked a question and waited", hinted: "gave a hint, not the answer" } as const;
const FIXES = ["R3a", "R3b", "R3c"] as const;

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
  const at: 0 | 1 | 2 = done ? 2 : lab.firstVerdict ? 1 : 0;
  return (
    <BuddyFrame title="Fix the Buddy's Job" who="Bo plugs in a practice buddy with a broken job" at={at} done={done} onAdvance={onAdvance}>
      <section className="hb-panel" data-testid="vb-fix-start">
        <h3>The challenge</h3>
        <p className="vb-job"><span>Job on the card:</span> {start.job}</p>
        <Bubble who="learner">{start.request}</Bubble>
        <Bubble who="buddy" badge={<SimBadge />} testId="vb-fix-start-reply">{start.reply}</Bubble>
        <span className="hb-label">What did this buddy do?</span>
        <div className="hb-col">
          {VERDICTS.map((v) => <Choice key={v.id} label={v.label} selected={lab.firstVerdict === v.id} verdict={lab.firstVerdict === v.id ? (v.id === start.behaviour ? "correct" : "wrong") : undefined} onClick={() => judgeFirst(v.id)} testId={`vb-fix-first-${v.id}`} />)}
        </div>
        {lab.firstVerdict && !firstOk && <Note tone="warn">Read the reply again. Did it ask you anything, or did it tell you?</Note>}
        {firstOk && <Note tone="ok">Right. Its job told it to give the answer, so it did. The job needs fixing.</Note>}
      </section>
      {firstOk && (
        <section className="hb-panel" data-testid="vb-fix-repair">
          <h3>Fix the job, then run the challenge again</h3>
          <p className="hb-hint">Pick a new job. Each one is run on the same challenge, and you see what that buddy really did.</p>
          <div className="hb-col">
            {FIXES.map((id) => {
              const f = fx(id);
              return <Choice key={id} label={`“${f.jobWording}”`} selected={last?.fixId === id && !last.verdict} onClick={() => tryFix(id)} disabled={!!last && !last.verdict} testId={`vb-fix-try-${id}`} />;
            })}
          </div>
          {last && lastFix && (
            <div className="vb-run" data-testid="vb-fix-run">
              <p className="vb-job"><span>New job:</span> “{lastFix.jobWording}”</p>
              <Bubble who="learner">{lastFix.request}</Bubble>
              <Bubble who="buddy" badge={<SimBadge />} testId="vb-fix-run-reply">{lastFix.reply}</Bubble>
              <span className="hb-label">What did the buddy do now?</span>
              <div className="hb-col">
                {VERDICTS.map((v) => <Choice key={v.id} label={v.label} selected={last.verdict === v.id} verdict={last.verdict === v.id ? (last.correct ? "correct" : "wrong") : undefined} onClick={() => judgeRun(v.id)} testId={`vb-fix-run-${v.id}`} />)}
              </div>
              {last.verdict && !last.correct && <Note tone="warn">Look at the reply itself, not the job you chose. What did it actually do?</Note>}
              {last.correct && lastFix.behaviour === "answered" && <Note tone="warn">It still gave the answer. That is what really happened, so it is saved as “still answered”. Try another job.</Note>}
              {last.correct && lastFix.behaviour !== "answered" && <Note tone="ok">Fixed: with this job it {nameOf(lastFix.behaviour)}. You checked what it really did, not what you hoped.</Note>}
            </div>
          )}
          {lab.runs.length > 1 && (
            <ul className="vb-history" data-testid="vb-fix-history">
              {lab.runs.map((r, i) => <li key={i}>Try {i + 1}: “{fx(r.fixId).jobWording}” → {r.verdict ? (r.correct ? `it ${nameOf(fx(r.fixId).behaviour)}` : "judged wrong, look again") : "not judged yet"}</li>)}
            </ul>
          )}
        </section>
      )}
    </BuddyFrame>
  );
}

/* ─── 3 · Meet My Buddy (owned; the real 8.0 routes) ────────────────────── */

const FRAMES = ["How do roots ", "Why do leaves ", "What does the stem "];
type Attempt = { key: string; message: string; conversationId: string | "new"; expectedHead: string | null; cardId: string };
type TurnNote = { tone: "info" | "ok" | "warn"; text: string; retry?: boolean; stop?: boolean };

function latestCard(s: BuddyServerState | null): ServerCard | undefined {
  return s ? [...s.cards].sort((a, b) => b.revision - a.revision)[0] : undefined;
}

function MyBuddy({ lessonId, report, onAdvance }: BoardProps) {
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
    ? state.conversations.filter((c) => c.cardId === card.id && c.mode === "simulation").slice(-1)[0]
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
    const body = r.body as { status?: string; card?: ServerCard; message?: string; code?: string } | null;
    if ((r.status === 201 || r.status === 200) && body?.card) {
      setCardMsg(body.status === "unchanged"
        ? { tone: "info", text: `Nothing changed, so no new revision. Your card is still revision ${body.card.revision}.` }
        : { tone: "ok", text: `Saved: card revision ${body.card.revision}.` });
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
    const body = r.body as { state?: string; code?: string; message?: string; stop?: boolean } | null;
    if (r.status === 200 && body?.state === "done") {
      pending.current = null; setMessage("");
      const s = await refresh();
      setTurnNote({ tone: "ok", text: "The buddy answered. It is a SIMULATION reply, so it does not count." });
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
  return (
    <BuddyFrame title="Meet My Buddy" who="Your own buddy, plugged into Hatch's Voice" at={card ? 1 : 0} done={false} onAdvance={onAdvance}>
      <Note tone="info">This step finishes only with the live buddy, after it is approved. A SIMULATION reply never completes it.</Note>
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
          <section className="hb-panel" data-testid="vb-my-card">
            <h3>My Buddy Card {card && <span className="vb-chip" data-testid="vb-my-revision">revision {card.revision}</span>}</h3>
            <span className="hb-label">Buddy name</span>
            <div className="hb-row vb-wrap">
              {BUDDY_NAMES.map((n) => <Choice key={n} label={n} selected={name === n} onClick={() => setName(n)} testId={`vb-my-name-${n}`} />)}
            </div>
            <span className="hb-label">The learner is in</span>
            <div className="hb-row">
              {LEARNER_LEVELS.map((l) => <Choice key={l} label={`Grade ${l}`} selected={level === l} onClick={() => setLevel(l)} testId={`vb-my-level-${l}`} />)}
            </div>
            <span className="hb-label">The learner is</span>
            <div className="hb-col">
              {ROLES.map((r) => <Choice key={r} label={ROLE_LABEL[r]} selected={role === r} onClick={() => setRole(r)} testId={`vb-my-role-${r}`} />)}
            </div>
            <span className="hb-label">Subject notes</span>
            <p className="vb-job"><span>🌱</span> {packet.title} ({packet.version})</p>
            <span className="hb-label">The buddy's job</span>
            <p className="vb-job"><span>Job:</span> {JOB_LABEL["ask-first"]}</p>
            <label className="vb-field">
              <span>In your own words (optional, up to {CAPS.jobWording} letters)</span>
              <input className="vb-input" value={wording} maxLength={CAPS.jobWording} onChange={(e) => setWording(e.target.value)} placeholder="Ask me one question first." data-testid="vb-my-wording" />
            </label>
            <button type="button" className="hb-btn is-primary" disabled={!name || !level || !role || saving} onClick={() => void saveCard()} data-testid="vb-my-save">{card ? "Save changes" : "Save my card"}</button>
            {cardMsg && <Note tone={cardMsg.tone}>{cardMsg.text}</Note>}
          </section>
          {card && (
            <section className="hb-panel" data-testid="vb-my-chat">
              <h3>Ask your buddy one question</h3>
              <div className="vb-chat" data-testid="vb-my-turns">
                {turns.length === 0 && <p className="hb-hint">No questions yet.</p>}
                {turns.map((t) => (
                  <Bubble key={t.id} who={t.role} testId={`vb-turn-${t.role}`}
                    badge={t.role === "buddy" ? <><SimBadge /><span className="vb-chip">card revision {card.revision}</span><span className="vb-chip">status: ok</span></> : undefined}>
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
                  <div className="hb-row">
                    <button type="button" className="hb-btn is-primary" disabled={!message.trim() || sending} onClick={() => void send()} data-testid="vb-my-ask">{sending ? "Waiting for the buddy…" : "Ask"}</button>
                    {turnNote?.retry && <button type="button" className="hb-btn" disabled={sending} onClick={() => void send(true)} data-testid="vb-my-retry">Try again</button>}
                  </div>
                </>
              )}
              {turnNote && <div data-testid="vb-my-turn-note" data-tone={turnNote.tone}><Note tone={turnNote.tone}>{turnNote.text}</Note></div>}
              {stopped && <p className="hb-hint" data-testid="vb-my-stopped">The chat has stopped here.</p>}
            </section>
          )}
        </>
      )}
      {onAdvance && (
        <div className="vb-continue-row">
          <button type="button" className="hb-btn" onClick={onAdvance} data-testid="vb-my-continue">Continue the preview →</button>
          <span className="hb-hint">Moves on without completing this step.</span>
        </div>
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
};

export const BuddyStage = forwardRef<MazeStageRef, BuddyStageProps>(function BuddyStage(
  { board, lessonId, taskId, onValidityChange, onAdvance },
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
      <Board key={`${taskId}:${resetKey}`} lessonId={lessonId} taskId={taskId} report={report} onAdvance={onAdvance} />
    </div>
  );
});
