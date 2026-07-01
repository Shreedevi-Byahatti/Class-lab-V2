import React from "react";

/**
 * Game Maker — Module 1 beat scenes (clean emoji + CSS, NOT pixel art).
 *
 * Each renders BIG in the LabConcepts center for a teach step's beat. The
 * caption/say text comes from the lesson JSON; this is just the picture.
 * Exported as GAME_MAKER_SCENES and spread into ConceptBeats' SCENES registry.
 * Scene ids are `gm-*` to avoid clashing with the legacy command scenes.
 */

const Frame: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = "#eef2fb" }) => (
  <div
    style={{
      width: "100%", maxWidth: 360, aspectRatio: "4 / 3", margin: "0 auto",
      borderRadius: 22, background: bg, position: "relative", overflow: "hidden",
      display: "grid", placeItems: "center", boxShadow: "0 12px 30px rgba(60,70,120,.14)",
    }}
  >
    {children}
  </div>
);

const Caption: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = "#5b6486" }) => (
  <div style={{ position: "absolute", bottom: 14, fontSize: 13, fontWeight: 800, color }}>{children}</div>
);

// 1 · a dark arcade of empty cabinets, one glowing
const ArcadeDark = () => (
  <Frame bg="#1b1f33">
    <div style={{ display: "flex", gap: 16, fontSize: 46 }}>
      <span style={{ opacity: 0.22 }}>🕹️</span>
      <span style={{ filter: "drop-shadow(0 0 16px #8b5cf6)", animation: "gm-glow 1.8s ease-in-out infinite" }}>🎮</span>
      <span style={{ opacity: 0.22 }}>🕹️</span>
    </div>
    <Caption color="#9aa3c7">YOUR ARCADE</Caption>
    <style>{`@keyframes gm-glow{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`}</style>
  </Frame>
);

// 2 · Pip, frozen and grey, with a ? bubble
const PipFrozen = () => (
  <Frame bg="#dfe6f5">
    <div style={{ fontSize: 64, filter: "grayscale(1)", opacity: 0.6 }}>🤖</div>
    <div style={{ position: "absolute", top: 28, right: 64, fontSize: 30 }}>❓</div>
    <Caption>Pip — frozen</Caption>
  </Frame>
);

// 3 · one block → one move
const CmdBlock = () => (
  <Frame>
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ background: "#5b9bf0", color: "#fff", fontWeight: 800, padding: "10px 16px", borderRadius: 12, boxShadow: "0 3px 0 #3f78d6" }}>⬆️ move</div>
      <div style={{ fontSize: 26, color: "#9aa3c7" }}>→</div>
      <div style={{ fontSize: 48, animation: "gm-hop 1.2s ease-in-out infinite" }}>🤖</div>
    </div>
    <style>{`@keyframes gm-hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-14px)}}`}</style>
  </Frame>
);

// 4 · a stack of commands → more moves
const CmdMore = () => (
  <Frame>
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ background: "#5b9bf0", color: "#fff", fontWeight: 800, padding: "7px 14px", borderRadius: 10, boxShadow: "0 3px 0 #3f78d6", fontSize: 13 }}>⬆️ move</div>
        ))}
      </div>
      <div style={{ fontSize: 26, color: "#9aa3c7" }}>→</div>
      <div style={{ fontSize: 46 }}>🤖✨</div>
    </div>
  </Frame>
);

// 5 · your turn — Pip waiting, a finger pointing to Play
const CmdTurn = () => (
  <Frame>
    <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
      <div style={{ fontSize: 56 }}>🤖</div>
      <div style={{ position: "absolute", bottom: -8, right: -32, fontSize: 28, animation: "gm-point 1.1s ease-in-out infinite" }}>👆</div>
    </div>
    <Caption>Your turn!</Caption>
    <style>{`@keyframes gm-point{0%,100%{transform:translateY(0)}50%{transform:translateY(6px)}}`}</style>
  </Frame>
);

// 6 · cabinet lights up — Pip celebrates
const CabinetLit = () => (
  <Frame bg="#eafff3">
    <div style={{ position: "absolute", top: 18, left: 0, right: 0, textAlign: "center", fontSize: 30 }}>🎉 🎮 🎉</div>
    <div style={{ fontSize: 60, animation: "gm-pop .9s ease-in-out infinite" }}>🤖</div>
    <style>{`@keyframes gm-pop{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}`}</style>
  </Frame>
);

// 7 · the next cabinet teased
const NextGame = () => (
  <Frame bg="#f4f1fb">
    <div style={{ display: "flex", gap: 14, fontSize: 44, alignItems: "center" }}>
      <span>🎮</span>
      <span style={{ fontSize: 24, color: "#8839ef", fontWeight: 800 }}>→</span>
      <span style={{ opacity: 0.45 }}>🕹️</span>
    </div>
    <Caption color="#8839ef">Next: your first game</Caption>
  </Frame>
);

export const GAME_MAKER_SCENES: Record<string, React.ComponentType> = {
  "gm-arcade-dark": ArcadeDark,
  "gm-pip-frozen": PipFrozen,
  "gm-cmd-block": CmdBlock,
  "gm-cmd-more": CmdMore,
  "gm-cmd-turn": CmdTurn,
  "gm-cabinet-lit": CabinetLit,
  "gm-next-game": NextGame,
};
