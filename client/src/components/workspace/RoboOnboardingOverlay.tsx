import { useEffect, useRef, useState } from "react";
import {
  ROBO_SLIDES,
  ROBO_CONCEPT_CHIPS,
  SLIDE_INTERVAL_MS,
  type RoboSlide,
} from "@/data/projects/robo-big-day-out-slides";
import type { LessonProject } from "./LessonSidebar";

/**
 * Robo-specific onboarding splash. Replaces the generic ProjectIntroOverlay
 * for the robo-big-day-out project. Two-pane layout:
 *
 *   ┌──────────────────────────────────────────────────────┐
 *   │  🚀 Project title                                    │
 *   │  🎯 What you'll learn today — concept chips          │
 *   │  ┌────────────────────────────────────────────────┐  │
 *   │  │ [landscape slide]   ← auto-advances every ~5s │  │
 *   │  │ caption + narration spoken via voice.ts        │  │
 *   │  │ ● ○ ○ ○ ○ ○                                    │  │
 *   │  └────────────────────────────────────────────────┘  │
 *   │  [ Let's go save Robo! 🚀 ]                          │
 *   └──────────────────────────────────────────────────────┘
 *
 * Pause on hover. Skip link bottom-right for kids on a replay. Persisted in
 * localStorage so it doesn't re-appear on every page reload.
 */
