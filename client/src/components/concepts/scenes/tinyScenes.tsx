import React from "react";

/**
 * Tiny & the Giant World, Module 1 beat scenes (clean emoji/CSS, NOT pixel).
 * Each renders BIG in the teach-stage cabinet for a beat. Caption/say come from
 * the lesson JSON. Exported as TINY_SCENES, spread into ConceptBeats SCENES.
 * Tiny's emoji is 🐭 (placeholder pending final look).
 */

const Frame: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = "#eaf6ec" }) => (
  <div
    style={{
      width: "100%", maxWidth: 360, aspectRatio: "4 / 3", margin: "0 auto",
      borderRadius: 22, background: bg, position: "relative", overflow: "hidden",
      display: "grid", placeItems: "center", boxShadow: "0 12px 30px rgba(60,80,60,.14)",
    }}
  >
    {children}
  </div>
);
/** The current beat's JSON caption, provided by ConceptBeats. Scenes hardcode a
 *  fallback <Cap>, but the AUTHORED per-step caption should win (that's the
 *  file-header intent: "Caption/say come from the lesson JSON"). Without this,
 *  a scene reused across steps (e.g. dec-loop) shows identical text on each. */
export const BeatCaptionContext = React.createContext<string | undefined>(undefined);

/** Render **bold** signal words (mauve) inside a scene caption. */
function renderCap(text: string): React.ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((seg, i) =>
    seg.startsWith("**") && seg.endsWith("**")
      ? <b key={i} style={{ color: "#8839ef" }}>{seg.slice(2, -2)}</b>
      : <React.Fragment key={i}>{seg}</React.Fragment>,
  );
}

const Cap: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = "#5b6b56" }) => {
  const beatCap = React.useContext(BeatCaptionContext);
  const useCap = beatCap != null && beatCap.trim().length > 0;
  return (
    <div style={{ position: "absolute", bottom: 14, left: 0, right: 0, padding: "0 16px", textAlign: "center", fontSize: 13, fontWeight: 800, color, lineHeight: 1.3 }}>
      {useCap ? renderCap(beatCap) : children}
    </div>
  );
};

// 1 · the empty nest
const EmptyNest = () => (
  <Frame bg="#efe7d8">
    <div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
      <div style={{ fontSize: 46 }}>🐭</div>
      <div style={{ fontSize: 40, opacity: 0.5 }}>🛏️</div>
    </div>
    <div style={{ position: "absolute", top: 22, right: 56, fontSize: 26, transform: "rotate(-12deg)" }}>📄</div>
    <Cap>Pib's bed is empty…</Cap>
  </Frame>
);
// 2 · resolve
const Resolve = () => (
  <Frame bg="#fff3e0">
    <div style={{ fontSize: 64, animation: "tn-bob 1.6s ease-in-out infinite" }}>🐭</div>
    <div style={{ position: "absolute", top: 26, fontSize: 22 }}>✨</div>
    <Cap color="#b4631e">"I'm coming, Pib!"</Cap>
    <style>{`@keyframes tn-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`}</style>
  </Frame>
);
// 3 · the giant meadow
const Meadow = () => (
  <Frame bg="#dcf0d8">
    <div style={{ position: "absolute", left: 28, bottom: 40, fontSize: 30 }}>🐭</div>
    <div style={{ position: "absolute", right: 26, top: 30, fontSize: 40, opacity: 0.85 }}>🚪</div>
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "34%", background: "#bfe3b6" }} />
    <Cap>The Rug Meadow, door far away</Cap>
  </Frame>
);
// 4 · one command = one step
const CmdOne = () => (
  <Frame>
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ background: "#4EA1FF", color: "#fff", fontWeight: 800, padding: "10px 16px", borderRadius: 12, boxShadow: "0 3px 0 #2f7fd6" }}>➡️ step</div>
      <div style={{ fontSize: 24, color: "#9aa3c7" }}>→</div>
      <div style={{ fontSize: 46, animation: "tn-hop 1.2s ease-in-out infinite" }}>🐭</div>
    </div>
    <style>{`@keyframes tn-hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-12px)}}`}</style>
  </Frame>
);
// 5 · the three verbs
const Verbs = () => (
  <Frame bg="#eef2fb">
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ background: "#4EA1FF", color: "#fff", fontWeight: 800, padding: "6px 14px", borderRadius: 10, fontSize: 14 }}>➡️ step, move</span>
      <span style={{ background: "#9b6bff", color: "#fff", fontWeight: 800, padding: "6px 14px", borderRadius: 10, fontSize: 14 }}>⤴️ jump, leap over things</span>
      <span style={{ background: "#ff9f43", color: "#fff", fontWeight: 800, padding: "6px 14px", borderRadius: 10, fontSize: 14 }}>📣 call, shout for Pib</span>
    </div>
    <Cap>Tiny can step, jump, and call!</Cap>
  </Frame>
);
// 6 · your turn
const YourTurn = () => (
  <Frame>
    <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
      <div style={{ fontSize: 54 }}>🐭</div>
      <div style={{ position: "absolute", bottom: -8, right: -30, fontSize: 26, animation: "tn-point 1.1s ease-in-out infinite" }}>👆</div>
    </div>
    <Cap>Your turn, get Tiny moving!</Cap>
    <style>{`@keyframes tn-point{0%,100%{transform:translateY(0)}50%{transform:translateY(6px)}}`}</style>
  </Frame>
);
// 7 · at the door
const AtDoor = () => (
  <Frame bg="#dcf0d8">
    <div style={{ position: "absolute", top: 18, fontSize: 26 }}>🎉</div>
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ fontSize: 18, opacity: 0.5 }}>· · ·</span>
      <span style={{ fontSize: 44 }}>🐭</span>
      <span style={{ fontSize: 44 }}>🚪</span>
    </div>
    <Cap>You got Tiny across the meadow!</Cap>
  </Frame>
);
// 8 · next: the kitchen
const NextKitchen = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="flex items-center gap-4" style={{ fontSize: 46 }}>
      <span>🚪</span><span style={{ fontSize: 26, color: "#8839ef", fontWeight: 800 }}>→</span><span>🍴</span>
    </div>
    <div className="text-[19px] font-extrabold">Next time: the <span style={{ color: "#8839ef" }}>Kitchen</span>!</div>
    <div className="text-center text-[14px] font-semibold max-w-[420px]" style={{ color: "#475569" }}>
      Through the door is a giant kitchen full of new puzzles for Tiny.
    </div>
  </div>
);

// ─── Lesson 1 · "Tiny's Signal" (night garden) ───
const NightGarden = () => (
  <Frame bg="#1e2748">
    <div style={{ position: "absolute", top: 16, right: 30, fontSize: 30 }}>🌙</div>
    <div style={{ position: "absolute", top: 26, left: 40, fontSize: 16 }}>✨</div>
    <div style={{ position: "absolute", top: 54, right: 96, fontSize: 12 }}>✨</div>
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "38%", background: "#26305a" }} />
    <div style={{ position: "absolute", bottom: 30, left: 44, fontSize: 26 }}>🐭</div>
    <div style={{ position: "absolute", top: 32, right: 64, fontSize: 22, animation: "tn-bob2 1.8s ease-in-out infinite" }}>🐦</div>
    <Cap color="#cbd5e1">Night falls, Pib searches above</Cap>
    <style>{`@keyframes tn-bob2{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`}</style>
  </Frame>
);
const TinyFrozen = () => (
  <Frame bg="#2b3357">
    <div style={{ fontSize: 60, filter: "grayscale(0.35) brightness(0.9)" }}>🐭</div>
    <div style={{ position: "absolute", top: 44, right: 120, fontSize: 26, color: "#fff" }}>❓</div>
    <Cap color="#cbd5e1">Tiny waits for YOU</Cap>
  </Frame>
);
const ClapAnalogy = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: "#eef2fb", color: "#475569" }}>✋ No screen, try it!</span>
    <div className="text-center text-[20px] font-extrabold leading-snug">What do <span style={{ color: "#8839ef" }}>YOU</span> loop? 🔁</div>
    <div className="flex items-end gap-6">
      <div className="flex flex-col items-center gap-1">
        <span style={{ fontSize: 40, display: "inline-block", animation: "ca-a 1.2s ease-in-out infinite" }}>🦶</span>
        <span className="text-[11px] font-extrabold" style={{ color: "#64748b" }}>stomp ×3</span>
      </div>
      <div className="flex flex-col items-center gap-1">
        <span style={{ fontSize: 40, display: "inline-block", animation: "ca-a 1.2s ease-in-out infinite .3s" }}>🤸</span>
        <span className="text-[11px] font-extrabold" style={{ color: "#64748b" }}>hop ×3</span>
      </div>
      <div className="flex flex-col items-center gap-1">
        <span style={{ fontSize: 40, display: "inline-block", animation: "ca-a 1.2s ease-in-out infinite .6s" }}>🪥</span>
        <span className="text-[11px] font-extrabold" style={{ color: "#64748b" }}>brush, brush</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>You do things again and again all day. Doing the same thing over and over is a <b>loop</b>!</div>
    <style>{`@keyframes ca-a{0%,100%{transform:translateY(0)}45%{transform:translateY(-8px)}}`}</style>
  </div>
);
const CommandDefine = () => (
  <Frame>
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ background: "#4EA1FF", color: "#fff", fontWeight: 800, padding: "10px 16px", borderRadius: 12, boxShadow: "0 3px 0 #2f7fd6" }}>➡️ step</div>
      <div style={{ fontSize: 22, color: "#9aa3c7" }}>→</div>
      <div style={{ fontSize: 42, animation: "tn-hop3 1.2s ease-in-out infinite" }}>🐭</div>
    </div>
    <Cap>One command = one action</Cap>
    <style>{`@keyframes tn-hop3{0%,100%{transform:translateY(0)}40%{transform:translateY(-12px)}}`}</style>
  </Frame>
);
const Mission = () => {
  const steps = [
    { b: "➡️ Move", c: "#4EA1FF" },
    { b: "⤴️ Jump 🌿", c: "#9b6bff" },
    { b: "📣 Call 🐦", c: "#ff9f43" },
    { b: "➡️ Move", c: "#4EA1FF" },
  ];
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
      <div className="text-center text-[20px] font-extrabold leading-snug">
        The big crossing, use <span style={{ color: "#8839ef" }}>everything</span>!
      </div>
      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        <span style={{ fontSize: 26 }}>🐭</span>
        {steps.map((s, i) => (
          <span key={i} className="rounded-md px-2.5 py-1 text-white font-extrabold text-[11px]" style={{ background: s.c }}>{s.b}</span>
        ))}
        <span style={{ fontSize: 26 }}>🚪</span>
      </div>
      <div className="text-center text-[14px] font-semibold max-w-[460px]" style={{ color: "#475569" }}>
        Move to the hedge, <b>Jump</b> over it, <b>Call</b> for Pib, then <b>Move</b> to the door.
      </div>
    </div>
  );
};
const TinySays = () => (
  <Frame bg="#eef2fb">
    <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 40 }}>
      <span>🧒</span>
      <span style={{ fontSize: 22, color: "#8839ef" }}>➡️</span>
      <span>🧍</span>
    </div>
    <Cap color="#5b6b56">You command · Tiny obeys</Cap>
  </Frame>
);
const OneAtATime = () => (
  <Frame>
    <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
      <span style={{ background: "#4EA1FF", color: "#fff", fontWeight: 800, padding: "6px 16px", borderRadius: 10, fontSize: 14, boxShadow: "0 0 0 3px #fde68a" }}>➡️ step</span>
      <span style={{ fontSize: 22 }}>☝️</span>
    </div>
    <Cap>One command at a time</Cap>
  </Frame>
);
const BeExact = () => (
  <Frame bg="#fff3e0">
    <div style={{ position: "absolute", top: 18, fontSize: 22 }}>⚠️</div>
    <div style={{ position: "relative" }}>
      <span style={{ fontSize: 54 }}>🐭</span>
      <span style={{ position: "absolute", top: -6, right: -30, fontSize: 24 }}>❓</span>
    </div>
    <Cap color="#b4631e">"Go!", but go WHERE?</Cap>
  </Frame>
);

// ─── T1 · "What is a command?", a self-contained teach SLIDE (headline +
//     live demo + body + real-life analogy in one composition). ───
const CMD_EXAMPLES = [
  { b: "➡️ Move right", c: "#4EA1FF", d: "moves one square →" },
  { b: "⬆️ Move up", c: "#4EA1FF", d: "moves one square ↑" },
  { b: "⤴️ Jump", c: "#9b6bff", d: "leaps over a thing" },
];
const CmdWhat = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3.5 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">
      A command is <span style={{ color: "#8839ef" }}>one exact instruction</span>
    </div>
    {/* MANY examples → the child generalizes "command" (each does ONE thing) */}
    <div className="flex flex-col gap-2">
      {CMD_EXAMPLES.map((r, i) => (
        <div key={r.b} className="flex items-center gap-2.5">
          <span
            className="inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-white font-extrabold text-[12.5px]"
            style={{ background: r.c, width: 124, animation: `cw-glow${i} 2s ease-in-out infinite` }}
          >
            {r.b}
          </span>
          <span className="text-[17px]" style={{ color: "#94a3b8" }}>→</span>
          <span className="text-[22px]" style={{ animation: `cw-hop 1.4s ease-in-out ${i * 0.2}s infinite` }}>🐭</span>
          <span className="text-[13px] font-semibold" style={{ color: "#475569" }}>{r.d}</span>
        </div>
      ))}
    </div>
    {/* the "exact" attribute, taught by contrast (non-example vs example) */}
    <div className="flex items-center gap-2 mt-0.5">
      <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold" style={{ background: "#fee2e2", color: "#b91c1c" }}>
        ❌ “go?” <span style={{ opacity: 0.75, fontWeight: 600 }}>go where?</span>
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold" style={{ background: "#dcfce7", color: "#15803d" }}>
        ✅ “Move right” <span style={{ opacity: 0.75, fontWeight: 600 }}>clear!</span>
      </span>
    </div>
    <style>{`
      @keyframes cw-hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-9px)}}
      @keyframes cw-glow0{0%,100%{box-shadow:0 0 0 0 rgba(78,161,255,0)}50%{box-shadow:0 0 0 4px rgba(78,161,255,0.22)}}
      @keyframes cw-glow1{0%,100%{box-shadow:0 0 0 0 rgba(155,107,255,0)}50%{box-shadow:0 0 0 4px rgba(155,107,255,0.22)}}
      @keyframes cw-glow2{0%,100%{box-shadow:0 0 0 0 rgba(255,159,67,0)}50%{box-shadow:0 0 0 4px rgba(255,159,67,0.22)}}
    `}</style>
  </div>
);

// ─── T1 · last beat, DEMONSTRATION of the key movements the student will do
//     in BlockLab: drag a command under the flag → press Run → Tiny moves. ───
const CmdDemo = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-5 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">
      Now <span style={{ color: "#8839ef" }}>you're the programmer</span>, drag a command, then <span style={{ color: "#10b981" }}>Run</span>
    </div>
    <div className="flex items-center gap-10">
      {/* building the program */}
      <div className="flex flex-col items-center" style={{ gap: 4 }}>
        <div className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#f59e0b" }}>🚩 when run</div>
        <div className="relative">
          <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF", boxShadow: "0 3px 0 #2f7fd6", animation: "cd-drop 3s ease-in-out infinite" }}>➡️ Move right</div>
          <span className="absolute text-[20px]" style={{ right: -16, bottom: -12, animation: "cd-drop 3s ease-in-out infinite" }}>👆</span>
        </div>
        <div className="mt-2 rounded-full px-3.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#10b981", boxShadow: "0 3px 0 #0a8f5f", animation: "cd-run 3s ease-in-out infinite" }}>▶ Run</div>
      </div>
      {/* the stage result */}
      <div className="flex flex-col items-center" style={{ gap: 6 }}>
        <div className="flex gap-1.5">
          {[0, 1].map((i) => (
            <div key={i} className="grid place-items-center rounded-lg" style={{ width: 46, height: 46, background: "#eef2fb", border: "1px solid #e2e8f0" }}>
              {i === 1 ? <span style={{ fontSize: 22 }}>🍄</span> : null}
            </div>
          ))}
        </div>
        <span className="text-[26px]" style={{ animation: "cd-hop 3s ease-in-out infinite" }}>🐭</span>
      </div>
    </div>
    <style>{`
      @keyframes cd-drop{0%,18%{transform:translate(-26px,-16px);opacity:.55}34%,100%{transform:translate(0,0);opacity:1}}
      @keyframes cd-run{0%,45%{transform:scale(1)}52%{transform:scale(.86)}60%,100%{transform:scale(1)}}
      @keyframes cd-hop{0%,60%{transform:translate(0,0)}74%{transform:translate(26px,-12px)}88%,100%{transform:translate(26px,0)}}
    `}</style>
  </div>
);

// ─── T2 · "Commands run in order", teaches ORDER MATTERS by contrast: the
//     same two blocks in a different order send Tiny to a different place. ───
const OrderCol = ({ blocks, end, ring }: { blocks: string[]; end: string; ring: string }) => (
  <div className="flex flex-col items-center gap-2">
    <div className="flex flex-col gap-1">
      {blocks.map((b, i) => (
        <span key={i} className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: b === "➡️" ? "#4EA1FF" : "#9b6bff" }}>
          {i + 1}  {b} {b === "➡️" ? "step" : "jump"}
        </span>
      ))}
    </div>
    <span style={{ fontSize: 16, color: "#94a3b8" }}>↓</span>
    <div className="grid place-items-center rounded-lg" style={{ width: 46, height: 46, background: ring, border: "1px solid #e2e8f0" }}>
      <span style={{ fontSize: 24 }}>🐭</span>
    </div>
    <span className="text-[11px] font-bold" style={{ color: "#64748b" }}>{end}</span>
  </div>
);
const CmdOrder = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">
      The <span style={{ color: "#8839ef" }}>order</span> of commands matters
    </div>
    <div className="flex items-center gap-5">
      <OrderCol blocks={["➡️", "⤴️"]} end="ends here" ring="#dcfce7" />
      <span className="text-[12px] font-extrabold" style={{ color: "#94a3b8" }}>vs</span>
      <OrderCol blocks={["⤴️", "➡️"]} end="ends THERE" ring="#fee2e2" />
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Same blocks, <b style={{ color: "#1e293b" }}>different order</b> → Tiny ends in a different place!
    </div>
  </div>
);
// T2 · demonstration, stack TWO commands in order, press Run, Tiny follows.
const CmdOrderDemo = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-5 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">
      Stack commands <span style={{ color: "#8839ef" }}>in order</span>, then press <span style={{ color: "#10b981" }}>Run</span>
    </div>
    <div className="flex items-center gap-10">
      <div className="flex flex-col items-center" style={{ gap: 4 }}>
        <div className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#f59e0b" }}>🚩 when run</div>
        <div className="rounded-lg px-3.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF", boxShadow: "0 3px 0 #2f7fd6" }}>➡️ step</div>
        <div className="relative">
          <div className="rounded-lg px-3.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF", boxShadow: "0 3px 0 #2f7fd6", animation: "co-drop 3.2s ease-in-out infinite" }}>➡️ step</div>
          <span className="absolute text-[18px]" style={{ right: -14, bottom: -10, animation: "co-drop 3.2s ease-in-out infinite" }}>👆</span>
        </div>
        <div className="mt-1.5 rounded-full px-3.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#10b981", boxShadow: "0 3px 0 #0a8f5f", animation: "co-run 3.2s ease-in-out infinite" }}>▶ Run</div>
      </div>
      <div className="flex flex-col items-center" style={{ gap: 6 }}>
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid place-items-center rounded-lg" style={{ width: 42, height: 42, background: "#eef2fb", border: "1px solid #e2e8f0" }}>
              {i === 2 ? <span style={{ fontSize: 20 }}>🍄</span> : null}
            </div>
          ))}
        </div>
        <span className="text-[24px]" style={{ animation: "co-hop 3.2s ease-in-out infinite" }}>🐭</span>
      </div>
    </div>
    <style>{`
      @keyframes co-drop{0%,22%{transform:translate(-24px,-14px);opacity:.55}38%,100%{transform:translate(0,0);opacity:1}}
      @keyframes co-run{0%,48%{transform:scale(1)}55%{transform:scale(.86)}63%,100%{transform:scale(1)}}
      @keyframes co-hop{0%,60%{transform:translateX(0)}72%{transform:translateX(44px)}84%{transform:translateX(44px)}90%,100%{transform:translateX(88px)}}
    `}</style>
  </div>
);

