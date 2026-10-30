/* ─── Module 8 Studio: pieces every buddy board shares (batch 8.3) ──────────
 * Moved out of BuddyStage.tsx unchanged (frame, bubble, badge, preview strip)
 * so the L2/L3 board files can use them without an import cycle. Also the
 * turn hook the L2/L3 owned boards use: one idempotency key per child action,
 * a retry reuses the SAME key and request (⟲R4), every refusal and failure
 * state has its own copy, and nothing is ever invented for a missing reply.
 * L1's Meet My Buddy keeps its own (reviewed) send logic. */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Choice, Note } from "./HatchStage";
import { newActionKey, saveBuddyCard, sendBuddyTurn } from "@/lib/buddy/api";
import { BUDDY_NAMES, CHILD_PACKETS, LEARNER_LEVELS, ROLES, ROLE_LABEL, type RoleId } from "@/lib/buddy/options";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import type { BuddyServerState, ServerCard } from "@/lib/buddy/mirror";
import type { ClaimCheckConfig } from "@/lib/buddy/claimSims";
import { sentencesOf as splitSentences } from "@/lib/buddy/sentences";
import { useBoardCta, useBoardStepsOf } from "@/lib/buddy/boardCta";
import { LabBoardBand, LabBoardStrip, LabBoardSteps, LabBoardTitleBar, LOOK_DO_CHECK, type BandForward } from "@/components/workspace/LabBoardChrome";
import "@/components/workspace/LabBoardChrome.css";

/** `claimCheck`: the lesson's stageConfig for the data-driven claim-check board (8.4a). */
export type BoardProps = { lessonId: string; taskId: string; report: (valid: boolean) => void; onAdvance?: () => void; claimCheck?: ClaimCheckConfig };

/** The mode badge every reply carries. Never omitted (P16). */
/** The reply's REAL provenance (P16: the mode badge is always true). It was
 *  hard-coded to SIMULATION, which would have labelled live replies wrongly. */
export function SimBadge({ mode = "simulation" }: { mode?: string }) {
  if (mode === "live") return <span className="vb-sim is-live" data-testid="vb-live" title="A real AI reply, made just now.">LIVE AI</span>;
  if (mode === "recording") return <span className="vb-sim is-recording" data-testid="vb-recording" title="A real AI reply, saved and replayed exactly.">RECORDED</span>;
  return (
    <span className="vb-sim" data-testid="vb-sim" title="Made by the practice machine (fake-buddy-1). Not a real AI reply.">
      SIMULATION
    </span>
  );
}

export function Bubble({ who, children, badge, testId }: { who: "learner" | "buddy"; children: ReactNode; badge?: ReactNode; testId?: string }) {
  return (
    <div className={`vb-bubble is-${who}`} data-testid={testId}>
      <span className="vb-who">{who === "learner" ? "Learner" : "Buddy"}</span>
      <p>{children}</p>
      {badge && <div className="vb-bubble-meta">{badge}</div>}
    </div>
  );
}

/* ─── One step per screen (2026-10-29) ─────────────────────────────────────
 * The shared pieces every board is built from, so a child only ever sees ONE
 * question: a step track (icons, done steps ticked), the step card with one
 * big question, large answer tiles, earlier answers folded into pills, and a
 * chat whose sentences are tapped where they stand. */
export type TrackStep = { icon: string; label: string };
/** `onBack`: a finished step whose answer is not yet saved can be reopened by
 *  tapping its dot (going back); a saved one stays read-only (a fair test). */
