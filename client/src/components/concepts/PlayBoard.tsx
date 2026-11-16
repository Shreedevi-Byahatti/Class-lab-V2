/**
 * PlayBoard: the parts every rebuilt Grades 1-2 board is made of (Suneet 2026-11-12: "the layout and format
 * looks very random", boards must follow the quiz's system). Purple (--play-pick) marks "most alike", green
 * and red only a verdict. Text in the quiz's two sizes (--play-q / --play-a, set by ActivityFrame) and 12
 * for small labels. Like things are the same size on a board. PLAY-DESIGN-RULES.md.
 *
 * ONLY THINGS TO TAP ARE CARDS (Suneet 2026-11-13: "everything looks clickable and not clear"). The quiz
 * tile (white, hairline, shadow) is for TemplateTile and Bucket, which are buttons. Things to look at (a
 * PlayTile: the AI's examples, the drawing going in, the item being sorted) are drawn flat: no box, no
 * line, no shadow. A group of them sits on a Shelf, the quiet tint, with its label inside.
 */
import { Children, createContext, useContext, type ReactNode } from "react";
import type { Doodle } from "@/lib/trainer/raster";
import { packCardRef } from "@/lib/doodle/liveMatch";
import type { AiExample } from "@/lib/doodle/m8l3Activities";
import { SavedDrawing } from "./DoodleM8L2Activities";
import { px } from "./stage";

/** How a board draws children's drawings. "clean" (every board so far): thin ink with a margin. "crayon"
 *  (Teach the Machine Lesson 1, 2026-11-12): the drawing fills its place with a crayon-weight line, the way
 *  the lesson's slides draw it (DoodleM8L1Better.tsx), so a drawing looks the same on a slide and a board. */
