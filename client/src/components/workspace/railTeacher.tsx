/**
 * The teacher's brief on a rail step card (Suneet 2026-11-13, from the classroom platform's lesson-flow card:
 * "on hover, the chips expand below, and show teacher text for this step ... a couple of points to help the
 * teacher"; no difficulty level, no Mark done).
 *
 * TEACHERS ONLY: the caller passes a brief only for a verified teacher (never a /play student session).
 * Everything in it is the lesson's own data, nothing new is authored:
 *   minutes  ← task.estimatedMinutes
 *   teaches  ← task.teacherKey.teaches (the 🗝️ key's one line)
 *   points   ← task.teacherPoints (two short lines, authored from the note), else the note's first sentences
 *              (the opening "Four minutes." is the time, shown apart)
 */
import type { LessonTask } from "./LessonSidebar";

export type TeacherBrief = { minutes?: number; teaches?: string; points: string[] };

/** "Four minutes." / "Five minutes on the call, paper only." — the note's opening time sentence */
const TIME_SENTENCE = /^(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+minutes?\b/i;

/** a teacher note as sentences: a full stop, ? or ! (or one closing a quote) followed by a space and a capital,
 *  a digit, a quote or a bracket. Never inside a quote: “This one? This one?” is one sentence. */
export function noteSentences(note: string): string[] {
  const text = note.replace(/\s+/g, " ").trim();
  const out: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "“") depth++;
    else if (c === "”") depth = Math.max(0, depth - 1);
    if (depth > 0 || text[i + 1] !== " " || !/[A-Z0-9“"(]/.test(text[i + 2] ?? "")) continue;
    if (/[.!?]/.test(c) || (c === "”" && /[.!?]/.test(text[i - 1] ?? ""))) { out.push(text.slice(start, i + 1).trim()); start = i + 2; }
  }
  if (start < text.length) out.push(text.slice(start).trim());
  return out.filter(Boolean);
}
/** too short to help as a point on its own ("Paper only.", "Cheer first."); a counted step ("Two: press
 *  Teach.") is kept, it belongs to its list */
const tooShort = (s: string) => s.length < 20 && !/^(one|two|three|four|five|six|step \d+|slide \d+)\s*:/i.test(s);

/** the brief for one step, or null when the step has nothing for a teacher: the same on the step the class is on
 *  and on hover (Suneet 2026-11-13: the format we decided, no per-slide "Now" / "Watch") */
export function teacherBriefOf(task: LessonTask, maxPoints = 2): TeacherBrief | null {
  const t = task as LessonTask & { estimatedMinutes?: number; teacherNote?: string; teacherKey?: { teaches?: string }; teacherPoints?: string[] };
  if (t.teacherPoints?.length) return { minutes: t.estimatedMinutes, teaches: t.teacherKey?.teaches, points: t.teacherPoints.slice(0, maxPoints) };
  const sentences = noteSentences(t.teacherNote ?? "");
  // the time is shown on its own; a time sentence that carries more ("Five minutes on the call, paper only.")
  // keeps its words after the time
  const points = sentences.flatMap((s, i) => {
    // "Cheer first. Then read each big idea…": with the short one skipped, its "Then" has nothing to follow
    if (i > 0 && tooShort(sentences[i - 1]) && /^Then\s/.test(s)) s = s.charAt(5).toUpperCase() + s.slice(6);
    if (i > 0 || !TIME_SENTENCE.test(s)) return tooShort(s) ? [] : [s];
    // what the time sentence says beside the time ("on the call, paper only") is an aside: kept only when it
    // is a real instruction
    const rest = s.replace(TIME_SENTENCE, "").replace(/^[\s,;:]+/, "").trim();
    return rest.length >= 25 ? [rest.charAt(0).toUpperCase() + rest.slice(1)] : [];
  }).slice(0, maxPoints);
  const teaches = t.teacherKey?.teaches;
  if (!points.length && !teaches) return null;
  return { minutes: t.estimatedMinutes, teaches, points };
}

const ORANGE = "#E8731A";

/** what the card shows under its row when open: what it teaches, then the numbered points */
export function TeacherBriefPanel({ brief }: { brief: TeacherBrief }) {
  return (
    // a hairline parts the brief from the row; no label (Suneet 2026-11-13: it takes space, the card says it)
    <div className="flex flex-col" style={{ gap: 10, margin: "4px 12px 12px", paddingTop: 10, borderTop: "1px solid #f0edf7" }}>
      {brief.teaches ? <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: "#4b5063", fontWeight: 600 }}>{brief.teaches}</p> : null}
      {brief.points.length ? (
        <ol className="flex flex-col" style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {brief.points.map((p, k) => (
            <li key={k} className="relative flex" style={{ gap: 10, paddingBottom: k < brief.points.length - 1 ? 10 : 0 }}>
              {/* the dotted thread between the numbers (the classroom platform's lesson-flow card) */}
              {k < brief.points.length - 1 ? <span aria-hidden className="absolute" style={{ left: 9, top: 22, bottom: 0, borderLeft: `1.5px dotted ${ORANGE}` }} /> : null}
              <span className="grid place-items-center rounded-full shrink-0 font-bold tabular-nums" style={{ width: 20, height: 20, fontSize: 11, color: ORANGE, border: `1.5px solid ${ORANGE}`, background: "#fff" }}>{k + 1}</span>
              <span style={{ fontSize: 13, lineHeight: 1.45, color: "#4b5063" }}>{p}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
