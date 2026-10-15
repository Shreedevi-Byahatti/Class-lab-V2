/* M8 D9 (migration 024): "Buddy checks to look at" on the room page.
 * The class teacher reads each SUBMITTED check and marks it "Looks right" or
 * "Let's talk". No score, no grade, nothing summed, no AI. The child sees the
 * mark as a plain status. Hidden when there is nothing to look at, and hidden
 * quietly when the buddy is not set up on this server (any failed read). */
import { useEffect, useState } from "react";
import { apiReviewBuddyCheck, apiRoomBuddyChecks, type BuddyReviewMark, type RoomBuddyCheck } from "@/lib/api";
import { CHECK_REASON_LABEL } from "@/lib/buddy/options";

/** The lesson's own words, so the teacher and the child name verdicts the same
 *  way ("In the notes" read as "mentioned", which a contradicted claim also is). */
const VERDICT: Record<RoomBuddyCheck["verdict"], string> = {
  supported: "Supported (a note says the same)",
  contradicted: "Contradicted (a note says the opposite)",
  "not-in-notes": "Not in the notes",
};
const MARKS: { id: BuddyReviewMark; label: string }[] = [
  { id: "looks-right", label: "✓ Looks right" },
  { id: "lets-talk", label: "💬 Let's talk" },
];

export function BuddyChecksPanel({ roomId }: { roomId: string }) {
  const [checks, setChecks] = useState<RoomBuddyCheck[] | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    apiRoomBuddyChecks(roomId).then((r) => { if (alive) setChecks(r.checks); }).catch(() => { if (alive) setChecks(null); });
    return () => { alive = false; };
  }, [roomId]);

  if (!checks || checks.length === 0) return null;

  const mark = async (c: RoomBuddyCheck, m: BuddyReviewMark) => {
    setSaving(c.factId); setFailed(null);
    try {
      const r = await apiReviewBuddyCheck(c.factId, m);
      setChecks((xs) => xs?.map((x) => (x.factId === c.factId ? { ...x, review: r.review } : x)) ?? xs);
    } catch {
      setFailed(c.factId);
    } finally {
      setSaving(null);
    }
  };

  return (
    <section className="mt-6 space-y-2" data-testid="buddy-checks">
      <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-subtext0)" }}>
        Buddy checks to look at
      </div>
      <p className="text-[12px]" style={{ color: "var(--ctp-overlay0)" }}>
        Each child checked one thing their study buddy said against the notes. Read it and mark it. There is no score.
      </p>
      {checks.map((c) => (
        <div key={c.factId} className="rounded-lg p-3" data-testid={`buddy-check-${c.factId}`}
             style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
          <div className="flex items-baseline justify-between gap-3">
            <div className="text-[14px] font-semibold" style={{ color: "var(--ctp-text)" }}>{c.studentName}</div>
            <div className="text-[11px]" style={{ color: "var(--ctp-overlay0)" }}>{new Date(c.createdAt).toLocaleDateString()}</div>
          </div>
          <div className="mt-2 text-[13px]" style={{ color: "var(--ctp-text)" }}>
            <span style={{ color: "var(--ctp-subtext0)" }}>What the buddy said: </span>
            {/* removed by the 30-day rule OR by a teacher: the panel cannot tell which, so it says neither */}
            {c.textRemoved ? <em style={{ color: "var(--ctp-overlay0)" }}>the words were removed</em> : `“${c.claim}”`}
          </div>
          <div className="mt-1 text-[13px]" style={{ color: "var(--ctp-text)" }}>
            <span style={{ color: "var(--ctp-subtext0)" }}>The child decided: </span><b>{VERDICT[c.verdict]}</b>
          </div>
          {c.evidence.length > 0 && (
            <ul className="mt-1 text-[12px] list-none pl-0" style={{ color: "var(--ctp-subtext0)" }}>
              {c.evidence.map((e) => <li key={e.id}><b>{e.id}</b> {e.text ?? "(note not found)"}</li>)}
            </ul>
          )}
          {c.reasonId && c.reasonId in CHECK_REASON_LABEL && (
            <div className="mt-1 text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>
              Why: {CHECK_REASON_LABEL[c.reasonId as keyof typeof CHECK_REASON_LABEL]}
            </div>
          )}
          {c.reason && !c.textRemoved && (
            <div className="mt-1 text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>In their words: “{c.reason}”</div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {MARKS.map((m) => {
              const on = c.review?.mark === m.id;
              return (
                <button key={m.id} type="button" disabled={saving === c.factId} onClick={() => void mark(c, m.id)}
                        data-testid={`buddy-check-${c.factId}-${m.id}`} aria-pressed={on}
                        className="rounded-full px-3 py-1 text-[12px] font-semibold transition-colors"
                        style={{
                          border: `1px solid ${on ? "var(--ctp-mauve)" : "var(--ctp-surface1)"}`,
                          backgroundColor: on ? "var(--ctp-mauve)" : "transparent",
                          color: on ? "var(--ctp-base)" : "var(--ctp-text)",
                        }}>
                  {m.label}
                </button>
              );
            })}
            {!c.review && <span className="text-[11px]" style={{ color: "var(--ctp-overlay0)" }}>Not looked at yet</span>}
            {failed === c.factId && <span className="text-[11px]" style={{ color: "var(--ctp-red)" }}>Could not save. Try again.</span>}
          </div>
        </div>
      ))}
    </section>
  );
}
