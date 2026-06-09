import type { LessonCrewMember } from "./LessonSidebar";

/**
 * Robo's Crew — the persistent collectible strip for rescue-arc projects.
 * One card per friend defined in lesson.crew; the card flips from
 * "silhouette" → "rescued!" when the kid completes the rescuesFriend task
 * for that member.
 *
 * Pedagogy: makes progress tangible and persistent. The Crew survives
 * across sessions (stored in appLabProjects[projectId].rescuedFriends),
 * so the kid sees the same row half-filled the next time they log in —
 * an itch to come back and complete it.
 */
export function CrewPanel({
  crew,
  rescued,
  className = "",
}: {
  crew: LessonCrewMember[];
  rescued: Set<string>;
  className?: string;
}) {
  if (crew.length === 0) return null;
  const count = rescued.size;
  return (
    <div
      className={`shrink-0 px-4 py-3 ${className}`}
      style={{
        background: "var(--ctp-mantle)",
        borderTop: "1px solid var(--ctp-crust)",
        borderBottom: "1px solid var(--ctp-crust)",
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <span
          className="text-[10px] font-extrabold uppercase tracking-widest"
          style={{ color: "var(--ctp-subtext0)" }}
        >
          🌟 Robo's Crew
        </span>
        <span
          className="text-[10px] font-bold tabular-nums"
          style={{ color: count > 0 ? "var(--ctp-green)" : "var(--ctp-overlay1)" }}
        >
          {count}/{crew.length}
        </span>
      </div>
      <div className="flex gap-2 justify-between">
        {crew.map((member) => {
          const isRescued = rescued.has(member.id);
          return (
            <div
              key={member.id}
              className="flex-1 flex flex-col items-center gap-1 rounded-xl py-2 transition-all"
              style={{
                background: isRescued
                  ? "linear-gradient(180deg, rgba(166,227,161,0.18), rgba(166,227,161,0.06))"
                  : "var(--ctp-crust)",
                border: `1px solid ${isRescued ? "rgba(166,227,161,0.45)" : "var(--ctp-surface0)"}`,
                boxShadow: isRescued ? "0 4px 12px rgba(166,227,161,0.20)" : "none",
              }}
              title={isRescued ? `${member.name} — rescued!` : `${member.name} — not yet rescued`}
            >
              <span
                className="text-[24px] leading-none transition-all"
                style={{
                  filter: isRescued ? "none" : "grayscale(1) brightness(0.5) opacity(0.45)",
                  transform: isRescued ? "scale(1.08)" : "scale(1)",
                }}
                aria-hidden
              >
                {member.emoji}
              </span>
              <span
                className="text-[10px] font-bold leading-none truncate max-w-full px-1"
                style={{
                  color: isRescued ? "var(--ctp-text)" : "var(--ctp-overlay1)",
                }}
              >
                {isRescued ? member.name : "???"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
