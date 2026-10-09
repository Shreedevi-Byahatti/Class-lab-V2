import { GuessWindow, PlayPrompt } from "./DoodlePlay";
/**
 * The Tricky List — the module's spine (docs/ai-studio/g1-2/teach-the-machine-redesign.md).
 * Drawings the child DECIDED their AI gets wrong, kept across all ten lessons.
 *
 *   TrickyChip      the "🤔 Tricky List · N" button in the bench header
 *   TrickyListModal the list itself: the drawing, what the AI said, its status
 *   TrickyDecision  after a wrong try: "Add to my Tricky List" / "Not tricky"
 *
 * Everything is read from the folded world (lib/doodle/fold.ts) and written as
 * ledger events (lib/doodle/ledger.ts), so a reload or another device shows
 * the same list.
 */
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { addTricky, dismissTricky, removeTricky } from "@/lib/doodle/ledger";
import { trickyView, type DoodleWorld, type TrickyEntry } from "@/lib/doodle/fold";
import type { DoodleLedger, TrickyStatus, Trial } from "@/lib/doodle/types";
import { DOODLE_LESSON_ORDER } from "@/lib/doodleWorld";
import { BIG, CARD, GHOST, GREEN, INK, MUTED, Pill, PixelThumb, cardPixels, type Apply, type ModeProps } from "./DoodleBenchKit";

const STATUS: Record<TrickyStatus, { text: string; tone: string; bg: string }> = {
  tricky: { text: "🤔 Still tricky", tone: "#9a3412", bg: "#ffedd5" },
  fixed: { text: "✅ Fixed", tone: "#065f46", bg: "#d1fae5" },
  outside: { text: "🚫 Not one of its shapes", tone: "#374151", bg: "#e5e7eb" },
};

