import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { OptImage } from "@/components/shared/OptImage";
import { useStore } from "@/store";
import { avatarStyle } from "@/lib/profile";
import { getLesson } from "@/lib/catalog";
import { studentScope } from "@/lib/modules";
import { Confetti } from "./Confetti";
import { portfolioEnabled } from "@/lib/portfolio/enabled";
import { wallOfferForStudent } from "@/lib/portfolio/pieceData";
import { getStudentInfo, isStudentSession } from "@/lib/studentSession";
import type { WallOffer } from "@/lib/portfolio/types";

/** The wall piece this child is offered for the lesson they just finished, if
 *  any (lib/portfolio/pieces.ts). A paid child's scope is layout's
 *  studentScope() (lib/modules.ts, SPEC §9.1): the paid modules holding a
 *  lesson the room opened, the same scope /home and the module page show. */
function offerFor(projectId: string): WallOffer | null {
  if (!portfolioEnabled() || !isStudentSession()) return null;
  const me = getStudentInfo();
  if (!me) return null;
  const type = me.type === "paid" ? "paid" : "demo";
  const scopeModules = type === "paid"
    ? studentScope({ grade: me.grade ?? null, activeProjectId: me.projectId ?? null, unlocked: me.unlocked ?? [] }).modules
    : [];
  return wallOfferForStudent(projectId, { type, scopeModules });
}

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
  const navigate = useNavigate();

  // Which project just completed (and hasn't had its finale shown yet).
  const [celebrating, setCelebrating] = useState<string | null>(null);

  // Detect a not-yet-celebrated completion and persist that we've shown it
  // immediately, so a reload mid-celebration won't replay it. Marking mutates
  // `projects`, re-running this effect, which then finds no match and stops.
  useEffect(() => {
    for (const [id, p] of Object.entries(projects)) {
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
  }, [projects, markCompletionCelebrated]);

  // A tap shield after the card closes. A child double-taps "Awesome!": the
  // first tap closes the card, the second landed on whatever lesson card sat
  // underneath and opened it (reproduced 2026-10-13: two taps 0.3 s apart
  // opened /projects/robo-junior). The same happens to a tap that arrives just
  // as the card auto-closes. For a moment after closing, taps hit nothing.
  const [shield, setShield] = useState(false);
  const close = (ms: number) => {
    setCelebrating(null);
    setShield(true);
    window.setTimeout(() => setShield(false), ms);
  };

  // Auto-dismiss timer, kept SEPARATE from detection so persisting the
  // "celebrated" flag (which mutates projects) doesn't cancel the timer.
  // A wall piece waits for the child's choice: no auto-close (SPEC §3.4).
  const offer = celebrating ? offerFor(celebrating) : null;
  useEffect(() => {
    if (!celebrating || offer) return;
    const t = setTimeout(() => close(1200), 6500);
    return () => clearTimeout(t);
  }, [celebrating, !!offer]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!celebrating) {
    return shield ? (
      <div
        aria-hidden
        data-testid="celebration-tap-shield"
        className="fixed inset-0 z-[200]"
        onPointerDownCapture={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onClickCapture={(e) => { e.preventDefault(); e.stopPropagation(); }}
      />
    ) : null;
  }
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
  // The steps this child finished. Retired task IDs stay in saved history (a rewritten
  // lesson), so the count is capped at the lesson's size; it is never raised to it.
  const taskCount = getLesson(project.projectId)?.taskCount;
  const completedTasks = taskCount === undefined ? project.completedTaskIds.length : Math.min(project.completedTaskIds.length, taskCount);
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
      onClick={() => close(700)}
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
              {" earned."}
              {offer ? (
                <> You can put <span className="font-bold" style={{ color: "var(--ctp-text)" }}>{offer.title}</span> on your portfolio wall.</>
              ) : isStudentSession() ? (
                <>
                  {" "}
                  <span className="font-bold" style={{ color: "var(--ctp-text)" }}>{getLesson(project.projectId)?.title ?? project.projectId.replace(/-/g, " ")}</span>
                  {" is now in your portfolio."}
                </>
              ) : null}
            </div>

            {offer && (
              <>
                <button
                  onClick={() => { close(700); navigate(`/portfolio?send=${encodeURIComponent(offer.projectId)}`); }}
                  className="w-full px-4 py-3 rounded-full text-[14px] font-extrabold press-bounce transition-colors mb-2"
                  style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}
                >
                  Send to my teacher
                </button>
                <button
                  onClick={() => close(700)}
                  className="w-full px-4 py-2 rounded-full text-[13px] font-bold"
                  style={{ color: "var(--ctp-subtext0)" }}
                >
                  Not now · it waits in my portfolio
                </button>
              </>
            )}
            {!offer && <button
              onClick={() => close(700)}
              className="w-full px-4 py-3 rounded-full text-[14px] font-extrabold press-bounce transition-colors"
              style={{
                background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
              }}
            >
              Awesome! ✨
            </button>}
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
