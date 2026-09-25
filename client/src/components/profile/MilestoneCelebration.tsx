import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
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

/** A chip is a TITLE and nothing else. Concepts use the title their
 *  LabConcepts page uses, so a child or teacher can go and find it; a step that
 *  is not one concept (the duel, a test) uses the step's own title. */
export type LearnedChip = { concept: string; color: string };
/** `step` is not printed per chip: it feeds the header's "steps a to b". */
export type NextChip = { step: number; concept: string };

type Milestone = {
  /** completing this task fires the overlay */
  afterTask: string;
  hero: string;
  /** CSS object-position for the hero. The painting is 16:9 and the card's
   *  picture column is squarer, so it crops; this keeps the subject in frame
   *  (Marksman's target sits at the right edge of its painting). */
  heroFocus?: string;
  over: string;
  title: string;
  sub: string;
  /** What this stretch of the lesson closed off. The chips used to be
   *  shorthand ("aim: glide to a spot") beside in-story nicknames for steps
   *  ("the whole panel"), which read as random to anyone who had not just
   *  played it, including the teacher deciding whether to stop here. */
  learned: LearnedChip[];
  /** What the next stretch holds, with step numbers, so a teacher can see how
   *  far the next stopping point is. */
  next: NextChip[];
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
      learned: [
        { concept: "Variables", color: "#b794f6" },
        { concept: "Loops", color: "#f4a259" },
      ],
      next: [
        { step: 7, concept: "Events" },
        { step: 8, concept: "Conditionals" },
        { step: 10, concept: "Debugging" },
        { step: 12, concept: "The Final" },
      ],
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
  // The Times-Table Machine (G5-6 Python blocks): the ONE mid-lesson milestone,
  // after the Machine v1 check (step 5). Steps 6-8 upgrade it; step 9 finishes.
  "times-table-machine": [
    {
      afterTask: "machine-v1-check",
      hero: "/demo/ttm/rank-v1.png",
      heroFocus: "50% 40%",
      over: "Anya is amazed",
      title: "Machine v1",
      sub: "It asks for a table and prints all ten rows.",
      learned: [
        { concept: "print()", color: "#f59e0b" },
        { concept: "input() and variables", color: "#3b82f6" },
        { concept: "for loops and range()", color: "#8b5cf6" },
      ],
      next: [
        { step: 6, concept: "Functions" },
        { step: 7, concept: "Function Arguments" },
        { step: 8, concept: "Lists" },
      ],
      continueLabel: "Upgrade the Machine →",
    },
  ],
  "archery-game": [
    {
      afterTask: "vegas-check",
      hero: "/demo/archery/rank-recruit.png",
      heroFocus: "62% 50%",
      over: "Vega promotes you",
      title: "Recruit",
      sub: "Three powers, and the first district has light.",
      learned: [
        { concept: "Motion & Coordinates", color: "#4ea1ff" },
        { concept: "Events", color: "#ffab19" },
        { concept: "Variables", color: "#b794f6" },
      ],
      next: [
        { step: 6, concept: "Conditionals" },
        { step: 7, concept: "Debugging" },
        { step: 8, concept: "Randomness" },
      ],
      continueLabel: "The Shadow is still out there →",
    },
    {
      afterTask: "clear-the-whole-panel",
      hero: "/demo/archery/rank-marksman.png",
      heroFocus: "78% 50%",
      over: "Vega promotes you",
      title: "Marksman",
      sub: "Every ring covered. The bow decides for itself now.",
      learned: [
        { concept: "Conditionals", color: "#22a34a" },
        { concept: "Debugging", color: "#f4a259" },
        { concept: "Randomness", color: "#e879f9" },
      ],
      next: [
        { step: 9, concept: "Broadcasting" },
        { step: 10, concept: "The Duel" },
        { step: 11, concept: "The Marksman's Test" },
      ],
      continueLabel: "Face the Shadow →",
    },
  ],
};

export function MilestoneCelebration() {
  const projects = useStore((s) => s.projects);
  const markMilestoneCelebrated = useStore((s) => s.markMilestoneCelebrated);
  const navigate = useNavigate();
  const { pathname } = useLocation();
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
  //
  // ONLY INSIDE ITS OWN LESSON. This component is mounted app-wide, and the
  // "shown" flag is per device, so progress that arrives from the server (a new
  // classroom machine, or a child who passed step 5 before ranks existed) would
  // otherwise pop "Recruit" over the Rooms page or a different lesson. A rank is
  // a story beat; it waits until the child is back in that story.
  useEffect(() => {
    if (showing.current) return; // a card is up - let the child finish with it
    for (const [id, p] of Object.entries(projects)) {
      if (pathname.replace(/\/+$/, "") !== `/projects/${id}`) continue;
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
  }, [projects, markMilestoneCelebrated, active, pathname]);

  if (!active) return null;
  const { m } = active;

  return (
    <MilestoneCard
      hero={<OptImage src={m.hero} alt="" draggable={false} className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: m.heroFocus ?? "center" }} />}
      over={m.over}
      title={m.title}
      sub={m.sub}
      learned={m.learned}
      next={m.next}
      continueLabel={m.continueLabel}
      onContinue={dismiss}
      onStop={() => { dismiss(); navigate("/projects"); }}
    />
  );
}

