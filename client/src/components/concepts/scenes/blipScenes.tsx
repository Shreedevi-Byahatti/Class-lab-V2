import React from "react";
import { BeatCaptionContext } from "./tinyScenes";

/**
 * AI Studio · Module 7 "The Hatch" — beat scenes for blip-l1…blip-l5.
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
 *
 * NO NUMBER ON A SLIDE IS EVER AN AUTHORED SCORE. Same law as the bench
 * (TrainerStage.tsx:23-27, DESIGN.md §E): the engine produces every score a
 * child reads. A diagram of the tray may show the tray's SIZE — that is a
 * config fact, measured from PACKS — but its result is drawn as "?", which is
 * also the honest thing to draw, because you do not know until you run it.
 */

/**
 * PER-LESSON FLAVOUR. These scenes are shared across the module, and shared
 * used to mean "shows Lesson 1's things". L2-L5 were drawing ⭐ Stars and
 * 💛 Hearts on lessons about rockets, robots and donuts, captioning a page of
 * the manual with L1's law, opening four different mornings on the same serene
 * golden crate, and ending five different lessons on one identical badge.
 * Every scene that draws a class card, a manual page, a morning, a tomorrow or
 * a badge now reads its lesson instead, off the projectId the beat renderer
 * already passes in (ConceptBeats.tsx:555).
 *
 * A lesson missing here falls back to L1, which is how it behaved before.
 */

/** The lessons of Module 7 that exist today, in order. The manual's page
 *  number and the badge ladder both count off this list, so authoring L6 is:
 *  add its FLAVOUR entry and the pictures grow by themselves. */
const LESSON_ORDER = [
  "blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test",
  "blip-l4-new-eyes", "blip-l5-break-it", "blip-l6-unfair",
  "blip-l7-ghosts", "blip-l8-ghost-map", "blip-l9-drop-day",
] as const;
type LessonId = (typeof LESSON_ORDER)[number];
/** 0-based position of a lesson in the module. Unknown project → L1. */
const lessonNo = (projectId?: string): number => {
  const i = LESSON_ORDER.indexOf((projectId ?? "") as LessonId);
  return i < 0 ? 0 : i;
};

/** Which morning the lesson opens on (blip-crate). */
type DropKind = "washed-up" | "flood" | "shift" | "swap" | "night";
/** Which tomorrow it ends on (blip-next-crates). */
type NextKind = "three-crates" | "sealed-test" | "other-hands" | "night-visit" | "tilted-shelves";

type Flavour = {
  /** the class cards this lesson's bench actually holds */
  cards: string[];
  /** two buckets for the mislabel/junk scene: [label, glyph] */
  buckets: [string, string][];
  /** the Hatch Manual page this lesson opens */
  manual: { title: string; sub: string };
  /** the lesson's badge on the evolution ladder. DESIGN.md:158 names the
   *  ladder (Trainer · Collector · Tester · Explorer · Breaker · …) and
   *  blip-l1-hatch the-eye-glows says it out loud: "Nine lessons, nine
   *  badges, and four sockets across the whole module." So the BADGES are
   *  what advance per lesson; the four sockets are the four MODULES. */
  badge: { glyph: string; name: string };
  /** what the Blip gained today, in the module's small-caps voice */
  gain: string;
  /** the size of this lesson's test tray. MEASURED, never guessed —
   *  PACKS[id].cards.length via `pnpm -F @class-lab/api exec tsx`:
   *  blip-l1-tray 6 · blip-l2-tray 9 · blip-l3-tray 12 · blip-l4-crew 12 ·
   *  blip-l5-tray 9. Only the denominator is ever drawn. */
  trayOf: number;
  drop: DropKind;
  next: NextKind;
  /** caption fallbacks. A wired beat's own caption wins (BeatCaptionContext);
   *  these only cover a beat that ships none. */
  caps: { open: string; done: string; next: string };
};

