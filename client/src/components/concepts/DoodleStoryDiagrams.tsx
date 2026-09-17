/* ── Teach the Machine — pictures for the story, celebration and cliffhanger beats
 *
 * DoodleDiagrams.tsx illustrated the 52 TEACHING explainers. This file finishes
 * the job: the 41 beats that were still text on a coloured card.
 *
 * WHY THIS FILE IS LAID OUT DIFFERENTLY FROM ITS SIBLING
 *
 * The teaching diagrams position every element by hand inside a 500-wide
 * viewBox. That is right for them — they show a MECHANISM, and an arrow has to
 * land on one specific tray. It is the wrong tool here, and the first attempt
 * at this file proved it: 30 of 41 figures came out with a caption past the
 * frame, a label sitting on a name tag, or the whole drawing 40px left of
 * centre, because every coordinate was typed by someone who cannot measure text.
 *
 * So these are built from CSS flex instead. Rows centre themselves, captions
 * wrap, and the frame is exactly as tall as its contents. Overflow, collision,
 * off-centre and dead space are not bugs to hunt and nudge here — they are
 * unrepresentable. Only the NOUNS are SVG, each a fixed-size icon with its own
 * viewBox, so a circle card is the same circle card in every figure.
 *
 * `pnpm check:diagrams` measures all 93 in a real browser and fails on any of
 * those four faults.
 *
 * The celebrations and cliffhangers are deliberately near-identical to one
 * another, built from two shared shapes. A recurring reward should be
 * recognisable at a glance; ten different celebration pictures would read as
 * ten unrelated events instead of one running story.
 */
import { useId } from "react";
import type { ComponentType, ReactNode } from "react";
// relative, not "@/": validate-lessons reads this headless, where no vite alias resolves
import { LD_KEYFRAMES, fx, INK, SUB, OPEN_GREEN, COVER_RED, BLOCK_PURPLE } from "./LessonDiagrams";

/* ─── palette (matches DoodleDiagrams) ───────────────────────────────────── */
const PAPER = "#ffffff";
const EDGE = "#d9d2ee";
const MUTED = "#8b86a4";
const WASH = "#faf8ff";
const EVENT_AMBER = "#d9a012";
const WORLD_BLUE = "#4EA1FF";

/* ─── container ──────────────────────────────────────────────────────────── */

/** Same width contract as Frame — a definite 500px basis capped at 100%, so it
 *  survives the shrink-to-fit parent FigureSlide uses — but the height is
 *  whatever the content needs. That is what removes "dead space" and "overflow"
 *  as possible faults rather than as bugs to be found. */
function Fig({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden className="relative" style={{ width: 500, maxWidth: "100%" }}>
      <style>{LD_KEYFRAMES}</style>
      <div className="flex flex-col items-center gap-3 px-4 py-4">{children}</div>
    </div>
  );
}

/** A centred row of nouns. Wraps rather than overflows on a narrow rail. */
function Row({ children, gap = 14, delay = 0 }: { children: ReactNode; gap?: number; delay?: number }) {
  return (
    <div className="flex flex-wrap items-center justify-center" style={{ gap, ...fx("ld-rise", delay) }}>
      {children}
    </div>
  );
}

/** A noun with a small word under it. */
function Under({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center" style={{ gap: 5 }}>
      {children}
      {label ? (
        <span style={{ fontSize: 11, fontWeight: 600, color: MUTED, textAlign: "center", maxWidth: 136, lineHeight: 1.3 }}>{label}</span>
      ) : null}
    </div>
  );
}

const Pill = ({ text, color = BLOCK_PURPLE }: { text: string; color?: string }) => (
  <span style={{ background: color, color: "#fff", fontSize: 10.5, fontWeight: 800, letterSpacing: 0.2, padding: "4px 11px", borderRadius: 999, whiteSpace: "nowrap" }}>
    {text}
  </span>
);

const Bubble = ({ text, tone = INK, fill = "#fff7ed" }: { text: string; tone?: string; fill?: string }) => (
  <span style={{ background: fill, color: tone, border: `1.8px solid ${tone}`, fontSize: 12, fontWeight: 700, padding: "6px 13px", borderRadius: 999, maxWidth: 250, textAlign: "center", lineHeight: 1.35 }}>
    {text}
  </span>
);

