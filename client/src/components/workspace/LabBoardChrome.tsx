/** The standard chrome around a Lab board, the same zones as LabConcepts
 *  (Suneet, 2026-10-29: "title and bottom nav should be standard"):
 *
 *    strip   · 5px, one segment per board step (LabConcepts' beat strip)
 *    title   · 48px bar: step icon · gradient title · "N of M" · ‹ ›
 *    steps   · ONE layer under the title for the board's own steps, or
 *              Look · Do · Check when the board has no steps of its own
 *    body    · the board
 *    band    · --bottom-nav-h: ‹ back on the left, ONE forward thing on the right
 *
 *  The band moves INSIDE the board (next screen, back a screen). The rail's
 *  Next is a different thing: it completes the lesson step. Same tokens as
 *  LabConcepts (--lc-*, hero-text, --bottom-nav-h), so the two read as one. */
import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { QuizLookContext } from "@/components/concepts/quizLook";
import { STEP_META } from "./railParts";
// The chrome brings its own styles (every rule is scoped to .lab-frame). On staging only the G6-8 stages imported
// this file, so a Studio board drew fine there and collapsed to a blank body wherever they are absent (2026-11-16).
import "./LabBoardChrome.css";

/** What only the page knows: where this step sits in the lesson. */
export type LabBoardNav = {
  position?: { index: number; total: number };
  onPrev?: () => void;
  onNext?: () => void;
  stepType?: string;
  /** the step's title, for boards that do not name themselves (Doodle) */
  title?: string;
  /** the rail's own Next step can finish this step (false in a simulation
   *  preview, where only the board's skip moves on) */
  railAdvances?: boolean;
};
export const LabBoardNavContext = createContext<LabBoardNav>({});

export type ChromeStep = { label: string; icon?: string };

const STATE_COLOR = { done: "var(--lc-seen)", now: "var(--lc-current)", ahead: "var(--lc-ahead)" } as const;
const stateOf = (i: number, at: number) => (i < at ? "done" : i === at ? "now" : "ahead");

export function LabBoardStrip({ count, at }: { count: number; at: number }) {
  return (
    <div className="shrink-0 flex" style={{ height: 5, gap: 3, padding: "0 3px", background: "var(--lc-bed)" }} aria-hidden data-testid="lab-strip">
      {Array.from({ length: Math.max(1, count) }, (_, i) => (
        <span key={i} className="flex-1 rounded-full" style={{ background: STATE_COLOR[stateOf(i, at)], transition: "background-color 240ms ease" }} />
      ))}
    </div>
  );
}

/** On a short window the board's step track rides in this row instead of a
 *  layer of its own (~45px back for the board; the Hatch fit sweep, 2026-10-30,
 *  found the separate layer pushed 40 boards into scrolling at 1366x768). Only
 *  where the row has room: the window is at most 820px tall, and the title AND
 *  the track both show whole, measured, at any bar width (else the separate
 *  layer stays). A fixed 880px minimum used to stand in for the track check
 *  and kept the layer at 1180 and 900 wide where both fit (G1-5 sweep). */
const TRACK_INLINE_MAX_H = 820;

