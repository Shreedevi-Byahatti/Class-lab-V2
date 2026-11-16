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

/** The rail's picture-AI corner: the classroom from the story pictures. A warm wall with window light, the TV
 *  standing at its foot on a birch table, the TV's label above it, and on the table its line and its one button.
 *  Shared by every board whose TV lives in the rail (RailTv, RailAiBox).
 *  The wall and the table are two real blocks that share the rail's height, so nothing runs past the rail and the
 *  room can never be scrolled (a table drawn far past the bottom once let a focus change scroll the TV's label off
 *  the top on staging). While the board has no button to show (the child is answering on the board), the table
 *  shrinks and the TV grows into the room it leaves; the wall's own height caps the TV, so it always fits. */
export function RailScene({ tv, label = "Picture AI", caption, cta }: { tv: ReactNode; label?: string; caption?: ReactNode; cta?: ReactNode }) {
  const roomy = !cta;
  return (
    <div data-rail-tv="" data-rail-tv-roomy={roomy ? "" : undefined} className="relative w-full h-full flex flex-col overflow-hidden">
      <style>{`
        @keyframes railtv-scan { 0% { transform: translateY(-120%); } 100% { transform: translateY(420%); } }
        @keyframes railtv-pop { 0% { transform: scale(.6); opacity: 0; } 70% { transform: scale(1.08); opacity: 1; } 100% { transform: scale(1); } }
        @keyframes railtv-dots { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
      `}</style>
      {/* the wall: the label, then the TV standing at its foot (a size container, so the TV can be capped by its height) */}
      <div className="relative flex flex-col items-center justify-end min-h-0" style={{ flex: "1 1 0", gap: 12, padding: "16px 16px 0", containerType: "size",
        background: "radial-gradient(120% 80% at 12% 0%, rgba(255,222,160,0.55) 0%, rgba(255,222,160,0) 60%), linear-gradient(180deg, #FBF5EA 0%, #F3E9DA 100%)" }}>
        <span className="rounded-full font-extrabold shrink-0" style={{ padding: "4px 12px", fontSize: 12, letterSpacing: "0.04em", textTransform: "uppercase", color: "#5B21B6", background: "#EDE9FE" }}>{label}</span>
        {/* 200/170 is the TV's own shape: its width may not ask for more height than the wall has under the label */}
        <div data-testid="tv" className="relative shrink-0" style={{ width: roomy ? "min(330px, 94cqw, (100cqh - 58px) * 1.176)" : "min(260px, 88cqw, (100cqh - 58px) * 1.176)", marginBottom: -4, transition: "width 260ms ease" }}>{tv}</div>
      </div>
      {/* the table, with the TV's shadow where it stands, its line and its button */}
      <div className="relative flex flex-col items-center shrink-0" style={{ minHeight: roomy ? "22%" : "34%", gap: 14, padding: "16px 16px 22px", transition: "min-height 260ms ease",
        background: "repeating-linear-gradient(178deg, rgba(150,105,55,0.07) 0 2px, rgba(150,105,55,0) 2px 11px), linear-gradient(180deg, #F7E6C6 0, #F7E6C6 3px, #E8CC9C 3px, #DDBD88 40%, #D2AF79 100%)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.6)" }}>
        <div aria-hidden className="absolute" style={{ top: -5, left: "50%", transform: "translateX(-50%)", width: roomy ? "min(300px, 84%)" : "min(236px, 78%)", height: 14, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(92,64,28,0.32), rgba(92,64,28,0))", transition: "width 260ms ease" }} />
        {caption ? <span className="relative font-bold text-center" style={{ fontSize: 15, color: "#475569", maxWidth: 260 }}>{caption}</span> : null}
        {cta}
      </div>
    </div>
  );
}

/** The rail's one button (Ask, Test, Teach…): the lesson's pink-to-yellow call to action, greyed when it can't act. */
/** The board's one button in the rail, with two clear states (Suneet 2026-11-15, "proper states"): ready = the
 *  bright primary (the one call on screen while the board is unfinished); not yet = flat and dashed, muted text,
 *  so it never reads as a second pressable button beside the step's Next. */
export function RailCta({ label, can, onClick, testId = "tv-ask" }: { label: ReactNode; can: boolean; onClick: () => void; testId?: string }) {
  return (
    <button type="button" data-testid={testId} data-cta-state={can ? "ready" : "waiting"} disabled={!can} aria-disabled={!can} onClick={can ? onClick : undefined}
      className={`rounded-full font-extrabold${can ? " press-bounce" : ""}`}
      style={{ minHeight: 52, minWidth: 160, padding: "0 32px", fontSize: 18,
        color: can ? "#11111b" : "#6f6a86",
        border: can ? "none" : "2px dashed #b9add6",
        background: can ? "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))" : "rgba(255,255,255,0.6)",
        boxShadow: can ? "0 6px 18px rgba(255,45,135,0.30)" : "none", cursor: can ? "pointer" : "default" }}>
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