const L1_FLAVOUR: Flavour = {
  cards: ["⭐", "💛", "⭐"],
  buckets: [["⭐ Stars", "⭐"], ["💛 Hearts", "💛"]],
  manual: { title: "FEED IT\nEXAMPLES.", sub: "It eats nothing else." },
  badge: { glyph: "⚡", name: "TRAINER" },
  gain: "THE EYE · LIT",
  trayOf: 6,
  drop: "washed-up",
  next: "three-crates",
  caps: {
    open: "A crate washed up behind the school.",
    done: "One socket lit today: the Eye.",
    next: "Tomorrow: three whole crates arrive.",
  },
};
const FLAVOUR: Record<string, Flavour> = {
  "blip-l1-hatch": L1_FLAVOUR,
  "blip-l2-feed-it": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🚀 Rockets", "🚀"], ["🤖 Robots", "🤖"]],
    manual: { title: "A COLLECTION\nWITH NAMES.", sub: "That is a dataset." },
    badge: { glyph: "🗂️", name: "COLLECTOR" },
    gain: "THE SET · BUILT",
    trayOf: 9,
    drop: "flood",
    next: "sealed-test",
    caps: {
      open: "The whole town sent stickers.",
      done: "You built its whole world.",
      next: "You saw it slip. How would you know?",
    },
  },
  "blip-l3-train-test": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🚀 Rockets", "🚀"], ["🤖 Robots", "🤖"]],
    manual: { title: "NEVER TRUST\nA BRIGHT GUESS.", sub: "Test it, then believe it." },
    badge: { glyph: "🎯", name: "TESTER" },
    gain: "THE SCORE · READ",
    trayOf: 12,
    drop: "shift",
    next: "other-hands",
    caps: {
      open: "The drop goes out today.",
      done: "You made the number move on purpose.",
      next: "It aced your cards. What about theirs?",
    },
  },
  "blip-l4-new-eyes": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🚀 Rockets", "🚀"], ["🤖 Robots", "🤖"]],
    manual: { title: "NEW EYES\nTELL THE TRUTH.", sub: "Your own tray flatters you." },
    badge: { glyph: "🧭", name: "EXPLORER" },
    gain: "NEW EYES · PASSED",
    trayOf: 12,
    drop: "swap",
    next: "night-visit",
    caps: {
      open: "The drop is from the whole town.",
      done: "It works for strangers now.",
      next: "Those were honest mistakes.",
    },
  },
  "blip-l5-break-it": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🚀 Rockets", "🚀"], ["🤖 Robots", "🤖"]],
    manual: { title: "TO GUARD IT,\nBREAK IT YOURSELF.", sub: "Then you will know the signs." },
    badge: { glyph: "🛡️", name: "BREAKER" },
    gain: "THE GUARD · SET",
    trayOf: 9,
    drop: "night",
    next: "tilted-shelves",
    caps: {
      open: "Somebody has been at the crates.",
      done: "You broke it. Then you fixed it.",
      next: "Next: nobody did anything wrong.",
    },
  },
  "blip-l6-unfair": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🚀 Rockets", "🚀"], ["🤖 Robots", "🤖"]],
    manual: { title: "IT IS ONLY AS FAIR\nAS ITS SHELVES.", sub: "Count the kinds, not just the cards." },
    badge: { glyph: "⚖️", name: "BALANCER" },
    gain: "THE SHELVES · FAIR",
    trayOf: 6,
    drop: "shift",
    next: "night-visit",
    caps: {
      open: "A crewmate's robot keeps going to Rockets.",
      done: "You found who was missing.",
      next: "Next: it sounds sure, and it is wrong.",
    },
  },
  "blip-l7-ghosts": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🤖 Robots", "🤖"], ["🧺 Something Else", "🧺"]],
    manual: { title: "BEWARE THE GHOST.", sub: "It shines brightest where it knows least." },
    badge: { glyph: "👻", name: "GHOST-HUNTER" },
    gain: "THE CHECK · FOREVER",
    trayOf: 6,
    drop: "night",
    next: "night-visit",
    caps: {
      open: "A mailbox on the belt. Hatch says robot.",
      done: "You can catch a ghost.",
      next: "Next: map every mistake.",
    },
  },
  "blip-l8-ghost-map": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🚀 Rockets", "🚀"], ["🤖 Robots", "🤖"]],
    manual: { title: "NO DROP SHIPS\nWITHOUT ITS MAP.", sub: "Write down where it fails." },
    badge: { glyph: "🗺️", name: "MAPMAKER" },
    gain: "THE MAP · DRAWN",
    trayOf: 24,
    drop: "shift",
    next: "night-visit",
    caps: {
      open: "Drop Day is tomorrow.",
      done: "You made the map.",
      next: "Next: Drop Day.",
    },
  },
  "blip-l9-drop-day": {
    cards: ["🚀", "🤖", "🍩"],
    buckets: [["🤖 Robots", "🤖"], ["🧺 Something Else", "🧺"]],
    manual: { title: "A TRAINED HATCH\nIS A PROMISE.", sub: "Keep it." },
    badge: { glyph: "🌟", name: "SHOWRUNNER" },
    gain: "THE EYE · LIT",
    trayOf: 8,
    drop: "swap",
    next: "three-crates",
    caps: {
      open: "Drop Day. The doors open.",
      done: "The Eye is lit.",
      next: "Three sockets are still dark.",
    },
  },
};
/** Exported for BlipDiagrams: the coded SVG teaching pictures are shared
 *  across the module too, and had the same defect these scenes were fixed for
 *  — Lesson 1's ⭐/💛 world drawn on a lesson about rockets and donuts. One
 *  flavour table, read by both renderers. */
export const flavourOf = (projectId?: string): Flavour => FLAVOUR[projectId ?? ""] ?? L1_FLAVOUR;

/** The three trainers whose cards L4 is built on. The lesson names them out
 *  loud (blip-l4-new-eyes swap-day: "Vik, Juno and Bo") and then never shows
 *  them, so "the crew" carried a whole lesson without a face. Each gets its
 *  own card ring, which is the point of the lesson: a different hand. */
const TRAINERS: readonly [string, string, string, string][] = [
  ["VIK", "🚀", "#a9c6ee", "🧒"],
  ["JUNO", "🤖", "#eeb4cd", "👧"],
  ["BO", "🍩", "#e6cb86", "👦"],
];