export function LabBoardTitleBar({ title: own, track, status, parts }: { title?: string; track?: { steps: ChromeStep[]; at: number }; status?: ReactNode;
  /** a board with parts: "2 of 3" right after the title, the same pill LabConcepts puts there (LabConceptsPanel) */
  parts?: { step: number; of: number } }) {
  const playLook = useContext(QuizLookContext) === "play";
  const nav = useContext(LabBoardNavContext);
  const title = own ?? nav.title ?? "";
  const meta = STEP_META[nav.stepType ?? ""] ?? STEP_META.practice;
  const canPrev = !!nav.onPrev && (nav.position ? nav.position.index > 0 : true);
  const canNext = !!nav.onNext && (nav.position ? nav.position.index < nav.position.total - 1 : true);
  const bar = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const [inline, setInline] = useState(false);
  // The width at which the title or the track did not fit: stay out until the
  // bar is wider than that.
  const tooNarrowAt = useRef(0);
  useLayoutEffect(() => {
    if (!track || !bar.current) return;
    const el = bar.current;
    const decide = () => {
      const w = el.clientWidth;
      setInline(window.innerHeight <= TRACK_INLINE_MAX_H && w > tooNarrowAt.current);
    };
    decide();
    const ro = new ResizeObserver(decide);
    ro.observe(el);
    window.addEventListener("resize", decide);
    return () => { ro.disconnect(); window.removeEventListener("resize", decide); };
  }, [!!track]);
  useLayoutEffect(() => {
    const h = head.current;
    const s = slot.current;
    // the track is centred in its slot, so the slot's own scrollWidth sees only
    // half an overflow: measure the list against the slot
    const trackClipped = !!s?.firstElementChild && (s.firstElementChild as HTMLElement).scrollWidth > s.clientWidth + 1;
    if (inline && bar.current && ((!!h && h.scrollWidth > h.clientWidth + 1) || trackClipped)) {
      tooNarrowAt.current = bar.current.clientWidth;
      setInline(false);
    }
  }, [inline, title, track?.at]);
  return (
    <div ref={bar} className="h-12 shrink-0 flex items-center gap-3 px-5" style={{ background: "var(--lc-bars)", borderBottom: "1px solid var(--lc-hairline)" }} data-testid="lab-titlebar">
      <span
        className="rounded-full flex items-center justify-center text-[14px] shrink-0"
        style={{ width: 30, height: 30, background: `linear-gradient(135deg, color-mix(in srgb, ${meta.color} 30%, white), var(--lc-medal))`, boxShadow: "0 0 0 1px var(--lc-hairline), 0 3px 8px -3px rgba(0,0,0,0.25)" }}
        aria-hidden
      >
        {meta.emoji}
      </span>
      <h2 ref={head} className="hero-text text-[20px] leading-tight truncate min-w-0" style={{ margin: 0 }}>{title}</h2>
      {parts && parts.of > 1 ? (
        <span data-activity-part="" className="shrink-0 rounded-full font-extrabold" style={{ padding: "3px 10px", fontSize: 14, color: "#334155", background: "#f1f5f9", border: "1.5px solid #cbd5e1" }}>
          {Math.min(parts.step, parts.of)} of {parts.of}
        </span>
      ) : null}
      {inline && track
        ? (
          <span ref={slot} className="flex-1 min-w-0 flex justify-center overflow-hidden">
            <ol className="lab-steps-track lab-title-track" aria-label={`Step ${Math.min(track.at + 1, track.steps.length)} of ${track.steps.length}`} data-testid="lab-title-track">
              {track.steps.map((s, i) => {
                const st = stateOf(i, track.at);
                return (
                  <li key={s.label} className={`lab-step is-${st}`} aria-current={st === "now" ? "step" : undefined}>
                    <span className="lab-step-dot" aria-hidden>{st === "done" ? "✓" : s.icon ?? i + 1}</span>
                    <span className="lab-step-label">{s.label}</span>
                  </li>
                );
              })}
            </ol>
          </span>
        )
        : <span className="flex-1" />}
      {/* A short status ("✓ Saved") when the board has no band to hold it.
          It gives way before the title does: it shrinks and truncates first. */}
      {status && <span className="lab-title-status" data-testid="lab-title-status">{status}</span>}
      {nav.position && (
        <span className={`${playLook ? "text-[12px]" : "text-[11px]"} tabular-nums shrink-0`} style={{ color: "var(--lc-overlay)" }}>
          {nav.position.index + 1} of {nav.position.total}
        </span>
      )}
      {(nav.onPrev || nav.onNext) && (
        <span className="flex items-center gap-2 shrink-0">
          <TitleArrow direction="prev" onClick={nav.onPrev} disabled={!canPrev} />
          <TitleArrow direction="next" onClick={nav.onNext} disabled={!canNext} />
        </span>
      )}
    </div>
  );
}

