// ── LabBackdrop v4: generated art scene + live CSS accents ──────────────────
// The scene is a fal-generated illustration in the house 3D-cozy style
// (/lab-scene.webp, 84 KB — vs the old 1.4 MB video): ClassLab's lab after
// hours. Tiny the mouse in reading glasses on her book, a small robot friend
// with a glowing belly-screen, a toy rocket PARKED on a stool (window lit,
// idle steam), a shelf of glowing potions, a bubbling flask, a stack of
// coding blocks — and a vast, calm indigo sky composed to stay empty where
// the UI sits. Bottom-pinned full-width like the original video.
// The "animated backdrop" life comes from CSS on top: tiled stars, a few
// twinklers, one rare comet, and the neon bench line breathing. All
// transform/opacity, all stopped under prefers-reduced-motion.
// Decorative: aria-hidden, pointer-events-none.

const TWINKLES: { top: string; left: string; delay: string; size: number }[] = [
  { top: "10%", left: "16%", delay: "0s",   size: 3 },
  { top: "20%", left: "70%", delay: "1.1s", size: 2 },
  { top: "7%",  left: "52%", delay: "2.3s", size: 2 },
  { top: "28%", left: "36%", delay: "0.6s", size: 3 },
  { top: "14%", left: "88%", delay: "1.8s", size: 2 },
  { top: "33%", left: "58%", delay: "3.6s", size: 3 },
  { top: "24%", left: "8%",  delay: "4.2s", size: 2 },
  { top: "5%",  left: "31%", delay: "5s",   size: 2 },
];

export function LabBackdrop() {
  return (
    <div aria-hidden className="lab-backdrop absolute inset-0 overflow-hidden pointer-events-none">
      {/* sky fill above the artwork (matches the image's top tones) */}
      <div className="absolute inset-0"
        style={{ background: "linear-gradient(180deg, #0a0a14 0%, #0d0d1a 55%, #11111b 100%)" }} />

      {/* live sky: tiled stars + twinklers + one rare comet */}
      <div className="lab-stars-a absolute inset-0" />
      <div className="lab-stars-b absolute inset-0" />
      {TWINKLES.map((t, i) => (
        <span key={i} className="lab-twinkle absolute rounded-full"
          style={{ top: t.top, left: t.left, width: t.size, height: t.size, animationDelay: t.delay }} />
      ))}
      <span className="lab-comet absolute" />

      {/* THE SCENE — bottom-pinned full width, exactly like the old video */}
      <div className="absolute inset-x-0 bottom-0">
        <img src="/lab-scene.webp" alt="" className="block w-full h-auto" />
        {/* blend the artwork's top edge into the CSS sky (kills the seam) */}
        <div className="absolute inset-x-0 top-0 h-28"
          style={{ background: "linear-gradient(180deg, #0a0a14 0%, rgba(10,10,20,0.6) 45%, transparent 100%)" }} />
      </div>

      {/* the neon bench line breathes */}
      <div className="lab-pulse absolute inset-x-0 bottom-0 h-16" style={{
        background: "radial-gradient(60% 100% at 50% 100%, rgba(245,194,231,0.22), transparent 70%)",
      }} />
    </div>
  );
}
