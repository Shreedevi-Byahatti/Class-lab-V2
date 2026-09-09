import React from "react";
import { BeatCaptionContext } from "./tinyScenes";

/**
 * AI Studio · Module 7 "The Hatch" — beat scenes for blip-l1-hatch.
 *
 * Same house style as the Tiny scenes (clean emoji + CSS in a 4:3 cabinet, no
 * asset files, no pixel art): each renders BIG on a teach beat and takes its
 * caption from the lesson JSON. The one thing drawn rather than borrowed is
 * the Blip itself — it is the module's character and has to match the training
 * bench and the rail exactly, or the child meets three different robots.
 */

const Frame: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = "#f3f0fb" }) => (
  <div
    style={{
      width: "100%", maxWidth: 360, aspectRatio: "4 / 3", margin: "0 auto",
      borderRadius: 22, background: bg, position: "relative", overflow: "hidden",
      display: "grid", placeItems: "center", boxShadow: "0 12px 30px rgba(74,67,112,.16)",
    }}
  >
    {children}
  </div>
);

function renderCap(text: string): React.ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((seg, i) =>
    seg.startsWith("**") && seg.endsWith("**")
      ? <b key={i} style={{ color: "#8839ef" }}>{seg.slice(2, -2)}</b>
      : <React.Fragment key={i}>{seg}</React.Fragment>,
  );
}

const Cap: React.FC<{ children?: React.ReactNode; color?: string }> = ({ children, color = "#4a4370" }) => {
  const beatCap = React.useContext(BeatCaptionContext);
  const useCap = beatCap != null && beatCap.trim().length > 0;
  return (
    <div style={{ position: "absolute", bottom: 14, left: 0, right: 0, padding: "0 16px", textAlign: "center", fontSize: 13, fontWeight: 800, color, lineHeight: 1.3 }}>
      {useCap ? renderCap(beatCap) : children}
    </div>
  );
};

/** THE character. `eyes`: "dark" (never trained) · "lit" (awake) · "happy". */
export const BlipHead: React.FC<{ size?: number; eyes?: "dark" | "lit" | "happy"; glyph?: string; tilt?: number }> = ({
  size = 96, eyes = "dark", glyph, tilt = 0,
}) => {
  const lit = eyes !== "dark";
  const happy = eyes === "happy";
  const w = size, h = size * 0.74, eye = size * 0.30;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `rotate(${tilt}deg)` }}>
      <div style={{ width: size * 0.05, height: size * 0.12, background: "#b9aede", borderRadius: 3 }} />
      <div style={{ width: size * 0.12, height: size * 0.12, background: "#8839ef", borderRadius: 999, marginTop: -size * 0.03, boxShadow: lit ? "0 0 10px rgba(136,57,239,0.6)" : "none" }} />
      <div style={{
        width: w, height: h, borderRadius: size * 0.19,
        background: "linear-gradient(180deg,#7d74a8,#5c5482)", border: `${Math.max(2, size * 0.028)}px solid #4a4370`,
        display: "flex", alignItems: "center", justifyContent: "center", gap: size * 0.09, marginTop: 2,
        boxShadow: "0 8px 20px -8px rgba(74,67,112,0.6)",
      }}>
        {[0, 1].map((i) => (
          <div key={i} aria-hidden style={{
            width: eye, height: eye, borderRadius: 999,
            background: happy ? "#fff6d8" : lit ? "#fffdf2" : "#2d2a45",
            border: `${Math.max(2, size * 0.028)}px solid ${happy ? "#e8b93a" : "#38324f"}`,
            display: "grid", placeItems: "center", fontSize: eye * 0.62, color: "#38324f",
            boxShadow: happy ? "0 0 18px rgba(232,185,58,0.85)" : lit ? "0 0 12px rgba(255,235,170,0.75)" : "inset 0 2px 6px rgba(0,0,0,0.5)",
          }}>{happy ? "^" : glyph ?? ""}</div>
        ))}
      </div>
      <div style={{ width: size * 0.3, height: size * 0.06, background: "#4a4370", borderRadius: 4, marginTop: 3 }} />
    </div>
  );
};

/** A little drawn card (the thing everything in this module is made of). */
const Card: React.FC<{ glyph: string; tilt?: number; ring?: string; size?: number }> = ({ glyph, tilt = 0, ring = "#e6e0f4", size = 46 }) => (
  <div style={{
    width: size, height: size, borderRadius: 9, background: "#fff", border: `2px solid ${ring}`,
    display: "grid", placeItems: "center", fontSize: size * 0.5, transform: `rotate(${tilt}deg)`,
    boxShadow: "0 3px 8px -3px rgba(74,67,112,.4)",
  }}>{glyph}</div>
);

