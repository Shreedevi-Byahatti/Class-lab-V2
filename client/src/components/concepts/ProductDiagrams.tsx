import type { ComponentType } from "react";
import {
  Frame, fx, HArrow, VArrow, Caption,
  INK, SUB, BLOCK_PURPLE, SENSE_TEAL, LOOP_ORANGE, EVENT_YELLOW, OPEN_GREEN, COVER_RED,
} from "./LessonDiagrams";

/**
 * AI Inside Your Product (Grades 6-8, module 8) — the module's coded figures.
 *
 * Authored BEFORE the lessons, not bolted on after. Module 7 shipped ten
 * text-only lessons and had to be retrofitted; the cost of that mistake is the
 * reason this file exists first.
 *
 * Module 8's ideas are measurements and decisions — a pass rate, a score that
 * went down, four graders disagreeing, a cost per user, a fallback path. Those
 * are exactly the things prose is worst at and a figure is best at.
 *
 * The vocabulary carries over from module 7 unchanged, so a shape a child
 * learned there still means the same thing here:
 *   purple = YOUR code   teal = the model   orange = a tool or a case
 *   yellow = a guard or a cache   green = it held   red = it broke
 */

const YOU = BLOCK_PURPLE;
const MODEL = SENSE_TEAL;
const CASE = LOOP_ORANGE;
const GUARD = EVENT_YELLOW;

function Box({
  x, y, w, h = 44, label, sub, color, dashed = false,
}: { x: number; y: number; w: number; h?: number; label: string; sub?: string; color: string; dashed?: boolean }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={10}
        fill={dashed ? "#ffffff" : color} stroke={color}
        strokeWidth={dashed ? 2 : 0} strokeDasharray={dashed ? "6 4" : undefined} />
      <text x={x + w / 2} y={sub ? y + h / 2 - 1 : y + h / 2 + 4.5} textAnchor="middle"
        fontSize={12.5} fontWeight="800" fill={dashed ? color : "#ffffff"}>{label}</text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontSize={10} fontWeight="700"
          fill={dashed ? SUB : "rgba(255,255,255,0.85)"}>{sub}</text>
      )}
    </>
  );
}

