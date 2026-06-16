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
  "ai-as-tool": {
    flowColor: "#22D3EE",
    trigger: <PromptCard text="a tiger" />,
    result: <ResultCard emoji="🐯" label="AI drew it!" ring="#22D3EE" />,
    chips: [
      { icon: "✏️", label: "Ask" },
      { icon: "🤖", label: "AI draws" },
      { icon: "✨", label: "Use it" },
    ],
  },
  "shipping-mindset": {
    flowColor: "#F59E0B",
    trigger: <DoneCheck />,
    result: <ResultCard emoji="🚀" label="Live for everyone!" ring="#F59E0B" />,
    chips: [
      { icon: "🛠", label: "Build" },
      { icon: "📦", label: "Ship" },
      { icon: "🔁", label: "Iterate" },
    ],
  },
};

/* Trigger variant — kid types a prompt into an input. */
function PromptCard({ text }: { text: string }) {
  return (
    <div
      className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white"
      style={{
        border: "2px solid #22D3EE",
        boxShadow: "0 0 0 4px rgba(34,211,238,0.18), 0 6px 18px rgba(34,211,238,0.35)",
        animation: "cg-pop 1.6s ease-in-out infinite",
      }}
      aria-hidden
    >
      <span className="text-[15px]">🎨</span>
      <span className="text-[13px] font-bold" style={{ color: "#0E7490" }}>
        “{text}”<span className="opacity-60 ml-0.5">|</span>
      </span>
    </div>
  );
}

