import type { ComponentType } from "react";
import {
  Frame, fx, HArrow, VArrow, Caption, TagPill,
  INK, SUB, BLOCK_PURPLE, SENSE_TEAL, LOOP_ORANGE, EVENT_YELLOW, OPEN_GREEN, COVER_RED,
} from "./LessonDiagrams";

/**
 * Build an AI Agent (Grades 6-8, module 7) — the module's coded figures.
 *
 * Every idea in this module is a SHAPE: a call, a contract, a branch, a loop,
 * compounding error, a gate. Prose is the worst medium for those, and the first
 * cut of these ten lessons shipped as prose only — 0 diagrams against 7-13 in
 * every other module on the platform. These are the fix.
 *
 * House style, same as the coord / place-value figures: flat vector, the shared
 * primitives, one idea per figure, entry animation left-to-right in reading
 * order. No painted art — these are engineering diagrams for 11-14 year olds
 * who have already shipped a CLI tool and a deployed site.
 *
 * ONE VOCABULARY, used identically in every figure, so a shape means the same
 * thing in lesson 9 as it did in lesson 1:
 *   purple = YOUR code      teal = the model      orange = a tool
 *   yellow = a guardrail    green = it held       red = it broke
 */

const YOU = BLOCK_PURPLE;
const MODEL = SENSE_TEAL;
const TOOL = LOOP_ORANGE;
const GATE = EVENT_YELLOW;

/** A labelled box in the module vocabulary. `sub` is the small second line. */
function Box({
  x, y, w, h = 44, label, sub, color, dashed = false,
}: { x: number; y: number; w: number; h?: number; label: string; sub?: string; color: string; dashed?: boolean }) {
  return (
    <>
      <rect
        x={x} y={y} width={w} height={h} rx={10}
        fill={dashed ? "#ffffff" : color}
        stroke={color} strokeWidth={dashed ? 2 : 0}
        strokeDasharray={dashed ? "6 4" : undefined}
      />
      <text
        x={x + w / 2} y={sub ? y + h / 2 - 1 : y + h / 2 + 4.5}
        textAnchor="middle" fontSize={12.5} fontWeight="800"
        fill={dashed ? color : "#ffffff"}
      >
        {label}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontSize={10} fontWeight="700"
          fill={dashed ? SUB : "rgba(255,255,255,0.85)"}>
          {sub}
        </text>
      )}
    </>
  );
}

/** A short text payload travelling along an arrow. */
function Note({ cx, y, text, tone = SUB }: { cx: number; y: number; text: string; tone?: string }) {
  return <text x={cx} y={y} textAnchor="middle" fontSize={10.5} fontWeight="700" fill={tone}>{text}</text>;
}

/** ✓ / ✗ in the module's two verdict colours. */
function Mark({ cx, cy, ok, r = 11 }: { cx: number; cy: number; ok: boolean; r?: number }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill={ok ? OPEN_GREEN : COVER_RED} />
      <path
        d={ok ? `M${cx - 5},${cy} l3.6,3.8 L${cx + 5.4},${cy - 4.4}` : `M${cx - 4},${cy - 4} l8,8 M${cx + 4},${cy - 4} l-8,8`}
        stroke="#ffffff" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round"
      />
    </>
  );
}

