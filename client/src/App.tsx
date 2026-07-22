import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { AuthGate } from "./components/auth/AuthGate";
import { TopNav } from "./components/TopNav";
import { LandingPage } from "./pages/LandingPage";
import { ModulePage } from "./pages/ModulePage";
import { ProjectWorkspacePage } from "./pages/ProjectWorkspacePage";
import { ProjectBriefPage } from "./pages/ProjectBriefPage";
import { LibraryPage } from "./pages/LibraryPage";
import { PortfolioPage } from "./pages/PortfolioPage";
import { ConceptsPage } from "./pages/ConceptsPage";
import { AppPlayerPage } from "./pages/AppPlayerPage";
import { SharePage } from "./pages/SharePage";
import { AuthWelcomePage } from "./pages/AuthWelcomePage";
import { PlayPage } from "./pages/PlayPage";
import { RoomDetailPage } from "./pages/RoomDetailPage";
import { RoomsListPage } from "./pages/RoomsListPage";
import { isStudentSession } from "./lib/studentSession";
import { apiPlayPing } from "./lib/api";
import { getPyodide } from "./lib/pyodide";
import { useStore } from "./store";
import { OnboardingModal } from "./components/profile/OnboardingModal";
import { Toaster } from "./components/profile/Toaster";
import { ProjectCompletionCelebration } from "./components/profile/ProjectCompletionCelebration";
import { MilestoneCelebration } from "./components/profile/MilestoneCelebration";

export default function App() {
  const setPyodideReady = useStore((s) => s.setPyodideReady);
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
  // borders, icons, panels uniformly — same as the user pressing Cmd+ in
  // their browser. Default "compact" keeps the existing 1:1 layout.
  useEffect(() => {
    const scale = density === "comfortable" ? "1.2"
                : density === "standard"    ? "1.1"
                : "1";
    (document.documentElement.style as CSSStyleDeclaration & { zoom: string }).zoom = scale;
  }, [density]);

  // Warm Pyodide
  useEffect(() => {
    getPyodide()
      .then(() => setPyodideReady(true))
      .catch((e) => console.warn("[pyodide] warm-up failed:", e));
  }, [setPyodideReady]);

  // Streak: count today as an active day
  useEffect(() => { tickStreak(); }, [tickStreak]);

  // Reconcile the credit wallet to the current role: student-demo gets 25 once
  // (lifetime), teacher/admin gets 600/day (auto-resets daily). Runs on mount;
  // session changes (play-link login / exit) reload the app, re-running this.
  useEffect(() => { syncRoleCredits(); }, [syncRoleCredits]);

  // Student liveness heartbeat — pings /api/play/ping every ~15s while a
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
    <Routes>
      {/* Public read-only share player — no auth, no TopNav, no Onboarding.
       *  Anyone with the URL can play the kid's app on any device. */}
      <Route path="/u/:handle/a/:slug" element={<AppPlayerPage />} />
      {/* Public "shared creation" card — the L10 capstone draw-with-code link.
       *  Self-contained: the drawing is encoded in the URL hash, no auth/backend. */}
      <Route path="/share" element={<SharePage />} />
      {/* Auth-action landing (teacher invites + password resets) — must be
       *  OUTSIDE AuthGate: the visitor has no usable session until the
       *  link's hash tokens are exchanged on this page. */}
      <Route path="/auth/welcome" element={<AuthWelcomePage />} />
      {/* Student play link — validates the token, stores the student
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
                <Routes>
                  {/* Default landing: teachers go to Rooms (their main job),
                   *  students fall to Projects. Keeps "Projects" reachable as
                   *  its own route so the redirect never fights the nav. */}
                  <Route
                    path="/"
                    element={<Navigate to={isStudentSession() ? "/projects" : "/rooms"} replace />}
                  />
                  <Route path="/projects" element={<LandingPage />} />
                  <Route path="/modules/:moduleId" element={<ModulePage />} />
                  <Route path="/rooms" element={<RoomsListPage />} />
                  <Route path="/projects/:projectId" element={<ProjectWorkspacePage />} />
                  {/* The grown-ups' learning map — what the lesson teaches, step by step. */}
                  <Route path="/projects/:projectId/brief" element={<ProjectBriefPage />} />
                  <Route path="/library" element={<LibraryPage />} />
                  <Route path="/concepts" element={<ConceptsPage />} />
                  <Route path="/portfolio" element={<PortfolioPage />} />
                  <Route path="/rooms/:roomId" element={<RoomDetailPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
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
  );
}
