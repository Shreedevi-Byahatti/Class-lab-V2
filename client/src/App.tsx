import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { AuthGate } from "./components/auth/AuthGate";
import { TopNav } from "./components/TopNav";
import { LandingPage } from "./pages/LandingPage";
import { ProjectWorkspacePage } from "./pages/ProjectWorkspacePage";
import { LibraryPage } from "./pages/LibraryPage";
import { PortfolioPage } from "./pages/PortfolioPage";
import { getPyodide } from "./lib/pyodide";
import { useStore } from "./store";

export default function App() {
  const setPyodideReady = useStore((s) => s.setPyodideReady);
  // Fire-and-forget Pyodide warm-up on app boot
  useEffect(() => {
    getPyodide()
      .then(() => setPyodideReady(true))
      .catch((e) => console.warn("[pyodide] warm-up failed:", e));
  }, [setPyodideReady]);

  return (
    <AuthGate>
      <div className="h-full flex flex-col">
        <TopNav />
        <main className="flex-1 min-h-0 overflow-hidden">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/projects/:projectId" element={<ProjectWorkspacePage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </AuthGate>
  );
}