export function RoboOnboardingOverlay({
  project,
  onClose,
  onLetsStart,
}: {
  project: LessonProject;
  onClose: () => void;
  onLetsStart?: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = ROBO_SLIDES.length;

  // Auto-advance loop. Pauses on hover. Loops back to slide 0 at the end so
  // a kid still mesmerized at slide 6 sees the whole story again instead of
  // a frozen frame.
  useEffect(() => {
    if (paused || closing) return;
    const t = window.setTimeout(() => {
      setIdx((i) => (i + 1) % total);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearTimeout(t);
  }, [idx, paused, closing, total]);

  // Narrate the current slide via voice.ts. Cancels any in-flight speech on
  // slide change/unmount so we never queue stale utterances.
  const lastSpokenIdxRef = useRef<number>(-1);
  useEffect(() => {
    if (closing) return;
    if (lastSpokenIdxRef.current === idx) return;
    lastSpokenIdxRef.current = idx;
    let cancelled = false;
    void import("@/lib/voice").then(({ speak, cancel }) => {
      if (cancelled) return;
      cancel();
      // Tiny delay so back-to-back advances don't pile up speech.
      window.setTimeout(() => {
        if (cancelled) return;
        void speak(ROBO_SLIDES[idx].narration, { rate: 0.95, pitch: 1.15 }).catch(
          () => {},
        );
      }, 120);
    });
    return () => {
      cancelled = true;
    };
  }, [idx, closing]);

  function close() {
    setClosing(true);
    localStorage.setItem(`classlab-intro-seen:${project.id}`, "1");
    void import("@/lib/voice").then(({ cancel }) => cancel());
    window.setTimeout(onClose, 220);
  }

  function letsStart() {
    onLetsStart?.();
    close();
  }

  const slide = ROBO_SLIDES[idx];

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 animate-fade-in"
      style={{
        background:
          "radial-gradient(ellipse at 30% 20%, rgba(124,58,237,0.45) 0%, transparent 55%), " +
          "radial-gradient(ellipse at 70% 80%, rgba(236,72,153,0.30) 0%, transparent 55%), " +
          "rgba(8,8,18,0.98)",
        opacity: closing ? 0 : 1,
        transition: "opacity 0.22s ease",
      }}
    >
      <div
        className="relative w-full max-w-[860px] rounded-3xl animate-fab-pop"
        style={{
          background:
            "linear-gradient(135deg, rgba(124,58,237,0.20) 0%, rgba(236,72,153,0.16) 50%, rgba(245,158,11,0.12) 100%)",
          border: "1px solid var(--ctp-surface0)",
          padding: 2,
          boxShadow:
            "0 32px 80px rgba(0,0,0,0.75), 0 0 80px rgba(124,58,237,0.35)",
        }}
      >
        <div
          className="rounded-[1.4rem] p-6 sm:p-7"
          style={{ backgroundColor: "var(--ctp-base)" }}
        >
          {/* ── Title ──────────────────────────────────────────────── */}
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2">
              <span
                className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-[0.15em] font-extrabold"
                style={{
                  background: "linear-gradient(135deg, #7c3aed, #ec4899)",
                  color: "white",
                }}
              >
                New Project
              </span>
              <span
                className="text-[11px] font-medium"
                style={{ color: "var(--ctp-subtext0)" }}
              >
                ⏱ {project.estimatedMinutes} min · K-2 friendly
              </span>
            </div>
            <button
              type="button"
              onClick={close}
              className="text-[11px] font-bold uppercase tracking-wider press-bounce"
              style={{ color: "var(--ctp-overlay1)" }}
              title="Skip the intro"
            >
              Skip →
            </button>
          </div>
          <h1 className="hero-text text-3xl sm:text-4xl leading-[1.05] mb-3">
            🚀 {project.title}
          </h1>

          {/* ── 🎯 What you'll learn today — concept chips ─────────── */}
          <div className="mb-4">
            <div
              className="text-[10px] font-extrabold uppercase tracking-widest mb-2"
              style={{ color: "var(--ctp-mauve)" }}
            >
              🎯 What you'll learn today
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ROBO_CONCEPT_CHIPS.map((c, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 text-[12px] font-bold px-2.5 py-1 rounded-full"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(124,58,237,0.18), rgba(236,72,153,0.14))",
                    color: "var(--ctp-text)",
                    border: "1px solid rgba(124,58,237,0.30)",
                  }}
                >
                  <span aria-hidden>{c.icon}</span>
                  <span>{c.label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* ── Auto-advancing storyboard slider ───────────────────── */}
          <div
            className="mb-5 rounded-2xl overflow-hidden relative"
            style={{
              border: "1px solid var(--ctp-surface0)",
              boxShadow: "0 16px 40px rgba(0,0,0,0.55)",
              aspectRatio: "16 / 9",
              maxHeight: "44vh",
            }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <SlideCanvas slide={slide} />

            {/* Caption ribbon, glass card bottom-left */}
            <div
              className="absolute left-3 bottom-3 right-3 sm:right-auto sm:max-w-[70%] px-4 py-2.5 rounded-2xl backdrop-blur-md"
              style={{
                background: "rgba(8,8,18,0.55)",
                border: "1px solid rgba(255,255,255,0.18)",
                color: "white",
                boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
              }}
              key={`caption-${idx}`}
            >
              <div
                className="text-[11px] font-bold uppercase tracking-widest mb-0.5 opacity-80"
                aria-hidden
              >
                Slide {idx + 1} of {total}
              </div>
              <div className="text-[17px] sm:text-[19px] font-extrabold leading-tight">
                {slide.caption}
              </div>
            </div>

            {/* Top-right pause / play indicator (subtle, hidden until hover) */}
            <div
              className="absolute top-2 right-2 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider pointer-events-none transition-opacity"
              style={{
                background: "rgba(8,8,18,0.55)",
                border: "1px solid rgba(255,255,255,0.18)",
                color: "white",
                opacity: paused ? 1 : 0,
              }}
              aria-hidden
            >
              ⏸ Paused
            </div>
          </div>

          {/* ── Dots ───────────────────────────────────────────────── */}
          <div className="flex items-center justify-center gap-2 mb-5">
            {ROBO_SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIdx(i)}
                className="rounded-full transition-all press-bounce"
                style={{
                  width: i === idx ? 22 : 8,
                  height: 8,
                  background:
                    i === idx
                      ? "linear-gradient(90deg, #7c3aed, #ec4899)"
                      : "var(--ctp-surface1)",
                  boxShadow:
                    i === idx ? "0 2px 8px rgba(236,72,153,0.55)" : "none",
                }}
                aria-label={`Jump to slide ${i + 1}`}
              />
            ))}
          </div>

          {/* ── CTA ────────────────────────────────────────────────── */}
          <button
            onClick={letsStart}
            className="w-full inline-flex items-center justify-center gap-2 px-10 py-4 rounded-full font-extrabold text-[20px] press-bounce snap-pulse"
            style={{
              background: "linear-gradient(135deg, #7c3aed, #ec4899, #f59e0b)",
              color: "white",
              boxShadow:
                "0 16px 40px rgba(124,58,237,0.55), 0 0 0 2px rgba(0,0,0,0.4)",
            }}
            aria-label="Start the game"
          >
            <span aria-hidden>🚀</span>
            <span>Let's go save Robo!</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Renders a single slide. If `slide.image` is set, it's drawn full-bleed
 * with a soft gradient glow behind it; otherwise a stylized gradient +
 * giant centered emoji acts as a placeholder until real art lands.
 */
function SlideCanvas({ slide }: { slide: RoboSlide }) {
  if (slide.image) {
    return (
      <div className="absolute inset-0">
        <div className="absolute inset-0" style={{ background: slide.bg }} />
        <img
          src={slide.image}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />
      </div>
    );
  }
  return (
    <div
      className="absolute inset-0 flex items-center justify-center"
      style={{ background: slide.bg }}
    >
      {/* Subtle starfield-ish overlay so even the placeholder feels spacey. */}
      <div
        className="absolute inset-0 opacity-60 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 12% 22%, white 99%, transparent), " +
            "radial-gradient(1px 1px at 28% 75%, white 99%, transparent), " +
            "radial-gradient(2px 2px at 62% 30%, white 99%, transparent), " +
            "radial-gradient(1px 1px at 80% 60%, white 99%, transparent), " +
            "radial-gradient(1px 1px at 92% 18%, white 99%, transparent), " +
            "radial-gradient(1.5px 1.5px at 48% 88%, white 99%, transparent)",
        }}
      />
      <div
        className="text-[140px] sm:text-[180px] leading-none drop-shadow-2xl"
        style={{ filter: "drop-shadow(0 12px 30px rgba(0,0,0,0.65))" }}
        aria-hidden
      >
        {slide.emoji}
      </div>
    </div>
  );
}
