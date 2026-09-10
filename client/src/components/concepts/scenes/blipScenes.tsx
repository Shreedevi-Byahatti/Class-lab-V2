import React from "react";
import { BeatCaptionContext } from "./tinyScenes";

/**
 * AI Studio · Module 7 "The Hatch" — beat scenes for blip-l1-hatch.
 *
 * TWO KINDS OF SCENE, and they do NOT look alike. This is the shipped Tiny
 * convention, not a preference:
 *
 *  • STORY / PLACE  → <Frame>: a tinted 4:3 cabinet IS the room the beat happens
 *    in (tinyScenes EmptyNest, Meadow, CatShadow). Only for beats with no real
 *    art yet; a wired story beat renders a photo instead and never reaches here.
 *
 *  • TEACH  → NO frame. The scene fills the stage: a 20px headline with one
 *    coloured signal word, then the graphic, then a 14px sentence in #475569
 *    (tinyScenes dec-ifelse:1480, recap-command:1757). A tinted cabinet around
 *    a teach diagram reads as an empty panel with a small picture in it — the
 *    box that has no business on a lesson slide.
 *
 * And the teach graphic is a PICTURE OF THE REAL UI THE CHILD TOUCHES. Tiny's
 * concept slides draw the actual Blockly blocks in the actual block colours, so
 * the slide and the workspace are obviously the same thing. Ours draw the
 * actual trainer bench — its bucket cards, its crate, its TRAIN lever, its tray
 * — in the TrainerStage palette (#8839ef train, #e6e0f4 card ring, #fff8ec
 * crate, #38324f ink). Never a pseudo-code listing: a Grade 3 child reads the
 * blocks, not `if star -> put left`.
 *
 * The Blip itself is drawn rather than borrowed — it is the module's character
 * and must match the training bench and the rail exactly, or the child meets
 * three different robots.
 */

/**
 * PER-LESSON FLAVOUR. These scenes are shared across the module, and shared
 * used to mean "shows Lesson 1's things". L2-L5 were drawing ⭐ Stars and
 * 💛 Hearts on lessons about rockets, robots and donuts, captioning a page of
 * the manual with L1's law, and lighting "THE EYE" on Lesson 5 — the picture
 * contradicting the sentence under it. Every scene that draws a class card, a
 * manual page or a badge now reads its lesson instead, off the projectId the
 * beat renderer already passes in (ConceptBeats.tsx:555).
 *
 * A lesson missing here falls back to L1, which is how it behaved before.
 */
type Flavour = {
  /** the class cards this lesson's bench actually holds */
  cards: string[];
  /** two buckets for the mislabel/junk scene: [label, glyph] */
  buckets: [string, string][];
  /** the Hatch Manual page this lesson opens */
  manual: { title: string; sub: string };
  /** what the Blip gains, for the badge scene */
  socket: { glyph: string; label: string };
  /** the tray score the loop diagram shows */
  trayOf: number;
};
const L1_FLAVOUR: Flavour = {
  cards: ["⭐", "💛", "⭐"],
  buckets: [["⭐ Stars", "⭐"], ["💛 Hearts", "💛"]],
  manual: { title: "FEED IT\nEXAMPLES.", sub: "It eats nothing else." },
  socket: { glyph: "👁️", label: "THE EYE · LIT" },
  trayOf: 6,
};
const FLAVOUR: Record<string, Flavour> = {
  "blip-l1-hatch": L1_FLAVOUR,
  "blip-l2-feed-it": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🚀 Rockets", "🚀"], ["🤖 Robots", "🤖"]],
    manual: { title: "A COLLECTION\nWITH NAMES.", sub: "That is a dataset." },
    socket: { glyph: "🗂️", label: "THE SET · BUILT" },
    trayOf: 9,
  },
  "blip-l3-train-test": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🚀 Rockets", "🚀"], ["🤖 Robots", "🤖"]],
    manual: { title: "NEVER TRUST\nA BRIGHT GUESS.", sub: "Test it, then believe it." },
    socket: { glyph: "🎯", label: "THE SCORE · READ" },
    trayOf: 12,
  },
  "blip-l4-new-eyes": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🚀 Rockets", "🚀"], ["🤖 Robots", "🤖"]],
    manual: { title: "NEW EYES\nTELL THE TRUTH.", sub: "Your own tray flatters you." },
    socket: { glyph: "👀", label: "NEW EYES · PASSED" },
    trayOf: 12,
  },
  "blip-l5-break-it": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🚀 Rockets", "🚀"], ["🤖 Robots", "🤖"]],
    manual: { title: "TO GUARD IT,\nBREAK IT YOURSELF.", sub: "Then you will know the signs." },
    socket: { glyph: "🛡️", label: "THE GUARD · SET" },
    trayOf: 9,
  },
};
const flavourOf = (projectId?: string): Flavour => FLAVOUR[projectId ?? ""] ?? L1_FLAVOUR;