/* Trigger variant — a "Done" checkbox / completion. */
function DoneCheck() {
  return (
    <div
      className="relative flex items-center justify-center rounded-2xl"
      style={{
        width: 64,
        height: 64,
        background: "#F59E0B",
        boxShadow: "0 0 0 6px rgba(245,158,11,0.18), 0 6px 18px rgba(245,158,11,0.45)",
        animation: "cg-pop 1.6s ease-in-out infinite",
      }}
      aria-hidden
    >
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  SEQUENCING — a different layout from the trigger→result stage:
 *  a numbered mini-program that lights up block-by-block, top to bottom,
 *  then the result card glows. Renders full-width below the text.
 * ───────────────────────────────────────────────────────────────────────── */

export function SequencingGraphic({ className = "" }: { className?: string }) {
  // Cycle length: 4 blocks × 600ms + 600ms result. The active block is
  // computed from CSS keyframes (cascading delays) so React doesn't re-
  // render on every tick — pure CSS animation.
  const STEP_MS = 600;
  const blocks = [
    { tone: "#F59E0B", dark: "#B45309", glyph: "🟢", label: "when ▶️ clicked" },
    { tone: "#3B82F6", dark: "#1D4ED8", glyph: "⬆️", label: "Move up" },
    { tone: "#3B82F6", dark: "#1D4ED8", glyph: "⬆️", label: "Move up" },
    { tone: "#3B82F6", dark: "#1D4ED8", glyph: "⬆️", label: "Move up" },
  ];
  const CYCLE = (blocks.length + 1) * STEP_MS;
  return (
    <div
      className={`relative rounded-2xl border overflow-hidden p-5 ${className}`}
      style={{
        background: "#F8FAFC",
        borderColor: "#E2E8F0",
        boxShadow:
          "inset 0 2px 4px rgba(15,23,42,0.05), 0 4px 18px rgba(15,23,42,0.06)",
      }}
    >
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

      <div className="relative z-10 flex flex-col items-center gap-1.5">
        {blocks.map((b, i) => (
          <div
            key={i}
            className="seq-block flex items-center gap-3 rounded-xl px-4 py-2.5 w-[260px]"
            style={{
              background: b.tone,
              borderBottom: `4px solid ${b.dark}`,
              color: "white",
              animation: `seq-pulse ${CYCLE}ms linear infinite`,
              animationDelay: `${i * STEP_MS}ms`,
            }}
          >
            <span className="text-[15px]" aria-hidden>{b.glyph}</span>
            <span className="text-[13px] font-extrabold tracking-wide truncate">
              {b.label}
            </span>
          </div>
        ))}

        {/* Divider */}
        <div className="w-[260px] h-px my-2" style={{ background: "#E2E8F0" }} />

        {/* Result card — glows on the last beat of the cycle. */}
        <div
          className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-white w-[260px]"
          style={{
            border: "1px solid #E2E8F0",
            animation: `seq-result ${CYCLE}ms linear infinite`,
            animationDelay: `${blocks.length * STEP_MS}ms`,
          }}
        >
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-lg"
            style={{ background: "#F1F5F9", boxShadow: "inset 0 0 0 2px #10B98133" }}
            aria-hidden
          >
            🚪
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[9px] font-extrabold uppercase tracking-widest" style={{ color: "#94A3B8" }}>
              Result
            </div>
            <div className="text-[13px] font-extrabold leading-tight" style={{ color: "#1E293B" }}>
              Robo at the door 🤖
            </div>
          </div>
        </div>
      </div>

      {/* Chip row — names the pattern the kid just watched. */}
      <div className="relative z-10 mt-4 flex items-center justify-center gap-2 text-[10px] font-extrabold uppercase tracking-widest" style={{ color: "#94A3B8" }}>
        <span>First</span>
        <span aria-hidden style={{ color: "#CBD5E1" }}>→</span>
        <span>Then</span>
        <span aria-hidden style={{ color: "#CBD5E1" }}>→</span>
        <span>Last</span>
      </div>

      <style>{`
        /* Each block "fires" for the first ~12% of its cycle (≈360ms of a
           3000ms cycle) — a quick scale + bright white ring — then sits
           dim for the rest while the cursor passes the next blocks. With
           per-block animation-delay = i × STEP_MS, the firing cascades
           top-to-bottom. */
        @keyframes seq-pulse {
          0%, 12%   { transform: scale(1.04); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 16px rgba(0,0,0,0.18); filter: brightness(1.08); }
          18%, 100% { transform: scale(1);    box-shadow: none;                                                          filter: brightness(0.85); }
        }
        @keyframes seq-result {
          0%, 70%   { box-shadow: 0 4px 12px rgba(15,23,42,0.06); transform: scale(1);    background:#FFFFFF; }
          85%       { box-shadow: 0 6px 24px rgba(16,185,129,0.40); transform: scale(1.02); background:#ECFDF5; }
          100%      { box-shadow: 0 4px 12px rgba(15,23,42,0.06); transform: scale(1);    background:#FFFFFF; }
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  EXHAUSTING STACK — Park Patrol (step 4). Five Move-up blocks stacked
 *  with a tired "😅" pip beside them, setting up the desire for Loops in
 *  step 5. Same horizontal/below-the-text layout as Sequencing.
 * ───────────────────────────────────────────────────────────────────────── */
export function ExhaustingStackGraphic({ className = "" }: { className?: string }) {
  const N = 5;
  const STEP_MS = 320;
  const CYCLE = (N + 1) * STEP_MS;
  return (
    <div
      className={`relative rounded-2xl border overflow-hidden p-5 ${className}`}
      style={{
        background: "#F8FAFC",
        borderColor: "#E2E8F0",
        boxShadow:
          "inset 0 2px 4px rgba(15,23,42,0.05), 0 4px 18px rgba(15,23,42,0.06)",
      }}
    >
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

      <div className="relative z-10 flex items-start justify-center gap-6">
        {/* Stack of 5 identical move-up blocks */}
        <div className="flex flex-col gap-1.5">
          {Array.from({ length: N }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl px-4 py-2 w-[200px]"
              style={{
                background: "#3B82F6",
                borderBottom: "4px solid #1D4ED8",
                color: "white",
                animation: `seq-pulse ${CYCLE}ms linear infinite`,
                animationDelay: `${i * STEP_MS}ms`,
              }}
            >
              <span className="text-[14px]" aria-hidden>⬆️</span>
              <span className="text-[13px] font-extrabold tracking-wide">Move up</span>
            </div>
          ))}
        </div>

        {/* Right-side "is there a better way?" callout */}
        <div className="flex flex-col items-center gap-3 pt-1">
          <div className="text-[44px] leading-none" aria-hidden style={{ animation: "cg-pop 1.6s ease-in-out infinite" }}>😅</div>
          <div
            className="text-center px-3 py-2 rounded-xl bg-white"
            style={{ border: "1px solid #E2E8F0", maxWidth: 160 }}
          >
            <div className="text-[9px] font-extrabold uppercase tracking-widest" style={{ color: "#94A3B8" }}>
              That's a lot
            </div>
            <div className="text-[12px] font-extrabold leading-tight mt-0.5" style={{ color: "#1E293B" }}>
              Same block, 5 times. Tired fingers!
            </div>
          </div>
        </div>
      </div>

      {/* Chip row */}
      <div className="relative z-10 mt-5 flex items-center justify-center gap-2 text-[10px] font-extrabold uppercase tracking-widest" style={{ color: "#94A3B8" }}>
        <span>Same block</span>
        <span aria-hidden style={{ color: "#CBD5E1" }}>·</span>
        <span style={{ color: "#F59E0B" }}>5 times</span>
        <span aria-hidden style={{ color: "#CBD5E1" }}>·</span>
        <span>There must be a tool…</span>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  LOOPS — the "one block + repeat 5 = same as five stacked" reveal.
 *  Side-by-side: wrapper on the left, "=" sign, five faded blocks on the
 *  right. Horizontal/below-the-text. The wrapper pulses; the five expanded
 *  blocks light up in cascade.
 * ───────────────────────────────────────────────────────────────────────── */
export function LoopsGraphic({ className = "" }: { className?: string }) {
  const N = 5;
  const STEP_MS = 280;
  const CYCLE = (N + 2) * STEP_MS;
  return (
    <div
      className={`relative rounded-2xl border overflow-hidden p-5 ${className}`}
      style={{
        background: "#F8FAFC",
        borderColor: "#E2E8F0",
        boxShadow:
          "inset 0 2px 4px rgba(15,23,42,0.05), 0 4px 18px rgba(15,23,42,0.06)",
      }}
    >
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

      <div className="relative z-10 flex items-center justify-center gap-5 flex-wrap">
        {/* Wrapper: repeat 5 → ⬆️ Move up */}
        <div
          className="rounded-2xl"
          style={{
            background: "#10B981",
            padding: "10px 12px 14px",
            color: "white",
            boxShadow: "0 4px 12px rgba(16,185,129,0.35)",
            animation: "cg-pop 1.4s ease-in-out infinite",
          }}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[14px]" aria-hidden>🔁</span>
            <span className="text-[13px] font-extrabold tracking-wide">repeat</span>
            <span
              className="text-[12px] font-extrabold rounded-md px-2 py-0.5"
              style={{ background: "rgba(255,255,255,0.28)" }}
            >
              5
            </span>
            <span className="text-[13px] font-extrabold tracking-wide">times</span>
          </div>
          <div
            className="flex items-center gap-2 rounded-lg px-3 py-1.5 ml-3"
            style={{ background: "#3B82F6", borderBottom: "3px solid #1D4ED8" }}
          >
            <span className="text-[13px]" aria-hidden>⬆️</span>
            <span className="text-[12px] font-extrabold tracking-wide">Move up</span>
          </div>
        </div>

        {/* equals sign */}
        <div className="text-[40px] font-black leading-none" style={{ color: "#64748B" }} aria-hidden>=</div>

        {/* Expanded five blocks, lighting up in cascade */}
        <div className="flex flex-col gap-1">
          {Array.from({ length: N }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-2 rounded-lg px-3 py-1.5 w-[150px]"
              style={{
                background: "#3B82F6",
                borderBottom: "3px solid #1D4ED8",
                color: "white",
                animation: `seq-pulse ${CYCLE}ms linear infinite`,
                animationDelay: `${(i + 1) * STEP_MS}ms`,
              }}
            >
              <span className="text-[12px]" aria-hidden>⬆️</span>
              <span className="text-[12px] font-extrabold tracking-wide">Move up</span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 mt-5 flex items-center justify-center gap-2 text-[10px] font-extrabold uppercase tracking-widest" style={{ color: "#94A3B8" }}>
        <span>One block</span>
        <span aria-hidden style={{ color: "#CBD5E1" }}>→</span>
        <span>Repeats</span>
        <span aria-hidden style={{ color: "#CBD5E1" }}>→</span>
        <span>Same result</span>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  DECISIONS — IF / THEN fork. A diamond branches into two outcome cards.
 *  Horizontal/below-the-text. The diamond pulses; the two branches glow
 *  alternately (TRUE first, then FALSE) so the kid sees both paths exist.
 * ───────────────────────────────────────────────────────────────────────── */
export function DecisionsGraphic({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative rounded-2xl border overflow-hidden p-5 ${className}`}
      style={{
        background: "#F8FAFC",
        borderColor: "#E2E8F0",
        boxShadow:
          "inset 0 2px 4px rgba(15,23,42,0.05), 0 4px 18px rgba(15,23,42,0.06)",
      }}
    >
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

      <div className="relative z-10 flex flex-col items-center gap-3">
        {/* Diamond condition block */}
        <div
          className="relative flex items-center justify-center"
          style={{
            width: 220, height: 64,
            background: "#FB7185",
            color: "white",
            transform: "skewX(-18deg)",
            borderRadius: 12,
            boxShadow: "0 6px 16px rgba(244,63,94,0.35)",
            animation: "cg-pop 1.6s ease-in-out infinite",
          }}
          aria-hidden
        >
          <div style={{ transform: "skewX(18deg)" }} className="flex items-center gap-2">
            <span className="text-[14px]">🚦</span>
            <span className="text-[13px] font-extrabold tracking-wide">path clear?</span>
          </div>
        </div>

        {/* Branches */}
        <svg width="260" height="36" viewBox="0 0 260 36" className="block" aria-hidden>
          <path d="M 130 0 L 50 30" stroke="#10B981" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M 130 0 L 210 30" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" fill="none" strokeDasharray="4 5" />
        </svg>

        {/* Two outcomes */}
        <div className="flex items-center justify-center gap-4">
          {/* TRUE branch — Move */}
          <div
            className="rounded-xl px-3 py-2 flex items-center gap-2"
            style={{
              background: "white",
              border: "2px solid #10B981",
              animation: "dec-true 2.4s ease-in-out infinite",
              boxShadow: "0 4px 12px rgba(15,23,42,0.06)",
            }}
          >
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-extrabold text-white shrink-0"
              style={{ background: "#10B981" }}
              aria-hidden
            >
              ✓
            </span>
            <div>
              <div className="text-[9px] font-extrabold uppercase tracking-widest" style={{ color: "#10B981" }}>If true</div>
              <div className="text-[12px] font-extrabold" style={{ color: "#1E293B" }}>⬆️ Move up</div>
            </div>
          </div>

          {/* FALSE branch — Turn */}
          <div
            className="rounded-xl px-3 py-2 flex items-center gap-2"
            style={{
              background: "white",
              border: "2px solid #94A3B8",
              animation: "dec-false 2.4s ease-in-out infinite",
              boxShadow: "0 4px 12px rgba(15,23,42,0.06)",
            }}
          >
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-extrabold text-white shrink-0"
              style={{ background: "#94A3B8" }}
              aria-hidden
            >
              ✗
            </span>
            <div>
              <div className="text-[9px] font-extrabold uppercase tracking-widest" style={{ color: "#64748B" }}>If not</div>
              <div className="text-[12px] font-extrabold" style={{ color: "#1E293B" }}>➡️ Turn</div>
            </div>
          </div>
        </div>
      </div>

      {/* Chip row */}
      <div className="relative z-10 mt-5 flex items-center justify-center gap-2 text-[10px] font-extrabold uppercase tracking-widest" style={{ color: "#94A3B8" }}>
        <span>If</span>
        <span aria-hidden style={{ color: "#CBD5E1" }}>→</span>
        <span style={{ color: "#10B981" }}>Then</span>
        <span aria-hidden style={{ color: "#CBD5E1" }}>·</span>
        <span style={{ color: "#94A3B8" }}>Else</span>
      </div>

      <style>{`
        @keyframes dec-true {
          0%, 45%, 100% { transform: scale(1);    box-shadow: 0 4px 12px rgba(15,23,42,0.06); }
          22%           { transform: scale(1.06); box-shadow: 0 6px 24px rgba(16,185,129,0.40); }
        }
        @keyframes dec-false {
          0%, 45%, 100% { transform: scale(1);    box-shadow: 0 4px 12px rgba(15,23,42,0.06); }
          72%           { transform: scale(1.06); box-shadow: 0 6px 24px rgba(148,163,184,0.40); }
        }
      `}</style>
    </div>
  );
}