// ─── Step 3 · "Jump over!", a new command. Taught by contrast: Move bonks
//     into a rock; Jump leaps over it. ───
const CmdJump = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">
      The <span style={{ color: "#9b6bff" }}>Jump</span> command leaps over things
    </div>
    <div className="flex items-center gap-6">
      <div className="flex flex-col items-center gap-2">
        <span className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>➡️ Move right</span>
        <div className="flex items-center" style={{ fontSize: 24 }}><span>🐭</span><span>🪨</span></div>
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: "#fee2e2", color: "#b91c1c" }}>❌ bonk!</span>
      </div>
      <span className="text-[12px] font-extrabold" style={{ color: "#94a3b8" }}>vs</span>
      <div className="flex flex-col items-center gap-2">
        <span className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#9b6bff" }}>⤴️ Jump over</span>
        <div className="flex items-end" style={{ fontSize: 24 }}><span style={{ transform: "translateY(-10px)" }}>🐭</span><span>🪨</span></div>
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: "#dcfce7", color: "#15803d" }}>✅ over!</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold" style={{ color: "#475569" }}>Use <b>Jump</b> to get over a rock or a twig.</div>
  </div>
);
const CmdJumpDemo = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-5 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Drag <span style={{ color: "#9b6bff" }}>Jump over</span>, then press <span style={{ color: "#10b981" }}>Run</span></div>
    <div className="flex items-center gap-10">
      <div className="flex flex-col items-center" style={{ gap: 4 }}>
        <div className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#f59e0b" }}>🚩 when run</div>
        <div className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div>
        <div className="relative">
          <div className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#9b6bff", animation: "cj-drop 3s ease-in-out infinite" }}>⤴️ Jump over</div>
          <span className="absolute text-[18px]" style={{ right: -14, bottom: -10, animation: "cj-drop 3s ease-in-out infinite" }}>👆</span>
        </div>
        <div className="mt-1.5 rounded-full px-3.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#10b981", animation: "cj-run 3s ease-in-out infinite" }}>▶ Run</div>
      </div>
      <div className="flex items-end gap-1" style={{ fontSize: 26 }}>
        <span style={{ animation: "cj-hop 3s ease-in-out infinite" }}>🐭</span>
        <span>🪨</span>
        <span style={{ fontSize: 22 }}>🍄</span>
      </div>
    </div>
    <style>{`
      @keyframes cj-drop{0%,22%{transform:translate(-22px,-12px);opacity:.55}38%,100%{transform:translate(0,0);opacity:1}}
      @keyframes cj-run{0%,48%{transform:scale(1)}55%{transform:scale(.86)}63%,100%{transform:scale(1)}}
      @keyframes cj-hop{0%,58%{transform:translate(0,0)}74%{transform:translate(34px,-22px)}88%,100%{transform:translate(60px,0)}}
    `}</style>
  </div>
);