/**
 * The scenes that render inside <Frame>, i.e. the tinted cabinet. Exported so
 * scripts/validate-lessons.ts can FAIL a lesson that puts one on a teaching
 * beat — the rule below was written down here and then broken 10 times in one
 * afternoon, which is what a comment gets you instead of a check.
 * Keep in sync when a scene changes its wrapper.
 */
export const BOXED_BLIP_SCENES = [
  "blip-crate", "blip-wake", "blip-blorp", "blip-eye", "blip-next-crates",
] as const;

/** STORY beats only — the tinted cabinet is the place. Never wrap a teach
 *  scene in this; use <Teach> below. */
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

/* ─────────────────────────────────────────────────────────────────────────
 * TEACH scaffolding — the shipped shape of a concept slide (tinyScenes
 * dec-ifelse:1480, recap-command:1757). Headline, graphic, sentence, no box.
 * Authored at ~1.0; the beat stage scales the whole slide up to 1.6x, so
 * these sizes are the same ones the Tiny scenes use, not smaller.
 * ───────────────────────────────────────────────────────────────────────── */

/** The slide body: fills the stage, never paints a background of its own. */
const Teach: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: "#1e293b" }}>
    {children}
  </div>
);

/** The headline. Prefers the beat's AUTHORED caption (lesson JSON stays the
 *  source of truth for kid-facing words); `fallback` only covers a beat that
 *  ships no caption. One **signal** word renders in the module purple. */
const Head: React.FC<{ fallback: string }> = ({ fallback }) => {
  const authored = React.useContext(BeatCaptionContext);
  const text = authored && authored.trim() ? authored : fallback;
  return <div className="text-center text-[20px] font-extrabold leading-snug">{renderCap(text)}</div>;
};

/** The sentence under the graphic — the one place a full explanation belongs. */
const Line: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="text-center text-[14px] font-semibold max-w-[440px]" style={{ color: "#475569" }}>{children}</div>
);

/** A BlockLab block, in BlockLab's own colours — the child has dragged these.
 *  Same chip the Tiny concept slides draw (tinyScenes:1483-1487). */
const Block: React.FC<{ bg: string; indent?: boolean; head?: boolean; children: React.ReactNode }> = ({ bg, indent, head, children }) => (
  <span
    className="rounded text-white font-extrabold self-start"
    style={{ background: bg, fontSize: head ? 12 : 11, padding: head ? "4px 12px" : "3px 12px", marginLeft: indent ? 12 : 0 }}
  >{children}</span>
);

/** One class bucket off the training bench — same white card, same #e6e0f4
 *  ring, same count chip as the Class Shelf (TrainerStage.tsx:444-447), so the
 *  slide and the bench are visibly the same object. */
