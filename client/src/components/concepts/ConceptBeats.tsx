import { useEffect, useState } from "react";
import * as voice from "@/lib/voice";
import type { LessonTheoryBeat } from "@/components/workspace/LessonSidebar";

/**
 * ConceptBeats — the K-2 "picture story" player for LabConcepts slides.
 *
 * Beat grammar (2–5 beats per slide). Learn comes BEFORE doing, so beats
 * are forward-framed — they demonstrate, they never claim "you did X"
 * unless X happened in a PREVIOUS, completed step:
 *
 *   1. SET-UP  — the problem / state of the world ("code waits…"), or a
 *                recap of the previous step when it motivates this one
 *   2. WATCH   — demo of the concept happening (representational)
 *   3. ANCHOR  — real-life pictograms + the NAME badge, revealed last
 *   4. YOUR TURN — the bridge to the task: the exact first move the kid
 *                is about to make (drag → snap → Play), then hand over
 *
 * Rules the player enforces by design:
 *   - one caption line per beat (≤ 12 words), with ONE **signal** word
 *   - narration via TTS on every beat (modality principle)
 *   - tap-to-advance — the kid controls pacing (segmenting principle)
 *   - scenes are animated, not static; each restarts when its beat opens
 *
 * Scenes are pure SVG/emoji/CSS — same visual language as ConceptGraphic.
 * Register new scenes in SCENES below.
 */

export function ConceptBeatsPlayer({
  beats,
  fill = false,
  className = "",
  onFinish,
}: {
  beats: LessonTheoryBeat[];
  /** Fill mode: the player stretches to its parent's height — the canvas
   *  flex-grows (its size frozen by the panel, identical on every beat)
   *  and caption + dots + Next pin to the bottom band, no scrolling. */
  fill?: boolean;
  className?: string;
  /** Called when the kid taps "Let's try!" on the LAST beat — the parent
   *  routes them into BlockLab so Learn flows straight into Do. */
  onFinish?: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const beat = beats[idx];
  const isLast = idx === beats.length - 1;

  // Narrate on every beat change. Cancel any prior speech first so a fast
  // tapper never hears two narrations stacked.
  useEffect(() => {
    const text = beat?.say ?? stripMarkup(beat?.caption ?? "");
    if (!text) return;
    voice.cancel();
    voice.speak(text).catch(() => {});
    return () => voice.cancel();
  }, [idx, beat]);

  if (!beat) return null;
  const Scene = SCENES[beat.scene];

  return (
    <div className={`select-none ${fill ? "flex flex-col" : ""} ${className}`}>
      {/* Stage — key on idx so the scene unmounts/remounts and its CSS
       *  animations restart from zero every time the beat opens. */}
      <div
        key={idx}
        className={`relative rounded-2xl border overflow-hidden ${fill ? "flex-1 min-h-0" : ""}`}
        style={{
          background: "#F8FAFC",
          borderColor: "#E2E8F0",
          boxShadow:
            "inset 0 2px 4px rgba(15,23,42,0.05), 0 4px 18px rgba(15,23,42,0.06)",
          minHeight: 260,
        }}
      >
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(100,116,139,0.08) 1px, transparent 1px)," +
              "linear-gradient(to bottom, rgba(100,116,139,0.08) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="relative z-10 h-full">
          {Scene ? <Scene /> : null}
        </div>
      </div>

      {/* Caption — one big line, one highlighted signal word. FIXED height
       *  so a wrapping caption can never resize the canvas above it. */}
      <div className="mt-3 h-10 shrink-0 flex items-center justify-center gap-2.5 px-2">
        <p
          className="text-center font-extrabold leading-snug"
          style={{ color: "var(--ctp-text)", fontSize: 19 }}
        >
          {renderCaption(beat.caption)}
        </p>
        <button
          type="button"
          aria-label="Hear it again"
          title="Hear it again"
          onClick={() => {
            voice.cancel();
            voice.speak(beat.say ?? stripMarkup(beat.caption)).catch(() => {});
          }}
          className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center press-bounce"
          style={{ background: "var(--ctp-surface0)", color: "var(--ctp-subtext1)" }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
            <path d="M18.5 5.5a9 9 0 0 1 0 13" />
          </svg>
        </button>
      </div>

      {/* Dots + Next / Let's try. Fixed-height band so the canvas never
       *  resizes when the button swaps. On the last beat, Next becomes
       *  "Let's try!" and hands the kid over to BlockLab via onFinish. */}
      <div className="mt-2 h-14 shrink-0 flex items-center justify-center gap-4">
        <div className="flex items-center gap-2">
          {beats.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Part ${i + 1}`}
              onClick={() => setIdx(i)}
              className="rounded-full transition-all press-bounce"
              style={{
                width: i === idx ? 22 : 9,
                height: 9,
                background: i === idx
                  ? "linear-gradient(90deg, var(--snap-pink), var(--snap-yellow))"
                  : i < idx ? "var(--ctp-overlay1)" : "var(--ctp-surface1)",
              }}
            />
          ))}
        </div>
        {!isLast ? (
          <button
            type="button"
            onClick={() => setIdx((i) => Math.min(i + 1, beats.length - 1))}
            className="px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce"
            style={{
              background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
            }}
          >
            Next →
          </button>
        ) : onFinish ? (
          <button
            type="button"
            onClick={onFinish}
            className="px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce"
            style={{
              background: "linear-gradient(135deg, #22C55E, #A3E635)",
              color: "#11111b",
              boxShadow: "0 6px 18px rgba(34,197,94,0.45)",
            }}
          >
            Let's try! →
          </button>
        ) : null}
      </div>
    </div>
  );
}

function stripMarkup(s: string): string {
  return s.replace(/\*\*/g, "");
}

/** **bold** → highlighted signal word (pink, slightly bigger). */
function renderCaption(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <span key={i} style={{ color: "var(--snap-pink)" }}>
        {part.slice(2, -2)}
      </span>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  SCENE REGISTRY
 * ═══════════════════════════════════════════════════════════════════════ */

const SCENES: Record<string, React.ComponentType> = {
  "loops-stack": LoopsStackScene,
  "loops-squash": LoopsSquashScene,
  "loops-life": LoopsLifeScene,
  "loops-your-turn": LoopsYourTurnScene,
  "events-tap": EventsTapScene,
  "events-wait": EventsWaitScene,
  "events-life": EventsLifeScene,
  "events-your-turn": EventsYourTurnScene,
};

/* Shared bits ─────────────────────────────────────────────────────────── */

const BLOCK_BLUE = "#3B82F6";
const BLOCK_BLUE_DARK = "#1D4ED8";
const LOOP_GREEN = "#10B981";
const LOOP_GREEN_DARK = "#047857";

function MoveBlock({ style, className = "" }: { style?: React.CSSProperties; className?: string }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 w-[150px] ${className}`}
      style={{
        background: BLOCK_BLUE,
        borderBottom: `3px solid ${BLOCK_BLUE_DARK}`,
        color: "white",
        ...style,
      }}
    >
      <span className="text-[12px]" aria-hidden>⬆️</span>
      <span className="text-[11px] font-extrabold tracking-wide">Move up</span>
    </div>
  );
}

/** Vertical climb track: 6 cells, robot climbs from the bottom cell to the
 *  top following `climbAnim` (a keyframes name defined by the scene). */
function ClimbTrack({ cycle, climbAnim, topEmoji = "🐶" }: { cycle: number; climbAnim: string; topEmoji?: string }) {
  const CELL = 34;
  return (
    <div className="relative flex flex-col gap-1" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg flex items-center justify-center"
          style={{
            width: CELL,
            height: CELL,
            background: "rgba(255,255,255,0.85)",
            boxShadow: "inset 0 -2px 0 rgba(59,130,246,0.10), 0 1px 2px rgba(15,23,42,0.06)",
          }}
        >
          {i === 0 && <span className="text-[17px]">{topEmoji}</span>}
        </div>
      ))}
      <span
        className="absolute text-[19px]"
        style={{
          left: "50%",
          bottom: 6,
          transform: "translateX(-50%)",
          animation: `${climbAnim} ${cycle}ms linear infinite`,
        }}
      >
        🤖
      </span>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 1 — CONCRETE: "You just did this."
 *  Five Move-up blocks fire one by one; Robo climbs a tile per block; a
 *  sweat-drop pops at the end. Loops forever so the kid can just watch.
 * ───────────────────────────────────────────────────────────────────────── */