/** The one-line takeaway under a figure. Wraps; cannot run past the frame. */
const Cap = ({ text }: { text: string }) => (
  <p style={{ fontSize: 11.5, fontWeight: 700, color: SUB, textAlign: "center", maxWidth: 430, margin: 0, lineHeight: 1.5 }}>{text}</p>
);

/* ─── nouns, each a fixed-size icon ──────────────────────────────────────── */

type Glyph = "circle" | "triangle" | "cloud" | "zigzag" | "blank";

function glyphPath(kind: Glyph, rot: number) {
  const c = 32, r = 15;
  const stroke = { fill: "none", stroke: INK, strokeWidth: 2.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (kind === "blank") return null;
  if (kind === "circle") return <circle cx={c} cy={c} r={r} {...stroke} />;
  if (kind === "cloud")
    return (
      <g {...stroke}>
        <circle cx={c - 10} cy={c + 3} r={8} />
        <circle cx={c} cy={c - 3} r={10} />
        <circle cx={c + 10} cy={c + 3} r={8} />
      </g>
    );
  if (kind === "zigzag")
    return <polyline points={[-1, -0.5, 0, 0.5, 1].map((t, i) => `${c + t * 16},${c + (i % 2 ? -7 : 7)}`).join(" ")} {...stroke} />;
  const pts = [0, 1, 2]
    .map((i) => {
      const a = (rot * Math.PI) / 180 - Math.PI / 2 + (i * 2 * Math.PI) / 3;
      return `${c + r * Math.cos(a)},${c + r * Math.sin(a) + 1}`;
    })
    .join(" ");
  return <polygon points={pts} {...stroke} />;
}

/** The child's drawing on a paper card — the module's central noun. */
function Doodle({ kind = "circle", rot = 0, tag, tagTone = BLOCK_PURPLE, size = 56 }: {
  kind?: Glyph; rot?: number; tag?: string; tagTone?: string; size?: number;
}) {
  return (
    <div className="flex flex-col items-center" style={{ gap: 4 }}>
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <rect x={3} y={3} width={58} height={58} rx={8} fill={PAPER} stroke={EDGE} strokeWidth={2.2} />
        {glyphPath(kind, rot)}
      </svg>
      {tag ? <Pill text={tag} color={tagTone} /> : null}
    </div>
  );
}

/** The classifier: an instrument panel. Never a face — the curriculum is
 *  explicit that the learner is a tool and not the mentor. */
function LearnerIcon({ state = "on", label = "learner", w = 88 }: { state?: "on" | "off"; label?: string; w?: number }) {
  const lit = state === "on" ? OPEN_GREEN : "#c9c4dd";
  return (
    <div className="flex flex-col items-center" style={{ gap: 4 }}>
      {/* The module's central noun, drawn in ~30 figures. It used to be three
       *  grey bars and a dot, which reads as a loading skeleton — an unloaded
       *  image sitting next to two crisp tray cards. A lens says what the thing
       *  actually does: it LOOKS at a drawing and says one of two names. */}
      <svg viewBox="0 0 92 62" width={w} height={(w * 62) / 92}>
        <rect x={2} y={2} width={88} height={58} rx={9} fill={WASH} stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <circle cx={46} cy={28} r={15} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={2.4} />
        <circle cx={46} cy={28} r={6.5} fill={BLOCK_PURPLE} />
        <circle cx={41.5} cy={23.5} r={2.2} fill="#fff" opacity={0.9} />
        <circle cx={16} cy={51} r={4.5} fill={lit} />
        <rect x={26} y={47} width={30} height={7} rx={3.5} fill={EDGE} />
      </svg>
      {label ? <span style={{ fontSize: 10, fontWeight: 700, color: MUTED }}>{label}</span> : null}
    </div>
  );
}

/** A labelled drawer: one of the learner's two possible answers. */
const TRAY_S = 0.8;           // 30px glyph → 24px inside a 42-tall tray
const TRAY_CX = 46, TRAY_CY = 23;  // the centre of the tray rect (2..90, 2..44)
function TrayIcon({ name, kind }: { name: string; kind: Glyph }) {
  return (
    <div className="flex flex-col items-center" style={{ gap: 5 }}>
      <svg viewBox="0 0 92 46" width={92} height={46}>
        <rect x={2} y={2} width={88} height={42} rx={8} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        {/* glyphPath draws a ~30px shape centred on (32,32). The offset here
         *  used to be hand-tuned to translate(14,-9) scale(0.58), which put the
         *  shape's centre at (32.6, 9.6) — small, off to the left, and half
         *  above the tray's top edge. Every tray in the module rendered that
         *  way. Put its centre ON the tray's centre instead of guessing. */}
        <g transform={`translate(${TRAY_CX - 32 * TRAY_S},${TRAY_CY - 32 * TRAY_S}) scale(${TRAY_S})`}>
          {glyphPath(kind, 0)}
        </g>
      </svg>
      <Pill text={name} />
    </div>
  );
}

/** A world tile: what a checked drawing is allowed to open. */
function WorldIcon({ name, night, dim, bare, w = 88 }: { name: string; night?: boolean; dim?: boolean; bare?: boolean; w?: number }) {
  // Per INSTANCE, not per appearance. The id used to be derived from the props,
  // so two tiles of the same world on one page shared one <defs>. A lesson only
  // ever renders one figure at a time so it never showed there — but the figure
  // contact sheet renders all 95 at once, and a tile whose gradient was defined
  // inside a hidden card painted white. A tool that lies about the artwork is
  // worse than no tool.
  const id = `sk${useId().replace(/:/g, "")}`;
  return (
    <div className="flex flex-col items-center" style={{ gap: 5, opacity: dim ? 0.55 : 1 }}>
      <svg viewBox="0 0 92 58" width={w} height={(w * 58) / 92}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={night ? "#2b2160" : "#7fd3ff"} />
            <stop offset="1" stopColor={night ? "#0a0630" : "#1b7fbf"} />
          </linearGradient>
        </defs>
        <rect x={2} y={2} width={88} height={54} rx={8} fill={`url(#${id})`} stroke={EDGE} strokeWidth={2} />
        {/* Without these a night world is a near-black rectangle and a dimmed
         *  one is a flat grey slab — both read as a failed image rather than a
         *  place. A few marks is all it takes to say "sky". */}
        {night
          ? [[20, 14], [38, 22], [58, 12], [72, 26], [30, 32], [66, 36]].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={i % 2 ? 1 : 1.5} fill="#fff" opacity={0.85} />
            ))
          : [[26, 18, 7], [40, 16, 9], [54, 19, 6]].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#fff" opacity={0.42} />
            ))}
        <path d="M 2 44 h 88 v 8 a 8 8 0 0 1 -8 8 h -72 a 8 8 0 0 1 -8 -8 z" fill={night ? "#151033" : "#0f5c8f"} opacity={0.8} />
      </svg>
      {bare ? null : <span style={{ fontSize: 10.5, fontWeight: 700, color: MUTED }}>{name}</span>}
    </div>
  );
}

