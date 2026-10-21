/* ─── Module 8 Studio: pieces every buddy board shares (batch 8.3) ──────────
 * Moved out of BuddyStage.tsx unchanged (frame, bubble, badge, preview strip)
 * so the L2/L3 board files can use them without an import cycle. Also the
 * turn hook the L2/L3 owned boards use: one idempotency key per child action,
 * a retry reuses the SAME key and request (⟲R4), every refusal and failure
 * state has its own copy, and nothing is ever invented for a missing reply.
 * L1's Meet My Buddy keeps its own (reviewed) send logic. */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Choice, Note, Phases } from "./HatchStage";
import { newActionKey, saveBuddyCard, sendBuddyTurn } from "@/lib/buddy/api";
import { BUDDY_NAMES, CHILD_PACKETS, LEARNER_LEVELS, ROLES, ROLE_LABEL, type RoleId } from "@/lib/buddy/options";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import type { BuddyServerState, ServerCard } from "@/lib/buddy/mirror";
import type { ClaimCheckConfig } from "@/lib/buddy/claimSims";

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

export function PreviewStrip() {
  return (
    <p className="vb-preview" data-testid="vb-preview-strip" role="note">
      <strong>Developer preview.</strong> Replies come from the practice machine and are marked SIMULATION.
      Nothing on this board counts as progress.
    </p>
  );
}

/** The board frame: Look / Do / Check follow what the child is doing. A
 *  finished preview board says "Done here", never "Saved" as progress. */
export function BuddyFrame({ title, who, at, done, children, onAdvance }: { title: string; who: string; at: 0 | 1 | 2; done: boolean; children: ReactNode; onAdvance?: () => void }) {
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
    const body = r.body as { state?: string; code?: string; message?: string; conversationId?: string; buddyTurn?: { id?: string; text?: string } } | null;
    if (r.status === 200 && body?.state === "done" && body.conversationId && body.buddyTurn?.id) {
      pending.current = null;
      const s = await refresh();
      if (s.kind === "ok") publishBuddyState(s.state);
      setNote({ tone: "ok", text: "The buddy answered. It is a SIMULATION reply, so it does not count." });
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
  const save = useCallback(async (basedOn: string | null, body: CardBody, okText: (rev: number) => string): Promise<ServerCard | null> => {
    const state = load.kind === "ok" ? load.state : null;
    if (!state) return null;
    setBusy(true); setNote(null);
    const r = await saveBuddyCard({ id: newActionKey(), basedOn, baseGeneration: state.generation, ...body });
    setBusy(false);
    const b = r.body as { status?: string; card?: ServerCard; message?: string } | null;
    if ((r.status === 201 || r.status === 200) && b?.card) {
      setNote(b.status === "unchanged" ? { tone: "info", text: `Nothing changed, so no new version. Your card is still version ${b.card.revision}.` } : { tone: "ok", text: okText(b.card.revision) });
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
  return (
    <section className="hb-panel" data-testid={`${prefix}-first-card`}>
      <h3>First, your Buddy Card</h3>
      <p className="hb-hint">You don't have a card yet (it is made in Lesson 1). Build it here first.</p>
      <span className="hb-label">Buddy name</span>
      <div className="hb-row vb-wrap">{BUDDY_NAMES.map((n) => <Choice key={n} label={n} selected={name === n} onClick={() => setName(n)} testId={`${prefix}-name-${n}`} />)}</div>
      <span className="hb-label">The learner is in</span>
      <div className="hb-row">{LEARNER_LEVELS.map((l) => <Choice key={l} label={`Grade ${l}`} selected={level === l} onClick={() => setLevel(l)} testId={`${prefix}-level-${l}`} />)}</div>
      <span className="hb-label">The learner is</span>
      <div className="hb-col">{ROLES.map((r) => <Choice key={r} label={ROLE_LABEL[r]} selected={role === r} onClick={() => setRole(r)} testId={`${prefix}-role-${r}`} />)}</div>
      <button type="button" className="hb-btn is-primary" disabled={!name || !level || !role || busy} data-testid={`${prefix}-build`}
        onClick={() => onSave({
          fields: { name, learnerLevel: level, role, packetId: packet.id, packetVersion: packet.version, jobTemplate: "ask-first", criteria: [], sentenceIds: [...packet.l1Sentences], rules: {} },
          wording: { job: null, rules: {} },
        })}>Save my card</button>
    </section>
  );
}
