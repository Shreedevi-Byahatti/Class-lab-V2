import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "./worker";

/**
 * Live runtime stage for an App Lab program.
 *
 * Renders:
 *   - a background (color or image URL)
 *   - a character sprite (centered, tappable)
 *   - a speech bubble above the character
 *   - 3 answer bubbles (for the math game) that pause the runtime until tapped
 *
 * The parent (AppLabPanel) wires this to the AppLabRun via a ref —
 * stageRef.current!.handlers is the StageHandlers object the Worker calls.
 */

export type StagePreviewRef = {
  /** The handlers passed into an AppLabRun's `stage` field. */
  handlers: StageHandlers;
  /** Imperatively reset the stage to empty (no character, white bg, no bubbles). */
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
  const [bubble, setBubble] = useState<string | null>(null);
  const [answerPanel, setAnswerPanel] = useState<{
    question: string;
    options: string[];
    correctIndex: number;
    resolve: (correct: boolean) => void;
  } | null>(null);

  const sayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reset = useCallback(() => {
    setBg("linear-gradient(180deg, #cbe9ff 0%, #ffffff 70%)");
    setCharacterVisible(true);
    setBubble(null);
    setAnswerPanel(null);
    if (sayTimeoutRef.current) {
      clearTimeout(sayTimeoutRef.current);
      sayTimeoutRef.current = null;
    }
  }, []);

  const handlers: StageHandlers = {
    say: (text, duration) =>
      new Promise((resolve) => {
        setBubble(text);
        if (sayTimeoutRef.current) clearTimeout(sayTimeoutRef.current);
        sayTimeoutRef.current = setTimeout(() => {
          setBubble(null);
          resolve();
        }, Math.max(0.4, duration) * 1000);
      }),
    showCharacter: (_which) =>
      new Promise((resolve) => {
        setCharacterVisible(true);
        // settle for one frame
        requestAnimationFrame(() => resolve());
      }),
    hideCharacter: () =>
      new Promise((resolve) => {
        setCharacterVisible(false);
        requestAnimationFrame(() => resolve());
      }),
    setBackground: (value) =>
      new Promise((resolve) => {
        // Heuristic: if it looks like a URL (starts http or /), use as image.
        const isUrl = value.startsWith("http") || value.startsWith("/");
        setBg(isUrl ? `center / cover no-repeat url("${value}")` : value);
        requestAnimationFrame(() => resolve());
      }),
    showAnswerButtons: (problem) =>
      new Promise<boolean>((resolve) => {
        setAnswerPanel({ ...problem, resolve });
      }),
  };

  useImperativeHandle(ref, () => ({ handlers, reset }), [handlers, reset]);

  function handleAnswerTap(idx: number) {
    if (!answerPanel) return;
    const correct = idx === answerPanel.correctIndex;
    const r = answerPanel.resolve;
    setAnswerPanel(null);
    r(correct);
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden flex items-center justify-center select-none"
      style={{ background: bg, minHeight: 360 }}
      data-testid="applab-stage"
    >
      {/* Speech bubble */}
      {bubble && (
        <div
          className="absolute z-20 px-4 py-2.5 rounded-2xl text-[15px] font-bold leading-tight animate-fade-in max-w-[80%] text-center"
          style={{
            top: "8%",
            background: "white",
            color: "var(--ctp-text)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
            border: "2px solid var(--ctp-mauve)",
          }}
        >
          {bubble}
          {/* little tail */}
          <span
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45"
            style={{ background: "white", borderRight: "2px solid var(--ctp-mauve)", borderBottom: "2px solid var(--ctp-mauve)" }}
          />
        </div>
      )}

      {/* Character */}
      {characterVisible && (
        <button
          type="button"
          onClick={() => onCharacterTap?.("MY_PET")}
          className="z-10 cursor-pointer transition-transform press-bounce"
          style={{ background: "transparent", border: "none", padding: 0 }}
          aria-label="Tap your character"
        >
          {petUrl ? (
            <img
              src={petUrl}
              alt="character"
              className="select-none"
              style={{
                width: "min(50%, 220px)",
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

      {/* Answer buttons overlay (pauses runtime until tapped) */}
      {answerPanel && (
        <div
          className="absolute inset-x-0 bottom-0 z-30 px-4 pb-4 pt-3 animate-slide-up"
          style={{
            background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.45) 30%)",
          }}
        >
          {/* Question label */}
          <div
            className="text-center mb-3 mx-auto px-4 py-2 rounded-2xl text-[16px] font-extrabold max-w-md"
            style={{
              background: "white",
              color: "var(--ctp-text)",
              boxShadow: "0 4px 14px rgba(0,0,0,0.18)",
              border: "2px solid var(--ctp-mauve)",
            }}
          >
            {answerPanel.question}
          </div>
          {/* 3 big tap targets */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {answerPanel.options.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleAnswerTap(i)}
                className="rounded-full font-extrabold press-bounce transition-transform"
                style={{
                  minWidth: 100,
                  minHeight: 80,
                  fontSize: 28,
                  padding: "0 24px",
                  background: ["#FF6680", "#FFAB19", "#0FBD8C"][i],
                  color: "white",
                  border: "4px solid white",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.30)",
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
