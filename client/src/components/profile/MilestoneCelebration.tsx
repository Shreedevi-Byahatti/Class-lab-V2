import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "@/store";
import { Confetti } from "./Confetti";
import { OptImage } from "@/components/shared/OptImage";
import { CONCEPT_CHIP } from "@/components/concepts/LessonDiagrams";

/**
 * MID-LESSON milestone finale — the same full-screen, fires-exactly-once
 * pattern as ProjectCompletionCelebration, at a STORY milestone instead of
 * the end. World Cup Shootout: completing the QUALIFIER closes part one, so
 * the class can end a session here on a real story beat ("to be continued")
 * or roll straight into part two.
 *
 * It deliberately shares the SAME card structure as the global completion
 * summary (gradient frame, overline + hero title, framed hero image, chips,
 * CTA) — only the image, the words, and the two-way choice differ. Reload-safe
 * via a persisted per-project flag (celebratedMilestoneIds), cleared by
 * resetProject. Unlike the completion finale it does NOT auto-dismiss: it asks
 * a question (stop or continue), so it waits for the answer.
 */

type Milestone = {
  /** completing this task fires the overlay */
  afterTask: string;
  hero: string;
  over: string;
  title: string;
  sub: string;
  builtChips: { label: string; color: string }[];
  nextChips: string[];
  continueLabel: string;
};

const MILESTONES: Record<string, Milestone[]> = {
  "world-cup-penalties": [
    {
      afterTask: "qualify",
      hero: "/tiny/football/qualified-night.png",
      over: "Part one complete",
      title: "Qualified!",
      sub: "You're going to the World Cup!",
      builtChips: [
        { label: "variables: power + aim", color: "#b794f6" },
        { label: "loops: one rule, many kicks", color: "#f4a259" },
      ],
      nextChips: ["the knockouts", "the mind-reader + THE FINAL"],
      continueLabel: "Continue to the World Cup",
    },
  ],
};

export function MilestoneCelebration() {
  const projects = useStore((s) => s.projects);
  const markMilestoneCelebrated = useStore((s) => s.markMilestoneCelebrated);
  const navigate = useNavigate();
  const [active, setActive] = useState<{ projectId: string; m: Milestone } | null>(null);

  // Detect a fresh milestone completion; persist "shown" immediately so a
  // reload mid-overlay never replays it (the completion-finale pattern).
  useEffect(() => {
    for (const [id, p] of Object.entries(projects)) {
      for (const m of MILESTONES[id] ?? []) {
        if (
          p.completedTaskIds.includes(m.afterTask) &&
          !p.completedAt && // the END finale owns a finished project
          !(p.celebratedMilestoneIds ?? []).includes(m.afterTask)
        ) {
          setActive({ projectId: id, m });
          markMilestoneCelebrated(id, m.afterTask);
          return;
        }
      }
    }
  }, [projects, markMilestoneCelebrated]);

  if (!active) return null;
  const { m } = active;

  return (
    <MilestoneCard
      over={m.over}
      title={m.title}
      sub={m.sub}
      hero={<OptImage src={m.hero} alt="" draggable={false} className="w-full object-cover" style={{ height: 180 }} />}
      builtChips={m.builtChips}
      nextChips={m.nextChips}
      continueLabel={m.continueLabel}
      onContinue={() => setActive(null)}
      onStop={() => { setActive(null); navigate("/projects"); }}
    />
  );
}

/**
 * The milestone story-card itself, shared by World Cup's mid-lesson finale
 * (above) and the lesson-data milestones (LessonMilestones, e.g. Build Your
 * Planner's Minimum / Core outcomes). Same structure as the global completion
 * summary: overline + hero title, a framed hero, what you built, what is next,
 * and the stop-or-continue choice. `extra` sits above the choice (the planner
 * puts "Download my planner so far" there).
 */
export function MilestoneCard({
  over,
  title,
  sub,
  hero,
  builtChips,
  nextChips,
  continueLabel,
  onContinue,
  onStop,
  extra,
}: {
  over: string;
  title: string;
  sub: string;
  hero: React.ReactNode;
  builtChips: { label: string; color: string }[];
  nextChips: string[];
  continueLabel: string;
  onContinue: () => void;
  onStop: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-6 animate-fade-in"
      role="dialog"
      aria-label={`${over}: ${title}`}
      style={{ background: "radial-gradient(ellipse at center, rgba(255,45,135,0.3) 0%, rgba(17,17,27,0.96) 70%)" }}
    >
      <Confetti pieces={70} />
      <div className="relative w-full max-w-sm max-h-[92vh] overflow-y-auto animate-fab-pop">
        {/* The SAME story-card as the completion finale (the global summary) */}
        <div
          className="rounded-3xl overflow-hidden relative"
          style={{
            background: "linear-gradient(180deg, var(--snap-pink) 0%, var(--ctp-mauve) 50%, var(--snap-yellow) 100%)",
            padding: 3,
            boxShadow: "0 24px 64px rgba(0,0,0,0.6), 0 0 80px rgba(255,45,135,0.4)",
          }}
        >
          <div className="rounded-3xl p-6" style={{ backgroundColor: "var(--ctp-base)" }}>
            {/* Header — overline + hero title (finale structure) */}
            <div className="text-center mb-4">
              <div className="text-[14px] uppercase tracking-[0.2em] font-extrabold" style={{ color: "var(--snap-pink)" }}>
                {over}
              </div>
              <h1 className="hero-text text-3xl mt-1">{title}</h1>
            </div>

            {/* Hero, framed like the finale's creation */}
            <div
              className="w-full rounded-2xl overflow-hidden mb-4 flex items-center justify-center"
              style={{ backgroundColor: "var(--ctp-mantle)", border: "2px solid var(--ctp-surface0)" }}
            >
              {hero}
            </div>

            <div className="text-center font-extrabold mb-4" style={{ color: "var(--ctp-text)", fontSize: 16 }}>
              {sub}
            </div>

            {/* What you've built so far — the mid's version of the stats row */}
            <div className="flex flex-wrap justify-center gap-1.5 mb-5">
              {builtChips.map((c) => (
                <span key={c.label} className="rounded-full font-extrabold" style={{ fontSize: 12.5, padding: "4px 13px", ...CONCEPT_CHIP(c.color) }}>
                  {c.label}
                </span>
              ))}
              {nextChips.map((c) => (
                <span
                  key={c}
                  className="rounded-full font-extrabold"
                  style={{
                    fontSize: 12.5,
                    padding: "4px 13px",
                    // theme-aware muted (the card is on --ctp-base, light OR dark;
                    // the dark-card white-alpha style vanished on a light theme)
                    color: "var(--ctp-subtext0)",
                    background: "transparent",
                    border: "1.5px dashed var(--ctp-surface0)",
                  }}
                >
                  next: {c}
                </span>
              ))}
            </div>

            {extra}

            {/* The choice — Continue matches the global finale's CTA; Stop is the
                mid-summary's own "end the session here" option. */}
            <button
              onClick={onContinue}
              className="w-full px-4 py-3 rounded-full text-[14px] font-extrabold press-bounce transition-colors"
              style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}
            >
              {continueLabel}
            </button>
            <button
              onClick={onStop}
              className="w-full mt-2 px-4 py-2.5 rounded-full text-[13px] font-extrabold press-bounce"
              style={{ background: "var(--ctp-surface0)", color: "var(--ctp-subtext1)" }}
            >
              Stop here for today, back to Projects
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
