/**
 * BEFORE / AFTER for the story caption band, on real lesson art.
 * Left column = the old opaque card (both copies, verbatim). Right = the shared
 * bounded gradient. Open /preview-caption.html
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { StoryCaption } from "@/components/concepts/StoryCaption";

const CASES = [
  { src: "/tiny/candy/grand-opening.jpg", cap: "🎉 It's the **Candy Festival** tonight!", say: undefined as string | undefined, note: "candy step 1 — caption only (20 of 24 lessons)" },
  { src: "/tiny/candy/grand-opening.jpg", cap: "🎉 It's the **Candy Festival** tonight!", say: "Tonight is the Berry Woods Candy Festival, and the whole forest is racing to Tiny's shop for a candy box! Tiny is the smallest mouse of all, but Tiny has a superpower, Tiny sees EVERY candy. Will you help Tiny fill every order before the festival begins?", note: "same art WITH narration — the codeLab case, and what the walkthrough wrongly showed" },
  { src: "/tiny/candy/poppy-order.jpg", cap: "🐼 **Poppy Panda** is SO hungry, she wants 13!", say: undefined, note: "subject low in frame" },
];

function bold(s: string) {
  return <>{s.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? <b key={i} style={{ color: "#ffd98a" }}>{p}</b> : p))}</>;
}

/** The OLD card, copied verbatim from ImageSlide before the change. */
function OldCard({ cap, say }: { cap: string; say?: string }) {
  return (
    <div className={`absolute left-1/2 -translate-x-1/2 bottom-3 px-4 py-2 rounded-xl backdrop-blur-md text-center ${say ? "w-[min(96%,620px)]" : "max-w-[98%]"}`} style={{ background: "rgba(8,8,18,0.66)", color: "white", boxShadow: "0 8px 22px rgba(0,0,0,0.5)" }}>
      <div className="text-[15px] sm:text-[16px] font-extrabold leading-tight" style={{ textWrap: "balance" }}>{bold(cap)}</div>
      {say && <p className="mt-1 text-[12.5px] font-medium leading-snug" style={{ color: "rgba(255,255,255,0.9)", display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{say}</p>}
    </div>
  );
}

function Board({ src, children, label }: { src: string; children: React.ReactNode; label: string }) {
  return (
    <div style={{ flex: "1 1 380px", minWidth: 320 }}>
      <div style={{ font: "800 11px ui-rounded,system-ui", letterSpacing: ".12em", textTransform: "uppercase", color: "#64748b", marginBottom: 6 }}>{label}</div>
      <div className="relative overflow-hidden" style={{ borderRadius: 14, aspectRatio: "16/9", boxShadow: "0 8px 24px rgba(15,23,42,.18)" }}>
        <img src={src} alt="" className="absolute inset-0 w-full h-full object-cover" />
        {children}
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: 26, fontFamily: "ui-rounded,system-ui", color: "#0f172a" }}>
      <h1 style={{ fontSize: 21, margin: "0 0 4px" }}>Story caption band — before / after</h1>
      <p style={{ color: "#64748b", fontSize: 14, margin: "0 0 24px", maxWidth: "68ch" }}>
        Left is the opaque card that shipped (two drifted copies of it: 0.66 in lesson beats, 0.72 in onboarding).
        Right is the shared bounded gradient. Same art, same text, same board size.
      </p>
      {CASES.map((c, i) => (
        <section key={i} style={{ marginBottom: 30 }}>
          <div style={{ font: "700 13px ui-rounded,system-ui", color: "#c2410c", marginBottom: 8 }}>{c.note}</div>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <Board src={c.src} label="before · opaque card"><OldCard cap={c.cap} say={c.say} /></Board>
            <Board src={c.src} label="after · bounded gradient"><StoryCaption caption={c.cap} say={c.say} renderCaption={bold} /></Board>
          </div>
        </section>
      ))}
      <section>
        <div style={{ font: "700 13px ui-rounded,system-ui", color: "#c2410c", marginBottom: 8 }}>escape hatch — captionPlacement: "top" for art whose subject sits low</div>
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
          <Board src={CASES[2].src} label='after · placement "bottom" (default)'><StoryCaption caption={CASES[2].cap} renderCaption={bold} /></Board>
          <Board src={CASES[2].src} label='after · placement "top"'><StoryCaption caption={CASES[2].cap} placement="top" renderCaption={bold} /></Board>
        </div>
      </section>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
