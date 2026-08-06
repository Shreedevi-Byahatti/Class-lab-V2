import { useRef } from "react";
import { RJ_POWERS } from "@/lib/youngestPowers";

/**
 * YoungestFinale — the end-of-class "Look what YOU coded!" moment for the
 * youngest tier (robo-junior only; rendered by ProjectWorkspacePage instead of
 * the shared LevelCompleteSplash when the LAST youngest level is won).
 *
 * This is the demo→paid conversion beat: the child, the narrating teacher and
 * the watching parent all read ONE screen as a real accomplishment:
 *   • the four earned CODING POWERS, big, popping in one-by-one, each named
 *     with its real CS concept (Events / Sequencing / Turns / Loops);
 *   • "Robo's whole day" — the five scenes the child's programs carried Robo
 *     through, every one stamped done (the replay-as-summary);
 *   • celebrating Robo (the real sprite, celebrate row) + confetti.
 * Nothing here says "you clicked well" — every line says "YOU coded this."
 */

const CONFETTI = ["🎉", "✨", "⭐", "🎊", "💫", "🌟", "🎈"];

/** Robo's day, level by level: scene art + what the child's program did there. */
const DAY: { bg: string; icon: string }[] = [
  { bg: "morning", icon: "☀️" },
  { bg: "meadow", icon: "🛝" },
  { bg: "dusk", icon: "🤖" },
  { bg: "hill", icon: "🔭" },
  { bg: "party", icon: "🎉" },
];

