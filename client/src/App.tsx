import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { AuthGate } from "./components/auth/AuthGate";
import { TopNav } from "./components/TopNav";
import { LandingPage } from "./pages/LandingPage";
import { ProjectWorkspacePage } from "./pages/ProjectWorkspacePage";
import { LibraryPage } from "./pages/LibraryPage";
import { PortfolioPage } from "./pages/PortfolioPage";
import { ConceptsPage } from "./pages/ConceptsPage";
import { getPyodide } from "./lib/pyodide";
import { useStore } from "./store";
import { OnboardingModal } from "./components/profile/OnboardingModal";
import { Toaster } from "./components/profile/Toaster";
import { ProjectCompletionCelebration } from "./components/profile/ProjectCompletionCelebration";

export default function App() {
  const setPyodideReady = useStore((s) => s.setPyodideReady);
  const tickStreak = useStore((s) => s.tickStreak);
  const theme = useStore((s) => s.profile.theme);

  // Reflect the selected theme onto <html> so the CSS-variable scopes kick in.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme ?? "dark");
  }, [theme]);

  // Warm Pyodide
  useEffect(() => {
    getPyodide()
      .then(() => setPyodideReady(true))
      .catch((e) => console.warn("[pyodide] warm-up failed:", e));
  }, [setPyodideReady]);

  // Streak: count today as an active day
  useEffect(() => { tickStreak(); }, [tickStreak]);

  return (
    <AuthGate>
      <div className="h-full flex flex-col">
        <TopNav />
        <main className="flex-1 min-h-0 overflow-hidden">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/projects/:projectId" element={<ProjectWorkspacePage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/concepts" element={<ConceptsPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <OnboardingModal />
      <Toaster />
      <ProjectCompletionCelebration />
    </AuthGate>
  );
}
