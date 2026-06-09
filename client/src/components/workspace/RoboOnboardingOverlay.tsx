import { useEffect, useRef, useState } from "react";
import {
  ROBO_SLIDES,
  ROBO_CONCEPT_CHIPS,
  SLIDE_INTERVAL_MS,
  type RoboSlide,
} from "@/data/projects/robo-big-day-out-slides";
import type { LessonProject } from "./LessonSidebar";

/**
 * Robo-specific onboarding splash — two-phase flow inspired by Magic Pet's
 * intro card pattern, evolved for Robo's storyboard:
 *
 *   PHASE A — Intro card
 *     ┌──────────────────────────────────────────────────────┐
 *     │  🚀 Robo's Big Day Out                               │
 *     │  one-line subtitle (the spaceship story)             │
 *     │  🎯 What you'll learn today — 4 concept chips        │
 *     │  ⏱ Grade 1-2 · ~25 min · 12 steps                    │
 *     │  [ ▶ Begin the story ]                               │
 *     │   Skip story →                                       │
 *     └──────────────────────────────────────────────────────┘
 *
 *   PHASE B — Storyboard (the auto-advancing 6-slide deck)
 *     ┌──────────────────────────────────────────────────────┐
 *     │ ▓▓▓▓░░░░░░  ← per-slide progress bar (5.2s fill)     │
 *     │ ┌──────────────────────────────────────────────────┐ │
 *     │ │ [landscape slide]                                │ │
 *     │ │ caption                                          │ │
 *     │ └──────────────────────────────────────────────────┘ │
 *     │ ● ● ○ ○ ○ ○                                          │
 *     │ [ Let's go save Robo! 🚀 ]                           │
 *     └──────────────────────────────────────────────────────┘
 *
 * The intro card answers "what's this lesson about?" before throwing the
 * kid into immersion. The progress bar on the storyboard makes the auto-
 * advance visible — earlier builds advanced silently and kids/parents
 * thought the slider was static.
 *
 * Slide narration via voice.ts plays during storyboard phase only.
 * Persisted in localStorage so the whole overlay skips on subsequent loads.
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
  const [phase, setPhase] = useState<"intro" | "story">("intro");
  const [closing, setClosing] = useState(false);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  // Smooth progress tracker for the per-slide bar — 0 → 100 over
  // SLIDE_INTERVAL_MS. requestAnimationFrame so it looks continuous, not
  // stepped. Resets whenever the slide changes.
  const [progress, setProgress] = useState(0);
  const total = ROBO_SLIDES.length;

  // Auto-advance loop. Pauses on hover. Loops back to slide 0 at the end so
  // a kid still mesmerized at slide 6 sees the whole story again instead of
  // a frozen frame. Only runs during the story phase.
  useEffect(() => {
    if (phase !== "story" || paused || closing) return;
    const t = window.setTimeout(() => {
      setIdx((i) => (i + 1) % total);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearTimeout(t);
  }, [idx, paused, closing, total, phase]);

  // Per-slide progress bar — drives the visible countdown so kids SEE the
  // slider advancing. Resets on slide change and on pause/resume.
  useEffect(() => {
    if (phase !== "story" || closing) {
      setProgress(0);
      return;
    }
    setProgress(0);
    if (paused) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const pct = Math.min(100, ((now - start) / SLIDE_INTERVAL_MS) * 100);
      setProgress(pct);
      if (pct < 100) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [idx, paused, closing, phase]);

  // Narrate the current slide via voice.ts (story phase only). Cancels any
  // in-flight speech on slide change/unmount so we never queue stale
  // utterances.
  const lastSpokenIdxRef = useRef<number>(-1);
  useEffect(() => {
    if (phase !== "story" || closing) return;
    if (lastSpokenIdxRef.current === idx) return;
    lastSpokenIdxRef.current = idx;
    let cancelled = false;
    void import("@/lib/voice").then(({ speak, cancel }) => {
      if (cancelled) return;
      cancel();
      window.setTimeout(() => {
        if (cancelled) return;
        void speak(ROBO_SLIDES[idx].narration, { rate: 0.95, pitch: 1.15 }).catch(
          () => {},
        );
      }, 120);
    });
    return () => { cancelled = true; };
  }, [idx, closing, phase]);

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

  function beginStory() {
    setPhase("story");
    setIdx(0);
    lastSpokenIdxRef.current = -1; // re-trigger narration for slide 0
  }

  // Trimmed to 4 chips for the intro pane — the other ideas surface inline
  // as the kid plays the levels that introduce them.
  const introChips = ROBO_CONCEPT_CHIPS.slice(0, 4);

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
          className="rounded-[1.4rem] p-6 sm:p-8"
          style={{ backgroundColor: "var(--ctp-base)" }}
        >
          {phase === "intro" ? (
            <IntroCard
              project={project}
              chips={introChips}
              onBegin={beginStory}
              onSkip={letsStart}
            />
          ) : (
            <StoryCard
              idx={idx}
              total={total}
              progress={progress}
              paused={paused}
              onJump={(i) => setIdx(i)}
              onPause={() => setPaused(true)}
              onResume={() => setPaused(false)}
              onStart={letsStart}
              onClose={close}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 * PHASE A — Intro card (Magic Pet style, K-2 tight)
 * ───────────────────────────────────────────────────────────────────────── */