/**
 * The scenes that render inside <Frame>, i.e. the tinted cabinet. Exported so
 * scripts/validate-lessons.ts can FAIL a lesson that puts one on a teaching
 * beat — the rule below was written down here and then broken 10 times in one
 * afternoon, which is what a comment gets you instead of a check.
 * Keep in sync when a scene changes its wrapper.
 */
export const BOXED_BLIP_SCENES = [
  "blip-crate", "blip-wake", "blip-blorp", "blip-eye", "blip-next-crates",
  "blip-slopworks",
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

/** Every keyframe the module uses, in one place. Scenes used to each carry
 *  their own <style>, which is how blip-hop ended up defined in the scene that
 *  did not need it and missing from the one that did. Duplicate identical
 *  @keyframes are inert, so any scene may mount this. */
const KEYFRAMES = `
@keyframes blip-seam{0%,100%{opacity:.35}50%{opacity:1}}
@keyframes blip-socket{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
@keyframes blip-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes blip-wobble{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes blip-lever{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes blip-rise{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes blip-belt{0%,100%{transform:translateX(-5px)}50%{transform:translateX(5px)}}
@keyframes blip-puff{0%,100%{transform:translateY(0);opacity:.3}50%{transform:translateY(-7px);opacity:.65}}
@keyframes blip-torch{0%,100%{opacity:.55}50%{opacity:.9}}
`;
const Keyframes = () => <style>{KEYFRAMES}</style>;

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
 * STORY PROPS — the small objects the five mornings are built from. Drawn,
 * not emoji, wherever the emoji would be a guess about the child's OS: the
 * module already pays for OS-native emoji on the classes, and a missing glyph
 * in a story prop is a hole in the picture rather than a different rocket.
 * ───────────────────────────────────────────────────────────────────────── */

/** The ground the crates sit on. Absolute, so it never joins the grid. */
const Floor: React.FC<{ color: string }> = ({ color }) => (
  <div aria-hidden style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "26%", background: color }} />
);

/** A name tag. L4's three trainers are people, so they get labels. */
const Tag: React.FC<{ children: React.ReactNode; dark?: boolean }> = ({ children, dark }) => (
  <span style={{
    fontSize: 10, fontWeight: 900, letterSpacing: ".1em", borderRadius: 999, padding: "1.5px 8px",
    color: dark ? "#f1e8ff" : "#5b5379",
    background: dark ? "rgba(255,255,255,.14)" : "#fff",
    border: `1.5px solid ${dark ? "rgba(255,255,255,.28)" : "#e6e0f4"}`,
  }}>{children}</span>
);

/**
 * SLOPWORKS™ — the module's antagonist, and until now a name that lived in
 * exactly two teacherNotes and never reached a child (QA G). It is not a
 * hacker: it is an automated junk factory that floods the feed (DESIGN.md
 * B). The delivery slip is the thing a child can actually SEE, and it is
 * already in L5's narration word for word: "a delivery slip sitting on the
 * lid with a logo on it: SlopWorks".
 */
const SlopSlip: React.FC<{ tilt?: number }> = ({ tilt = -7 }) => (
  <div style={{
    transform: `rotate(${tilt}deg)`, background: "#fffdf6", borderRadius: 4, padding: "4px 9px 5px",
    boxShadow: "0 8px 16px -8px rgba(0,0,0,.75)", border: "1px solid #e7dcc6", whiteSpace: "nowrap",
  }}>
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <span aria-hidden style={{ width: 11, height: 11, borderRadius: 3, background: "linear-gradient(135deg,#ff2d87,#ffb000)", display: "inline-block" }} />
      <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: ".1em", color: "#c0186a" }}>SLOPWORKS</span>
    </div>
    <div style={{ marginTop: 2, fontSize: 8.5, fontWeight: 800, letterSpacing: ".1em", color: "#a99a7a" }}>DELIVERY NOTE</div>
  </div>
);

/** A biro loop scrawled over a drawing. L5's poisoned cards wear one on the
 *  bench (packs.ts), so the story picture wears the same mark. */
const Scribble: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg aria-hidden viewBox="0 0 40 40" width={size} height={size} style={{ position: "absolute", left: 0, top: 0 }}>
    <path d="M5 29 C 13 8, 19 34, 26 12 S 36 30, 36 17" fill="none" stroke="#3b5bdb" strokeWidth="3" strokeLinecap="round" opacity="0.92" />
  </svg>
);

