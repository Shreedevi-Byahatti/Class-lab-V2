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
      className={`relative rounded-2xl border overflow-hidden p-5 ${className}`}
      style={{
        background: "#F8FAFC",                            // slate-50
        borderColor: "#E2E8F0",                           // slate-200
        boxShadow:
          "inset 0 2px 4px rgba(15,23,42,0.05), 0 4px 18px rgba(15,23,42,0.06)",
        minHeight: 260,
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
      <div className="relative z-10 flex flex-col items-center justify-center gap-3">
        {art.trigger}
        <FlowPulse color={art.flowColor ?? "#10B981"} />
        {art.result}
      </div>

      {/* Bottom chip row — three keyword captions. */}
      {art.chips && art.chips.length > 0 && (
        <div className="relative z-10 mt-4 flex items-center justify-center gap-3 text-[10px] font-extrabold uppercase tracking-widest"
             style={{ color: "#94A3B8" }}>
          {art.chips.map((c, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              <span aria-hidden className="text-[12px]">{c.icon}</span>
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
      style={{ width: 3, height: 32, background: "#E2E8F0" }}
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

function PlayDisc({ size = 64, color = "#10B981" }: { size?: number; color?: string }) {
  return (
    <div
      className="relative flex items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: color,
        boxShadow: `0 0 0 6px ${color}22, 0 6px 18px ${color}55`,
        animation: "cg-pop 1.6s ease-in-out infinite",
      }}
      aria-hidden
    >
      <svg width={size * 0.42} height={size * 0.42} viewBox="0 0 24 24" fill="white">
        <path d="M 8 5 L 19 12 L 8 19 Z" />
      </svg>
      {/* Clean arrow cursor — pure triangle + tail, no tangled paths. */}
      <svg
        viewBox="0 0 32 32"
        width={20}
        height={20}
        className="absolute"
        style={{
          right: -6,
          bottom: -6,
          filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.3))",
          animation: "cg-finger 1.6s ease-in-out infinite",
          transformOrigin: "20% 20%",
        }}
        aria-hidden
      >
        <path
          d="M 6 4 L 6 22 L 11 18 L 14 25 L 18 23 L 15 16 L 22 16 Z"
          fill="white"
          stroke="#1E293B"
          strokeWidth="2"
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
      className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-white"
      style={{
        border: "1px solid #E2E8F0",
        animation: "cg-result-glow 1.6s ease-in-out infinite",
      }}
    >
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0"
        style={{
          background: "#F1F5F9",
          boxShadow: `inset 0 0 0 2px ${ring}33`,
        }}
        aria-hidden
      >
        {emoji}
      </div>
      <div>
        <div className="text-[9px] font-extrabold uppercase tracking-widest" style={{ color: "#94A3B8" }}>
          Result
        </div>
        <div className="text-[13px] font-extrabold leading-tight" style={{ color: "#1E293B" }}>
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