export function StepTrack({ steps, at, prefix, onBack }: { steps: TrackStep[]; at: number; prefix: string; onBack?: (i: number) => void }) {
  return (
    <ol className="vb-track" data-testid={`${prefix}-track`} aria-label={`Step ${Math.min(at + 1, steps.length)} of ${steps.length}`}>
      {steps.map((s, i) => (
        <li key={s.label} className={i < at ? "is-done" : i === at ? "is-now" : ""} data-testid={`${prefix}-track-${i}`}>
          {i < at && onBack
            ? <button type="button" className="vb-track-dot is-back" onClick={() => onBack(i)} aria-label={`Back to ${s.label}`} data-testid={`${prefix}-back-${i}`}>✓</button>
            : <span className="vb-track-dot" aria-hidden>{i < at ? "✓" : s.icon}</span>}
          <span className="vb-track-label">{s.label}</span>
        </li>
      ))}
    </ol>
  );
}
export function StepCard({ kicker, title, children, testId }: { kicker?: string; title: string; children?: ReactNode; testId?: string }) {
  return (
    <section className="vb-stepcard" data-testid={testId}>
      {kicker && <span className="vb-stepcard-kicker">{kicker}</span>}
      <h3 className="vb-stepcard-title">{title}</h3>
      {children}
    </section>
  );
}
export function BigChoices({ children }: { children: ReactNode }) {
  return <div className="vb-big-choices">{children}</div>;
}
export function BigChoice({ emoji, label, onClick, selected, disabled, testId }: {
  emoji: string; label: string; onClick: () => void; selected?: boolean; disabled?: boolean; testId?: string;
}) {
  return (
    <button type="button" className={`vb-big${selected ? " is-on" : ""}`} aria-pressed={!!selected} disabled={disabled} onClick={onClick} data-testid={testId}>
      <span className="vb-big-emoji" aria-hidden>{emoji}</span>
      <span className="vb-big-label">{label}</span>
    </button>
  );
}
/** Answers already given, one small pill each. */
export function AnswerPills({ items, testId }: { items: { k: string; v: string }[]; testId?: string }) {
  if (!items.length) return null;
  return (
    <div className="vb-pills" data-testid={testId}>
      {items.map((x) => <span key={x.k} className="vb-pill"><b>{x.k}</b> {x.v}</span>)}
    </div>
  );
}
/** A buddy reply whose sentences can be tapped where they stand. */
export function TapSentences({ text, picked, onPick, prefix, enabled }: {
  text: string; picked?: string; onPick: (s: string) => void; prefix: string; enabled: boolean;
}) {
  return (
    <>
      {splitSentences(text).map((s, k) => enabled
        ? <button key={k} type="button" className={`vb-tapsent${picked === s ? " is-on" : ""}`} aria-pressed={picked === s} onClick={() => onPick(s)} data-testid={`${prefix}-${k}`}>{s}</button>
        : <span key={k}>{s} </span>)}
    </>
  );
}

/** The note after a reply arrives. It names the reply's REAL mode, like the
 *  badge (a live reply was once told it was a SIMULATION). */
export function answeredText(mode: string | undefined): string {
  const kind = mode === "live" ? "a LIVE AI reply" : mode === "recording" ? "a RECORDED reply" : "a SIMULATION reply";
  return `The buddy answered. It is ${kind}, and in this preview it does not count.`;
}

export function PreviewStrip() {
  return (
    <p className="vb-preview" data-testid="vb-preview-strip" role="note">
      <strong>Developer preview.</strong> Every reply is labeled SIMULATION, RECORDED or LIVE AI.
      Nothing on this board counts as progress.
    </p>
  );
}

/** The board frame: Look / Do / Check follow what the child is doing. A
 *  finished preview board says "Done here", never "Saved" as progress. */
/** The standard Lab chrome (LabBoardChrome): strip, title bar, ONE step layer
 *  (the board's own steps, or Look · Do · Check), the board, and the band.
 *  `who` is the board's one-line aim; it is the region's description, not a
 *  second title row. */
