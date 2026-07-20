import { useEffect, useRef } from "react";
import * as Blockly from "blockly/core";

/**
 * Fullscreen "level complete" celebration that pops over the workspace
 * when a maze-stage task is won. Confetti rain + a synthesized 4-note
 * triumphant arpeggio (C-E-G-C) over a warm bass drone, with a sparkle
 * harmonic layer on top. No asset files — all audio synthesized via
 * Web Audio API so it works offline and starts instantly.
 *
 * Mounting the splash counts as a user gesture, so iOS Safari's audio
 * autoplay gate is cleared (the kid has just pressed Play to reach this).
 */

const CONFETTI_GLYPHS = ["🎉", "✨", "⭐", "🎊", "💫", "🌟", "💖", "🎈"];

/** Optional rescue-arc payload: a friend that this level rescued. When
 *  provided, the splash shows a big banner with their emoji + name + a
 *  speech line + speaks the line via voice.ts. */
export type RescuedFriendInfo = {
  name: string;
  emoji: string;
  voiceLine?: string;
};

export function LevelCompleteSplash({
  taskTitle,
  isLastLevel,
  onNext,
  rescuedFriend,
  stars = 3,
  learnedLine,
}: {
  taskTitle: string;
  isLastLevel: boolean;
  onNext: () => void;
  rescuedFriend?: RescuedFriendInfo;
  /** Mastery star (2 or 3). 2 = a brute-force win → gently nudge toward the
   *  smart way (a loop / fewer blocks). Default 3 (no forcing). */
  stars?: number;
  /** Names the learning at the win ("You just used 🔁 Loops!") — the win is
   *  when the concept sticks. Absent = today's splash, pixel for pixel. */
  learnedLine?: string;
}) {
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    // Belt-and-suspenders: force-close any open Blockly field editor the moment
    // this splash mounts. The editor's <input> lives in a body-appended
    // WidgetDiv at z-index 99999 — above this splash — so if one is open (e.g.
    // a kid clicked a field while the rocket was generating) its text floats on
    // top of the celebration. WidgetDiv.hide() is the unconditional force-close
    // (hideChaff()'s owner-scoped hide does NOT work in our setup).
    try {
      Blockly.WidgetDiv.hide();
      Blockly.DropDownDiv.hideWithoutAnimation();
    } catch { /* Blockly not mounted; nothing to hide */ }
    playWinJingle(audioCtxRef);
    // Friend voice line — fired ~700 ms after the jingle so the two
    // don't fight for the kid's ear. Lazy-imported so the voice helper
    // tree-shakes for non-rescue projects.
    let cancelled = false;
    if (rescuedFriend?.voiceLine) {
      const t = setTimeout(() => {
        if (cancelled) return;
        void import("@/lib/voice").then(({ speak }) => {
          if (!cancelled) void speak(rescuedFriend.voiceLine!).catch(() => {});
        });
      }, 700);
      return () => {
        cancelled = true;
        clearTimeout(t);
        audioCtxRef.current?.close().catch(() => {});
        audioCtxRef.current = null;
        void import("@/lib/voice").then(({ cancel }) => cancel());
      };
    }
    return () => {
      // Best-effort close so audio context doesn't linger between levels.
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    };
    // Run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Confetti pieces are precomputed once so re-renders don't shuffle them.
  const pieces = useRef(
    Array.from({ length: 48 }).map(() => ({
      glyph: CONFETTI_GLYPHS[Math.floor(Math.random() * CONFETTI_GLYPHS.length)],
      left: Math.random() * 100,
      delay: Math.random() * 1.4,
      dur: 2.4 + Math.random() * 2.2,
      size: 18 + Math.random() * 22,
      drift: -30 + Math.random() * 60,
    })),
  ).current;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center animate-fade-in"
      style={{
        background:
          "radial-gradient(ellipse at 30% 20%, rgba(166,227,161,0.30) 0%, transparent 55%), " +
          "radial-gradient(ellipse at 70% 80%, rgba(255,45,135,0.22) 0%, transparent 55%), " +
          "rgba(17,17,27,0.55)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
    >
      {/* Confetti rain — emoji glyphs falling top → bottom with rotation. */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
        {pieces.map((p, i) => (
          <span
            key={i}
            className="absolute"
            style={{
              left: `${p.left}%`,
              top: "-8vh",
              fontSize: `${p.size}px`,
              animation: `levelsplash-confetti ${p.dur}s linear ${p.delay}s forwards`,
              // Custom property the keyframes read for horizontal drift.
              ["--drift" as string]: `${p.drift}px`,
              filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.4))",
            }}
          >
            {p.glyph}
          </span>
        ))}
      </div>

      {/* The card */}
      <div
        className="relative rounded-3xl p-[3px] animate-fab-pop"
        style={{
          background:
            "linear-gradient(135deg, var(--ctp-green) 0%, var(--snap-yellow) 50%, var(--snap-pink) 100%)",
          boxShadow:
            "0 32px 80px rgba(0,0,0,0.55), 0 0 80px rgba(166,227,161,0.45)",
        }}
      >
        <div
          className="rounded-[1.35rem] px-10 py-8 text-center max-w-[480px]"
          style={{ background: "var(--ctp-base)" }}
        >
          <div className="text-7xl mb-3 inline-block" style={{ animation: "levelsplash-bounce 0.9s ease-out infinite" }}>
            {rescuedFriend ? rescuedFriend.emoji : "🤖"}
          </div>
          <h1 className="hero-text text-4xl mb-2 leading-tight">
            {rescuedFriend ? `You saved ${rescuedFriend.name}!` : "You did it!"}
          </h1>
          {/* Mastery stars — 3 gold for the smart way, else 2 + a gentle nudge
           *  toward the concept (a loop / fewer blocks). Kids WANT all 3. */}
          <div className="flex items-center justify-center gap-1 mb-1.5" aria-label={`${stars} of 3 stars`}>
            {[1, 2, 3].map((n) => (
              <span key={n} className="text-3xl" style={{ filter: n <= stars ? "none" : "grayscale(1) opacity(0.35)", transform: n === 2 ? "translateY(-4px)" : undefined }}>
                ⭐
              </span>
            ))}
          </div>
          {stars < 3 && (
            <div className="text-[13px] font-bold mb-4" style={{ color: "var(--ctp-subtext0)" }}>
              You made it! Can you do it the <span style={{ color: "var(--ctp-mauve)" }}>smart way</span> — with a loop / fewer blocks — for ⭐⭐⭐?
            </div>
          )}
          {learnedLine && (
            <div
              className="inline-block mb-3 px-3.5 py-1.5 rounded-full text-[13px] font-extrabold"
              style={{
                background: "rgba(203,166,247,0.12)",
                border: "1px solid rgba(203,166,247,0.35)",
                color: "var(--ctp-mauve)",
              }}
            >
              {learnedLine}
            </div>
          )}
          {rescuedFriend?.voiceLine ? (
            <div
              className="mb-6 rounded-2xl px-4 py-3 inline-block max-w-full"
              style={{
                background: "rgba(203,166,247,0.10)",
                border: "1px solid rgba(203,166,247,0.30)",
                color: "var(--ctp-subtext1)",
              }}
            >
              <span className="text-[14px] italic leading-snug">
                "{rescuedFriend.voiceLine}"
              </span>
            </div>
          ) : (
            <p className="text-[15px] mb-7" style={{ color: "var(--ctp-subtext1)" }}>
              {taskTitle} — complete!
            </p>
          )}
          <button
            type="button"
            onClick={onNext}
            className="press-bounce w-full py-4 rounded-full font-extrabold text-[18px]"
            style={{
              background:
                "linear-gradient(135deg, var(--ctp-green) 0%, var(--snap-yellow) 100%)",
              color: "#11111b",
              boxShadow: "0 12px 32px rgba(166,227,161,0.5), inset 0 -3px 0 rgba(0,0,0,0.15)",
            }}
          >
            {isLastLevel ? "Finish 🎉" : "Next Level →"}
          </button>
        </div>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes levelsplash-confetti {
          0%   { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate3d(var(--drift, 0px), 115vh, 0) rotate(720deg); opacity: 0; }
        }
        @keyframes levelsplash-bounce {
          0%, 100% { transform: translateY(0)    scale(1); }
          50%      { transform: translateY(-12px) scale(1.04); }
        }
        `,
        }}
      />
    </div>
  );
}

/**
 * Play a triumphant 4-note jingle (C-E-G-C, ~1s) over a warm bass drone, with
 * a sparkle harmonic layer on top. Web Audio API, fully synthesized.
 */
function playWinJingle(ctxRef: { current: AudioContext | null }): void {
  if (typeof window === "undefined") return;
  try {
    if (!ctxRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctxRef.current = new AC();
    }
  } catch {
    return;
  }
  const ctx = ctxRef.current;
  if (!ctx) return;

  const note = (
    freq: number,
    durMs: number,
    offsetMs: number,
    type: OscillatorType = "sine",
    vol = 0.18,
  ) => {
    const t0 = ctx.currentTime + offsetMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + durMs / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durMs / 1000 + 0.05);
  };

  // Triumphant 4-note arpeggio (C major).
  note(523.25, 160, 0);     // C5
  note(659.25, 160, 140);   // E5
  note(783.99, 160, 280);   // G5
  note(1046.50, 460, 420);  // C6 (held)
  // Sparkle harmonics over the C6.
  note(1567.98, 90, 240, "sine", 0.08);  // G6
  note(2093.00, 90, 400, "sine", 0.08);  // C7
  note(2637.02, 110, 560, "sine", 0.08); // E7
  // Warm bass drone underneath the whole thing.
  note(130.81, 900, 0, "triangle", 0.13); // C3
  // Final shimmer.
  note(3135.96, 220, 720, "sine", 0.06); // G7
}