// ─── Step 4 · "Call for Pib", the heart command: shout, and Pib calls back. ───
const CmdCall = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">
      The <span style={{ color: "#ff9f43" }}>Call</span> command shouts for Pib
    </div>
    <div className="flex items-center gap-4">
      <span className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#ff9f43" }}>📣 Call for Pib</span>
      <span className="text-[18px]" style={{ color: "#94a3b8" }}>→</span>
      <div className="flex items-center gap-2">
        <span style={{ fontSize: 26 }}>🐭</span>
        <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: "#fff7ed", color: "#b4631e" }}>“Pib!”</span>
        <span className="text-[12px]" style={{ color: "#cbd5e1" }}>· · ·</span>
        <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: "#eef2fb", color: "#475569" }}>“…Tiny?”</span>
        <span style={{ fontSize: 22, animation: "cc-bob 1.6s ease-in-out infinite" }}>🐦</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold" style={{ color: "#475569" }}>Get close, then <b>Call</b>, and Pib calls back!</div>
    <style>{`@keyframes cc-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
  </div>
);
const CmdCallDemo = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-5 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Drag <span style={{ color: "#ff9f43" }}>Call for Pib</span>, then press <span style={{ color: "#10b981" }}>Run</span></div>
    <div className="flex items-center gap-10">
      <div className="flex flex-col items-center" style={{ gap: 4 }}>
        <div className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#f59e0b" }}>🚩 when run</div>
        <div className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div>
        <div className="relative">
          <div className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#ff9f43", animation: "cl-drop 3s ease-in-out infinite" }}>📣 Call for Pib</div>
          <span className="absolute text-[18px]" style={{ right: -14, bottom: -10, animation: "cl-drop 3s ease-in-out infinite" }}>👆</span>
        </div>
        <div className="mt-1.5 rounded-full px-3.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#10b981", animation: "cl-run 3s ease-in-out infinite" }}>▶ Run</div>
      </div>
      <div className="flex items-center gap-2" style={{ fontSize: 24 }}>
        <span>🐭</span>
        <span className="rounded-full px-2 py-0.5 text-[12px] font-bold" style={{ background: "#eef2fb", color: "#475569", animation: "cl-pib 3s ease-in-out infinite" }}>…Tiny?</span>
      </div>
    </div>
    <style>{`
      @keyframes cl-drop{0%,22%{transform:translate(-22px,-12px);opacity:.55}38%,100%{transform:translate(0,0);opacity:1}}
      @keyframes cl-run{0%,48%{transform:scale(1)}55%{transform:scale(.86)}63%,100%{transform:scale(1)}}
      @keyframes cl-pib{0%,60%{opacity:0;transform:translateX(-6px)}72%,100%{opacity:1;transform:translateX(0)}}
    `}</style>
  </div>
);

// ─── DRAW · Tiny's tail glows, the same Move commands now draw a line. ───
const GLOW = "rgba(136,57,239,0.45)";
const CmdDraw = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6 py-4" style={{ color: "#1e293b" }}>
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: "#eef2fb", color: "#475569" }}>
      🌑 Pib heard you, but it's too dark to <b style={{ color: "#1e293b" }}>see</b> you!
    </span>
    <div className="text-center text-[20px] font-extrabold leading-snug">
      Draw a glowing <span style={{ color: "#8839ef" }}>signal</span>!
    </div>
    <div className="flex items-center gap-3">
      <span className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>➡️ Move right</span>
      <span className="text-[17px]" style={{ color: "#94a3b8" }}>→</span>
      <div className="flex">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-md" style={{ width: 30, height: 30, background: GLOW, margin: 1 }} />
        ))}
        <div className="rounded-md grid place-items-center" style={{ width: 30, height: 30, background: GLOW, margin: 1, fontSize: 20 }}>🐭</div>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      Tiny's tail glows, every <b>Move</b> draws <b>light</b>. Make a signal so Pib can find you!
    </div>
  </div>
);
const CmdDrawDemo = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-5 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Stack <span style={{ color: "#8839ef" }}>Move</span> blocks to draw, then press <span style={{ color: "#10b981" }}>Run</span></div>
    <div className="flex items-center gap-10">
      <div className="flex flex-col items-center" style={{ gap: 4 }}>
        <div className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#f59e0b" }}>🚩 when run</div>
        <div className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div>
        <div className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div>
        <div className="mt-1.5 rounded-full px-3.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#10b981", animation: "cdr-run 3s ease-in-out infinite" }}>▶ Run</div>
      </div>
      <div className="flex">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-md" style={{ width: 34, height: 34, margin: 1, background: GLOW, animation: `cdr-fill 3s ease-in-out ${i * 0.4}s infinite` }} />
        ))}
        <div className="rounded-md grid place-items-center" style={{ width: 34, height: 34, margin: 1, fontSize: 22, animation: "cdr-pen 3s ease-in-out infinite" }}>🐭</div>
      </div>
    </div>
    <style>{`
      @keyframes cdr-run{0%,40%{transform:scale(1)}48%{transform:scale(.86)}56%,100%{transform:scale(1)}}
      @keyframes cdr-fill{0%,50%{opacity:.12}65%,100%{opacity:1}}
      @keyframes cdr-pen{0%,50%{transform:translateX(-104px)}70%,100%{transform:translateX(0)}}
    `}</style>
  </div>
);

// ─── Step 7 · celebrate ───
const TinyReunite = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div style={{ position: "relative" }}>
      <div className="flex items-center gap-2" style={{ fontSize: 52 }}>
        <span style={{ animation: "tr-hop 1.2s ease-in-out infinite" }}>🐭</span>
        <span style={{ fontSize: 30 }}>🤝</span>
        <span style={{ animation: "tr-hop 1.2s ease-in-out infinite .3s" }}>🐦</span>
      </div>
      <span style={{ position: "absolute", top: -14, left: "50%", transform: "translateX(-50%)", fontSize: 26 }}>🎉</span>
    </div>
    <div className="text-center text-[19px] font-extrabold">Pib saw your signal and found you!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      You guided Tiny with <b>commands</b>, move, jump, call, then <b>drew a glowing signal</b> to light the way home. That's coding!
    </div>
    <style>{`@keyframes tr-hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-8px)}}`}</style>
  </div>
);

// ─── T1 · Block programming, the toolbox blocks ARE commands; you drag them
//     and snap them together into a program. Names "block programming". ───
const CmdBlocks = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">
      Snap <span style={{ color: "#8839ef" }}>blocks</span> to make a program
    </div>
    <div className="flex items-center gap-4">
      {/* toolbox */}
      <div className="rounded-xl px-2.5 py-2 flex flex-col gap-1.5" style={{ background: "#f1f5f9", border: "1px solid #e2e8f0" }}>
        <span className="text-[9px] font-extrabold text-center" style={{ color: "#94a3b8" }}>🧰 TOOLBOX</span>
        <span className="rounded-md px-2.5 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF" }}>➡️ Move right</span>
        <span className="rounded-md px-2.5 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF" }}>⬆️ Move up</span>
      </div>
      <span className="text-[18px]" style={{ color: "#94a3b8", animation: "cb-pt 1.2s ease-in-out infinite" }}>👉</span>
      {/* workspace, snapped program */}
      <div className="flex flex-col items-center" style={{ gap: 2 }}>
        <div className="rounded-md px-2.5 py-1 text-white font-extrabold text-[10px]" style={{ background: "#f59e0b" }}>🚩 when run</div>
        <div className="rounded-md px-2.5 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div>
        <div className="relative rounded-md px-2.5 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF", animation: "cb-snap 2.4s ease-in-out infinite" }}>
          ➡️ Move right
          <span className="absolute -right-9 -top-2 text-[10px] font-black px-1.5 py-0.5 rounded-full" style={{ background: "#fde68a", color: "#92400e" }}>click!</span>
        </div>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Blocks are <b style={{ color: "#1e293b" }}>commands</b>. Snap them into a <b style={{ color: "#1e293b" }}>program</b>, that's <b style={{ color: "#8839ef" }}>block programming</b>!
    </div>
    <style>{`
      @keyframes cb-pt{0%,100%{transform:translateX(0)}50%{transform:translateX(4px)}}
      @keyframes cb-snap{0%,55%{transform:translateY(-7px);opacity:.5}70%,100%{transform:translateY(0);opacity:1}}
    `}</style>
  </div>
);

// ─── Lesson 2 · "The Cluttered Kitchen" (Sequence / Algorithm) ───
// L2-T1 · a PLAN is a list of ordered steps, like a recipe
const PlanWhat = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">
      Your steps run <span style={{ color: "#8839ef" }}>in order</span>
    </div>
    <div className="flex flex-col gap-1.5">
      {["1   ➡️ Move right", "2   ➡️ Move right", "3   ⬆️ Move up"].map((s, i) => (
        <span key={i} className="rounded-md px-3.5 py-1.5 text-white font-extrabold text-[13px]" style={{ background: "#4EA1FF" }}>{s}</span>
      ))}
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      A <b style={{ color: "#1e293b" }}>list of steps, in the right order</b>, like a recipe.
    </div>
  </div>
);
// L2-T1b · read the plan, run it, the plan walks Tiny to the door
const PlanDemo = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Watch: read the steps <span style={{ color: "#8839ef" }}>in order</span>, then press <span style={{ color: "#10b981" }}>Run</span></div>
    <div className="flex items-center gap-8">
      <div className="flex flex-col gap-1">
        {["⬆️ up", "➡️ right", "➡️ right", "➡️ right", "⬇️ down"].map((b, i) => (
          <span key={i} className="rounded-md px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF", display: "inline-block", animation: `pd-lit 3s ease-in-out ${0.2 + i * 0.4}s infinite` }}>{i + 1}  {b}</span>
        ))}
      </div>
      {/* mini board matching what-is-a-plan: a 2-wide fork, path up and over */}
      <div className="flex flex-col gap-1">
        {[0, 1, 2].map((r) => (
          <div key={r} className="flex gap-1">
            {[0, 1, 2, 3].map((c) => {
              const fork = r === 1 && (c === 1 || c === 2);
              const onPath = r === 0 || (r === 1 && (c === 0 || c === 3));
              const isMouse = r === 1 && c === 0, isDoor = r === 1 && c === 3;
              return (
                <div key={c} className="grid place-items-center rounded" style={{ width: 28, height: 28, background: fork ? "#fde68a" : onPath ? "#fef9c3" : "#eef2fb", border: "1px solid #e2e8f0" }}>
                  {isMouse ? <span style={{ fontSize: 15 }}>🐭</span> : isDoor ? <span style={{ fontSize: 15 }}>🧀</span> : fork ? <span style={{ fontSize: 13 }}>🍴</span> : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
    <div className="text-center text-[13px] font-semibold" style={{ color: "#475569" }}>Up and over the fork, then down to the cheese 🧀</div>
    <style>{`@keyframes pd-lit{0%,100%{filter:brightness(1);transform:scale(1)}8%{filter:brightness(1.4);transform:scale(1.08)}22%{filter:brightness(1);transform:scale(1)}}`}</style>
  </div>
);
// L2-T7 · debugging, a bug is one wrong step (Tiny bonks)
const FindBug = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[19px] font-extrabold">A <span style={{ color: "#ef4444" }}>bug</span> is one wrong step</div>
    <div className="flex items-center gap-6">
      <div className="flex flex-col gap-1">
        <span className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>1  ➡️ right</span>
        <span className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>2  ⬇️ down</span>
        <span className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#ef4444" }}>3  ➡️ right  ❌</span>
      </div>
      <div style={{ fontSize: 36 }}>🐭💥</div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      The <b style={{ color: "#ef4444" }}>last step</b> sends Tiny the wrong way, find it and fix it!
    </div>
  </div>
);
// L2-T7b · fix the wrong step → it works (that's debugging)
const FindBugDemo = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Fix the wrong step → <span style={{ color: "#10b981" }}>Run</span></div>
    <div className="flex items-center gap-6">
      <div className="flex flex-col gap-1">
        <span className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>1  ➡️ right</span>
        <span className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>2  ⬇️ down</span>
        <span className="rounded-md px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#10b981" }}>3  ⬇️ down  ✅</span>
      </div>
      <div style={{ fontSize: 36, animation: "l2-bob 1.6s ease-in-out infinite" }}>🐭</div>
    </div>
    <div className="text-center text-[13px] font-semibold" style={{ color: "#475569" }}>Now the steps work, that's <b style={{ color: "#1e293b" }}>debugging</b>!</div>
    <style>{`@keyframes l2-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`}</style>
  </div>
);
// L2 · celebrate, Tiny & Pib reach the doorway
const KitchenCross = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="flex items-center gap-3" style={{ fontSize: 44 }}>
      <span>🐭</span><span>🐦</span><span style={{ fontSize: 26, color: "#8839ef", fontWeight: 800 }}>→</span><span>🚪</span>
    </div>
    <div className="text-[20px] font-extrabold">You crossed the giant kitchen!</div>
    <div className="text-center text-[14px] font-semibold max-w-[420px]" style={{ color: "#475569" }}>
      Tiny and Pib reach the doorway, one step closer to home.
    </div>
  </div>
);
// L2 · hook to Lesson 3, the Counter Cliffs
const NextCounter = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="flex items-center gap-4" style={{ fontSize: 44 }}>
      <span>🚪</span><span style={{ fontSize: 26, color: "#8839ef", fontWeight: 800 }}>→</span><span>🧗</span>
    </div>
    <div className="text-[19px] font-extrabold">Next time: the <span style={{ color: "#8839ef" }}>Counter Cliffs</span>!</div>
    <div className="text-center text-[14px] font-semibold max-w-[420px]" style={{ color: "#475569" }}>
      A giant counter to climb, all the way up!
    </div>
  </div>
);

// L2-T1a · concrete-first, you already make plans every day (socks before shoes)
const PlanReallife = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[19px] font-extrabold">You already do things <span style={{ color: "#8839ef" }}>in order</span> every day</div>
    <div className="flex items-center gap-6">
      <div className="flex flex-col gap-1.5">
        <span className="rounded-md px-3.5 py-1.5 text-white font-extrabold text-[13px]" style={{ background: "#4EA1FF" }}>1   🧦 socks</span>
        <span className="rounded-md px-3.5 py-1.5 text-white font-extrabold text-[13px]" style={{ background: "#4EA1FF" }}>2   👟 shoes</span>
      </div>
      <div className="flex flex-col items-center gap-1">
        <span style={{ fontSize: 12, color: "#ef4444", fontWeight: 800 }}>shoes first?</span>
        <span style={{ fontSize: 28 }}>👟🧦</span>
        <span style={{ fontSize: 18 }}>❌</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Steps go in an <b style={{ color: "#1e293b" }}>order</b>, socks BEFORE shoes!
    </div>
  </div>
);
// L2-T4 · plan-first habit, read the whole maze, plan the route, THEN run
const PlanFirst = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[19px] font-extrabold">Work out the <span style={{ color: "#8839ef" }}>order</span> first</div>
    <div className="flex items-center gap-6">
      <div className="flex flex-col gap-1">
        {[0, 1, 2, 3].map((r) => (
          <div key={r} style={{ display: "flex", gap: 4 }}>
            {[0, 1, 2, 3].map((c) => {
              const isWall = c === 1 && r <= 2;
              const onPath = !isWall && (c === 0 || r === 3);
              const isMouse = r === 0 && c === 0, isDoor = r === 3 && c === 3;
              return (
                <div key={c} className="grid place-items-center rounded-md" style={{ width: 28, height: 28, background: isWall ? "#e2e8f0" : onPath ? "#fef9c3" : "#eef2fb", border: onPath ? "2px dashed #f59e0b" : "1px solid #e2e8f0" }}>
                  {isMouse ? <span style={{ fontSize: 15 }}>🐭</span> : isDoor ? <span style={{ fontSize: 15 }}>🚪</span> : isWall ? <span style={{ fontSize: 13 }}>🥫</span> : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="text-[30px]">👀</div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Look first, trace the path in your head, <b style={{ color: "#1e293b" }}>then press Run</b>.
    </div>
  </div>
);
// L2-T4b · why order matters, same steps, wrong order, you bonk (mirrors the maze)
const OrderMatters = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Get the <span style={{ color: "#8839ef" }}>order</span> wrong, and you bonk!</div>
    <div className="flex items-center gap-5">
      <div className="flex flex-col items-center gap-1.5 rounded-xl px-3 py-2.5" style={{ background: "#dcfce7" }}>
        <div className="flex gap-1.5">
          <span className="rounded px-2 py-1 text-white font-extrabold text-[12px]" style={{ background: "#10b981" }}>1 ⬇️ down</span>
          <span className="rounded px-2 py-1 text-white font-extrabold text-[12px]" style={{ background: "#10b981" }}>2 ➡️ across</span>
        </div>
        <span style={{ fontSize: 24 }}>😊 🚪</span>
      </div>
      <span className="text-[12px] font-extrabold" style={{ color: "#94a3b8" }}>vs</span>
      <div className="flex flex-col items-center gap-1.5 rounded-xl px-3 py-2.5" style={{ background: "#fee2e2" }}>
        <div className="flex gap-1.5">
          <span className="rounded px-2 py-1 text-white font-extrabold text-[12px]" style={{ background: "#ef4444" }}>1 ➡️ across</span>
          <span className="rounded px-2 py-1 text-white font-extrabold text-[12px]" style={{ background: "#ef4444" }}>2 ⬇️ down</span>
        </div>
        <span style={{ fontSize: 24 }}>💥 🥫</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      Same steps, <b style={{ color: "#ef4444" }}>wrong order</b>, wrong result, just like Tiny bonking the cans!
    </div>
  </div>
);

// L2 · EFFICIENCY, two plans reach the same door; the shorter one is better
const TwoRoutes = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[19px] font-extrabold">A longer path, <span style={{ color: "#8839ef" }}>more steps in order</span></div>
    {/* mini board matching order-the-path: a 2x2 cookie block, path up and over */}
    <div className="flex flex-col gap-1">
      {[0, 1, 2].map((r) => (
        <div key={r} className="flex gap-1">
          {[0, 1, 2, 3, 4].map((c) => {
            const cookie = (c === 2 || c === 3) && (r === 1 || r === 2);
            const onPath = r === 0 || (r === 1 && (c === 0 || c === 1 || c === 4));
            const isMouse = r === 1 && c === 0, isDoor = r === 1 && c === 4;
            return (
              <div key={c} className="grid place-items-center rounded" style={{ width: 26, height: 26, background: cookie ? "#fbbf24" : onPath ? "#fef9c3" : "#eef2fb", border: "1px solid #e2e8f0" }}>
                {isMouse ? <span style={{ fontSize: 14 }}>🐭</span> : isDoor ? <span style={{ fontSize: 14 }}>🧀</span> : cookie ? <span style={{ fontSize: 12 }}>🍪</span> : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      The cookies block the middle, so the path is <b>longer, with more turns</b>. Put every step in the <b>right order</b> to get all the way around.
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────
// Lesson 3 · "The Counter Cliffs", Loops
// ─────────────────────────────────────────────────────────────────────────

// L3 · story intro, Tiny + Pib at the foot of the giant cliffs, looking up
const ClimbIntro = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">The giant <span style={{ color: "#8839ef" }}>Counter Cliffs</span></div>
    <div className="flex items-end gap-4">
      <div className="flex flex-col items-center gap-1">
        <span className="text-[26px]">🧀</span>
        <div className="rounded-lg" style={{ width: 46, height: 120, background: "linear-gradient(180deg,#3a3260,#211c3a)", border: "2px solid #4a4170" }} />
        <span className="text-[24px]">🐭</span>
      </div>
      <div className="flex flex-col items-center gap-0.5">
        <span style={{ fontSize: 22, color: "#8839ef" }}>⬆️</span>
        <span className="text-[12px] font-extrabold" style={{ color: "#64748b" }}>climb up</span>
        <span className="text-[20px]">🐦</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Pib can't fly up yet. <b style={{ color: "#1e293b" }}>Tiny climbs for both of them!</b>
    </div>
  </div>
);

// L3 · loops reveal, part 1 (Concrete), a tall stack of the same block
const LoopsStack = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">So many of the <span style={{ color: "#ef4444" }}>same block</span>!</div>
    <div className="flex flex-col gap-0.5">
      {Array.from({ length: 6 }).map((_, i) => (
        <span key={i} className="rounded px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF" }}>Move</span>
      ))}
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Six Move blocks, stacked one by one. <b style={{ color: "#ef4444" }}>So much work!</b>
    </div>
  </div>
);

// L3 · loops reveal, part 2 (Representational + Anchor), the stack squashes to one
const LoopsSquash = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">One <span style={{ color: "#10b981" }}>loop</span> does it all!</div>
    <div className="flex items-center gap-4">
      <div className="flex flex-col gap-0.5" style={{ opacity: 0.4 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} className="rounded px-2 py-0.5 text-white font-bold text-[9px]" style={{ background: "#4EA1FF" }}>⬆️</span>
        ))}
      </div>
      <span style={{ fontSize: 22, color: "#10b981" }}>→</span>
      <div className="flex flex-col items-center gap-0.5 rounded-xl px-3 py-2" style={{ background: "#dcfce7", border: "2px solid #10b981" }}>
        <span className="rounded px-3 py-1 text-white font-extrabold text-[12px]" style={{ background: "#0FBD8C" }}>🔁 Repeat 6</span>
        <span className="rounded px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF" }}>Move</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      One <b style={{ color: "#10b981" }}>Repeat</b> block does the work of <b>six</b>.
    </div>
  </div>
);

// L3 · real-life anchor, you loop every day
const LoopsClap = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">You <span style={{ color: "#8839ef" }}>loop</span> every day!</div>
    <div className="flex items-center gap-3">
      <span className="text-[34px]">👏</span>
      <span className="text-[34px]">👏</span>
      <span className="text-[34px]">👏</span>
    </div>
    <div className="rounded-lg px-4 py-1.5 text-white font-extrabold text-[13px]" style={{ background: "#0FBD8C" }}>🔁 Repeat 3, 👏 clap</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Clap, clap, clap is just <b style={{ color: "#10b981" }}>repeat clap three times</b>.
    </div>
  </div>
);

// L3 · the loop number sets how far you climb, Repeat 3 vs Repeat 5
const LoopsCount = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">The <span style={{ color: "#8839ef" }}>number</span> sets the climb</div>
    <div className="flex items-end gap-8">
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex flex-col gap-0.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <span key={i} className="rounded px-2.5 text-white font-bold text-[10px]" style={{ background: "#4EA1FF" }}>⬆️</span>
          ))}
        </div>
        <span className="rounded px-2 py-0.5 text-white font-extrabold text-[10px]" style={{ background: "#0FBD8C" }}>🔁 Repeat 3</span>
        <span className="text-[11px] font-extrabold" style={{ color: "#64748b" }}>climbs 3</span>
      </div>
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex flex-col gap-0.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <span key={i} className="rounded px-2.5 text-white font-bold text-[10px]" style={{ background: "#4EA1FF" }}>⬆️</span>
          ))}
        </div>
        <span className="rounded px-2 py-0.5 text-white font-extrabold text-[10px]" style={{ background: "#0FBD8C" }}>🔁 Repeat 5</span>
        <span className="text-[11px] font-extrabold" style={{ color: "#64748b" }}>climbs 5</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      Count the steps to the ledge, then put that <b style={{ color: "#8839ef" }}>number</b> in the loop.
    </div>
  </div>
);

// L8 landing-b · nested-loop demo (a loop inside a loop, on the stone trail)
const TwoLoops = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">A loop <span style={{ color: "#8839ef" }}>inside</span> a loop</div>
    <div className="rounded-xl p-2 flex flex-col gap-1" style={{ background: "#e2e8f0", border: "2px solid #94a3b8" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#0FBD8C" }}>🔁 Repeat 2</span>
      <div className="ml-4 rounded-lg p-1.5 flex flex-col gap-1" style={{ background: "#cbd5e1", border: "2px dashed #64748b" }}>
        <span className="rounded px-3 py-0.5 text-white font-extrabold text-[11px] self-start" style={{ background: "#14b8a6" }}>🔁 Repeat 3</span>
        <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>⬆️ Move up</span>
      </div>
      <span className="ml-4 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>➡️ Move right</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      The <b style={{ color: "#14b8a6" }}>inside</b> loop climbs one stretch of stairs. The <b style={{ color: "#0FBD8C" }}>outside</b> loop repeats it up the trail!
    </div>
  </div>
);

// L3 · pattern reveal, part 1: a loop can repeat a PATTERN (any direction)
const LoopAnyDirection = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">A loop isn't always <span style={{ color: "#ef4444" }}>straight</span>!</div>
    <div className="flex items-center gap-6">
      <div className="flex flex-col items-center gap-1.5">
        <div className="rounded-lg px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#0FBD8C" }}>🔁 Repeat 4</div>
        <div className="rounded px-3 py-1 text-white font-bold text-[13px]" style={{ background: "#4EA1FF" }}>➡️</div>
        <span className="text-[11px] font-extrabold" style={{ color: "#94a3b8" }}>straight</span>
      </div>
      <span style={{ fontSize: 18, color: "#8839ef" }}>vs</span>
      <div className="flex flex-col items-center gap-1.5">
        <div className="rounded-lg px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#0FBD8C" }}>🔁 Repeat 4</div>
        <div className="rounded px-2.5 py-1 text-white font-bold text-[13px] flex gap-1.5" style={{ background: "#4EA1FF" }}><span>➡️</span><span>⬆️</span></div>
        <span className="text-[11px] font-extrabold" style={{ color: "#10b981" }}>a pattern!</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      A loop can repeat a whole <b style={{ color: "#10b981" }}>pattern</b>, not just one block.
    </div>
  </div>
);

// L3 · pattern reveal, part 2: arrow demo of right-up, right-up
const PatternArrows = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Right, up… <span style={{ color: "#8839ef" }}>again and again</span></div>
    <div className="flex items-center gap-2 text-[22px]">
      {["➡️", "⬆️", "➡️", "⬆️", "➡️", "⬆️"].map((a, i) => (
        <span key={i} style={{ opacity: 0.55 + (i % 2) * 0.0 }}>{a}</span>
      ))}
    </div>
    <div className="flex flex-col items-center gap-0.5 rounded-xl px-3 py-2" style={{ background: "#dcfce7", border: "2px solid #10b981" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px]" style={{ background: "#0FBD8C" }}>🔁 Repeat 5</span>
      <span className="rounded px-3 py-0.5 text-white font-bold text-[11px]" style={{ background: "#4EA1FF" }}>➡️ Move right</span>
      <span className="rounded px-3 py-0.5 text-white font-bold text-[11px]" style={{ background: "#4EA1FF" }}>⬆️ Move up</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      Put <b>both</b> arrows inside one <b style={{ color: "#10b981" }}>Repeat</b>, the pattern runs again and again.
    </div>
  </div>
);

// L3 · combine: loop UP to a break, JUMP it, loop UP more (plan in parts)
const LoopAndJump = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Mix <span style={{ color: "#10b981" }}>loops</span> and <span style={{ color: "#9b6bff" }}>jumps</span>!</div>
    <div className="flex items-end gap-2">
      <div className="flex flex-col items-center gap-1 rounded-lg px-2 py-1.5" style={{ background: "#dcfce7", border: "2px solid #10b981" }}>
        <span className="rounded px-2 py-0.5 text-white font-extrabold text-[10px]" style={{ background: "#0FBD8C" }}>🔁 Repeat</span>
        <span className="rounded px-2 py-0.5 text-white font-bold text-[10px]" style={{ background: "#4EA1FF" }}>⬆️</span>
        <span className="text-[9px] font-extrabold" style={{ color: "#15803d" }}>up to the break</span>
      </div>
      <span style={{ fontSize: 16 }}>→</span>
      <div className="flex flex-col items-center gap-1 rounded-lg px-2 py-1.5" style={{ background: "#ede9fe", border: "2px solid #9b6bff" }}>
        <span className="rounded px-2 py-0.5 text-white font-extrabold text-[10px]" style={{ background: "#9b6bff" }}>⤴️ Jump</span>
        <span className="text-[13px]">💥</span>
        <span className="text-[9px] font-extrabold" style={{ color: "#7c3aed" }}>over it</span>
      </div>
      <span style={{ fontSize: 16 }}>→</span>
      <div className="flex flex-col items-center gap-1 rounded-lg px-2 py-1.5" style={{ background: "#dcfce7", border: "2px solid #10b981" }}>
        <span className="rounded px-2 py-0.5 text-white font-extrabold text-[10px]" style={{ background: "#0FBD8C" }}>🔁 Repeat</span>
        <span className="rounded px-2 py-0.5 text-white font-bold text-[10px]" style={{ background: "#4EA1FF" }}>⬆️</span>
        <span className="text-[9px] font-extrabold" style={{ color: "#15803d" }}>climb more</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[460px]" style={{ color: "#475569" }}>
      Break the climb into <b>parts</b>: loop to the break, <b style={{ color: "#9b6bff" }}>jump</b> it, then loop again.
    </div>
  </div>
);

// L3 · "a loop INSIDE a loop", the inner loop climbs one step, the outer
// loop does every step. Deliberately NOT called "nested loops".
const LoopInsideLoop = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Put a loop <span style={{ color: "#8839ef" }}>inside</span> a loop!</div>
    <div className="rounded-xl p-2 flex flex-col gap-1" style={{ background: "#dcfce7", border: "2px solid #10b981" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#0FBD8C" }}>🔁 Repeat 2</span>
      <div className="ml-4 rounded-lg p-1.5 flex flex-col gap-1" style={{ background: "#bbf7d0", border: "2px dashed #0d9488" }}>
        <span className="rounded px-3 py-0.5 text-white font-extrabold text-[11px] self-start" style={{ background: "#14b8a6" }}>🔁 Repeat 3</span>
        <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>⬆️ Move up</span>
      </div>
      <span className="ml-4 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>➡️ Move right</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[460px]" style={{ color: "#475569" }}>
      The <b style={{ color: "#14b8a6" }}>inside</b> loop does one whole row. The <b style={{ color: "#0FBD8C" }}>outside</b> loop repeats it!
    </div>
  </div>
);

// L3 · celebrate, at the summit
const ClimbTop = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6" style={{ color: "#1e293b" }}>
    <div className="text-[40px]">🧀</div>
    <div className="flex items-center gap-1 text-[34px]">🐭🐦</div>
    <div className="text-center text-[18px] font-extrabold">Top of the <span style={{ color: "#8839ef" }}>cliffs</span>!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Loops carried Tiny and Pib <b style={{ color: "#10b981" }}>all the way up</b>.
    </div>
  </div>
);

// L3 · tease next lesson, the Dripping Sink
const NextSink = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6" style={{ color: "#1e293b" }}>
    <div className="flex items-center gap-2 text-[34px]">💧🚰💧</div>
    <div className="text-center text-[18px] font-extrabold">Next: the <span style={{ color: "#3b82f6" }}>Dripping Sink</span></div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      What's that <b style={{ color: "#3b82f6" }}>dripping</b> sound? Dodge the drips next time!
    </div>
  </div>
);

// Animated "drag THIS block into place", the precise your-turn handover.
// A stationary CONTAINER (a hat, or a block with a slot) waits; the PIECE the
// child must drag glides in with a 👆 and SNAPS home. Mirrors the child's exact
// first move, no character, just the blocks, like the workspace they're about
// to touch. `indent` = the piece nests INSIDE the container (a loop / an if);
// otherwise it snaps UNDER it (a hat).
const TinyDrag: React.FC<{
  container: string; containerColor: string; containerDark: string;
  piece: string; pieceColor: string; pieceDark: string; indent?: boolean; caption?: string;
}> = ({ container, containerColor, containerDark, piece, pieceColor, pieceDark, indent, caption }) => {
  const C = 5200;
  return (
    <div className="h-full flex flex-col items-center justify-center" style={{ minHeight: 240 }}>
      <div style={{ position: "relative", width: 230 }}>
        <div style={{ background: containerColor, borderBottom: `4px solid ${containerDark}`, color: "#fff", fontWeight: 800, fontSize: 13, borderRadius: 12, padding: "9px 16px", width: 210 }}>{container}</div>
        <div style={{ marginLeft: indent ? 24 : 8, marginTop: 6, width: 168, height: 32, borderRadius: 9, animation: `td-slot ${C}ms linear infinite` }} aria-hidden />
        <div style={{ position: "absolute", left: indent ? 24 : 8, top: 52, width: 168, background: pieceColor, borderBottom: `3px solid ${pieceDark}`, color: "#fff", fontWeight: 800, fontSize: 12, borderRadius: 9, padding: "7px 12px", animation: `td-drag ${C}ms ease-in-out infinite` }} aria-hidden>
          {piece}
          <span style={{ position: "absolute", right: -12, bottom: -16, fontSize: 24, animation: `td-finger ${C}ms linear infinite` }}>👆</span>
        </div>
        <span style={{ position: "absolute", left: indent ? 20 : 4, top: 48, width: 176, height: 40, borderRadius: 10, border: "3px solid #10B981", opacity: 0, animation: `td-flash ${C}ms linear infinite` }} aria-hidden />
      </div>
      <div className="mt-3 text-[13px] font-extrabold" style={{ color: "#10b981", animation: `td-done ${C}ms linear infinite` }}>snap! ✓</div>
      {caption && <div className="mt-1.5 text-[13px] font-extrabold text-center px-3" style={{ color: "#5b6b56" }}>{caption}</div>}
      <style>{`
        @keyframes td-slot{0%,55%{border:2px dashed #94A3B8;background:rgba(148,163,184,.10)}60%,100%{border:2px dashed transparent;background:transparent}}
        @keyframes td-drag{0%,12%{transform:translate(148px,118px) rotate(4deg)}52%{transform:translate(0,0) rotate(0)}56%{transform:translate(0,-3px)}60%,100%{transform:translate(0,0)}}
        @keyframes td-finger{0%,60%{opacity:1}68%,100%{opacity:0}}
        @keyframes td-flash{0%,54%{opacity:0;transform:scale(1)}60%{opacity:1;transform:scale(1.05)}72%,100%{opacity:0;transform:scale(1.14)}}
        @keyframes td-done{0%,62%{opacity:0}70%,92%{opacity:1}100%{opacity:0}}
      `}</style>
    </div>
  );
};
// L3 · drop Move up INSIDE a Repeat (no flag, events come in L4)
const LoopYourTurn = () => <TinyDrag container="🔁 Repeat 4" containerColor="#0FBD8C" containerDark="#0a8f6a" piece="⬆️ Move up" pieceColor="#4EA1FF" pieceDark="#2f7fd6" indent caption="Your turn! Drop ⬆️ Move up inside Repeat" />;
// L7 · drop a Repeat INSIDE a Repeat
const NestYourTurn = () => <TinyDrag container="🔁 Repeat 2" containerColor="#0FBD8C" containerDark="#0a8f6a" piece="🔁 Repeat 3" pieceColor="#14b8a6" pieceDark="#0d9488" indent caption="Your turn! Drop a Repeat inside the Repeat" />;
// L7 story · a giant wall of leaves blocks the way home
const JungleWide = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#14532d,#052e16)", color: "#e2e8f0" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#166534", color: "#bbf7d0" }}>🌿 The leaf jungle</span>
    <div className="text-[30px] tracking-[0.25em] leading-tight">🍃🍃🍃🍃<br />🍃🍃🍃🍃<br />🍃🍃🍃🍃</div>
    <div className="flex items-center gap-2"><span style={{ fontSize: 32 }}>🐭</span><span style={{ fontSize: 26 }}>🐦</span></div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#a7f3d0" }}>A giant plant blocks the way home, rows and rows and rows of leaves.</div>
  </div>
);
// L7 story · climb ONE row, then across, over and over, the nested pattern
const LeafRows = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#dcfce7", color: "#166534" }}>🌿 Row by row</span>
    <div className="flex flex-col items-center gap-1 text-[13px] font-extrabold" style={{ color: "#166534" }}>
      <span>🍂 clear a row · ➡️ step over</span>
      <span>🍂 clear a row · ➡️ step over</span>
      <span>🍂 clear a row · ➡️ step over</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">The same thing, every row</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Clear a row, step over, again and again. A loop inside a loop does it all!</div>
  </div>
);
// L7 celebrate · up and over the whole leaf-wall
const ThroughLeaves = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#eafaf0,#d1f0dd)", color: "#14532d" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#bbf7d0", color: "#166534" }}>🎉 Through the leaves!</span>
    <div className="flex items-center gap-2">
      <span style={{ fontSize: 46, display: "inline-block", animation: "tl-climb 1s ease-in-out infinite" }}>🐭</span>
      <span style={{ fontSize: 38, display: "inline-block", animation: "tl-climb 1s ease-in-out infinite .1s" }}>🐦</span>
      <span style={{ fontSize: 24, marginLeft: 4 }}>🚪</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Through to the gate!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#3f6212" }}>One little nested loop wound along every row of the trail. Tiny and Pib reached the gate!</div>
    <style>{`@keyframes tl-climb{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
  </div>
);
// L8 your-landing (create) · your own loop + count, up the trail to the gate
const GreatStairs = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#1e293b,#334155)", color: "#e2e8f0" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#334155", color: "#c7d2fe" }}>🚪 The last stretch, your way</span>
    <div className="flex items-center gap-3 text-[24px]">
      <span>🐭</span>
      <span className="rounded-lg px-3 py-1 text-[13px] font-extrabold" style={{ background: "#7c2fce", color: "#fff" }}>🍞 4 / 4</span>
      <span>🚪</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Climb it your way!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#94a3b8" }}>Put a loop and the crumb count together to fill the Box to 4, then walk the trail up to the gate.</div>
  </div>
);
// ═══ Lesson 8 · "The Great Stairs" (combine) ═══
const PowersToolkit = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#ede9fe", color: "#6d28d9" }}>🎒 Every power you have learned</span>
    <div className="flex flex-wrap items-center justify-center gap-2 text-[13px] font-extrabold max-w-[440px]">
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#0FBD8C" }}>🔁 loop</span>
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#FF6680" }}>🤸 dodge</span>
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#a855f7" }}>👀 sneak</span>
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#F59E0B" }}>🍞 count</span>
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#14b8a6" }}>🌀 nest</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Pick the RIGHT two each stretch</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>The stone trail tests every trick. Each stretch, choose the two powers that fit and snap them together!</div>
  </div>
);
const AtTheDoor = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#eafaf0,#d1f0dd)", color: "#14532d" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#bbf7d0", color: "#166534" }}>🎉 Up the Great Stairs!</span>
    <div className="flex items-center gap-2">
      <span style={{ fontSize: 44, display: "inline-block", animation: "atd-b 1s ease-in-out infinite" }}>🐭</span>
      <span style={{ fontSize: 36, display: "inline-block", animation: "atd-b 1s ease-in-out infinite .1s" }}>🐦</span>
      <span style={{ fontSize: 32, marginLeft: 4 }}>🚪</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Every power, every landing!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#3f6212" }}>Loop, dodge, sneak, count, nest, Tiny and Pib used them all and climbed the whole staircase.</div>
    <style>{`@keyframes atd-b{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
  </div>
);
const OneMore = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#1e293b,#334155)", color: "#e2e8f0" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#334155", color: "#c7d2fe" }}>🏡 Almost home</span>
    <div className="flex items-center gap-2"><span style={{ fontSize: 30 }}>🐭</span><span style={{ fontSize: 24 }}>🐦</span><span style={{ fontSize: 18, opacity: 0.7, margin: "0 8px" }}>· · ·</span><span style={{ fontSize: 30 }}>🏡</span></div>
    <div className="text-center text-[18px] font-extrabold">One last stretch to go</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#94a3b8" }}>Home is in sight! But the last stretch needs TWO powers at once. Next time!</div>
  </div>
);
// ═══ Lesson 9 · "The Last Stretch" (synthesis) ═══
// L9-only · the final create step, dawn over the rooftops (was a night-garden palette)
const LastStretch = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#f6d4ac,#e58a63)", color: "#3a2418" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#fde4c8", color: "#b45309" }}>🌅 The last stretch</span>
    <div className="flex items-center gap-2"><span style={{ fontSize: 36 }}>🐭</span><span style={{ fontSize: 30 }}>🐦</span><span style={{ fontSize: 20, margin: "0 12px" }}>🏘️</span><span style={{ fontSize: 28 }}>🏡</span></div>
    <div className="text-center text-[18px] font-extrabold">So close to home</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#7c4a2a" }}>Just one stretch of rooftops left, and you build the whole sneak yourself.</div>
  </div>
);
const TwoPowers = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#e0e7ff", color: "#4338ca" }}>➕ Two powers at once</span>
    <div className="flex items-center gap-2 text-[13px] font-extrabold">
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#0FBD8C" }}>🔁 loop</span>
      <span className="text-[18px]">＋</span>
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#F59E0B" }}>🍞 count</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Snap two tricks together</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Loop AND count. Sneak AND react. Real coders combine their tools!</div>
  </div>
);
const HomeInSight = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#eafaf0,#d1f0dd)", color: "#14532d" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#bbf7d0", color: "#166534" }}>🎉 Home in sight!</span>
    <div className="flex items-center gap-2"><span style={{ fontSize: 44, display: "inline-block", animation: "his-b 1s ease-in-out infinite" }}>🐭</span><span style={{ fontSize: 36, display: "inline-block", animation: "his-b 1s ease-in-out infinite .1s" }}>🐦</span><span style={{ fontSize: 30, marginLeft: 4 }}>🏡</span></div>
    <div className="text-center text-[18px] font-extrabold">Two powers, one team!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#3f6212" }}>You combined your tools two at a time, and home is right there!</div>
    <style>{`@keyframes his-b{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
  </div>
);
const FrontDoor = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#1e293b,#334155)", color: "#e2e8f0" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#334155", color: "#c7d2fe" }}>🚪 The front door</span>
    <div className="flex items-center gap-2"><span style={{ fontSize: 34 }}>🐭</span><span style={{ fontSize: 28 }}>🐦</span><span style={{ fontSize: 34, marginLeft: 6 }}>🚪</span></div>
    <div className="text-center text-[18px] font-extrabold">The very last step home</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#94a3b8" }}>Tiny and Pib reach the front door. One last adventure, and it is ALL yours to build. Next time!</div>
  </div>
);
// ═══ Lesson 10 · "Home at Last" (capstone) ═══
const HomeAtLast = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#fef9c3,#fde68a)", color: "#78350f" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#fcd34d", color: "#78350f" }}>🏡 Home at last</span>
    <div className="flex items-center gap-2"><span style={{ fontSize: 46 }}>🐭</span><span style={{ fontSize: 38 }}>🐦</span><span style={{ fontSize: 32, marginLeft: 4 }}>🏡</span></div>
    <div className="text-center text-[18px] font-extrabold">Tiny and Pib made it home!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#92400e" }}>Safe and warm at last. Now it is YOUR turn to build an adventure of your own.</div>
  </div>
);
const YourAdventure = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#ede9fe", color: "#6d28d9" }}>✨ Your turn to build</span>
    <div className="flex flex-wrap items-center justify-center gap-2 text-[12px] font-extrabold max-w-[440px]">
      <span className="rounded-lg px-2 py-1 text-white" style={{ background: "#4EA1FF" }}>move</span>
      <span className="rounded-lg px-2 py-1 text-white" style={{ background: "#0FBD8C" }}>🔁 loop</span>
      <span className="rounded-lg px-2 py-1 text-white" style={{ background: "#a855f7" }}>if/else</span>
      <span className="rounded-lg px-2 py-1 text-white" style={{ background: "#F59E0B" }}>🍞 count</span>
      <span className="rounded-lg px-2 py-1 text-white" style={{ background: "#14b8a6" }}>🌀 nest</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Every block is yours now</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Use any power you like to make Tiny do something brand new. You are the coder!</div>
  </div>
);
const CoderCertificate = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6" style={{ background: "linear-gradient(160deg,#fef9c3,#fde68a)", color: "#78350f" }}>
    <span className="text-[46px]" style={{ display: "inline-block", animation: "cc-pop 1.6s ease-in-out infinite" }}>🏅</span>
    <div className="text-center text-[20px] font-black">You're a Coder!</div>
    <div className="flex items-center gap-2"><span style={{ fontSize: 30 }}>🐭</span><span style={{ fontSize: 26 }}>🐦</span></div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#92400e" }}>Commands, loops, events, if and else, variables, nested loops, you learned them all!</div>
    <style>{`@keyframes cc-pop{0%,100%{transform:scale(1)}50%{transform:scale(1.14)}}`}</style>
  </div>
);
const KeepCoding = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#1e293b,#334155)", color: "#e2e8f0" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#334155", color: "#c7d2fe" }}>🚀 Keep going</span>
    <div className="text-[40px]">🐭🐦✨</div>
    <div className="text-center text-[18px] font-extrabold">The adventures never stop</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#94a3b8" }}>You can build anything now. What will you and Tiny make next?</div>
  </div>
);

