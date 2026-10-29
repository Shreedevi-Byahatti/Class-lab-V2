/**
 * DEV ENTRY for the teacher's portfolio tabs, until layout mounts them in the
 * room page (after WP3b). Only useful under `pnpm demo`, whose fake server
 * answers the calls; on the prod-pointing `pnpm dev` it would hit real data, so
 * it refuses to render there. Open /preview-portfolio-teacher.html?room=<id>.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import "./styles/studio-tokens.css";
import "./styles/studio-kit.css";
import { createRoot } from "react-dom/client";
import { TeacherPortfolio } from "./components/portfolio/teacher/TeacherPortfolio";
import { portfolioEnabled } from "./lib/portfolio/enabled";

const room = new URLSearchParams(location.search).get("room");
createRoot(document.getElementById("root")!).render(
  <div className="sd-root" style={{ minHeight: "100vh" }}>
    <div className="pf-wrap">
      {!portfolioEnabled() ? (
        <p>Local demo only: run <code>pnpm demo</code>.</p>
      ) : room ? (
        <>
          <span className="pf-demo-tag">Local demo · teacher portfolio (interim entry)</span>
          <TeacherPortfolio roomId={room} />
        </>
      ) : (
        <p>Add ?room=&lt;room id&gt;.</p>
      )}
    </div>
  </div>,
);