/**
 * The checkpoint card itself (the landscape format: the earned picture left,
 * "You learned" + "Up next · steps a to b" right, then keep going or stop).
 * Shared by the code-keyed ranks/milestones above (World Cup, Hawkeye) and the
 * lesson-JSON milestones (LessonMilestones: Build Your Planner). The markup is
 * production's, moved here unchanged; `extra` sits above the choice (the
 * planner puts "Download my planner so far" there).
 */
export function MilestoneCard({
  hero,
  over,
  title,
  sub,
  learned,
  next,
  continueLabel,
  onContinue,
  onStop,
  extra,
}: {
  hero: React.ReactNode;
  over: string;
  title: string;
  sub: string;
  learned: LearnedChip[];
  next: NextChip[];
  continueLabel: string;
  onContinue: () => void;
  onStop: () => void;
  extra?: React.ReactNode;
}) {
  const m = { over, title, sub, learned, next, continueLabel };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${over}: ${title}`}
      className="fixed inset-0 z-[200] flex items-center justify-center p-6 animate-fade-in"
      style={{ background: "radial-gradient(ellipse at center, rgba(255,45,135,0.3) 0%, rgba(17,17,27,0.96) 70%)" }}
    >
      <Confetti pieces={70} />
      {/* LANDSCAPE, not a phone strip. The card sits over a desktop classroom
          screen, and a 384px column down the middle of it read as a thin
          vertical ribbon. Picture left, words right; one column on a phone. */}
      <div className="relative w-full max-w-[960px] max-h-[92vh] overflow-y-auto animate-fab-pop">
        <div
          className="rounded-3xl overflow-hidden relative"
          style={{
            background: "linear-gradient(135deg, var(--snap-pink) 0%, var(--ctp-mauve) 50%, var(--snap-yellow) 100%)",
            padding: 3,
            boxShadow: "0 24px 64px rgba(0,0,0,0.6), 0 0 80px rgba(255,45,135,0.4)",
          }}
        >
          <div className="rounded-3xl grid md:grid-cols-[1.3fr_1fr] overflow-hidden" style={{ backgroundColor: "var(--ctp-base)" }}>
            {/* the earned picture, full height of the card */}
            <div className="relative min-h-[220px] md:min-h-[400px]" style={{ backgroundColor: "var(--ctp-mantle)" }}>
              {hero}
            </div>

            <div className="p-6 md:p-7 flex flex-col gap-4">
              <div>
                <div className="text-[13px] uppercase tracking-[0.2em] font-extrabold" style={{ color: "var(--snap-pink)" }}>
                  {m.over}
                </div>
                <h1 className="hero-text text-4xl mt-1">{m.title}</h1>
                <p className="mt-2 font-extrabold leading-snug" style={{ color: "var(--ctp-text)", fontSize: 16, margin: 0 }}>{m.sub}</p>
              </div>

              <section aria-label="You learned">
                <div className="text-[11px] uppercase tracking-[0.14em] font-extrabold mb-2" style={{ color: "var(--ctp-green)" }}>✓ You learned</div>
                <div className="flex flex-wrap gap-1.5">
                  {m.learned.map((c) => (
                    <span key={c.concept} className="rounded-full font-extrabold" style={{ fontSize: 13, padding: "5px 13px", ...CONCEPT_CHIP(c.color) }}>
                      ✓ {c.concept}
                    </span>
                  ))}
                </div>
              </section>

              <section aria-label="Up next">
                <div className="text-[11px] uppercase tracking-[0.14em] font-extrabold mb-2" style={{ color: "var(--ctp-subtext0)" }}>
                  Up next · steps {m.next[0].step} to {m.next[m.next.length - 1].step}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {m.next.map((c) => (
                    <span
                      key={c.step}
                      className="rounded-full font-extrabold"
                      style={{ fontSize: 13, padding: "5px 13px", color: "var(--ctp-subtext1)", background: "transparent", border: "1.5px dashed var(--ctp-surface1)" }}
                    >
                      {c.concept}
                    </span>
                  ))}
                </div>
              </section>

              {/* The choice: keep going, or end the session here on a win. */}
              <div className="mt-auto pt-1 flex flex-col gap-2">
                {extra}
                <button
                  onClick={onContinue}
                  className="w-full px-4 py-3 rounded-full text-[14px] font-extrabold press-bounce transition-colors"
                  style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}
                >
                  {m.continueLabel}
                </button>
                <button
                  onClick={onStop}
                  className="w-full px-4 py-2.5 rounded-full text-[13px] font-extrabold press-bounce"
                  style={{ background: "var(--ctp-surface0)", color: "var(--ctp-subtext1)" }}
                >
                  Stop here for today
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