// ═══ Lesson 4 · "Dodge the Drips" (events) ═══
// The green flag is the GO signal, code tucked under it runs.
const EvFlag = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">The green flag is a <span style={{ color: "#10b981" }}>when</span> 🟢</div>
    <div className="flex flex-col items-center gap-1.5">
      <span style={{ background: "#ff9f43", color: "#fff", fontWeight: 800, padding: "7px 16px", borderRadius: 12, fontSize: 13, boxShadow: "0 3px 0 #e07f1e" }}>when 🟢 clicked</span>
      <span style={{ background: "#4EA1FF", color: "#fff", fontWeight: 800, padding: "5px 16px", borderRadius: 10, fontSize: 12 }}>➡️ Move</span>
      <span style={{ fontSize: 44, marginTop: 4, display: "inline-block", animation: "tn-go 1.2s ease-in-out infinite" }}>🐭</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>WHEN the flag is clicked, the code under it runs and Tiny walks. Green flag = <b>GO</b>!</div>
    <style>{`@keyframes tn-go{0%,100%{transform:translateX(0)}50%{transform:translateX(12px)}}`}</style>
  </div>
);
// tap the sprite → it reacts right now (dodge)
const EvTap = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">A new event: <span style={{ color: "#4EA1FF" }}>when 💧 a drip</span></div>
    <div className="flex items-center gap-3">
      <span style={{ fontSize: 30, display: "inline-block", animation: "tn-tap 1.1s ease-in-out infinite" }}>💧</span>
      <span style={{ background: "#ff9f43", color: "#fff", fontWeight: 800, padding: "6px 12px", borderRadius: 10, fontSize: 12 }}>when a drip</span>
      <span style={{ fontSize: 20, color: "#9aa3c7" }}>→</span>
      <span style={{ fontSize: 44, display: "inline-block", animation: "tn-hopaside 1.1s ease-in-out infinite" }}>🐭</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>WHEN Tiny reaches a drip, he hops on his OWN. The drip is the <b>signal</b>, hop is the <b>action</b>, no tapping!</div>
    <style>{`@keyframes tn-tap{0%,100%{transform:translateY(0)}50%{transform:translateY(5px)}}@keyframes tn-hopaside{0%,100%{transform:translateX(0)}50%{transform:translateX(14px) rotate(8deg)}}`}</style>
  </div>
);
// L4 · a SECOND event, when clutter, jump over it (a new signal, its own rule)
const EvClutter = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">A second event: <span style={{ color: "#f59e0b" }}>when 🪥 clutter</span></div>
    <div className="flex items-center gap-3">
      <span style={{ fontSize: 30, display: "inline-block", animation: "tn-tap 1.1s ease-in-out infinite" }}>🪥</span>
      <span style={{ background: "#ff9f43", color: "#fff", fontWeight: 800, padding: "6px 12px", borderRadius: 10, fontSize: 12 }}>when clutter</span>
      <span style={{ fontSize: 20, color: "#9aa3c7" }}>→</span>
      <span style={{ fontSize: 44, display: "inline-block", animation: "tn-jumpover 1.1s ease-in-out infinite" }}>🐭</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>A NEW signal needs its OWN rule. WHEN Tiny reaches clutter, he jumps over it, every time!</div>
    <style>{`@keyframes tn-jumpover{0%,100%{transform:translateY(0)}45%{transform:translateY(-14px)}}`}</style>
  </div>
);
// real-life: a signal starts an action
const EvLife = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">A <span style={{ color: "#ff9f43" }}>signal</span> starts an action!</div>
    <div className="flex items-center gap-4">
      <div className="flex flex-col items-center gap-0.5"><span className="text-[30px]">🔔</span><span className="text-[11px] font-bold" style={{ color: "#64748b" }}>bell rings</span></div>
      <span style={{ fontSize: 18, color: "#8839ef" }}>→</span>
      <div className="flex flex-col items-center gap-0.5"><span className="text-[30px]">🙋</span><span className="text-[11px] font-bold" style={{ color: "#64748b" }}>you answer</span></div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      The bell rings, YOU answer. A signal, then an action, that's an <b style={{ color: "#ff9f43" }}>event</b>!
    </div>
  </div>
);
// L4 · snap Move UNDER the green-flag hat (events introduced here)
const EvYourTurn = () => <TinyDrag container="when 🟢 clicked" containerColor="#ff9f43" containerDark="#e07f1e" piece="➡️ move" pieceColor="#4EA1FF" pieceDark="#2f7fd6" caption="Your turn! Stack ➡️ move blocks to the flag" />;
// L4 · attach a SEPARATE 'when tapped' rule, drop hop aside under the tap hat
const EvTapYourTurn = () => <TinyDrag container="💧 when a drip" containerColor="#ff9f43" containerDark="#e07f1e" piece="🤸 hop aside" pieceColor="#06b6d4" pieceDark="#0891b2" caption="Your turn! Drop 🤸 hop aside in when 💧 a drip" />;
// L4 · the mental model, an event = WHEN this happens → DO that
const EvRule = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">An event = <span style={{ color: "#ff9f43" }}>when this</span> → <span style={{ color: "#4EA1FF" }}>do that</span></div>
    <div className="flex items-center gap-5">
      <div className="flex flex-col items-center gap-1">
        <span style={{ fontSize: 46, display: "inline-block", animation: "evr-when 1.6s ease-in-out infinite" }}>🔔</span>
        <span className="text-[12px] font-extrabold" style={{ color: "#ff9f43" }}>WHEN this</span>
      </div>
      <span style={{ fontSize: 26, color: "#8839ef" }}>→</span>
      <div className="flex flex-col items-center gap-1">
        <span style={{ fontSize: 46, display: "inline-block", animation: "evr-do 1.6s ease-in-out infinite" }}>🐭</span>
        <span className="text-[12px] font-extrabold" style={{ color: "#4EA1FF" }}>DO that</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>When <b>this</b> happens, do <b>that</b>. Code can wait for a signal, then act!</div>
    <style>{`@keyframes evr-when{0%,100%{transform:scale(1)}40%{transform:scale(1.2)}}@keyframes evr-do{0%,52%{transform:translateX(0)}70%{transform:translateX(12px)}86%,100%{transform:translateX(0)}}`}</style>
  </div>
);
// L4 · two rules run together, each with its own WHEN
const EvTwo = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">Two events, each its own <span style={{ color: "#ff9f43" }}>signal</span></div>
    <div className="flex items-start gap-7">
      <div className="flex flex-col gap-1 items-start">
        <span style={{ background: "#ff9f43", color: "#fff", fontWeight: 800, padding: "5px 11px", borderRadius: 9, fontSize: 12, display: "inline-block", animation: "evt-a 2s ease-in-out infinite" }}>💧 drip</span>
        <span style={{ background: "#06b6d4", color: "#fff", fontWeight: 800, padding: "4px 11px", borderRadius: 8, fontSize: 11, marginLeft: 12 }}>🤸 hop</span>
      </div>
      <div className="flex flex-col gap-1 items-start">
        <span style={{ background: "#ff9f43", color: "#fff", fontWeight: 800, padding: "5px 11px", borderRadius: 9, fontSize: 12, display: "inline-block", animation: "evt-b 2s ease-in-out infinite 1s" }}>🪥 clutter</span>
        <span style={{ background: "#9966FF", color: "#fff", fontWeight: 800, padding: "4px 11px", borderRadius: 8, fontSize: 11, marginLeft: 12 }}>⤴️ jump</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Both rules run together. Each waits for its OWN signal and fires every time!</div>
    <style>{`@keyframes evt-a{0%,100%{filter:brightness(1)}18%{filter:brightness(1.4)}}@keyframes evt-b{0%,100%{filter:brightness(1)}18%{filter:brightness(1.4)}}`}</style>
  </div>
);
// L4 reflect · events are everywhere (real-life montage)
const EvEverywhere = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">Events are <span style={{ color: "#8839ef" }}>everywhere</span>! 🔔</div>
    <div className="flex items-start gap-8">
      <div className="flex flex-col items-center gap-0.5">
        <span style={{ fontSize: 34, display: "inline-block", animation: "eve-a 2.2s ease-in-out infinite" }}>🔔</span>
        <span style={{ fontSize: 16, color: "#8839ef" }}>↓</span>
        <span style={{ fontSize: 30 }}>🚪</span>
        <span className="text-[11px] font-bold" style={{ color: "#94a3b8" }}>ring → open</span>
      </div>
      <div className="flex flex-col items-center gap-0.5">
        <span style={{ fontSize: 34, display: "inline-block", animation: "eve-a 2.2s ease-in-out infinite .8s" }}>⏰</span>
        <span style={{ fontSize: 16, color: "#8839ef" }}>↓</span>
        <span style={{ fontSize: 30 }}>🙋</span>
        <span className="text-[11px] font-bold" style={{ color: "#94a3b8" }}>beep → wake</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Doorbell rings, you open. Alarm beeps, you wake. <b>When this → do that</b>!</div>
    <style>{`@keyframes eve-a{0%,100%{transform:scale(1)}30%{transform:scale(1.2)}}`}</style>
  </div>
);
// L4 story · Tiny climbs the stairs and finds the leaky sink (the L3 drip!)
// Interim CSS setting-scene, bathroom wall → wooden counter → basin, filling
// the whole card so it reads as a place, not scattered emoji. (Art candidate.)
const SinkArrive = () => (
  <Frame bg="#e6f2fb">
    <div aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#eef6fd 0%,#dcecf8 56%,#c79a63 56%,#b9884f 65%,#aecbe2 65%,#8fb4d4 100%)" }} />
    <div aria-hidden style={{ position: "absolute", top: "8%", right: "9%", fontSize: 22, opacity: 0.8 }}>🌙</div>
    {/* faucet mounted on the wall, leaking onto the counter */}
    <div aria-hidden style={{ position: "absolute", top: "5%", left: "50%", transform: "translateX(-50%)", fontSize: 58, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.2))" }}>🚰</div>
    <span aria-hidden style={{ position: "absolute", top: "29%", left: "40%", fontSize: 26, animation: "sa-drip 1.7s ease-in infinite" }}>💧</span>
    <span aria-hidden style={{ position: "absolute", top: "29%", left: "58%", fontSize: 26, animation: "sa-drip 1.7s ease-in infinite .7s" }}>💧</span>
    {/* the door on the far side of the counter = the only way on */}
    <span aria-hidden style={{ position: "absolute", right: "7%", bottom: "37%", fontSize: 48, filter: "drop-shadow(0 2px 3px rgba(0,0,0,.25))" }}>🚪</span>
    {/* creaky stairs rising to the counter, Tiny climbing up */}
    <div aria-hidden style={{ position: "absolute", bottom: "35%", left: "6%", display: "flex", alignItems: "flex-end", gap: 3 }}>
      <span style={{ width: 18, height: 16, background: "#b98c52", borderRadius: 2 }} />
      <span style={{ width: 18, height: 30, background: "#956c34", borderRadius: 2 }} />
    </div>
    <span aria-hidden style={{ position: "absolute", bottom: "37%", left: "20%", fontSize: 44, display: "inline-block", animation: "sa-hop 1.3s ease-in-out infinite" }}>🐭</span>
    <Cap color="#1e40af">Up the stairs to the sink!</Cap>
    <style>{`@keyframes sa-drip{0%{transform:translateY(0);opacity:.3}45%{opacity:1}100%{transform:translateY(46px);opacity:0}}@keyframes sa-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
  </Frame>
);
// L4 story · step under a falling drip → SPLASH
const SinkSplash = () => (
  <Frame bg="#dceafe">
    <div style={{ position: "absolute", top: 22, fontSize: 26, animation: "ss-fall 1.9s ease-in infinite" }}>💧</div>
    <div style={{ fontSize: 50 }}>🐭</div>
    <div style={{ position: "absolute", fontSize: 42, animation: "ss-splash 1.9s ease-in infinite" }}>💦</div>
    <Cap color="#2563eb">Step under a drip, SPLASH!</Cap>
    <style>{`@keyframes ss-fall{0%,40%{transform:translateY(-42px);opacity:0}45%{opacity:1}68%{transform:translateY(26px);opacity:1}72%,100%{opacity:0}}@keyframes ss-splash{0%,70%{opacity:0;transform:scale(.4)}76%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.3)}}`}</style>
  </Frame>
);
// L4 unplugged · teacher claps (signal) → kids jump (action) = an event
const ClapJump = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: "#fff0dd", color: "#b4631e" }}>✋ No screen, stand up!</span>
    <div className="text-center text-[20px] font-extrabold leading-snug">Wait for the <span style={{ color: "#f59e0b" }}>clap</span>… then JUMP!</div>
    <div className="flex items-center gap-5">
      <div className="flex flex-col items-center gap-1">
        <span style={{ fontSize: 42, display: "inline-block", animation: "cj-clap 1.1s ease-in-out infinite" }}>🙌</span>
        <span className="text-[12px] font-extrabold" style={{ color: "#b4631e" }}>CLAP</span>
      </div>
      <span style={{ fontSize: 24, color: "#f59e0b" }}>→</span>
      <div className="flex flex-col items-center gap-1">
        <span style={{ fontSize: 42, display: "inline-block", animation: "cj-jump 1.1s ease-in-out infinite" }}>🤸</span>
        <span className="text-[12px] font-extrabold" style={{ color: "#b4631e" }}>JUMP</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>The clap is the <b>signal</b>, the jump is the <b>action</b>. That's an event!</div>
    <style>{`@keyframes cj-clap{0%,45%{transform:scale(1)}55%{transform:scale(1.2)}70%,100%{transform:scale(1)}}@keyframes cj-jump{0%,55%{transform:translateY(0)}72%{transform:translateY(-16px)}88%,100%{transform:translateY(0)}}`}</style>
  </div>
);
// L4 create · you build BOTH rules, the flag walk AND the tap dodge
const EvBuildBoth = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">Build <span style={{ color: "#4f46e5" }}>BOTH</span> rules yourself!</div>
    <div className="flex items-start gap-5">
      <div className="flex flex-col gap-1 items-start">
        <span style={{ background: "#ff9f43", color: "#fff", fontWeight: 800, padding: "5px 10px", borderRadius: 9, fontSize: 11 }}>when 🟢</span>
        <span style={{ background: "#4EA1FF", color: "#fff", fontWeight: 800, padding: "4px 10px", borderRadius: 8, fontSize: 11, marginLeft: 10 }}>➡️ move</span>
      </div>
      <div className="flex flex-col gap-1 items-start">
        <span style={{ background: "#ff9f43", color: "#fff", fontWeight: 800, padding: "5px 10px", borderRadius: 9, fontSize: 11 }}>💧 drip</span>
        <span style={{ background: "#06b6d4", color: "#fff", fontWeight: 800, padding: "4px 10px", borderRadius: 8, fontSize: 11, marginLeft: 10, display: "inline-block", animation: "ebb-pulse 1.2s ease-in-out infinite" }}>🤸 hop</span>
      </div>
      <div className="flex flex-col gap-1 items-start">
        <span style={{ background: "#ff9f43", color: "#fff", fontWeight: 800, padding: "5px 10px", borderRadius: 9, fontSize: 11 }}>🪥 clutter</span>
        <span style={{ background: "#9966FF", color: "#fff", fontWeight: 800, padding: "4px 10px", borderRadius: 8, fontSize: 11, marginLeft: 10 }}>⤴️ jump</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>A rule for the flag, the drips, AND the clutter. Three whens, one dash!</div>
    <style>{`@keyframes ebb-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.09)}}`}</style>
  </div>
);
// L4 celebrate · Tiny hops to the door, dry
const SinkCrossed = () => (
  <Frame bg="#eafaf0">
    <div style={{ position: "absolute", top: 22, fontSize: 22 }}>🎉</div>
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span style={{ fontSize: 46, display: "inline-block", animation: "sc-hop 1s ease-in-out infinite" }}>🐭</span>
      <span style={{ fontSize: 18, color: "#94a3b8" }}>→</span>
      <span style={{ fontSize: 40 }}>🚪</span>
    </div>
    <Cap color="#2f7d3a">Across the sink, not one splash!</Cap>
    <style>{`@keyframes sc-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}`}</style>
  </Frame>
);
// L4 cliffhanger · a cat shadow slinks across the wall → L5
const CatShadow = () => (
  <Frame bg="#1e293b">
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "36%", background: "#0f172a" }} />
    <span style={{ fontSize: 58, display: "inline-block", filter: "brightness(0) opacity(0.5)", animation: "cshadow-slink 3.2s ease-in-out infinite" }}>🐈</span>
    <div style={{ position: "absolute", top: 26, right: 34, fontSize: 20, animation: "cshadow-eyes 2.6s ease-in-out infinite" }}>👀</div>
    <Cap color="#cbd5e1">A shadow slinks by… the cat!</Cap>
    <style>{`@keyframes cshadow-slink{0%,100%{transform:translateX(-38px)}50%{transform:translateX(38px)}}@keyframes cshadow-eyes{0%,60%{opacity:0}72%,100%{opacity:1}}`}</style>
  </Frame>
);

// ═══ Lesson 5 · "Past the Cat" (conditionals) ═══
// look first, is the cat watching?
const DecLook = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">First, <span style={{ color: "#7c3aed" }}>sense</span>: is the cat looking?</div>
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <span style={{ fontSize: 60 }}>🐭</span>
      <span style={{ fontSize: 30, animation: "tn-look 1.3s ease-in-out infinite" }}>👀</span>
      <span style={{ fontSize: 66 }}>🐱</span>
      <span style={{ fontSize: 34 }}>❓</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Tiny asks a yes-or-no question before he moves: is the cat looking?</div>
    <style>{`@keyframes tn-look{0%,100%{transform:translateX(0)}50%{transform:translateX(6px)}}`}</style>
  </div>
);
// if looking → hold still, else → move
const DecIfElse = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Ask, then <span style={{ color: "#ec4899" }}>decide</span>!</div>
    <div className="flex flex-col gap-1.5 rounded-xl px-3 py-2.5" style={{ background: "#fce7f3", border: "2px solid #ec4899" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#ec4899" }}>❓ IF cat looking</span>
      <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#f59e0b" }}>🙈 Hold still</span>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#ec4899" }}>ELSE</span>
      <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>➡️ Move right</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      IF the cat looks, hold still (freeze, stay put). ELSE, move on!
    </div>
  </div>
);
// L5 · the creaky-board decision, if the board squeaks, hop it; else step
const DecCreaky = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Listen for the <span style={{ color: "#ec4899" }}>creak</span>!</div>
    <div className="flex flex-col gap-1.5 rounded-xl px-3 py-2.5" style={{ background: "#fce7f3", border: "2px solid #ec4899" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#ec4899" }}>❓ IF 🎵 board creaky</span>
      <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#9b6bff" }}>⤴️ Jump over</span>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#ec4899" }}>ELSE</span>
      <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>➡️ Move</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      IF the board squeaks, hop over it. ELSE, step forward!
    </div>
  </div>
);
// L5 · the weave decision, safe step goes right, then up (2-D staircase)
const DecWeave = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Sneak up <span style={{ color: "#ec4899" }}>and</span> across ↗️</div>
    <div className="flex flex-col gap-1.5 rounded-xl px-3 py-2.5" style={{ background: "#eef2ff", border: "2px solid #6366f1" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#ec4899" }}>❓ IF 👀 cat looking</span>
      <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#f59e0b" }}>🙈 Hold still</span>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#ec4899" }}>ELSE</span>
      <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>➡️ Move right, then ⬆️ up</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      Pib is in the corner, so each safe step goes right, then up!
    </div>
  </div>
);
// real-life if-then
const DecLife = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">You <span style={{ color: "#ec4899" }}>decide</span> every day!</div>
    <div className="flex items-center gap-5">
      <div className="flex items-center gap-1.5"><span className="text-[26px]">🌧️</span><span style={{ fontSize: 16, color: "#8839ef" }}>→</span><span className="text-[26px]">☂️</span></div>
      <div className="flex items-center gap-1.5"><span className="text-[26px]">🔴</span><span style={{ fontSize: 16, color: "#8839ef" }}>→</span><span className="text-[26px]">✋</span></div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      IF it rains, take an umbrella. IF the light's red, stop. That's a <b style={{ color: "#ec4899" }}>decision</b>!
    </div>
  </div>
);
// L5 · drop the "cat looking?" sensor INTO the if…else block
const DecYourTurn = () => <TinyDrag container="❓ if … else" containerColor="#ec4899" containerDark="#be2d78" piece="👀 cat is looking" pieceColor="#a855f7" pieceDark="#7c2fce" indent caption="Your turn! Drop 👀 cat is looking in the if…else" />;
// L5 story · the cat is awake and has Pib cornered
const CatGuard = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#1e293b,#0f172a)", color: "#e2e8f0" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#334155", color: "#fca5a5" }}>👀 The cat is WIDE awake</span>
    <div className="flex items-end gap-6">
      <span style={{ fontSize: 88, display: "inline-block", animation: "cg-breathe 3s ease-in-out infinite" }}>🐱</span>
      <span style={{ fontSize: 40, display: "inline-block", animation: "cg-tremble 0.5s ease-in-out infinite" }}>🐦</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">The cat has Pib cornered!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#94a3b8" }}>Tiny must sneak past to free Pib, one careful step at a time.</div>
    <style>{`@keyframes cg-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}@keyframes cg-tremble{0%,100%{transform:translateX(0)}25%{transform:translateX(-1.5px)}75%{transform:translateX(1.5px)}}`}</style>
  </div>
);
// L5 story · the blink rhythm changes, look every step
const CatBlink = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#e0e7ff", color: "#4338ca" }}>The blinks change every time</span>
    <span style={{ fontSize: 68 }}>🐱</span>
    <div className="flex gap-5 text-[15px] font-extrabold">
      <span style={{ color: "#d20f39", display: "inline-block", animation: "cb-red 2.4s ease-in-out infinite" }}>👀 LOOK</span>
      <span style={{ color: "#40a02b", display: "inline-block", animation: "cb-green 2.4s ease-in-out infinite" }}>😑 SHUT</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Look, then decide, every step!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>You can't guess the rhythm, so Tiny checks the cat before every single move.</div>
    <style>{`@keyframes cb-red{0%,40%{opacity:1;transform:scale(1.12)}50%,100%{opacity:.3;transform:scale(1)}}@keyframes cb-green{0%,45%{opacity:.3;transform:scale(1)}55%,100%{opacity:1;transform:scale(1.12)}}`}</style>
  </div>
);
// L5 unplugged · red light / green light
const RedLight = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Look first, then <span style={{ color: "#40a02b" }}>go</span> or <span style={{ color: "#d20f39" }}>freeze</span>!</div>
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
        <span style={{ fontSize: 46, display: "inline-block", animation: "rl-red 2.2s ease-in-out infinite" }}>🔴</span>
        <span style={{ fontSize: 12, fontWeight: 800, color: "#d20f39" }}>FREEZE</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
        <span style={{ fontSize: 46, display: "inline-block", animation: "rl-green 2.2s ease-in-out infinite" }}>🟢</span>
        <span style={{ fontSize: 12, fontWeight: 800, color: "#40a02b" }}>GO</span>
      </div>
      <span style={{ fontSize: 52, display: "inline-block", animation: "rl-kid 2.2s ease-in-out infinite" }}>🧍</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Red means freeze, green means go. LOOK first, then decide!</div>
    <style>{`@keyframes rl-red{0%,45%{opacity:1;transform:scale(1.12)}55%,100%{opacity:.25;transform:scale(1)}}@keyframes rl-green{0%,45%{opacity:.25;transform:scale(1)}55%,100%{opacity:1;transform:scale(1.12)}}@keyframes rl-kid{0%,45%{transform:translateX(0)}55%,100%{transform:translateX(10px)}}`}</style>
  </div>
);
// L5 · loop the decision, if/else inside a repeat, checks every step
const DecLoop = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Loop the <span style={{ color: "#4f46e5" }}>decision</span>, every step</div>
    <div className="flex flex-col gap-1.5 rounded-xl px-3 py-2.5" style={{ background: "#eef2ff", border: "2px solid #6366f1" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#0FBD8C" }}>🔁 keep going</span>
      <span className="ml-3 rounded px-3 py-1 text-white font-bold text-[11px] self-start" style={{ background: "#8839ef", display: "inline-block", animation: "dl-pulse 1.6s ease-in-out infinite" }}>❓ if 🐱 looks → hold still · else → move</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>Keep going, so Tiny checks and acts every single step.</div>
    <style>{`@keyframes dl-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}`}</style>
  </div>
);
// L5 celebrate · Tiny reaches Pib at last
const FreePib = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#eafaf0,#d1f0dd)", color: "#14532d" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#bbf7d0", color: "#166534" }}>🎉 You made it!</span>
    <div className="flex items-center gap-3">
      <span style={{ fontSize: 76, display: "inline-block", animation: "fp-hug 1.2s ease-in-out infinite" }}>🐭</span>
      <span style={{ fontSize: 62, display: "inline-block", animation: "fp-hug 1.2s ease-in-out infinite .1s" }}>🐦</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Tiny found Pib, at last!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#3f6212" }}>You looked, you decided, and you sneaked past the cat every step to rescue your friend.</div>
    <style>{`@keyframes fp-hug{0%,100%{transform:translateX(0)}50%{transform:translateX(4px) scale(1.06)}}`}</style>
  </div>
);
// L5 cliffhanger · out to the garden together, into L6
const CatEscape = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#1e293b,#334155)", color: "#e2e8f0" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#334155", color: "#c7d2fe" }}>🌙 Free at last</span>
    <div className="flex items-center gap-3">
      <span style={{ fontSize: 60, display: "inline-block", animation: "ce-walk 1.1s ease-in-out infinite" }}>🐭</span>
      <span style={{ fontSize: 50, display: "inline-block", animation: "ce-walk 1.1s ease-in-out infinite .2s" }}>🐦</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Out to the garden, together!</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#94a3b8" }}>But home is far and Tiny's tummy is rumbling… the next adventure is only just beginning.</div>
    <style>{`@keyframes ce-walk{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}`}</style>
  </div>
);

// ═══ Lesson 6 · "Crumbs for the Road" (variables) ═══
// a variable is a labelled box that holds a number
const VarBox = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">A box that holds a <span style={{ color: "#a855f7" }}>number</span></div>
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-col items-center rounded-2xl px-7 py-3 text-white" style={{ background: "#a855f7", boxShadow: "0 5px 0 #7c2fce" }}>
        <span className="text-[12px] font-extrabold" style={{ opacity: 0.9 }}>Crumbs</span>
        <span className="text-[40px] font-black" style={{ display: "inline-block", animation: "vb-pop 1.8s ease-in-out infinite" }}>0</span>
      </div>
      <span className="text-[30px]">🐭</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      A variable is a box that <b style={{ color: "#a855f7" }}>remembers</b> a number. Ours starts at 0.
    </div>
    <style>{`@keyframes vb-pop{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}`}</style>
  </div>
);
// collect a crumb → the number grows
const VarCount = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Add 1, the box <span style={{ color: "#a855f7" }}>grows</span>!</div>
    <div className="flex items-center gap-3">
      <span className="text-[26px]">🫓</span>
      <span style={{ fontSize: 18, color: "#8839ef" }}>→</span>
      <div className="flex items-center gap-1 text-[15px] font-extrabold">
        <span className="rounded px-2 py-1 text-white" style={{ background: "#a855f7" }}>0</span>
        <span style={{ color: "#94a3b8" }}>→</span>
        <span className="rounded px-2 py-1 text-white" style={{ background: "#a855f7" }}>1</span>
        <span style={{ color: "#94a3b8" }}>→</span>
        <span className="rounded px-2 py-1 text-white" style={{ background: "#a855f7" }}>2</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Stand on a crumb and <b style={{ color: "#a855f7" }}>add 1</b>, the crumb is gone and the box climbs by one.
    </div>
  </div>
);
// real-life counters
const VarLife = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">You <span style={{ color: "#a855f7" }}>count</span> every day!</div>
    <div className="flex items-center gap-5 text-[30px]">
      <div className="flex flex-col items-center gap-0.5"><span>🏆</span><span className="text-[11px] font-bold" style={{ color: "#64748b" }}>score</span></div>
      <div className="flex flex-col items-center gap-0.5"><span>🕯️</span><span className="text-[11px] font-bold" style={{ color: "#64748b" }}>candles</span></div>
      <div className="flex flex-col items-center gap-0.5"><span>✋</span><span className="text-[11px] font-bold" style={{ color: "#64748b" }}>fingers</span></div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Points, candles, fingers, a number you keep and add to is a <b style={{ color: "#a855f7" }}>variable</b>.
    </div>
  </div>
);
// L6 · snap "🍞 add 1 to Crumbs" after Move right, the guided step's first
// build (the loop comes later, in loop-to-gather)
const VarYourTurn = () => <TinyDrag container="➡️ Move right" containerColor="#4EA1FF" containerDark="#2b6cb0" piece="🍞 add 1 to Crumbs" pieceColor="#a855f7" pieceDark="#7c2fce" caption="Your turn! Snap 🍞 add 1 to Crumbs after Move right" />;
// L6 story · Tiny + Pib set out across the vast garden, a hedgehog blocks the gate
const GardenWide = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#1e293b,#0f2818)", color: "#e2e8f0" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#14532d", color: "#bbf7d0" }}>🌿 The giant garden</span>
    <div className="flex items-end gap-1">
      <span style={{ fontSize: 40, display: "inline-block", animation: "gw-walk 1.2s ease-in-out infinite" }}>🐭</span>
      <span style={{ fontSize: 32, display: "inline-block", animation: "gw-walk 1.2s ease-in-out infinite .15s" }}>🐦</span>
      <span style={{ fontSize: 20, margin: "0 14px", opacity: 0.7 }}>🌿🌿🌿</span>
      <span style={{ fontSize: 30 }}>🚪</span><span style={{ fontSize: 22 }}>🦔</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">The long way home</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#94a3b8" }}>Tiny and Pib are out at last, but home is far and a sleepy hedgehog blocks the gate.</div>
    <style>{`@keyframes gw-walk{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}`}</style>
  </div>
);
// L6 story · crumbs feed the gate-keeper, add 1 per crumb to feed it enough
const CrumbsEnergy = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#fef3c7", color: "#92400e" }}>🍞 Crumbs feed the gate-keeper</span>
    <div className="flex items-center gap-2 text-[15px] font-extrabold">
      <span className="text-[28px]">🍞</span><span style={{ color: "#94a3b8" }}>→</span>
      <div className="flex flex-col items-center rounded-xl px-4 py-1 text-white" style={{ background: "#a855f7" }}><span className="text-[10px]">Crumbs</span><span className="text-[18px] font-black">+1</span></div>
      <span style={{ color: "#94a3b8" }}>→</span><span className="text-[26px]">🦔</span><span className="text-[18px]">✨</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Fill the box, feed the gate-keeper</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Every crumb, add 1 to the Crumbs box. Feed the hedgehog enough and it trundles aside.</div>
  </div>
);
// L6 celebrate · box full, gate-keeper fed and moves aside, Tiny + Pib through
const BasketFull = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Fill it <span style={{ color: "#a855f7" }}>your</span> way!</div>
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-col items-center rounded-2xl px-7 py-3 text-white" style={{ background: "#a855f7", boxShadow: "0 5px 0 #7c2fce" }}>
        <span className="text-[12px] font-extrabold" style={{ opacity: 0.9 }}>Crumbs</span>
        <span className="text-[40px] font-black" style={{ display: "inline-block", animation: "bf-pop 1.8s ease-in-out infinite" }}>4</span>
      </div>
      <div className="flex items-center gap-2">
        <span style={{ fontSize: 32, display: "inline-block", animation: "bf-bounce 1s ease-in-out infinite" }}>🐭</span>
        <span style={{ fontSize: 26, display: "inline-block", animation: "bf-bounce 1s ease-in-out infinite .1s" }}>🐦</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Fill the Crumbs box to the number the gate-keeper needs, <b style={{ color: "#a855f7" }}>your</b> way, a loop or one block at a time.
    </div>
    <style>{`@keyframes bf-pop{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}@keyframes bf-bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
  </div>
);
// L6 cliffhanger · a wall of leaves, rows and rows, into L7 (nested loops)
const LeafJungle = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ background: "linear-gradient(160deg,#14532d,#052e16)", color: "#e2e8f0" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#166534", color: "#bbf7d0" }}>🌿 A wall of leaves</span>
    <div className="text-[32px] tracking-[0.3em]">🍃🍃🍃🍃</div>
    <div className="flex items-center gap-2"><span style={{ fontSize: 34 }}>🐭</span><span style={{ fontSize: 28 }}>🐦</span></div>
    <div className="text-center text-[18px] font-extrabold">Rows and rows to climb</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#a7f3d0" }}>The path ahead is a thick jungle of leaves. How will Tiny get through? Next time!</div>
  </div>
);

