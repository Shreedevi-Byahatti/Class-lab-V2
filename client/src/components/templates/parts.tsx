/**
 * The parts every play template is made of: the tappable tile (the quiz tile, with a picture), and Check
 * in the band. One look per state, the quiz's (PLAY-DESIGN-RULES.md 4):
 *   idle      white, hairline, soft shadow          selected  purple tint, purple line
 *   right     green fill and line, a pop             wrong     red fill and line, a shake
 *   answer    white, DASHED green line (answer shown) settled   faded to 45%
 */
import { useContext, useEffect, useRef, type ReactNode } from "react";
import { BandCheckContext } from "@/components/concepts/quizLook";
import { sized } from "@/components/concepts/stage";

export type TileState = "idle" | "selected" | "right" | "wrong" | "answer" | "settled";

const LOOK: Record<TileState, { line: string; fill: string; style: "solid" | "dashed" }> = {
  idle: { line: "var(--play-line)", fill: "var(--play-surface)", style: "solid" },
  selected: { line: "var(--play-pick)", fill: "var(--play-pick-fill)", style: "solid" },
  right: { line: "var(--play-right)", fill: "var(--play-right-fill)", style: "solid" },
  wrong: { line: "var(--play-wrong)", fill: "var(--play-wrong-fill)", style: "solid" },
  answer: { line: "var(--play-right)", fill: "var(--play-surface)", style: "dashed" },
  settled: { line: "var(--play-line)", fill: "var(--play-surface)", style: "solid" },
};
const CHIP: Partial<Record<TileState, { bg: string; ink: string; mark: string; ring?: boolean }>> = {
  selected: { bg: "var(--play-pick)", ink: "#ffffff", mark: "✓" },
  right: { bg: "var(--play-right)", ink: "#ffffff", mark: "✓" },
  wrong: { bg: "var(--play-wrong)", ink: "#ffffff", mark: "✕" },
  answer: { bg: "var(--play-surface)", ink: "var(--play-right)", mark: "✓", ring: true },
};

/** A tappable picture tile: the picture, its name under it, and the state chip in the corner. */
export function TemplateTile({ state, picture, name, onClick, disabled, testId, label, width, children, asTag }: {
  state: TileState; picture?: ReactNode; name?: ReactNode; onClick?: () => void; disabled?: boolean; testId?: string; label: string; width?: number; children?: ReactNode;
  /** a NAME to tap, drawn as the lesson's name tag (yellow): a name looks like a name on slides and boards */
  asTag?: boolean;
}) {
  const look = asTag && (state === "idle" || state === "settled") ? { line: "#EAB308", fill: "#FDE68A", style: "solid" as const } : LOOK[state], chip = CHIP[state];
  const pop = state === "right" ? "quizplay-pop 360ms ease-out" : state === "wrong" ? "quizplay-shake 360ms ease-in-out" : undefined;
  return (
    <button type="button" data-testid={testId} data-tile-state={state} aria-label={label} aria-pressed={state === "selected"} disabled={disabled} onClick={onClick}
      className="quizplay-tile relative inline-flex flex-col items-center justify-center"
      // minWidth, not width: a long name makes the tile wider instead of reaching its edges (12px each side)
      style={{ minWidth: width === undefined ? undefined : sized(width), padding: asTag ? "10px 18px" : "10px 12px 12px", gap: 6, borderRadius: asTag ? 999 : "var(--play-radius)", background: look.fill, border: `var(--play-border) ${look.style} ${look.line}`,
        boxShadow: state === "idle" ? (asTag ? "0 3px 0 #D4A017" : "var(--play-shadow)") : "none", opacity: state === "settled" ? 0.45 : 1, animation: pop, cursor: disabled ? "default" : "pointer" }}>
      {chip && !asTag ? (
        <span aria-hidden className="absolute grid place-items-center rounded-full font-extrabold"
          style={{ top: 6, left: 6, width: 22, height: 22, fontSize: 12, color: chip.ink, background: chip.bg, border: chip.ring ? "2px solid var(--play-right)" : undefined }}>{chip.mark}</span>
      ) : null}
      {picture}
      {name ? <span className={`${asTag ? "font-extrabold inline-flex items-center gap-1.5" : "font-bold"} text-center`} style={{ textWrap: "balance", fontSize: "var(--play-a, 14px)", lineHeight: 1.25, color: state === "right" ? "var(--play-right-ink)" : state === "wrong" ? "var(--play-wrong-ink)" : asTag ? "#713F12" : "var(--play-ink)" }}>{asTag && chip ? <span aria-hidden className="grid place-items-center rounded-full" style={{ width: 20, height: 20, fontSize: 12, color: chip.ink, background: chip.bg }}>{chip.mark}</span> : null}{name}</span> : null}
      {children}
    </button>
  );
}

/** Check, for a template that grades on a button (multi-pick, Check mode): the band's main button in the
 *  play look (BandCheckContext, like the quiz), else a button in the answer bar. Returns the in-bar button
 *  to render, or null when the band has it. */
export function useCheck({ active, ready, run, label = "Check ✓" }: { active: boolean; ready: boolean; run: () => void; label?: string }): ReactNode {
  const lend = useContext(BandCheckContext);
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    if (!lend) return;
    lend(active ? { ready, run: () => runRef.current(), label } : null);
  }, [lend, active, ready, label]);
  useEffect(() => () => { lend?.(null); }, [lend]);
  if (lend || !active) return null;
  return (
    <button type="button" data-quiz-check disabled={!ready} onClick={ready ? run : undefined}
      className="rounded-full font-extrabold press-bounce"
      style={{ padding: "10px 22px", fontSize: "var(--play-a, 14px)", color: "#11111b", background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", opacity: ready ? 1 : 0.45, border: "none" }}>
      {label}
    </button>
  );
}