/* ── L1 · a model call is an ordinary call ───────────────────────────────── */
function CallDiagram() {
  return (
    <Frame w={500} h={186}>
      <svg viewBox="0 0 500 186" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}><Box x={22} y={62} w={128} label="your code" sub="ai.ask(...)" color={YOU} /></g>
        <g style={fx("ld-flow", 0.16)}><HArrow x1={158} x2={202} y={84} /></g>
        <g style={fx("ld-rise", 0.2)}><Note cx={180} y={72} text="prompt" /></g>
        <g style={fx("ld-pop", 0.26)}><Box x={208} y={62} w={112} label="model" color={MODEL} /></g>
        <g style={fx("ld-flow", 0.42)}><HArrow x1={328} x2={372} y={84} /></g>
        <g style={fx("ld-rise", 0.46)}><Note cx={350} y={72} text="answer" /></g>
        <g style={fx("ld-rise", 0.52)}><Box x={378} y={62} w={100} label="your code" color={YOU} /></g>
        <g style={fx("ld-rise", 0.66)}>
          <Caption cx={250} y={142} text="You await it because it is a network call," />
          <Caption cx={250} y={160} text="the same shape as the API you called in module 5." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L1 · the thing that has no error code ───────────────────────────────── */
function NoErrorDiagram() {
  const rows = [
    { y: 52,  text: "“Fresh, crunchy ingredients.”",     ok: true },
    { y: 98,  text: "“Good bread, toasted.”",            ok: true },
    // Off-task and confidently delivered — wrong in the way that matters, and
    // short enough to fit the row it is drawn in.
    { y: 144, text: "“Sandwiches were invented in 1762.”", ok: false },
  ];
  return (
    <Frame w={520} h={214}>
      <svg viewBox="0 0 520 214" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}><Box x={14} y={76} w={104} h={44} label="one prompt" sub="run 3 times" color={YOU} /></g>
        {rows.map((r, i) => (
          <g key={r.y}>
            <g style={fx("ld-flow", 0.14 + i * 0.1)}>
              <path d={`M126,98 C160,98 160,${r.y + 16} 194,${r.y + 16}`} stroke="#94a3b8" strokeWidth={2} fill="none" />
            </g>
            <g style={fx("ld-rise", 0.26 + i * 0.1)}>
              <rect x={196} y={r.y} width={228} height={32} rx={8} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1.2} />
              <text x={208} y={r.y + 20} fontSize={10.5} fontWeight="700" fill={INK}>{r.text}</text>
            </g>
            {/* The verdict a HUMAN reaches... */}
            <g style={fx("ld-pop", 0.44 + i * 0.1)}><Mark cx={442} cy={r.y + 16} ok={r.ok} r={9} /></g>
            {/* ...and the one the PROTOCOL reaches. They do not agree, and only
             *  one of them is available to your program. */}
            <g style={fx("ld-pop", 0.52 + i * 0.1)}><TagPill cx={486} y={r.y + 6} label="200 OK" color={OPEN_GREEN} fs={9.5} /></g>
          </g>
        ))}
        <g style={fx("ld-rise", 0.9)}>
          <Caption cx={260} y={198} text="Three different answers. One of them is false. All three returned 200." fs={11.5} />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L2 · prose is not data ──────────────────────────────────────────────── */
function ProseVsJsonDiagram() {
  return (
    <Frame w={520} h={224}>
      <svg viewBox="0 0 520 224" width="100%" height="100%" className="absolute inset-0">
        {/* left: a paragraph */}
        <g style={fx("ld-rise", 0)}>
          <rect x={16} y={34} width={214} height={86} rx={10} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1.5} />
          {[52, 68, 84, 100].map((y, i) => (
            <line key={y} x1={30} y1={y} x2={i === 3 ? 160 : 216} y2={y} stroke="#cbd5e1" strokeWidth={5} strokeLinecap="round" />
          ))}
          <text x={123} y={26} textAnchor="middle" fontSize={11} fontWeight="800" fill={SUB}>a paragraph</text>
        </g>
        <g style={fx("ld-flow", 0.2)}><VArrow x={123} y1={126} y2={150} /></g>
        <g style={fx("ld-rise", 0.26)}><Box x={59} y={154} w={128} label="your code" color={YOU} h={34} /></g>
        <g style={fx("ld-pop", 0.4)}><Mark cx={196} cy={171} ok={false} /></g>

        {/* right: the same answer as JSON */}
        <g style={fx("ld-rise", 0.14)}>
          <rect x={290} y={34} width={214} height={86} rx={10} fill="#0f172a" />
          <text x={304} y={56} fontSize={11} fontWeight="700" fill="#7dd3fc" fontFamily="ui-monospace, monospace">{"{"}</text>
          <text x={316} y={74} fontSize={11} fontWeight="700" fill="#a5b4fc" fontFamily="ui-monospace, monospace">"city": "Pune",</text>
          <text x={316} y={92} fontSize={11} fontWeight="700" fill="#a5b4fc" fontFamily="ui-monospace, monospace">"temp_c": 31</text>
          <text x={304} y={110} fontSize={11} fontWeight="700" fill="#7dd3fc" fontFamily="ui-monospace, monospace">{"}"}</text>
          <text x={397} y={26} textAnchor="middle" fontSize={11} fontWeight="800" fill={SUB}>the same answer, as JSON</text>
        </g>
        <g style={fx("ld-flow", 0.34)}><VArrow x={397} y1={126} y2={150} /></g>
        <g style={fx("ld-rise", 0.4)}><Box x={333} y={154} w={128} label="your code" color={YOU} h={34} /></g>
        <g style={fx("ld-pop", 0.54)}><Mark cx={470} cy={171} ok /></g>

        <g style={fx("ld-rise", 0.66)}>
          <Caption cx={260} y={212} text="Same information. Only one of them can be read by a program." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L2 · why slicing the string breaks ──────────────────────────────────── */
function ParseTrapDiagram() {
  return (
    <Frame w={520} h={214}>
      <svg viewBox="0 0 520 214" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          <text x={16} y={28} fontSize={10.5} fontWeight="800" fill={SUB}>MONDAY. Your slicing works</text>
          <rect x={16} y={38} width={488} height={34} rx={8} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1.2} />
          <text x={30} y={60} fontSize={11.5} fontWeight="700" fill={INK} fontFamily="ui-monospace, monospace">The temperature is 31 degrees.</text>
          <rect x={157} y={43} width={22} height={24} rx={5} fill="none" stroke={OPEN_GREEN} strokeWidth={2.2} />
          <text x={168} y={84} textAnchor="middle" fontSize={9} fontWeight="800" fill={OPEN_GREEN}>text[19:21]</text>
        </g>
        <g style={fx("ld-pop", 0.2)}><Mark cx={476} cy={55} ok r={10} /></g>

        <g style={fx("ld-rise", 0.32)}>
          <text x={16} y={110} fontSize={10.5} fontWeight="800" fill={SUB}>TUESDAY. The model words it differently</text>
          <rect x={16} y={120} width={488} height={34} rx={8} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1.2} />
          <text x={30} y={142} fontSize={11.5} fontWeight="700" fill={INK} fontFamily="ui-monospace, monospace">It's about 31°C out there today.</text>
          {/* Same indices. Different characters. Nothing raised. */}
          <rect x={157} y={125} width={22} height={24} rx={5} fill="none" stroke={COVER_RED} strokeWidth={2.2} strokeDasharray="4 3" />
          <text x={168} y={166} textAnchor="middle" fontSize={9} fontWeight="800" fill={COVER_RED}>text[19:21]</text>
        </g>
        <g style={fx("ld-pop", 0.5)}><Mark cx={476} cy={137} ok={false} r={10} /></g>

        <g style={fx("ld-rise", 0.62)}>
          <Caption cx={260} y={192} text="Same slice, same program. The characters simply moved." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L2 · "reply with JSON only", and what actually comes back ───────────── */
/** `ask`: the form for the page read BEFORE the child runs json.loads on the
 *  reply — what came back, and a question where the crash will be. The crash
 *  itself is the debrief, on the next page. */
function JsonWrappedDiagram({ ask = false }: { ask?: boolean }) {
  return (
    <Frame w={520} h={248}>
      <svg viewBox="0 0 520 248" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          <text x={16} y={20} fontSize={10.5} fontWeight="800" fill={SUB}>YOU ASKED</text>
          <rect x={16} y={28} width={488} height={28} rx={7} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1.2} />
          <text x={30} y={47} fontSize={11} fontWeight="700" fill={INK} fontFamily="ui-monospace, monospace">Reply with JSON only.</text>
        </g>

        <g style={fx("ld-rise", 0.16)}>
          <text x={16} y={80} fontSize={10.5} fontWeight="800" fill={SUB}>WHAT CAME BACK</text>
          <rect x={16} y={88} width={488} height={84} rx={8} fill="#0f172a" />
          {/* the helpful sentence nobody asked for */}
          <text x={30} y={108} fontSize={10.5} fontWeight="700" fill="#fca5a5" fontFamily="ui-monospace, monospace">Here&apos;s a JSON representation for you:</text>
          <text x={30} y={126} fontSize={10.5} fontWeight="700" fill="#fca5a5" fontFamily="ui-monospace, monospace">```json</text>
          <text x={30} y={144} fontSize={10.5} fontWeight="700" fill="#a5b4fc" fontFamily="ui-monospace, monospace">{'{ "task": "Vacuum", "day": "Saturday" }'}</text>
          <text x={30} y={162} fontSize={10.5} fontWeight="700" fill="#fca5a5" fontFamily="ui-monospace, monospace">```</text>
        </g>

        <g style={fx("ld-flow", 0.42)}><VArrow x={150} y1={178} y2={196} /></g>
        <g style={fx("ld-rise", 0.5)}><Box x={62} y={198} w={176} h={34} label="json.loads(reply)" color={YOU} /></g>
        {ask ? (
          <>
            <g style={fx("ld-pop", 0.62)}><text x={258} y={222} textAnchor="middle" fontSize={20} fontWeight="800" fill={SUB}>?</text></g>
            <g style={fx("ld-rise", 0.78)}>
              <Caption cx={260} y={244} text="The JSON is in there. Run it and see what json.loads makes of the rest." fs={11} />
            </g>
          </>
        ) : (
          <>
            <g style={fx("ld-pop", 0.62)}><Mark cx={258} cy={215} ok={false} /></g>
            <g style={fx("ld-rise", 0.68)}>
              <text x={286} y={211} fontSize={11} fontWeight="800" fill={COVER_RED}>JSONDecodeError</text>
              <text x={286} y={226} fontSize={9.5} fontWeight="700" fill={SUB}>line 1 column 1</text>
            </g>
            <g style={fx("ld-rise", 0.78)}>
              <Caption cx={260} y={244} text="The JSON is in there. json.loads does not care how helpful the sentence is." fs={11} />
            </g>
          </>
        )}
      </svg>
    </Frame>
  );
}

/* ── L3 · the prompt is source code ──────────────────────────────────────── */
function PromptDiffDiagram() {
  return (
    <Frame w={520} h={220}>
      <svg viewBox="0 0 520 220" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          <rect x={16} y={30} width={230} height={94} rx={10} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1.5} />
          <text x={30} y={22} fontSize={10.5} fontWeight="800" fill={SUB}>prompt v1</text>
          <text x={30} y={54} fontSize={10.5} fontWeight="700" fill={INK} fontFamily="ui-monospace, monospace">Summarise this review.</text>
          <text x={30} y={92} fontSize={10.5} fontWeight="700" fill="#94a3b8" fontFamily="ui-monospace, monospace">(no format given)</text>
        </g>
        <g style={fx("ld-rise", 0.16)}>
          <rect x={274} y={30} width={230} height={94} rx={10} fill="#ffffff" stroke={OPEN_GREEN} strokeWidth={1.8} />
          <text x={288} y={22} fontSize={10.5} fontWeight="800" fill={SUB}>prompt v2</text>
          <text x={288} y={54} fontSize={10.5} fontWeight="700" fill={INK} fontFamily="ui-monospace, monospace">Summarise this review.</text>
          <rect x={282} y={74} width={214} height={26} rx={6} fill="#e9f7ef" />
          <text x={288} y={92} fontSize={10.5} fontWeight="700" fill={OPEN_GREEN} fontFamily="ui-monospace, monospace">+ Reply as JSON: {"{score, why}"}</text>
        </g>
        <g style={fx("ld-flow", 0.34)}><VArrow x={131} y1={130} y2={152} /></g>
        <g style={fx("ld-flow", 0.4)}><VArrow x={389} y1={130} y2={152} /></g>
        <g style={fx("ld-rise", 0.46)}>
          <rect x={46} y={156} width={170} height={30} rx={7} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1.2} />
          <text x={131} y={175} textAnchor="middle" fontSize={10.5} fontWeight="700" fill={SUB}>a different shape each run</text>
        </g>
        <g style={fx("ld-rise", 0.54)}>
          <rect x={304} y={156} width={170} height={30} rx={7} fill="#e9f7ef" stroke={OPEN_GREEN} strokeWidth={1.2} />
          <text x={389} y={175} textAnchor="middle" fontSize={10.5} fontWeight="700" fill={OPEN_GREEN}>the same shape every run</text>
        </g>
        <g style={fx("ld-rise", 0.68)}>
          <Caption cx={260} y={208} text="One line changed the behaviour of the program. That line is source code." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L4 · the agent loop: the model asks, YOUR code acts ─────────────────── */
function ToolLoopDiagram() {
  const step = (n: number, cx: number, cy: number, d: number) => (
    <g style={fx("ld-pop", d)}>
      <circle cx={cx} cy={cy} r={11} fill={INK} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={11} fontWeight="800" fill="#ffffff">{n}</text>
    </g>
  );
  return (
    <Frame w={520} h={248}>
      <svg viewBox="0 0 520 248" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}><Box x={28} y={44} w={140} h={46} label="your code" sub="prompt + tool list" color={YOU} /></g>
        <g style={fx("ld-pop", 0.14)}><Box x={344} y={44} w={140} h={46} label="model" color={MODEL} /></g>
        <g style={fx("ld-pop", 0.5)}><Box x={186} y={162} w={140} h={46} label="weather()" sub="YOUR function runs" color={TOOL} /></g>

        {/* 1 · you send the question and the list of tools it may ask for */}
        <g style={fx("ld-flow", 0.2)}><HArrow x1={176} x2={336} y={58} /></g>
        {step(1, 256, 44, 0.24)}
        <g style={fx("ld-rise", 0.24)}><Note cx={256} y={32} text="here is the job, and the tools you may use" /></g>

        {/* 2 · it does not act. it ASKS. */}
        <g style={fx("ld-flow", 0.34)}><HArrow x1={336} x2={176} y={84} color="#94a3b8" /></g>
        {step(2, 256, 100, 0.38)}
        <g style={fx("ld-rise", 0.38)}><Note cx={256} y={114} text='"call weather(city=Pune)"' tone={MODEL} /></g>

        {/* 3 · your code is what actually runs it */}
        <g style={fx("ld-flow", 0.52)}>
          <path d="M98,96 C98,140 150,185 180,185" stroke="#94a3b8" strokeWidth={2} fill="none" />
        </g>
        {step(3, 112, 150, 0.56)}

        {/* 4 · the result goes back and the model finishes the sentence */}
        <g style={fx("ld-flow", 0.66)}>
          <path d="M332,185 C380,185 414,140 414,96" stroke="#94a3b8" strokeWidth={2} fill="none" />
        </g>
        {step(4, 400, 150, 0.7)}
        <g style={fx("ld-rise", 0.7)}><Note cx={402} y={208} text="31°C goes back" /></g>

        <g style={fx("ld-rise", 0.84)}>
          <Caption cx={260} y={236} text="The model never touches the internet. It asks; your code decides and acts." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L5 · the branch nobody handles ──────────────────────────────────────── */
function UnhandledBranchDiagram() {
  return (
    <Frame w={520} h={228}>
      <svg viewBox="0 0 520 228" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}><Box x={20} y={90} w={120} h={46} label="model reply" color={MODEL} /></g>

        {/* the branch you wrote */}
        <g style={fx("ld-flow", 0.18)}>
          <path d="M148,104 C188,104 188,56 228,56" stroke="#94a3b8" strokeWidth={2} fill="none" />
        </g>
        <g style={fx("ld-rise", 0.26)}><Box x={234} y={34} w={150} h={44} label="a tool call" sub="you handled this" color={TOOL} /></g>
        <g style={fx("ld-pop", 0.38)}><Mark cx={408} cy={56} ok /></g>

        {/* the branch you didn't */}
        <g style={fx("ld-flow", 0.3)}>
          <path d="M148,122 C188,122 188,170 228,170" stroke={COVER_RED} strokeWidth={2} fill="none" strokeDasharray="6 4" />
        </g>
        <g style={fx("ld-rise", 0.42)}><Box x={234} y={148} w={150} h={44} label="just a sentence" sub="no tool asked for" color={COVER_RED} dashed /></g>
        <g style={fx("ld-pop", 0.54)}><Mark cx={408} cy={170} ok={false} /></g>
        <g style={fx("ld-rise", 0.62)}>
          <text x={432} y={166} fontSize={10} fontWeight="800" fill={COVER_RED}>crash</text>
          <text x={424} y={180} fontSize={10} fontWeight="700" fill={SUB}>on reply.tool</text>
        </g>

        <g style={fx("ld-rise", 0.76)}>
          <Caption cx={260} y={214} text="It is allowed to just answer. If your code assumes a tool call, that is your bug." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L6 · one call is not an agent ──────────────────────────────────────── */
function ChainDiagram() {
  const steps = [
    { x: 20,  label: "plan",  sub: "what needs doing?" },
    { x: 188, label: "act",   sub: "do it" },
    { x: 356, label: "check", sub: "did it work?" },
  ];
  return (
    <Frame w={520} h={216}>
      <svg viewBox="0 0 520 216" width="100%" height="100%" className="absolute inset-0">
        {steps.map((st, i) => (
          <g key={st.label}>
            <g style={fx("ld-rise", i * 0.14)}>
              <Box x={st.x} y={54} w={144} h={50} label={st.label} sub={st.sub} color={MODEL} />
            </g>
            {i < steps.length - 1 && (
              <>
                <g style={fx("ld-flow", 0.1 + i * 0.14)}><HArrow x1={st.x + 148} x2={st.x + 184} y={79} /></g>
                {/* the carried value IS the difference between a chain and
                 *  three unrelated calls */}
                <g style={fx("ld-pop", 0.34 + i * 0.14)}>
                  <rect x={st.x + 112} y={116} width={104} height={26} rx={13} fill="#ffffff" stroke={YOU} strokeWidth={1.8} />
                  <text x={st.x + 164} y={133} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={YOU}>what it found</text>
                  <path d={`M${st.x + 164},114 L${st.x + 164},104`} stroke={YOU} strokeWidth={1.6} fill="none" />
                  <path d={`M${st.x + 164},144 L${st.x + 164},154 L${st.x + 260},154 L${st.x + 260},108`}
                    stroke={YOU} strokeWidth={1.6} fill="none" strokeDasharray="4 3" />
                </g>
              </>
            )}
          </g>
        ))}
        <g style={fx("ld-rise", 0.7)}>
          <Caption cx={260} y={186} text="Three calls, and each one needs what the last one found." />
          <Caption cx={260} y={204} text="Drop the carried value and you have three unrelated answers." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L6 · chaining, and why it decays ────────────────────────────────────── */
function ChainDecayDiagram() {
  const steps = [
    { x: 24,  label: "step 1", pct: 90, w: 92 },
    { x: 152, label: "step 2", pct: 81, w: 92 },
    { x: 280, label: "step 3", pct: 73, w: 92 },
    { x: 408, label: "step 4", pct: 66, w: 92 },
  ];
  return (
    <Frame w={520} h={226}>
      <svg viewBox="0 0 520 226" width="100%" height="100%" className="absolute inset-0">
        {steps.map((s, i) => (
          <g key={s.label}>
            <g style={fx("ld-rise", i * 0.12)}><Box x={s.x} y={40} w={s.w} h={40} label={s.label} color={MODEL} /></g>
            {i < steps.length - 1 && (
              <g style={fx("ld-flow", 0.08 + i * 0.12)}><HArrow x1={s.x + s.w + 4} x2={s.x + s.w + 32} y={60} /></g>
            )}
            {/* the bar is the SAME 90% link, applied one more time */}
            <g style={fx("ld-rise", 0.3 + i * 0.12)}>
              <rect x={s.x} y={106} width={s.w} height={13} rx={6.5} fill="#e2e8f0" />
              <rect x={s.x} y={106} width={(s.w * s.pct) / 100} height={13} rx={6.5}
                fill={s.pct >= 80 ? OPEN_GREEN : s.pct >= 70 ? EVENT_YELLOW : COVER_RED} />
              <text x={s.x + s.w / 2} y={138} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>{s.pct}%</text>
            </g>
          </g>
        ))}
        <g style={fx("ld-rise", 0.82)}>
          <text x={260} y={166} textAnchor="middle" fontSize={11} fontWeight="800" fill={SUB}>
            each link is 90% right, and 0.9 × 0.9 × 0.9 × 0.9 = 0.66
          </text>
          <Caption cx={260} y={196} text="Nothing failed. Four good steps still gave you a two-in-three chance." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L7 · the guardrail is a gate in YOUR code ───────────────────────────── */
function GuardrailDiagram() {
  return (
    <Frame w={520} h={232}>
      <svg viewBox="0 0 520 232" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}><Box x={16} y={92} w={124} h={46} label="model asks" sub="delete_file(x)" color={MODEL} /></g>
        <g style={fx("ld-flow", 0.16)}><HArrow x1={148} x2={184} y={115} /></g>

        {/* the gate */}
        <g style={fx("ld-pop", 0.24)}>
          <rect x={190} y={72} width={128} height={86} rx={12} fill="#ffffff" stroke={GATE} strokeWidth={2.5} />
          <text x={254} y={96} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>your check</text>
          <text x={254} y={116} textAnchor="middle" fontSize={9.5} fontWeight="700" fill={SUB}>is it on the list?</text>
          <text x={254} y={132} textAnchor="middle" fontSize={9.5} fontWeight="700" fill={SUB}>is it reversible?</text>
          <text x={254} y={148} textAnchor="middle" fontSize={9.5} fontWeight="700" fill={SUB}>is it the right size?</text>
        </g>

        <g style={fx("ld-flow", 0.42)}>
          <path d="M324,96 C356,96 356,66 388,66" stroke={OPEN_GREEN} strokeWidth={2} fill="none" />
        </g>
        <g style={fx("ld-rise", 0.5)}><Box x={394} y={44} w={104} h={42} label="allowed" sub="it runs" color={OPEN_GREEN} /></g>

        <g style={fx("ld-flow", 0.54)}>
          <path d="M324,136 C356,136 356,170 388,170" stroke={COVER_RED} strokeWidth={2} fill="none" />
        </g>
        <g style={fx("ld-rise", 0.62)}><Box x={394} y={148} w={104} h={42} label="refused" sub="and logged" color={COVER_RED} /></g>

        <g style={fx("ld-rise", 0.76)}>
          <Caption cx={260} y={214} text="A guardrail is not a polite instruction in the prompt. It is an if-statement you wrote." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── the SPINE · one picture, four times, one more piece lit each time ────
 * This is the module's through-line. A mascot would patronise this age group,
 * but ten lessons still need something a child can watch grow: the same
 * system, redrawn, with the part they just built now solid instead of ghosted.
 * Lesson 1 is a bare call; lesson 4 adds their tool; lesson 7 adds their gate;
 * lesson 9 is the whole thing, theirs. */
function Spine({ stage }: { stage: 1 | 4 | 7 | 9 }) {
  const on = (need: number) => stage >= need;
  const ghost = (need: number) => (on(need) ? 1 : 0.28);
  return (
    <Frame w={520} h={234}>
      <svg viewBox="0 0 520 234" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}><Box x={24} y={54} w={126} h={48} label="your code" color={YOU} /></g>
        <g style={fx("ld-flow", 0.14)}><HArrow x1={158} x2={196} y={78} /></g>
        <g style={fx("ld-pop", 0.2)}><Box x={202} y={54} w={116} h={48} label="model" color={MODEL} /></g>

        {/* the tool arm — lesson 4 */}
        <g opacity={ghost(4)} style={on(4) ? fx("ld-pop", 0.34) : undefined}>
          <path d="M260,110 L260,146" stroke={on(4) ? "#94a3b8" : "#cbd5e1"} strokeWidth={2} fill="none"
            strokeDasharray={on(4) ? undefined : "5 4"} />
          <Box x={196} y={150} w={128} h={44} label="your tool" sub={on(4) ? "it runs your code" : "lesson 4"} color={TOOL} dashed={!on(4)} />
        </g>

        {/* the gate — lesson 7 */}
        <g opacity={ghost(7)} style={on(7) ? fx("ld-pop", 0.46) : undefined}>
          <path d="M330,78 L364,78" stroke={on(7) ? GATE : "#cbd5e1"} strokeWidth={2} fill="none"
            strokeDasharray={on(7) ? undefined : "5 4"} />
          <Box x={370} y={54} w={126} h={48} label="your guardrail" sub={on(7) ? "checked, then done" : "lesson 7"} color={GATE} dashed={!on(7)} />
        </g>

        {/* the hand-over — lesson 9/10 */}
        <g opacity={ghost(9)} style={on(9) ? fx("ld-rise", 0.58) : undefined}>
          <path d="M433,110 L433,146" stroke={on(9) ? "#94a3b8" : "#cbd5e1"} strokeWidth={2} fill="none"
            strokeDasharray={on(9) ? undefined : "5 4"} />
          <Box x={370} y={150} w={126} h={44} label="a real person" sub={on(9) ? "uses it without you" : "lesson 9"} color={INK} dashed={!on(9)} />
        </g>

        <g style={fx("ld-rise", 0.7)}>
          <Caption
            cx={260}
            y={222}
            text={
              stage === 1 ? "Right now it is one call. Everything else gets built by you."
              : stage === 4 ? "Your tool is in. The model can ask for it; only your code can run it."
              : stage === 7 ? "Nothing reaches the real world without passing something you wrote."
              : "That is your agent. Every box on this picture is yours."
            }
          />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L8 · what makes a task worth automating ─────────────────────────────── */
function TaskShapeDiagram() {
  const tests = [
    { x: 24,  label: "repeated",  sub: "they do it every week" },
    { x: 190, label: "boring",    sub: "no judgement needed" },
    { x: 356, label: "checkable", sub: "you can tell if it is wrong" },
  ];
  return (
    <Frame w={520} h={214}>
      <svg viewBox="0 0 520 214" width="100%" height="100%" className="absolute inset-0">
        {tests.map((t, i) => (
          <g key={t.label} style={fx("ld-pop", i * 0.14)}>
            <rect x={t.x} y={44} width={140} height={84} rx={12} fill="#ffffff" stroke={OPEN_GREEN} strokeWidth={2} />
            <g style={fx("ld-pop", 0.2 + i * 0.14)}><Mark cx={t.x + 70} cy={70} ok r={13} /></g>
            <text x={t.x + 70} y={100} textAnchor="middle" fontSize={12.5} fontWeight="800" fill={INK}>{t.label}</text>
            <text x={t.x + 70} y={117} textAnchor="middle" fontSize={9.5} fontWeight="700" fill={SUB}>{t.sub}</text>
          </g>
        ))}
        <g style={fx("ld-rise", 0.6)}>
          <text x={260} y={162} textAnchor="middle" fontSize={11} fontWeight="800" fill={SUB}>
            all three, or pick a different task
          </text>
          <Caption cx={260} y={190} text="If you cannot tell when it is wrong, you cannot ship it to a person." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L10 · hands off the keyboard ────────────────────────────────────────── */
function HandoverDiagram() {
  return (
    <Frame w={520} h={220}>
      <svg viewBox="0 0 520 220" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}><Box x={30} y={70} w={128} h={48} label="your agent" color={YOU} /></g>
        <g style={fx("ld-flow", 0.18)}><HArrow x1={166} x2={210} y={94} /></g>

        {/* the card is the artifact that survives the lesson */}
        <g style={fx("ld-pop", 0.26)}>
          <rect x={216} y={58} width={120} height={74} rx={9} fill="#ffffff" stroke={INK} strokeWidth={2} />
          <text x={276} y={80} textAnchor="middle" fontSize={11} fontWeight="800" fill={INK}>agent card</text>
          {[92, 102, 112].map((y, i) => (
            <line key={y} x1={230} y1={y} x2={i === 2 ? 296 : 322} y2={y} stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" />
          ))}
        </g>

        <g style={fx("ld-flow", 0.42)}><HArrow x1={344} x2={388} y={94} /></g>
        <g style={fx("ld-pop", 0.5)}>
          <circle cx={440} cy={78} r={16} fill={OPEN_GREEN} />
          <path d="M424,118 C424,100 456,100 456,118" fill={OPEN_GREEN} />
          <text x={440} y={140} textAnchor="middle" fontSize={11} fontWeight="800" fill={INK}>a real person</text>
          <text x={440} y={155} textAnchor="middle" fontSize={9.5} fontWeight="700" fill={SUB}>uses it without you</text>
        </g>

        <g style={fx("ld-rise", 0.66)}>
          <Caption cx={260} y={192} text="You say nothing. Everywhere they hesitate is a place your software is unclear." />
        </g>
      </svg>
    </Frame>
  );
}

/** Keyed into the beats renderer via `explainer.diagram`. A bad key renders
 *  nothing rather than crashing a live classroom — a silently BLANK slide — so
 *  validate-lessons reads these names out of this file textually and hard-fails
 *  any lesson that asks for a diagram that is not here. */
export const AGENT_DIAGRAMS: Record<string, ComponentType> = {
  "agent-call": CallDiagram,
  "agent-no-error": NoErrorDiagram,
  "agent-prose-vs-json": ProseVsJsonDiagram,
  "agent-json-wrapped": JsonWrappedDiagram,
  "agent-json-wrapped-ask": () => <JsonWrappedDiagram ask />,
  "agent-parse-trap": ParseTrapDiagram,
  "agent-prompt-diff": PromptDiffDiagram,
  "agent-tool-loop": ToolLoopDiagram,
  "agent-unhandled-branch": UnhandledBranchDiagram,
  "agent-chain": ChainDiagram,
  "agent-chain-decay": ChainDecayDiagram,
  "agent-guardrail": GuardrailDiagram,
  "agent-task-shape": TaskShapeDiagram,
  "agent-handover": HandoverDiagram,
  // The spine, one stage per place it grows.
  "agent-spine-1": () => <Spine stage={1} />,
  "agent-spine-4": () => <Spine stage={4} />,
  "agent-spine-7": () => <Spine stage={7} />,
  "agent-spine-9": () => <Spine stage={9} />,
};