// ─── Lesson 1 · non-image slides that were bare text, now designed scenes ───
// L1 story · the giant house with ONE lit window, the only light to follow.
// (Replaces slide-2.png, whose art shows Pib waiting at a door, contradicts
// the "Pib is lost, follow the light" premise. No Pib visible here.)
const HouseLight = () => (
  <Frame bg="#141a2e">
    <div style={{ position: "absolute", top: 20, right: 38, fontSize: 20, opacity: 0.7 }}>🌙</div>
    <div style={{ position: "relative", fontSize: 74, lineHeight: 1 }}>
      🏠
      <span style={{ position: "absolute", top: "40%", left: "45%", width: 11, height: 13, borderRadius: 2, background: "#ffd23f", boxShadow: "0 0 12px 4px rgba(255,210,63,0.85)", animation: "hl-glow 2s ease-in-out infinite" }} />
    </div>
    <div style={{ position: "absolute", bottom: 26, left: 28, fontSize: 26, display: "inline-block", animation: "hl-hop 1.4s ease-in-out infinite" }}>🐭</div>
    <Cap color="#cbd5e1">One light to follow!</Cap>
    <style>{`@keyframes hl-glow{0%,100%{opacity:.55}50%{opacity:1}}@keyframes hl-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}`}</style>
  </Frame>
);
// (Only true story photos stay as image slides; everything else is a component.)

