// Chapter-complete overlay — fires at narrative checkpoints inside a
// project. Currently used at "Into Sparky's cave" (step 6) in Robo's
// Big Day Out: Whiskers + Beep + Sparky are safe, and Robo has earned
// the flashlight he'll need for the dark second half.
//
// Rendered AFTER the per-step LevelCompleteSplash dismisses, so the
// kid sees: "You saved Sparky!" → next → "Part 1 complete!". Dismissal
// writes a flag in the project state so it never re-fires for the
// same student-in-this-room.
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

type CrewMember = {
  id: string;
  name: string;
  emoji: string;
  tagline?: string;
};

export function ChapterCompleteSplash({
  partLabel,
  title,
  story,
  crew,
  rescuedIds,
  reward,
  primaryCta = "Keep going",
  secondaryCta = "Take a break",
  onKeepGoing,
  onTakeBreak,
}: {
  partLabel: string;
  title: string;
  story: string;
  crew: CrewMember[];
  rescuedIds: string[];
  /** Optional non-friend reward earned at this checkpoint (e.g. the flashlight). */
  reward?: { emoji: string; label: string };
  primaryCta?: string;
  secondaryCta?: string;
  onKeepGoing: () => void;
  onTakeBreak: () => void;
}) {
  const navigate = useNavigate();
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    playChapterJingle(audioCtxRef);
    return () => {
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    };
  }, []);

  function takeBreak() {
    onTakeBreak();
    navigate("/");
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      style={{
        background:
          "radial-gradient(ellipse at center, rgba(30,30,46,0.92), rgba(17,17,27,0.97))",
        backdropFilter: "blur(6px)",
        animation: "chap-fade 320ms ease-out",
      }}
    >
      <style>{`
        @keyframes chap-fade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes chap-pop  {
          0%   { transform: scale(0.85); opacity: 0 }
          60%  { transform: scale(1.04); opacity: 1 }
          100% { transform: scale(1) }
        }
        @keyframes chap-confetti {
          0%   { transform: translateY(-20vh) rotate(0deg);   opacity: 0 }
          15%  { opacity: 1 }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0 }
        }
      `}</style>

      {/* Confetti — purely decorative, capped at ~24 pieces. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        {Array.from({ length: 24 }).map((_, i) => {
          const left = (i * 7 + 3) % 100;
          const delay = (i % 6) * 0.25;
          const dur = 4 + ((i * 0.37) % 2.5);
          const glyph = ["🎉", "✨", "⭐", "🎊", "💫", "🌟"][i % 6];
          return (
            <span
              key={i}
              style={{
                position: "absolute",
                left: `${left}%`,
                top: "-10vh",
                fontSize: 22 + (i % 3) * 4,
                animation: `chap-confetti ${dur}s ease-in ${delay}s forwards`,
              }}
            >
              {glyph}
            </span>
          );
        })}
      </div>

      <div
        className="relative max-w-[520px] w-full rounded-2xl overflow-hidden"
        style={{
          background: "var(--ctp-base)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.55), 0 0 0 1px rgba(203,166,247,0.18)",
          animation: "chap-pop 380ms cubic-bezier(0.18,0.89,0.32,1.28)",
        }}
      >
        <div
          className="px-6 pt-6 pb-5 text-center"
          style={{
            background:
              "linear-gradient(180deg, rgba(203,166,247,0.22) 0%, rgba(203,166,247,0.05) 70%, transparent 100%)",
          }}
        >
          <div
            className="text-[11px] font-bold uppercase tracking-[0.18em] mb-1"
            style={{ color: "var(--ctp-mauve)" }}
          >
            {partLabel}
          </div>
          <h2
            className="text-[26px] font-extrabold leading-tight"
            style={{ color: "var(--ctp-text)" }}
          >
            {title}
          </h2>
          <p
            className="text-[13px] mt-2 leading-snug"
            style={{ color: "var(--ctp-subtext0)" }}
          >
            {story}
          </p>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Crew row */}
          <div>
            <div
              className="text-[10px] font-bold uppercase tracking-wider mb-2 flex items-center gap-2"
              style={{ color: "var(--ctp-subtext0)" }}
            >
              <span>🌟 Crew rescued</span>
              <span
                className="px-1.5 py-0.5 rounded-full text-[10px]"
                style={{
                  background: "rgba(166,227,161,0.16)",
                  color: "var(--ctp-green)",
                }}
              >
                {rescuedIds.length} / {crew.length}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {crew.map((m) => {
                const rescued = rescuedIds.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className="rounded-xl p-2 text-center"
                    style={{
                      background: rescued
                        ? "linear-gradient(180deg, rgba(166,227,161,0.18), rgba(166,227,161,0.06))"
                        : "var(--ctp-mantle)",
                      border: rescued
                        ? "1px solid rgba(166,227,161,0.45)"
                        : "1px solid var(--ctp-surface0)",
                      opacity: rescued ? 1 : 0.45,
                    }}
                  >
                    <div
                      className="text-[28px] leading-none mb-1"
                      style={{ filter: rescued ? "none" : "grayscale(1)" }}
                    >
                      {m.emoji}
                    </div>
                    <div
                      className="text-[10px] font-bold truncate"
                      style={{ color: "var(--ctp-text)" }}
                    >
                      {rescued ? m.name : "???"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {reward && (
            <div
              className="rounded-xl px-3.5 py-3 flex items-center gap-3"
              style={{
                background:
                  "linear-gradient(135deg, rgba(249,226,175,0.18), rgba(250,179,135,0.10))",
                border: "1px solid rgba(249,226,175,0.45)",
              }}
            >
              <div
                className="text-[30px] leading-none shrink-0"
                style={{
                  filter: "drop-shadow(0 0 8px rgba(249,226,175,0.55))",
                }}
                aria-hidden
              >
                {reward.emoji}
              </div>
              <div className="min-w-0">
                <div
                  className="text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: "var(--ctp-yellow)" }}
                >
                  New gear
                </div>
                <div
                  className="text-[14px] font-extrabold"
                  style={{ color: "var(--ctp-text)" }}
                >
                  {reward.label}
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          className="px-6 py-4 flex items-center justify-between gap-3"
          style={{
            borderTop: "1px solid var(--ctp-surface0)",
            background: "var(--ctp-mantle)",
          }}
        >
          <button
            onClick={takeBreak}
            className="text-[13px] font-bold px-4 py-2 rounded-full"
            style={{
              color: "var(--ctp-subtext1)",
              background: "transparent",
            }}
          >
            {secondaryCta}
          </button>
          <button
            onClick={onKeepGoing}
            className="text-[14px] font-extrabold px-6 py-2.5 rounded-full press-bounce"
            style={{
              background:
                "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 6px 18px rgba(255,45,135,0.45)",
            }}
          >
            {primaryCta} →
          </button>
        </div>
      </div>
    </div>
  );
}

/** Big-bell five-note chapter-end fanfare (C-G-C-E-G), no asset files. */
function playChapterJingle(ref: React.MutableRefObject<AudioContext | null>) {
  try {
    const Ctx =
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ??
      window.AudioContext;
    const ctx = new Ctx();
    ref.current = ctx;
    const notes = [261.63, 392, 523.25, 659.25, 783.99];
    const start = ctx.currentTime + 0.05;
    notes.forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = freq;
      const t = start + i * 0.17;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.7);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.75);
    });
  } catch {
    /* audio not available — splash still works silently */
  }
}
