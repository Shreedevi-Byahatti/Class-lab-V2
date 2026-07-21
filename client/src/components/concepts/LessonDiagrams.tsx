/* ── LessonDiagrams — coded, emoji-free teaching visuals for explainer slides.
 *  A slide opts in via `explainer.diagram: "<key>"` (schema-enumed); the card
 *  then renders the keyed component in place of the ✓ checklist. Visuals are
 *  drawn in code (SVG + the lesson's real sprite sheets) so they stay crisp at
 *  any size: each diagram is a FIXED design-space canvas sized to fit the
 *  4:3 fitbox floor (~512px of content width) and the whole card scales
 *  uniformly via the deck's contentScale — nothing inside ever rewraps or
 *  breaks. Add a diagram = add a component + registry line + schema enum. */
import type { ComponentType } from "react";
import { FootballSprite, KEEPER_POSE } from "@/lib/blockly/stages/footballScene";

const INK = "#2b3350";
const OPEN_GREEN = "#2b8a3e";
const COVER_RED = "#be2032";
const BLOCK_PURPLE = "#8839ef";

/** Step 3 (past-the-keeper): the AIM box holds a CHOICE. Kova covers the
 *  centre lane; "set aim to left" drops 'left' into the box and the kick
 *  follows the box to the open side. One picture = the whole puzzle. */
function AimChoiceDiagram() {
  return (
    <div aria-hidden className="relative shrink-0" style={{ width: 500, height: 232 }}>
      <svg viewBox="0 0 500 232" width="100%" height="100%" className="absolute inset-0">
        {/* lane tints inside the goal mouth: sides open, centre covered */}
        <rect x="84" y="24" width="106" height="122" fill="rgba(43,138,62,0.08)" />
        <rect x="194" y="24" width="112" height="122" fill="rgba(190,32,50,0.10)" />
        <rect x="310" y="24" width="106" height="122" fill="rgba(43,138,62,0.08)" />
        {/* net */}
        {Array.from({ length: 14 }, (_, i) => (
          <line key={`v${i}`} x1={84 + i * 24} y1="24" x2={84 + i * 24} y2="146" stroke="#ccd6ea" strokeWidth="1" opacity="0.85" />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <line key={`h${i}`} x1="84" y1={26 + i * 24} x2="416" y2={26 + i * 24} stroke="#ccd6ea" strokeWidth="1" opacity="0.85" />
        ))}
        {/* lane dividers */}
        <line x1="192" y1="26" x2="192" y2="146" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 5" />
        <line x1="308" y1="26" x2="308" y2="146" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 5" />
        {/* goal frame */}
        <rect x="78" y="18" width="344" height="6" rx="3" fill="#ffffff" stroke={INK} strokeWidth="1.5" />
        <rect x="78" y="18" width="6" height="134" rx="3" fill="#ffffff" stroke={INK} strokeWidth="1.5" />
        <rect x="416" y="18" width="6" height="134" rx="3" fill="#ffffff" stroke={INK} strokeWidth="1.5" />
        {/* goal line + grass strip */}
        <rect x="60" y="148" width="380" height="14" rx="7" fill="#dff0d8" />
        <line x1="66" y1="148" x2="434" y2="148" stroke="#b8d4ab" strokeWidth="2" />
        {/* lane words — no "centre": the aim box + tile occupy that slot, and
            the middle lane is already labelled by the covered pill + KOVA tag */}
        <text x="135" y="180" textAnchor="middle" fontSize="13" fontWeight="800" fill="#475069">left</text>
        <text x="365" y="180" textAnchor="middle" fontSize="13" fontWeight="800" fill="#475069">right</text>

        {/* the SET block feeding the box */}
        <rect x="18" y="196" width="138" height="30" rx="9" fill={BLOCK_PURPLE} />
        <text x="87" y="216" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#ffffff">set aim to left</text>
        <line x1="160" y1="211" x2="192" y2="211" stroke="#64748b" strokeWidth="2.5" />
        <polygon points="200,211 190,206 190,216" fill="#64748b" />

        {/* the AIM box — open flaps, name plate, the choice tile dropping in */}
        <polygon points="212,196 220,176 248,176 250,196" fill="#d9a066" stroke="#8a5a2b" strokeWidth="1.5" />
        <polygon points="250,196 252,176 280,176 288,196" fill="#d9a066" stroke="#8a5a2b" strokeWidth="1.5" />
        <rect x="208" y="196" width="84" height="30" rx="6" fill="#e9c69b" stroke="#8a5a2b" strokeWidth="2" />
        <rect x="222" y="203" width="56" height="17" rx="4" fill="#ffffff" stroke="#8a5a2b" strokeWidth="1.2" />
        <text x="250" y="216" textAnchor="middle" fontSize="12" fontWeight="800" fill={INK}>aim</text>
        <rect x="232" y="166" width="36" height="21" rx="5" fill="#ffffff" stroke={INK} strokeWidth="1.6" />
        <text x="250" y="181" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={INK}>left</text>

        {/* the kick follows the box: dashed path from the box to the OPEN side */}
        <path d="M 232 170 C 205 140, 180 122, 150 102" fill="none" stroke={OPEN_GREEN} strokeWidth="2.5" strokeDasharray="5 4" />
        <polygon points="146,96 158,100 150,110" fill={OPEN_GREEN} />
        {/* ball in the open-left net */}
        <circle cx="134" cy="88" r="10" fill="#ffffff" stroke={INK} strokeWidth="1.8" />
        <circle cx="134" cy="86" r="2.6" fill={INK} />
        <circle cx="129" cy="92" r="2" fill={INK} />
        <circle cx="139" cy="92" r="2" fill={INK} />
      </svg>

      {/* the real Kova sprite, planted in the centre lane (art continuity with
          the stage the child plays two clicks later) */}
      <div className="absolute" style={{ left: 210, top: 48, zIndex: 10 }}>
        <FootballSprite sheet="keeper" pose={KEEPER_POSE.centre} height={100} />
      </div>
      <div
        className="absolute rounded-full font-extrabold text-white"
        style={{ left: 250, top: 142, transform: "translateX(-50%)", zIndex: 20, background: "rgba(30,36,60,0.85)", fontSize: 9.5, padding: "1.5px 8px", letterSpacing: "0.05em" }}
      >
        KOVA
      </div>

      {/* lane verdict pills */}
      <div className="absolute rounded-full font-extrabold text-white" style={{ left: 135, top: 28, transform: "translateX(-50%)", zIndex: 20, background: OPEN_GREEN, fontSize: 10, padding: "2px 9px" }}>
        open
      </div>
      <div className="absolute rounded-full font-extrabold text-white" style={{ left: 250, top: 28, transform: "translateX(-50%)", zIndex: 20, background: COVER_RED, fontSize: 10, padding: "2px 9px" }}>
        covered
      </div>
      <div className="absolute rounded-full font-extrabold text-white" style={{ left: 365, top: 28, transform: "translateX(-50%)", zIndex: 20, background: OPEN_GREEN, fontSize: 10, padding: "2px 9px" }}>
        open
      </div>
    </div>
  );
}

/** Registry: explainer.diagram key → component. Keys are enumerated in the
 *  lesson schema so a typo fails `validate:lessons`, not a live classroom. */
export const LESSON_DIAGRAMS: Record<string, ComponentType> = {
  "aim-choice": AimChoiceDiagram,
};
