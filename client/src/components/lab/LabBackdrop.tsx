// ── LabBackdrop v5: generated ANIMATED lab scene (video loop + CSS sky) ─────
// The scene is generated in the house 3D-cozy style and then brought to life
// as a true ambient loop:
//   still:  nano-banana-pro, art-directed for UI (vast empty indigo sky where
//           content sits; toy-scale charm pushed to the wings: Tiny reading
//           in her glasses far-left by the potion shelf + bubbling flask;
//           Robo beside the PARKED rocket far-right; Blockly stack center)
//   motion: kling v2.5-turbo image-to-video with tail_image = start image,
//           so the 5s clip ends on its first frame — a seamless loop of
//           micro-motion only (bubbles, steam, glow pulses, blinks, shimmer).
// /lab-scene.mp4 (~a few MB less than the old backdrop pipeline's cost) with
// /lab-scene.webp (47 KB) as poster — which is also the reduced-motion and
// data-saver fallback. CSS adds live stars/twinkles/comet in the sky above
// the artwork. Decorative: aria-hidden, pointer-events-none.

/** Decorative backdrop: honor reduced motion by never starting the video. */
const REDUCED_MOTION =
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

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
      {/* sky fill above the artwork (matches the scene's top tones) */}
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

      {/* THE SCENE — seamless ambient loop, bottom-pinned full width (the
          original video's placement); poster = still art = reduced-motion
          fallback. */}
      <div className="absolute inset-x-0 bottom-0">
        <video
          autoPlay={!REDUCED_MOTION}
          muted
          loop
          playsInline
          poster="/lab-scene.webp"
          preload="auto"
          className="block w-full h-auto"
          // belt-and-braces: some embedded/webview autoplay policies defer even
          // muted autoplay until nudged; a rejected play() just leaves the poster
          onCanPlay={(e) => { if (!REDUCED_MOTION) e.currentTarget.play().catch(() => {}); }}
        >
          {!REDUCED_MOTION && <source src="/lab-scene.mp4" type="video/mp4" />}
        </video>
        {/* blend the artwork's top edge into the CSS sky (kills the seam) */}
        <div className="absolute inset-x-0 top-0 h-28"
          style={{ background: "linear-gradient(180deg, #0a0a14 0%, rgba(10,10,20,0.6) 45%, transparent 100%)" }} />
      </div>
    </div>
  );
}
