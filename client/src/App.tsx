import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";
import { AuthGate } from "./components/auth/AuthGate";
import { TopNav } from "./components/TopNav";
import { ErrorBoundary } from "./components/shared/ErrorBoundary";
import { lazyRetry } from "./lib/lazyRetry";
import { OfflineBanner } from "./components/shared/OfflineBanner";
// Route components are LAZY so the heavy workspace subtree (Blockly, CodeMirror,
// all 12 stages) and every other page split OUT of the initial bundle — a
// landing/rooms visitor no longer downloads the editor. Pages are named exports,
// so map them onto `default` for React.lazy.
const StudentHomePage = lazy(() => lazyRetry(() => import("./pages/StudentHomePage").then((m) => ({ default: m.StudentHomePage }))));
const LandingPage = lazy(() => lazyRetry(() => import("./pages/LandingPage").then((m) => ({ default: m.LandingPage }))));
const ModulePage = lazy(() => lazyRetry(() => import("./pages/ModulePage").then((m) => ({ default: m.ModulePage }))));
const ProjectWorkspacePage = lazy(() => lazyRetry(() => import("./pages/ProjectWorkspacePage").then((m) => ({ default: m.ProjectWorkspacePage }))));
const LibraryPage = lazy(() => lazyRetry(() => import("./pages/LibraryPage").then((m) => ({ default: m.LibraryPage }))));
const PortfolioPage = lazy(() => lazyRetry(() => import("./pages/PortfolioPage").then((m) => ({ default: m.PortfolioPage }))));
const ConceptsPage = lazy(() => lazyRetry(() => import("./pages/ConceptsPage").then((m) => ({ default: m.ConceptsPage }))));
const WhatsNewPage = lazy(() => lazyRetry(() => import("./pages/WhatsNewPage").then((m) => ({ default: m.WhatsNewPage }))));
const InvitesPage = lazy(() => lazyRetry(() => import("./pages/InvitesPage").then((m) => ({ default: m.InvitesPage }))));
const AppPlayerPage = lazy(() => lazyRetry(() => import("./pages/AppPlayerPage").then((m) => ({ default: m.AppPlayerPage }))));
const AuthWelcomePage = lazy(() => lazyRetry(() => import("./pages/AuthWelcomePage").then((m) => ({ default: m.AuthWelcomePage }))));
const PlayPage = lazy(() => lazyRetry(() => import("./pages/PlayPage").then((m) => ({ default: m.PlayPage }))));
const RoomDetailPage = lazy(() => lazyRetry(() => import("./pages/RoomDetailPage").then((m) => ({ default: m.RoomDetailPage }))));
const RoomsListPage = lazy(() => lazyRetry(() => import("./pages/RoomsListPage").then((m) => ({ default: m.RoomsListPage }))));
import { getStudentInfo, isStudentSession } from "./lib/studentSession";
import { apiPlayPing } from "./lib/api";
import { useStore } from "./store";
import { OnboardingModal } from "./components/profile/OnboardingModal";
import { Toaster } from "./components/profile/Toaster";
import { ProjectCompletionCelebration } from "./components/profile/ProjectCompletionCelebration";
import { MilestoneCelebration } from "./components/profile/MilestoneCelebration";

/** A paid (classroom) student: their front door is /home (SPEC §2, D11).
 *  Demo students keep /projects; teachers keep /rooms. Read per render, like
 *  isStudentSession, so a play-link sign-in (which reloads) is picked up. */
function isPaidStudent(): boolean {
  return isStudentSession() && getStudentInfo()?.type === "paid";
}

/** Lightweight fallback while a lazy route chunk loads. */
function RouteFallback() {
  return (
    <div className="h-full w-full flex items-center justify-center">
      <div className="h-8 w-8 rounded-full border-2 border-current border-t-transparent animate-spin opacity-40" aria-label="Loading" />
    </div>
  );
}