/** One card off the SlopWorks line. Every one of them is the same card. */
const SlopCard: React.FC<{ delay?: number }> = ({ delay = 0 }) => (
  <div aria-hidden style={{
    width: 26, height: 26, borderRadius: 6, background: "#efeaf7", border: "2px solid #d8cfee",
    display: "grid", placeItems: "center", animation: `blip-rise 2.4s ease-in-out ${delay}s infinite`,
  }}>
    <svg viewBox="0 0 20 20" width={16} height={16}>
      <path d="M3 14 C7 4, 9 16, 12 6 S17 14, 17 9" fill="none" stroke="#a89dc6" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  </div>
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

/* ── 1 · the morning this lesson opens on ─────────────────────────────────
 * ONE scene id, five mornings. Four lessons used to open on the same serene
 * golden crate, L5's "somebody has been at the crates" included, which is the
 * picture flatly contradicting the sentence printed under it.
 *
 * The tints also carry the story doctrine (DESIGN.md B): a lesson's last beat
 * looks AHEAD and the next lesson's first beat looks BACK, so each cliffhanger
 * below wears the NEXT morning's colour and the two slides rhyme.
 * ─────────────────────────────────────────────────────────────────────────*/
const DROP_SKIN: Record<DropKind, { bg: string; cap: string; floor: string }> = {
  "washed-up": { bg: "#e9e3f7", cap: "#4a4370", floor: "#ddd4f0" },
  "flood":     { bg: "#f6eede", cap: "#5a4514", floor: "#ecdfc2" },
  "shift":     { bg: "#e4eefb", cap: "#33456b", floor: "#d3e0f3" },
  "swap":      { bg: "#e7f3ec", cap: "#2f6b4a", floor: "#d5e8dc" },
  "night":     { bg: "#2a2545", cap: "#f6e7bd", floor: "#1a162e" },
};

/** L1 · a crate washed up behind the school, and something inside is awake. */
const DropWashedUp = () => (
  <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
    <div style={{ fontSize: 92, filter: "drop-shadow(0 8px 14px rgba(74,67,112,.35))" }}>📦</div>
    {/* the seam of light — something inside is awake enough to glow */}
    <div style={{ position: "absolute", top: "38%", width: 96, height: 5, borderRadius: 4, background: "linear-gradient(90deg,transparent,#ffe9a8,transparent)", animation: "blip-seam 2.4s ease-in-out infinite" }} />
    <div style={{ position: "absolute", top: -14, right: -34, fontSize: 30, transform: "rotate(9deg)" }}>📖</div>
  </div>
);

/** L2 · the crate filled up again overnight, from everybody. Nine cards in
 *  fixed positions: the same picture on every screen, every render. */
const DropFlood = () => {
  const spray: [string, number, number, number][] = [
    ["🚀", -108, -22, -18], ["🤖", -76, -60, 9], ["🍩", -36, -84, -7],
    ["🚀", 4, -92, 12], ["🤖", 44, -74, -12], ["🍩", 82, -46, 16],
    ["🚀", 110, -10, -9], ["🍩", -122, 18, 7], ["🤖", 120, 24, -14],
  ];
  return (
    <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
      <div style={{ fontSize: 74, filter: "drop-shadow(0 8px 14px rgba(74,67,112,.3))" }}>📦</div>
      {spray.map(([g, x, y, r], i) => (
        <div key={i} style={{
          position: "absolute", left: "50%", top: "50%", marginLeft: x - 13, marginTop: y - 13,
          animation: `blip-rise 2.6s ease-in-out ${(i * 0.17).toFixed(2)}s infinite`,
        }}>
          <Card glyph={g} size={26} tilt={r} ring="#e0d3b4" />
        </div>
      ))}
    </div>
  );
};

/** L3 · the shift is about to start, and there are real people waiting. */
const DropShift = () => (
  <>
    <div style={{ position: "absolute", top: 16, display: "flex", alignItems: "center", gap: 6, background: "#fff", borderRadius: 999, padding: "3px 12px", border: "1.5px solid #d3e0f3", fontSize: 11.5, fontWeight: 900, letterSpacing: ".08em", color: "#3563a8" }}>
      <span aria-hidden>⏰</span> SHIFT STARTS
    </div>
    <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
      <div style={{ fontSize: 50, filter: "drop-shadow(0 6px 10px rgba(51,69,107,.3))" }}>📦</div>
      <div style={{ width: 116 }}>
        <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 7 }}>
          {["🚀", "🤖", "🍩"].map((g, i) => (
            <div key={g} style={{ animation: `blip-belt 2.6s ease-in-out ${(i * 0.22).toFixed(2)}s infinite` }}>
              <Card glyph={g} size={26} tilt={i === 1 ? 3 : -3} ring="#c9d9ef" />
            </div>
          ))}
        </div>
        <div aria-hidden style={{ height: 9, borderRadius: 5, background: "#b6c6e0", boxShadow: "inset 0 2px 0 rgba(255,255,255,.55)" }} />
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 2, fontSize: 30 }}>
        <span>🧒</span><span style={{ fontSize: 34 }}>🧑</span><span>👦</span>
      </div>
    </div>
  </>
);

/** L4 · swap day. Three trainers, named, each with a different hand. */
const DropSwap = () => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
    <div style={{ display: "flex", gap: 14 }}>
      {TRAINERS.map(([name, glyph, ring], i) => (
        <div key={name} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, animation: `blip-hop 2.4s ease-in-out ${(i * 0.22).toFixed(2)}s infinite` }}>
          <Card glyph={glyph} size={40} tilt={[-7, 3, 8][i]} ring={ring} />
          <Tag>{name}</Tag>
        </div>
      ))}
    </div>
    <div aria-hidden style={{ display: "flex", gap: 40, fontSize: 15, fontWeight: 900, color: "#8fbfa4" }}>
      <span>↓</span><span>↓</span><span>↓</span>
    </div>
    <div style={{ fontSize: 54, marginTop: -2, filter: "drop-shadow(0 6px 10px rgba(47,107,74,.3))" }}>📦</div>
  </div>
);

