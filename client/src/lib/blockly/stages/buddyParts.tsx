/* ─── Module 8 Studio: pieces every buddy board shares (batch 8.3) ──────────
 * Moved out of BuddyStage.tsx unchanged (frame, bubble, badge, preview strip)
 * so the L2/L3 board files can use them without an import cycle. Also the
 * turn hook the L2/L3 owned boards use: one idempotency key per child action,
 * a retry reuses the SAME key and request (⟲R4), every refusal and failure
 * state has its own copy, and nothing is ever invented for a missing reply.
 * L1's Meet My Buddy keeps its own (reviewed) send logic. */
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Phases } from "./HatchStage";
import { newActionKey, sendBuddyTurn } from "@/lib/buddy/api";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import type { BuddyServerState, ServerCard } from "@/lib/buddy/mirror";

export type BoardProps = { lessonId: string; taskId: string; report: (valid: boolean) => void; onAdvance?: () => void };

/** The mode badge every reply carries. Never omitted (P16). */
export function SimBadge() {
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
type Attempt = { key: string; message: string; conversationId: string | "new"; expectedHead: string | null; cardId: string };
export type TurnDone = { conversationId: string; buddyTurnId: string; buddyText: string };

/** One question to the buddy (L2/L3 owned boards). `ask` starts a fresh
 *  conversation when `conversationId` is "new". A failure keeps the question
 *  for a retry on the SAME key; a refusal, a redirect and the help path each
 *  say what happened and never show an invented answer. */
export function useBuddyTurn() {
  const { refresh } = useBuddyState();
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<TurnNote | null>(null);
  const pending = useRef<Attempt | null>(null);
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
    if (r.status === 200 && body?.state === "refused") { pending.current = null; setNote({ tone: "warn", text: body.message ?? "I couldn't use that reply. Please try again." }); return null; }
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

/** A reply split into sentences, so a child can quote exactly one. */
export const sentencesOf = (reply: string): string[] =>
  (reply.match(/[^.?!]+[.?!]+/g) ?? [reply]).map((s) => s.trim()).filter(Boolean);
