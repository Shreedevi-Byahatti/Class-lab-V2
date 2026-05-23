import { useMemo } from "react";

const EMOJI = ["🎉", "✨", "⭐", "💥", "🎊", "🔥", "💜", "💛", "💖"];
const COLORS = ["#FFFC00", "#FF2D87", "#cba6f7", "#89b4fa", "#a6e3a1", "#fab387", "#b4befe"];

/**
 * Pure-CSS confetti burst. Renders ~40 absolutely-positioned particles
 * that fall + sway across the viewport, then unmount the parent ~2.6s
 * later (use `<Confetti key={someId} />` and conditionally render).
 *
 * Each particle is 50/50 a colored dot or a celebratory emoji.
 */
export function Confetti({ pieces = 40 }: { pieces?: number }) {
  const particles = useMemo(() => {
    return Array.from({ length: pieces }, (_, i) => {
      const left = Math.random() * 100; // %
      const delay = Math.random() * 0.4; // s
      const drift = (Math.random() - 0.5) * 24; // px sway amplitude
      const rotateStart = Math.random() * 360;
      const isEmoji = Math.random() > 0.5;
      const content = isEmoji
        ? EMOJI[Math.floor(Math.random() * EMOJI.length)]
        : null;
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const size = isEmoji ? 18 + Math.random() * 14 : 8 + Math.random() * 6;
      return { i, left, delay, drift, rotateStart, isEmoji, content, color, size };
    });
  }, [pieces]);

  return (
    <div className="fixed inset-0 z-[300] pointer-events-none overflow-hidden">
      {particles.map((p) =>
        p.isEmoji ? (
          <span
            key={p.i}
            className="confetti-piece"
            style={{
              left: `${p.left}%`,
              fontSize: p.size,
              animationDelay: `${p.delay}s`,
              transform: `rotate(${p.rotateStart}deg)`,
            }}
          >
            {p.content}
          </span>
        ) : (
          <span
            key={p.i}
            className="confetti-piece"
            style={{
              left: `${p.left}%`,
              width: p.size,
              height: p.size * 0.45,
              backgroundColor: p.color,
              borderRadius: 2,
              animationDelay: `${p.delay}s`,
              transform: `rotate(${p.rotateStart}deg)`,
            }}
          />
        ),
      )}
    </div>
  );
}