/** L5 · overnight. The crates are wrong and there is a slip on the lid. */
const DropNight = () => (
  <>
    <div aria-hidden style={{
      position: "absolute", top: -34, right: 22, width: 168, height: 226,
      background: "radial-gradient(closest-side, rgba(255,236,170,.34), rgba(255,236,170,0))",
      transform: "rotate(13deg)", animation: "blip-torch 3.2s ease-in-out infinite",
    }} />
    <div style={{ position: "relative", display: "flex", alignItems: "flex-end", gap: 8 }}>
      <div style={{ fontSize: 44, transform: "rotate(-15deg)", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.5))" }}>📦</div>
      <div style={{ position: "relative" }}>
        <div style={{ fontSize: 62, filter: "drop-shadow(0 6px 10px rgba(0,0,0,.5))" }}>📦</div>
        <div style={{ position: "absolute", top: -22, left: 6 }}><SlopSlip /></div>
      </div>
      <div style={{ position: "relative", transform: "rotate(9deg)", marginBottom: 4 }}>
        <Card glyph="🚀" size={40} ring="#8d81b8" />
        <Scribble />
      </div>
    </div>
  </>
);

const DROP_SCENES: Record<DropKind, React.ComponentType> = {
  "washed-up": DropWashedUp,
  "flood": DropFlood,
  "shift": DropShift,
  "swap": DropSwap,
  "night": DropNight,
};

const BlipCrate: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const f = flavourOf(projectId);
  const skin = DROP_SKIN[f.drop];
  const Body = DROP_SCENES[f.drop];
  return (
    <Frame bg={skin.bg}>
      <Body />
      <Floor color={skin.floor} />
      <Cap color={skin.cap}>{f.caps.open}</Cap>
      <Keyframes />
    </Frame>
  );
};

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
  const page = lessonNo(projectId) + 1;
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

/* ── 4 · be Hatch: cards, no words ──────────────────────────────── */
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
        <span style={{ fontSize: 11.5, fontWeight: 800, color: "#64748b" }}>a rule somebody typed</span>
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
    <Line>A typed rule does exactly what it says. Hatch has nowhere to type a rule at all. The only way in is the cards you feed it.</Line>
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
    <Line>Hatch keeps missing the same tray card. Read the miss, then hunt the buckets for the card in the wrong home.</Line>
    <Keyframes />
  </Teach>
  );
};

/* ── 7 · feed → train → test, the loop the module runs on (TEACH) ───────── */
// Not three generic icons: the crate, the TRAIN lever and the test tray, each
// lifted from the bench (crate #fff8ec/#ecd9b0, lever #8839ef→#FF2D87, tray
// #faf8ff — TrainerStage.tsx:468, :500, :583), so the recap names things the
// child physically tapped ten minutes ago.
//
// The tray reads "?" over its real size. It used to read a perfect score
// (6/6, 9/9, 12/12 by lesson), which is an authored result — the one thing
// TrainerStage.tsx:23-27 forbids, and the exact defect QA rejected the
// dataTable proposal for. "?" is also the truer picture: the whole reason
// the loop has a third box is that you do NOT know until you run it.
const BlipLoop: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const f = flavourOf(projectId);
  return (
  <Teach>
    <Head fallback="Feed, **train**, test. That is training." />
    {/* WRAPS. This is the module's only DOM-layout teach scene (every other
        picture is an SVG that scales), and as a fixed-width row it was clipped
        by the card's overflow-hidden below ~500px: measured on l3 the-loop at
        400px, 22px gone — the 🚀 sliced in half on the left and the tray score
        cut from "?/12" to "?/". Wrapping costs a second line on a phone and
        keeps every stage of the loop on screen. */}
    <div className="flex items-center justify-center gap-2.5 flex-wrap">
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
          <Card glyph="❌" size={30} ring="#f0a8a8" />
          <span style={{ fontSize: 15, fontWeight: 900, color: "#38324f" }}>?<span style={{ fontSize: 11, color: "#6f688c" }}>/{f.trayOf}</span></span>
        </div>
      </Stage>
    </div>
    <div style={{ fontSize: 11.5, fontWeight: 800, color: "#8839ef" }}>↻ again, and again</div>
    <Line>Running the tray is the only way to see what it actually learned.</Line>
    <Keyframes />
  </Teach>
  );
};

/* ── 7b · two trays, the honest test ──────────────────────────────────────
 * L4 introduces `generalization` on `the-prediction`, and it did so with a
 * talking slide: eval-lesson.mjs:250-257 fails a concept debut that carries no
 * scene, interaction or diagram ("renders as a placeholder, not a Let's try
 * demonstration"), and this was the module's only one.
 *
 * The picture is the concept and nothing else. The SAME Blip meets two trays,
 * and the one thing that differs is whose hand drew the cards — so the cards
 * on the right are the same three shapes in a visibly different hand, which
 * is exactly what blip-l4-crew is (packs.ts:478, three named hands).
 *
 * Deliberately NO score on either tray. The child has not run them yet, the
 * very next beat asks them to PREDICT, and TrainerStage.tsx:23-27 forbids
 * drawing a number the engine did not produce. The "?" is the step.
 * ─────────────────────────────────────────────────────────────────────────*/
