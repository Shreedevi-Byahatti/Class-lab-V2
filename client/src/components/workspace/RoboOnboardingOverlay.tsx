import { useEffect, useState } from "react";
import { showsGrade } from "@/lib/gradeOnScreen";
import { StoryCaption } from "@/components/concepts/StoryCaption";
import { usesStandardSizes } from "@/lib/standardSizes";
import { OptImage, webpFor } from "@/components/shared/OptImage";
import { type RoboSlide } from "@/data/projects/robo-big-day-out-slides";
import type { LessonProject } from "./LessonSidebar";

export type OnboardingChip = { icon: string; label: string };

/**
 * Estimate how long a narration line takes to speak, so the progress bar
 * can fill in rough sync with the voice. ~165 words/min at our 0.95 rate
 * ≈ 2.6 words/sec; we pad a little and clamp to a sensible floor so very
 * short lines still get a readable beat.
 */
function estimateNarrationMs(text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.max(2600, Math.round((words / 2.4) * 1000) + 400);
}

/**
 * Robo-specific onboarding splash, two-phase flow inspired by Magic Pet's
 * intro card pattern, evolved for Robo's storyboard:
 *
 *   PHASE A, Intro card
 *     ┌──────────────────────────────────────────────────────┐
 *     │  🚀 Robo's Big Day Out                               │
 *     │  one-line subtitle (the spaceship story)             │
 *     │  🎯 What you'll learn today, 4 concept chips        │
 *     │  ⏱ Grade 1-2 · ~25 min · 12 steps                    │
 *     │  [ ▶ Begin the story ]                               │
 *     │   Skip story →                                       │
 *     └──────────────────────────────────────────────────────┘
 *
 *   PHASE B, Storyboard (the auto-advancing 6-slide deck)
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
 * advance visible, earlier builds advanced silently and kids/parents
 * thought the slider was static.
 *
 * Slide narration via voice.ts plays during storyboard phase only.
 * Persisted in localStorage so the whole overlay skips on subsequent loads.
 */
