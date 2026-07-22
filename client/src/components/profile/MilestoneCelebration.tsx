import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "@/store";
import { Confetti } from "./Confetti";
import { JOURNEY_ICONS, OPEN_GREEN, CONCEPT_CHIP } from "@/components/concepts/LessonDiagrams";

/**
 * MID-LESSON milestone finale — the same full-screen, fires-exactly-once
 * pattern as ProjectCompletionCelebration, at a STORY milestone instead of
 * the end. World Cup Shootout: completing the QUALIFIER closes part one, so
 * the class can end a session here on a real story beat ("to be continued")
 * or roll straight into part two. Reload-safe via a persisted per-project
 * flag (celebratedMilestoneIds), cleared by resetProject like everything
 * else. Unlike the completion finale it does NOT auto-dismiss: it asks a
 * question (stop or continue), so it waits for the answer.
 */

type Milestone = {
  /** completing this task fires the overlay */
  afterTask: string;
  hero: string;
  over: string;
  title: string;
  sub: string;
  /** journey stops already conquered (of the 4 road stops) */
  doneStops: number;
  builtChips: { label: string; color: string }[];
  nextChips: string[];
  continueLabel: string;
};

const MILESTONES: Record<string, Milestone[]> = {
  "world-cup-penalties": [
    {
      afterTask: "qualify",
      hero: "/tiny/football/qualified-night.png",
      over: "PART ONE COMPLETE",
      title: "QUALIFIED!",
      sub: "The Comets are going to the World Cup",
      doneStops: 2,
      builtChips: [
        { label: "variables: power + aim", color: "#b794f6" },
        { label: "loops: one rule, many kicks", color: "#f4a259" },
      ],
      nextChips: ["the knockouts", "the mind-reader + THE FINAL"],
      continueLabel: "Continue to the World Cup",
    },
  ],
};

const ROAD: { icon: string; label: string }[] = [
  { icon: "🏟️", label: "Training" },
  { icon: "🎫", label: "Qualifier" },
  { icon: "🔔", label: "Knockouts" },
  { icon: "🏆", label: "The final" },
];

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
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-6 animate-fade-in"
      style={{ background: "radial-gradient(ellipse at center, rgba(255,213,74,0.22) 0%, rgba(16,21,50,0.97) 70%)" }}
    >
      <Confetti pieces={60} />
      <div className="relative w-full max-w-sm max-h-[92vh] overflow-y-auto animate-fab-pop">
        {/* Story-card in the completion-finale frame, gold edition */}
        <div
          className="rounded-3xl overflow-hidden relative"
          style={{
            background: "linear-gradient(180deg, #ffe066 0%, var(--ctp-mauve) 55%, #e8a412 100%)",
            padding: 3,
            boxShadow: "0 24px 64px rgba(0,0,0,0.6), 0 0 80px rgba(255,213,74,0.35)",
          }}
        >
          <div className="rounded-3xl overflow-hidden" style={{ background: "#101532" }}>
            {/* hero art — banner-free; the card's type does the talking */}
            <div className="relative">
              <img
                src={m.hero}
                alt=""
                draggable={false}
                className="w-full object-cover"
                style={{
                  height: 170,
                  maskImage: "linear-gradient(180deg, black 55%, transparent 100%)",
                  WebkitMaskImage: "linear-gradient(180deg, black 55%, transparent 100%)",
                }}
              />
              <div className="absolute inset-x-0 top-3 text-center">
                <div style={{ color: "#ffe066", fontSize: 10, fontWeight: 800, letterSpacing: "0.3em", textShadow: "0 2px 8px rgba(0,0,0,0.7)" }}>
                  {m.over}
                </div>
                <div
                  style={{
                    fontSize: 34, fontWeight: 900, letterSpacing: "0.04em", lineHeight: 1.05,
                    background: "linear-gradient(180deg, #fff7d6 0%, #ffd54a 55%, #e8a412 100%)",
                    WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
                    filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.6))",
                  }}
                >
                  {m.title}
                </div>
              </div>
            </div>

            <div className="px-5 pb-5 -mt-2 flex flex-col items-center gap-3">
              <div className="text-center font-extrabold" style={{ color: "rgba(255,255,255,0.92)", fontSize: 13 }}>
                {m.sub}
              </div>

              {/* the road so far */}
              <div className="flex items-start justify-center">
                {ROAD.map((s, i) => {
                  const Icon = JOURNEY_ICONS[s.icon];
                  const done = i < m.doneStops;
                  return (
                    <div key={s.label} className="flex items-center">
                      {i > 0 && <div aria-hidden style={{ width: 18, marginBottom: 14, borderTop: "3px dashed rgba(255,255,255,0.25)" }} />}
                      <div className="flex flex-col items-center gap-1" style={{ width: 64, opacity: done ? 1 : 0.38 }}>
                        <div className="relative grid place-items-center rounded-full" style={{ width: 36, height: 36, background: done ? "#ffffff" : "rgba(255,255,255,0.14)", boxShadow: done ? "0 0 0 2px rgba(255,213,74,0.6)" : "none" }}>
                          {Icon ? <Icon size={22} /> : null}
                          {done && (
                            <span className="absolute -right-1 -bottom-1 grid place-items-center rounded-full" style={{ width: 14, height: 14, background: OPEN_GREEN }}>
                              <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden><path d="M1.5 5.5 L4 8 L8.5 2.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: 9.5, fontWeight: 800, color: done ? "#ffffff" : "rgba(255,255,255,0.7)" }}>{s.label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* earned + waiting — the same tinted-accent pill as the card's
                  stat chips and the pale concept icons (ClassLab pill language,
                  not flat swatches) */}
              <div className="flex flex-wrap justify-center gap-1.5">
                {m.builtChips.map((c) => (
                  <span key={c.label} className="rounded-full font-extrabold" style={{ fontSize: 10.5, padding: "3px 12px", ...CONCEPT_CHIP(c.color) }}>
                    {c.label}
                  </span>
                ))}
                {m.nextChips.map((c) => (
                  <span key={c} className="rounded-full font-extrabold" style={{ fontSize: 10.5, padding: "3px 12px", ...CONCEPT_CHIP("", false) }}>
                    next: {c}
                  </span>
                ))}
              </div>

              {/* the decision — continue part two, or stop here for today.
                  Continue is ClassLab's green "keep going" CTA (the "Let's try!"
                  button); stop is a clean ghost. No off-theme gold buttons. */}
              <button
                onClick={() => setActive(null)}
                className="w-full px-4 py-3 rounded-full text-[14px] font-extrabold press-bounce"
                style={{ background: "linear-gradient(135deg, #22C55E, #A3E635)", color: "#0b1020", boxShadow: "0 8px 22px rgba(34,197,94,0.4)" }}
              >
                {m.continueLabel}
              </button>
              <button
                onClick={() => { setActive(null); navigate("/projects"); }}
                className="w-full px-4 py-2.5 rounded-full text-[13px] font-extrabold press-bounce"
                style={{ background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.92)", border: "1.5px solid rgba(255,255,255,0.3)" }}
              >
                Stop here for today, back to Projects
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
