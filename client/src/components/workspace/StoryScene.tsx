import { rjSound } from "@/lib/youngestSound";
import { useEffect, useRef, useState } from "react";

/**
 * StoryScene — a LAYERED, device-robust story background for the youngest tier
 * (ScratchJr-style). The whole point: a scene is composed from many layers
 * (sky → celestial → parallax clouds → far/near hills → textured ground → props
 * → hero Robo), each ANCHORED and sized by % / vmin, so it fills any aspect
 * ratio and NOTHING crops or breaks across devices — unlike a single flat
 * background raster (which cropped on tablets, the whole prior pain).
 *
 * Coded/CSS layers are also the only rich visual I can build + verify blind:
 * device-robustness is measurable; PNG "hero" art can slot into the `hero`
 * layer later (a review pass). Every layer is `rj-amb` so reduced-motion gets
 * the calm still scene.
 *
 * A `theme` selects the palette per page (morning / meadow / hill / dusk / party)
 * so the 5 story pages read as different places from one renderer.
 */

export type SceneTheme = "morning" | "meadow" | "hill" | "dusk" | "party";

const THEMES: Record<SceneTheme, { sky: string; hillFar: string; hillNear: string; ground: string; groundHi: string; twoSuns?: boolean; stars?: boolean }> = {
  morning: { sky: "linear-gradient(180deg,#8fd0ff 0%,#bfe8ff 55%,#e9f7ff 100%)", hillFar: "#a7dc6b", hillNear: "#7cc255", ground: "#6fb63a", groundHi: "#8ece4e", twoSuns: true },
  meadow: { sky: "linear-gradient(180deg,#7fc9ff 0%,#c8ecff 60%,#eafaff 100%)", hillFar: "#9ed665", hillNear: "#79c052", ground: "#6cb437", groundHi: "#8bcb4c" },
  hill: { sky: "linear-gradient(180deg,#6bbcff 0%,#bfe6ff 55%,#e6f6ff 100%)", hillFar: "#8fce5a", hillNear: "#6eb84a", ground: "#5faa34", groundHi: "#7fc247" },
  dusk: { sky: "linear-gradient(180deg,#5b7fd6 0%,#a99fe0 45%,#ffd39a 78%,#ffe6b8 100%)", hillFar: "#7a9e57", hillNear: "#5f8646", ground: "#516f3a", groundHi: "#6b8f4c", stars: true },
  party: { sky: "linear-gradient(180deg,#8a5cff 0%,#c07dff 40%,#ffb3e6 72%,#ffe0f2 100%)", hillFar: "#9ed665", hillNear: "#79c052", ground: "#6cb437", groundHi: "#8bcb4c", stars: true },
};

/** A hill: a wide, flat-bottomed ellipse anchored below the horizon; extends
 *  past both edges (negative insets) so it never shows a gap on wide screens. */
function Hill({ color, bottom, height, opacity = 1 }: { color: string; bottom: string; height: string; opacity?: number }) {
  return <div className="rj-amb" aria-hidden style={{ position: "absolute", left: "-8%", right: "-8%", bottom, height, background: color, opacity, borderRadius: "50% 50% 0 0 / 100% 100% 0 0" }} />;
}
function Cloud({ top, left, w, dur, delay = 0, op = 0.95 }: { top: string; left: string; w: number; dur: number; delay?: number; op?: number }) {
  return (
    <div className="rj-amb" aria-hidden style={{ position: "absolute", top, left, width: `${w}vmin`, height: `${w * 0.34}vmin`, background: "#fff", borderRadius: 999, opacity: op, boxShadow: `${w * 0.28}vmin ${w * 0.06}vmin 0 -${w * 0.04}vmin #fff, -${w * 0.26}vmin ${w * 0.05}vmin 0 -${w * 0.03}vmin #fff`, animation: `rj-cloud-drift ${dur}s ease-in-out ${delay}s infinite alternate` }} />
  );
}
function Prop({ left, bottom, size, children, sway, delay = 0 }: { left: string; bottom: string; size: number; children: React.ReactNode; sway?: boolean; delay?: number }) {
  return <span className={sway ? "rj-amb" : undefined} aria-hidden style={{ position: "absolute", left, bottom, fontSize: `${size}vmin`, transformOrigin: "bottom center", filter: "drop-shadow(0 0.5vmin 0.6vmin rgba(0,0,0,0.16))", animation: sway ? `rj-sway ${5 + delay}s ease-in-out infinite` : undefined }}>{children}</span>;
}