function TitleArrow({ direction, onClick, disabled }: { direction: "prev" | "next"; onClick?: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-7 h-7 flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed lab-title-arrow"
      style={{ borderRadius: 8, color: "var(--lc-ink)", background: "var(--lc-bars)", border: "1px solid var(--lc-hairline)" }}
      aria-label={direction === "prev" ? "Previous step" : "Next step"}
      title={direction === "prev" ? "Previous step" : "Next step"}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        {direction === "prev" ? <polyline points="15 18 9 12 15 6" /> : <polyline points="9 18 15 12 9 6" />}
      </svg>
    </button>
  );
}

/** The one layer under the title: the board's steps as a connected track.
 *  A finished step can be tapped to go back when the board allows it. */
export function LabBoardSteps({ steps, at, onBack, testId = "lab-steps" }: {
  steps: ChromeStep[]; at: number; onBack?: (i: number) => void; testId?: string;
}) {
  // The track fits the BOARD, not the window: when every word doesn't fit
  // (a narrow board, e.g. beside an open Files panel), it goes compact (short
  // connectors, only the current step's word) instead of running off the edge
  // (L1 walk, 2026-10-30: clipped at 1024 and 1180 with Files open). Its full
  // width is measured whenever it is shown full, so it widens back out.
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const fullWidth = useRef(0);
  const [compact, setCompact] = useState(false);
  useLayoutEffect(() => {
    const b = box.current, t = track.current;
    if (!b || !t) return;
    const decide = () => {
      if (!compact) fullWidth.current = t.scrollWidth;
      const pad = parseFloat(getComputedStyle(b).paddingLeft) + parseFloat(getComputedStyle(b).paddingRight);
      setCompact(fullWidth.current > b.clientWidth - pad + 1);
    };
    decide();
    const ro = new ResizeObserver(decide);
    ro.observe(b);
    return () => ro.disconnect();
  }, [compact, steps.length, at]);
  return (
    <div ref={box} className={`lab-steps${compact ? " is-compact" : ""}`} data-testid={testId}>
      <ol ref={track} className="lab-steps-track" aria-label={`Step ${Math.min(at + 1, steps.length)} of ${steps.length}`}>
        {steps.map((s, i) => {
          const st = stateOf(i, at);
          const back = st === "done" && onBack;
          return (
            <li key={s.label} className={`lab-step is-${st}`} aria-current={st === "now" ? "step" : undefined} data-testid={`${testId}-${i}`}>
              {back
                ? <button type="button" className="lab-step-dot" onClick={() => onBack(i)} aria-label={`Back to ${s.label}`} data-testid={`${testId}-back-${i}`}>✓</button>
                : <span className="lab-step-dot" aria-hidden>{st === "done" ? "✓" : s.icon ?? i + 1}</span>}
              <span className="lab-step-label">{s.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The right slot of the band. ONE way to the next lesson step is on screen at
 *  a time (Suneet, 2026-10-29: two "Next step" buttons side by side):
 *    next    · pink, moves INSIDE the board (next screen)
 *    hint    · what this board screen still needs ("Pick a rule first")
 *    finish  · green, leaves the board for the next lesson step
 *    locked  · the step is not finished yet ("Finish the training first")
 *    skip    · a developer preview's quiet way past
 *  `finish` and `locked` repeat what the rail's own footer says, so where that
 *  footer is on screen and can advance (nav.railAdvances) the band shows only
 *  a done chip; the button appears where the footer is hidden (a focus rail on
 *  touch and <=1024px, or collapsed by hand). See LabBoardChrome.css. */
export type BandForward =
  | { kind: "next"; label: string; onClick: () => void; busy?: boolean }
  /** `railToo`: the rail's own button can finish this step right now (the
   *  board reported itself finished). Unset: decided by nav.railAdvances. */
  | { kind: "finish"; label: string; onClick: () => void; className?: string; railToo?: boolean }
  | { kind: "hint"; label: string }
  | { kind: "locked"; label: string }
  | { kind: "skip"; label: string; onClick: () => void };

const FINISH_STYLE = { background: "linear-gradient(135deg, #22C55E, #A3E635)", color: "#11111b", boxShadow: "0 6px 18px rgba(34,197,94,0.45)" };
const NEXT_STYLE = { background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b", boxShadow: "0 6px 18px rgba(255,45,135,0.4)" };
const PILL = "shrink-0 px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce whitespace-nowrap";

/** `status`: a short saved/done chip ("✓ Saved"), shown beside the forward slot.
 *  `middle`: the mentor's line (LabConcepts' mentor slot), e.g. Concy on Doodle. */
/** `railHiddenOnly`: the board has nothing for the band to do (no action, no
 *  status the title bar can't hold), so the whole band is shown only where the
 *  rail's footer is hidden (touch, <=1024px focus rail, a collapsed rail):
 *  exactly one way on, and its 64px go back to the board where the footer is
 *  on screen (My Hatch, Suneet 2026-10-30: "hide the empty bottom bar"). */
export function LabBoardBand({ onBack, forward, status, middle, className, railHiddenOnly }: { onBack?: () => void; forward?: BandForward | null; status?: ReactNode; middle?: ReactNode; className?: string; railHiddenOnly?: boolean }) {
  const nav = useContext(LabBoardNavContext);
  // the rail's footer does finish/locked itself where it is on screen
  const railToo = forward?.kind === "finish" && forward.railToo !== undefined
    ? forward.railToo
    : !!nav.railAdvances && (forward?.kind === "finish" || forward?.kind === "locked");
  const doneChip = forward?.kind === "finish" ? (status ?? "✓ All done") : status;
  // the play look keeps the band's words on the type scale (14, not 13); every other Studio stage unchanged
  const playLook = useContext(QuizLookContext) === "play";
  const hint = (label: string) => <span className={`shrink-0 font-bold ${playLook ? "text-[14px]" : "text-[13px]"}`} style={{ color: "var(--lc-subtext)" }} data-testid="lab-band-hint">{label}{label.endsWith("…") ? "" : " ↑"}</span>;
  const right = !forward ? null
    : forward.kind === "hint" || forward.kind === "locked" ? hint(forward.label)
    : forward.kind === "skip" ? <button type="button" onClick={forward.onClick} className="shrink-0 px-4 py-2 rounded-full font-bold text-[13px] press-bounce whitespace-nowrap" style={{ background: "var(--lc-ahead)", color: "var(--lc-subtext)" }} data-testid="lab-band-skip">{forward.label}</button>
    : forward.kind === "finish" ? <button type="button" onClick={forward.onClick} className={`${PILL} ${forward.className ?? ""}`} style={FINISH_STYLE} aria-label="Next step" data-testid="lab-band-finish">{forward.label}</button>
    : <button type="button" onClick={forward.onClick} disabled={forward.busy} className={`${PILL} disabled:opacity-60`} style={NEXT_STYLE} data-testid="lab-band-next">{forward.label}</button>;
  return (
    <div className={`lab-band${railHiddenOnly ? " lab-band-rail-hidden-only" : ""} shrink-0 relative w-full flex items-center gap-2 px-4 ${className ?? ""}`} style={{ height: "var(--bottom-nav-h)", background: "var(--lc-bars)", borderTop: "1px solid var(--lc-hairline)" }} data-testid="lab-band">
      <button
        type="button"
        onClick={onBack}
        disabled={!onBack}
        className="shrink-0 w-11 h-11 rounded-[13px] flex items-center justify-center font-extrabold text-[18px] press-bounce transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ background: "var(--lc-ahead)", color: "var(--lc-subtext)" }}
        aria-label="Back one screen"
        title="Back one screen"
        data-testid="lab-band-back"
      >
        ‹
      </button>
      {middle && <span className="flex-1 min-w-0 flex items-center gap-2">{middle}</span>}
      <span className={`${middle ? "shrink-0" : "flex-1 min-w-0"} flex items-center justify-end gap-2`}>{doneChip && <span className="lab-band-status">{doneChip}</span>}</span>
      {railToo ? <span className="lab-rail-hidden-only">{right}</span> : right}
    </div>
  );
}

export const LOOK_DO_CHECK: ChromeStep[] = [{ label: "Look", icon: "👀" }, { label: "Do", icon: "✋" }, { label: "Check", icon: "✅" }];