const TrayBox: React.FC<{ tag: string; cards: string[]; ring: string; bg: string; foot: string; tilt?: boolean; mark?: string }> = ({ tag, cards, ring, bg, foot, tilt, mark }) => (
  <div className="flex flex-col items-center gap-1.5">
    <Tag>{tag}</Tag>
    <div className="rounded-xl px-2.5 py-2 flex items-center gap-1.5" style={{ background: bg, border: `1.5px solid ${ring}` }}>
      {cards.map((g, i) => <Card key={i} glyph={g} size={27} ring={ring} tilt={tilt ? [-13, 9, -6][i % 3] : 0} />)}
      {mark && <span style={{ fontSize: 16, fontWeight: 900, color: "#8839ef" }}>{mark}</span>}
    </div>
    <span style={{ fontSize: 10.5, fontWeight: 800, color: "#6f688c", maxWidth: 128, textAlign: "center", lineHeight: 1.3 }}>{foot}</span>
  </div>
);

const BlipTwoTrays: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const f = flavourOf(projectId);
  return (
    <Teach>
      <Head fallback="Two trays. **Both** fresh. One is harder." />
      <div className="flex items-center justify-center gap-3 flex-wrap">
        <TrayBox tag="✍️ your hand" cards={f.cards} ring="#cfeed8" bg="#f5fbf7" foot="the starter cards it studied" />
        <span style={{ fontSize: 17, color: "#b9aede", fontWeight: 900 }}>→</span>
        <div className="rounded-full text-white font-extrabold self-center" style={{ padding: "9px 15px", fontSize: 12.5, background: "linear-gradient(135deg,#8839ef,#FF2D87)", boxShadow: "0 6px 16px -6px rgba(136,57,239,.7)" }}>ONE HATCH</div>
        <span style={{ fontSize: 17, color: "#b9aede", fontWeight: 900 }}>→</span>
        <TrayBox tag="🧪 starter" cards={f.cards} ring="#cfeed8" bg="#f5fbf7" foot="fresh, same hand" mark="?" />
        <TrayBox tag="🙋 theirs" cards={f.cards} ring="#ecd9b0" bg="#fff8ec" foot="hands it has never seen" tilt mark="?" />
      </div>
      <Line>Both trays are fresh. One is drawn like its starter cards. One is drawn by hands it has never met.</Line>
    </Teach>
  );
};

/* ── 8 · the finale card ────────────────────────────────────────────────
 * The end of Lesson 5 used to be the same picture as the end of Lesson 1: one
 * socket, index 0, hardcoded. What actually advances per lesson is the BADGE
 * — blip-l1-hatch's own celebrate teacherNote says it: "Nine lessons, nine
 * badges, and four sockets across the whole module", and DESIGN.md C gives
 * the four sockets to the four MODULES (M7 Eye · M8 Voice · M9 Brush · M10
 * Stage). So the ladder counts lessons, the sockets count modules, and the
 * Eye stays lit from Lesson 1 on, exactly as L1's caption promises.
 *
 * The ladder is built from LESSON_ORDER, so it grows the day L6 is authored.
 * ─────────────────────────────────────────────────────────────────────────*/
const BlipEye: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const f = flavourOf(projectId);
  const idx = lessonNo(projectId);
  const n = LESSON_ORDER.length;
  const pip = n <= 5 ? 32 : 24;
  const gap = n <= 5 ? 8 : 5;
  return (
  <Frame bg="#efe9fb">
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 7 }}>
      <BlipHead size={74} eyes="happy" />

      {/* the badge ladder: one badge per lesson, today's is the bright one,
          the days already won are gold, the days ahead are dark and blank
          (a glyph there would spoil the lesson that has not happened). */}
      <div role="img" aria-label={`Badge earned: ${f.badge.name}`} style={{ display: "flex", gap, alignItems: "center" }}>
        {LESSON_ORDER.map((id, i) => {
          const b = (FLAVOUR[id] ?? L1_FLAVOUR).badge;
          const today = i === idx;
          const won = i < idx;
          return (
            <div key={id} aria-hidden style={{
              width: today ? pip + 6 : pip, height: today ? pip + 6 : pip, borderRadius: 999,
              background: today ? "#fff3cf" : won ? "#f7edd8" : "#ddd4f0",
              border: `2px solid ${today ? "#e8b93a" : won ? "#e0cda2" : "#cbc0e6"}`,
              display: "grid", placeItems: "center", fontSize: today ? 16 : 13,
              boxShadow: today ? "0 0 16px rgba(232,185,58,.8)" : "none",
              animation: today ? "blip-socket 1.8s ease-in-out infinite" : undefined,
            }}>{today || won ? b.glyph : ""}</div>
          );
        })}
      </div>
      <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: ".16em", color: "#9a7419" }}>
        BADGE: {f.badge.name}
      </div>

      {/* the four evolution sockets of the whole track. The Eye is Module 7's
          and it is lit; the other three belong to M8, M9 and M10. */}
      <div style={{ display: "flex", gap: 7, alignItems: "center", marginTop: 2 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} aria-hidden style={{
            width: 20, height: 20, borderRadius: 999,
            background: i === 0 ? "#fff3cf" : "#ddd4f0",
            border: `2px solid ${i === 0 ? "#e8b93a" : "#cbc0e6"}`,
            display: "grid", placeItems: "center", fontSize: 10,
          }}>{i === 0 ? "👁️" : ""}</div>
        ))}
        <span style={{ fontSize: 9.5, fontWeight: 900, letterSpacing: ".14em", color: "#6f688c", marginLeft: 4 }}>{f.gain}</span>
      </div>
    </div>
    <Cap>{f.caps.done}</Cap>
    <Keyframes />
  </Frame>
  );
};