export function StoryScene({ theme = "morning", heroSrc, onTapHero }: { theme?: SceneTheme; heroSrc?: string; onTapHero?: () => void }) {
  const t = THEMES[theme] ?? THEMES.morning;
  // Robo idle breathing; taps play a happy chirp (ScratchJr: tap the character).
  const [hop, setHop] = useState(false);
  const hopT = useRef<number | undefined>(undefined);
  useEffect(() => () => { if (hopT.current) window.clearTimeout(hopT.current); }, []);
  const tapHero = () => { rjSound.tap(0); setHop(true); if (hopT.current) window.clearTimeout(hopT.current); hopT.current = window.setTimeout(() => setHop(false), 500); onTapHero?.(); };

  return (
    <div className="absolute inset-0 overflow-hidden select-none" aria-hidden style={{ background: t.sky }}>
      {/* ── celestial (top safe zone: can drift but never occludes the hero) ── */}
      {t.stars && Array.from({ length: 22 }).map((_, i) => (
        <span key={i} className="rj-amb" style={{ position: "absolute", top: `${(i * 37) % 42}%`, left: `${(i * 53) % 96}%`, fontSize: `${1.4 + (i % 3) * 0.5}vmin`, opacity: 0.85, animation: `rj-breathe ${3 + (i % 4)}s ease-in-out ${i * 0.2}s infinite` }}>✦</span>
      ))}
      <div className="rj-amb" style={{ position: "absolute", top: "6%", right: "6%", width: "16vmin", height: "16vmin", borderRadius: "50%", background: "radial-gradient(circle at 42% 40%, #FFF3B0, #FFC93C)", boxShadow: "0 0 8vmin 2vmin rgba(255,201,60,0.4)", animation: "rj-breathe 6s ease-in-out infinite" }} />
      {t.twoSuns && <div className="rj-amb" style={{ position: "absolute", top: "13%", right: "20%", width: "9vmin", height: "9vmin", borderRadius: "50%", background: "radial-gradient(circle at 42% 40%, #FFE0A6, #FF9E5C)", boxShadow: "0 0 4vmin 1vmin rgba(255,150,80,0.35)", animation: "rj-breathe 5s ease-in-out infinite" }} />}

      {/* ── parallax clouds (three depths) ── */}
      <Cloud top="14%" left="8%" w={16} dur={44} op={0.95} />
      <Cloud top="26%" left="60%" w={12} dur={34} delay={2} op={0.85} />
      <Cloud top="9%" left="40%" w={9} dur={54} delay={1} op={0.75} />

      {/* ── hills: layered depth, extend past edges so no gaps on any width ── */}
      <Hill color={t.hillFar} bottom="30%" height="26vmin" opacity={0.55} />
      <Hill color={t.hillNear} bottom="26%" height="30vmin" opacity={0.8} />

      {/* ── ground: anchored to the bottom, tall enough to never leave a gap ── */}
      <div aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "34%", background: t.ground }} />
      <div aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: "32%", height: "3vmin", background: t.groundHi, borderRadius: "50%", filter: "blur(0.4vmin)", opacity: 0.7 }} />

      {/* ── props scattered along the ground (by %, so they anchor per device) ── */}
      <Prop left="5%" bottom="26%" size={11} sway>🌳</Prop>
      <Prop left="88%" bottom="25%" size={12} sway delay={1}>🌳</Prop>
      <Prop left="16%" bottom="18%" size={5.5}>🌷</Prop>
      <Prop left="78%" bottom="16%" size={5}>🍄</Prop>
      <Prop left="30%" bottom="14%" size={4.5}>🌼</Prop>
      <Prop left="63%" bottom="19%" size={4.5}>🌷</Prop>

      {/* ── HERO: Robo, in a central-low safe zone; tappable (ScratchJr feel). A
       *  PNG hero can slot here later; the sprite/emoji is the placeholder. ── */}
      <button
        onClick={tapHero}
        aria-label="Robo"
        className="press-bounce"
        style={{ position: "absolute", left: "50%", bottom: "24%", transform: "translateX(-50%)", background: "none", border: "none", cursor: "pointer", pointerEvents: "auto", filter: "drop-shadow(0 1vmin 1vmin rgba(0,0,0,0.28))", animation: hop ? "rj-hero-hop .5s ease" : "rj-breathe 3s ease-in-out infinite" }}
      >
        {heroSrc
          ? <img src={heroSrc} alt="" draggable={false} style={{ width: "18vmin", height: "18vmin", objectFit: "contain", imageRendering: "pixelated" }} />
          : <span style={{ fontSize: "16vmin" }}>🤖</span>}
        {/* soft contact shadow on the ground */}
        <span aria-hidden style={{ position: "absolute", left: "50%", bottom: "-2vmin", transform: "translateX(-50%)", width: "12vmin", height: "2.6vmin", background: "rgba(0,0,0,0.18)", borderRadius: "50%", filter: "blur(0.5vmin)" }} />
      </button>

      <style>{"@keyframes rj-hero-hop{0%{transform:translateX(-50%) translateY(0)}40%{transform:translateX(-50%) translateY(-6vmin)}100%{transform:translateX(-50%) translateY(0)}}"}</style>
    </div>
  );
}