const Bucket: React.FC<{ label: string; cards: { glyph: string; bad?: boolean }[]; dim?: boolean }> = ({ label, cards, dim }) => (
  <div className="rounded-2xl p-2.5" style={{ background: "#fff", border: "1.5px solid #e6e0f4", opacity: dim ? 0.55 : 1 }}>
    <div className="flex items-center justify-between gap-3 mb-1.5 px-0.5">
      <span style={{ fontSize: 12, fontWeight: 800, color: "#38324f" }}>{label}</span>
      <span className="rounded-full px-2 py-0.5" style={{ fontSize: 11, fontWeight: 900, color: "#6f688c", background: "#f3f0fb" }}>{cards.length}</span>
    </div>
    <div className="flex gap-1.5">
      {cards.map((c, i) => (
        <div key={i} style={{ position: "relative", animation: c.bad ? "blip-wobble 1.6s ease-in-out infinite" : undefined }}>
          <Card glyph={c.glyph} size={38} ring={c.bad ? "#ef4444" : "#e6e0f4"} />
          {c.bad && (
            <span style={{ position: "absolute", top: -6, right: -6, width: 17, height: 17, borderRadius: 999, background: "#ef4444", color: "#fff", fontSize: 11, fontWeight: 900, display: "grid", placeItems: "center" }}>!</span>
          )}
        </div>
      ))}
    </div>
  </div>
);

/** One labelled beat of the feed → train → test loop. The 64px band is what
 *  keeps the three labels (and the arrows between them) on ONE baseline — the
 *  chips are different heights, so centring the row alone drifts them. */
const Stage: React.FC<{ label?: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex flex-col items-center gap-1.5">
    <div style={{ height: 64, display: "grid", placeItems: "center" }}>{children}</div>
    <span style={{ fontSize: 11.5, fontWeight: 800, color: "#475569", visibility: label ? undefined : "hidden" }}>{label ?? "."}</span>
  </div>
);
const Arrow = () => <Stage><span style={{ fontSize: 17, color: "#b9aede", fontWeight: 900 }}>→</span></Stage>;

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

/* ── 3 · the Hatch Manual, page one (TEACH — the module's law) ──────────── */
// The page is the object, so it gets a spine, a leaf behind it and a page
// number rather than a border: a real thing on the desk, not a bordered box.
const BlipManual: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const f = flavourOf(projectId);
  const page = Math.max(1, ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it"].indexOf(projectId ?? "") + 1);
  return (
  <Teach>
    <Head fallback="Page one: **feed it examples**." />
    <div style={{ position: "relative" }}>
      <div aria-hidden style={{ position: "absolute", inset: 0, background: "#f3e8cf", borderRadius: 8, transform: "rotate(2.6deg) translate(7px, 6px)" }} />
      <div style={{
        position: "relative", width: 262, padding: "13px 18px 18px",
        background: "#fffdf6", borderRadius: 8, borderLeft: "5px solid #e0cda2",
        transform: "rotate(-1.4deg)", boxShadow: "0 14px 28px -14px rgba(120,90,30,.6)",
      }}>
        <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: ".16em", color: "#b08b3a" }}>THE HATCH MANUAL</div>
        <div style={{ height: 1, background: "#eadfc2", margin: "7px 0 10px" }} />
        <div style={{ fontSize: 18, fontWeight: 900, color: "#5a4514", lineHeight: 1.22, letterSpacing: "-.01em" }}>
          {f.manual.title.split("\n").map((l, i) => <React.Fragment key={i}>{i ? <br /> : null}{l}</React.Fragment>)}
        </div>
        <div style={{ marginTop: 6, fontSize: 12.5, fontWeight: 800, color: "#8a6a2f" }}>{f.manual.sub}</div>
        {[0, 1, 2].map((i) => <div key={i} aria-hidden style={{ height: 1, background: "#f2e9d4", marginTop: i ? 8 : 13 }} />)}
        <div style={{ position: "absolute", bottom: 5, right: 11, fontSize: 9, fontWeight: 800, color: "#cdbb8e" }}>{page}</div>
      </div>
    </div>
    <Line>One page of the manual per lesson. This is the law you are working under today.</Line>
  </Teach>
  );
};

