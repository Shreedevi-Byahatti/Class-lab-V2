/** Standalone LOCAL preview of the new PlaceChart place-value teaching art.
 *  Open /preview-placechart.html. No auth/DB. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { PlaceChart } from "@/components/concepts/PlaceChart";

function Slide({ title, w, ...p }: { title: string; w: number; hundreds?: number; tens?: number; ones?: number; worth?: boolean }) {
  return (
    <div>
      <div style={{ font: "800 13px ui-rounded,system-ui", color: "#5b4a3a", marginBottom: 6 }}>{title}</div>
      <div style={{ width: w, height: 320, background: "#F8FAFC", backgroundImage: "linear-gradient(to right, rgba(100,116,139,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.08) 1px, transparent 1px)", backgroundSize: "26px 26px", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
        <PlaceChart {...p} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ display: "flex", flexDirection: "column", gap: 22, alignItems: "center", padding: 32, fontFamily: "ui-rounded,system-ui", background: "#e6e8ef", minHeight: "100vh" }}>
    <Slide title="FOUNDATION — what each place is worth" w={720} worth />
    <Slide title="NUMBER — 14 (floors + rooms)" w={560} tens={1} ones={4} />
    <Slide title="NUMBER — 340 (all three places)" w={720} hundreds={3} tens={4} ones={0} />
  </div>,
);