/* ── 9 · tomorrow ───────────────────────────────────────────────────────
 * One scene id, four tomorrows. All three lessons that mount it were showing
 * L2's three arriving crates, under captions about a test it has never seen
 * (L2), other people's handwriting (L3) and somebody trying to break it (L4).
 * Each now wears the NEXT morning's tint, so the cliffhanger and the opening
 * it pays off are visibly the same day.
 * ─────────────────────────────────────────────────────────────────────────*/
const NEXT_SKIN: Record<NextKind, { bg: string; cap: string; floor: string }> = {
  "three-crates": { bg: "#f6eede", cap: "#5a4514", floor: "#ecdfc2" },
  "sealed-test":  { bg: "#e4eefb", cap: "#33456b", floor: "#d3e0f3" },
  "other-hands":  { bg: "#e7f3ec", cap: "#2f6b4a", floor: "#d5e8dc" },
  "night-visit":  { bg: "#241f3c", cap: "#f6e7bd", floor: "#161228" },
  // L6 has no morning yet, so this one wears the module's own lilac. When
  // blip-l6 lands, give it L6's opening tint like every other row here.
  "tilted-shelves": { bg: "#efe9fb", cap: "#4a4370", floor: "#ddd4f0" },
};

/** L1 · three whole crates arrive. */
const NextThreeCrates = () => (
  <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
    {["🚀", "🤖", "🍩"].map((g, i) => (
      <div key={g} style={{ textAlign: "center", animation: `blip-hop 2.2s ease-in-out ${(i * 0.25).toFixed(2)}s infinite` }}>
        <div style={{ fontSize: 26 }}>{g}</div>
        <div style={{ fontSize: 48, marginTop: -6 }}>📦</div>
      </div>
    ))}
  </div>
);

/** L2 · cards it has never seen, and a score card with nothing written on it. */
const NextSealedTest = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
    <div style={{ position: "relative", width: 92, height: 76 }}>
      {[0, 1, 2].map((i) => (
        <div key={i} aria-hidden style={{
          position: "absolute", left: i * 17, top: 4 - i * 3, transform: `rotate(${[-9, -2, 7][i]}deg)`,
          width: 50, height: 64, borderRadius: 9,
          background: "linear-gradient(135deg,#7d74a8,#5c5482)", border: "2px solid #4a4370",
          display: "grid", placeItems: "center", color: "#fffdf2", fontSize: 24, fontWeight: 900,
          boxShadow: "0 6px 14px -6px rgba(51,69,107,.7)",
        }}>?</div>
      ))}
    </div>
    <div style={{ background: "#fff", border: "2px solid #cfdcf0", borderRadius: 12, padding: "9px 11px" }}>
      <div style={{ fontSize: 9.5, fontWeight: 900, letterSpacing: ".14em", color: "#5d6d8c", marginBottom: 7 }}>NEVER SEEN</div>
      <div style={{ display: "flex", gap: 5 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} aria-hidden style={{ width: 15, height: 15, borderRadius: 4, border: "2px dashed #b9c8e2" }} />
        ))}
      </div>
    </div>
  </div>
);

/** L3 · three other people, and none of them draw like you. */
const NextOtherHands = () => (
  <div style={{ display: "flex", alignItems: "flex-end", gap: 16 }}>
    {TRAINERS.map(([name, glyph, ring, face], i) => (
      <div key={name} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, animation: `blip-hop 2.3s ease-in-out ${(i * 0.25).toFixed(2)}s infinite` }}>
        <Card glyph={glyph} size={34} tilt={[-8, 4, -3][i]} ring={ring} />
        <div style={{ fontSize: 30 }}>{face}</div>
        <Tag>{name}</Tag>
      </div>
    ))}
  </div>
);

