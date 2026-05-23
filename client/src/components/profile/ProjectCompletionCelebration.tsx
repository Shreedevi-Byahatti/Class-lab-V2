import { useEffect, useState } from "react";
import { useStore } from "@/store";
import { avatarStyle } from "@/lib/profile";
import { Confetti } from "./Confetti";

/**
 * Full-screen Snap-story-style celebration that fires whenever any
 * project's completedAt flips from null → set. Big, bold, shareable feel.
 *
 * The component watches the projects map and fires `lastCelebratedId`
 * once per completion. Auto-dismisses after 6s unless the user closes
 * sooner.
 */
export function ProjectCompletionCelebration() {
  const projects = useStore((s) => s.projects);
  const profile = useStore((s) => s.profile);
  const assets = useStore((s) => s.assets);

  // Track which project just completed (transition detection).
  const [celebrating, setCelebrating] = useState<string | null>(null);
  const [lastSeen, setLastSeen] = useState<Record<string, number>>({});

  useEffect(() => {
    for (const [id, p] of Object.entries(projects)) {
      if (p.completedAt && lastSeen[id] !== p.completedAt) {
        setCelebrating(id);
        setLastSeen((s) => ({ ...s, [id]: p.completedAt! }));
        const t = setTimeout(() => setCelebrating(null), 6500);
        return () => clearTimeout(t);
      }
    }
  }, [projects, lastSeen]);

  if (!celebrating) return null;
  const project = projects[celebrating];
  if (!project) return null;

  // Try to find a "hero" output to display (last image/pdf in outputs).
  const heroAsset =
    project.outputIds
      .map((id) => assets[id])
      .reverse()
      .find((a) => a && (a.kind === "image" || a.kind === "pdf")) ??
    project.assetIds
      .map((id) => assets[id])
      .reverse()
      .find((a) => a && a.kind === "image");

  const minutes = Math.floor(project.totalElapsedMs / 60000);
  const completedTasks = project.completedTaskIds.length;
  const cost = (project.totalCostCents / 100).toFixed(2);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-6 animate-fade-in"
      style={{
        background:
          "radial-gradient(ellipse at center, rgba(255,45,135,0.3) 0%, rgba(17,17,27,0.96) 70%)",
      }}
      onClick={() => setCelebrating(null)}
    >
      <Confetti pieces={80} />

      <div
        className="relative w-full max-w-md animate-fab-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Story-card */}
        <div
          className="rounded-3xl overflow-hidden relative"
          style={{
            background:
              "linear-gradient(180deg, var(--snap-pink) 0%, var(--ctp-mauve) 50%, var(--snap-yellow) 100%)",
            padding: 3,
            boxShadow:
              "0 24px 64px rgba(0,0,0,0.6), 0 0 80px rgba(255,45,135,0.4)",
          }}
        >
          <div
            className="rounded-3xl p-6"
            style={{ backgroundColor: "var(--ctp-base)" }}
          >
            {/* Header */}
            <div className="text-center mb-4">
              <div className="text-[12px] uppercase tracking-[0.2em] font-extrabold" style={{ color: "var(--snap-pink)" }}>
                Project Shipped
              </div>
              <h1 className="hero-text text-3xl mt-1">You did it!</h1>
            </div>

            {/* Hero image / placeholder */}
            <div
              className="aspect-square w-full rounded-2xl overflow-hidden mb-4 flex items-center justify-center"
              style={{
                backgroundColor: "var(--ctp-mantle)",
                border: "2px solid var(--ctp-surface0)",
              }}
            >
              {heroAsset && heroAsset.kind === "image" ? (
                <img src={heroAsset.public_url} alt={heroAsset.filename} className="w-full h-full object-cover" />
              ) : (
                <div className="text-7xl">🏆</div>
              )}
            </div>

            {/* Avatar + Name */}
            <div className="flex items-center justify-center gap-2 mb-4">
              {profile.avatarId !== null && (
                <div
                  className="w-9 h-9 rounded-full"
                  style={{
                    ...avatarStyle(profile.avatarId),
                    boxShadow: "0 0 0 2px var(--snap-yellow)",
                  }}
                />
              )}
              <span className="font-bold" style={{ color: "var(--ctp-text)" }}>
                {profile.handle}
              </span>
              <span className="text-[12px] font-mono" style={{ color: "var(--ctp-overlay0)" }}>
                #{profile.tag}
              </span>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2 mb-5">
              <Stat label="Tasks" value={String(completedTasks)} />
              <Stat label="Time"  value={`${minutes}m`} />
              <Stat label="Spent" value={`$${cost}`} />
            </div>

            <div className="text-center text-[12px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
              <span style={{ color: "var(--snap-pink)" }} className="font-bold">+100 XP</span>
              {" earned. "}
              <span className="font-bold" style={{ color: "var(--ctp-text)" }}>{project.projectId.replace(/-/g, " ")}</span>
              {" is now in your portfolio."}
            </div>

            <button
              onClick={() => setCelebrating(null)}
              className="w-full px-4 py-3 rounded-full text-[14px] font-extrabold press-bounce transition-colors"
              style={{
                background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
              }}
            >
              Awesome! ✨
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="rounded-xl px-2 py-2 text-center"
      style={{ backgroundColor: "var(--ctp-mantle)" }}
    >
      <div className="text-xl font-extrabold" style={{ color: "var(--ctp-text)" }}>
        {value}
      </div>
      <div className="text-[10px] uppercase tracking-wider font-bold" style={{ color: "var(--ctp-subtext0)" }}>
        {label}
      </div>
    </div>
  );
}
