/**
 * The picture AI as the rail's whole scene (Suneet 2026-11-13, "What does a wrong name do?": "tv in rail only
 * for this activity … rail should be amazing … just the tv and the cta below the tv"). The lesson's own wooden
 * TV (AiBox, the same as on its slides), standing in a calm corner; its screen waits (?), looks (a scan line
 * and …), then shows its answer. The one button under it asks it. Nothing else lives here: the child picks
 * and places on the board; the TV only answers.
 */
import { AiBox } from "./DoodleM8L2Diagrams";

export type TvScreen = { kind: "idle" } | { kind: "looking" } | { kind: "says"; word: string };

export function RailTv({ screen, canAsk, onAsk, askLabel = "Ask" }: { screen: TvScreen; canAsk: boolean; onAsk: () => void; askLabel?: string }) {
  return (
    <div data-rail-tv="" className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden" style={{ gap: 22, padding: "24px 16px", background: "linear-gradient(180deg, #F5F2FF 0%, #F5F2FF 68%, #EDE6D8 68%, #EDE6D8 100%)" }}>
      <style>{`
        @keyframes railtv-scan { 0% { transform: translateY(-120%); } 100% { transform: translateY(420%); } }
        @keyframes railtv-pop { 0% { transform: scale(.6); opacity: 0; } 70% { transform: scale(1.08); opacity: 1; } 100% { transform: scale(1); } }
        @keyframes railtv-dots { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
      `}</style>
      <span className="rounded-full font-extrabold" style={{ padding: "4px 12px", fontSize: 12, letterSpacing: "0.04em", color: "#5B21B6", background: "#EDE9FE" }}>PICTURE AI</span>
      <div className="relative flex flex-col items-center" style={{ width: "min(260px, 88%)" }}>
        {/* the antennas: the TV the children met on the slides, standing in the room */}
        <svg aria-hidden viewBox="0 0 120 34" style={{ width: "46%", marginBottom: -4 }}>
          <line x1="44" y1="34" x2="20" y2="6" stroke="#A98A5E" strokeWidth="4" strokeLinecap="round" />
          <line x1="76" y1="34" x2="100" y2="6" stroke="#A98A5E" strokeWidth="4" strokeLinecap="round" />
          <circle cx="20" cy="6" r="5" fill="#D9A93A" /><circle cx="100" cy="6" r="5" fill="#D9A93A" />
        </svg>
        <div data-testid="tv" className="w-full">
          <AiBox width="100%" lit={screen.kind === "says"} screen={<TvFace screen={screen} />} />
        </div>
        {/* its little wooden stand, and its shadow on the floor */}
        <svg aria-hidden viewBox="0 0 200 40" style={{ width: "78%", marginTop: -2 }}>
          <rect x="28" y="0" width="144" height="10" rx="4" fill="#C9A06A" />
          <rect x="44" y="10" width="12" height="24" rx="3" fill="#A98A5E" /><rect x="144" y="10" width="12" height="24" rx="3" fill="#A98A5E" />
          <ellipse cx="100" cy="37" rx="78" ry="3" fill="#D8CDB8" />
        </svg>
      </div>
      <button type="button" data-testid="tv-ask" disabled={!canAsk} onClick={canAsk ? onAsk : undefined}
        className="rounded-full font-extrabold press-bounce"
        style={{ minHeight: 52, minWidth: 160, padding: "0 32px", fontSize: 18, color: "#11111b", border: "none",
          background: canAsk ? "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))" : "#E5E1EE",
          boxShadow: canAsk ? "0 6px 18px rgba(255,45,135,0.30)" : "none", opacity: canAsk ? 1 : 0.6, cursor: canAsk ? "pointer" : "default" }}>
        {askLabel}
      </button>
    </div>
  );
}

/** What is on the TV's screen. */
function TvFace({ screen }: { screen: TvScreen }) {
  if (screen.kind === "looking") {
    return (
      <span data-testid="tv-screen" data-tv="looking" className="relative w-full h-full grid place-items-center overflow-hidden">
        <span aria-hidden className="absolute left-0 right-0" style={{ top: 0, height: "22%", background: "linear-gradient(180deg, transparent, rgba(124,58,237,0.22), transparent)", animation: "railtv-scan 1.1s linear infinite" }} />
        <span className="font-extrabold" style={{ fontSize: 30, color: "#7C3AED", letterSpacing: 6, animation: "railtv-dots 0.9s ease-in-out infinite" }}>…</span>
      </span>
    );
  }
  if (screen.kind === "says") {
    return (
      <span data-testid="tv-screen" data-tv="says" className="flex flex-col items-center" style={{ animation: "railtv-pop 380ms ease-out" }}>
        <span className="font-bold" style={{ fontSize: 14, color: "#64748b" }}>It says</span>
        {/* a sentence ("I don't know yet") steps down so it stays inside the screen; a name stays big */}
        <strong data-testid="tv-says" style={{ fontSize: screen.word.length > 10 ? 21 : 30, lineHeight: 1.15, color: "#1e293b", textAlign: "center", textWrap: "balance", padding: "0 10px" }}>{screen.word}</strong>
      </span>
    );
  }
  return <span data-testid="tv-screen" data-tv="idle" className="font-extrabold" style={{ fontSize: 36, color: "#B9A8E0" }}>?</span>;
}