// wrap-up beat 1 · "A command is one exact instruction"
const RecapCommand = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">
      A <span style={{ color: "#4EA1FF" }}>command</span> is one exact instruction
    </div>
    <div className="flex items-center gap-3">
      <div className="flex flex-col gap-1.5">
        <span className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>➡️ Move</span>
        <span className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#9b6bff" }}>⤴️ Jump</span>
        <span className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#ff9f43" }}>📣 Call</span>
      </div>
      <span className="text-[18px]" style={{ color: "#94a3b8" }}>→</span>
      <span style={{ fontSize: 46, display: "inline-block", animation: "rc-hop 1.4s ease-in-out infinite" }}>🐭</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      One command tells Tiny to do <b>one thing</b>. Move, Jump, or Call, one at a time.
    </div>
    <style>{`@keyframes rc-hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-8px)}}`}</style>
  </div>
);

// wrap-up beat 3 · "You can build a program and draw with it"
const RecapBuildDraw = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">
      You <span style={{ color: "#8839ef" }}>build</span> and <span style={{ color: "#8839ef" }}>draw</span> with blocks
    </div>
    <div className="flex items-center gap-4">
      <div className="flex flex-col items-center" style={{ gap: 2 }}>
        <div className="rounded-md px-2.5 py-1 text-white font-extrabold text-[10px]" style={{ background: "#f59e0b" }}>🚩 when run</div>
        <div className="rounded-md px-2.5 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF" }}>➡️ Move</div>
        <div className="rounded-md px-2.5 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF" }}>⬆️ Move</div>
      </div>
      <span className="text-[18px]" style={{ color: "#94a3b8" }}>→</span>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 22px)", gap: 2 }}>
        {[1, 1, 1, 0, 0, 1, 1, 1, 1].map((on, i) => (
          <div key={i} className="rounded-sm" style={{ width: 22, height: 22, background: on ? GLOW : "transparent" }} />
        ))}
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Snap blocks to <b>build a program</b>, and Tiny's glowing tail <b>draws</b> it as light!
    </div>
  </div>
);

// be-the-robot beat 1 · "Everyone stand up and be a robot"
const UnpluggedRobots = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: "#eef2fb", color: "#475569" }}>✋ No screen, stand up!</span>
    <div className="text-center text-[20px] font-extrabold leading-snug">Everyone be a <span style={{ color: "#10b981" }}>robot</span> 🤖</div>
    <div className="flex items-end gap-3" style={{ fontSize: 40 }}>
      {["0s", "0.2s", "0.4s", "0.6s"].map((d, i) => (
        <span key={i} style={{ display: "inline-block", animation: `ur-bob 1.4s ease-in-out ${d} infinite` }}>🤖</span>
      ))}
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>A robot only moves when it hears a <b>command</b>.</div>
    <style>{`@keyframes ur-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`}</style>
  </div>
);

// be-the-robot beat 2 · "One command = one step"
const UnpluggedOneStep = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">One command = <span style={{ color: "#4EA1FF" }}>one step</span></div>
    <div className="flex items-center gap-3">
      <span className="rounded-lg px-3 py-1.5 text-white font-extrabold text-[13px]" style={{ background: "#4EA1FF", display: "inline-block", animation: "uos-say 2.4s ease-in-out infinite" }}>🗣️ "Step!"</span>
      <span className="text-[18px]" style={{ color: "#94a3b8" }}>→</span>
      <span style={{ fontSize: 44, display: "inline-block", animation: "uos-step 2.4s ease-in-out infinite" }}>🧒</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Hear "step", take <b>one</b> step forward. Just one!</div>
    <style>{`@keyframes uos-say{0%,40%{transform:scale(1)}50%{transform:scale(1.1)}60%,100%{transform:scale(1)}}@keyframes uos-step{0%,50%{transform:translateX(0)}72%,100%{transform:translateX(16px)}}`}</style>
  </div>
);

// be-the-robot beat 3 · "The order you hear them is the order you do them"
const UnpluggedOrder = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">The <span style={{ color: "#ff9f43" }}>order</span> changes where you land</div>
    <div className="flex items-center gap-6">
      <div className="flex flex-col items-center gap-1">
        <span className="text-[11px] font-extrabold" style={{ color: "#94a3b8" }}>step, step, turn</span>
        <span style={{ fontSize: 34 }}>🧒➡️</span>
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className="text-[11px] font-extrabold" style={{ color: "#94a3b8" }}>turn, step, step</span>
        <span style={{ fontSize: 34 }}>🧒⬆️</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Same commands, different <b>order</b>, and you end up somewhere else!</div>
  </div>
);

// you-did-it beat 1 · "You did it!" celebrate
const SignalCelebrate = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div style={{ position: "relative" }}>
      <span style={{ fontSize: 56, display: "inline-block", animation: "sc-hop 1.2s ease-in-out infinite" }}>🐭</span>
      <span style={{ position: "absolute", top: -16, left: "50%", transform: "translateX(-50%)", fontSize: 26, animation: "sc-pop 1.6s ease-in-out infinite" }}>🎉</span>
      <span style={{ position: "absolute", top: 6, right: -22, fontSize: 20 }}>✨</span>
      <span style={{ position: "absolute", bottom: 0, left: -22, fontSize: 18 }}>⭐</span>
    </div>
    <div className="text-center text-[22px] font-extrabold" style={{ color: "#8839ef" }}>You did it! 🌟</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Your glowing signal blazed across the whole dark garden!</div>
    <style>{`@keyframes sc-hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-10px)}}@keyframes sc-pop{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.2)}}`}</style>
  </div>
);

// big-crossing (step 8) · COMBINE Move + Jump + Call in order, distinct from
// step 7's Call-intro scenes (cmd-call / cmd-call-demo).
const CmdCombine = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">
      Now use <span style={{ color: "#8839ef" }}>everything</span>, in order
    </div>
    <div className="flex items-center gap-1.5 flex-wrap justify-center">
      <span className="rounded-lg px-2.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>➡️ Move</span>
      <span className="text-[14px]" style={{ color: "#cbd5e1" }}>→</span>
      <span className="rounded-lg px-2.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#9b6bff" }}>⤴️ Jump</span>
      <span className="text-[14px]" style={{ color: "#cbd5e1" }}>→</span>
      <span className="rounded-lg px-2.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF" }}>➡️ Move</span>
      <span className="text-[14px]" style={{ color: "#cbd5e1" }}>→</span>
      <span className="rounded-lg px-2.5 py-1.5 text-white font-extrabold text-[12px]" style={{ background: "#ff9f43" }}>📣 Call</span>
      <span className="text-[14px]" style={{ color: "#cbd5e1" }}>→</span>
      <span style={{ fontSize: 24 }}>🚪</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>
      Move to the door, then Call for Pib to open it. Everything you learned, in the <b>right order</b>!
    </div>
  </div>
);
const CmdCombineDemo = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-5 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Stack them <span style={{ color: "#8839ef" }}>in order</span>, then press <span style={{ color: "#10b981" }}>Run</span></div>
    <div className="flex items-center gap-10">
      <div className="flex flex-col items-center" style={{ gap: 3 }}>
        <div className="rounded-md px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#f59e0b" }}>🚩 when run</div>
        <div className="rounded-lg px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div>
        <div className="rounded-lg px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#9b6bff" }}>⤴️ Jump over</div>
        <div className="rounded-lg px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div>
        <div className="rounded-lg px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#ff9f43" }}>📣 Call for Pib</div>
        <div className="mt-1 rounded-full px-3.5 py-1 text-white font-extrabold text-[11px]" style={{ background: "#10b981", display: "inline-block", animation: "ccd-run 3.4s ease-in-out infinite" }}>▶ Run</div>
      </div>
      <div className="flex items-center gap-1.5" style={{ fontSize: 24 }}>
        <span style={{ display: "inline-block", animation: "ccd-cross 3.4s ease-in-out infinite" }}>🐭</span>
        <span style={{ fontSize: 20 }}>🌿</span>
        <span style={{ fontSize: 26 }}>🚪</span>
      </div>
    </div>
    <style>{`
      @keyframes ccd-run{0%,55%{transform:scale(1)}62%{transform:scale(.86)}70%,100%{transform:scale(1)}}
      @keyframes ccd-cross{0%,55%{transform:translateX(0)}75%,100%{transform:translateX(30px)}}
    `}</style>
  </div>
);

// ─── Lesson 2 · non-image slides that were bare text, now designed scenes ───

// kitchen-arrival story beat · "To cross, Tiny needs a plan"
const KitchenPlan = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">A giant, cluttered <span style={{ color: "#8839ef" }}>kitchen</span></div>
    <div className="flex items-center gap-3" style={{ fontSize: 30 }}>
      <span style={{ display: "inline-block", animation: "kp-bob 1.8s ease-in-out infinite" }}>🐭</span>
      <span style={{ fontSize: 24 }}>🍴</span>
      <span style={{ fontSize: 26 }}>☕</span>
      <span style={{ fontSize: 22, display: "inline-block", animation: "kp-pulse 1.6s ease-in-out infinite" }}>🧀</span>
      <span>🚪</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Forks, mugs and crumbs everywhere! To follow Pib’s crumbs to the gate, Tiny needs a <b>plan</b>: the steps in the right order.</div>
    <style>{`@keyframes kp-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}@keyframes kp-pulse{0%,100%{transform:scale(1);filter:brightness(1)}50%{transform:scale(1.2);filter:brightness(1.2)}}`}</style>
  </div>
);

// trace-first beat 1 · "Plan first. Trace the path with your finger" (unplugged)
const TraceFinger = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: "#eef2fb", color: "#475569" }}>✋ No screen, use your finger</span>
    <div className="text-center text-[20px] font-extrabold leading-snug">Trace the path <span style={{ color: "#8839ef" }}>first</span></div>
    <div className="flex items-center gap-2" style={{ fontSize: 30 }}>
      <span>🐭</span>
      <span style={{ color: "#8839ef", fontWeight: 900, fontSize: 22, letterSpacing: 2 }}>→ → ↑</span>
      <span>🚪</span>
      <span style={{ fontSize: 26, display: "inline-block", animation: "tf-bob 1.4s ease-in-out infinite" }}>👆</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Before Tiny moves, trace the way to the door with your finger. Say it out loud: <b>right, right, up!</b></div>
    <style>{`@keyframes tf-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`}</style>
  </div>
);