function Mark({ cx, cy, ok, r = 11 }: { cx: number; cy: number; ok: boolean; r?: number }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill={ok ? OPEN_GREEN : COVER_RED} />
      <path d={ok ? `M${cx - 5},${cy} l3.6,3.8 L${cx + 5.4},${cy - 4.4}` : `M${cx - 4},${cy - 4} l8,8 M${cx + 4},${cy - 4} l-8,8`}
        stroke="#ffffff" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/* ── L1 · a user job, or decoration ──────────────────────────────────────── */
function DecorationDiagram() {
  return (
    <Frame w={520} h={228}>
      <svg viewBox="0 0 520 228" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          <rect x={16} y={34} width={230} height={116} rx={12} fill="#ffffff" stroke={OPEN_GREEN} strokeWidth={2} />
          <text x={131} y={26} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>A USER JOB</text>
          <text x={131} y={62} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>She retypes her notes</text>
          <text x={131} y={80} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>tidy every Sunday</text>
          <g style={fx("ld-pop", 0.3)}><Mark cx={131} cy={112} ok r={14} /></g>
          <text x={131} y={142} textAnchor="middle" fontSize={10} fontWeight="700" fill={SUB}>work you can remove</text>
        </g>
        <g style={fx("ld-rise", 0.16)}>
          <rect x={274} y={34} width={230} height={116} rx={12} fill="#ffffff" stroke={COVER_RED} strokeWidth={2} strokeDasharray="6 4" />
          <text x={389} y={26} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={COVER_RED}>DECORATION</text>
          <text x={389} y={62} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>An AI chat box,</text>
          <text x={389} y={80} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>because everyone has one</text>
          <g style={fx("ld-pop", 0.42)}><Mark cx={389} cy={112} ok={false} r={14} /></g>
          <text x={389} y={142} textAnchor="middle" fontSize={10} fontWeight="700" fill={SUB}>nobody was doing this by hand</text>
        </g>
        <g style={fx("ld-rise", 0.6)}>
          <Caption cx={260} y={182} text="The test is not whether it looks impressive." />
          <Caption cx={260} y={202} text="It is whether somebody was doing that work by hand yesterday." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L2 · the five states, built before the feature works ────────────────── */
function FiveStatesDiagram() {
  const states = [
    { x: 8,   label: "idle",     sub: "waiting for you", c: "#94a3b8" },
    { x: 110, label: "thinking", sub: "3 seconds",       c: MODEL },
    { x: 212, label: "done",     sub: "here it is",      c: OPEN_GREEN },
    { x: 314, label: "wrong",    sub: "undo it",         c: GUARD },
    { x: 416, label: "failed",   sub: "carry on anyway", c: COVER_RED },
  ];
  return (
    <Frame w={520} h={212}>
      <svg viewBox="0 0 520 212" width="100%" height="100%" className="absolute inset-0">
        {states.map((s, i) => (
          <g key={s.label} style={fx("ld-pop", i * 0.12)}>
            <Box x={s.x} y={54} w={88} h={54} label={s.label} sub={s.sub} color={s.c} />
            {i < states.length - 1 && <g style={fx("ld-flow", 0.08 + i * 0.12)}><HArrow x1={s.x + 92} x2={s.x + 106} y={81} /></g>}
          </g>
        ))}
        <g style={fx("ld-rise", 0.66)}>
          <rect x={220} y={126} width={284} height={26} rx={13} fill="#fdf2e6" stroke={GUARD} strokeWidth={1.4} />
          <text x={362} y={143} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={INK}>
            three of these are not the happy path
          </text>
        </g>
        <g style={fx("ld-rise", 0.78)}>
          <Caption cx={260} y={178} text="Build all five before the feature works, with the model stubbed out." />
          <Caption cx={260} y={196} text="A loading state written afterwards is a loading state nobody designed." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L3 · what one eval case is ──────────────────────────────────────────── */
function EvalCaseDiagram() {
  return (
    <Frame w={520} h={236}>
      <svg viewBox="0 0 520 236" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          <text x={16} y={22} fontSize={10.5} fontWeight="800" fill={SUB}>ONE CASE</text>
          <rect x={16} y={30} width={488} height={112} rx={10} fill="#ffffff" stroke={CASE} strokeWidth={2} />
        </g>
        <g style={fx("ld-rise", 0.14)}>
          <text x={34} y={54} fontSize={10.5} fontWeight="800" fill={CASE}>input</text>
          <text x={110} y={54} fontSize={11} fontWeight="700" fill={INK} fontFamily="ui-monospace, monospace">&quot;milk eggs, call gran, bins tues&quot;</text>
        </g>
        <g style={fx("ld-rise", 0.26)}>
          <text x={34} y={86} fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>good</text>
          <text x={110} y={80} fontSize={11} fontWeight="700" fill={INK}>a title, three bullets, one action</text>
          <text x={110} y={96} fontSize={10} fontWeight="700" fill={SUB}>and &quot;gran&quot; is still in it</text>
        </g>
        <g style={fx("ld-rise", 0.38)}>
          <text x={34} y={122} fontSize={10.5} fontWeight="800" fill={COVER_RED}>bad</text>
          <text x={110} y={116} fontSize={11} fontWeight="700" fill={INK}>a paragraph, or five bullets</text>
          <text x={110} y={132} fontSize={10} fontWeight="700" fill={SUB}>or it quietly drops the bins</text>
        </g>
        <g style={fx("ld-rise", 0.54)}>
          <Caption cx={260} y={172} text="You write this BEFORE you tune anything." />
          <Caption cx={260} y={192} text="Tuning against your own impressions is how teams fool themselves." />
        </g>
        <g style={fx("ld-pop", 0.68)}>
          <rect x={150} y={204} width={220} height={24} rx={12} fill="#fff4e6" stroke={CASE} strokeWidth={1.4} />
          <text x={260} y={220} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={INK}>ten of these is a suite</text>
        </g>
      </svg>
    </Frame>
  );
}

/* ── L4 · four graders, four ways to be fooled ───────────────────────────── */
function FourGradersDiagram() {
  const rows = [
    { y: 44,  name: "exact match", note: "one comma and it fails",           tone: COVER_RED },
    { y: 86,  name: "contains",    note: "passes anything with the word in", tone: GUARD },
    { y: 128, name: "a rubric",    note: "what a human would check",         tone: OPEN_GREEN },
    { y: 170, name: "model judge", note: "scales, and is wrong the same way", tone: MODEL },
  ];
  return (
    <Frame w={520} h={232}>
      <svg viewBox="0 0 520 232" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          <text x={16} y={26} fontSize={10.5} fontWeight="800" fill={SUB}>THE SAME OUTPUT, GRADED FOUR WAYS</text>
        </g>
        {rows.map((r, i) => (
          <g key={r.name} style={fx("ld-rise", 0.1 + i * 0.12)}>
            <rect x={16} y={r.y} width={150} height={32} rx={8} fill={r.tone} />
            <text x={91} y={r.y + 21} textAnchor="middle" fontSize={11.5} fontWeight="800" fill="#ffffff">{r.name}</text>
            <text x={182} y={r.y + 21} fontSize={11} fontWeight="700" fill={SUB}>{r.note}</text>
          </g>
        ))}
        <g style={fx("ld-rise", 0.7)}>
          <Caption cx={260} y={216} text="Pick one per case, and be able to say why. None of them is neutral." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L5 · the pass rate, and why the failures are the interesting part ───── */
function PassRateDiagram() {
  const cells = Array.from({ length: 12 }, (_, i) => ({ ok: ![2, 5, 6, 9].includes(i), i }));
  return (
    <Frame w={520} h={232}>
      <svg viewBox="0 0 520 232" width="100%" height="100%" className="absolute inset-0">
        {cells.map((c) => {
          const x = 20 + (c.i % 6) * 54;
          const y = 40 + Math.floor(c.i / 6) * 50;
          return (
            <g key={c.i} style={fx("ld-pop", c.i * 0.05)}>
              <rect x={x} y={y} width={44} height={38} rx={8} fill={c.ok ? "#e9f7ef" : "#fdeaea"}
                stroke={c.ok ? OPEN_GREEN : COVER_RED} strokeWidth={1.6} />
              <g style={fx("ld-pop", 0.3 + c.i * 0.05)}><Mark cx={x + 22} cy={y + 19} ok={c.ok} r={9} /></g>
            </g>
          );
        })}
        <g style={fx("ld-pop", 0.72)}>
          <rect x={360} y={44} width={140} height={80} rx={12} fill={INK} />
          <text x={430} y={82} textAnchor="middle" fontSize={26} fontWeight="800" fill="#ffffff">67%</text>
          <text x={430} y={102} textAnchor="middle" fontSize={10} fontWeight="700" fill="#cbd5e1">2 of 3 passed</text>
        </g>
        <g style={fx("ld-rise", 0.84)}>
          <rect x={360} y={134} width={140} height={44} rx={10} fill="#fdeaea" stroke={COVER_RED} strokeWidth={1.6} />
          <text x={430} y={152} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>the 1 that failed</text>
          <text x={430} y={168} textAnchor="middle" fontSize={9.5} fontWeight="700" fill={SUB}>this is the useful half</text>
        </g>
        <g style={fx("ld-rise", 0.92)}>
          <Caption cx={260} y={208} text="A number is not the point. Read the failures and group them:" />
          <Caption cx={260} y={226} text="one prompt problem, one odd input, or one grader that is simply wrong." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L6 · a change has to beat the WOBBLE ────────────────────────────────
 * These are the numbers the CHILD computes in the same lesson, from the real
 * recordings embedded in their starter code: 5, 4 and 5 out of 6, three
 * identical runs of one prompt. An earlier draft of this figure showed a tidy
 * 67 -> 50 -> 83 regression that no recording supported, and then percentages
 * from a larger sample than the child ever sees. Same measurement, one scale. */
/** `ask`: the form for the page read BEFORE the child scores the runs — the
 *  same three runs, unscored, so the page sets the question instead of
 *  answering it. The scored form is the debrief, on a later page. */
function RegressionDiagram({ ask = false }: { ask?: boolean }) {
  const runs = [
    { x: 30,  kept: 5, label: "run 1" },
    { x: 118, kept: 4, label: "run 2" },
    { x: 206, kept: 5, label: "run 3" },
  ];
  const H = (k: number) => Math.round((k / 6) * 78);
  return (
    <Frame w={520} h={240}>
      <svg viewBox="0 0 520 240" width="100%" height="100%" className="absolute inset-0">
        <text x={150} y={26} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={SUB}>THE SAME PROMPT, NOTHING CHANGED</text>
        <line x1={20} y1={152} x2={290} y2={152} stroke="#cbd5e1" strokeWidth={1.5} />
        {runs.map((r, i) => (
          <g key={r.label} style={fx("ld-rise", i * 0.14)}>
            {ask ? (
              <>
                <rect x={r.x} y={152 - H(6)} width={62} height={H(6)} rx={7} fill="none" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" />
                <text x={r.x + 31} y={152 - H(3)} textAnchor="middle" fontSize={20} fontWeight="800" fill={SUB}>?</text>
              </>
            ) : (
              <>
                <rect x={r.x} y={152 - H(r.kept)} width={62} height={H(r.kept)} rx={7} fill="#94a3b8" />
                <text x={r.x + 31} y={152 - H(r.kept) - 8} textAnchor="middle" fontSize={13} fontWeight="800" fill={INK}>{r.kept} of 6</text>
              </>
            )}
            <text x={r.x + 31} y={170} textAnchor="middle" fontSize={10} fontWeight="800" fill={SUB}>{r.label}</text>
          </g>
        ))}
        {ask ? (
          <g style={fx("ld-rise", 0.5)}>
            <text x={400} y={96} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>Same prompt.</text>
            <text x={400} y={114} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>Same notes.</text>
            <text x={400} y={132} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>Same code.</text>
            <Caption cx={260} y={210} text="Before you score them: will all three runs get the same number?" />
          </g>
        ) : (<>
        <g style={fx("ld-pop", 0.5)}>
          <rect x={20} y={152 - H(5)} width={270} height={H(5) - H(4)} fill={GUARD} opacity={0.28} />
          <text x={155} y={186} textAnchor="middle" fontSize={10} fontWeight="800" fill={INK}>one whole case of wobble</text>
        </g>

        <g style={fx("ld-rise", 0.62)}>
          <text x={412} y={26} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={SUB}>YOUR NEW PROMPT</text>
          <rect x={372} y={152 - H(5)} width={80} height={H(5)} rx={7} fill={MODEL} />
          <text x={412} y={152 - H(5) - 8} textAnchor="middle" fontSize={13} fontWeight="800" fill={INK}>5 of 6</text>
          <text x={412} y={170} textAnchor="middle" fontSize={10} fontWeight="800" fill={SUB}>v2</text>
        </g>
        <g style={fx("ld-pop", 0.78)}>
          <rect x={352} y={182} width={120} height={24} rx={12} fill="#fdeaea" stroke={COVER_RED} strokeWidth={1.4} />
          <text x={412} y={198} textAnchor="middle" fontSize={10} fontWeight="800" fill={COVER_RED}>inside the wobble</text>
        </g>
        <g style={fx("ld-rise", 0.88)}>
          <Caption cx={260} y={228} text="5 is not better than 4. It is the same prompt on a different day." />
        </g>
        </>)}
      </svg>
    </Frame>
  );
}

/* ── L7 · what one user costs you ────────────────────────────────────────── */
/** `ask`: the form for the page read BEFORE the child builds monthly_cost() —
 *  only the price of one call is given; every number they will work out is a
 *  question mark. The filled form is the debrief, on a later page. */
function CostModelDiagram({ ask = false }: { ask?: boolean }) {
  // Arithmetic checked, because this figure was wrong by 4.3x: "1 user" was
  // already the monthly number and the last box multiplied by 4.3 a second
  // time. 0.0004 x 8 = 0.0032 a week; x 4.3 = 0.0138 a month; x 30 = 0.41.
  const steps = [
    { x: 16,  label: "1 call",        val: "$0.0004" },
    { x: 148, label: "8 a week",      val: "$0.0032" },
    { x: 280, label: "1 user, a month", val: "$0.014" },
    { x: 412, label: "30 users",      val: "$0.41" },
  ];
  return (
    <Frame w={520} h={220}>
      <svg viewBox="0 0 520 220" width="100%" height="100%" className="absolute inset-0">
        {steps.map((s, i) => (
          <g key={s.label}>
            <g style={fx("ld-rise", i * 0.13)}>
              <rect x={s.x} y={52} width={92} height={62} rx={10} fill="#ffffff" stroke={YOU} strokeWidth={1.8} />
              <text x={s.x + 46} y={76} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={SUB}>{s.label}</text>
              <text x={s.x + 46} y={98} textAnchor="middle" fontSize={13} fontWeight="800" fill={ask && i > 0 ? SUB : INK}>{ask && i > 0 ? "?" : s.val}</text>
            </g>
            {i < steps.length - 1 && (
              <g style={fx("ld-flow", 0.08 + i * 0.13)}><HArrow x1={s.x + 96} x2={s.x + 128} y={83} /></g>
            )}
          </g>
        ))}
        <g style={fx("ld-rise", 0.62)}>
          <rect x={92} y={136} width={336} height={30} rx={15} fill="#f3eefe" stroke={YOU} strokeWidth={1.4} />
          <text x={260} y={156} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>
            {ask ? "and for a class of thirty?" : "about 41 cents a month for a class of thirty"}
          </text>
        </g>
        <g style={fx("ld-rise", 0.76)}>
          {ask
            ? <Caption cx={260} y={196} text="Only the first box is given. You work out the rest in the next step." />
            : <Caption cx={260} y={196} text="Nobody hands you this number. You work it out from your own usage." />}
        </g>
      </svg>
    </Frame>
  );
}

/* ── L7 · the cheaper model, and what it actually costs you ──────────────── */
function TradeDiagram() {
  return (
    <Frame w={520} h={224}>
      <svg viewBox="0 0 520 224" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          <rect x={26} y={40} width={200} height={104} rx={12} fill="#ffffff" stroke={MODEL} strokeWidth={2} />
          <text x={126} y={32} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={SUB}>the bigger model</text>
          <text x={126} y={78} textAnchor="middle" fontSize={24} fontWeight="800" fill={INK}>83%</text>
          <text x={126} y={104} textAnchor="middle" fontSize={12} fontWeight="800" fill={SUB}>$0.014 / user / month</text>
          <text x={126} y={126} textAnchor="middle" fontSize={10} fontWeight="700" fill={SUB}>2.1s a call</text>
        </g>
        <g style={fx("ld-rise", 0.18)}>
          <rect x={294} y={40} width={200} height={104} rx={12} fill="#ffffff" stroke={GUARD} strokeWidth={2} />
          <text x={394} y={32} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={SUB}>the cheaper model</text>
          <text x={394} y={78} textAnchor="middle" fontSize={24} fontWeight="800" fill={INK}>75%</text>
          <text x={394} y={104} textAnchor="middle" fontSize={12} fontWeight="800" fill={SUB}>$0.002 / user / month</text>
          <text x={394} y={126} textAnchor="middle" fontSize={10} fontWeight="700" fill={SUB}>0.9s a call</text>
        </g>
        <g style={fx("ld-pop", 0.44)}>
          <rect x={186} y={154} width={148} height={26} rx={13} fill={INK} />
          <text x={260} y={172} textAnchor="middle" fontSize={11} fontWeight="800" fill="#ffffff">8 points, for 7x the price</text>
        </g>
        <g style={fx("ld-rise", 0.62)}>
          <Caption cx={260} y={202} text="A decision now, not a guess. Your suite is what made it sayable." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L8 · the day the model is wrong in front of a real user ─────────────── */
function FallbackDiagram() {
  const modes = [
    { y: 40,  label: "API down",        fix: "say so, let them type it themselves" },
    { y: 84,  label: "too slow",        fix: "time it out, keep the old answer" },
    { y: 128, label: "garbage back",    fix: "refuse it, offer a retry" },
    { y: 172, label: "wrong, but neat", fix: "show it as a draft they can undo" },
  ];
  return (
    <Frame w={520} h={238}>
      <svg viewBox="0 0 520 238" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          <text x={16} y={26} fontSize={10.5} fontWeight="800" fill={SUB}>FOUR WAYS IT BREAKS, AND THE USER STILL FINISHES</text>
        </g>
        {modes.map((m, i) => (
          <g key={m.label}>
            <g style={fx("ld-rise", 0.08 + i * 0.12)}>
              <rect x={16} y={m.y} width={132} height={32} rx={8} fill="#fdeaea" stroke={COVER_RED} strokeWidth={1.6} />
              <text x={82} y={m.y + 21} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>{m.label}</text>
            </g>
            <g style={fx("ld-flow", 0.14 + i * 0.12)}><HArrow x1={152} x2={180} y={m.y + 16} /></g>
            <g style={fx("ld-rise", 0.2 + i * 0.12)}>
              <rect x={186} y={m.y} width={276} height={32} rx={8} fill="#e9f7ef" stroke={OPEN_GREEN} strokeWidth={1.4} />
              <text x={200} y={m.y + 21} fontSize={10.5} fontWeight="700" fill={INK}>{m.fix}</text>
            </g>
            <g style={fx("ld-pop", 0.3 + i * 0.12)}><Mark cx={482} cy={m.y + 16} ok r={9} /></g>
          </g>
        ))}
        <g style={fx("ld-rise", 0.72)}>
          <Caption cx={260} y={224} text="The feature has to be usable on the day the model is not." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── L9 · the results panel: the half nobody publishes ───────────────────── */
function ResultsPanelDiagram() {
  const lines = [
    { label: "what it does",    val: "tidies a messy note" },
    { label: "tested on",       val: "10 real notes" },
    { label: "pass rate",       val: "67%" },
    { label: "where it fails",  val: "long notes, and lists with dates" },
    { label: "what it costs",   val: "$0.014 per user per month" },
  ];
  return (
    <Frame w={520} h={238}>
      <svg viewBox="0 0 520 238" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          <rect x={70} y={22} width={380} height={168} rx={12} fill="#ffffff" stroke={INK} strokeWidth={2} />
          <text x={260} y={48} textAnchor="middle" fontSize={13} fontWeight="800" fill={INK}>NoteTidy — results</text>
          <line x1={92} y1={58} x2={428} y2={58} stroke="#e2e8f0" strokeWidth={1.4} />
        </g>
        {lines.map((l, i) => (
          <g key={l.label} style={fx("ld-rise", 0.12 + i * 0.1)}>
            <text x={92} y={84 + i * 22} fontSize={10.5} fontWeight="800" fill={SUB}>{l.label}</text>
            <text x={228} y={84 + i * 22} fontSize={11} fontWeight="700"
              fill={l.label === "where it fails" ? COVER_RED : INK}>{l.val}</text>
          </g>
        ))}
        <g style={fx("ld-rise", 0.8)}>
          <Caption cx={260} y={210} text="The failures go on it too. Written for the person using it," />
          <Caption cx={260} y={228} text="not for a marker." />
        </g>
      </svg>
    </Frame>
  );
}

/* ── the SPINE · the product growing, one piece per stretch of the module ──
 * Module 7's ghosted-boxes spine is the one design bet that worked, so it
 * carries over. Here the thing being built is a product: a feature, a suite
 * that measures it, numbers published honestly, and two real users. */
function Spine({ stage }: { stage: 2 | 3 | 6 | 10 }) {
  const on = (need: number) => stage >= need;
  const ghost = (need: number) => (on(need) ? 1 : 0.28);
  const parts: { need: 2 | 3 | 6 | 10; x: number; label: string; sub: string; color: string }[] = [
    { need: 2,  x: 16,  label: "your feature", sub: "lesson 2",  color: YOU },
    { need: 3,  x: 148, label: "a suite",      sub: "lesson 3",  color: CASE },
    { need: 6,  x: 280, label: "a score",      sub: "lesson 6",  color: MODEL },
    { need: 10, x: 412, label: "two users",    sub: "lesson 10", color: OPEN_GREEN },
  ];
  const done: Record<number, string> = { 2: "it runs", 3: "10 real cases", 6: "and it held", 10: "without you" };
  return (
    <Frame w={520} h={210}>
      <svg viewBox="0 0 520 210" width="100%" height="100%" className="absolute inset-0">
        {parts.map((p, i) => (
          <g key={p.label}>
            <g opacity={ghost(p.need)} style={on(p.need) ? fx("ld-pop", i * 0.12) : undefined}>
              <Box x={p.x} y={58} w={92} h={54} label={p.label}
                sub={on(p.need) ? done[p.need] : p.sub} color={p.color} dashed={!on(p.need)} />
            </g>
            {i < parts.length - 1 && (
              <g opacity={ghost(parts[i + 1].need)}>
                <HArrow x1={p.x + 96} x2={p.x + 128} y={85} color={on(parts[i + 1].need) ? "#64748b" : "#cbd5e1"} />
              </g>
            )}
          </g>
        ))}
        <g style={fx("ld-rise", 0.6)}>
          <Caption
            cx={260}
            y={162}
            text={
              stage === 2  ? "Anyone can add an AI feature. The rest of this module is proving yours works."
              : stage === 3 ? "You have cases now. Nothing is measured until you run them."
              : stage === 6 ? "A number you can defend, and a change you can refuse."
              : "Two people used it without you, and the numbers were on the page."
            }
          />
        </g>
      </svg>
    </Frame>
  );
}

export const PRODUCT_DIAGRAMS: Record<string, ComponentType> = {
  "m8-decoration": DecorationDiagram,
  "m8-five-states": FiveStatesDiagram,
  "m8-eval-case": EvalCaseDiagram,
  "m8-four-graders": FourGradersDiagram,
  "m8-pass-rate": PassRateDiagram,
  "m8-regression": RegressionDiagram,
  "m8-regression-ask": () => <RegressionDiagram ask />,
  "m8-cost-model": CostModelDiagram,
  "m8-cost-model-ask": () => <CostModelDiagram ask />,
  "m8-trade": TradeDiagram,
  "m8-fallback": FallbackDiagram,
  "m8-results-panel": ResultsPanelDiagram,
  "m8-spine-2": () => <Spine stage={2} />,
  "m8-spine-3": () => <Spine stage={3} />,
  "m8-spine-6": () => <Spine stage={6} />,
  "m8-spine-10": () => <Spine stage={10} />,
};
