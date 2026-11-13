/**
 * The picture AI as the rail's whole scene (Suneet 2026-11-13, "What does a wrong name do?": "tv in rail only
 * for this activity … rail should be amazing … just the tv and the cta below the tv"). The lesson's own wooden
 * TV (AiBox, the same as on its slides), standing in a calm corner; its screen waits (?), looks (a scan line
 * and …), then shows its answer. The one button under it asks it. Nothing else lives here: the child picks
 * and places on the board; the TV only answers.
 */
import { createPortal } from "react-dom";
import type { ComponentProps, ReactNode } from "react";
import { AiBox } from "./DoodleM8L2Diagrams";
import { useRailClaim } from "@/lib/railLive";

export type TvScreen = { kind: "idle" } | { kind: "looking" } | { kind: "says"; word: string };

/** The rail's picture-AI corner: a calm wall, the TV on its stand, its label, a line under it, and its one button.
 *  Shared by every board whose TV lives in the rail (RailTv, RailAiBox). */
export function RailScene({ tv, label = "Picture AI", caption, cta }: { tv: ReactNode; label?: string; caption?: ReactNode; cta?: ReactNode }) {
  return (
    <div data-rail-tv="" className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden" style={{ gap: 22, padding: "24px 16px", background: "linear-gradient(180deg, #F5F2FF 0%, #F5F2FF 68%, #EDE6D8 68%, #EDE6D8 100%)" }}>
      <style>{`
        @keyframes railtv-scan { 0% { transform: translateY(-120%); } 100% { transform: translateY(420%); } }
        @keyframes railtv-pop { 0% { transform: scale(.6); opacity: 0; } 70% { transform: scale(1.08); opacity: 1; } 100% { transform: scale(1); } }
        @keyframes railtv-dots { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
      `}</style>
      <span className="rounded-full font-extrabold" style={{ padding: "4px 12px", fontSize: 12, letterSpacing: "0.04em", textTransform: "uppercase", color: "#5B21B6", background: "#EDE9FE" }}>{label}</span>
      <div className="relative flex flex-col items-center" style={{ width: "min(260px, 88%)" }}>
        {/* the antennas: the TV the children met on the slides, standing in the room */}
        <svg aria-hidden viewBox="0 0 120 34" style={{ width: "46%", marginBottom: -4 }}>
          <line x1="44" y1="34" x2="20" y2="6" stroke="#A98A5E" strokeWidth="4" strokeLinecap="round" />
          <line x1="76" y1="34" x2="100" y2="6" stroke="#A98A5E" strokeWidth="4" strokeLinecap="round" />
          <circle cx="20" cy="6" r="5" fill="#D9A93A" /><circle cx="100" cy="6" r="5" fill="#D9A93A" />
        </svg>
        <div data-testid="tv" className="w-full">{tv}</div>
        {/* its little wooden stand, and its shadow on the floor */}
        <svg aria-hidden viewBox="0 0 200 40" style={{ width: "78%", marginTop: -2 }}>
          <rect x="28" y="0" width="144" height="10" rx="4" fill="#C9A06A" />
          <rect x="44" y="10" width="12" height="24" rx="3" fill="#A98A5E" /><rect x="144" y="10" width="12" height="24" rx="3" fill="#A98A5E" />
          <ellipse cx="100" cy="37" rx="78" ry="3" fill="#D8CDB8" />
        </svg>
      </div>
      {caption ? <span className="font-bold text-center" style={{ fontSize: 15, color: "#475569", maxWidth: 260, marginTop: -8 }}>{caption}</span> : null}
      {cta}
    </div>
  );
}

/** The rail's one button (Ask, Test, Teach…): the lesson's pink-to-yellow call to action, greyed when it can't act. */
export function RailCta({ label, can, onClick, testId = "tv-ask" }: { label: ReactNode; can: boolean; onClick: () => void; testId?: string }) {
  return (
    <button type="button" data-testid={testId} disabled={!can} onClick={can ? onClick : undefined}
      className="rounded-full font-extrabold press-bounce"
      style={{ minHeight: 52, minWidth: 160, padding: "0 32px", fontSize: 18, color: "#11111b", border: "none",
        background: can ? "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))" : "#E5E1EE",
        boxShadow: can ? "0 6px 18px rgba(255,45,135,0.30)" : "none", opacity: can ? 1 : 0.6, cursor: can ? "pointer" : "default" }}>
      {label}
    </button>
  );
}

export function RailTv({ screen, canAsk, onAsk, askLabel = "Ask" }: { screen: TvScreen; canAsk: boolean; onAsk: () => void; askLabel?: string }) {
  return <RailScene tv={<AiBox width="100%" lit={screen.kind === "says"} screen={<TvFace screen={screen} />} />} cta={<RailCta label={askLabel} can={canAsk} onClick={onAsk} />} />;
}

/** A board's own picture AI (AiBox, with its own screen), moved into the rail while the board is on screen
 *  (Suneet 2026-11-14: "batch the TV to rail"). Same props as AiBox; its tag becomes the rail label
 *  ("Practice picture AI"); `caption` sits under the TV; `cta` is the board's one button that makes it act.
 *  With no rail on screen (a narrow layout) it is the plain AiBox, in place. */
export function RailAiBox({ caption, cta, ...box }: ComponentProps<typeof AiBox> & { caption?: ReactNode; cta?: ReactNode }) {
  const rail = useRailClaim();
  if (!rail) return <span className="inline-flex flex-col items-center" style={{ gap: 10 }}><AiBox {...box} />{caption ? <span className="font-bold text-center" style={{ fontSize: 14, color: "#475569" }}>{caption}</span> : null}{cta}</span>;
  const label = box.tag ? `${box.tag} picture AI` : "Picture AI";
  // the screen's answer reads the board's question size (--play-q); on the big rail TV it steps up to fit it
  const tv = <div style={{ width: "100%", ["--play-q" as string]: "28px" }}><AiBox {...box} tag={undefined} width="100%" /></div>;
  return createPortal(<RailScene label={label} caption={caption} cta={cta} tv={tv} />, rail);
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
