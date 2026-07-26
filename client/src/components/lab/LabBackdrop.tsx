// ── LabBackdrop: lightweight CSS-only lab-night scene ───────────────────────
// Replaces the 1.5 MB home-backdrop.mp4 on the Phase-2 lab pages. Same
// identity (deep space night over a glowing lab bench) with a fraction of the
// noise and near-zero cost: a gradient sky, two tiled star layers, a handful
// of twinklers, one rare comet, and a soft neon bench glow with three slow
// bubble glows. Everything animates on transform/opacity only, and every
// animation stops under prefers-reduced-motion (see .lab-backdrop styles in
// index.css). Decorative: aria-hidden, pointer-events-none.

const TWINKLES: { top: string; left: string; delay: string; size: number }[] = [
  { top: "12%", left: "18%", delay: "0s",    size: 3 },
  { top: "22%", left: "72%", delay: "1.1s",  size: 2 },
  { top: "8%",  left: "55%", delay: "2.3s",  size: 2 },
  { top: "31%", left: "38%", delay: "0.6s",  size: 3 },
  { top: "18%", left: "88%", delay: "1.8s",  size: 2 },
  { top: "42%", left: "9%",  delay: "2.9s",  size: 2 },
  { top: "38%", left: "63%", delay: "3.6s",  size: 3 },
  { top: "27%", left: "47%", delay: "4.2s",  size: 2 },
];

const BUBBLES: { left: string; size: number; delay: string; dur: string; color: string }[] = [
  { left: "8%",  size: 52, delay: "0s",  dur: "22s", color: "rgba(245,194,231,0.10)" },
  { left: "16%", size: 34, delay: "7s",  dur: "26s", color: "rgba(203,166,247,0.10)" },
  { left: "86%", size: 44, delay: "3s",  dur: "24s", color: "rgba(137,180,250,0.08)" },
];

export function LabBackdrop() {
  return (
    <div aria-hidden className="lab-backdrop absolute inset-0 overflow-hidden pointer-events-none">
      {/* sky */}
      <div className="absolute inset-0"
        style={{ background: "linear-gradient(180deg, #0a0a14 0%, #11111b 42%, #181825 76%, #1e1e2e 100%)" }} />

      {/* faint nebulae — two soft radial washes, no animation */}
      <div className="absolute" style={{
        top: "-12%", right: "-8%", width: "55vw", height: "55vw",
        background: "radial-gradient(circle, rgba(203,166,247,0.09), transparent 62%)",
      }} />
      <div className="absolute" style={{
        top: "28%", left: "-14%", width: "48vw", height: "48vw",
        background: "radial-gradient(circle, rgba(137,180,250,0.07), transparent 60%)",
      }} />

      {/* stars: two tiled layers (dense faint + sparse bright), static */}
      <div className="lab-stars-a absolute inset-0" />
      <div className="lab-stars-b absolute inset-0" />

      {/* a few twinklers */}
      {TWINKLES.map((t, i) => (
        <span key={i} className="lab-twinkle absolute rounded-full"
          style={{ top: t.top, left: t.left, width: t.size, height: t.size, animationDelay: t.delay }} />
      ))}

      {/* one rare comet */}
      <span className="lab-comet absolute" />

      {/* bench glow: the neon-shelf feeling, abstracted to a soft band */}
      <div className="absolute inset-x-0 bottom-0 h-[26vh]" style={{
        background:
          "radial-gradient(70% 120% at 50% 118%, rgba(203,166,247,0.16), transparent 70%)," +
          "linear-gradient(180deg, transparent, rgba(245,194,231,0.05) 55%, rgba(203,166,247,0.09))",
      }} />
      {/* bench line — a whisper of a horizon so content still sits "on" something */}
      <div className="absolute inset-x-0 bottom-[7vh] h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(203,166,247,0.25), rgba(245,194,231,0.2), transparent)" }} />

      {/* three slow-rising bubble glows (echo of the beakers, no objects) */}
      {BUBBLES.map((b, i) => (
        <span key={i} className="lab-bubble absolute rounded-full"
          style={{ left: b.left, bottom: "-8vh", width: b.size, height: b.size, background: b.color, animationDelay: b.delay, animationDuration: b.dur }} />
      ))}
    </div>
  );
}
