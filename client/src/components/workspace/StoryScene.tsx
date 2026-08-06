import { useEffect, useState } from "react";

/**
 * StoryScene — the youngest tier's full-bleed story BACKDROP (used by StoryStage,
 * which draws the walking Robo + goal on top).
 *   • A GENERATED painterly background per page (`bg`), drawn object-cover with a
 *     matching sky/ground COLOR BLEED at the edges — so the rich art fills any
 *     aspect ratio and the crop only eats forgiving sky/grass: rich AND
 *     device-robust.
 *   • Missing / load-failed art degrades gracefully to coded sky/hill/tree layers,
 *     so a dropped asset never reveals a blank or the play view behind it.
 */

export type SceneTheme = "morning" | "meadow" | "hill" | "dusk" | "party";

// palette per page — used for the coded fallback AND the edge color-bleed that
// blends the generated art into any screen shape.
const THEMES: Record<SceneTheme, { skyTop: string; skyMid: string; ground: string; hillFar: string; hillNear: string; twoSuns?: boolean; stars?: boolean }> = {
  morning: { skyTop: "#8fd0ff", skyMid: "#bfe8ff", ground: "#6fb63a", hillFar: "#a7dc6b", hillNear: "#7cc255", twoSuns: true },
  meadow: { skyTop: "#7fc9ff", skyMid: "#c8ecff", ground: "#6cb437", hillFar: "#9ed665", hillNear: "#79c052" },
  hill: { skyTop: "#6bbcff", skyMid: "#bfe6ff", ground: "#5faa34", hillFar: "#8fce5a", hillNear: "#6eb84a" },
  dusk: { skyTop: "#5b7fd6", skyMid: "#d9a9c0", ground: "#516f3a", hillFar: "#7a9e57", hillNear: "#5f8646", stars: true },
  party: { skyTop: "#8a5cff", skyMid: "#ffb3e6", ground: "#6cb437", hillFar: "#9ed665", hillNear: "#79c052", stars: true },
};

function Hill({ color, bottom, height, opacity = 1 }: { color: string; bottom: string; height: string; opacity?: number }) {
  return <div className="rj-amb" aria-hidden style={{ position: "absolute", left: "-8%", right: "-8%", bottom, height, background: color, opacity, borderRadius: "50% 50% 0 0 / 100% 100% 0 0" }} />;
}
function Cloud({ top, left, w, dur, delay = 0, op = 0.95 }: { top: string; left: string; w: number; dur: number; delay?: number; op?: number }) {
  return <div className="rj-amb" aria-hidden style={{ position: "absolute", top, left, width: `${w}vmin`, height: `${w * 0.34}vmin`, background: "#fff", borderRadius: 999, opacity: op, boxShadow: `${w * 0.28}vmin ${w * 0.06}vmin 0 -${w * 0.04}vmin #fff, -${w * 0.26}vmin ${w * 0.05}vmin 0 -${w * 0.03}vmin #fff`, animation: `rj-cloud-drift ${dur}s ease-in-out ${delay}s infinite alternate` }} />;
}

export function StoryScene({ theme = "morning", bg }: { theme?: SceneTheme; bg?: string }) {
  const t = THEMES[theme] ?? THEMES.morning;
  const [broken, setBroken] = useState(false);
  useEffect(() => { setBroken(false); }, [bg]);
  const showArt = !!bg && !broken;

  return (
    <div className="absolute inset-0 overflow-hidden select-none" aria-hidden style={{ background: `linear-gradient(180deg, ${t.skyTop} 0%, ${t.skyMid} 55%, ${t.ground} 100%)` }}>
      {/* GENERATED background — object-cover fills any screen; sky/ground bleed
       *  strips blend the crop edges so no hard seam shows on any device. */}
      {showArt && (
        <>
          <img src={bg} alt="" draggable={false} onError={() => setBroken(true)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 62%" }} />
          <div aria-hidden style={{ position: "absolute", top: 0, left: 0, right: 0, height: "12%", background: `linear-gradient(180deg, ${t.skyTop}, transparent)` }} />
          <div aria-hidden style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "16%", background: `linear-gradient(0deg, ${t.ground}, transparent)` }} />
        </>
      )}

      {/* Coded fallback layers (only when the generated art isn't there) */}
      {!showArt && (
        <>
          {t.stars && Array.from({ length: 20 }).map((_, i) => <span key={i} className="rj-amb" style={{ position: "absolute", top: `${(i * 37) % 42}%`, left: `${(i * 53) % 96}%`, fontSize: `${1.4 + (i % 3) * 0.5}vmin`, opacity: 0.85, animation: `rj-breathe ${3 + (i % 4)}s ease-in-out ${i * 0.2}s infinite` }}>✦</span>)}
          <div className="rj-amb" style={{ position: "absolute", top: "6%", right: "6%", width: "16vmin", height: "16vmin", borderRadius: "50%", background: "radial-gradient(circle at 42% 40%, #FFF3B0, #FFC93C)", boxShadow: "0 0 8vmin 2vmin rgba(255,201,60,0.4)", animation: "rj-breathe 6s ease-in-out infinite" }} />
          {t.twoSuns && <div className="rj-amb" style={{ position: "absolute", top: "13%", right: "20%", width: "9vmin", height: "9vmin", borderRadius: "50%", background: "radial-gradient(circle at 42% 40%, #FFE0A6, #FF9E5C)", animation: "rj-breathe 5s ease-in-out infinite" }} />}
          <Cloud top="14%" left="8%" w={16} dur={44} /><Cloud top="26%" left="60%" w={12} dur={34} delay={2} op={0.85} /><Cloud top="9%" left="40%" w={9} dur={54} delay={1} op={0.75} />
          <Hill color={t.hillFar} bottom="30%" height="26vmin" opacity={0.55} /><Hill color={t.hillNear} bottom="26%" height="30vmin" opacity={0.8} />
          <div aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "34%", background: t.ground }} />
          <span className="rj-amb" style={{ position: "absolute", left: "5%", bottom: "26%", fontSize: "11vmin", transformOrigin: "bottom center", animation: "rj-sway 5.5s ease-in-out infinite" }}>🌳</span>
          <span className="rj-amb" style={{ position: "absolute", left: "88%", bottom: "25%", fontSize: "12vmin", transformOrigin: "bottom center", animation: "rj-sway 6.2s ease-in-out infinite" }}>🌳</span>
          <span style={{ position: "absolute", left: "16%", bottom: "18%", fontSize: "5vmin" }}>🌷</span><span style={{ position: "absolute", left: "78%", bottom: "16%", fontSize: "5vmin" }}>🍄</span>
        </>
      )}
    </div>
  );
}