/* ── 1 · the crate behind the school ───────────────────────────────────── */
const BlipCrate = () => (
  <Frame bg="#e9e3f7">
    <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
      <div style={{ fontSize: 92, filter: "drop-shadow(0 8px 14px rgba(74,67,112,.35))" }}>📦</div>
      {/* the seam of light — something inside is awake enough to glow */}
      <div style={{ position: "absolute", top: "38%", width: 96, height: 5, borderRadius: 4, background: "linear-gradient(90deg,transparent,#ffe9a8,transparent)", animation: "blip-seam 2.4s ease-in-out infinite" }} />
      <div style={{ position: "absolute", top: -14, right: -34, fontSize: 30, transform: "rotate(9deg)" }}>📖</div>
    </div>
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "26%", background: "#ddd4f0" }} />
    <Cap>A crate washed up behind the school.</Cap>
    <style>{"@keyframes blip-seam{0%,100%{opacity:.35}50%{opacity:1}}"}</style>
  </Frame>
);

/* ── 2 · it is yours, and it is blank ──────────────────────────────────── */
const BlipWake = () => (
  <Frame bg="#efe9fb">
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <BlipHead size={104} eyes="dark" />
      <div style={{ background: "#fff", border: "2px dashed #c9bfe4", borderRadius: 10, padding: "5px 20px", fontSize: 13, fontWeight: 800, color: "#9b93b5" }}>
        name: ______
      </div>
    </div>
    <Cap>It knows nothing yet. Name it.</Cap>
  </Frame>
);

/* ── 3 · the Hatch Manual, page one ────────────────────────────────────── */
const BlipManual = () => (
  <Frame bg="#fdf6e6">
    <div style={{
      width: 232, padding: "16px 14px", background: "#fffdf6", border: "2px solid #e6d6ae",
      borderRadius: 10, boxShadow: "0 10px 22px -10px rgba(120,90,30,.45)", transform: "rotate(-1.5deg)", textAlign: "center",
    }}>
      <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".14em", color: "#b08b3a" }}>THE HATCH MANUAL · 1</div>
      <div style={{ marginTop: 8, fontSize: 15, fontWeight: 900, color: "#5a4514", lineHeight: 1.35 }}>
        FEED IT EXAMPLES.<br />IT EATS NOTHING ELSE.
      </div>
      <div style={{ marginTop: 8, fontSize: 20 }}>🍽️</div>
    </div>
    <Cap color="#8a6a2f">Page one is the only rule.</Cap>
  </Frame>
);

/* ── 4 · teach Blorp with cards, no words ──────────────────────────────── */
const BlipBlorp = () => (
  <Frame bg="#e7f3ec">
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ fontSize: 42 }}>🧒</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", gap: 5 }}><Card glyph="⭐" size={34} tilt={-4} /><Card glyph="⭐" size={34} tilt={3} /></div>
        <div style={{ display: "flex", gap: 5 }}><Card glyph="💛" size={34} tilt={2} /><Card glyph="💛" size={34} tilt={-3} /></div>
      </div>
      <div style={{ fontSize: 42 }}>👽</div>
    </div>
    <div style={{ position: "absolute", top: 18, background: "#fff", borderRadius: 999, padding: "3px 12px", fontSize: 12, fontWeight: 800, color: "#c02626", border: "1.5px solid #f3c9c9" }}>
      🚫 no words
    </div>
    <Cap color="#2f6b4a">Show the cards. Never say the rule.</Cap>
  </Frame>
);

/* ── 5 · a program has a rule slot, a Blip does not ────────────────────── */
const BlipNoSlot = () => (
  <Frame bg="#f1eefb">
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 96, padding: "10px 8px", background: "#fff", border: "2px solid #cfd6e6", borderRadius: 12, fontSize: 10.5, fontWeight: 800, color: "#5b6478", lineHeight: 1.5, textAlign: "left" }}>
          <div>if star →</div><div style={{ paddingLeft: 8 }}>put left</div><div>else →</div><div style={{ paddingLeft: 8 }}>put right</div>
        </div>
        <div style={{ marginTop: 6, fontSize: 11, fontWeight: 800, color: "#8a93a8" }}>a program</div>
      </div>
      <div style={{ fontSize: 20, color: "#b9aede", fontWeight: 900 }}>vs</div>
      <div style={{ textAlign: "center" }}>
        <BlipHead size={82} eyes="dark" />
        <div style={{ marginTop: 6, fontSize: 11, fontWeight: 800, color: "#8839ef" }}>no rule slot</div>
      </div>
    </div>
    <Cap>Nowhere to type a rule. Only show it.</Cap>
  </Frame>
);