/** One block from the child's stack. */
function BlockIcon({ kind, text }: { kind: "hat" | "open" | "play"; text: string }) {
  const tone = kind === "hat" ? EVENT_AMBER : kind === "open" ? WORLD_BLUE : BLOCK_PURPLE;
  return (
    <span style={{ background: tone, color: "#fff", fontSize: 11, fontWeight: 800, padding: "7px 13px", borderRadius: kind === "hat" ? "12px 12px 5px 5px" : 5, whiteSpace: "nowrap", minWidth: 118, textAlign: "center" }}>
      {text}
    </span>
  );
}

/** The separate test pad: a drawing that is NOT in the trays. */
function PadIcon({ kind = "blank", rot = 0, size = 56 }: { kind?: Glyph; rot?: number; size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size}>
      <rect x={3} y={3} width={58} height={58} rx={8} fill={PAPER} stroke="#93b9f5" strokeWidth={2.4} strokeDasharray="7 5" />
      {glyphPath(kind, rot)}
    </svg>
  );
}

/** The child's stand at the Expo. Empty in lesson 1, full by lesson 10. */
function StandIcon({ children, w = 160 }: { children?: ReactNode; w?: number }) {
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 168 22" width={w} height={(w * 22) / 168}>
        <path d="M 6 16 Q 84 3 162 16" fill="none" stroke={EDGE} strokeWidth={2} />
        {[0.2, 0.4, 0.6, 0.8].map((t, i) => {
          const x = 6 + 156 * t;
          const y = 16 - (t < 0.5 ? t * 20 : (1 - t) * 20);
          return <path key={i} d={`M ${x - 6} ${y} l 6 11 l 6 -11 z`} fill={[BLOCK_PURPLE, OPEN_GREEN, EVENT_AMBER, WORLD_BLUE][i]} opacity={0.55} />;
        })}
      </svg>
      <div className="flex items-end justify-center" style={{ minHeight: children ? 0 : 10 }}>{children}</div>
      <svg viewBox="0 0 168 30" width={w} height={(w * 30) / 168}>
        <rect x={2} y={0} width={164} height={9} rx={3} fill={PAPER} stroke={EDGE} strokeWidth={2} />
        <rect x={16} y={9} width={6} height={20} fill={WASH} stroke={EDGE} strokeWidth={2} />
        <rect x={146} y={9} width={6} height={20} fill={WASH} stroke={EDGE} strokeWidth={2} />
      </svg>
    </div>
  );
}