// trace-first beat 2 · "Now you have a plan to follow" (unplugged)
const TracePlan = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">Now you have a <span style={{ color: "#8839ef" }}>plan</span> 🗺️</div>
    <div className="flex flex-col items-start gap-1.5">
      {["1  ➡️ right", "2  ➡️ right", "3  ⬆️ up"].map((s, i) => (
        <span key={i} className="rounded-md px-3 py-1 text-white font-extrabold text-[12px]" style={{ background: "#4EA1FF", display: "inline-block", animation: `tp-lit 2.6s ease-in-out ${0.2 + i * 0.4}s infinite` }}>{s}</span>
      ))}
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Your finger already found the way! When we use blocks, we just <b>follow the plan</b>.</div>
    <style>{`@keyframes tp-lit{0%,100%{filter:brightness(1);transform:scale(1)}10%{filter:brightness(1.4);transform:scale(1.06)}24%{filter:brightness(1);transform:scale(1)}}`}</style>
  </div>
);

// what-is-a-plan (step 3) · "your turn" demo, plan the path OVER the fork
const PlanYourTurn = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold"><span style={{ color: "#8839ef" }}>Your turn!</span> Plan the path over the fork 🍴</div>
    <div className="flex items-center gap-1.5 flex-wrap justify-center">
      <span style={{ fontSize: 26, display: "inline-block", animation: "pyt-hop 3s ease-in-out infinite" }}>🐭</span>
      {["⬆️ up", "➡️ right", "➡️ right", "➡️ right", "⬇️ down"].map((s, i) => (
        <span key={i} className="rounded-md px-2.5 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF", display: "inline-block", animation: `pyt-lit 3s ease-in-out ${0.3 + i * 0.3}s infinite` }}>{s}</span>
      ))}
      <span style={{ fontSize: 24, display: "inline-block", animation: "pyt-pop 3s ease-in-out infinite" }}>🧀</span>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Start with <b>Move up</b> to climb over the fork, follow the crumbs, then down to the cheese 🧀. Put the steps <b>in order</b>!</div>
    <style>{`
      @keyframes pyt-hop{0%,100%{transform:translateY(0)}6%{transform:translateY(-7px)}12%{transform:translateY(0)}}
      @keyframes pyt-lit{0%,100%{filter:brightness(1);transform:scale(1)}8%{filter:brightness(1.4);transform:scale(1.1)}20%{filter:brightness(1);transform:scale(1)}}
      @keyframes pyt-pop{0%,78%{transform:scale(1)}88%{transform:scale(1.3)}100%{transform:scale(1)}}
    `}</style>
  </div>
);
// order-the-path (step 4) · "your turn" demo, order the whole path around cookies
const TwoRoutesYourTurn = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold"><span style={{ color: "#8839ef" }}>Your turn!</span> Order the whole path around the cookies 🍪</div>
    <div className="flex items-center gap-1.5 flex-wrap justify-center">
      <span style={{ fontSize: 26, display: "inline-block", animation: "trt-hop 3.4s ease-in-out infinite" }}>🐭</span>
      {["➡️ right", "⬆️ up", "➡️ right", "➡️ right", "➡️ right", "⬇️ down"].map((s, i) => (
        <span key={i} className="rounded-md px-2.5 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF", display: "inline-block", animation: `trt-lit 3.4s ease-in-out ${0.3 + i * 0.28}s infinite` }}>{s}</span>
      ))}
      <span style={{ fontSize: 24, display: "inline-block", animation: "trt-pop 3.4s ease-in-out infinite" }}>🧀</span>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Follow the crumbs right to the cookies, <b>up and over the top</b>, then down to the cheese 🧀. Every step <b>in order</b>!</div>
    <style>{`
      @keyframes trt-hop{0%,100%{transform:translateY(0)}6%{transform:translateY(-7px)}12%{transform:translateY(0)}}
      @keyframes trt-lit{0%,100%{filter:brightness(1);transform:scale(1)}8%{filter:brightness(1.4);transform:scale(1.1)}20%{filter:brightness(1);transform:scale(1)}}
      @keyframes trt-pop{0%,80%{transform:scale(1)}90%{transform:scale(1.3)}100%{transform:scale(1)}}
    `}</style>
  </div>
);

// big-crossing (new) · the longest cheese-crumb trail, weaving up and across
const CrossTrail = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">The <span style={{ color: "#8839ef" }}>longest</span> crumb trail yet 🧀</div>
    <div className="flex flex-col gap-1">
      {[0, 1, 2, 3].map((r) => (
        <div key={r} className="flex gap-1">
          {[0, 1, 2, 3, 4, 5].map((c) => {
            const path = [[0, 3], [1, 3], [1, 2], [2, 2], [2, 1], [3, 1], [3, 0], [5, 0]].some(([px, py]) => px === c && py === r);
            const cheese = [[2, 2], [3, 1]].some(([px, py]) => px === c && py === r);
            // the maze's actual bread walls (stageConfig.obstacles), drawn so
            // this diagram visibly IS the board the child plays next. (4,0) is the
            // loaf you JUMP over at the end, so it's a wall here, not path.
            const bread = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [2, 0], [2, 3], [3, 2], [3, 3], [4, 0], [4, 1], [4, 2], [4, 3], [5, 1], [5, 2], [5, 3]].some(([px, py]) => px === c && py === r);
            const isMouse = r === 3 && c === 0, isGoal = r === 0 && c === 5;
            return (<div key={c} className="grid place-items-center rounded" style={{ width: 22, height: 22, background: path ? "#fef9c3" : bread ? "#f6e3c5" : "#e5e0d4", border: "1px solid #e2e8f0" }}>{isMouse ? <span style={{ fontSize: 13, display: "inline-block", animation: "ct-bob 1.8s ease-in-out infinite" }}>🐭</span> : isGoal ? <span style={{ fontSize: 13, display: "inline-block", animation: "ct-pulse 1.6s ease-in-out infinite" }}>🧀</span> : cheese ? <span style={{ fontSize: 11, display: "inline-block", animation: "ct-pulse 1.6s ease-in-out .6s infinite" }}>🧀</span> : bread ? <span style={{ fontSize: 11 }} aria-hidden>🍞</span> : null}</div>);
          })}
        </div>
      ))}
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Pib’s crumbs wind up and across the counter. <b>Many turns</b>, all in the right <b>order</b>.</div>
    <style>{`@keyframes ct-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}@keyframes ct-pulse{0%,100%{transform:scale(1);filter:brightness(1)}50%{transform:scale(1.22);filter:brightness(1.2)}}`}</style>
  </div>
);
const CrossYourTurn = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold"><span style={{ color: "#8839ef" }}>Your turn!</span> Follow the crumbs, step by step</div>
    <div className="flex items-center gap-1 flex-wrap justify-center">
      <span style={{ fontSize: 24, display: "inline-block", animation: "cyt-hop 3.6s ease-in-out infinite" }}>🐭</span>
      {["➡️", "⬆️", "➡️", "⬆️", "➡️", "⬆️", "⤴️"].map((a, i) => (<span key={i} className="rounded px-2 py-1 text-white font-extrabold text-[11px]" style={{ background: a === "⤴️" ? "#9b6bff" : "#4EA1FF", display: "inline-block", animation: `cyt-lit 3.6s ease-in-out ${0.25 + i * 0.22}s infinite` }}>{a}</span>))}
      <span style={{ fontSize: 22, display: "inline-block", animation: "cyt-pop 3.6s ease-in-out infinite" }}>🧀</span>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Right, up, right, up, then <b style={{ color: "#9b6bff" }}>jump</b> the bread to the cheese. Every step in the <b>right order</b>!</div>
    <style>{`
      @keyframes cyt-hop{0%,100%{transform:translateY(0)}6%{transform:translateY(-6px)}12%{transform:translateY(0)}}
      @keyframes cyt-lit{0%,100%{filter:brightness(1);transform:scale(1)}8%{filter:brightness(1.4);transform:scale(1.12)}20%{filter:brightness(1);transform:scale(1)}}
      @keyframes cyt-pop{0%,82%{transform:scale(1)}92%{transform:scale(1.3)}100%{transform:scale(1)}}
    `}</style>
  </div>
);

