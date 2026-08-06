/** Dev-only harness for THE COOKIE JAR's visuals. Not part of the build.
 *  ?v=rail   → the right-rail jar at every fill state
 *  ?v=<lvl>  → one board level, at the real centre-board size
 *  Sectioned by query param so each view sits at the top of the page: the
 *  screenshot tool captures the viewport, so a tall scrolling page is useless. */
import { createRoot } from "react-dom/client";
import { CookieKitchenRail } from "./components/workspace/SproutSidebar";
import { CookieJarStage } from "./lib/blockly/stages/CookieJarStage";
import { COOKIE_LEVELS } from "./lib/blockly/stages/cookieSim";
import "./index.css";

const v = new URLSearchParams(location.search).get("v") ?? "rail";

function Nav() {
  return (
    <div style={{ display: "flex", gap: 8, padding: "8px 12px", font: "600 12px system-ui", flexWrap: "wrap" }}>
      {["rail", ...Object.keys(COOKIE_LEVELS)].map((k) => (
        <a key={k} href={`?v=${k}`}
          style={{ padding: "3px 10px", borderRadius: 6, textDecoration: "none",
            background: k === v ? "#7c5cff" : "#2a2530", color: "#fff" }}>{k}</a>
      ))}
    </div>
  );
}

function App() {
  return (
    <div>
      <Nav />
      {v === "rail" ? (
        <div style={{ display: "flex", gap: 14, padding: "0 12px", flexWrap: "wrap" }}>
          {[0, 1, 2, 3, 4].map((s) => (
            <div key={s} style={{ width: 300, height: 620, borderRadius: 10, overflow: "hidden" }}>
              <CookieKitchenRail solved={s} total={4} />
            </div>
          ))}
        </div>
      ) : (
        <div style={{ width: 1100, height: 640, margin: "0 12px", borderRadius: 10,
          overflow: "hidden", background: "#3a2a18" }}>
          <CookieJarStage config={COOKIE_LEVELS[v]} />
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