/** A visitor: a plain marker, never a face. People in this module's art are
 *  hands and backs, so a drawn face here would be the only one anywhere. */
function GuestIcon({ tone = MUTED, size = 44 }: { tone?: string; size?: number }) {
  return (
    // The shoulders used to peak at y≈36 under a head ending at y≈22.5 — a 14px
    // gap in a 50px box, so the head read as a circle floating on its own and
    // the body as an unrelated stroke. The arc now closes to a neck.
    <svg viewBox="0 0 44 50" width={size} height={(size * 50) / 44}>
      <circle cx={22} cy={13} r={9.5} fill="none" stroke={tone} strokeWidth={2.4} />
      <path d="M 2.5 46 a 19.5 19.5 0 0 1 39 0" fill="none" stroke={tone} strokeWidth={2.4} strokeLinecap="round" />
    </svg>
  );
}

const Tick = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size}>
    <circle cx={12} cy={12} r={11} fill={OPEN_GREEN} />
    <path d="M 6.5 12.4 l 3.6 3.6 l 7.4 -7.8" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Cross = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size}>
    <circle cx={12} cy={12} r={11} fill={COVER_RED} />
    <path d="M 8 8 l 8 8 M 16 8 l -8 8" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
  </svg>
);
const Then = ({ tone = MUTED }: { tone?: string }) => (
  <svg viewBox="0 0 38 16" width={38} height={16}>
    <path d="M 2 8 H 27" stroke={tone} strokeWidth={2.6} strokeLinecap="round" />
    <path d="M 25 3.5 L 33 8 L 25 12.5 z" fill={tone} />
  </svg>
);

/** A blank the child fills in. */
const Blank = ({ w = 92 }: { w?: number }) => (
  <span style={{ display: "inline-block", width: w, height: 22, borderRadius: 6, background: WASH, border: `1.8px dashed ${BLOCK_PURPLE}` }} />
);

const Saved = ({ label }: { label: string }) => (
  <span className="flex items-center" style={{ gap: 8, background: "#f2fbf4", border: `2px solid ${OPEN_GREEN}`, borderRadius: 10, padding: "7px 14px", maxWidth: 420, ...fx("ld-rise", 0.2) }}>
    <Tick size={19} />
    <span style={{ fontSize: 12.5, fontWeight: 700, color: INK, lineHeight: 1.3 }}>{label}</span>
  </span>
);

/* ─── the two recurring shapes ───────────────────────────────────────────── */

type Piece = { kind?: Glyph; rot?: number; tag?: string; learner?: boolean; world?: string; night?: boolean; block?: "hat" | "open" | "play"; text?: string };

function piece(p: Piece, i: number, bare = false) {
  if (p.learner) return <LearnerIcon key={i} w={80} label={bare ? "" : "learner"} />;
  if (p.world) return <WorldIcon key={i} name={p.world} night={p.night} w={80} bare={bare} />;
  if (p.block) return <BlockIcon key={i} kind={p.block} text={p.text ?? ""} />;
  return <Doodle key={i} kind={p.kind} rot={p.rot} tag={p.tag} size={52} />;
}

/** "Here is what you now have." Every celebration beat. */
const made = (label: string, pieces: Piece[]): ComponentType =>
  function Made() {
    return (
      <Fig>
        <Pill text="saved in your studio" color={OPEN_GREEN} />
        <Row gap={16} delay={0.06}>{pieces.map((p, i) => piece(p, i))}</Row>
        <Saved label={label} />
      </Fig>
    );
  };

