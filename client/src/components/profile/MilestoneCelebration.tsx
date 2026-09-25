import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "@/store";
import { Confetti } from "./Confetti";
import { OptImage } from "@/components/shared/OptImage";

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

/** One row on the card. `concept` is the concept's title EXACTLY as its
 *  LabConcepts page names it, so a child or teacher can go and find it; `line`
 *  says, in plain words, what the child did (or will do) with it in THIS lesson. */
type LearnedRow = { concept: string; line: string; color: string };
type NextRow = { step: number; concept: string; line: string };

type Milestone = {
  /** completing this task fires the overlay */
  afterTask: string;
  hero: string;
  over: string;
  title: string;
  sub: string;
  /** What this stretch of the lesson closed off. The chips used to be
   *  shorthand ("aim: glide to a spot") beside in-story nicknames for steps
   *  ("the whole panel"), which read as random to anyone who had not just
   *  played it, including the teacher deciding whether to stop here. */
  learned: LearnedRow[];
  /** What the next stretch holds, with step numbers, so a teacher can see how
   *  far the next stopping point is. */
  next: NextRow[];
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
        { concept: "Variables", line: "Power and aim decide where your kick goes.", color: "#b794f6" },
        { concept: "Loops", line: "One rule takes every kick in the shootout.", color: "#f4a259" },
      ],
      next: [
        { step: 7, concept: "Events", line: "Code that starts when the ref blows the whistle." },
        { step: 8, concept: "Conditionals", line: "Read the keeper's jump, then pick your side." },
        { step: 10, concept: "Debugging", line: "Fix a plan that keeps missing in the semi-final." },
        { step: 12, concept: "The final", line: "Use everything you know to win the World Cup." },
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
  "archery-game": [
    {
      afterTask: "vegas-check",
      hero: "/demo/archery/rank-recruit.png",
      over: "Vega promotes you",
      title: "Recruit",
      sub: "Three powers, and the first district has light.",
      learned: [
        { concept: "Motion & Coordinates", line: "Glide the aim to any spot using x and y.", color: "#4ea1ff" },
        { concept: "Events", line: "The arrow fires only when you press SPACE.", color: "#ffab19" },
        { concept: "Variables", line: "Your score keeps adding up after every hit.", color: "#b794f6" },
      ],
      next: [
        { step: 6, concept: "Conditionals", line: "Give each ring its own points with if." },
        { step: 7, concept: "Debugging", line: "Fix a shooter that checks the wrong ring." },
        { step: 8, concept: "Randomness", line: "Hit a target that jumps somewhere new each shot." },
      ],
      continueLabel: "The Shadow is still out there →",
    },
    {
      afterTask: "clear-the-whole-panel",
      hero: "/demo/archery/rank-marksman.png",
      over: "Vega promotes you",
      title: "Marksman",
      sub: "Every ring covered. The bow decides for itself now.",
      learned: [
        { concept: "Conditionals", line: "Check which ring the arrow hit, then add the right points.", color: "#22a34a" },
        { concept: "Debugging", line: "Find the one wrong rule and fix it.", color: "#f4a259" },
        { concept: "Randomness", line: "Cover every spot a random arrow could land.", color: "#e879f9" },
      ],
      next: [
        { step: 9, concept: "Broadcasting", line: "Send one signal that lights every rooftop." },
        { step: 10, concept: "Everything together", line: "Use all your powers at once in the duel." },
        { step: 11, concept: "The Marksman's Test", line: "Show what you know, then become Hawkeye." },
      ],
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

            {/* What this stretch closed off, then what the next one holds. Two
                labelled lists, not a cloud of pills: each row names the concept
                as its LabConcepts page does and says what it meant HERE, and the
                next rows carry step numbers so a teacher can judge whether to
                stop. */}
            <div className="text-left mb-5 flex flex-col gap-3">
              <section aria-label="You learned">
                <div className="text-[11px] uppercase tracking-[0.14em] font-extrabold mb-1.5" style={{ color: "var(--ctp-green)" }}>✓ You learned</div>
                <ul className="flex flex-col gap-1.5" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                  {m.learned.map((r) => (
                    <li key={r.concept} className="flex items-start gap-2">
                      <span aria-hidden className="mt-[5px] shrink-0 rounded-full" style={{ width: 9, height: 9, background: r.color }} />
                      <span className="text-[13.5px] leading-snug" style={{ color: "var(--ctp-subtext1)" }}>
                        <b style={{ color: "var(--ctp-text)" }}>{r.concept}</b> · {r.line}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
              <section aria-label="Up next">
                <div className="text-[11px] uppercase tracking-[0.14em] font-extrabold mb-1.5" style={{ color: "var(--ctp-subtext0)" }}>
                  Up next · steps {m.next[0].step} to {m.next[m.next.length - 1].step}
                </div>
                <ul className="flex flex-col gap-1.5" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                  {m.next.map((r) => (
                    <li key={r.step} className="flex items-start gap-2">
                      <span aria-hidden className="shrink-0 grid place-items-center rounded-full text-[10.5px] font-extrabold tabular-nums" style={{ width: 18, height: 18, color: "var(--ctp-subtext0)", border: "1.5px dashed var(--ctp-surface1)" }}>{r.step}</span>
                      <span className="text-[13px] leading-snug" style={{ color: "var(--ctp-subtext0)" }}>
                        <b style={{ color: "var(--ctp-subtext1)" }}>{r.concept}</b> · {r.line}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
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