/** L4 · tomorrow, somebody is trying. No name on it yet: L5 says the name. */
const NextNightVisit = () => (
  <>
    <div aria-hidden style={{ position: "absolute", top: 18, left: 26, fontSize: 24, opacity: 0.85 }}>🌙</div>
    <div aria-hidden style={{
      position: "absolute", bottom: "23%", left: "10%", width: 168, height: 18, borderRadius: "50%",
      background: "rgba(0,0,0,.45)", filter: "blur(5px)", transform: "skewX(-30deg)",
    }} />
    <div style={{ position: "relative", display: "flex", alignItems: "flex-end", gap: 9 }}>
      <div style={{ fontSize: 42, transform: "rotate(-12deg)", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.55))" }}>📦</div>
      <div style={{ fontSize: 58, filter: "drop-shadow(0 6px 10px rgba(0,0,0,.55))" }}>📦</div>
      <div style={{ position: "absolute", right: -30, top: -14, transform: "rotate(11deg)" }}>
        <Card glyph="🤖" size={34} ring="#8d81b8" />
        <Scribble size={34} />
      </div>
    </div>
  </>
);

/** L5 · everyone played fair and the shelves still came out uneven. This is
 *  L6's whole set-piece (the Manual: "IT IS ONLY AS FAIR AS ITS SHELVES"),
 *  and L5 is the one lesson in the module that ends on a text card instead of
 *  a picture. No counts are printed: the piles ARE the count. */
const NextTiltedShelves = () => {
  const stacks: [string, number][] = [["🚀", 5], ["🤖", 5], ["🍩", 1]];
  return (
    <>
      <div style={{ position: "absolute", top: 16, display: "flex", alignItems: "center", gap: 6, background: "#fff", borderRadius: 999, padding: "3px 12px", border: "1.5px solid #e0d6f5", fontSize: 11.5, fontWeight: 900, letterSpacing: ".07em", color: "#8839ef" }}>
        <span aria-hidden>⚖️</span> EVERYONE PLAYED FAIR
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 17 }}>
        {stacks.map(([g, h]) => (
          <div key={g} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
            <Card glyph={g} size={30} ring="#ded5f2" />
            {Array.from({ length: h }).map((_, i) => (
              <div key={i} aria-hidden style={{
                width: 34, height: 9, borderRadius: 3,
                background: i % 2 ? "#f7f4ff" : "#fff", border: "1.5px solid #ded5f2",
              }} />
            ))}
          </div>
        ))}
      </div>
    </>
  );
};

const NEXT_SCENES: Record<NextKind, React.ComponentType> = {
  "three-crates": NextThreeCrates,
  "sealed-test": NextSealedTest,
  "other-hands": NextOtherHands,
  "night-visit": NextNightVisit,
  "tilted-shelves": NextTiltedShelves,
};

const BlipNextCrates: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const f = flavourOf(projectId);
  const skin = NEXT_SKIN[f.next];
  const Body = NEXT_SCENES[f.next];
  return (
    <Frame bg={skin.bg}>
      <Body />
      <Floor color={skin.floor} />
      <Cap color={skin.cap}>{f.caps.next}</Cap>
      <Keyframes />
    </Frame>
  );
};

/* ── 10 · SlopWorks, across town ────────────────────────────────────────
 * The module's antagonist, on screen at last. It is not a villain with a
 * plan and it never hacks anything (DESIGN.md B): it is a factory with no
 * taste, printing the same card a million times, and the only defence is a
 * person who can tell good examples from junk. Which is the child.
 *
 * STORY, so it lives in the cabinet and is listed in BOXED_BLIP_SCENES —
 * legal on story / celebrate / cliffhanger beats only.
 * ─────────────────────────────────────────────────────────────────────────*/
const BlipSlopWorks = () => (
  <Frame bg="#efe6f6">
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 12 }}>
        <div>
          <div style={{ display: "flex", gap: 11, justifyContent: "center", marginBottom: -1 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <span aria-hidden style={{ fontSize: 15, animation: `blip-puff 2.8s ease-in-out ${(i * 0.32).toFixed(2)}s infinite` }}>☁️</span>
                <div aria-hidden style={{ width: 9, height: 15, background: "#5c5482", borderRadius: "2px 2px 0 0" }} />
              </div>
            ))}
          </div>
          <div style={{
            width: 116, height: 62, borderRadius: "6px 6px 3px 3px",
            background: "linear-gradient(180deg,#6b6394,#4a4370)", display: "grid", placeItems: "center",
            boxShadow: "0 10px 22px -10px rgba(0,0,0,.55)",
          }}>
            <span style={{ fontSize: 11, fontWeight: 900, letterSpacing: ".09em", color: "#ffd9ec" }}>SLOPWORKS™</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {[0, 1].map((r) => (
            <div key={r} style={{ display: "flex", gap: 5 }}>
              {[0, 1, 2, 3].map((c) => <SlopCard key={c} delay={Number(((r * 4 + c) * 0.13).toFixed(2))} />)}
            </div>
          ))}
          <div aria-hidden style={{ height: 8, borderRadius: 4, background: "#c6bce4", marginTop: 1 }} />
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <Card glyph="🚀" size={36} tilt={-7} ring="#e8b93a" />
        <Tag>✏️ YOURS</Tag>
      </div>
    </div>
    <Cap>SlopWorks makes a million cards a day. All the same.</Cap>
    <Keyframes />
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
  "blip-two-trays": BlipTwoTrays,
  "blip-eye": BlipEye,
  "blip-next-crates": BlipNextCrates,
  "blip-slopworks": BlipSlopWorks,
};