/* ── 4 · teach Blorp with cards, no words ──────────────────────────────── */
const BlipBlorp: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const [a, b] = flavourOf(projectId).buckets;
  return (
  <Frame bg="#e7f3ec">
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ fontSize: 42 }}>🧒</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", gap: 5 }}><Card glyph={a[1]} size={34} tilt={-4} /><Card glyph={a[1]} size={34} tilt={3} /></div>
        <div style={{ display: "flex", gap: 5 }}><Card glyph={b[1]} size={34} tilt={2} /><Card glyph={b[1]} size={34} tilt={-3} /></div>
      </div>
      <div style={{ fontSize: 42 }}>👽</div>
    </div>
    <div style={{ position: "absolute", top: 18, background: "#fff", borderRadius: 999, padding: "3px 12px", fontSize: 12, fontWeight: 800, color: "#c02626", border: "1.5px solid #f3c9c9" }}>
      🚫 no words
    </div>
    <Cap color="#2f6b4a">Show the cards. Never say the rule.</Cap>
  </Frame>
  );
};

/* ── 5 · a program has a rule slot, a Blip does not (TEACH) ─────────────── */
// The left half is PYTHON, not blocks. By class 66 this child has finished
// "Hello Python" (classes 54-65) and has typed a tool by hand; before that,
// JavaScript and a live website. Drawing Scratch-style blocks here would pitch
// the comparison years below them. It is their own code, in the editor's
// colours, so the pivot lands on something they genuinely own: sixty-five
// classes of telling a computer exactly what to do.
const BlipNoSlot = () => (
  <Teach>
    <Head fallback="Nowhere to type a rule. Only **show** it." />
    <div className="flex items-center gap-5">
      <div className="flex flex-col items-center gap-2">
        <div
          className="rounded-xl px-3.5 py-2.5 text-left"
          style={{ background: "#1e1b2e", border: "2px solid #3b3357", fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 11.5, lineHeight: 1.65 }}
        >
          <div><span style={{ color: "#c792ea" }}>if</span> <span style={{ color: "#f7f4ff" }}>shape ==</span> <span style={{ color: "#c3e88d" }}>"star"</span><span style={{ color: "#f7f4ff" }}>:</span></div>
          <div style={{ paddingLeft: 16, color: "#82aaff" }}>put_left()</div>
          <div><span style={{ color: "#c792ea" }}>else</span><span style={{ color: "#f7f4ff" }}>:</span></div>
          <div style={{ paddingLeft: 16, color: "#82aaff" }}>put_right()</div>
        </div>
        <span style={{ fontSize: 11.5, fontWeight: 800, color: "#64748b" }}>the rule YOU typed</span>
      </div>
      <span style={{ fontSize: 15, fontWeight: 900, color: "#94a3b8" }}>vs</span>
      <div className="flex flex-col items-center gap-2">
        <BlipHead size={88} eyes="dark" />
        <div className="flex items-center gap-1.5" style={{ background: "#fff", border: "2px dashed #cbd5e1", borderRadius: 9, padding: "5px 14px", fontSize: 11, fontWeight: 800, color: "#a8b2c1" }}>
          <span aria-hidden style={{ fontSize: 13 }}>🚫</span>
          <span style={{ textDecoration: "line-through" }}>rule: ______</span>
        </div>
        <span style={{ fontSize: 11.5, fontWeight: 800, color: "#8839ef" }}>no rule slot</span>
      </div>
    </div>
    <Line>Your code does exactly what you typed. Your Blip has nowhere to type a rule at all. The only way in is the cards you feed it.</Line>
  </Teach>
);