/** "And next time…" Every cliffhanger: what you have, then what is coming. */
const next = (nowLabel: string, thenLabel: string, now: Piece[], then: Piece[]): ComponentType =>
  function Next() {
    return (
      <Fig>
        <Row gap={10}>
          <Pill text="today" color={MUTED} />
          <span style={{ width: 92 }} />
          <Pill text="next time" color={BLOCK_PURPLE} />
        </Row>
        <Row gap={18} delay={0.08}>
          <Under label={nowLabel}>
            <div className="flex items-center" style={{ gap: 10 }}>{now.map((p, i) => piece(p, i, true))}</div>
          </Under>
          <Then tone={BLOCK_PURPLE} />
          <Under label={thenLabel}>
            <div className="flex items-center" style={{ gap: 10 }}>{then.map((p, i) => piece(p, i, true))}</div>
          </Under>
        </Row>
      </Fig>
    );
  };

/* ─── story openers ──────────────────────────────────────────────────────── */

const ExpoInvite = () => (
  <Fig>
    <Pill text="the Doodle Expo" />
    <Row gap={26}>
      <StandIcon w={150} />
      <StandIcon w={118} />
    </Row>
    <Bubble text="What will you make?" />
    <Cap text="Your stand is empty. Everything that ends up on it, you will have made." />
  </Fig>
);

const DrawingActs = () => (
  <Fig>
    <Row gap={10}>
      <Doodle kind="circle" size={52} />
      <Then />
      <WorldIcon name="ocean" w={82} />
      <span style={{ width: 10 }} />
      <Doodle kind="triangle" size={52} />
      <Then />
      <WorldIcon name="space" night w={82} />
    </Row>
    <Pill text="that is the idea" color={EVENT_AMBER} />
    <Cap text="You draw a circle and the ocean answers. You draw a triangle and the rocket goes up." />
  </Fig>
);

const MakerBrief = () => (
  <Fig>
    <Pill text="my maker plan" />
    <Row gap={10}>
      <span style={{ fontSize: 13.5, fontWeight: 700, color: INK }}>I draw</span>
      <Blank />
      <span style={{ fontSize: 13.5, fontWeight: 700, color: INK }}>and my world</span>
      <Blank />
    </Row>
    <Pill text="you fill these in" color={OPEN_GREEN} />
    <Cap text="Two blanks. Your answers decide what every lesson after this one builds." />
  </Fig>
);

const ShowAGuest = () => (
  <Fig>
    <Row gap={18}>
      <Under label="your guest"><GuestIcon /></Under>
      <Then />
      <Under label="your stand"><StandIcon w={140}><PadIcon kind="circle" size={44} /></StandIcon></Under>
    </Row>
    <Row gap={10} delay={0.12}>
      <Cross size={20} />
      <Bubble text="Their turn, their hand." tone={COVER_RED} fill="#fdf0f0" />
    </Row>
    <Cap text="Ask what they think will happen. Do not reach over and do it for them." />
  </Fig>
);

const YourExamples = () => (
  <Fig>
    <Pill text="your hand, your examples" />
    <Row gap={11}>
      <Doodle kind="circle" size={48} />
      <Doodle kind="circle" rot={12} size={48} />
      <Doodle kind="triangle" size={48} />
      <Doodle kind="triangle" rot={-14} size={48} />
      <Then />
      <LearnerIcon state="off" label="not taught yet" w={82} />
    </Row>
    <Cap text="Nobody draws these for you. The learner stays dark until you do." />
  </Fig>
);

const NameGoesWithIt = () => (
  <Fig>
    <Pill text="drawing + name" color={OPEN_GREEN} />
    <Row gap={16}>
      <Doodle kind="circle" tag="circle" size={62} />
      <Bubble text="A picture with no name teaches nothing." />
    </Row>
    <Cap text="A teaching example is two things joined: the drawing, and the group it belongs to." />
  </Fig>
);

const BecomeTheTester = () => (
  <Fig>
    <Row gap={14}>
      <LearnerIcon w={84} label="taught" />
      <Then />
      <Under label="test pad"><PadIcon size={54} /></Under>
    </Row>
    <Bubble text="And a drawing it has never seen?" />
    <Cap text="You taught it. Now you find out what it really does." />
  </Fig>
);

const TesterNoticesTruth = () => (
  <Fig>
    <Pill text="a tester" />
    <Row gap={12}>
      <Bubble text="I hope it gets them right." tone={COVER_RED} fill="#fdf0f0" />
      <Cross size={20} />
      <Bubble text="I write what happened." tone={OPEN_GREEN} fill="#f2fbf4" />
    </Row>
    <Cap text="Hoping changes nothing. The record changes what you do next." />
  </Fig>
);

