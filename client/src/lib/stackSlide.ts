/**
 * The pure rules of the paid-lesson stack slide (components/concepts/StackSlide):
 * which visual and which words show, before and after the teacher-held reveal.
 */
export type Reveal = { label?: string; text?: string; diagram?: string; image?: string; replacesText?: true };
export type Visual = { diagram?: string; image?: string };

/** What the slide shows: the reveal's own visual once released, else the slide's. */
export function stackVisual(base: Visual, reveal: Reveal | undefined, revealed: boolean): Visual {
  if (revealed && reveal?.diagram) return { diagram: reveal.diagram };
  if (revealed && reveal?.image) return { image: reveal.image };
  return base.diagram ? { diagram: base.diagram } : base.image ? { image: base.image } : {};
}

/** The slide's words. Revealed with `replacesText`, the reveal's text takes the
 *  line's place (the pre-reveal instruction goes); otherwise it is an extra band. */
export function stackLines(text: string, reveal: Reveal | undefined, revealed: boolean): { line: string; band?: string } {
  if (!revealed || !reveal?.text) return { line: text };
  return reveal.replacesText ? { line: reveal.text } : { line: text, band: reveal.text };
}