/* ── 6 · the junk card hiding in a bucket ──────────────────────────────── */
const BlipJunk = () => (
  <Frame bg="#fdf1ee">
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{ fontSize: 12, fontWeight: 900, color: "#8a6a2f" }}>⭐ Stars bucket</div>
      <div style={{ display: "flex", gap: 6, background: "#fff", padding: 8, borderRadius: 12, border: "2px solid #f0dcc9" }}>
        <Card glyph="⭐" size={38} />
        <Card glyph="⭐" size={38} />
        <Card glyph="💛" size={38} ring="#ef4444" />
        <Card glyph="⭐" size={38} />
      </div>
      <div style={{ fontSize: 26, marginTop: 2 }}>🔍</div>
    </div>
    <Cap color="#b45309">One card does not belong here.</Cap>
  </Frame>
);

/* ── 7 · feed → train → test, the loop the module runs on ──────────────── */
const BlipLoop = () => (
  <Frame bg="#eef7f0">
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      {[
        { icon: "🎴", label: "feed" },
        { icon: "⚡", label: "train" },
        { icon: "🧪", label: "test" },
      ].map((s, i) => (
        <React.Fragment key={s.label}>
          {i > 0 && <div style={{ fontSize: 18, color: "#9fc7ac", fontWeight: 900 }}>→</div>}
          <div style={{ textAlign: "center" }}>
            <div style={{ width: 58, height: 58, borderRadius: 16, background: "#fff", border: "2px solid #cfe6d6", display: "grid", placeItems: "center", fontSize: 26 }}>{s.icon}</div>
            <div style={{ marginTop: 5, fontSize: 11.5, fontWeight: 800, color: "#2f6b4a" }}>{s.label}</div>
          </div>
        </React.Fragment>
      ))}
    </div>
    <div style={{ position: "absolute", top: 20, fontSize: 12, fontWeight: 800, color: "#7aa98c" }}>↻ again and again</div>
    <Cap color="#2f6b4a">Feed, train, test. That is training.</Cap>
  </Frame>
);

/* ── 8 · the Eye lights: one of four sockets ───────────────────────────── */
const BlipEye = () => (
  <Frame bg="#efe9fb">
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <BlipHead size={104} eyes="happy" />
      <div style={{ display: "flex", gap: 9, alignItems: "center" }}>
        {["👁️", "", "", ""].map((g, i) => (
          <div key={i} style={{
            width: 34, height: 34, borderRadius: 999,
            background: i === 0 ? "#fff3cf" : "#ddd4f0",
            border: `2px solid ${i === 0 ? "#e8b93a" : "#cbc0e6"}`,
            display: "grid", placeItems: "center", fontSize: 15,
            boxShadow: i === 0 ? "0 0 16px rgba(232,185,58,.8)" : "none",
            animation: i === 0 ? "blip-socket 1.8s ease-in-out infinite" : undefined,
          }}>{g}</div>
        ))}
      </div>
      <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: ".14em", color: "#9b93b5" }}>THE EYE · LIT</div>
    </div>
    <Cap>One socket lit today: the Eye.</Cap>
    <style>{"@keyframes blip-socket{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}"}</style>
  </Frame>
);

/* ── 9 · three crates coming (the next lesson) ─────────────────────────── */
const BlipNextCrates = () => (
  <Frame bg="#e9e3f7">
    <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
      {["🚀", "🤖", "🍩"].map((g, i) => (
        <div key={g} style={{ textAlign: "center", animation: `blip-hop 2.2s ease-in-out ${i * 0.25}s infinite` }}>
          <div style={{ fontSize: 26 }}>{g}</div>
          <div style={{ fontSize: 48, marginTop: -6 }}>📦</div>
        </div>
      ))}
    </div>
    <Cap>Tomorrow: three whole crates arrive.</Cap>
    <style>{"@keyframes blip-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}"}</style>
  </Frame>
);

export const BLIP_SCENES: Record<string, React.ComponentType> = {
  "blip-crate": BlipCrate,
  "blip-wake": BlipWake,
  "blip-manual": BlipManual,
  "blip-blorp": BlipBlorp,
  "blip-no-slot": BlipNoSlot,
  "blip-junk": BlipJunk,
  "blip-loop": BlipLoop,
  "blip-eye": BlipEye,
  "blip-next-crates": BlipNextCrates,
};