const EveryoneDrawsDifferently = () => (
  <Fig>
    <Pill text="all of these are triangles" />
    <Row gap={10}>
      {[0, 180, 90, -24, 26].map((r, i) => (
        <Doodle key={i} kind="triangle" rot={r} size={50} />
      ))}
    </Row>
    <Cap text="People do not draw the same way. A triangle on its point is still a triangle." />
  </Fig>
);

const PickOneDifference = () => (
  <Fig>
    <Pill text="which one do we investigate?" color={EVENT_AMBER} />
    <Row gap={10}>
      <span style={{ opacity: 0.4 }}><Bubble text="how big" tone={MUTED} fill={WASH} /></span>
      <span style={{ opacity: 0.4 }}><Bubble text="where on the card" tone={MUTED} fill={WASH} /></span>
      <Bubble text="which way up" tone={OPEN_GREEN} fill="#f2fbf4" />
      <Tick size={20} />
    </Row>
    <Cap text="Change one thing at a time. Today it is which way up, and nothing else." />
  </Fig>
);

const WrongLabelNotWobbly = () => (
  <Fig>
    <Pill text="two different problems" />
    <Row gap={30}>
      <Under label="wobbly, named right">
        <div className="flex items-center" style={{ gap: 8 }}>
          <Doodle kind="triangle" rot={16} tag="triangle" tagTone={OPEN_GREEN} size={52} />
          <Tick size={20} />
        </div>
      </Under>
      <Under label="neat, named wrong">
        <div className="flex items-center" style={{ gap: 8 }}>
          <Doodle kind="triangle" tag="circle" tagTone={COVER_RED} size={52} />
          <Cross size={20} />
        </div>
      </Under>
    </Row>
    <Cap text="Only the second one needs fixing. Ask what the maker meant before changing anything." />
  </Fig>
);

const OnlyTwoNames = () => (
  <Fig>
    <Row gap={14}>
      <LearnerIcon w={82} />
      <TrayIcon name="circle" kind="circle" />
      <TrayIcon name="triangle" kind="triangle" />
    </Row>
    <Row gap={12} delay={0.12}>
      <Doodle kind="cloud" size={48} />
      <Bubble text="So where does a cloud go?" />
    </Row>
    <Cap text="Two drawers, and nothing else. We do not guess what it does. We find out." />
  </Fig>
);

const FindOutDontAssume = () => (
  <Fig>
    <Row gap={12}>
      <Bubble text="It will probably say circle." tone={MUTED} fill={WASH} />
      <Then />
      <PadIcon kind="cloud" size={52} />
      <Bubble text="Let us look." tone={OPEN_GREEN} fill="#f2fbf4" />
    </Row>
    <Cap text="A guess about the guess is still a guess. Run it and read what it really says." />
  </Fig>
);

const SignalsNeedAResponse = () => (
  <Fig>
    <Row gap={8}>
      <Doodle kind="circle" size={48} />
      <Then />
      <LearnerIcon w={74} label="guess" />
      <Then />
      <Tick size={22} />
      <Then tone={EVENT_AMBER} />
      <span style={{ border: `2px dashed ${BLOCK_PURPLE}`, borderRadius: 9, background: WASH, color: BLOCK_PURPLE, fontSize: 12, fontWeight: 800, padding: "14px 12px" }}>your blocks</span>
    </Row>
    <Pill text="nobody writes this part for you" color={EVENT_AMBER} />
    <Cap text="The learner guesses. A person checks. What happens next is the part you write." />
  </Fig>
);

const TwoEmptyWorlds = () => (
  <Fig>
    <Row gap={28}>
      <WorldIcon name="world one" dim w={132} />
      <WorldIcon name="world two" night dim w={132} />
    </Row>
    <Bubble text="Your plan says which is which." />
    <Cap text="Two worlds are waiting, and both stay empty until your plan says what opens them." />
  </Fig>
);

const SomeoneElsesHand = () => (
  <Fig>
    <Pill text="the same shape, two hands" />
    <Row gap={36}>
      <Under label="how you draw it"><Doodle kind="triangle" size={56} /></Under>
      <Under label="how a guest draws it"><Doodle kind="triangle" rot={-18} size={56} /></Under>
    </Row>
    <Cap text="You know how you draw. Your guest has never seen your trays." />
  </Fig>
);

