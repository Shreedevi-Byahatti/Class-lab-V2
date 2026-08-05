import { useEffect, useState } from "react";
import { OptImage } from "@/components/shared/OptImage";
import { useMatch } from "react-router-dom";
import { useStore } from "@/store";
import { avatarStyle } from "@/lib/profile";
import { Confetti } from "./Confetti";

/**
 * Full-screen Snap-story-style celebration that fires exactly ONCE per genuine
 * project completion. Big, bold, shareable feel. Auto-dismisses after ~6.5s
 * unless the user closes sooner.
 *
 * "Once per completion" is tracked by a PERSISTED, per-namespace flag
 * (`celebratedCompletionAt` on the project state) rather than in-memory state ,
 * so it never re-fires on reload, navigating back, or re-entering the SAME
 * room. Because localStorage is namespaced per context (sandbox / each room /
 * each student token), every distinct context still celebrates its own
 * completion once; and a Refresh→redo mints a fresh `completedAt`, so a
 * deliberate re-completion fires again.
 */
/**
 * Per-project finale hero image. When set, the completion card shows this
 * celebration art instead of the kid's creation or the bare 🏆 emoji — the
 * lesson's own climax. World Cup ends on the trophy lift (the same image the
 * champions step opens on) MATCHED to the striker the child picked, so a
 * girl-picker lifts the cup as the girl — parity with the in-lesson finale
 * (LessonDiagrams.tsx WcChampionsScene). The child's designed shirt already
 * had its moment in the designer step and on the in-game champion striker.
 */
function finaleHero(project: { projectId: string; characterSheet?: Record<string, string> }): string | undefined {
  if (project.projectId === "world-cup-penalties") {
    return project.characterSheet?.strikerSheet === "strikerGirl"
      ? "/tiny/football/girl-trophy.png"
      : "/tiny/football/gold-trophy.png";
  }
  return undefined;
}

export function ProjectCompletionCelebration() {
  const projects = useStore((s) => s.projects);
  const profile = useStore((s) => s.profile);
  const assets = useStore((s) => s.assets);
  const markCompletionCelebrated = useStore((s) => s.markCompletionCelebrated);

  // Which project just completed (and hasn't had its finale shown yet).
  const [celebrating, setCelebrating] = useState<string | null>(null);

  // SCOPE GUARD: this component is mounted app-wide, so without this it fires
  // for ANY project holding a stale `completedAt` — e.g. Robo's finale erupting
  // in the middle of an unrelated maths lesson. Only ever celebrate the project
  // the child is actually looking at.
  const openProjectId = useMatch("/projects/:projectId")?.params.projectId;

  // Detect a not-yet-celebrated completion and persist that we've shown it
  // immediately, so a reload mid-celebration won't replay it. Marking mutates
  // `projects`, re-running this effect, which then finds no match and stops.
  useEffect(() => {
    for (const [id, p] of Object.entries(projects)) {
      if (openProjectId && id !== openProjectId) continue;
      // Guard: a genuine completion always has completed steps. Requiring
      // completedTaskIds.length > 0 means a stale completedAt that survives on
      // a reset project (0 steps) can never re-fire the finale.
      if (
        p.completedAt &&
        p.completedAt !== p.celebratedCompletionAt &&
        p.completedTaskIds.length > 0
      ) {
        setCelebrating(id);
        markCompletionCelebrated(id);
        return;
      }
    }
  }, [projects, markCompletionCelebrated, openProjectId]);

  // Auto-dismiss timer, kept SEPARATE from detection so persisting the
  // "celebrated" flag (which mutates projects) doesn't cancel the timer.
  useEffect(() => {
    if (!celebrating) return;
    const t = setTimeout(() => setCelebrating(null), 6500);
    return () => clearTimeout(t);
  }, [celebrating]);

  if (!celebrating) return null;
  const project = projects[celebrating];
  if (!project) return null;

  // Hero: show what the KID actually made. The signature creation, the
  // painted rocket, lives in workshopFills (NOT in assets/outputs), which
  // is why the finale used to fall back to a lonely 🏆. Prefer that, then
  // any image output, then the trophy.
  const rocketUrl = (() => {
    const fills = project.appLabProjects?.[project.projectId]?.workshopFills;
    if (!fills) return null;
    for (const f of Object.values(fills)) if (f?.imageUrl) return f.imageUrl;
    return null;
  })();
  const heroAsset =
    project.outputIds
      .map((id) => assets[id])
      .reverse()
      .find((a) => a && (a.kind === "image" || a.kind === "pdf")) ??
    project.assetIds
      .map((id) => assets[id])
      .reverse()
      .find((a) => a && a.kind === "image");
  const heroUrl =
    finaleHero(project) ?? rocketUrl ?? (heroAsset?.kind === "image" ? heroAsset.public_url : null);

  const minutes = Math.floor(project.totalElapsedMs / 60000);
  const completedTasks = project.completedTaskIds.length;
  // Crew rescued, the meaningful "what did I save" stat, replacing the
  // $-spent figure (cost is hidden from everyone by product decision).
  const crew = project.appLabProjects?.[project.projectId]?.rescuedFriends?.length ?? 0;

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
        className="relative w-full max-w-sm max-h-[90vh] overflow-y-auto animate-fab-pop"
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

            {/* Hero, the kid's own creation when we have it; a compact
                trophy when we don't (no more giant empty square). */}
            {heroUrl ? (
              <div
                className="w-full rounded-2xl overflow-hidden mb-4 flex items-center justify-center"
                style={{
                  backgroundColor: "var(--ctp-mantle)",
                  border: "2px solid var(--ctp-surface0)",
                  maxHeight: 224,
                }}
              >
                <OptImage
                  src={heroUrl}
                  alt="Your creation"
                  className="w-full object-contain"
                  style={{ maxHeight: 224 }}
                />
              </div>
            ) : (
              <div className="text-center text-6xl mb-3" aria-hidden>🏆</div>
            )}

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

            {/* Stats, cost is intentionally NOT shown (hidden from everyone).
                Crew rescued takes its place when the project has a crew. */}
            <div className={`grid gap-2 mb-5 ${crew > 0 ? "grid-cols-3" : "grid-cols-2"}`}>
              <Stat label="Steps" value={String(completedTasks)} />
              <Stat label="Time"  value={`${minutes}m`} />
              {crew > 0 && <Stat label="Crew" value={`${crew} 🦸`} />}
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