export function RoboOnboardingOverlay({
  project,
  slides,
  chips,
  titleEmoji = "🚀",
  kicker = "New Project",
  storyLabel = "Story",
  ctaLabel = "Let's go! 🚀",
  introVideo,
  onClose,
  onLetsStart,
}: {
  project: LessonProject;
  slides: RoboSlide[];
  chips: OnboardingChip[];
  titleEmoji?: string;
  kicker?: string;
  storyLabel?: string;
  ctaLabel?: string;
  introVideo?: string;
  onClose: () => void;
  onLetsStart?: () => void;
}) {
  const [phase, setPhase] = useState<"intro" | "story">("intro");
  const [closing, setClosing] = useState(false);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  // Smooth progress tracker for the per-slide bar, 0 → 100 over the
  // narration's estimated duration. requestAnimationFrame so it looks
  // continuous; resets whenever the slide changes.
  const [progress, setProgress] = useState(0);
  const total = slides.length;

  // ── One combined effect per slide: drive the progress bar + advance
  //    after a fixed dwell. ────────────────────────────────────────────────
  //
  // History: the old version timed the auto-advance off the voice.speak()
  // promise resolving (speech ended → advance). When voice was globally
  // stubbed for the no-narration teacher demo, every speak() resolved
  // instantly, so slides flashed by in ~820ms. Now the slider is purely
  // visual: each slide holds for SLIDE_MS, the progress bar fills over
  // SLIDE_MS, then we step. Voice is still imported below so when it's
  // restored (sub in real speak() in voice.ts) the narration plays
  // alongside, but does NOT control timing.
  const SLIDE_MS = 4000;
  useEffect(() => {
    // When an intro video is used, it drives the story timing/narration itself,
    // so the slide auto-advance + estimated-voice loop is skipped entirely.
    if (phase !== "story" || closing || paused || introVideo) {
      setProgress(0);
      return;
    }
    let cancelled = false;
    const narration = slides[idx].narration;

    // Progress bar, fill over the slide's dwell time.
    setProgress(0);
    const start = performance.now();
    let raf = window.requestAnimationFrame(function tick(now) {
      if (cancelled) return;
      const pct = Math.min(100, ((now - start) / SLIDE_MS) * 100);
      setProgress(pct);
      if (pct < 100) raf = window.requestAnimationFrame(tick);
    });

    // Advance after SLIDE_MS — but STOP on the last slide. This used to wrap
    // (`(i + 1) % total`), so a deck left alone rolled past the final slide back
    // to slide 1 and looped for ever: a child who simply watched never reached
    // the lesson, and the closing call to action scrolled away every few
    // seconds. The last slide now holds until they tap it.
    const advance = idx >= total - 1
      ? undefined
      : window.setTimeout(() => {
          if (!cancelled) setIdx((i) => Math.min(i + 1, total - 1));
        }, SLIDE_MS);

    // Voice (silent today since voice.ts is stubbed), fire-and-forget.
    void import("@/lib/voice").then(({ speak, cancel }) => {
      if (cancelled) return;
      cancel();
      window.setTimeout(() => {
        if (cancelled) return;
        speak(narration, { rate: 0.95, pitch: 1.15 }).catch(() => {});
      }, 120);
    });

    return () => {
      cancelled = true;
      if (advance !== undefined) window.clearTimeout(advance);
      window.cancelAnimationFrame(raf);
      void import("@/lib/voice").then(({ cancel }) => cancel());
    };
  }, [idx, phase, closing, paused, total, introVideo]);

  function close() {
    setClosing(true);
    // Intro-seen tracking moved to the per-namespace project store
    // (ProjectStateLocal.introSeen). ProjectWorkspacePage stamps it
    // via markIntroSeen() when this onClose fires.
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
  }

  // Trimmed to 4 chips for the intro pane, the other ideas surface inline
  // as the kid plays the levels that introduce them.
  // Show ALL the project's concepts so the "What you'll learn" chips match
  // the "Concepts unlocked: n/6" count exactly.
  const introChips = chips;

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
              titleEmoji={titleEmoji}
              kicker={kicker}
              onBegin={beginStory}
              onSkip={letsStart}
            />
          ) : introVideo ? (
            <VideoCard
              videoUrl={introVideo}
              storyLabel={storyLabel}
              ctaLabel={ctaLabel}
              onStart={letsStart}
              onClose={close}
            />
          ) : (
            <StoryCard
              slides={slides}
              standard={usesStandardSizes(project.id)}
              storyLabel={storyLabel}
              ctaLabel={ctaLabel}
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
 * PHASE A, Intro card (Magic Pet style, K-2 tight)
 * ───────────────────────────────────────────────────────────────────────── */

function IntroCard({
  project,
  chips,
  titleEmoji,
  kicker,
  onBegin,
  onSkip,
}: {
  project: LessonProject;
  chips: OnboardingChip[];
  titleEmoji: string;
  kicker: string;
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
          {kicker}
        </span>
        <span
          className="text-[11px] font-medium"
          style={{ color: "var(--ctp-subtext0)" }}
        >
          {showsGrade(project.id) ? `Grade ${(project.ageBand ?? "1-2").replace("-", "–").toUpperCase()} · ` : ""}⏱ {project.estimatedMinutes} min · {project.tasks.length} steps
        </span>
      </div>

      {/* Title + subtitle */}
      <h1 className="hero-text text-3xl sm:text-4xl leading-[1.05] mb-2">
        {titleEmoji} {project.title}
      </h1>
      <p
        className="text-[15px] leading-snug mb-6"
        style={{ color: "var(--ctp-subtext1)" }}
      >
        {project.subtitle}
      </p>

      {/* "What you'll learn today", 4 chips max, big enough to read at a glance */}
      <div className="mb-7">
        <div
          className="text-[10px] font-extrabold uppercase tracking-widest mb-3"
          style={{ color: "var(--ctp-mauve)" }}
        >
          🎯 What you'll learn today
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                className="w-7 h-7 rounded-lg flex items-center justify-center text-base shrink-0 overflow-hidden"
                style={{ background: "rgba(124,58,237,0.25)" }}
              >
                {c.icon.startsWith("/") ? (
                  <img src={c.icon} alt="" className="w-full h-full object-contain p-0.5" draggable={false} />
                ) : (
                  c.icon
                )}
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

      {/* CTAs, primary big "Begin the story", secondary subtle "Skip story" */}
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
          <span aria-hidden>▶️</span>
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
 * PHASE B (video variant), a single narrated intro video that explains the
 * whole storyline — consistent for every class, no teacher narration needed.
 * Autoplays with sound (the "Begin the story" click satisfies the browser's
 * autoplay-gesture requirement); native controls stay as a fallback.
 * ───────────────────────────────────────────────────────────────────────── */

function VideoCard({
  videoUrl,
  storyLabel,
  ctaLabel,
  onStart,
  onClose,
}: {
  videoUrl: string;
  storyLabel: string;
  ctaLabel: string;
  onStart: () => void;
  onClose: () => void;
}) {
  const [ended, setEnded] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: "var(--ctp-mauve)" }}>
          🎬 {storyLabel}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-[11px] font-bold uppercase tracking-wider press-bounce"
          style={{ color: "var(--ctp-overlay1)" }}
          title="Skip the video"
        >
          Skip →
        </button>
      </div>

      <div
        className="mb-4 rounded-2xl overflow-hidden relative mx-auto"
        style={{
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 16px 40px rgba(0,0,0,0.55)",
          aspectRatio: "16 / 9",
          width: "min(100%, calc(56vh * 16 / 9))",
          maxHeight: "56vh",
          background: "#000",
        }}
      >
        <video
          src={videoUrl}
          autoPlay
          playsInline
          controls
          className="absolute inset-0 w-full h-full object-contain"
          onEnded={() => setEnded(true)}
        />
      </div>

      <div className="flex justify-center">
        <button
          onClick={onStart}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full font-extrabold text-[15px] press-bounce snap-pulse"
          style={{
            background: "linear-gradient(135deg, #7c3aed, #ec4899, #f59e0b)",
            color: "white",
            boxShadow: ended
              ? "0 12px 34px rgba(236,72,153,0.75), 0 0 0 2px rgba(0,0,0,0.35)"
              : "0 10px 26px rgba(124,58,237,0.5), 0 0 0 2px rgba(0,0,0,0.35)",
          }}
          aria-label="Start the game"
        >
          <span>{ctaLabel}</span>
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 * PHASE B, Storyboard slider with visible progress bar
 * ───────────────────────────────────────────────────────────────────────── */

function StoryCard({
  slides,
  standard,
  storyLabel,
  ctaLabel,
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
  slides: RoboSlide[];
  /** standard caption sizes (the standard-size lessons only, lib/standardSizes) */
  standard: boolean;
  storyLabel: string;
  ctaLabel: string;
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
  const slide = slides[idx];
  const advances = !!slide.cta && idx < total - 1;

  // Only the CURRENT slide is mounted, so without this the next picture is not
  // fetched until the child taps Next — a visible blank-then-pop on every
  // advance, with the narration for the new slide already talking over it.
  // Warm the next one (and the first) in the background instead. The browser
  // picks the .webp for a local raster path exactly as OptImage's <picture>
  // does, so this primes the same cache entry the <img> will ask for.
  useEffect(() => {
    const next = slides[idx + 1]?.image;
    if (!next) return;
    const img = new Image();
    img.decoding = "async";
    img.src = next.startsWith("/") ? webpFor(next) : next;
  }, [idx, slides]);

  return (
    <div>
      {/* Header row with skip back to BlockLab */}
      <div className="flex items-center justify-between mb-3">
        <div className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: "var(--ctp-mauve)" }}>
          📖 {storyLabel} · {idx + 1} of {total}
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

      {/* Slider frame, centered. Keeps a 16/9 ratio, caps height at 50vh,
       *  and `mx-auto` + width-from-height centers it horizontally when the
       *  height cap kicks in (instead of hugging the left edge). */}
      <div
        className="mb-4 rounded-2xl overflow-hidden relative mx-auto"
        style={{
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 16px 40px rgba(0,0,0,0.55)",
          aspectRatio: "16 / 9",
          width: "min(100%, calc(50vh * 16 / 9))",
          maxHeight: "50vh",
        }}
        onMouseEnter={onPause}
        onMouseLeave={onResume}
        onFocus={onPause}
        onBlur={onResume}
      >
        {/* Per-slide progress bar, fills 0→100 over the narration's
         *  estimated length so it tracks the voice. Same gradient as the
         *  dots/CTA for visual cohesion. */}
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

        {/* Caption + STORY line over the illustration. Shares StoryCaption with
         *  the lesson story beats: this was a second, drifted copy of the same
         *  opaque card (0.72 here vs 0.66 there), and an opaque card pinned to
         *  the bottom hides whatever the art put there. The shared band is a
         *  bounded gradient instead, so the picture reads through it. */}
        <StoryCaption
          key={`caption-${idx}`}
          caption={slide.caption}
          say={slide.sub ?? slide.narration}
          compact
          standard={standard}
        />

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
        {slides.map((_, i) => (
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

      <div className="flex justify-center">
        {/* A slide that declares its own `cta` ADVANCES the story; the last slide
         *  (and any deck that declares none) starts the lesson, as before. "Skip →"
         *  above is still the escape hatch for jumping straight in. */}
        <button
          onClick={advances ? () => onJump(idx + 1) : onStart}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full font-extrabold text-[15px] press-bounce snap-pulse"
          style={{
            background: "linear-gradient(135deg, #7c3aed, #ec4899, #f59e0b)",
            color: "white",
            boxShadow:
              "0 10px 26px rgba(124,58,237,0.5), 0 0 0 2px rgba(0,0,0,0.35)",
          }}
          aria-label={advances ? "Next part of the story" : "Start the game"}
        >
          <span>{advances ? slide.cta : ctaLabel}</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Renders a single slide. If `slide.image` is set, it's drawn full-bleed
 * with a soft gradient glow behind it; otherwise a stylized gradient +
 * giant centered emoji acts as a placeholder until real art lands. If the
 * image path 404s (art not dropped into public/ yet), we fall back to the
 * placeholder instead of a broken half-empty frame.
 */
function SlideCanvas({ slide }: { slide: RoboSlide }) {
  const [broken, setBroken] = useState(false);
  if (slide.image && !broken) {
    return (
      <div className="absolute inset-0">
        <div className="absolute inset-0" style={{ background: slide.bg }} />
        <OptImage
          src={slide.image}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
          onError={() => setBroken(true)}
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
