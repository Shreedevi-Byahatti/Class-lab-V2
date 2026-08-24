/**
 * VISUAL CHECK harness for the candy figures changed in the review pass —
 * the make-a-ten ten-frame (loose candies beside a full frame), the bond
 * staircase caption, the hand bond's PART: labels, and the LearnBoard goals.
 * Real components, no auth/DB. Open /preview-candy-figs.html
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { QuestionFigure } from "@/components/concepts/ConceptBeats";
import { LearnBoard } from "@/components/concepts/LearnBoard";

/* eslint-disable @typescript-eslint/no-explicit-any */
function Case({ title, note, figure }: { title: string; note: string; figure: any }) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: "14px 16px", boxShadow: "0 6px 18px rgba(0,0,0,.14)" }}>
      <div style={{ font: "800 13px ui-rounded,system-ui", color: "#2b3350" }}>{title}</div>
      <div style={{ font: "600 11.5px ui-rounded,system-ui", color: "#7a8296", margin: "2px 0 12px" }}>{note}</div>
      <div style={{ display: "grid", placeItems: "center", minHeight: 120 }}>
        <QuestionFigure figure={figure} />
      </div>
    </div>
  );
}

/** Layout self-check. I claimed a figure "reads cleanly" from a downscaled
 *  screenshot and shipped a label clipping a tile by 6px. Eyeballing a scaled
 *  image does not catch a few px, so the harness measures it: every text box
 *  against every tile (a tile's own centred numeral excepted), and everything
 *  against the frame bounds. Red banner = do not ship. */