export function TrickyChip({ count, onOpen }: { count: number; onOpen: () => void }) {
  return (
    <button type="button" data-testid="doodle-tricky-chip" onClick={onOpen}
      style={{ minHeight: 36, padding: "0 14px", borderRadius: 999, border: "2px solid #fdba74", background: "#fff7ed", color: "#9a3412", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>
      🤔 Tricky List · {count}
    </button>
  );
}

function said(entry: { said: string | null }, classOf: ModeProps["classOf"]): string {
  const c = classOf(entry.said);
  return c ? `${c.emoji} ${c.label}` : "nothing";
}

export function TrickyListModal({ world, owner, ledger, apply, classOf, onClose }: { world: DoodleWorld; owner: "concy" | "mine"; ledger: DoodleLedger; apply: Apply; classOf: ModeProps["classOf"]; onClose: () => void }) {
  const entries = world.tricky.filter((e) => e.owner === owner);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const takeOff = (e: TrickyEntry) => apply(removeTricky(ledger, e.id, trickyView(world)));
  // a portal: the bench scrolls, and a fixed overlay inside it would scroll away
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="My Tricky List" data-testid="doodle-tricky-list"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(30, 16, 60, 0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={(ev) => ev.stopPropagation()} style={{ ...CARD, width: "min(560px, 100%)", maxHeight: "85vh", overflow: "auto", padding: 18 }}>
        <div className="flex items-center gap-3" style={{ marginBottom: 12 }}>
          <div style={{ fontWeight: 900, fontSize: 20, color: INK, flex: 1 }}>🤔 {owner === "concy" ? "Concy's Tricky List" : "My Tricky List"}</div>
          <button type="button" style={GHOST} onClick={onClose}>Close</button>
        </div>
        {entries.length === 0 ? (
          <div style={{ fontWeight: 800, fontSize: 15, color: MUTED }}>Nothing yet. When {owner === "concy" ? "Concy's AI" : "your AI"} gets one wrong, you can add it here.</div>
        ) : (
          <div className="flex flex-col gap-2">
            {entries.map((e) => {
              const card = world.cards.get(e.cardId);
              const st = STATUS[e.status];
              const n = DOODLE_LESSON_ORDER.indexOf(e.addedLessonId) + 1;
              return (
                <div key={e.id} data-testid="doodle-tricky-row" className="flex items-center gap-3 flex-wrap" style={{ border: "2px solid #f1eafb", borderRadius: 14, padding: 10 }}>
                  <PixelThumb pixels={card ? cardPixels(card) : null} size={64} title="your drawing" />
                  <div className="flex flex-col gap-1" style={{ flex: 1, minWidth: 160 }}>
                    <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>It said: {said(e, classOf)}</div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Pill tone={st.tone} bg={st.bg}>{st.text}</Pill>
                      {n > 0 && <span style={{ fontSize: 13, fontWeight: 700, color: MUTED }}>Lesson {n}</span>}
                    </div>
                  </div>
                  <button type="button" style={{ ...GHOST, minHeight: 40, fontSize: 14 }} onClick={() => takeOff(e)}>Oops, take it off</button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** After a wrong try: the child decides. The step waits for this. */
export function TrickyDecision({ trial, world, ledger, apply, classOf, taskId, aiName = "Your AI", fooled = false, friend, pictureLayout }: { trial: Trial; world: DoodleWorld; ledger: DoodleLedger; apply: Apply; classOf: ModeProps["classOf"]; taskId: string; aiName?: string;
  /** Lesson 4's game: fooling it is the win, and the trick is collected (no "Not tricky") */
  fooled?: boolean;
  /** Lesson 9: a friend's drawing tricked it (collected, no game words) */
  friend?: string; pictureLayout?: boolean }) {
  const card = trial.cardId ? world.cards.get(trial.cardId) : undefined;
  if (!trial.cardId) return null;
  const cardId = trial.cardId;
  const list = aiName === "Concy's AI" ? "Concy's Tricky List" : "my Tricky List";
  const add = () => apply(addTricky(ledger, { cardId, said: trial.returned, status: trial.judgment === "neither" ? "outside" : "tricky", taskId }, trickyView(world)));
  const skip = () => apply(dismissTricky(ledger, { cardId, taskId }, trickyView(world)));
  if (pictureLayout) return <div className="play-stage" data-testid="doodle-tricky-decide"><PlayPrompt>{trial.judgment === "neither" ? "Neither shape. You spotted it!" : "You spotted a tricky one!"}</PlayPrompt><div className="activity-card"><div className="drawing-paper"><PixelThumb pixels={card ? cardPixels(card) : null} size={170} title="Your tricky drawing"/></div><div className="activity-question"><GuessWindow label={aiName} answer={trial.returned}/><button type="button" data-testid="doodle-tricky-add" className="play-button" onClick={add}>Keep this drawing</button>{trial.judgment !== "neither" && !fooled && <button type="button" className="play-link" data-testid="doodle-tricky-skip" onClick={skip}>Not tricky</button>}</div></div></div>;
  // A Neither try (redesign Lesson 7): the child was right, and the drawing is
  // simply not one of its shapes. It goes on the list as 🚫, nothing to decide.
  if (trial.judgment === "neither") {
    return (
      <div data-testid="doodle-tricky-decide" className="flex flex-col gap-2" style={{ background: "#ecfdf5", border: "2px solid #6ee7b7", borderRadius: 14, padding: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>🚫 Good! It is Neither.</div>
        <div className="flex items-center gap-3">
          <PixelThumb pixels={card ? cardPixels(card) : null} size={64} title="your drawing" />
          <div style={{ fontWeight: 800, fontSize: 15, color: INK }}>It said: {said({ said: trial.returned }, classOf)}. It only knows two shapes.</div>
        </div>
        <button type="button" data-testid="doodle-tricky-add" style={{ ...GREEN, alignSelf: "flex-start" }} onClick={add}>🚫 Put it on {list}</button>
      </div>
    );
  }
  return (
    <div data-testid="doodle-tricky-decide" className="flex flex-col gap-2" style={{ background: "#fff7ed", border: "2px solid #fdba74", borderRadius: 14, padding: 12 }}>
      <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>{friend ? `🤔 ${friend}'s drawing tricked ${aiName === "Your AI" ? "your AI" : aiName}.` : fooled ? "🎉 You fooled it!" : `🤔 ${aiName} got this one wrong.`}</div>
      <div className="flex items-center gap-3">
        <PixelThumb pixels={card ? cardPixels(card) : null} size={64} title="your drawing" />
        <div style={{ fontWeight: 800, fontSize: 15, color: INK }}>It said: {said({ said: trial.returned }, classOf)}</div>
      </div>
      <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>{friend ? `Put it on ${list}. Then you can teach it!` : fooled ? "Put it on your Tricky List. We will fix it next time!" : `Is it a tricky one? Put it on ${list}.`}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" data-testid="doodle-tricky-add" style={GREEN} onClick={add}>🤔 Add to {list}</button>
        {!fooled && <button type="button" data-testid="doodle-tricky-skip" style={{ ...BIG, ...GHOST }} onClick={skip}>Not tricky</button>}
      </div>
    </div>
  );
}
