/** Dev-only harness for THE COOKIE JAR's visuals. Not part of the build.
 *  ?v=rail   → the right-rail jar at every fill state
 *  ?v=<lvl>  → one board level, at the real centre-board size
 *  Sectioned by query param so each view sits at the top of the page: the
 *  screenshot tool captures the viewport, so a tall scrolling page is useless. */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { CookieKitchenRail } from "./components/workspace/SproutSidebar";
import { CookieJarStage } from "./lib/blockly/stages/CookieJarStage";
import { COOKIE_LEVELS } from "./lib/blockly/stages/cookieSim";
import { COOKIE_DIAGRAMS } from "./components/concepts/CookieDiagrams";
import { COOKIE_INTERACTIONS } from "./components/concepts/CookieInteractions";
import "./index.css";

const v = new URLSearchParams(location.search).get("v") ?? "rail";

function Nav() {
  return (
    <div style={{ display: "flex", gap: 8, padding: "8px 12px", font: "600 12px system-ui", flexWrap: "wrap" }}>
      {["rail", "feed", "teach", "try", ...Object.keys(COOKIE_LEVELS)].map((k) => (
        <a key={k} href={`?v=${k}`}
          style={{ padding: "3px 10px", borderRadius: 6, textDecoration: "none",
            background: k === v ? "#7c5cff" : "#2a2530", color: "#fff" }}>{k}</a>
      ))}
    </div>
  );
}

/** Drives a real feed: cookies jump 0 -> 5 -> 25 -> 55 -> 85 on a timer, so the
 *  FEEDING reaction (Munch's video, the crumbs, the tick) can be watched. */
function FeedDemo() {
  const steps = [0, 5, 25, 55, 85];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % steps.length), 4200);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={{ padding: "0 12px" }}>
      <button onClick={() => setI((n) => (n + 1) % steps.length)}
        style={{ font: "700 13px system-ui", padding: "6px 14px", marginBottom: 10,
          borderRadius: 8, border: "none", background: "#7c5cff", color: "#fff", cursor: "pointer" }}>
        feed now (auto every 4.2s) — cookies {steps[i]}
      </button>
      <div style={{ width: 345, height: 660, borderRadius: 10, overflow: "hidden" }}>
        <CookieKitchenRail cookies={steps[i]} cookiesTotal={85} orders={i} ordersTotal={4} />
      </div>
    </div>
  );
}

function App() {
  return (
    <div>
      <Nav />
      {v === "try" ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, padding: "0 12px" }}>
          {Object.entries(COOKIE_INTERACTIONS).map(([k, P]) => (
            <div key={k}>
              <div style={{ font: "700 12px system-ui", marginBottom: 4, opacity: .75 }}>{k}</div>
              <div style={{ height: 300, background: "#fff", borderRadius: 10, padding: 10 }}>
                <P onDone={() => {}} projectId="cookie-jar" />
              </div>
            </div>
          ))}
        </div>
      ) : v === "teach" ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, padding: "0 12px" }}>
          {Object.entries(COOKIE_DIAGRAMS).map(([k, D]) => (
            <div key={k}>
              <div style={{ font: "700 12px system-ui", marginBottom: 4, opacity: .75 }}>{k}</div>
              <div style={{ height: 260, background: "#fff", borderRadius: 10, padding: 8 }}><D /></div>
            </div>
          ))}
        </div>
      ) : v === "feed" ? <FeedDemo /> : v === "rail" ? (
        <div style={{ display: "flex", gap: 14, padding: "0 12px", flexWrap: "wrap" }}>
          {[0, 5, 25, 55, 85].map((c, i) => (
            <div key={c} style={{ width: 300, height: 620, borderRadius: 10, overflow: "hidden" }}>
              <CookieKitchenRail cookies={c} cookiesTotal={85} orders={i} ordersTotal={4} />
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