function LoopsStackScene() {
  const N = 5;
  const STEP = 700;
  const HOLD = 1400;
  const CYCLE = N * STEP + HOLD;
  // Robot climbs one 38px cell (34 + 4 gap) as each block fires.
  const stops = Array.from({ length: N + 1 }, (_, k) => {
    const pct = ((k * STEP) / CYCLE) * 100;
    return { pct, y: -(k * 38) };
  });
  const climbKf = stops
    .map((s, k) => {
      const next = stops[k + 1];
      const end = next ? next.pct : 100;
      return `${s.pct.toFixed(2)}%, ${Math.max(end - 0.01, s.pct).toFixed(2)}% { transform: translateX(-50%) translateY(${s.y}px); }`;
    })
    .join("\n");

  return (
    <div className="h-full flex items-center justify-center gap-10 py-4" style={{ minHeight: 260 }}>
      {/* The exhausting stack */}
      <div className="flex flex-col items-center gap-1.5">
        {Array.from({ length: N }).map((_, i) => (
          <MoveBlock
            key={i}
            style={{
              animation: `lbs-fire ${CYCLE}ms linear infinite`,
              animationDelay: `${i * STEP}ms`,
            }}
          />
        ))}
        <div
          className="mt-1 text-[22px]"
          style={{ animation: `lbs-sweat ${CYCLE}ms linear infinite` }}
          aria-hidden
        >
          😅
        </div>
      </div>

      <ClimbTrack cycle={CYCLE} climbAnim="lbs-climb" />

      <style>{`
        @keyframes lbs-fire {
          0%, ${((STEP * 0.55) / CYCLE * 100).toFixed(2)}% {
            transform: scale(1.06);
            box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(0,0,0,0.16);
            filter: brightness(1.1);
          }
          ${((STEP * 0.8) / CYCLE * 100).toFixed(2)}%, 100% {
            transform: scale(1);
            box-shadow: none;
            filter: brightness(0.85);
          }
        }
        @keyframes lbs-sweat {
          0%, ${((N * STEP) / CYCLE * 100).toFixed(2)}% { opacity: 0; transform: scale(0.5); }
          ${((N * STEP + 300) / CYCLE * 100).toFixed(2)}%, 92% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(0.8); }
        }
        @keyframes lbs-climb {
          ${climbKf}
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 2 — REPRESENTATIONAL: the trick. The five blocks SQUASH into one
 *  green "repeat 5 times" block, which then pulses 5× with a live counter
 *  while Robo does the exact same climb.
 * ───────────────────────────────────────────────────────────────────────── */
function LoopsSquashScene() {
  const N = 5;
  const CYCLE = 7600;
  // Timeline (as % of CYCLE):
  //   0–8     blocks sit there
  //   8–22    blocks collapse toward the center, fade out
  //   20–28   green repeat block pops in
  //   32–88   5 pulses (~11.2% apart); robot climbs a cell per pulse;
  //           counter shows 1..5 in the same windows
  //   88–100  sparkle + hold
  const collapseStart = 8;
  const popIn = 20;
  const pulseStart = 32;
  const pulseEnd = 88;
  const pulseSpan = (pulseEnd - pulseStart) / N;

  // Per-block collapse keyframes: each block translates toward the stack's
  // vertical center (block 2) and fades.
  const BLOCK_H = 34; // 28px block + 6px gap
  const collapseKf = (i: number) => {
    const dy = (2 - i) * BLOCK_H;
    return `
      @keyframes lsq-collapse-${i} {
        0%, ${collapseStart}% { transform: translateY(0) scaleY(1); opacity: 1; }
        ${collapseStart + 12}% { transform: translateY(${dy}px) scaleY(0.25); opacity: 0; }
        100% { transform: translateY(${dy}px) scaleY(0.25); opacity: 0; }
      }
    `;
  };

  // Green block: hidden → pop → 5 pulses → rest.
  const pulses = Array.from({ length: N }, (_, k) => {
    const at = pulseStart + k * pulseSpan;
    return `
      ${at.toFixed(2)}% { transform: scale(1.1); box-shadow: 0 0 0 4px rgba(255,255,255,0.95), 0 8px 20px rgba(16,185,129,0.45); }
      ${(at + pulseSpan * 0.5).toFixed(2)}% { transform: scale(1); box-shadow: 0 4px 10px rgba(16,185,129,0.25); }
    `;
  }).join("\n");

  // Counter spans: number k visible in its pulse window.
  const counterKf = (k: number) => {
    const start = pulseStart + k * pulseSpan;
    const end = k === N - 1 ? 96 : pulseStart + (k + 1) * pulseSpan;
    return `
      @keyframes lsq-count-${k} {
        0%, ${Math.max(start - 0.01, 0).toFixed(2)}% { opacity: 0; transform: scale(0.6); }
        ${(start + 1).toFixed(2)}%, ${(end - 0.01).toFixed(2)}% { opacity: 1; transform: scale(1); }
        ${end.toFixed(2)}%, 100% { opacity: 0; transform: scale(0.6); }
      }
    `;
  };

  // Robot climb: one cell per pulse.
  const climbKf = Array.from({ length: N + 1 }, (_, k) => {
    const pct = k === 0 ? 0 : pulseStart + (k - 1) * pulseSpan + 1;
    const next = k === N ? 100 : pulseStart + k * pulseSpan + 1;
    return `${pct.toFixed(2)}%, ${Math.max(next - 0.01, pct).toFixed(2)}% { transform: translateX(-50%) translateY(${-(k * 38)}px); }`;
  }).join("\n");

  return (
    <div className="h-full flex items-center justify-center gap-10 py-4" style={{ minHeight: 260 }}>
      <div className="relative flex flex-col items-center">
        {/* The five blocks that collapse */}
        <div className="flex flex-col gap-1.5">
          {Array.from({ length: N }).map((_, i) => (
            <MoveBlock
              key={i}
              style={{ animation: `lsq-collapse-${i} ${CYCLE}ms linear infinite` }}
            />
          ))}
        </div>

        {/* The green repeat block — pops in at the stack's center */}
        <div
          className="absolute flex items-center gap-2 rounded-xl px-3.5 py-2.5"
          style={{
            top: "50%",
            transform: "translateY(-50%)",
            background: LOOP_GREEN,
            borderBottom: `4px solid ${LOOP_GREEN_DARK}`,
            color: "white",
            animation: `lsq-pop ${CYCLE}ms linear infinite`,
          }}
        >
          <span className="text-[14px]" aria-hidden>🔁</span>
          <span className="text-[12px] font-extrabold tracking-wide whitespace-nowrap">
            repeat 5 times → ⬆️
          </span>
          {/* Live counter chip */}
          <span
            className="relative w-6 h-6 rounded-full bg-white flex items-center justify-center"
            aria-hidden
          >
            {Array.from({ length: N }).map((_, k) => (
              <span
                key={k}
                className="absolute text-[12px] font-extrabold"
                style={{
                  color: LOOP_GREEN_DARK,
                  animation: `lsq-count-${k} ${CYCLE}ms linear infinite`,
                  opacity: 0,
                }}
              >
                {k + 1}
              </span>
            ))}
          </span>
        </div>

        {/* Sparkle at the end of the cycle */}
        <div
          className="absolute -top-2 -right-3 text-[20px]"
          style={{ animation: `lsq-spark ${CYCLE}ms linear infinite` }}
          aria-hidden
        >
          ✨
        </div>
      </div>

      <ClimbTrack cycle={CYCLE} climbAnim="lsq-climb" />

      <style>{`
        ${Array.from({ length: N }, (_, i) => collapseKf(i)).join("\n")}
        ${Array.from({ length: N }, (_, k) => counterKf(k)).join("\n")}
        @keyframes lsq-pop {
          0%, ${popIn}% { opacity: 0; transform: translateY(-50%) scale(0.3); }
          ${popIn + 6}% { opacity: 1; transform: translateY(-50%) scale(1.08); }
          ${popIn + 9}% { transform: translateY(-50%) scale(1); }
          ${pulses}
          100% { opacity: 1; transform: translateY(-50%) scale(1); }
        }
        @keyframes lsq-spark {
          0%, 88% { opacity: 0; transform: scale(0.4) rotate(0deg); }
          92%, 97% { opacity: 1; transform: scale(1.15) rotate(18deg); }
          100% { opacity: 0; transform: scale(0.6) rotate(30deg); }
        }
        @keyframes lsq-climb {
          ${climbKf}
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 3 — ANCHOR + NAME: loops live in real life (brush, clap, jump),
 *  then the big reveal badge — "It's called a LOOP!" — pops in LAST.
 * ───────────────────────────────────────────────────────────────────────── */
function LoopsLifeScene() {
  const CYCLE = 8000;
  const cards = [
    { emoji: "🪥", label: "brush ×3" },
    { emoji: "👏", label: "clap ×3" },
    { emoji: "🦘", label: "jump ×3" },
  ];
  // Each card highlights + wiggles in its own window; badge pops after all 3.
  const CARD_SPAN = 22; // % of cycle per card
  const badgeAt = 3 * CARD_SPAN + 4; // 70%

  return (
    <div className="h-full flex flex-col items-center justify-center gap-6 py-4" style={{ minHeight: 260 }}>
      <div className="flex items-center gap-4">
        {cards.map((c, i) => (
          <div
            key={i}
            className="flex flex-col items-center gap-1.5 rounded-2xl px-5 py-4 bg-white"
            style={{
              border: "1px solid #E2E8F0",
              animation: `llf-card ${CYCLE}ms linear infinite`,
              animationDelay: `${(i * CARD_SPAN * CYCLE) / 100}ms`,
            }}
          >
            <span
              className="text-[34px]"
              style={{
                animation: `llf-wiggle ${CYCLE}ms ease-in-out infinite`,
                animationDelay: `${(i * CARD_SPAN * CYCLE) / 100}ms`,
                display: "inline-block",
              }}
              aria-hidden
            >
              {c.emoji}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "#64748B" }}>
              <span aria-hidden>🔁</span> {c.label}
            </span>
          </div>
        ))}
      </div>

      {/* The reveal — concept named LAST, as the reward. */}
      <div
        className="flex items-center gap-3 rounded-full px-6 py-3"
        style={{
          background: LOOP_GREEN,
          color: "white",
          boxShadow: "0 10px 30px rgba(16,185,129,0.4)",
          animation: `llf-badge ${CYCLE}ms linear infinite`,
        }}
      >
        <span className="text-[24px]" aria-hidden>🔁</span>
        <span className="text-[18px] font-extrabold tracking-wide">It's called a LOOP!</span>
      </div>

      <style>{`
        @keyframes llf-card {
          0%, 2% { box-shadow: 0 2px 8px rgba(15,23,42,0.06); transform: scale(1); border-color: #E2E8F0; }
          4%, ${CARD_SPAN - 4}% { box-shadow: 0 8px 24px rgba(16,185,129,0.30); transform: scale(1.06); }
          ${CARD_SPAN}%, 100% { box-shadow: 0 2px 8px rgba(15,23,42,0.06); transform: scale(1); }
        }
        @keyframes llf-wiggle {
          0%, 3% { transform: rotate(0deg); }
          5%  { transform: rotate(-14deg); }
          8%  { transform: rotate(12deg); }
          11% { transform: rotate(-10deg); }
          14% { transform: rotate(8deg); }
          17% { transform: rotate(0deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes llf-badge {
          0%, ${badgeAt}% { opacity: 0; transform: scale(0.3); }
          ${badgeAt + 4}% { opacity: 1; transform: scale(1.12); }
          ${badgeAt + 7}%, 100% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  EVENTS SCENES — slide 1 ("Wake up, Robo!")
 * ═══════════════════════════════════════════════════════════════════════ */

const EVENT_AMBER = "#F59E0B";
const EVENT_AMBER_DARK = "#B45309";

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 1 — CONCRETE: "You tapped Play — Robo woke up!" A finger taps the
 *  green Play disc, a signal travels down, Robo springs awake under a sun.
 * ───────────────────────────────────────────────────────────────────────── */
function EventsTapScene() {
  const CYCLE = 4200;
  return (
    <div className="h-full flex flex-col items-center justify-center gap-3 py-4" style={{ minHeight: 260 }}>
      {/* Play disc + tapping finger */}
      <div className="relative" aria-hidden>
        <div
          className="flex items-center justify-center rounded-full"
          style={{
            width: 72,
            height: 72,
            background: "#10B981",
            boxShadow: "0 0 0 6px #10B98122, 0 6px 18px #10B98155",
            animation: `evt-disc ${CYCLE}ms ease-in-out infinite`,
          }}
        >
          <svg width="30" height="30" viewBox="0 0 24 24" fill="white">
            <path d="M 8 5 L 19 12 L 8 19 Z" />
          </svg>
        </div>
        <span
          className="absolute text-[30px]"
          style={{
            right: -22,
            bottom: -16,
            animation: `evt-finger ${CYCLE}ms ease-in-out infinite`,
            display: "inline-block",
            transformOrigin: "bottom right",
          }}
        >
          👆
        </span>
        {/* Tap ring */}
        <span
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            border: "3px solid #10B981",
            animation: `evt-ring ${CYCLE}ms ease-out infinite`,
            opacity: 0,
          }}
        />
      </div>

      {/* Signal traveling down */}
      <div className="relative w-1 h-10 rounded-full overflow-hidden" style={{ background: "#E2E8F0" }} aria-hidden>
        <span
          className="absolute left-0 right-0 h-4 rounded-full"
          style={{ background: "#10B981", animation: `evt-signal ${CYCLE}ms linear infinite` }}
        />
      </div>

      {/* Robo wakes up */}
      <div className="relative flex flex-col items-center" aria-hidden>
        <span
          className="absolute -top-5 -right-7 text-[22px]"
          style={{ animation: `evt-sun ${CYCLE}ms ease-in-out infinite` }}
        >
          ☀️
        </span>
        <span
          className="text-[44px]"
          style={{ display: "inline-block", animation: `evt-robo ${CYCLE}ms ease-in-out infinite` }}
        >
          🤖
        </span>
        <span
          className="mt-1 px-3 py-1 rounded-full text-[11px] font-extrabold"
          style={{
            background: "white",
            border: "1px solid #E2E8F0",
            color: "#1E293B",
            animation: `evt-label ${CYCLE}ms ease-in-out infinite`,
          }}
        >
          Robo wakes up!
        </span>
      </div>

      <style>{`
        @keyframes evt-finger {
          0%, 14%  { transform: translate(6px, 6px) scale(1); }
          20%, 26% { transform: translate(-4px, -8px) scale(0.92); }
          34%, 100%{ transform: translate(6px, 6px) scale(1); }
        }
        @keyframes evt-disc {
          0%, 19%  { transform: scale(1); }
          24%      { transform: scale(0.9); }
          30%, 100%{ transform: scale(1); }
        }
        @keyframes evt-ring {
          0%, 24%  { opacity: 0; transform: scale(1); }
          28%      { opacity: 0.9; transform: scale(1.05); }
          48%, 100%{ opacity: 0; transform: scale(1.8); }
        }
        @keyframes evt-signal {
          0%, 26%  { transform: translateY(-18px); opacity: 0; }
          30%      { opacity: 1; }
          44%      { transform: translateY(44px); opacity: 1; }
          50%, 100%{ transform: translateY(44px); opacity: 0; }
        }
        @keyframes evt-robo {
          0%, 44%  { transform: scale(0.92) rotate(0deg); filter: grayscale(0.9) brightness(0.85); }
          50%      { transform: scale(1.18) rotate(-8deg); filter: none; }
          56%      { transform: scale(1.05) rotate(6deg); }
          62%, 88% { transform: scale(1.08) rotate(0deg); filter: none; }
          100%     { transform: scale(0.92); filter: grayscale(0.9) brightness(0.85); }
        }
        @keyframes evt-sun {
          0%, 46%  { opacity: 0; transform: scale(0.3) rotate(-30deg); }
          54%, 88% { opacity: 1; transform: scale(1) rotate(0deg); }
          100%     { opacity: 0; transform: scale(0.5); }
        }
        @keyframes evt-label {
          0%, 48%  { opacity: 0; transform: translateY(6px); }
          56%, 88% { opacity: 1; transform: translateY(0); }
          100%     { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 2 — REPRESENTATIONAL: code WAITS. The green-flag block snoozes
 *  (💤) until the tap lands — then it lights and the blocks below fire.
 * ───────────────────────────────────────────────────────────────────────── */
function EventsWaitScene() {
  const CYCLE = 5600;
  // Phases (% of cycle): 0-38 snooze · 38-46 tap · 46-78 blocks fire · hold
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="relative flex flex-col items-center gap-1.5">
        {/* Hat block with snooze */}
        <div className="relative">
          <div
            className="flex items-center gap-2 rounded-xl px-4 py-2.5 w-[230px]"
            style={{
              background: EVENT_AMBER,
              borderBottom: `4px solid ${EVENT_AMBER_DARK}`,
              color: "white",
              animation: `evw-hat ${CYCLE}ms linear infinite`,
            }}
          >
            <span className="text-[14px]" aria-hidden>🟢</span>
            <span className="text-[12px] font-extrabold tracking-wide">when ▶ Play is clicked</span>
          </div>
          <span
            className="absolute -top-4 -right-4 text-[20px]"
            style={{ animation: `evw-zzz ${CYCLE}ms linear infinite`, display: "inline-block" }}
            aria-hidden
          >
            💤
          </span>
          <span
            className="absolute text-[26px]"
            style={{
              right: -30,
              bottom: -10,
              animation: `evw-finger ${CYCLE}ms ease-in-out infinite`,
              display: "inline-block",
            }}
            aria-hidden
          >
            👆
          </span>
        </div>

        {/* Two action blocks below */}
        {[0, 1].map((i) => (
          <div
            key={i}
            className="flex items-center gap-2 rounded-lg px-3 py-1.5 w-[170px]"
            style={{
              background: BLOCK_BLUE,
              borderBottom: `3px solid ${BLOCK_BLUE_DARK}`,
              color: "white",
              animation: `evw-block-${i} ${CYCLE}ms linear infinite`,
            }}
          >
            <span className="text-[12px]" aria-hidden>⬆️</span>
            <span className="text-[11px] font-extrabold tracking-wide">Move up</span>
          </div>
        ))}

        {/* WAITING / GO! status pill */}
        <div className="relative h-8 mt-2 w-[120px]" aria-hidden>
          <span
            className="absolute inset-0 flex items-center justify-center rounded-full text-[11px] font-extrabold uppercase tracking-wider"
            style={{
              background: "#F1F5F9",
              color: "#94A3B8",
              animation: `evw-wait-pill ${CYCLE}ms linear infinite`,
            }}
          >
            waiting…
          </span>
          <span
            className="absolute inset-0 flex items-center justify-center rounded-full text-[11px] font-extrabold uppercase tracking-wider"
            style={{
              background: "#10B981",
              color: "white",
              animation: `evw-go-pill ${CYCLE}ms linear infinite`,
              opacity: 0,
            }}
          >
            GO!
          </span>
        </div>
      </div>

      <style>{`
        @keyframes evw-hat {
          0%, 40%  { filter: brightness(0.8) saturate(0.6); transform: scale(1); box-shadow: none; }
          44%, 50% { filter: brightness(1.12); transform: scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 16px rgba(245,158,11,0.45); }
          56%, 100%{ filter: brightness(1); transform: scale(1); box-shadow: none; }
        }
        @keyframes evw-zzz {
          0%       { opacity: 0.9; transform: translateY(0) scale(1); }
          12%      { opacity: 0.5; transform: translateY(-7px) scale(1.15); }
          24%      { opacity: 0.9; transform: translateY(0) scale(1); }
          36%      { opacity: 0.5; transform: translateY(-7px) scale(1.15); }
          42%, 100%{ opacity: 0; transform: translateY(-12px) scale(0.6); }
        }
        @keyframes evw-finger {
          0%, 30%  { opacity: 0; transform: translate(14px, 14px); }
          36%      { opacity: 1; transform: translate(8px, 8px); }
          42%, 46% { opacity: 1; transform: translate(-2px, -4px) scale(0.92); }
          54%, 100%{ opacity: 0; transform: translate(10px, 10px); }
        }
        @keyframes evw-block-0 {
          0%, 50%  { filter: brightness(0.7) saturate(0.5); transform: scale(1); box-shadow: none; }
          54%, 60% { filter: brightness(1.1); transform: scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(0,0,0,0.16); }
          66%, 100%{ filter: brightness(0.95); transform: scale(1); box-shadow: none; }
        }
        @keyframes evw-block-1 {
          0%, 62%  { filter: brightness(0.7) saturate(0.5); transform: scale(1); box-shadow: none; }
          66%, 72% { filter: brightness(1.1); transform: scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(0,0,0,0.16); }
          78%, 100%{ filter: brightness(0.95); transform: scale(1); box-shadow: none; }
        }
        @keyframes evw-wait-pill {
          0%, 42%  { opacity: 1; }
          48%, 100%{ opacity: 0; }
        }
        @keyframes evw-go-pill {
          0%, 46%  { opacity: 0; transform: scale(0.7); }
          52%, 84% { opacity: 1; transform: scale(1); }
          92%, 100%{ opacity: 0; }
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 3 — ANCHOR + NAME: events in real life (doorbell → bark, tap →
 *  app opens, alarm → wake up), then the badge: "It's called an EVENT!"
 * ───────────────────────────────────────────────────────────────────────── */
function EventsLifeScene() {
  const CYCLE = 8000;
  const cards = [
    { trigger: "🔔", result: "🐶", label: "ring → bark" },
    { trigger: "👆", result: "📱", label: "tap → open" },
    { trigger: "⏰", result: "🙋", label: "rrring → wake" },
  ];
  const CARD_SPAN = 22;
  const badgeAt = 3 * CARD_SPAN + 4;

  return (
    <div className="h-full flex flex-col items-center justify-center gap-6 py-4" style={{ minHeight: 260 }}>
      <div className="flex items-center gap-4">
        {cards.map((c, i) => (
          <div
            key={i}
            className="flex flex-col items-center gap-1.5 rounded-2xl px-4 py-4 bg-white"
            style={{
              border: "1px solid #E2E8F0",
              animation: `llf-card ${CYCLE}ms linear infinite`,
              animationDelay: `${(i * CARD_SPAN * CYCLE) / 100}ms`,
            }}
          >
            <span className="flex items-center gap-1.5" aria-hidden>
              <span
                className="text-[28px]"
                style={{
                  display: "inline-block",
                  animation: `llf-wiggle ${CYCLE}ms ease-in-out infinite`,
                  animationDelay: `${(i * CARD_SPAN * CYCLE) / 100}ms`,
                }}
              >
                {c.trigger}
              </span>
              <span className="text-[15px] font-extrabold" style={{ color: "#94A3B8" }}>→</span>
              <span
                className="text-[28px]"
                style={{
                  display: "inline-block",
                  animation: `evl-result ${CYCLE}ms ease-in-out infinite`,
                  animationDelay: `${(i * CARD_SPAN * CYCLE) / 100}ms`,
                }}
              >
                {c.result}
              </span>
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: "#64748B" }}>
              {c.label}
            </span>
          </div>
        ))}
      </div>

      {/* The reveal badge — named LAST. */}
      <div
        className="flex items-center gap-3 rounded-full px-6 py-3"
        style={{
          background: EVENT_AMBER,
          color: "white",
          boxShadow: "0 10px 30px rgba(245,158,11,0.4)",
          animation: `llf-badge ${CYCLE}ms linear infinite`,
        }}
      >
        <span className="text-[24px]" aria-hidden>⚡</span>
        <span className="text-[18px] font-extrabold tracking-wide">It's called an EVENT!</span>
      </div>

      <style>{`
        @keyframes llf-card {
          0%, 2% { box-shadow: 0 2px 8px rgba(15,23,42,0.06); transform: scale(1); }
          4%, 18% { box-shadow: 0 8px 24px rgba(245,158,11,0.30); transform: scale(1.06); }
          22%, 100% { box-shadow: 0 2px 8px rgba(15,23,42,0.06); transform: scale(1); }
        }
        @keyframes llf-wiggle {
          0%, 3% { transform: rotate(0deg); }
          5%  { transform: rotate(-14deg); }
          8%  { transform: rotate(12deg); }
          11% { transform: rotate(-10deg); }
          14% { transform: rotate(8deg); }
          17% { transform: rotate(0deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes evl-result {
          0%, 8%   { transform: scale(0.85); filter: grayscale(0.8) brightness(0.9); }
          12%, 20% { transform: scale(1.15); filter: none; }
          24%, 100%{ transform: scale(1); filter: none; }
        }
        @keyframes llf-badge {
          0%, ${badgeAt}% { opacity: 0; transform: scale(0.3); }
          ${badgeAt + 4}% { opacity: 1; transform: scale(1.12); }
          ${badgeAt + 7}%, 100% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  "YOUR TURN" SCENES — the final beat of every concept slide. Bridges
 *  Learn → Do: demonstrates the exact first move the kid is about to
 *  make (drag the block into the slot under the green flag, tap Play),
 *  then hands over. Forward-framed by design — the kid has NOT acted yet.
 * ═══════════════════════════════════════════════════════════════════════ */

function DragSnapScene({
  blockEmoji,
  blockLabel,
  blockColor,
  blockDark,
}: {
  blockEmoji: string;
  blockLabel: string;
  blockColor: string;
  blockDark: string;
}) {
  const CYCLE = 6000;
  // Timeline (% of cycle):
  //   0–10   idle — dashed slot blinks under the hat
  //   10–42  block + finger glide from bottom-right into the slot
  //   42–50  SNAP — flash ring, slot turns solid
  //   55–72  finger hops to the Play disc and taps it
  //   72–95  GO! pulse + sparkle, hold
  return (
    <div className="h-full flex flex-col items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="flex items-center gap-12">
        {/* Hat + slot + the dragged block */}
        <div className="relative">
          <div
            className="flex items-center gap-2 rounded-xl px-4 py-2.5 w-[220px]"
            style={{
              background: "#F59E0B",
              borderBottom: "4px solid #B45309",
              color: "white",
            }}
          >
            <span className="text-[14px]" aria-hidden>🟢</span>
            <span className="text-[12px] font-extrabold tracking-wide">when ▶ Play is clicked</span>
          </div>

          {/* Dashed target slot */}
          <div
            className="mt-1.5 rounded-lg w-[170px] h-[34px]"
            style={{ animation: `dst-slot ${CYCLE}ms linear infinite` }}
            aria-hidden
          />

          {/* The block being dragged in, finger attached */}
          <div
            className="absolute flex items-center gap-2 rounded-lg px-3 py-1.5 w-[170px]"
            style={{
              left: 0,
              top: 54,
              background: blockColor,
              borderBottom: `3px solid ${blockDark}`,
              color: "white",
              animation: `dst-drag ${CYCLE}ms ease-in-out infinite`,
            }}
            aria-hidden
          >
            <span className="text-[12px]">{blockEmoji}</span>
            <span className="text-[11px] font-extrabold tracking-wide">{blockLabel}</span>
            <span
              className="absolute text-[26px]"
              style={{ right: -16, bottom: -18, animation: `dst-finger-fade ${CYCLE}ms linear infinite` }}
            >
              👆
            </span>
          </div>

          {/* Snap flash */}
          <span
            className="absolute rounded-lg pointer-events-none"
            style={{
              left: -4,
              top: 50,
              width: 178,
              height: 42,
              border: "3px solid #10B981",
              animation: `dst-snapflash ${CYCLE}ms linear infinite`,
              opacity: 0,
            }}
            aria-hidden
          />
        </div>

        {/* Play disc the finger taps after the snap */}
        <div className="relative" aria-hidden>
          <div
            className="flex items-center justify-center rounded-full"
            style={{
              width: 64,
              height: 64,
              background: "#10B981",
              boxShadow: "0 0 0 6px #10B98122, 0 6px 18px #10B98155",
              animation: `dst-play ${CYCLE}ms linear infinite`,
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="white">
              <path d="M 8 5 L 19 12 L 8 19 Z" />
            </svg>
          </div>
          <span
            className="absolute text-[26px]"
            style={{
              right: -14,
              bottom: -14,
              animation: `dst-finger2 ${CYCLE}ms ease-in-out infinite`,
              opacity: 0,
              display: "inline-block",
            }}
          >
            👆
          </span>
          <span
            className="absolute -top-3 -right-4 text-[20px]"
            style={{ animation: `dst-spark ${CYCLE}ms linear infinite`, opacity: 0 }}
          >
            ✨
          </span>
        </div>
      </div>

      <style>{`
        @keyframes dst-slot {
          0%, 41%  { border: 2px dashed #94A3B8; background: rgba(148,163,184,0.10); }
          20.5%    { border-color: #475569; }
          42%, 100%{ border: 2px dashed transparent; background: transparent; }
        }
        @keyframes dst-drag {
          0%, 10%  { transform: translate(150px, 130px) rotate(4deg); }
          40%      { transform: translate(0px, 0px) rotate(0deg); }
          43%      { transform: translate(0px, -3px); }
          46%, 100%{ transform: translate(0px, 0px); }
        }
        @keyframes dst-finger-fade {
          0%, 48%  { opacity: 1; }
          54%, 100%{ opacity: 0; }
        }
        @keyframes dst-snapflash {
          0%, 42%  { opacity: 0; transform: scale(1); }
          46%      { opacity: 1; transform: scale(1.06); }
          56%, 100%{ opacity: 0; transform: scale(1.15); }
        }
        @keyframes dst-play {
          0%, 64%  { transform: scale(1); }
          69%, 72% { transform: scale(0.88); }
          78%      { transform: scale(1.1); }
          84%, 100%{ transform: scale(1); }
        }
        @keyframes dst-finger2 {
          0%, 56%  { opacity: 0; transform: translate(20px, 20px); }
          64%      { opacity: 1; transform: translate(0, 0); }
          69%, 72% { opacity: 1; transform: translate(-3px, -5px) scale(0.92); }
          82%, 100%{ opacity: 0; }
        }
        @keyframes dst-spark {
          0%, 74%  { opacity: 0; transform: scale(0.4); }
          80%, 92% { opacity: 1; transform: scale(1.15) rotate(18deg); }
          100%     { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

function EventsYourTurnScene() {
  return (
    <DragSnapScene
      blockEmoji="⬆️"
      blockLabel="Move up"
      blockColor={BLOCK_BLUE}
      blockDark={BLOCK_BLUE_DARK}
    />
  );
}

function LoopsYourTurnScene() {
  return (
    <DragSnapScene
      blockEmoji="🔁"
      blockLabel="repeat 4 times"
      blockColor={LOOP_GREEN}
      blockDark={LOOP_GREEN_DARK}
    />
  );
}