export function BuddyFrame({ title, who, at, done, children, onAdvance, taskId }: { title: string; who: string; at: 0 | 1 | 2; done: boolean; children: ReactNode; onAdvance?: () => void; taskId?: string }) {
  const [acted, setActed] = useState(false);
  const cta = useBoardCta(taskId);
  const own = useBoardStepsOf(taskId);
  const onAct = (e: { target: EventTarget }) => {
    if (!acted && e.target instanceof Element && e.target.closest("button, input, select, textarea, [role='button']")) setActed(true);
  };
  const shown: 0 | 1 | 2 = done ? 2 : (Math.max(at, acted ? 1 : 0) as 0 | 1 | 2);
  const steps = own ?? { steps: LOOK_DO_CHECK, at: shown };
  const forward: BandForward | null = cta
    // a finished board has the rail's "I did it!" too (even in a simulation
    // preview, once the board reports itself done): ONE way on, not two
    ? cta.disabled ? { kind: "hint", label: cta.label } : cta.finish ? { kind: "finish", label: cta.label, onClick: cta.onClick, railToo: done } : { kind: "next", label: cta.label, onClick: cta.onClick }
    : done && onAdvance ? { kind: "finish", label: "Next step →", onClick: onAdvance, railToo: true }
    : onAdvance ? { kind: "skip", label: "Skip ahead (preview) →", onClick: onAdvance }
    : null;
  return (
    <div className="lab-frame vb-frame-root" data-phase={["look", "do", "check"][shown]}>
      <LabBoardStrip count={steps.steps.length} at={steps.at} />
      <LabBoardTitleBar title={title} />
      <LabBoardSteps steps={steps.steps} at={steps.at} onBack={steps.onBack} />
      <div className="hb-board vb-board" data-phase={["look", "do", "check"][shown]}>
        <div className="hb-body" tabIndex={0} role="region" aria-label={title} aria-description={who} onPointerDownCapture={onAct} onKeyDownCapture={onAct}>
          <PreviewStrip />
          {children}
        </div>
      </div>
      <LabBoardBand onBack={cta?.back} forward={forward}
        status={done ? <span role="status" data-testid="vb-done">✓ Done here · not counted</span> : undefined} />
    </div>
  );
}

export function latestCard(s: BuddyServerState | null): ServerCard | undefined {
  return s ? [...s.cards].sort((a, b) => b.revision - a.revision)[0] : undefined;
}

export type TurnNote = { tone: "info" | "ok" | "warn"; text: string; retry?: boolean; stop?: boolean };

/** A turn's note, brought into view when it changes: the safety lines land
 *  under the ask button, which can sit at the bottom edge of a long board
 *  (the L3 play at 1366x768 showed the disclosure line half cut off). */
export function TurnNoteView({ note, testId }: { note: TurnNote; testId: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollIntoView?.({ block: "nearest" }); }, [note.text]);
  // The help path stops the chat. It is not a mistake, so it must not look like
  // one (the orange "warn" style read as a wrong answer): a calm card instead.
  if (note.stop) return (
    <div ref={ref} data-testid={testId} data-tone={note.tone} data-stop="true" className="vb-help-stop" role="status">
      <span className="vb-help-stop-icon" aria-hidden>💜</span>
      <p>{note.text}</p>
    </div>
  );
  return <div ref={ref} data-testid={testId} data-tone={note.tone}><Note tone={note.tone}>{note.text}</Note></div>;
}
type Attempt = { key: string; message: string; conversationId: string | "new"; expectedHead: string | null; cardId: string };
export type TurnDone = { conversationId: string; buddyTurnId: string; buddyText: string };

/** One question to the buddy (L2/L3 owned boards). `ask` starts a fresh
 *  conversation when `conversationId` is "new". A failure keeps the question
 *  for a retry on the SAME key; a refusal, a redirect and the help path each
 *  say what happened and never show an invented answer. */