export const InkStyleContext = createContext<"clean" | "crayon">("clean");
/** A drawing as clean ink, no frame of its own: the tile is the frame (no double border). */
export function Ink({ doodle, size, label }: { doodle: Doodle; size: number; label: string }) {
  const style = useContext(InkStyleContext);
  if (style === "crayon") {
    const pts = doodle.flat(), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const span = Math.max(maxX - minX, maxY - minY) || 1, half = span * 0.68, cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    return (
      <svg viewBox={`${cx - half} ${cy - half} ${half * 2} ${half * 2}`} role="img" aria-label={label} style={{ display: "block", width: px(size), height: px(size) }}>
        {doodle.map((s, k) => <polyline key={k} points={s.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke="var(--play-ink)" strokeWidth={span * 0.065} strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={label} style={{ display: "block", width: px(size), height: px(size) }}>
      {doodle.map((s, k) => <polyline key={k} points={s.map(([x, y]) => `${10 + x * 80},${10 + y * 80}`).join(" ")} fill="none" stroke="var(--play-ink)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}

export type TileMark = "focus" | "pick" | "right" | "wrong" | undefined;

/** A thing to LOOK AT: a drawing with its name under it, drawn flat (never a card: cards are for tapping).
 *  `mark` shows a state WITHOUT a box (Suneet 2026-11-14: "a box means tap me"; a ring or a tint read as
 *  tappable or picked): a short coloured bar under it and its name in that colour. focus / pick (the sweep
 *  looking at it, most alike): purple; right / wrong (a verdict): green / red, with ✓ / ✗.
 *  `badge`: a small soft label on the top edge ("most alike"), never a solid pill. */
export function PlayTile({ children, name, mark, badge, testId, dim }: { children: ReactNode; name?: ReactNode; mark?: TileMark; badge?: ReactNode; testId?: string; dim?: boolean }) {
  const tone = mark === "right" ? "var(--play-right)" : mark === "wrong" ? "var(--play-wrong)" : mark ? "var(--play-pick)" : "var(--play-ink)";
  const icon = mark === "right" ? "✓ " : mark === "wrong" ? "✗ " : "";
  return (
    <span data-testid={testId} data-mark={mark ?? "none"} className="relative inline-flex flex-col items-center"
      style={{ padding: "10px 12px 12px", gap: 6, border: "var(--play-border) solid transparent", opacity: dim ? 0.45 : 1 }}>
      {children}
      {/* centred, may wrap: a tile grows for its name, its text never touches a side (12px each side) */}
      {name ? <span className="font-bold text-center" style={{ fontSize: "var(--play-a, 14px)", lineHeight: 1.25, color: tone, textWrap: "balance", transition: "color 160ms ease" }}>{icon}{name}</span> : null}
      {/* the state, as a bar under the tile: never a ring round it */}
      <span aria-hidden className="absolute left-1/2 -translate-x-1/2 rounded-full" style={{ bottom: 0, height: 4, width: "56%", background: mark ? tone : "transparent", transition: "background-color 160ms ease" }} />
      {badge ? (
        <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full font-extrabold"
          style={{ top: -13, padding: "0 10px", lineHeight: "22px", fontSize: 14, color: "var(--play-pick)", background: "var(--play-pick-fill)" }}>{badge}</span>
      ) : null}
    </span>
  );
}

/** One example of a picture AI on a PlayTile: the child's saved drawing, or a pack card. */
export function ExampleInk({ e, size }: { e: AiExample; size: number }) {
  // bare, like a pack card's ink: it sits on a look-only PlayTile, so no frame of its own
  if (e.card) return <SavedDrawing card={e.card} size={size} bare />;
  const card = e.packRef ? packCardRef(e.packRef) : null;
  return card ? <Ink doodle={card.doodle} size={size} label={`an example named ${e.name}`} /> : null;
}

/** A small label above a group ("Its examples"): 12, muted. */
export function GroupLabel({ children }: { children: ReactNode }) {
  return <span className="font-bold uppercase" style={{ fontSize: 12, letterSpacing: "0.04em", color: "var(--play-muted)" }}>{children}</span>;
}

/** A group of things to look at (the AI's examples, my trays): the quiet tint with its label inside, no
 *  line and no shadow, so it reads as one picture to look at and never as a row of buttons. */
export function Shelf({ label, children, testId }: { label?: ReactNode; children: ReactNode; testId?: string }) {
  return (
    // bare: a group to LOOK AT is held together by its label and spacing, never a tint (lavender read as "picked")
    <div data-testid={testId} data-shelf className="flex flex-col items-center" style={{ gap: 8, padding: "10px 14px 12px" }}>
      {label ? <GroupLabel>{label}</GroupLabel> : null}
      {children}
    </div>
  );
}

/** The flow arrow, in the system's quiet line colour (never a lone orange). */
export function FlowArrow() {
  return (
    <svg aria-hidden width="36" height="20" viewBox="0 0 64 36">
      <line x1="4" y1="18" x2="46" y2="18" stroke="var(--play-muted)" strokeWidth="6" strokeLinecap="round" />
      <path d="M42 6 L60 18 L42 30 Z" fill="var(--play-muted)" />
    </svg>
  );
}

/** A bucket the child taps to put the current item in: a quiz tile with an icon, a name, and the items
 *  already in it (small). The tap target is the whole bucket (Adhyayan bucketing, tap-to-place). */
/** `boxRef` + `hot`: the bucket is also a drop place (the drag variant); it lights purple while a piece is over it. */
export function Bucket({ icon, label, onClick, disabled, testId, children, flash, hot, boxRef, tidy }: { icon: string; label: string; onClick: () => void; disabled?: boolean; testId?: string; children?: ReactNode; flash?: "right" | "wrong" | null; hot?: boolean; boxRef?: (el: HTMLButtonElement | null) => void;
  /** title pinned to the top and the items in one row under it, so two boxes side by side line up (opt-in) */
  tidy?: boolean }) {
  const line = flash === "right" ? "var(--play-right)" : flash === "wrong" ? "var(--play-wrong)" : hot ? "var(--play-pick)" : "var(--play-line)";
  const fill = flash === "right" ? "var(--play-right-fill)" : flash === "wrong" ? "var(--play-wrong-fill)" : hot ? "var(--play-pick-fill)" : "var(--play-surface)";
  // empty, it is an answer: the label centred at an answer's height (Suneet 2026-11-14: a tall empty box with its
  // words at the top read as a blank card); it grows to collect what is sorted into it
  const empty = Children.count(children) === 0;
  return (
    <button ref={boxRef} type="button" data-testid={testId} data-drop-hot={hot ? "" : undefined} disabled={disabled} onClick={onClick}
      className={`quizplay-tile flex flex-col items-center ${tidy && !empty ? "justify-start" : "justify-center"}`}
      style={{ width: px(tidy ? 300 : 260), maxWidth: "100%", minHeight: px(empty ? 60 : 80), padding: tidy && !empty ? "12px 16px 14px" : "8px 16px", gap: tidy ? 10 : 4, borderRadius: "var(--play-radius)", background: fill, border: `var(--play-border) solid ${line}`, boxShadow: flash || hot ? "none" : "var(--play-shadow)", cursor: disabled ? "default" : "pointer",
        animation: flash === "wrong" ? "quizplay-shake 360ms ease-in-out" : flash === "right" ? "quizplay-pop 360ms ease-out" : undefined }}>
      <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: "var(--play-ink)" }}><span aria-hidden>{icon}</span> {label}</span>
      {empty ? null : <span className="flex items-center justify-center flex-wrap" style={{ gap: tidy ? 8 : 6, minHeight: 34 }}>{children}</span>}
    </button>
  );
}