function LayoutCheck() {
  const [bad, setBad] = useState<string[] | null>(null);
  useEffect(() => {
    const id = setTimeout(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const issues: string[] = [];
      document.querySelectorAll("svg[viewBox]").forEach((svg) => {
        const sb = box(svg);
        if (!sb.width) return;
        const tiles = [...svg.querySelectorAll("rect")].filter((r) => r.getAttribute("rx") === "7");
        [...svg.querySelectorAll("text")].forEach((t) => {
          const tb = box(t);
          const cx = (tb.left + tb.right) / 2, cy = (tb.top + tb.bottom) / 2;
          tiles.forEach((q) => {
            const qb = box(q);
            const ox = Math.min(tb.right, qb.right) - Math.max(tb.left, qb.left);
            const oy = Math.min(tb.bottom, qb.bottom) - Math.max(tb.top, qb.top);
            const own = cx >= qb.left && cx <= qb.right && cy >= qb.top && cy <= qb.bottom;
            if (ox > 0 && oy > 0 && !own) issues.push(`"${t.textContent}" overlaps a tile by ${Math.round(ox)}px`);
          });
          const dy = Math.max(0, sb.top - tb.top, tb.bottom - sb.bottom);
          const dx = Math.max(0, sb.left - tb.left, tb.right - sb.right);
          if (dx > 1 || dy > 1) issues.push(`"${t.textContent}" spills outside the frame (${Math.round(dx)}x${Math.round(dy)}px)`);
        });
      });
      setBad([...new Set(issues)]);
    }, 700);
    return () => clearTimeout(id);
  }, []);
  if (bad === null) return <div style={{ font: "700 12px ui-rounded,system-ui", color: "#64748b", margin: "0 0 16px" }}>measuring layout…</div>;
  const ok = bad.length === 0;
  return (
    <div style={{ margin: "0 0 20px", padding: "10px 14px", borderRadius: 10, border: `1.5px solid ${ok ? "#86c9a4" : "#e07a6f"}`, background: ok ? "#eef8f2" : "#fdeeec", color: ok ? "#1b6a4e" : "#a33226", font: "800 13px ui-rounded,system-ui" }}>
      {ok ? "✓ layout check: no text overlaps a tile, nothing spills the frame" : `✗ layout check: ${bad.length} problem(s)`}
      {ok ? null : <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontWeight: 600 }}>{bad.map((b, i) => <li key={i}>{b}</li>)}</ul>}
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 26, background: "#eef1f6", minHeight: "100vh", fontFamily: "ui-rounded,system-ui" }}>
      <h1 style={{ fontSize: 19, color: "#2b3350", margin: "0 0 4px" }}>Candy review pass — changed figures</h1>
      <p style={{ fontSize: 13, color: "#7a8296", margin: "0 0 20px" }}>
        Every one of these was a reviewer finding. Each caption says what to look for.
      </p>

      <LayoutCheck />
      <h2 style={{ fontSize: 14, color: "#41506a" }}>1 · ten-frame with loose candies (new <code>extra</code> / <code>extraFilled</code>)</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(330px,1fr))", gap: 16, margin: "10px 0 26px" }}>
        <Case title="t6b1 — MAKE A TEN (was a flat 8+5 bond)" note="8 pink fill, 2 blue complete the ten, 3 loose = 13. The strategy is now VISIBLE." figure={{ kind: "tenFrame", frame: 10, a: 8, b: 2, extra: 3, extraFilled: 3 }} />
        <Case title="t6b2 — 'a full ten, how many MORE make 13?'" note="3 EMPTY dashed slots outside the frame — the 3 has somewhere to live, unfilled." figure={{ kind: "tenFrame", frame: 10, a: 10, extra: 3, extraFilled: 0 }} />
        <Case title="t8b3 — 'a full ten and 2 more. What number?'" note="the 2 the stem talks about are now drawn, filled." figure={{ kind: "tenFrame", frame: 10, a: 10, extra: 2, extraFilled: 2 }} />
        <Case title="t8b4 — 5 birds + 2 more (had NO figure at all)" note="5 pink + 2 blue in a 7-frame." figure={{ kind: "tenFrame", frame: 7, a: 5, b: 2 }} />
        <Case title="regression — plain ten-frame, no extra" note="t4b2 / t5b2 must look exactly as before." figure={{ kind: "tenFrame", frame: 10, a: 6 }} />
        <Case title="regression — 5-frame" note="small frame unchanged." figure={{ kind: "tenFrame", frame: 5, a: 2, b: 3 }} />
      </div>

      <h2 style={{ fontSize: 14, color: "#41506a" }}>2 · bond staircase — two-line caption (3 screens)</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(430px,1fr))", gap: 16, margin: "10px 0 26px" }}>
        <Case title="whole = 5" note="names part + part = whole, and says a swapped pair is the SAME pair. Both lines must fit." figure={{ kind: "bondStaircase", whole: 5, filled: 3 }} />
        <Case title="whole = 10 (tallest — worst case for fit)" note="6 rungs + 2 caption lines must not clip." figure={{ kind: "bondStaircase", whole: 10, filled: 6 }} />
      </div>

      <h2 style={{ fontSize: 14, color: "#41506a" }}>3 · hand bond — PART: labels</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(430px,1fr))", gap: 16, margin: "10px 0 26px" }}>
        <Case title="t1b0 — was 'PART 2' / 'PART 3'" note="now PART: 2 / PART: 3 — reads as a quantity, not an ordinal." figure={{ kind: "handBond", whole: 5, a: 2, b: 3 }} />
      </div>

      <h2 style={{ fontSize: 14, color: "#41506a" }}>4 · LearnBoard — goals now carry the mathematics</h2>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", margin: "10px 0" }}>
        {[[820, "wide panel"], [560, "narrow panel — 3 tiles must still fit"]].map(([w, label]) => (
          <div key={label as string}>
            <div style={{ font: "700 12px ui-rounded,system-ui", color: "#5b4a3a", marginBottom: 6 }}>objective · {label}</div>
            <div style={{ width: w as number, height: 320, background: "#F8FAFC", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
              <LearnBoard variant="objective" />
            </div>
          </div>
        ))}
        <div>
          <div style={{ font: "700 12px ui-rounded,system-ui", color: "#5b4a3a", marginBottom: 6 }}>recap · wide</div>
          <div style={{ width: 820, height: 320, background: "#F8FAFC", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
            <LearnBoard variant="recap" />
          </div>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