export function useBuddyTurn(opts?: { onRefused?: (actionId: string) => void }) {
  const { refresh } = useBuddyState();
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<TurnNote | null>(null);
  const pending = useRef<Attempt | null>(null);
  const onRefused = useRef(opts?.onRefused);
  onRefused.current = opts?.onRefused;
  const ask = useCallback(async (input: { cardId: string; message: string; conversationId: string | "new"; expectedHead: string | null } | "retry"): Promise<TurnDone | null> => {
    const attempt: Attempt | null = input === "retry" ? pending.current : { key: newActionKey(), ...input };
    if (!attempt) return null;
    pending.current = attempt;
    setSending(true); setNote(null);
    const r = await sendBuddyTurn({ idempotencyKey: attempt.key, conversationId: attempt.conversationId, cardVersionId: attempt.cardId, expectedHistoryHead: attempt.expectedHead, message: attempt.message });
    setSending(false);
    const body = r.body as { state?: string; code?: string; message?: string; mode?: string; conversationId?: string; buddyTurn?: { id?: string; text?: string } } | null;
    if (r.status === 200 && body?.state === "done" && body.conversationId && body.buddyTurn?.id) {
      pending.current = null;
      const s = await refresh();
      if (s.kind === "ok") publishBuddyState(s.state);
      setNote({ tone: "ok", text: answeredText(body.mode) });
      return { conversationId: body.conversationId, buddyTurnId: body.buddyTurn.id, buddyText: body.buddyTurn.text ?? "" };
    }
    if (r.status === 200 && body?.state === "refused") {
      pending.current = null;
      setNote({ tone: "warn", text: body.message ?? "I couldn't use that reply. Please try again." });
      // ⟲R2: a refusal is an OUTCOME a board may keep ("refused"), never forced into a reply
      const actionId = (body as { actionId?: string }).actionId;
      if (actionId) onRefused.current?.(actionId);
      return null;
    }
    if (r.status === 422 && body?.state === "help") { pending.current = null; setNote({ tone: "warn", text: body.message ?? "", stop: true }); return null; }
    if (r.status === 422) { pending.current = null; setNote({ tone: "warn", text: body?.message ?? "Let's ask about your study topic." }); return null; }
    if (r.status === 409 && body?.code === "STALE_CONVERSATION") { pending.current = null; await refresh(); setNote({ tone: "info", text: "The chat changed on another screen. Read it again, then ask." }); return null; }
    if (r.status === 409 && body?.code === "ACTION_IN_FLIGHT") { setNote({ tone: "info", text: "The buddy is still answering your last question. Wait, then try again.", retry: true }); return null; }
    if (r.status === 429) { pending.current = null; setNote({ tone: "warn", text: "That is all the buddy questions for today." }); return null; }
    setNote({ tone: "warn", text: body?.message ?? "The buddy can't answer right now. Your work is saved. Try again.", retry: true });
    return null;
  }, [refresh]);
  return { ask, sending, note, setNote };
}

/** What an owned board shows while the buddy loads, or when it cannot be
 *  read. Without it the L3-L5 owned boards rendered NOTHING on a failed read
 *  (an empty board, no way on; seen once in the L4 replay, 2026-10-15). */
export function LoadProblem({ load, onRetry, prefix }: { load: { kind: string }; onRetry: () => void; prefix: string }) {
  if (load.kind === "loading") return <p className="hb-hint" data-testid={`${prefix}-loading`}>Opening your buddy…</p>;
  if (load.kind !== "error" && load.kind !== "off" && load.kind !== "storage") return null;
  return (
    <div data-testid={`${prefix}-load-error`}>
      <Note tone="warn">The buddy can't be reached right now. Your work is safe.</Note>
      <button type="button" className="hb-btn" onClick={onRetry} data-testid={`${prefix}-reload`}>Try again</button>
    </div>
  );
}

/** A reply split into sentences, so a child can quote exactly one. */
export { sentencesOf } from "@/lib/buddy/sentences";

/* ─── card saving, shared by the L3+ owned boards (batch 8.3) ──────────── */

export type CardNote = { tone: "info" | "ok" | "warn"; text: string };
export type CardBody = { fields: Record<string, unknown>; wording: { job: string | null; rules: Record<string, string> } };

/** Save a card version through the real route. "unchanged" mints nothing and
 *  says so; a refusal (private details) shows its own line; a failure keeps
 *  the child's choices. Returns the saved card, or null. */
export function useCardSave() {
  const { load, refresh } = useBuddyState();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<CardNote | null>(null);
  // `noun` names a saved card to the child: "card" (L1-L6) or "version", the
  // word L7 teaches (batch 8.7 word rules).
  const save = useCallback(async (basedOn: string | null, body: CardBody, okText: (rev: number) => string, noun: "card" | "version" = "card"): Promise<ServerCard | null> => {
    const state = load.kind === "ok" ? load.state : null;
    if (!state) return null;
    setBusy(true); setNote(null);
    const r = await saveBuddyCard({ id: newActionKey(), basedOn, baseGeneration: state.generation, ...body });
    setBusy(false);
    const b = r.body as { status?: string; card?: ServerCard; message?: string } | null;
    if ((r.status === 201 || r.status === 200) && b?.card) {
      setNote(b.status === "unchanged" ? { tone: "info", text: `Nothing changed, so nothing new was saved. Your buddy is still ${noun} ${b.card.revision}.` } : { tone: "ok", text: okText(b.card.revision) });
      await refresh();
      return b.card;
    }
    if (r.status === 422 && b?.message) setNote({ tone: "warn", text: b.message });
    else setNote({ tone: "warn", text: "The card was not saved. Your choices are still here. Try again." });
    return null;
  }, [load, refresh]);
  return { save, busy, note, setNote };
}