// ─── Lesson 3 · Loops (cheese trail → staircase) ───
// L3 story · the huge dark living room, staircase far off
const L3Room = () => (
  <Frame bg="#2a2440">
    <div style={{ position: "absolute", right: 22, top: 30, fontSize: 34, opacity: 0.9 }}>🪜</div>
    <div style={{ position: "absolute", bottom: 30, left: 26, fontSize: 30, display: "inline-block", animation: "l3r-hop 1.3s ease-in-out infinite" }}>🐭</div>
    <div style={{ position: "absolute", bottom: 22, left: 66, display: "flex", gap: 16, fontSize: 26, opacity: 0.75 }}>
      <span>🛋️</span><span>🛋️</span>
    </div>
    <Cap color="#cbd5e1">The huge dark living room</Cap>
    <style>{`@keyframes l3r-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}`}</style>
  </Frame>
);
// L3 story · a big cat, fast asleep (danger, seeded for L5)
const L3CatSleep = () => (
  <Frame bg="#2a2440">
    <span style={{ fontSize: 64, display: "inline-block", animation: "l3c-breathe 3s ease-in-out infinite" }}>🐱</span>
    <span style={{ position: "absolute", top: 30, right: 58, fontSize: 24, display: "inline-block", animation: "l3c-z 3s ease-in-out infinite" }}>💤</span>
    <Cap color="#cbd5e1">Shhh, a sleeping cat!</Cap>
    <style>{`@keyframes l3c-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}@keyframes l3c-z{0%,100%{opacity:.3;transform:translateY(0)}50%{opacity:1;transform:translateY(-4px)}}`}</style>
  </Frame>
);
// L3 celebrate · Tiny reaches the staircase
const L3AtStairs = () => (
  <Frame bg="#dcf0d8">
    <div style={{ position: "absolute", top: 22, fontSize: 22 }}>🎉</div>
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ fontSize: 44, display: "inline-block", animation: "l3s-hop 1s ease-in-out infinite" }}>🐭</span>
      <span style={{ fontSize: 18, color: "#94a3b8" }}>→</span>
      <span style={{ fontSize: 40 }}>🪜</span>
    </div>
    <Cap color="#2f7d3a">Up to the stairs!</Cap>
    <style>{`@keyframes l3s-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}`}</style>
  </Frame>
);
// L3 cliffhanger · climbing the stairs, a mysterious drip (→ L4)
const L3StairsDrip = () => (
  <Frame bg="#1e293b">
    <span style={{ fontSize: 44, display: "inline-block", animation: "l3d-climb 1.4s ease-in-out infinite" }}>🐭</span>
    <div style={{ position: "absolute", top: 22, right: 40, fontSize: 22, animation: "l3d-drip 1.7s ease-in infinite" }}>💧</div>
    <Cap color="#cbd5e1">Up the stairs… drip… drip…</Cap>
    <style>{`@keyframes l3d-climb{0%,100%{transform:translate(0,0)}50%{transform:translate(3px,-5px)}}@keyframes l3d-drip{0%{transform:translateY(0);opacity:.3}45%{opacity:1}100%{transform:translateY(50px);opacity:0}}`}</style>
  </Frame>
);
const L3Clap = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: "#eef2fb", color: "#475569" }}>✋ No screen, clap along!</span>
    <div className="text-center text-[20px] font-extrabold leading-snug">Clap the <span style={{ color: "#8839ef" }}>same</span> thing, again and again</div>
    <div className="flex items-center gap-3" style={{ fontSize: 40 }}>
      {[0, 1, 2].map((i) => (<span key={i} style={{ display: "inline-block", animation: `l3c-clap 2.4s ease-in-out ${i * 0.5}s infinite` }}>👏</span>))}
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>One, two, three, the SAME clap, three times. That is a loop!</div>
    <style>{`@keyframes l3c-clap{0%,100%{transform:scale(1)}12%{transform:scale(1.3)}24%{transform:scale(1)}}`}</style>
  </div>
);
const L3ClapRepeat = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">Say it the <span style={{ color: "#0FBD8C" }}>short way</span> 🔁</div>
    <div className="flex items-center gap-4">
      <div className="flex flex-col gap-0.5" style={{ fontSize: 18 }}><span>👏 clap</span><span>👏 clap</span><span>👏 clap</span></div>
      <span className="text-[18px]" style={{ color: "#94a3b8" }}>→</span>
      <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[13px]" style={{ background: "#0FBD8C" }}>🔁 repeat 3<div className="mt-1 ml-3 rounded px-2 py-1 text-white text-[12px]" style={{ background: "#4EA1FF" }}>👏 clap</div></div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Same claps, fewer words: <b>repeat clap, 3 times!</b> That is what a loop does.</div>
  </div>
);
const WeavePattern = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[20px] font-extrabold leading-snug">A loop can repeat a <span style={{ color: "#8839ef" }}>pattern</span> 🔁</div>
    <div className="flex items-center gap-3">
      <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[12px]" style={{ background: "#0FBD8C" }}>🔁 repeat<div className="mt-1 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>⬆️ up</div><div className="mt-0.5 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>➡️ right</div></div>
      <span className="text-[16px]" style={{ color: "#94a3b8" }}>→</span>
      <span style={{ color: "#8839ef", fontWeight: 900, fontSize: 18, letterSpacing: 1 }}>↑→↑→↑→</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Put the WHOLE pattern, up AND right, inside one Repeat. The loop weaves it again and again!</div>
  </div>
);
const WeaveYourTurn = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold"><span style={{ color: "#8839ef" }}>Your turn!</span> Put up AND right inside Repeat</div>
    <div className="flex items-center gap-8">
      <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[12px]" style={{ background: "#0FBD8C", display: "inline-block", animation: "wyt-pulse 3s ease-in-out infinite" }}>🔁 repeat 5<div className="mt-1 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>⬆️ Move up</div><div className="mt-0.5 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div></div>
      <div className="flex items-center gap-1" style={{ fontSize: 22 }}><span style={{ display: "inline-block", animation: "wyt-hop 3s ease-in-out infinite" }}>🐭</span><span style={{ color: "#8839ef", fontWeight: 900 }}>↗↗↗</span><span>🪜</span></div>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Both moves go INSIDE, in order. One loop weaves the whole crumb trail to 🪜!</div>
    <style>{`@keyframes wyt-pulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.2)}}@keyframes wyt-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
  </div>
);
const CountYourTurn = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold"><span style={{ color: "#8839ef" }}>Your turn!</span> Count the steps up, set the number</div>
    <div className="flex items-center gap-6">
      <div className="flex flex-col items-center gap-0.5" style={{ fontSize: 15 }}><span>🪜</span>{[7, 6, 5, 4, 3, 2, 1].map((n) => (<span key={n} style={{ display: "inline-block", animation: `cyt-pop 3s ease-in-out ${(7 - n) * 0.2}s infinite` }}>⬆️</span>))}</div>
      <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[13px]" style={{ background: "#0FBD8C" }}>🔁 repeat <span style={{ background: "#fff", color: "#0FBD8C", borderRadius: 6, padding: "0 6px" }}>7</span><div className="mt-1 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>⬆️ Move up</div></div>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Count every step up to the stairs (7!), put that number in Repeat, and Tiny climbs to 🪜 exactly.</div>
    <style>{`@keyframes cyt-pop{0%,100%{transform:scale(1);filter:brightness(1)}50%{transform:scale(1.25);filter:brightness(1.2)}}`}</style>
  </div>
);
const BuildStairsTurn = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Loop it to <span style={{ color: "#8839ef" }}>build</span> the stairs ✨</div>
    <div className="flex items-center gap-8">
      <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[12px]" style={{ background: "#0FBD8C" }}>🔁 repeat 5<div className="mt-1 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>⬆️ Move up</div><div className="mt-0.5 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div></div>
      <div className="flex flex-col-reverse gap-0.5">{[0, 1, 2, 3, 4].map((i) => (<div key={i} className="flex gap-0.5" style={{ marginLeft: i * 8 }}>{[0, 1].map((jj) => (<div key={jj} className="rounded-sm" style={{ width: 12, height: 12, background: "rgba(136,57,239,0.45)", animation: `bst-lit 3s ease-in-out ${i * 0.3}s infinite` }} />))}</div>))}</div>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Loop Move up and Move right to draw a glowing staircase, step by step, up toward home!</div>
    <style>{`@keyframes bst-lit{0%,100%{filter:brightness(1);opacity:.7}50%{filter:brightness(1.4);opacity:1}}`}</style>
  </div>
);

// step 8 · turtle "Draw with loops", a loop draws a shape (pen forward + turn)
const LoopShape = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Loop <span style={{ color: "#9B6DFF" }}>forward + turn</span> to draw a shape ✨</div>
    <div className="flex items-center gap-8">
      <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[12px]" style={{ background: "#0FBD8C" }}>🔁 repeat 4<div className="mt-1 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#9B6DFF" }}>✏️ forward</div><div className="mt-0.5 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#9B6DFF" }}>↪️ turn a corner</div></div>
      <span className="text-[16px]" style={{ color: "#94a3b8" }}>→</span>
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden><rect x="10" y="10" width="44" height="44" rx="3" fill="none" stroke="#FCC448" strokeWidth="4" strokeDasharray="176" style={{ animation: "ls-draw 3s ease-in-out infinite" }} /></svg>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>A <b>corner</b> turn makes a square, a <b>little</b> turn makes a round shape. What will YOU draw?</div>
    <style>{`@keyframes ls-draw{0%{stroke-dashoffset:176}55%,100%{stroke-dashoffset:0}}`}</style>
  </div>
);

// ═══ Lesson 8 · "The Great Stairs" (combine 2), forked scenes so L8 owns its
// story (owl guard, not L5's cat; a loop that BOTH steps and counts) without
// touching L3's count scenes or L5's cat scenes. ═══
// L8 Stretch A · your turn: ONE loop that both moves AND counts (combine 2)
const L8CountYourTurn = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold"><span style={{ color: "#8839ef" }}>Your turn!</span> Loop the step AND the count</div>
    <div className="flex items-center gap-6">
      <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[13px]" style={{ background: "#0FBD8C" }}>🔁 repeat <span style={{ background: "#fff", color: "#0FBD8C", borderRadius: 6, padding: "0 6px" }}>5</span>
        <div className="mt-1 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>⬆️ Move up</div>
        <div className="mt-0.5 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#F59E0B" }}>🍞 add 1 to Crumbs</div>
      </div>
      <div className="flex flex-col items-center gap-1" style={{ fontSize: 20 }}>
        <span style={{ display: "inline-block", animation: "l8c-pop 3s ease-in-out infinite" }}>🐭</span>
        <span className="rounded px-2 py-0.5 text-white font-extrabold text-[12px]" style={{ background: "#8839ef" }}>Box 5 / 5</span>
      </div>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Both powers go INSIDE one loop: each turn Tiny steps up AND the Box climbs by 1. Fill it to 5!</div>
    <style>{`@keyframes l8c-pop{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
  </div>
);
// L8 Stretch A (longer) · count the crumbs first, then loop the step+count together
const L8LoopsCount = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Count the <span style={{ color: "#F59E0B" }}>crumbs</span>, then loop both</div>
    <div className="flex items-center gap-6">
      <div className="flex flex-col items-center gap-1">
        <div className="flex gap-0.5" style={{ fontSize: 16 }}>{[1, 2, 3, 4, 5].map((n) => (<span key={n} style={{ display: "inline-block", animation: `l8lc-pop 3s ease-in-out ${n * 0.18}s infinite` }}>🍞</span>))}</div>
        <span className="text-[11px] font-extrabold" style={{ color: "#64748b" }}>count them: 5</span>
      </div>
      <span className="text-[16px]" style={{ color: "#94a3b8" }}>→</span>
      <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[13px]" style={{ background: "#0FBD8C" }}>🔁 repeat <span style={{ background: "#fff", color: "#0FBD8C", borderRadius: 6, padding: "0 6px" }}>5</span>
        <div className="mt-1 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>⬆️ Move up</div>
        <div className="mt-0.5 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#F59E0B" }}>🍞 add 1</div>
      </div>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>Count the crumbs first, then set the loop to that number. The same two powers, step and count, ride together.</div>
    <style>{`@keyframes l8lc-pop{0%,100%{transform:scale(1)}50%{transform:scale(1.3)}}`}</style>
  </div>
);
// L8 Stretch C · SENSE first, is the owl looking? (owl re-skins L5's cat)
const L8DecLook = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">First, <span style={{ color: "#7c3aed" }}>sense</span>: is the owl looking?</div>
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <span style={{ fontSize: 60 }}>🐭</span>
      <span style={{ fontSize: 30, animation: "tn-look 1.3s ease-in-out infinite" }}>👀</span>
      <span style={{ fontSize: 66 }}>🦉</span>
      <span style={{ fontSize: 34 }}>❓</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Tiny asks a yes-or-no question before he moves: is the owl looking?</div>
  </div>
);
// L8 Stretch C · IF owl looking → hold still, ELSE → move
const L8DecIfElse = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Ask, then <span style={{ color: "#ec4899" }}>decide</span>!</div>
    <div className="flex flex-col gap-1.5 rounded-xl px-3 py-2.5" style={{ background: "#fce7f3", border: "2px solid #ec4899" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#ec4899" }}>❓ IF owl looking</span>
      <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#f59e0b" }}>🙈 Hold still</span>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#ec4899" }}>ELSE</span>
      <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>➡️ Move right</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      IF the owl looks, hold still (freeze, stay put). ELSE, move on!
    </div>
  </div>
);

// ═══ Lesson 9 · "The Last Stretch" (synthesis, dawn rooftops), forked scenes so
// L9 shows the RIGHT direction (move right, not L3/L8's move up), the RIGHT count
// (6, not 5), and rooftop wording, without touching L3/L8's shared scenes. ═══
// Leg 1 · loop your-turn: drop Move RIGHT into Repeat 6 (was L3's Move up / Repeat 4)
const L9LoopYourTurn = () => <TinyDrag container="🔁 Repeat 6" containerColor="#0FBD8C" containerDark="#0a8f6a" piece="➡️ Move right" pieceColor="#4EA1FF" pieceDark="#2f7fd6" indent caption="Your turn! Drop ➡️ Move right inside Repeat" />;
// Leg 2 · cross-the-gap your-turn: loop Move RIGHT + count to 6 (was L8's up / 5)
const L9CrossYourTurn = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold"><span style={{ color: "#8839ef" }}>Your turn!</span> Loop the step AND the count</div>
    <div className="flex items-center gap-6">
      <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[13px]" style={{ background: "#0FBD8C" }}>🔁 repeat <span style={{ background: "#fff", color: "#0FBD8C", borderRadius: 6, padding: "0 6px" }}>6</span>
        <div className="mt-1 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div>
        <div className="mt-0.5 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#F59E0B" }}>🍞 add 1 to Crumbs</div>
      </div>
      <div className="flex flex-col items-center gap-1" style={{ fontSize: 20 }}>
        <span style={{ display: "inline-block", animation: "l9c-pop 3s ease-in-out infinite" }}>🐭</span>
        <span className="rounded px-2 py-0.5 text-white font-extrabold text-[12px]" style={{ background: "#8839ef" }}>Box 6 / 6</span>
      </div>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>Both powers go INSIDE one loop: each plank, Tiny steps right AND the Box climbs by 1. Fill it to 6!</div>
    <style>{`@keyframes l9c-pop{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
  </div>
);
// Leg 2 · cross-the-gap concept: count 6 crumbs, then loop Move RIGHT + count (was up / 5)
const L9CrossCount = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Count the <span style={{ color: "#F59E0B" }}>crumbs</span>, then loop both</div>
    <div className="flex items-center gap-6">
      <div className="flex flex-col items-center gap-1">
        <div className="flex gap-0.5" style={{ fontSize: 16 }}>{[1, 2, 3, 4, 5, 6].map((n) => (<span key={n} style={{ display: "inline-block", animation: `l9lc-pop 3s ease-in-out ${n * 0.15}s infinite` }}>🍞</span>))}</div>
        <span className="text-[11px] font-extrabold" style={{ color: "#64748b" }}>count them: 6</span>
      </div>
      <span className="text-[16px]" style={{ color: "#94a3b8" }}>→</span>
      <div className="rounded-lg px-3 py-2 text-white font-extrabold text-[13px]" style={{ background: "#0FBD8C" }}>🔁 repeat <span style={{ background: "#fff", color: "#0FBD8C", borderRadius: 6, padding: "0 6px" }}>6</span>
        <div className="mt-1 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#4EA1FF" }}>➡️ Move right</div>
        <div className="mt-0.5 rounded px-2 py-0.5 text-white text-[11px]" style={{ background: "#F59E0B" }}>🍞 add 1</div>
      </div>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>Count the crumbs first, then set the loop to that number. The same two powers, step and count, ride together.</div>
    <style>{`@keyframes l9lc-pop{0%,100%{transform:scale(1)}50%{transform:scale(1.3)}}`}</style>
  </div>
);
// Unplugged · toolkit of powers L9 actually uses (no dodge), rooftop wording, pick the RIGHT one
const L9Powers = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <span className="rounded-full px-4 py-1 text-[12px] font-bold" style={{ background: "#ede9fe", color: "#6d28d9" }}>🎒 Every power you have learned</span>
    <div className="flex flex-wrap items-center justify-center gap-2 text-[13px] font-extrabold max-w-[440px]">
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#0FBD8C" }}>🔁 loop</span>
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#F59E0B" }}>🍞 count</span>
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#a855f7" }}>👀 sneak</span>
      <span className="rounded-lg px-2.5 py-1 text-white" style={{ background: "#14b8a6" }}>🌀 nest</span>
    </div>
    <div className="text-center text-[18px] font-extrabold">Pick the RIGHT power for each part</div>
    <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>The last rooftops test every trick. Look at each part, choose the power that fits, and snap it together!</div>
  </div>
);
// Leg 4 · nested CONCEPT worded for a vertical chimney STACK (was L7/L8's "row")
const L9LoopInsideStack = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Put a loop <span style={{ color: "#8839ef" }}>inside</span> a loop!</div>
    <div className="rounded-xl p-2 flex flex-col gap-1" style={{ background: "#dcfce7", border: "2px solid #10b981" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#0FBD8C" }}>🔁 Repeat 2</span>
      <div className="ml-4 rounded-lg p-1.5 flex flex-col gap-1" style={{ background: "#bbf7d0", border: "2px dashed #0d9488" }}>
        <span className="rounded px-3 py-0.5 text-white font-extrabold text-[11px] self-start" style={{ background: "#14b8a6" }}>🔁 Repeat 3</span>
        <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>⬆️ Move up</span>
      </div>
      <span className="ml-4 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>➡️ Move right</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[460px]" style={{ color: "#475569" }}>
      The <b style={{ color: "#14b8a6" }}>inside</b> loop climbs one whole stack. The <b style={{ color: "#0FBD8C" }}>outside</b> loop repeats it!
    </div>
  </div>
);
// Leg 4 · nested demo worded for chimney stacks (was L8's stairs / up the trail)
const L9TwoLoops = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">A loop <span style={{ color: "#8839ef" }}>inside</span> a loop</div>
    <div className="rounded-xl p-2 flex flex-col gap-1" style={{ background: "#e2e8f0", border: "2px solid #94a3b8" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#0FBD8C" }}>🔁 Repeat 2</span>
      <div className="ml-4 rounded-lg p-1.5 flex flex-col gap-1" style={{ background: "#cbd5e1", border: "2px dashed #64748b" }}>
        <span className="rounded px-3 py-0.5 text-white font-extrabold text-[11px] self-start" style={{ background: "#14b8a6" }}>🔁 Repeat 3</span>
        <span className="ml-3 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>⬆️ Move up</span>
      </div>
      <span className="ml-4 rounded px-3 py-0.5 text-white font-bold text-[11px] self-start" style={{ background: "#4EA1FF" }}>➡️ Move right</span>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      The <b style={{ color: "#14b8a6" }}>inside</b> loop climbs one chimney stack. The <b style={{ color: "#0FBD8C" }}>outside</b> loop repeats it up the stacks!
    </div>
  </div>
);

// Leg 1 / unplugged · loop concept for a HORIZONTAL dash: six ➡️ collapse into
// Repeat 6 (was L3's vertical ⬆️ LoopsSquash, which mismatched move-right legs)
const L9LoopsSquash = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">One <span style={{ color: "#10b981" }}>loop</span> does it all!</div>
    <div className="flex items-center gap-4">
      <div className="flex gap-0.5" style={{ opacity: 0.4 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} className="rounded px-2 py-0.5 text-white font-bold text-[9px]" style={{ background: "#4EA1FF" }}>➡️</span>
        ))}
      </div>
      <span style={{ fontSize: 22, color: "#10b981" }}>→</span>
      <div className="flex flex-col items-center gap-0.5 rounded-xl px-3 py-2" style={{ background: "#dcfce7", border: "2px solid #10b981" }}>
        <span className="rounded px-3 py-1 text-white font-extrabold text-[12px]" style={{ background: "#0FBD8C" }}>🔁 Repeat 6</span>
        <span className="rounded px-3 py-1 text-white font-extrabold text-[11px]" style={{ background: "#4EA1FF" }}>Move right</span>
      </div>
    </div>
    <div className="text-center text-[14px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>
      One <b style={{ color: "#10b981" }}>Repeat</b> block does the work of <b>six</b>.
    </div>
  </div>
);

// Leg 6 (finale) demo · "put it all together" - the full weave program, matching
// the demo-card format every other leg ends on (was a plain story card).
const L9WeaveDemo = () => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6" style={{ color: "#1e293b" }}>
    <div className="text-center text-[18px] font-extrabold">Put it <span style={{ color: "#8839ef" }}>all</span> together 🧩</div>
    <div className="rounded-xl p-2 flex flex-col gap-1" style={{ background: "#dcfce7", border: "2px solid #10b981" }}>
      <span className="rounded px-3 py-1 text-white font-extrabold text-[12px] self-start" style={{ background: "#0FBD8C" }}>🔁 keep going</span>
      <div className="ml-4 flex flex-col gap-1 rounded-lg px-2 py-1.5" style={{ background: "#fce7f3", border: "2px solid #ec4899" }}>
        <span className="rounded px-2.5 py-0.5 text-white font-extrabold text-[11px] self-start" style={{ background: "#ec4899" }}>❓ if 👀 owl looking</span>
        <span className="ml-3 rounded px-2.5 py-0.5 text-white font-bold text-[10px] self-start" style={{ background: "#f59e0b" }}>🙈 hold still</span>
        <span className="rounded px-2.5 py-0.5 text-white font-extrabold text-[11px] self-start" style={{ background: "#ec4899" }}>else</span>
        <span className="ml-3 rounded px-2.5 py-0.5 text-white font-bold text-[10px] self-start" style={{ background: "#4EA1FF" }}>➡️ move right, ⬆️ move up</span>
      </div>
    </div>
    <div className="text-center text-[13px] font-semibold max-w-[450px]" style={{ color: "#475569" }}>Sense the owl, decide, and weave right and up, all your powers in one program. You build it!</div>
  </div>
);

export const TINY_SCENES: Record<string, React.ComponentType> = {
  // Lesson 3 · loops cheese-trail scenes
  "l3-room": L3Room,
  "l3-cat-sleep": L3CatSleep,
  "l3-at-stairs": L3AtStairs,
  "l3-stairs-drip": L3StairsDrip,
  "loop-shape": LoopShape,
  "l3-clap": L3Clap,
  "l3-clap-repeat": L3ClapRepeat,
  "weave-pattern": WeavePattern,
  "weave-your-turn": WeaveYourTurn,
  "count-your-turn": CountYourTurn,
  "build-stairs-turn": BuildStairsTurn,
  // Lesson 2 · big-crossing cheese-trail scenes
  "cross-trail": CrossTrail,
  "cross-your-turn": CrossYourTurn,
  // Lesson 2 · non-image scenes for previously bare-text beats
  "kitchen-plan": KitchenPlan,
  "trace-finger": TraceFinger,
  "trace-plan": TracePlan,
  "plan-your-turn": PlanYourTurn,
  "two-routes-your-turn": TwoRoutesYourTurn,
  // Lesson 1 · non-image recap / unplugged / celebrate scenes
  "house-light": HouseLight,
  "recap-command": RecapCommand,
  "cmd-combine": CmdCombine,
  "cmd-combine-demo": CmdCombineDemo,
  "recap-build-draw": RecapBuildDraw,
  "unplugged-robots": UnpluggedRobots,
  "unplugged-one-step": UnpluggedOneStep,
  "unplugged-order": UnpluggedOrder,
  "signal-celebrate": SignalCelebrate,
  // Lesson 4 · "Dodge the Drips" (events)
  "ev-flag": EvFlag,
  "ev-tap": EvTap,
  "ev-clutter": EvClutter,
  "ev-life": EvLife,
  "ev-your-turn": EvYourTurn,
  "ev-tap-your-turn": EvTapYourTurn,
  "ev-rule": EvRule,
  "ev-two": EvTwo,
  "ev-everywhere": EvEverywhere,
  "sink-arrive": SinkArrive,
  "sink-splash": SinkSplash,
  "clap-jump": ClapJump,
  "ev-build-both": EvBuildBoth,
  "sink-crossed": SinkCrossed,
  "cat-shadow": CatShadow,
  // Lesson 5 · "Past the Cat" (conditionals)
  "dec-look": DecLook,
  "dec-ifelse": DecIfElse,
  "dec-life": DecLife,
  "dec-your-turn": DecYourTurn,
  "cat-guard": CatGuard,
  "cat-blink": CatBlink,
  "redlight": RedLight,
  "dec-loop": DecLoop,
  "dec-creaky": DecCreaky,
  "dec-weave": DecWeave,
  "free-pib": FreePib,
  "cat-escape": CatEscape,
  // Lesson 6 · "Crumbs for the Road" (variables)
  "var-box": VarBox,
  "var-count": VarCount,
  "var-life": VarLife,
  "var-your-turn": VarYourTurn,
  "garden-wide": GardenWide,
  "crumbs": CrumbsEnergy,
  "basket-full": BasketFull,
  "leaf-jungle": LeafJungle,
  "jungle-wide": JungleWide,
  "leaf-rows": LeafRows,
  "through-leaves": ThroughLeaves,
  "great-stairs": GreatStairs,
  "powers": PowersToolkit,
  "at-the-door": AtTheDoor,
  "one-more": OneMore,
  "last-stretch": LastStretch,
  "two-powers": TwoPowers,
  "home-in-sight": HomeInSight,
  "front-door": FrontDoor,
  "home-at-last": HomeAtLast,
  "your-adventure": YourAdventure,
  "certificate": CoderCertificate,
  "keep-coding": KeepCoding,
  // Your-turn drags for lessons reusing existing concept scenes
  "tiny-loop-your-turn": LoopYourTurn,
  "tiny-nest-your-turn": NestYourTurn,
  // Lesson 8 · "The Great Stairs" forks (owl guard + loop-that-counts), L8-only,
  // so L3's count scenes and L5's cat scenes stay untouched
  "l8-count-your-turn": L8CountYourTurn,
  "l8-loops-count": L8LoopsCount,
  "l8-dec-look": L8DecLook,
  "l8-dec-ifelse": L8DecIfElse,
  // Lesson 9 · "The Last Stretch" forks (move-right, count 6, rooftop wording)
  "l9-loop-your-turn": L9LoopYourTurn,
  "l9-cross-your-turn": L9CrossYourTurn,
  "l9-cross-count": L9CrossCount,
  "l9-powers": L9Powers,
  "l9-two-loops": L9TwoLoops,
  "l9-loop-inside-stack": L9LoopInsideStack,
  "l9-loops-squash": L9LoopsSquash,
  "l9-weave-demo": L9WeaveDemo,
  // T1 · What is a command?
  "cmd-what": CmdWhat,
  "cmd-blocks": CmdBlocks,
  "cmd-demo": CmdDemo,
  // T2 · Commands run in order
  "cmd-order": CmdOrder,
  "cmd-order-demo": CmdOrderDemo,
  // DRAW · commands that draw a glowing line
  "cmd-draw": CmdDraw,
  "cmd-draw-demo": CmdDrawDemo,
  // T3 · Jump · T4 · Call · T7 · celebrate
  "cmd-jump": CmdJump,
  "cmd-jump-demo": CmdJumpDemo,
  "cmd-call": CmdCall,
  "cmd-call-demo": CmdCallDemo,
  "tiny-reunite": TinyReunite,
  // Lesson 1 · "Tiny's Signal"
  "night-garden": NightGarden,
  "tiny-frozen": TinyFrozen,
  "clap-analogy": ClapAnalogy,
  "command-define": CommandDefine,
  "mission": Mission,
  "tiny-says": TinySays,
  "one-at-a-time": OneAtATime,
  "be-exact": BeExact,
  "tiny-empty-nest": EmptyNest,
  "tiny-resolve": Resolve,
  "tiny-meadow": Meadow,
  "tiny-cmd-one": CmdOne,
  "tiny-verbs": Verbs,
  "tiny-your-turn": YourTurn,
  "tiny-at-door": AtDoor,
  "tiny-next-kitchen": NextKitchen,
  // Lesson 2 · "The Cluttered Kitchen"
  "plan-reallife": PlanReallife,
  "plan-what": PlanWhat,
  "plan-demo": PlanDemo,
  "plan-first": PlanFirst,
  "order-matters": OrderMatters,
  "two-routes": TwoRoutes,
  "find-bug": FindBug,
  "find-bug-demo": FindBugDemo,
  "kitchen-cross": KitchenCross,
  "next-counter": NextCounter,
  // Lesson 3 · "The Counter Cliffs"
  "climb-intro": ClimbIntro,
  "loops-stack": LoopsStack,
  "loops-squash": LoopsSquash,
  "loops-count": LoopsCount,
  "loops-clap": LoopsClap,
  "two-loops": TwoLoops,
  "loop-any-direction": LoopAnyDirection,
  "pattern-arrows": PatternArrows,
  "loop-and-jump": LoopAndJump,
  "loop-inside-loop": LoopInsideLoop,
  "climb-top": ClimbTop,
  "next-sink": NextSink,
};