export default function App() {
  const tickStreak = useStore((s) => s.tickStreak);
  const syncRoleCredits = useStore((s) => s.syncRoleCredits);
  const theme = useStore((s) => s.profile.theme);
  const density = useStore((s) => s.profile.density);

  // Reflect the selected theme onto <html> so the CSS-variable scopes kick in.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme ?? "light");
  }, [theme]);

  // Density → root-level zoom. CSS `zoom` is non-standard but supported in
  // Chrome/Safari/Edge (which is what the kids are on). Scales text, padding,
  // borders, icons, panels uniformly, same as the user pressing Cmd+ in
  // their browser. Default "compact" keeps the existing 1:1 layout.
  useEffect(() => {
    const scale = density === "comfortable" ? "1.2"
                : density === "standard"    ? "1.1"
                : "1";
    (document.documentElement.style as CSSStyleDeclaration & { zoom: string }).zoom = scale;
  }, [density]);

  // Streak: count today as an active day
  useEffect(() => { tickStreak(); }, [tickStreak]);

  // Reconcile the credit wallet to the current role: student-demo gets 25 once
  // (lifetime), teacher/admin gets 600/day (auto-resets daily). Runs on mount;
  // session changes (play-link login / exit) reload the app, re-running this.
  const loadServerCredits = useStore((s) => s.loadServerCredits);
  // A student's credits are the server's number (migration 021); the browser
  // wallet stays only if the server has none yet.
  useEffect(() => { syncRoleCredits(); void loadServerCredits(); }, [syncRoleCredits, loadServerCredits]);
  // ...and again whenever the tab comes back, so credits added from the
  // backend show up without a reload.
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") void loadServerCredits(); };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [loadServerCredits]);

  // Student liveness heartbeat, pings /api/play/ping every ~15s while a
  // student session is active + the tab is visible, keeping students.last_seen_at
  // fresh. The teacher's live view derives "active" from last_seen_at, so a
  // working student stays visible even when the realtime WebSocket drops (Safari/
  // mobile suspend sockets in background tabs; HTTP survives that far better).
  // Checks the session per-tick so it also covers a play-link login mid-session.
  useEffect(() => {
    const ping = () => {
      if (isStudentSession() && !document.hidden) void apiPlayPing().catch(() => {});
    };
    ping();
    const id = window.setInterval(ping, 15000);
    const onVis = () => { if (!document.hidden) ping(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  return (
    <ErrorBoundary>
    <OfflineBanner />
    <Suspense fallback={<RouteFallback />}>
    <Routes>
      {/* Public read-only share player, no auth, no TopNav, no Onboarding.
       *  Anyone with the URL can play the kid's app on any device. */}
      <Route path="/u/:handle/a/:slug" element={<AppPlayerPage />} />
      {/* Auth-action landing (teacher invites + password resets), must be
       *  OUTSIDE AuthGate: the visitor has no usable session until the
       *  link's hash tokens are exchanged on this page. */}
      <Route path="/auth/welcome" element={<AuthWelcomePage />} />
      {/* Student play link, validates the token, stores the student
       *  session, reloads into the full app. No auth, no chrome. */}
      <Route path="/play/:token" element={<PlayPage />} />
      {/* Everything else lives inside the auth gate + main chrome. */}
      <Route
        path="*"
        element={
          <AuthGate>
            <div className="h-full flex flex-col">
              <TopNav />
              <main className="flex-1 min-h-0 overflow-hidden">
                <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Default landing, one front door per role (SPEC §2, D11):
                   *  teachers go to Rooms (their main job), a paid (classroom)
                   *  child to /home, a demo child to Projects. Each is its own
                   *  route so the redirect never fights the nav. */}
                  <Route
                    path="/"
                    element={<Navigate to={isPaidStudent() ? "/home" : isStudentSession() ? "/projects" : "/rooms"} replace />}
                  />
                  {/* The paid child's home: their opened lessons, by module.
                   *  Anyone else goes back to their own front door. */}
                  <Route path="/home" element={isPaidStudent() ? <StudentHomePage /> : <Navigate to="/" replace />} />
                  {/* /projects stays the demo child's and the teacher's page. A
                   *  paid child is redirected HERE, on the route, so every exit
                   *  that targets /projects (lesson end, milestones, logo) lands
                   *  on /home with no edit at the call site (SPEC §2). */}
                  <Route path="/projects" element={isPaidStudent() ? <Navigate to="/home" replace /> : <LandingPage />} />
                  {/* Modules home: the teacher's catalogue and preview. A paid
                   *  child goes to /home; a demo child is bounced inside the page. */}
                  {/* The teacher catalogue (ModulesHomePage) is unfinished (WP3 teacher
                   *  fixes, R1): until it lands, /modules is not a page anyone
                   *  reaches. A teacher's modules live on /projects. */}
                  <Route path="/modules" element={<Navigate to={isPaidStudent() ? "/home" : "/projects"} replace />} />
                  <Route path="/modules/:moduleId" element={<ModulePage />} />
                  {/* P1.3 (N4): teacher cockpit — bounce students who URL-hit it.
                   *  Defense-in-depth: /api/rooms is already requireAuth (teacher JWT),
                   *  so a student's calls 401 anyway; this stops the chrome from showing. */}
                  <Route path="/rooms" element={isStudentSession() ? <Navigate to="/" replace /> : <RoomsListPage />} />
                  <Route path="/projects/:projectId" element={<ProjectWorkspacePage />} />
                  <Route path="/library" element={<LibraryPage />} />
                  <Route path="/concepts" element={<ConceptsPage />} />
                  {/* Teacher/admin-only bulletin: bounce students who reach it by URL. */}
                  <Route path="/whats-new" element={isStudentSession() ? <Navigate to="/" replace /> : <WhatsNewPage />} />
                  {/* Invites console — reached from Settings. Students are bounced
                   *  here; the page itself further gates on canManageInvites (and
                   *  every invite route enforces it server-side). */}
                  <Route path="/settings/invites" element={isStudentSession() ? <Navigate to="/" replace /> : <InvitesPage />} />
                  {/* Teachers keep production's project list here (Suneet: Portfolio
                   *  is in every nav, 2026-10-29); PortfolioPage itself gives a
                   *  child their own portfolio site, so the child-wall boundary
                   *  lives in the page, not the route. */}
                  <Route path="/portfolio" element={<PortfolioPage />} />
                  <Route path="/rooms/:roomId" element={isStudentSession() ? <Navigate to="/" replace /> : <RoomDetailPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                </Suspense>
              </main>
            </div>
            <OnboardingModal />
            <Toaster />
            <ProjectCompletionCelebration />
            <MilestoneCelebration />
          </AuthGate>
        }
      />
    </Routes>
    </Suspense>
    </ErrorBoundary>
  );
}