const FindWhereItStarted = () => (
  <Fig>
    <Pill text="read it left to right" color={EVENT_AMBER} />
    <Row gap={7}>
      <Doodle kind="circle" size={44} />
      <Then />
      <Bubble text="guess" />
      <Then />
      <Bubble text="check" />
      <Then />
      <Bubble text="world" />
    </Row>
    <Cap text="Something surprised you. Find the FIRST place it went wrong, not the last." />
  </Fig>
);

const GuestArrives = () => (
  <Fig>
    <Row gap={18}>
      <Under label="a new guest"><GuestIcon size={46} /></Under>
      <Bubble text="Where do I start?" tone={COVER_RED} fill="#fdf0f0" />
      <StandIcon w={144}><PadIcon size={42} /></StandIcon>
    </Row>
    <Cap text="A guest has not taken these lessons. Everything they need has to be on the stand." />
  </Fig>
);

const ClearTrueLimit = () => (
  <Fig>
    <Pill text="what a guest needs" color={MUTED} />
    <Row gap={10}>
      <Bubble text="clear directions" tone={BLOCK_PURPLE} fill={WASH} />
      <Bubble text="true evidence" tone={OPEN_GREEN} fill="#f2fbf4" />
      <Bubble text="the limit, said plainly" tone={EVENT_AMBER} fill="#fff7ed" />
    </Row>
    <Cap text="Three things make an exhibit honest. Leaving out the third is the easiest mistake." />
  </Fig>
);

const ExpoDay = () => (
  <Fig>
    <Pill text="Expo day" color={EVENT_AMBER} />
    <Row gap={14}>
      <StandIcon w={146}><PadIcon kind="circle" size={42} /></StandIcon>
      <GuestIcon size={40} />
      <GuestIcon size={40} tone="#a89fc4" />
      <StandIcon w={104} />
    </Row>
    <Cap text="Today it stops being a project and becomes an exhibit someone else uses." />
  </Fig>
);

const StillYours = () => (
  <Fig>
    <Row gap={32}>
      <Under label="taught by you"><LearnerIcon w={94} label="" /></Under>
      <Under label="written by you">
        <div className="flex flex-col" style={{ gap: 4 }}>
          <BlockIcon kind="hat" text="when checked" />
          <BlockIcon kind="open" text="open world" />
          <BlockIcon kind="play" text="play" />
        </div>
      </Under>
    </Row>
    <Cap text="Nothing here arrived by itself. You drew the examples and you wrote the blocks." />
  </Fig>
);

/* ─── two things the bench shows from Lesson 2 and never named ───────────── */

/** The ONE saved card that produced the answer. At k=1 that card IS the reason,
 *  and the bench has printed it since Lesson 2 with nothing to explain it. */
const ClosestMemory = () => (
  <Fig>
    <Pill text="why it said that" color={BLOCK_PURPLE} />
    <Row gap={12}>
      <Under label="your new drawing"><PadIcon kind="triangle" size={54} /></Under>
      <Then />
      <Under label="the card it matched"><Doodle kind="triangle" rot={-12} tag="triangle" size={54} /></Under>
    </Row>
    <Cap text="The learner shows you the one saved card your drawing looked most like." />
  </Fig>
);

/** The three judgment buttons, which are required from Lesson 2 on.
 *  Keyed `doodle-three-buttons`: `doodle-three-choices` is Lesson 6's own
 *  teaching diagram and ALL_DIAGRAMS spreads this file LAST, so reusing that
 *  name silently replaced it. */
const ThreeChoices = () => (
  <Fig>
    <Pill text="a person always decides" color={EVENT_AMBER} />
    <Row gap={10}>
      <Under label="the name is right">
        <div className="flex items-center" style={{ gap: 6 }}><Tick size={20} /><Bubble text="It matches" tone={OPEN_GREEN} fill="#f2fbf4" /></div>
      </Under>
      <Under label="you drew the other one">
        <Bubble text="Not what I drew" tone={BLOCK_PURPLE} fill={WASH} />
      </Under>
      <Under label="no name fits">
        <Bubble text="Neither group" tone={COVER_RED} fill="#fdf0f0" />
      </Under>
    </Row>
    <Cap text="Nothing happens until you pick one of the three." />
  </Fig>
);

/* ─── registry ───────────────────────────────────────────────────────────── */

