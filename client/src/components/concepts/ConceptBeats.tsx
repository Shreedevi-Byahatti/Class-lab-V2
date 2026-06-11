import { useEffect, useState } from "react";
import * as voice from "@/lib/voice";
import type { LessonTheoryBeat } from "@/components/workspace/LessonSidebar";

/**
 * ConceptBeats — the K-2 "picture story" player for LabConcepts slides.
 *
 * Research-backed format (CRA + Mayer's multimedia principles):
 *   - Beat 1 CONCRETE:        replay what the kid just DID on the stage
 *   - Beat 2 REPRESENTATIONAL: the trick, shown as a visual transform
 *   - Beat 3 ABSTRACT/ANCHOR:  a real-life pictogram + the concept name,
 *                              revealed LAST as the reward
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

export function ConceptBeatsPlayer({ beats }: { beats: LessonTheoryBeat[] }) {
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
    <div className="select-none">
      {/* Stage — key on idx so the scene unmounts/remounts and its CSS
       *  animations restart from zero every time the beat opens. */}
      <div
        key={idx}
        className="relative rounded-2xl border overflow-hidden"
        style={{
          background: "#F8FAFC",
          borderColor: "#E2E8F0",
          boxShadow:
            "inset 0 2px 4px rgba(15,23,42,0.05), 0 4px 18px rgba(15,23,42,0.06)",
          minHeight: 300,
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

      {/* Caption — one big line, one highlighted signal word. */}
      <div className="mt-4 flex items-center justify-center gap-2.5 px-2">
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

      {/* Dots + Next. Dots are tappable so the kid can re-watch any beat. */}
      <div className="mt-4 flex items-center justify-center gap-4">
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
        {!isLast && (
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
        )}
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
    <div className="h-full flex items-center justify-center gap-10 py-6" style={{ minHeight: 300 }}>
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
    <div className="h-full flex items-center justify-center gap-10 py-6" style={{ minHeight: 300 }}>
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
    <div className="h-full flex flex-col items-center justify-center gap-6 py-6" style={{ minHeight: 300 }}>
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
