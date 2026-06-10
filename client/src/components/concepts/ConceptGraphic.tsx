/**
 * ConceptGraphic — a small, lively "Concept Stage" panel for a LabConcepts
 * slide. Placed centered AFTER the body text. Vertical layout:
 *
 *   ┌────────────────────────────────────────────┐
 *   │   ┌──────────┐                              │
 *   │   │  TRIGGER │   (animated; e.g. ▶ pulse)   │
 *   │   └──────────┘                              │
 *   │        |                                    │
 *   │        v   (signal-flow pulse)              │
 *   │   ┌──────────────────────────┐              │
 *   │   │ icon  RESULT             │              │
 *   │   │       Robo Wakes Up!     │              │
 *   │   └──────────────────────────┘              │
 *   │   ── ── chips · chips · chips ── ──         │
 *   └────────────────────────────────────────────┘
 *
 * Slate-50 background, grid pattern, rounded with shadow-inner. Pure inline
 * SVG + emoji + CSS keyframes — no asset files, no new deps. Add a new
 * illustration by adding a case to ART.
 */

export function ConceptGraphic({ id, className = "" }: { id?: string; className?: string }) {
  const art = ART[id ?? ""];
  if (!art) return null;
  return (
    <div
      className={`relative rounded-3xl border overflow-hidden p-7 sm:p-8 ${className}`}
      style={{
        background: "#F8FAFC",                            // slate-50
        borderColor: "#E2E8F0",                           // slate-200
        boxShadow:
          "inset 0 2px 4px rgba(15,23,42,0.05), 0 4px 18px rgba(15,23,42,0.06)",
        minHeight: 340,
      }}
    >
      {/* Faint grid backdrop — gives the stage a "diagram" feel. */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(100,116,139,0.08) 1px, transparent 1px)," +
            "linear-gradient(to bottom, rgba(100,116,139,0.08) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* The trigger → flow → result stack. */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-5">
        {art.trigger}
        <FlowPulse color={art.flowColor ?? "#10B981"} />
        {art.result}
      </div>

      {/* Bottom chip row — three keyword captions. */}
      {art.chips && art.chips.length > 0 && (
        <div className="relative z-10 mt-6 flex items-center justify-center gap-5 text-[12px] font-extrabold uppercase tracking-widest"
             style={{ color: "#94A3B8" }}>
          {art.chips.map((c, i) => (
            <span key={i} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="text-[15px]">{c.icon}</span>
              <span>{c.label}</span>
            </span>
          ))}
        </div>
      )}

      {/* Co-located keyframes. */}
      <style>{`
        @keyframes cg-pop {
          0%,100% { transform: scale(1); }
          50%     { transform: scale(0.94); }
        }
        @keyframes cg-flow {
          0%   { transform: translateY(-110%); opacity: 0; }
          20%  { opacity: 1; }
          80%  { opacity: 1; }
          100% { transform: translateY(220%); opacity: 0; }
        }
        @keyframes cg-result-glow {
          0%,100% { box-shadow: 0 6px 16px rgba(15,23,42,0.08); }
          50%     { box-shadow: 0 6px 24px rgba(16,185,129,0.30); }
        }
        @keyframes cg-finger {
          0%,55%,100% { transform: translate(34%, 30%) rotate(-8deg); }
          70%         { transform: translate(34%, 50%) rotate(-8deg); }
        }
        @keyframes cg-blink {
          0%,92%,100% { transform: scaleY(1); }
          96%         { transform: scaleY(0.1); }
        }
      `}</style>
    </div>
  );
}

/* Vertical signal-flow line between trigger and result. */
function FlowPulse({ color }: { color: string }) {
  return (
    <div
      className="relative overflow-hidden rounded-full"
      style={{ width: 4, height: 56, background: "#E2E8F0" }}
      aria-hidden
    >
      <div
        className="absolute left-0 right-0 rounded-full"
        style={{
          top: 0,
          height: "50%",
          background: color,
          animation: "cg-flow 1.6s ease-in-out infinite",
        }}
      />
    </div>
  );
}

/* Reusable trigger / result building blocks. */

function PlayDisc({ size = 80, color = "#10B981" }: { size?: number; color?: string }) {
  return (
    <div
      className="relative flex items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: color,
        boxShadow: `0 0 0 8px ${color}22, 0 8px 26px ${color}55`,
        animation: "cg-pop 1.6s ease-in-out infinite",
      }}
      aria-hidden
    >
      <svg width={size * 0.45} height={size * 0.45} viewBox="0 0 24 24" fill="white">
        <path d="M 8 5 L 19 12 L 8 19 Z" />
      </svg>
      {/* Cursor / finger that "taps" it */}
      <svg
        viewBox="0 0 24 24"
        width={26}
        height={26}
        className="absolute"
        style={{
          right: -10,
          bottom: -10,
          filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.25))",
          animation: "cg-finger 1.6s ease-in-out infinite",
          transformOrigin: "50% 0%",
        }}
        aria-hidden
      >
        <path
          d="M 6 2 L 6 14 L 3 11 L 5 18 L 12 21 L 12 14 L 6 14 Z"
          fill="white"
          stroke="#1E293B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function ResultCard({
  emoji,
  label,
  ring = "#10B981",
}: {
  emoji: string;
  label: string;
  ring?: string;
}) {
  return (
    <div
      className="flex items-center gap-4 px-5 py-3 rounded-2xl bg-white"
      style={{
        border: "1px solid #E2E8F0",
        animation: "cg-result-glow 1.6s ease-in-out infinite",
      }}
    >
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center text-2xl shrink-0"
        style={{
          background: "#F1F5F9",
          boxShadow: `inset 0 0 0 2px ${ring}33`,
        }}
        aria-hidden
      >
        {emoji}
      </div>
      <div>
        <div className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: "#94A3B8" }}>
          Result
        </div>
        <div className="text-[15px] font-extrabold" style={{ color: "#1E293B" }}>
          {label}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  ART per concept. Add a new one by appending an entry.
 * ───────────────────────────────────────────────────────────────────────── */

type Art = {
  trigger: React.ReactNode;
  result: React.ReactNode;
  flowColor?: string;
  chips?: { icon: string; label: string }[];
};

const ART: Record<string, Art> = {
  events: {
    flowColor: "#10B981",
    trigger: <PlayDisc />,
    result: <ResultCard emoji="🤖" label="Robo wakes up!" ring="#10B981" />,
    chips: [
      { icon: "👆", label: "Tap" },
      { icon: "🖱", label: "Click" },
      { icon: "⚡", label: "Signal" },
    ],
  },
};
