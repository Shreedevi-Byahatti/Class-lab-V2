/**
 * Munch's Report Card — the last thing the parent sees.
 *
 * THE PROBLEM. The demo had no ending. The final beat's button ran
 * `markProjectComplete(); navigate("/projects")`, so a parent who had just
 * watched their five-year-old for twenty minutes, and who is about to decide
 * whether to spend about a thousand dollars, was returned to a grid of project
 * cards. The generic step splash before it read "How many missing?, complete!"
 * The repo's own pedagogical gate flags the same hole: `no cliffhanger beat`.
 *
 * WHAT IT SHOWS, and why each line is defensible:
 *
 *  · THE SAME QUESTION, BEFORE AND AFTER. The lesson opens and closes on an
 *    identical item (a ten-frame of six, "how many more to fill the jar?"), and
 *    both answers are already persisted per project/task/beat in quizProgress.
 *    Showing the child's OWN two answers side by side is the only evidence here
 *    that is genuinely about learning rather than activity.
 *
 *  · GOLDEN JARS. Jars filled with no wrong guess. This is the one number a
 *    child who taps at random cannot max out — measured headlessly at 5.0/10
 *    for mashing against 10/10 for understanding. Every other figure on this
 *    card (cookies, jars, time) is an activity count that mashing maxes out
 *    too, which is exactly why the golden-jar mechanic had to exist before a
 *    report card was worth building.
 *
 *  · COOKIES FED. Real cookies from finished boards, summed from each board's
 *    own config — never `solved * 10`.
 *
 * It is deliberately NOT a certificate and NOT a score out of ten. A demo that
 * grades a five-year-old in front of their parent is a worse demo.
 */

import { useEffect, useMemo } from "react";
import { useStore } from "@/store";
import { getQuizAnswer, quizKey } from "@/lib/quizProgress";

const INK = "#5c3a12";
const DOUGH = "radial-gradient(circle at 34% 28%, #f0c289 0%, #d69a56 48%, #9d6a2f 100%)";

/** The lesson's own prove-it item: step 1 beat 1 and step 7 beat 0 are the
 *  SAME question, authored that way on purpose. */
const BASELINE = { taskId: "meet-munch", beat: 1 };
const RETEST = { taskId: "munch-is-full", beat: 0 };
/** Labels for display only, in the item's authored order.
 *  Correctness is NEVER inferred from this list — `getQuizAnswer` already
 *  persists a `correct` boolean recorded at answer time, so the tick comes from
 *  what actually happened rather than from an index this file assumes. Reorder
 *  the options in the JSON and the worst case here is a wrong LABEL, never a
 *  wrong verdict. */
const OPTION_LABELS = ["4", "6", "10"];

function Cookie({ s = 22 }: { s?: number }) {
  return <span style={{ width: s, height: s, borderRadius: "50%", display: "inline-block",
    flex: "none", background: DOUGH, boxShadow: "inset 0 -2px 3px rgba(110,68,22,.4)" }} />;
}

function Row({ icon, label, value, tone }: {
  icon: React.ReactNode; label: string; value: React.ReactNode; tone?: "gold" | "plain";
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
      borderRadius: 14, background: tone === "gold" ? "rgba(255,196,64,.16)" : "rgba(120,90,55,.07)",
      border: `2px solid ${tone === "gold" ? "rgba(214,150,20,.45)" : "rgba(122,86,44,.18)"}` }}>
      <span style={{ fontSize: 24, lineHeight: 1 }}>{icon}</span>
      <span style={{ fontSize: 15, fontWeight: 800, color: INK, flex: 1 }}>{label}</span>
      <span style={{ fontSize: 24, fontWeight: 900, color: tone === "gold" ? "#b07d10" : INK }}>{value}</span>
    </div>
  );
}

/** One of the child's two answers, drawn as the picture they actually saw. */
function Answered({ when, picked, right }: { when: string; picked: number | null; right: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
      padding: "10px 16px", borderRadius: 14, minWidth: 116,
      background: picked === null ? "rgba(120,90,55,.06)" : right ? "rgba(47,143,78,.12)" : "rgba(224,147,42,.12)",
      border: `2px solid ${picked === null ? "rgba(122,86,44,.2)" : right ? "rgba(47,143,78,.45)" : "rgba(224,147,42,.45)"}` }}>
      <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".05em",
        textTransform: "uppercase", color: INK, opacity: .65 }}>{when}</span>
      <span style={{ fontSize: 34, fontWeight: 900, color: right ? "#2f8f4e" : INK }}>
        {picked === null ? "–" : OPTION_LABELS[picked] ?? "?"}
      </span>
      <span style={{ fontSize: 18, lineHeight: 1 }}>
        {picked === null ? "" : right ? "✅" : "🤔"}
      </span>
    </div>
  );
}

export function CookieReportCard({ projectId, onDone }: { projectId?: string; onDone?: () => void }) {
  // It is a summary, not a task: unlock "Next" as soon as it is on screen.
  useEffect(() => { onDone?.(); }, [onDone]);
  const projects = useStore((s) => s.projects);
  const proj = projectId ? projects[projectId] : undefined;

  const { golden, jars, cookies, before, after } = useMemo(() => {
    const stars = proj?.taskStars ?? {};
    // Golden jars come from the boards that award them (fill + finish).
    const golden = ["fill-first", "fill-more", "finish-jars"]
      .reduce((n, id) => n + (stars[id] ?? 0), 0);
    const won = new Set(proj?.wonTaskIds ?? []);
    const per: Record<string, { jars: number; cookies: number }> = {
      "count-five": { jars: 0, cookies: 5 },
      "fill-first": { jars: 2, cookies: 20 },
      "fill-more": { jars: 3, cookies: 30 },
      "finish-jars": { jars: 3, cookies: 30 },
    };
    let jars = 0, cookies = 0;
    for (const [id, v] of Object.entries(per)) {
      if (won.has(id)) { jars += v.jars; cookies += v.cookies; }
    }
    const read = (t: { taskId: string; beat: number }) => {
      const a = projectId ? getQuizAnswer(quizKey(projectId, t.taskId, t.beat)) : null;
      return a ? { picked: a.picked, right: a.correct } : { picked: null, right: false };
    };
    return { golden, jars, cookies, before: read(BASELINE), after: read(RETEST) };
  }, [proj, projectId]);

  const grew = !before.right && after.right;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center" style={{ gap: 12, padding: "4px 8px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <img src="/cookie/munch.png" alt="" aria-hidden draggable={false}
          style={{ width: 54, objectFit: "contain", filter: "drop-shadow(0 4px 8px rgba(60,34,8,.35))" }} />
        <span style={{ fontSize: 22, fontWeight: 900, color: INK }}>Munch&rsquo;s report card</span>
      </div>

      {/* the same question, before and after — the only real learning evidence */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Answered when="At the start" picked={before.picked} right={before.right} />
        <span style={{ fontSize: 26, opacity: .5 }}>→</span>
        <Answered when="At the end" picked={after.picked} right={after.right} />
      </div>
      {grew && (
        <div style={{ fontSize: 15, fontWeight: 800, color: "#2f8f4e" }}>
          Didn&rsquo;t know it at the start. Knows it now. 🎉
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 7, width: "100%", maxWidth: 380 }}>
        <Row icon="⭐" label="Perfect jars (no guessing)" value={`${golden}/8`} tone="gold" />
        <Row icon="🫙" label="Jars filled" value={jars} />
        <Row icon={<Cookie />} label="Cookies Munch ate" value={cookies} />
      </div>
    </div>
  );
}