/** "First, your Buddy Card": for a child who reaches a later lesson without
 *  one (the M7 recovery pattern). Picks only, plants notes, ask-first. */
export function FirstCardPanel({ prefix, busy, onSave }: { prefix: string; busy: boolean; onSave: (body: CardBody) => void }) {
  const [name, setName] = useState<string | null>(null);
  const [level, setLevel] = useState<3 | 4 | 5 | null>(null);
  const [role, setRole] = useState<RoleId | null>(null);
  const packet = CHILD_PACKETS[0];
  // One question per screen (one-step-boards): tapping an answer moves on;
  // earlier answers fold into pills, and a pill reopens its question.
  const [editing, setEditing] = useState<"name" | "level" | "role" | null>(null);
  const ask = editing ?? (!name ? "name" : !level ? "level" : !role ? "role" : null);
  const pick = <T,>(set: (v: T) => void) => (v: T) => { set(v); setEditing(null); };
  const pills = [
    ...(name && ask !== "name" ? [{ k: "Buddy", v: name, q: "name" as const }] : []),
    ...(level && ask !== "level" ? [{ k: "Learner in", v: `Grade ${level}`, q: "level" as const }] : []),
    ...(role && ask !== "role" ? [{ k: "Learner", v: ROLE_LABEL[role], q: "role" as const }] : []),
  ];
  return (
    <section data-testid={`${prefix}-first-card`}>
      {pills.length > 0 && (
        <div className="vb-pills">
          {pills.map((p) => (
            <button key={p.q} type="button" className="vb-pill" onClick={() => setEditing(p.q)} title="Change this">
              <b>{p.k}</b> {p.v}
            </button>
          ))}
        </div>
      )}
      {ask === "name" && (
        <StepCard kicker="First, your Buddy Card · 1 of 3" title="What is your buddy's name?">
          <p className="hb-hint">You don't have a card yet (it is made in Lesson 1). Make it here first.</p>
          <BigChoices>{BUDDY_NAMES.map((n) => <BigChoice key={n} emoji="🤖" label={n} selected={name === n} onClick={() => pick(setName)(n)} testId={`${prefix}-name-${n}`} />)}</BigChoices>
        </StepCard>
      )}
      {ask === "level" && (
        <StepCard kicker="First, your Buddy Card · 2 of 3" title="What grade is the learner in?">
          <BigChoices>{LEARNER_LEVELS.map((l) => <BigChoice key={l} emoji="🎓" label={`Grade ${l}`} selected={level === l} onClick={() => pick(setLevel)(l)} testId={`${prefix}-level-${l}`} />)}</BigChoices>
        </StepCard>
      )}
      {ask === "role" && (
        <StepCard kicker="First, your Buddy Card · 3 of 3" title="Who is the learner?">
          <BigChoices>{ROLES.map((r) => <BigChoice key={r} emoji="👤" label={ROLE_LABEL[r]} selected={role === r} onClick={() => pick(setRole)(r)} testId={`${prefix}-role-${r}`} />)}</BigChoices>
        </StepCard>
      )}
      {!ask && name && level && role && (
        <StepCard kicker="First, your Buddy Card" title="Save your card">
          <div className="vb-step-actions">
            <button type="button" className="hb-btn is-primary vb-primary" disabled={busy} data-testid={`${prefix}-build`}
              onClick={() => onSave({
                fields: { name, learnerLevel: level, role, packetId: packet.id, packetVersion: packet.version, jobTemplate: "ask-first", criteria: [], sentenceIds: [...packet.l1Sentences], rules: {} },
                wording: { job: null, rules: {} },
              })}>{busy ? "Saving…" : "Save my card"}</button>
          </div>
        </StepCard>
      )}
    </section>
  );
}
