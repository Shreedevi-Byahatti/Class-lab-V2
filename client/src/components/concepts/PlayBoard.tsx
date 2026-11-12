/**
 * PlayBoard: the parts every rebuilt Grades 1-2 board is made of (Suneet 2026-11-12: "the layout and format
 * looks very random", boards must follow the quiz's system). ONE tile style, the quiz tile's: white, the
 * 2px hairline, the system corner, a soft shadow; purple (--play-pick) marks focus and "most alike", green
 * and red only a verdict. Text in the quiz's two sizes (--play-q / --play-a, set by ActivityFrame) and 12
 * for small labels. Like things are the same size on a board. PLAY-DESIGN-RULES.md.
 */
import { createContext, useContext, type ReactNode } from "react";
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

/** The one tile: a drawing with its name under it. `mark`: focus (the sweep looking at it), pick (most
 *  alike / chosen), right / wrong (a verdict). `badge`: a small chip on the top edge ("most alike"). */
export function PlayTile({ children, name, mark, badge, testId, dim }: { children: ReactNode; name?: ReactNode; mark?: TileMark; badge?: ReactNode; testId?: string; dim?: boolean }) {
  const line = mark === "right" ? "var(--play-right)" : mark === "wrong" ? "var(--play-wrong)" : mark ? "var(--play-pick)" : "var(--play-line)";
  const fill = mark === "pick" ? "var(--play-pick-fill)" : mark === "right" ? "var(--play-right-fill)" : mark === "wrong" ? "var(--play-wrong-fill)" : "var(--play-surface)";
  return (
    <span data-testid={testId} data-mark={mark ?? "none"} className="relative inline-flex flex-col items-center"
      style={{ padding: "10px 12px 12px", gap: 6, borderRadius: "var(--play-radius)", background: fill, border: `var(--play-border) solid ${line}`, boxShadow: mark ? "none" : "var(--play-shadow)", opacity: dim ? 0.45 : 1, transition: "border-color 160ms ease, background-color 160ms ease" }}>
      {children}
      {/* centred, may wrap: a tile grows for its name, its text never touches a side (12px each side) */}
      {name ? <span className="font-bold text-center" style={{ fontSize: "var(--play-a, 14px)", lineHeight: 1.25, color: "var(--play-ink)", textWrap: "balance" }}>{name}</span> : null}
      {badge ? (
        <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full font-extrabold"
          style={{ top: -11, padding: "0 8px", lineHeight: "20px", fontSize: 12, color: "#ffffff", background: "var(--play-pick)" }}>{badge}</span>
      ) : null}
    </span>
  );
}

/** One example of a picture AI on a PlayTile: the child's saved drawing, or a pack card. */
export function ExampleInk({ e, size }: { e: AiExample; size: number }) {
  if (e.card) return <SavedDrawing card={e.card} size={size} />;
  const card = e.packRef ? packCardRef(e.packRef) : null;
  return card ? <Ink doodle={card.doodle} size={size} label={`an example named ${e.name}`} /> : null;
}

/** A small label above a group ("Its examples"): 12, muted, never a box around the group. */
export function GroupLabel({ children }: { children: ReactNode }) {
  return <span className="font-bold uppercase" style={{ fontSize: 12, letterSpacing: "0.04em", color: "var(--play-muted)" }}>{children}</span>;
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
  return (
    <button ref={boxRef} type="button" data-testid={testId} data-drop-hot={hot ? "" : undefined} disabled={disabled} onClick={onClick}
      className={`quizplay-tile flex flex-col items-center ${tidy ? "justify-start" : "justify-center"}`}
      style={{ width: px(tidy ? 300 : 260), maxWidth: "100%", minHeight: px(80), padding: tidy ? "12px 16px 14px" : "8px 16px", gap: tidy ? 10 : 4, borderRadius: "var(--play-radius)", background: fill, border: `var(--play-border) solid ${line}`, boxShadow: flash || hot ? "none" : "var(--play-shadow)", cursor: disabled ? "default" : "pointer",
        animation: flash === "wrong" ? "quizplay-shake 360ms ease-in-out" : flash === "right" ? "quizplay-pop 360ms ease-out" : undefined }}>
      <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: "var(--play-ink)" }}><span aria-hidden>{icon}</span> {label}</span>
      <span className="flex items-center justify-center flex-wrap" style={{ gap: tidy ? 8 : 6, minHeight: 34 }}>{children}</span>
    </button>
  );
}
