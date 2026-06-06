import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "./worker";

/**
 * Live runtime stage for an App Lab program.
 *
 * Renders:
 *   - a background (color or image URL)
 *   - a character sprite (centered, tappable, bounce-on-hit animation)
 *   - a speech bubble above the character
 *   - 3 answer bubbles (for the math game) that pause the runtime until tapped
 *   - a floating live score badge in the top-right corner
 *   - confetti + fanfare on celebrate()
 *
 * Audio: Web Audio API for short SFX (ding on correct, buzz on wrong, fanfare
 * on win). No assets needed — synthesized on the fly so they load instantly
 * and work offline. (TTS speech still uses speechSynthesis via voice.ts.)
 */

export type StagePreviewRef = {
  /** The handlers passed into an AppLabRun's `stage` field. */
  handlers: StageHandlers;
  /** Imperatively reset the stage to empty (no character, white bg, no bubbles, score 0). */
  reset(): void;
};

export const StagePreview = forwardRef<
  StagePreviewRef,
  {
    /** Pet sprite URL (e.g. /pets/dragon.png). Optional — if absent, character_show blocks resolve to a placeholder. */
    petUrl?: string;
    /** Fired when the kid taps the character sprite. AppLabPanel forwards this to AppLabRun.tap(). */
    onCharacterTap?(spriteId: string): void;
  }