export function YoungestFinale({ onDone }: { onDone: () => void }) {
  // Precomputed once so re-renders don't reshuffle the confetti.
  const pieces = useRef(
    Array.from({ length: 40 }).map(() => ({
      glyph: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
      left: Math.random() * 100,
      delay: Math.random() * 1.6,
      dur: 2.6 + Math.random() * 2.4,
      size: 16 + Math.random() * 20,
      drift: -30 + Math.random() * 60,
    })),
  ).current;
  const ROUND = 'ui-rounded, "SF Pro Rounded", "Baloo 2", "Nunito", "Segoe UI", system-ui, -apple-system, sans-serif';
  // The four powers the child EARNED across levels 1-4 (the 5th slot, ⭐ Coder,
  // is the headline of this very screen).
  const powers = RJ_POWERS.slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-[200] select-none animate-fade-in"
      style={{
        fontFamily: ROUND,
        background:
          "radial-gradient(120% 80% at 50% 0%, #8a5cff 0%, #6d3fe0 42%, #4a2bb3 100%)",
        overflow: "hidden",
      }}
    >
      {/* confetti rain */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
        {pieces.map((p, i) => (
          <span
            key={i}
            className="absolute"
            style={{
              left: `${p.left}%`, top: "-8vh", fontSize: p.size,
              animation: `levelsplash-confetti ${p.dur}s linear ${p.delay}s infinite`,
              ["--drift" as string]: `${p.drift}px`,
              filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.35))",
            }}
          >
            {p.glyph}
          </span>
        ))}
      </div>

      {/* content column — sized to fit 900×600 with no scroll; overflow-auto is
       *  only a safety net for absurdly small windows. */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center text-center"
        style={{ gap: "clamp(8px, 1.9vh, 20px)", padding: "clamp(10px, 2.5vh, 28px) 16px", overflow: "auto" }}
      >
        {/* celebrating Robo — the real sprite, celebrate row (row 4 of the sheet) */}
        <div
          aria-hidden
          style={{
            width: "clamp(74px, 13vmin, 128px)", height: "clamp(74px, 13vmin, 128px)",
            backgroundImage: "url(/robo/junior/robo-sheet.png)", backgroundSize: "400% 700%",
            backgroundPositionY: "66.6667%", backgroundRepeat: "no-repeat", imageRendering: "pixelated",
            animation: "yf-cel 0.5s steps(2) infinite, yf-bob 1.4s ease-in-out infinite",
            filter: "drop-shadow(0 8px 10px rgba(0,0,0,0.35))",
          }}
        />

        <div>
          <div style={{ fontSize: "clamp(11px, 1.9vmin, 16px)", fontWeight: 900, letterSpacing: 2, textTransform: "uppercase", color: "#ffd75e" }}>
            ⭐ You&apos;re a coder! ⭐
          </div>
          <h1 style={{ fontSize: "clamp(30px, 6vmin, 54px)", fontWeight: 900, color: "#fff", lineHeight: 1.08, textShadow: "0 4px 0 rgba(0,0,0,0.22)", letterSpacing: "-0.01em" }}>
            Look what YOU coded!
          </h1>
        </div>

        {/* the four earned powers — big badges, popping in one by one */}
        <div className="flex items-stretch justify-center" style={{ gap: "clamp(8px, 1.8vw, 20px)", flexWrap: "wrap", maxWidth: "94vw" }}>
          {powers.map((p, i) => (
            <div
              key={p.label}
              className="flex flex-col items-center"
              style={{
                gap: 3,
                background: "rgba(255,255,255,0.97)",
                borderRadius: "clamp(14px, 2.4vmin, 22px)",
                padding: "clamp(8px, 1.6vh, 14px) clamp(12px, 2vw, 22px)",
                boxShadow: "0 10px 26px rgba(0,0,0,0.32)",
                animation: `yf-pop .55s cubic-bezier(.2,1.4,.4,1) ${(0.25 + i * 0.22).toFixed(2)}s both`,
              }}
            >
              <span
                aria-hidden
                className="flex items-center justify-center rounded-full"
                style={{
                  width: "clamp(40px, 7vmin, 62px)", height: "clamp(40px, 7vmin, 62px)",
                  fontSize: "clamp(21px, 3.6vmin, 33px)", background: p.tint,
                  border: "3px solid #fff", boxShadow: `0 5px 14px ${p.tint}88`,
                }}
              >
                {p.icon}
              </span>
              <span style={{ fontSize: "clamp(14px, 2.3vmin, 19px)", fontWeight: 900, color: p.tint, lineHeight: 1.1 }}>{p.label}</span>
              <span style={{ fontSize: "clamp(9.5px, 1.5vmin, 13px)", fontWeight: 800, color: "#8a86a0", lineHeight: 1, textTransform: "uppercase", letterSpacing: 0.6 }}>{p.concept}</span>
            </div>
          ))}
        </div>

        {/* the sentence the teacher says aloud + the parent takes home */}
        <div
          style={{
            background: "rgba(255,255,255,0.14)", border: "1.5px solid rgba(255,255,255,0.35)",
            borderRadius: 999, padding: "clamp(6px, 1.2vh, 10px) clamp(16px, 3vw, 28px)",
            color: "#fff", fontWeight: 800, fontSize: "clamp(13px, 2.2vmin, 19px)",
            animation: "yf-pop .55s cubic-bezier(.2,1.4,.4,1) 1.2s both", maxWidth: "92vw",
          }}
        >
          Today you learned to code: <b style={{ color: "#ffd75e" }}>Events</b> · <b style={{ color: "#ffd75e" }}>Order</b> · <b style={{ color: "#ffd75e" }}>Paths</b> · <b style={{ color: "#ffd75e" }}>Loops</b>
        </div>

        {/* Robo's whole day — five scenes, every one carried by the child's own
         *  program. The wordless replay a non-reader can retell. */}
        <div className="flex flex-col items-center" style={{ gap: 4, animation: "yf-pop .55s cubic-bezier(.2,1.4,.4,1) 1.45s both" }}>
          <span style={{ fontSize: "clamp(10px, 1.6vmin, 13px)", fontWeight: 900, letterSpacing: 1.4, textTransform: "uppercase", color: "rgba(255,255,255,0.85)" }}>
            Robo&apos;s whole day — your programs did it all
          </span>
          <div className="flex items-center justify-center" style={{ gap: "clamp(6px, 1vw, 12px)", flexWrap: "wrap", maxWidth: "94vw" }}>
            {DAY.map((d) => (
              <div
                key={d.bg}
                className="relative overflow-hidden"
                style={{
                  width: "clamp(58px, 9.5vw, 96px)", height: "clamp(40px, 6.6vw, 64px)",
                  borderRadius: 12, border: "2.5px solid #fff", boxShadow: "0 6px 16px rgba(0,0,0,0.35)",
                  backgroundImage: `url(/robo/junior/bg/${d.bg}.webp)`, backgroundSize: "cover", backgroundPosition: "center 62%",
                }}
              >
                <span aria-hidden style={{ position: "absolute", left: 3, bottom: 1, fontSize: "clamp(14px, 2.3vmin, 20px)", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.45))" }}>{d.icon}</span>
                <span aria-hidden className="absolute flex items-center justify-center" style={{ right: 2, top: 2, width: 16, height: 16, borderRadius: "50%", background: "#22c55e", color: "#fff", fontSize: 10, fontWeight: 900, border: "1.5px solid #fff" }}>✓</span>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onDone}
          className="press-bounce"
          style={{
            marginTop: "clamp(0px, 0.6vh, 8px)",
            background: "linear-gradient(180deg, #ffd75e 0%, #ffb020 100%)", color: "#5a3a00",
            fontFamily: "inherit", fontWeight: 900, fontSize: "clamp(17px, 2.8vmin, 25px)",
            padding: "clamp(11px, 1.8vh, 16px) clamp(30px, 5vw, 52px)", borderRadius: 999,
            border: "clamp(3px, 0.5vmin, 4px) solid #fff",
            boxShadow: "0 8px 0 rgba(0,0,0,0.24), 0 16px 34px rgba(255,176,32,0.5)",
            cursor: "pointer", animation: "yf-cta 2s ease-in-out 1.8s infinite",
          }}
        >
          Hooray! 🎉
        </button>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes levelsplash-confetti {
          0%   { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate3d(var(--drift, 0px), 115vh, 0) rotate(720deg); opacity: 0; }
        }
        @keyframes yf-cel { from { background-position-x: 0%; } to { background-position-x: 66.6667%; } }
        @keyframes yf-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
        @keyframes yf-pop { 0% { transform: translateY(16px) scale(.6); opacity: 0; } 65% { transform: translateY(0) scale(1.06); opacity: 1; } 100% { transform: translateY(0) scale(1); opacity: 1; } }
        @keyframes yf-cta { 0%,100% { transform: scale(1); } 50% { transform: scale(1.05); } }
        `,
        }}
      />
    </div>
  );
}