function IntroCard({
  project,
  chips,
  onBegin,
  onSkip,
}: {
  project: LessonProject;
  chips: typeof ROBO_CONCEPT_CHIPS;
  onBegin: () => void;
  onSkip: () => void;
}) {
  return (
    <div>
      {/* Eyebrow row */}
      <div className="flex items-center gap-2 mb-3">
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
          Grade 1–2 · ⏱ {project.estimatedMinutes} min · {project.tasks.length} steps
        </span>
      </div>

      {/* Title + subtitle */}
      <h1 className="hero-text text-3xl sm:text-4xl leading-[1.05] mb-2">
        🚀 {project.title}
      </h1>
      <p
        className="text-[15px] leading-snug mb-6"
        style={{ color: "var(--ctp-subtext1)" }}
      >
        {project.subtitle}
      </p>

      {/* "What you'll learn today" — 4 chips max, big enough to read at a glance */}
      <div className="mb-7">
        <div
          className="text-[10px] font-extrabold uppercase tracking-widest mb-3"
          style={{ color: "var(--ctp-mauve)" }}
        >
          🎯 What you'll learn today
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {chips.map((c, i) => (
            <div
              key={i}
              className="flex items-center gap-2 px-3 py-2 rounded-xl"
              style={{
                background:
                  "linear-gradient(135deg, rgba(124,58,237,0.15), rgba(236,72,153,0.10))",
                border: "1px solid rgba(124,58,237,0.30)",
              }}
            >
              <span
                aria-hidden
                className="w-7 h-7 rounded-lg flex items-center justify-center text-base shrink-0"
                style={{ background: "rgba(124,58,237,0.25)" }}
              >
                {c.icon}
              </span>
              <span
                className="text-[13px] font-bold leading-tight"
                style={{ color: "var(--ctp-text)" }}
              >
                {c.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* CTAs — primary big "Begin the story", secondary subtle "Skip story" */}
      <div className="flex flex-col gap-2.5">
        <button
          onClick={onBegin}
          className="w-full inline-flex items-center justify-center gap-2 px-10 py-4 rounded-full font-extrabold text-[18px] press-bounce snap-pulse"
          style={{
            background: "linear-gradient(135deg, #7c3aed, #ec4899, #f59e0b)",
            color: "white",
            boxShadow:
              "0 16px 40px rgba(124,58,237,0.55), 0 0 0 2px rgba(0,0,0,0.4)",
          }}
          aria-label="Begin the story"
        >
          <span aria-hidden>▶</span>
          <span>Begin the story</span>
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="self-center text-[12px] font-bold uppercase tracking-wider press-bounce py-1 px-3 rounded-full transition-colors"
          style={{ color: "var(--ctp-overlay1)" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "var(--ctp-text)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-overlay1)"; }}
          title="Skip the story and jump straight to BlockLab"
        >
          Skip story →
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 * PHASE B — Storyboard slider with visible progress bar
 * ───────────────────────────────────────────────────────────────────────── */

function StoryCard({
  idx,
  total,
  progress,
  paused,
  onJump,
  onPause,
  onResume,
  onStart,
  onClose,
}: {
  idx: number;
  total: number;
  progress: number;
  paused: boolean;
  onJump: (i: number) => void;
  onPause: () => void;
  onResume: () => void;
  onStart: () => void;
  onClose: () => void;
}) {
  const slide = ROBO_SLIDES[idx];
  return (
    <div>
      {/* Header row with skip back to BlockLab */}
      <div className="flex items-center justify-between mb-3">
        <div className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: "var(--ctp-mauve)" }}>
          📖 Robo's Story · {idx + 1} of {total}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-[11px] font-bold uppercase tracking-wider press-bounce"
          style={{ color: "var(--ctp-overlay1)" }}
          title="Skip the rest of the story"
        >
          Skip →
        </button>
      </div>

      {/* Slider frame — progress bar lives at the top edge of this frame */}
      <div
        className="mb-4 rounded-2xl overflow-hidden relative"
        style={{
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 16px 40px rgba(0,0,0,0.55)",
          aspectRatio: "16 / 9",
          maxHeight: "50vh",
        }}
        onMouseEnter={onPause}
        onMouseLeave={onResume}
        onFocus={onPause}
        onBlur={onResume}
      >
        {/* Per-slide progress bar — drains 0→100 over SLIDE_INTERVAL_MS so
         *  the kid can SEE the timer counting down. Fills with the same
         *  gradient as the dots/CTA for visual cohesion. */}
        <div
          className="absolute top-0 left-0 right-0 h-1 z-30 pointer-events-none"
          style={{ background: "rgba(8,8,18,0.45)" }}
        >
          <div
            className="h-full"
            style={{
              width: `${progress}%`,
              background: "linear-gradient(90deg, #7c3aed, #ec4899, #f59e0b)",
              boxShadow: "0 0 8px rgba(236,72,153,0.55)",
              transition: paused ? "none" : "width 80ms linear",
            }}
          />
        </div>

        <SlideCanvas slide={slide} />

        {/* Caption — big and bold, glass card bottom-left */}
        <div
          className="absolute left-3 bottom-3 right-3 sm:right-auto sm:max-w-[75%] px-4 py-3 rounded-2xl backdrop-blur-md"
          style={{
            background: "rgba(8,8,18,0.55)",
            border: "1px solid rgba(255,255,255,0.18)",
            color: "white",
            boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
          }}
          key={`caption-${idx}`}
        >
          <div className="text-[20px] sm:text-[22px] font-extrabold leading-tight">
            {slide.caption}
          </div>
        </div>

        {paused && (
          <div
            className="absolute top-2 right-2 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider pointer-events-none"
            style={{
              background: "rgba(8,8,18,0.65)",
              border: "1px solid rgba(255,255,255,0.18)",
              color: "white",
            }}
            aria-hidden
          >
            ⏸ Paused
          </div>
        )}
      </div>

      {/* Dots */}
      <div className="flex items-center justify-center gap-2 mb-5">
        {ROBO_SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onJump(i)}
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

      <button
        onClick={onStart}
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
