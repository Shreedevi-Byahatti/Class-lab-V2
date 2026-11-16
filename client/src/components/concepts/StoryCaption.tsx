import type { CSSProperties, ReactNode } from "react";

/**
 * The caption band that sits over full-bleed story art — ONE implementation for
 * every place we do this (lesson story beats + the onboarding storyboard).
 *
 * It existed twice before, drifted (rgba(8,8,18,0.66) here, 0.72 there), and
 * neither copy bounded its own height: an opaque rounded card pinned to the
 * bottom, sized purely by its text. Two consequences we actually hit —
 *
 *   1. The card hides whatever the art put in the bottom band. Story art is
 *      generated 16:9 with no safe-zone rule, so subjects routinely sit low and
 *      the card lands on their faces/bodies.
 *   2. With narration on (codeLab lessons), caption + 4 clamped lines pushes the
 *      card past a fifth of the board, so it stops being a caption and becomes a
 *      panel covering the picture.
 *
 * Fixes, in order of how much they matter:
 *   · a GRADIENT scrim, not an opaque card. Darkest directly under the text and
 *     fading to nothing upward, so the art reads through and legibility is kept
 *     exactly where the glyphs are. This is what stops it "covering the image".
 *   · a hard ceiling (`maxFraction` of the board), so no caption can ever eat
 *     the picture no matter how long an author writes.
 *   · `placement="top"` as the escape hatch for art whose subject genuinely sits
 *     low — most story art has empty sky up there. Data-driven, no redraw.
 *
 * Text sits on a full-bleed gradient rather than a floating pill because a pill
 * has to be opaque to be legible; a gradient does not.
 */
export function StoryCaption({
  caption,
  say,
  placement = "bottom",
  maxFraction,
  compact = false,
  standard = false,
  renderCaption,
}: {
  caption?: string;
  /** Narration shown under the caption (codeLab lessons; voice is disabled). */
  say?: string;
  /** "top" when the art's subject sits low and the sky is empty. */
  placement?: "bottom" | "top";
  /** Ceiling as a fraction of the board's height. Defaults to just above what
   *  the content can actually reach, so the ceiling is a SAFETY NET against a
   *  runaway caption and never trims normal copy. */
  maxFraction?: number;
  /** Slightly tighter type, for the smaller onboarding slide. */
  compact?: boolean;
  /** Standard sizes (14/16 compact, 16/18 full, narration 14), never a fluid in-between size (staging font
   *  audit 2026-11-11). Only the standard-size lessons (lib/standardSizes); the rest keep the fluid sizes. */
  standard?: boolean;
  /** Caption markdown renderer (bold spans), injected so this file stays free
   *  of the concepts barrel and a preview harness can mount it standalone. */
  renderCaption?: (s: string) => ReactNode;
}) {
  if (!caption) return null;
  const top = placement === "top";
  // A ceiling tight enough to protect the picture but above what caption + the
  // 4-line clamp can reach — a ceiling that cuts mid-sentence is worse than the
  // opaque card it replaced.
  const cap = maxFraction ?? (say ? 0.46 : 0.3);
  const fade = "rgba(6,6,14,0.88)";
  const wrap: CSSProperties = {
    position: "absolute",
    left: 0,
    right: 0,
    [top ? "top" : "bottom"]: 0,
    maxHeight: `${Math.round(cap * 100)}%`,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-end",
    gap: 2,
    padding: top ? "14px 18px 30px" : "30px 18px 14px",
    textAlign: "center",
    color: "#fff",
    // darkest under the glyphs, gone well before the middle of the board
    background: top
      ? `linear-gradient(to bottom, ${fade} 0%, rgba(6,6,14,0.62) 55%, transparent 100%)`
      : `linear-gradient(to top, ${fade} 0%, rgba(6,6,14,0.62) 55%, transparent 100%)`,
    pointerEvents: "none",
  };
  return (
    <div style={wrap}>
      <div
        className={standard ? (compact ? "text-[14px] md:text-[16px]" : "text-[16px] md:text-[18px]") : undefined}
        style={{
          ...(standard ? {} : { fontSize: compact ? "clamp(13px,2.1vw,15px)" : "clamp(14px,2.3vw,17px)" }),
          fontWeight: 800,
          lineHeight: 1.25,
          textWrap: "balance",
          whiteSpace: "pre-line",
          // a soft shadow keeps light art from washing the glyphs out, so the
          // gradient can stay lighter than an opaque card ever could
          textShadow: "0 2px 8px rgba(0,0,0,0.7), 0 1px 2px rgba(0,0,0,0.9)",
        }}
      >
        {renderCaption ? renderCaption(caption) : caption}
      </div>
      {say ? (
        <p
          style={{
            margin: 0,
            fontSize: compact ? 12 : standard ? 14 : 12.5,
            fontWeight: 500,
            lineHeight: 1.4,
            color: "rgba(255,255,255,0.94)",
            textShadow: "0 1px 6px rgba(0,0,0,0.8)",
            display: "-webkit-box",
            WebkitLineClamp: 4,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {say}
        </p>
      ) : null}
    </div>
  );
}
