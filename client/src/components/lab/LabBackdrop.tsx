// ── LabBackdrop v6: the video, and nothing else ─────────────────────────────
// Per review: no CSS stars, no twinklers, no comet, no ornaments — the
// generated ambient loop IS the backdrop. The only non-video pieces are
// invisible plumbing: a sky-extension gradient above the artwork (matches
// its top tones so tall viewports don't band) and a top-edge blend (kills
// the seam). /lab-scene.mp4 (71 KB seamless loop) with /lab-scene.webp
// (43 KB) as poster — which is also the reduced-motion fallback.
// Decorative: aria-hidden, pointer-events-none.

/** Decorative backdrop: honor reduced motion by never starting the video. */
const REDUCED_MOTION =
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function LabBackdrop() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* sky extension above the artwork */}
      <div className="absolute inset-0"
        style={{ background: "linear-gradient(180deg, #0a0a14 0%, #0d0d1a 55%, #11111b 100%)" }} />

      {/* the scene — seamless ambient loop, bottom-pinned full width */}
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
        {/* blend the artwork's top edge into the sky extension */}
        <div className="absolute inset-x-0 top-0 h-28"
          style={{ background: "linear-gradient(180deg, #0a0a14 0%, rgba(10,10,20,0.6) 45%, transparent 100%)" }} />
      </div>
    </div>
  );
}
