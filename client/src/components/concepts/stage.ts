/**
 * The play stage scale (Suneet 2026-11-12, "slides can scale, but font sizes?"): SPACE IS FLUID, TYPE IS FIXED.
 *
 * ONE number, k, from the panel's width AND height, measured against the tightest real lesson panel
 * (1470x695 -> 850 x 478), where every play board and slide is verified at 1x. Pictures, tiles and boxes
 * multiply by it through the CSS variable --k (px() below); TEXT NEVER DOES, and nothing that holds text
 * sits inside a scaling transform. Text steps with the panel instead (two fixed sizes, index.css
 * .quizplay-panel / .play-type). Measured: 1920x907 -> 1.44, 1194x834 -> 1.29, 1470x695 -> 1.
 * PLAY-DESIGN-RULES.md 2b.
 */
import { createContext, useContext, useEffect, useRef, useState } from "react";

export const STAGE_REF = { w: 850, h: 478 };
export const STAGE_MIN = 0.8;
export const STAGE_MAX = 1.5;

export function stageScale(w: number, h: number): number {
  if (!w || !h) return 1;
  const k = Math.min(w / STAGE_REF.w, h / STAGE_REF.h);
  return Math.round(Math.min(STAGE_MAX, Math.max(STAGE_MIN, k)) * 100) / 100;
}

/** A size that grows with the stage: a picture, a tile, a box. Never a font size. */
export const px = (n: number) => `calc(${n}px * var(--k, 1))`;
/** px() for a number, a string unchanged (an authored CSS size). */
export const sized = (n: number | string) => (typeof n === "number" ? px(n) : n);

/** Measures an element and returns its stage scale; `on` false = always 1 (the classic look). */
export function useStageScale<T extends HTMLElement>(on: boolean) {
  const ref = useRef<T>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    if (!on || !ref.current) { setK(1); return; }
    const el = ref.current;
    const measure = () => setK(stageScale(el.clientWidth, el.clientHeight));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [on]);
  return { ref, k };
}

/** The room a stack slide's picture box gives its picture (StackSlide FitBox), in CSS px, or null outside one.
 *  A picture that should FILL its slide (the big ideas' cards) reads it; a drawing at its own size ignores it
 *  and is centred and scaled down as before. */
export type SlideRoom = { w: number; h: number };
export const SlideRoomContext = createContext<SlideRoom | null>(null);
export const useSlideRoom = () => useContext(SlideRoomContext);
