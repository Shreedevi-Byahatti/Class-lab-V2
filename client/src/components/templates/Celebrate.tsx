/**
 * Celebrations for the play templates and quizzes (Suneet 2026-11-13: "some kind of celebration on correct answer
 * ... in puzzles and in quizzes ... match the design system ... audio based"). Built with Motion.
 *
 * Three sizes of "yes!", short and the same every time so a child learns them fast:
 *   1. a right answer   RightPop around the tile: a spring pop, a green ring pulse, 8 dots in ClassLab colours
 *                        (sound: playRightChime)
 *   2. all done          DoneStrip springs up + DoneConfetti falls over the board for ~1.6 s (sound: playAllDone)
 *   3. the lesson        the existing lesson-complete splash
 * Never for a wrong answer (the tile's shake + "look again" stay; no sound). Reduced motion: the decoration is
 * skipped (the tile's colour and the sound still say "right"); the lesson's own animations are never touched.
 */
import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { isMuted, toggleMuted } from "@/lib/sfx";

/** ClassLab's own colours: right green, the lesson purple, the arrow orange, the blue, the name-tag yellow */
const PALETTE = ["#22c55e", "#7C3AED", "#E8731A", "#3B82F6", "#EAB308", "#22c55e", "#A78BFA", "#F59E0B"];

/** A right answer, around whatever it wraps (a tile): bump `fire` to play it once. */
export function RightPop({ fire, children }: { fire: number; children: ReactNode }) {
  const still = useReducedMotion();
  return (
    <span className="relative inline-flex">
      <motion.span key={`pop-${fire}`} className="inline-flex" initial={false}
        animate={fire && !still ? { scale: [1, 1.08, 0.98, 1] } : undefined}
        transition={{ duration: 0.45, times: [0, 0.35, 0.7, 1], ease: "easeOut" }}>
        {children}
      </motion.span>
      {fire && !still ? <Burst key={`burst-${fire}`} /> : null}
    </span>
  );
}

/** the ring and the dots, centred on the tile; gone after ~0.7 s */
export function Burst() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0" style={{ zIndex: 5 }}>
      <motion.span className="absolute inset-0" style={{ borderRadius: "var(--play-radius)", border: "3px solid var(--play-right)" }}
        initial={{ opacity: 0.9, scale: 1 }} animate={{ opacity: 0, scale: 1.25 }} transition={{ duration: 0.55, ease: "easeOut" }} />
      {Array.from({ length: 8 }, (_, k) => {
        // past the tile's edge (tiles are ~90-130px), so the burst reads as leaving it
        const a = (k / 8) * Math.PI * 2 + 0.3, r = 78 + (k % 3) * 10;
        return (
          <motion.span key={k} className="absolute" style={{ left: "50%", top: "50%", width: 9, height: 9, marginLeft: -4.5, marginTop: -4.5, background: PALETTE[k], borderRadius: k % 2 ? 2 : 999 }}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, scale: [0, 1.15, 0.7], opacity: [1, 1, 0] }}
            transition={{ duration: 0.65, ease: [0.2, 0.8, 0.3, 1] }} />
        );
      })}
    </span>
  );
}

/** "All done": the board's green strip, springing up from below */
export function DoneStrip({ children }: { children: ReactNode }) {
  const still = useReducedMotion();
  return (
    <motion.div role="status" className="flex items-center justify-center font-extrabold" style={{ gap: 10, padding: "12px 18px", borderRadius: 14, color: "var(--play-right-ink)", background: "var(--play-right-fill)", border: "2px solid var(--play-right)", fontSize: 16 }}
      initial={still ? false : { y: 26, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}>
      <motion.span className="grid place-items-center rounded-full" style={{ width: 26, height: 26, color: "#fff", background: "var(--play-right)", fontSize: 14 }}
        initial={still ? false : { scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 18, delay: 0.12 }}>✓</motion.span>
      {children}
    </motion.div>
  );
}

/** "All done": a short fall of circles, squares and triangles over the board (its parent must be relative) */
export function DoneConfetti({ fire }: { fire: number }) {
  const still = useReducedMotion();
  if (!fire || still) return null;
  return (
    <span key={fire} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 20 }}>
      {Array.from({ length: 28 }, (_, k) => {
        // spread by index, not Math.random: the same fall every time, no jumps between renders
        const left = ((k * 37) % 100) + ((k * 13) % 7) - 3, delay = (k % 7) * 0.05, drift = ((k * 29) % 60) - 30, spin = ((k * 53) % 360) - 180;
        const shape = k % 3, size = 8 + (k % 4) * 2;
        return (
          <motion.span key={k} className="absolute" style={{ left: `${left}%`, width: size, height: size, background: PALETTE[k % PALETTE.length],
            borderRadius: shape === 0 ? 999 : 2, clipPath: shape === 2 ? "polygon(50% 0, 100% 100%, 0 100%)" : undefined }}
            // top, not y: a fall through the WHOLE board, whatever its height
            initial={{ top: "-4%", x: 0, rotate: 0, opacity: 1 }}
            animate={{ top: "105%", x: drift, rotate: spin, opacity: [1, 1, 0] }}
            transition={{ duration: 1.5 + (k % 5) * 0.08, delay, ease: [0.3, 0.1, 0.6, 1], opacity: { times: [0, 0.8, 1], duration: 1.5 + (k % 5) * 0.08, delay } }} />
        );
      })}
    </span>
  );
}

/** The sound switch for a board: on by default, remembered on this device (lib/sfx MUTE) */
export function SoundSwitch() {
  const [muted, setMutedState] = useState(isMuted());
  return (
    <button type="button" onClick={() => setMutedState(toggleMuted())} aria-pressed={!muted} aria-label={muted ? "Turn sound on" : "Turn sound off"}
      className="inline-flex items-center rounded-full font-bold" style={{ gap: 6, padding: "6px 12px", fontSize: 13, color: "var(--play-muted)", background: "var(--play-surface)", border: "1px solid var(--play-line)" }}>
      <span aria-hidden>{muted ? "🔇" : "🔊"}</span>{muted ? "Sound off" : "Sound on"}
    </button>
  );
}
