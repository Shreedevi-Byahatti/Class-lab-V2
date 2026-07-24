/**
 * Standalone LOCAL preview of the pizza ambient scene for the two bug fixes:
 *   Bug 1 — story party (the-big-order) must stand INSIDE the pizzeria, not on
 *           the pavement outside (wide/exterior view).
 *   Bug 2 — the served pizza handed to the party on a win must be SIDE-VIEW
 *           (edge-on), not a top-down face-up disc.
 * No auth/DB. open /preview-pizzafix.html
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { PizzaStage } from "@/lib/blockly/stages/PizzaStage";

/* eslint-disable @typescript-eslint/no-explicit-any */
function Scene({ title, config }: { title: string; config: any }) {
  const ref = useRef(null);
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#b6bcc6", margin: "0 0 6px", maxWidth: 420 }}>{title}</div>
      <div style={{ width: 420, height: 560, borderRadius: 14, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.4)" }}>
        <PizzaStage ref={ref} config={config} />
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 20 }}>
      <h1 style={{ fontSize: 17 }}>Pizza ambient scene — bug fixes</h1>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <Scene
          title="Bug 1 · the-big-order (party) — now the INTERIOR view, birthday kids inside at the counter"
          config={{ scene: "ambient", railFocus: "order", railTime: "day", railReaction: "idle", railCast: "party", railCustomer: "cust-birthday" }}
        />
        <Scene
          title="Bug 2 · a WON order (cheer) — the served pizza should be SIDE-VIEW"
          config={{ scene: "ambient", railFocus: "order", railTime: "day", railReaction: "cheer", railCast: "order", railCustomer: "cust-family" }}
        />
        <Scene
          title="Both · party + cheer (WIDE) — inside the arch AND side-view pizza"
          config={{ scene: "ambient", railFocus: "wide", railTime: "day", railReaction: "cheer", railCast: "party", railCustomer: "cust-birthday" }}
        />
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