export const DOODLE_STORY_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "doodle-closest-memory": ClosestMemory,
  "doodle-three-buttons": ThreeChoices,

  "doodle-story-expo-invite": ExpoInvite,
  "doodle-story-drawing-acts": DrawingActs,
  "doodle-story-maker-brief": MakerBrief,
  "doodle-story-show-a-guest": ShowAGuest,
  "doodle-story-your-examples": YourExamples,
  "doodle-story-name-goes-with-it": NameGoesWithIt,
  "doodle-story-become-tester": BecomeTheTester,
  "doodle-story-tester-truth": TesterNoticesTruth,
  "doodle-story-everyone-draws": EveryoneDrawsDifferently,
  "doodle-story-pick-one-difference": PickOneDifference,
  "doodle-story-wrong-label": WrongLabelNotWobbly,
  "doodle-story-only-two-names": OnlyTwoNames,
  "doodle-story-find-out": FindOutDontAssume,
  "doodle-story-signals-response": SignalsNeedAResponse,
  "doodle-story-two-empty-worlds": TwoEmptyWorlds,
  "doodle-story-someone-elses-hand": SomeoneElsesHand,
  "doodle-story-where-it-started": FindWhereItStarted,
  "doodle-story-guest-arrives": GuestArrives,
  "doodle-story-clear-true-limit": ClearTrueLimit,
  "doodle-story-expo-day": ExpoDay,
  "doodle-story-still-yours": StillYours,

  "doodle-made-l1": made("my maker plan", [{ kind: "circle" }, { kind: "triangle" }, { world: "my world" }]),
  "doodle-made-l2": made("my first picture learner", [{ kind: "circle", tag: "circle" }, { kind: "triangle", tag: "triangle" }, { learner: true }]),
  "doodle-made-l3": made("four judged tries, and my next question", [{ kind: "circle" }, { kind: "triangle", rot: 180 }, { kind: "circle", rot: 14 }, { kind: "triangle" }]),
  "doodle-made-l4": made("a change, and the reason for it", [{ kind: "triangle", rot: 180, tag: "triangle" }, { learner: true }]),
  "doodle-made-l5": made("a tray I checked card by card", [{ kind: "circle", tag: "circle" }, { kind: "triangle", tag: "triangle" }, { kind: "triangle", rot: 22, tag: "triangle" }]),
  "doodle-made-l6": made("a limit I can show a guest", [{ kind: "cloud" }, { kind: "zigzag" }, { learner: true }]),
  "doodle-made-l7": made("a drawing that moves a world", [{ kind: "circle" }, { block: "open", text: "open world" }, { world: "ocean" }]),
  "doodle-made-l8": made("one change, with the evidence for it", [{ kind: "triangle", rot: -18 }, { block: "play", text: "play" }, { world: "space", night: true }]),
  "doodle-made-l9": made("an exhibit a guest can use", [{ kind: "circle" }, { learner: true }, { world: "my world" }]),
  "doodle-made-l10": made("my first AI exhibit", [{ kind: "circle", tag: "circle" }, { learner: true }, { world: "ocean" }]),

  "doodle-next-l1": next("a plan on paper", "your own drawings", [{ kind: "blank" }], [{ kind: "circle", tag: "circle" }]),
  "doodle-next-l2": next("one guess", "four fresh tests", [{ kind: "circle" }], [{ kind: "triangle" }, { kind: "circle", rot: 12 }]),
  "doodle-next-l3": next("drawings like your examples", "a triangle upside down", [{ kind: "triangle" }], [{ kind: "triangle", rot: 180 }]),
  "doodle-next-l4": next("the drawings", "the labels themselves", [{ kind: "triangle", rot: 180 }], [{ kind: "triangle", tag: "circle" }]),
  "doodle-next-l5": next("your two groups", "a drawing in neither", [{ kind: "circle" }, { kind: "triangle" }], [{ kind: "cloud" }]),
  "doodle-next-l6": next("a checked guess", "a world that answers it", [{ kind: "circle" }], [{ world: "ocean" }]),
  "doodle-next-l7": next("your creation", "someone else trying it", [{ world: "ocean" }], [{ kind: "triangle", rot: -18 }]),
  "doodle-next-l8": next("a build that works", "a stand a guest can use", [{ block: "play", text: "play" }], [{ kind: "blank" }]),
  "doodle-next-l9": next("a private draft", "the Expo", [{ kind: "circle" }], [{ world: "my world" }]),
  "doodle-next-l10": next("what you built", "what you would investigate next", [{ world: "ocean" }], [{ kind: "blank" }]),
};
