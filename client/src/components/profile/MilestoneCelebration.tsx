import { useEffect, useRef, useState } from "react";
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
  // Hawkeye is a story about being NAMED — it ends by naming you Hawkeye. So its
  // mid-lesson moments are RANKS in that story, not part-markers. That matters
  // for the reason teachers raised: the lesson runs ~58 minutes and a slower
  // class will not finish it, and a progress bar ("part one complete") tells a
  // child what they did NOT do. A rank is a thing you keep. A child who stops
  // after the check leaves as a Recruit; after the panel, a Marksman.
  //
  // The two afterTasks are the arc boundaries the content already has —
  // [1-5 quiz] · [6-8] · [9-11 test] · [12 name] — so nothing is invented:
  // `vegas-check` closes aim/events/score, `clear-the-whole-panel` closes the
  // conditionals run before broadcasting starts. `continueLabel` keeps going an
  // invitation from the story rather than an instruction from the product.
  "archery-game": [
    {
      afterTask: "vegas-check",
      hero: "/demo/archery/rank-recruit.png",
      over: "Vega promotes you",
      title: "Recruit",
      sub: "Three powers, and the first district has light.",
      builtChips: [
        { label: "aim: glide to a spot", color: "#4ea1ff" },
        { label: "when SPACE: fire on cue", color: "#ffab19" },
        { label: "score: the total climbs", color: "#b794f6" },
      ],
      nextChips: ["reading the rings", "a misfire to fix", "the whole panel"],
      continueLabel: "The Shadow is still out there →",
    },
    {
      afterTask: "clear-the-whole-panel",
      hero: "/demo/archery/rank-marksman.png",
      over: "Vega promotes you",
      title: "Marksman",
      sub: "Every ring covered. The bow decides for itself now.",
      builtChips: [
        { label: "if / else: choosing", color: "#22a34a" },
        { label: "debugging: finding the fault", color: "#f4a259" },
        { label: "random: never twice the same", color: "#e879f9" },
      ],
      nextChips: ["the signal", "the duel", "the Marksman's Test"],
      continueLabel: "Face the Shadow →",
    },
  ],
};

export function MilestoneCelebration() {
  const projects = useStore((s) => s.projects);
  const markMilestoneCelebrated = useStore((s) => s.markMilestoneCelebrated);
  const navigate = useNavigate();
  const [active, setActive] = useState<{ projectId: string; m: Milestone } | null>(null);
  // A REF, not the `active` state. markMilestoneCelebrated writes zustand
  // synchronously, which re-runs this effect BEFORE React has committed
  // setActive - so a state-based guard still reads null and the next rank
  // overwrites the card that is going up. Measured on a production build:
  // "SET-ACTIVE Recruit" then "SET-ACTIVE Marksman" 1ms apart, with only
  // Marksman ever drawn and Recruit marked as shown. A ref flips in the same
  // tick, so the second pass sees it.
  const showing = useRef(false);
  const dismiss = () => { showing.current = false; setActive(null); };

  // Detect a fresh milestone completion; persist "shown" immediately so a
  // reload mid-overlay never replays it (the completion-finale pattern).
  //
  // QUEUE them, never stomp. A lesson can carry more than one rank, and steps
  // are freely selectable (`selectTask` in ProjectWorkspacePage has no gate, so
  // one click goes from step 5 to step 8). A child can therefore jump ahead,
  // win the later rank's step, come back and close the earlier one - leaving
  // BOTH uncelebrated in the same tick. Without this guard the second setActive
  // replaced the first card instantly: Recruit was marked as shown and never
  // seen. Holding while a card is up, then re-running when it closes, awards
  // them one at a time in ladder order. Hence `active` in the deps.
  useEffect(() => {
    if (showing.current) return; // a card is up - let the child finish with it
    for (const [id, p] of Object.entries(projects)) {
      for (const m of MILESTONES[id] ?? []) {
        if (
          p.completedTaskIds.includes(m.afterTask) &&
          !p.completedAt && // the END finale owns a finished project
          !(p.celebratedMilestoneIds ?? []).includes(m.afterTask)
        ) {
          showing.current = true;
          setActive({ projectId: id, m });
          markMilestoneCelebrated(id, m.afterTask);
          return;
        }
      }
    }
  }, [projects, markMilestoneCelebrated, active]);

  if (!active) return null;
  const { m } = active;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-6 animate-fade-in"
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
                {m.over}
              </div>
              <h1 className="hero-text text-3xl mt-1">{m.title}</h1>
            </div>

            {/* Hero — the qualifier art, framed like the finale's creation */}
            <div
              className="w-full rounded-2xl overflow-hidden mb-4 flex items-center justify-center"
              style={{ backgroundColor: "var(--ctp-mantle)", border: "2px solid var(--ctp-surface0)" }}
            >
              <OptImage src={m.hero} alt="" draggable={false} className="w-full object-cover" style={{ height: 180 }} />
            </div>

            <div className="text-center font-extrabold mb-4" style={{ color: "var(--ctp-text)", fontSize: 16 }}>
              {m.sub}
            </div>

            {/* What you've built so far — the mid's version of the stats row */}
            <div className="flex flex-wrap justify-center gap-1.5 mb-5">
              {m.builtChips.map((c) => (
                <span key={c.label} className="rounded-full font-extrabold" style={{ fontSize: 12.5, padding: "4px 13px", ...CONCEPT_CHIP(c.color) }}>
                  {c.label}
                </span>
              ))}
              {m.nextChips.map((c) => (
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

            {/* The choice — Continue matches the global finale's CTA; Stop is the
                mid-summary's own "end the session here" option. */}
            <button
              onClick={dismiss}
              className="w-full px-4 py-3 rounded-full text-[14px] font-extrabold press-bounce transition-colors"
              style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}
            >
              {m.continueLabel}
            </button>
            <button
              onClick={() => { dismiss(); navigate("/projects"); }}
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
