/**
 * The teacher's live view of a child working the Teach the Machine bench.
 *
 * WHY THIS EXISTS. PeekPanel mirrors the student's BLOCKLY workspace. Lessons
 * 1-6 of this module have no Blockly at all — the child draws on a canvas
 * bench — so clicking a student's avatar during the one part of the class where
 * they work alone showed the teacher an empty Blockly canvas. That is the whole
 * job the teacher has during an independent puzzle, and it did not work for six
 * of ten lessons.
 *
 * Everything shown here is already on the server: saveProject spreads the whole
 * project row into the play payload (store.ts), so the doodle ledger rides
 * along in `student_progress.state` and arrives in PeekPanel's `extra`.
 *
 * HONEST LIMIT, stated on screen rather than papered over: `student_progress`
 * is per-project, so this is THIS lesson's ledger only. A model the child
 * taught in Lesson 2 is not in Lesson 3's row, so "taught" here means "taught
 * during this lesson". Cross-lesson gather is a server change that has not been
 * built (see docs/teach-the-machine-fix-plan.md).
 */
import { useMemo } from "react";
import type { DoodleCard, DoodleLedger, Judgment } from "@/lib/doodle/types";
import { PixelThumb, cardPixels } from "@/lib/blockly/stages/DoodleBenchKit";

const INK = "var(--ctp-text)";
const MUTED = "var(--ctp-subtext0)";

const JUDGED: Record<Judgment, string> = {
  "matches": "✅ used it",
  "not-what-i-drew": "✏️ corrected it",
  "neither": "🚫 said neither",
  "unclear": "🤷 not sure",
  "no-result": "⚠️ no result",
};

function Card({ card }: { card: DoodleCard }) {
  const px = useMemo(() => cardPixels(card), [card]);
  return <PixelThumb pixels={px} size={44} title={card.intendedClassId ?? "no group"} />;
}

export function DoodlePeek({ extra, taskId }: { extra?: Record<string, unknown> | null; taskId: string | null }) {
  const ledger = (extra?.doodle as DoodleLedger | undefined) ?? undefined;

  const view = useMemo(() => {
    if (!ledger) return null;
    const live = (ledger.cards ?? []).filter((c) => !c.retiredAt);
    const trained = live.filter((c) => c.drawnAs === "train");
    const groups = new Map<string, DoodleCard[]>();
    for (const c of trained) {
      const k = c.intendedClassId ?? "—";
      groups.set(k, [...(groups.get(k) ?? []), c]);
    }
    const trials = (ledger.trials ?? []).filter((t) => !taskId || t.taskId === taskId);
    const byId = new Map(live.map((c) => [c.id, c]));
    // Count the two kinds separately. "10 drawings saved" beside trays reading
    // 4 and 4 makes a teacher hunt for two she cannot see: they are the test
    // drawings, which by design never enter a tray.
    return { groups, trials, byId, taught: (ledger.modelVersions ?? []).length > 0,
             trained: trained.length, tests: live.length - trained.length, saved: live.length };
  }, [ledger, taskId]);

  if (!view || view.saved === 0) {
    return (
      <div
        className="rounded-lg flex items-center justify-center text-center text-[12px] px-4"
        style={{ height: 520, background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-overlay0)" }}
      >
        Nothing drawn in this lesson yet. The step list above is live.
      </div>
    );
  }

  return (
    <div className="rounded-lg p-3 overflow-y-auto" style={{ height: 520, background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
      <div className="flex items-center gap-2 flex-wrap mb-3">
        <span className="text-[13px] font-extrabold" style={{ color: INK }}>🧠 Picture learner</span>
        <span
          className="text-[11px] px-2 py-0.5 rounded font-bold"
          style={{ background: view.taught ? "#d1fae5" : "var(--ctp-surface0)", color: view.taught ? "#065f46" : "var(--ctp-overlay1)" }}
        >
          {view.taught ? "Taught in this lesson" : "Not taught in this lesson"}
        </span>
        <span className="text-[11px]" style={{ color: MUTED }}>
          {view.trained} in trays{view.tests > 0 ? ` · ${view.tests} test drawing${view.tests > 1 ? "s" : ""}` : ""}
        </span>
      </div>

      {view.groups.size > 0 && (
        <div className="flex flex-col gap-2 mb-3">
          {[...view.groups.entries()].map(([group, cards]) => (
            <div key={group} className="rounded-lg p-2" style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}>
              <div className="text-[12px] font-bold mb-1.5" style={{ color: INK }}>{group} tray · {cards.length}</div>
              <div className="flex flex-wrap gap-1.5">{cards.map((c) => <Card key={c.id} card={c} />)}</div>
            </div>
          ))}
        </div>
      )}

      <div className="text-[12px] font-bold mb-1.5" style={{ color: INK }}>
        Tries on this step {view.trials.length ? `· ${view.trials.length}` : ""}
      </div>
      {view.trials.length === 0 ? (
        <div className="text-[11.5px]" style={{ color: MUTED }}>No tries recorded on this step yet.</div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {view.trials.map((t) => {
            const card = t.cardId ? view.byId.get(t.cardId) : undefined;
            return (
              <div key={t.id} className="flex items-center gap-2 rounded-lg p-1.5" style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}>
                {card ? <Card card={card} /> : <span style={{ width: 44 }} />}
                <span className="text-[11.5px] font-semibold" style={{ color: MUTED }}>
                  guessed <b style={{ color: INK }}>{t.returned}</b> · {JUDGED[t.judgment] ?? t.judgment}
                  {t.role === "tried-before" ? " · tried before" : ""}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Say the boundary out loud rather than let a teacher read "not taught"
          as "this child has done nothing all module". */}
      <div className="text-[10.5px] mt-3" style={{ color: "var(--ctp-overlay0)" }}>
        This lesson's work only. Drawings and models from earlier lessons live in those lessons.
      </div>
    </div>
  );
}