>(function StagePreview({ petUrl, onCharacterTap }, ref) {
  const [bg, setBg] = useState<string>("linear-gradient(180deg, #cbe9ff 0%, #ffffff 70%)");
  const [characterVisible, setCharacterVisible] = useState(true);
  const [characterBounce, setCharacterBounce] = useState<"none" | "happy" | "sad">("none");
  const [bubble, setBubble] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [confetti, setConfetti] = useState<{ id: number; emoji: string; left: number; delay: number; dur: number }[]>([]);
  const [winBanner, setWinBanner] = useState<string | null>(null);
  const [answerPanel, setAnswerPanel] = useState<{
    question: string;
    options: string[];
    correctIndex: number;
    resolve: (correct: boolean) => void;
    flashIndex: number | null;
  } | null>(null);

  const sayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Lazy-init AudioContext on first interaction (browsers require user gesture).
  function getAudio(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current) {
      try { audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(); }
      catch { return null; }
    }
    return audioCtxRef.current;
  }

  // Quick synth helpers — no asset files, all generated.
  function playBeep(freq: number, durMs: number, type: OscillatorType = "sine", vol = 0.18): void {
    const ctx = getAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = vol;
    // Tiny attack/release to avoid clicks
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durMs / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + durMs / 1000 + 0.05);
  }
  function playDing(): void {
    // Bright cheerful three-note chime
    playBeep(880, 120, "triangle");
    setTimeout(() => playBeep(1175, 160, "triangle"), 90);
    setTimeout(() => playBeep(1480, 220, "triangle"), 220);
  }
  function playBuzz(): void {
    playBeep(220, 240, "sawtooth", 0.12);
  }
  function playFanfare(): void {
    // Five ascending bright notes
    const notes = [523, 659, 784, 988, 1318];
    notes.forEach((n, i) => setTimeout(() => playBeep(n, 200, "triangle", 0.22), i * 130));
  }

  const reset = useCallback(() => {
    setBg("linear-gradient(180deg, #cbe9ff 0%, #ffffff 70%)");
    setCharacterVisible(true);
    setCharacterBounce("none");
    setBubble(null);
    setAnswerPanel(null);
    setScore(0);
    setConfetti([]);
    setWinBanner(null);
    if (sayTimeoutRef.current) {
      clearTimeout(sayTimeoutRef.current);
      sayTimeoutRef.current = null;
    }
  }, []);

  const handlers: StageHandlers = useMemo(() => ({
    say: (text, duration) =>
      new Promise((resolve) => {
        setBubble(text);
        if (sayTimeoutRef.current) clearTimeout(sayTimeoutRef.current);
        sayTimeoutRef.current = setTimeout(() => {
          setBubble(null);
          resolve();
        }, Math.max(0.4, duration) * 1000);
      }),
    showCharacter: () =>
      new Promise((resolve) => {
        setCharacterVisible(true);
        requestAnimationFrame(() => resolve());
      }),
    hideCharacter: () =>
      new Promise((resolve) => {
        setCharacterVisible(false);
        requestAnimationFrame(() => resolve());
      }),
    setBackground: (value) =>
      new Promise((resolve) => {
        const isUrl = value.startsWith("http") || value.startsWith("/");
        setBg(isUrl ? `center / cover no-repeat url("${value}")` : value);
        requestAnimationFrame(() => resolve());
      }),
    showAnswerButtons: (problem) =>
      new Promise<boolean>((resolve) => {
        setAnswerPanel({ ...problem, flashIndex: null, resolve: (correct) => {
          // Resolve closure replaced by the click handler — see handleAnswerTap.
          resolve(correct);
        }});
      }),
    bumpScore: () => setScore((s) => s + 1),
    resetScore: () => setScore(0),
    celebrate: (bgUrl, message) =>
      new Promise((resolve) => {
        if (bgUrl) {
          setBg(`center / cover no-repeat url("${bgUrl}")`);
        }
        setWinBanner(message ?? "YOU WIN!");
        playFanfare();
        // Confetti burst — 60 emoji pieces, randomized
        const pieces = Array.from({ length: 60 }, (_, i) => ({
          id: i,
          emoji: ["🎉","⭐","🌟","🎊","💖","✨"][i % 6],
          left: Math.random() * 100,
          delay: Math.random() * 0.4,
          dur: 1.4 + Math.random() * 1.6,
        }));
        setConfetti(pieces);
        // Let the celebration play for ~3.5s before resolving
        setTimeout(() => resolve(), 3500);
      }),
  }), []);

  useImperativeHandle(ref, () => ({ handlers, reset }), [handlers, reset]);

  function handleAnswerTap(idx: number) {
    if (!answerPanel) return;
    const correct = idx === answerPanel.correctIndex;
    // Flash the tapped button briefly so the kid sees feedback
    setAnswerPanel({ ...answerPanel, flashIndex: idx });
    if (correct) {
      playDing();
      setCharacterBounce("happy");
    } else {
      playBuzz();
      setCharacterBounce("sad");
    }
    setTimeout(() => setCharacterBounce("none"), 600);
    setTimeout(() => {
      const r = answerPanel.resolve;
      setAnswerPanel(null);
      r(correct);
    }, 380);
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden flex items-center justify-center select-none"
      style={{ background: bg, minHeight: 360 }}
      data-testid="applab-stage"
    >
      {/* Floating score badge */}
      <div
        className="absolute top-3 right-3 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full"
        style={{
          background: "linear-gradient(135deg, #FFD700, #FFA500)",
          color: "#1a1a00",
          fontWeight: 900,
          fontSize: 16,
          boxShadow: "0 6px 18px rgba(255,165,0,0.4), inset 0 -2px 0 rgba(0,0,0,0.15)",
          border: "2px solid white",
          minWidth: 64,
          justifyContent: "center",
        }}
      >
        <span aria-hidden>⭐</span>
        <span style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>{score}</span>
      </div>

      {/* Confetti overlay (CSS-only, lightweight) */}
      {confetti.length > 0 && (
        <div className="absolute inset-0 z-40 pointer-events-none overflow-hidden">
          {confetti.map((p) => (
            <span
              key={p.id}
              className="absolute text-2xl"
              style={{
                left: `${p.left}%`,
                top: "-10%",
                animation: `applab-confetti ${p.dur}s linear ${p.delay}s forwards`,
              }}
            >
              {p.emoji}
            </span>
          ))}
        </div>
      )}

      {/* Win banner */}
      {winBanner && (
        <div
          className="absolute inset-x-0 top-[20%] z-50 text-center pointer-events-none"
          style={{ animation: "applab-win-pop 0.6s cubic-bezier(.34,1.56,.64,1) both" }}
        >
          <div
            className="inline-block px-8 py-4 rounded-3xl font-extrabold"
            style={{
              fontSize: 42,
              background: "linear-gradient(135deg, #FF2D87, #FFD700)",
              color: "white",
              textShadow: "0 4px 12px rgba(0,0,0,0.4)",
              boxShadow: "0 16px 48px rgba(255,45,135,0.5)",
              border: "4px solid white",
              letterSpacing: 1,
            }}
          >
            🏆 {winBanner} 🏆
          </div>
        </div>
      )}

      {/* Speech bubble */}
      {bubble && (
        <div
          className="absolute z-20 px-5 py-3 rounded-3xl font-extrabold leading-tight animate-fade-in max-w-[80%] text-center"
          style={{
            top: "8%",
            fontSize: 20,
            background: "white",
            color: "#1a1a1a",
            boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
            border: "3px solid #FFAB19",
          }}
        >
          {bubble}
          <span
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45"
            style={{ background: "white", borderRight: "3px solid #FFAB19", borderBottom: "3px solid #FFAB19" }}
          />
        </div>
      )}

      {/* Character */}
      {characterVisible && (
        <button
          type="button"
          onClick={() => onCharacterTap?.("MY_PET")}
          className="z-10 cursor-pointer"
          style={{
            background: "transparent",
            border: "none",
            padding: 0,
            animation:
              characterBounce === "happy"
                ? "applab-char-bounce 0.55s cubic-bezier(.34,1.56,.64,1)"
                : characterBounce === "sad"
                ? "applab-char-shake 0.55s ease-in-out"
                : undefined,
          }}
          aria-label="Tap your character"
        >
          {petUrl ? (
            <img
              src={petUrl}
              alt="character"
              className="select-none"
              style={{
                width: "min(50%, 240px)",
                maxHeight: "60%",
                objectFit: "contain",
                filter: "drop-shadow(0 12px 24px rgba(0,0,0,0.25))",
              }}
              draggable={false}
            />
          ) : (
            <div
              className="rounded-full flex items-center justify-center text-6xl"
              style={{
                width: 160,
                height: 160,
                background: "linear-gradient(135deg, var(--ctp-mauve), var(--snap-pink))",
                color: "var(--ctp-crust)",
                boxShadow: "0 12px 32px rgba(0,0,0,0.25)",
              }}
            >
              🐾
            </div>
          )}
        </button>
      )}

      {/* Answer buttons overlay */}
      {answerPanel && (
        <div
          className="absolute inset-x-0 bottom-0 z-30 px-4 pb-4 pt-3 animate-slide-up"
          style={{
            background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.45) 30%)",
          }}
        >
          <div
            className="text-center mb-3 mx-auto px-5 py-3 rounded-2xl font-extrabold max-w-md"
            style={{
              fontSize: 22,
              background: "white",
              color: "#1a1a1a",
              boxShadow: "0 4px 14px rgba(0,0,0,0.18)",
              border: "3px solid #FFAB19",
            }}
          >
            {answerPanel.question}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {answerPanel.options.map((opt, i) => {
              const flashed = answerPanel.flashIndex === i;
              const correct = i === answerPanel.correctIndex;
              const bgColor = flashed
                ? (correct ? "#00B844" : "#E03030")
                : ["#FF6680", "#FFAB19", "#0FBD8C"][i];
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleAnswerTap(i)}
                  disabled={answerPanel.flashIndex !== null}
                  className="rounded-full font-extrabold press-bounce transition-transform"
                  style={{
                    minWidth: 110,
                    minHeight: 84,
                    fontSize: 32,
                    padding: "0 28px",
                    background: bgColor,
                    color: "white",
                    border: "4px solid white",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.30)",
                    transform: flashed ? "scale(1.08)" : undefined,
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Inline keyframes for the small animations above. Scoped at the
       *  document level on first mount and shared by every StagePreview. */}
      <style>{`
        @keyframes applab-confetti {
          0%   { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(120vh) rotate(720deg); opacity: 0.85; }
        }
        @keyframes applab-win-pop {
          0%   { transform: scale(0.4); opacity: 0; }
          60%  { transform: scale(1.15); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes applab-char-bounce {
          0%   { transform: translateY(0)    scale(1); }
          30%  { transform: translateY(-30px) scale(1.08); }
          60%  { transform: translateY(0)    scale(1); }
          80%  { transform: translateY(-12px) scale(1.03); }
          100% { transform: translateY(0)    scale(1); }
        }
        @keyframes applab-char-shake {
          0%, 100% { transform: translateX(0); }
          20%      { transform: translateX(-12px); }
          40%      { transform: translateX(12px); }
          60%      { transform: translateX(-8px); }
          80%      { transform: translateX(8px); }
        }
      `}</style>
    </div>
  );
});