/* ── 6 · the junk card hiding in a bucket (TEACH) ───────────────────────── */
// Both buckets, drawn as the bench draws them, so the child can see the hunt
// they are about to do rather than a picture of the answer.
const BlipJunk: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const f = flavourOf(projectId);
  const [[aLabel, aGlyph], [bLabel, bGlyph]] = f.buckets;
  return (
  <Teach>
    <Head fallback="One card does **not** belong here." />
    <div className="flex items-start gap-3">
      <Bucket label={aLabel} cards={[{ glyph: aGlyph }, { glyph: aGlyph }, { glyph: bGlyph, bad: true }, { glyph: aGlyph }]} />
      <Bucket label={bLabel} cards={[{ glyph: bGlyph }, { glyph: bGlyph }, { glyph: bGlyph }]} dim />
    </div>
    <Line>Your Blip keeps missing the same tray card. Read the miss, then hunt the buckets for the card in the wrong home.</Line>
    <style>{"@keyframes blip-wobble{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}"}</style>
  </Teach>
  );
};

/* ── 7 · feed → train → test, the loop the module runs on (TEACH) ───────── */
// Not three generic icons: the crate, the TRAIN lever and the test tray, each
// lifted from the bench (crate #fff8ec/#ecd9b0, lever #8839ef→#FF2D87, tray
// #faf8ff — TrainerStage.tsx:468, :500, :583), so the recap names things the
// child physically tapped ten minutes ago.
const BlipLoop: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const f = flavourOf(projectId);
  return (
  <Teach>
    <Head fallback="Feed, **train**, test. That is training." />
    <div className="flex items-center gap-2.5">
      <Stage label="feed">
        <div className="rounded-xl px-2.5 py-2 flex gap-1.5" style={{ background: "#fff8ec", border: "1.5px dashed #ecd9b0" }}>
          {f.cards.map((g, i) => <Card key={i} glyph={g} size={30} ring="#ecd9b0" />)}
        </div>
      </Stage>
      <Arrow />
      <Stage label="train">
        <div className="rounded-full text-white font-extrabold" style={{ padding: "10px 18px", fontSize: 13, background: "linear-gradient(135deg,#8839ef,#FF2D87)", boxShadow: "0 6px 16px -6px rgba(136,57,239,.7)", animation: "blip-lever 2.2s ease-in-out infinite" }}>⚡ TRAIN</div>
      </Stage>
      <Arrow />
      <Stage label="test">
        <div className="rounded-xl px-2.5 py-2 flex items-center gap-2" style={{ background: "#faf8ff", border: "1.5px solid #eee9f8" }}>
          <Card glyph="✅" size={30} ring="#7fd292" />
          <Card glyph="✅" size={30} ring="#7fd292" />
          <span style={{ fontSize: 15, fontWeight: 900, color: "#38324f" }}>{f.trayOf}<span style={{ fontSize: 11, color: "#9b93b5" }}>/{f.trayOf}</span></span>
        </div>
      </Stage>
    </div>
    <div style={{ fontSize: 11.5, fontWeight: 800, color: "#8839ef" }}>↻ again, and again</div>
    <Line>Running the tray is the only way to see what it actually learned.</Line>
    <style>{"@keyframes blip-lever{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}"}</style>
  </Teach>
  );
};

/* ── 8 · the Eye lights: one of four sockets ───────────────────────────── */
const BlipEye: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const f = flavourOf(projectId);
  return (
  <Frame bg="#efe9fb">
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <BlipHead size={104} eyes="happy" />
      <div style={{ display: "flex", gap: 9, alignItems: "center" }}>
        {[f.socket.glyph, "", "", ""].map((g, i) => (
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
      <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: ".14em", color: "#9b93b5" }}>{f.socket.label}</div>
    </div>
    <Cap>One socket lit today: the Eye.</Cap>
    <style>{"@keyframes blip-socket{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}"}</style>
  </Frame>
  );
};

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

// Typed WITH projectId: the renderer passes it (ConceptBeats.tsx:555) and the
// shared scenes need it to draw the right lesson.
export const BLIP_SCENES: Record<string, React.ComponentType<{ projectId?: string }>> = {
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
