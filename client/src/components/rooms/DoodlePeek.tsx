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
import { doodleBench } from "./doodleBench";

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

export function DoodlePeek({ extra, taskId, live = true, carry, hideTries = false }: {
  extra?: Record<string, unknown> | null;
  taskId: string | null;
  live?: boolean;
  /** the child's other Teach the Machine lessons, from the room route */
  carry?: Record<string, { doodle?: unknown } | undefined>;
  /** a Sorting Yard code step: its runs are not ledger trials (their record is the "Sorting Yard" board note), so "No tries
   *  recorded" would contradict it */
  hideTries?: boolean;
}) {
  const ledger = (extra?.doodle as DoodleLedger | undefined) ?? undefined;
  const view = useMemo(() => doodleBench(ledger, taskId, carry), [ledger, taskId, carry]);

  if (!view || view.saved === 0) {
    return (
      <div
        className="rounded-lg flex items-center justify-center text-center text-[12px] px-4"
        style={{ height: 520, background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-overlay0)" }}
      >
        Nothing drawn in this lesson yet. The step list on the left is live.
      </div>
    );
  }

  return (
    <div className="rounded-lg p-3 overflow-y-auto" style={{ height: 520, background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
      <div className="flex items-center gap-2 flex-wrap mb-3">
        <span className="text-[13px] font-extrabold" style={{ color: INK }}>🧠 Picture learner</span>
        <span
          className="text-[11px] px-2 py-0.5 rounded font-bold"
          style={{ background: view.taught === "child" ? "#d1fae5" : "var(--ctp-surface0)", color: view.taught === "child" ? "#065f46" : "var(--ctp-overlay1)" }}
        >
          {view.taught === "child" ? "They taught it in this lesson"
            : view.taught === "earlier" ? "Taught in an earlier lesson"
            : view.taught === "prepared" ? "Using Concy's ready-made model"
            : "Not taught in this lesson"}
        </span>
        <span className="text-[11px]" style={{ color: MUTED }}>
          {view.trained} of their drawings in trays
          {view.tests > 0 ? ` · ${view.tests} test drawing${view.tests > 1 ? "s" : ""}` : ""}
          {view.guests > 0 ? ` · ${view.guests} from guests` : ""}
        </span>
      </div>
      {!live && (
        <div className="text-[10.5px] italic mb-2" style={{ color: "var(--ctp-overlay0)" }}>
          Their bench as it is now, not as it was on this step.
        </div>
      )}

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
      {view.preparedGroups.size > 0 && (
        <div className="flex flex-col gap-2 mb-3">
          {[...view.preparedGroups.entries()].map(([group, cards]) => (
            <div key={group} className="rounded-lg p-2" style={{ background: "var(--ctp-base)", border: "1px dashed var(--ctp-surface1)" }}>
              <div className="text-[12px] font-bold mb-1.5" style={{ color: MUTED }}>Concy's ready-made {group} cards · {cards.length}</div>
              <div className="flex flex-wrap gap-1.5">{cards.map((c) => <Card key={c.id} card={c} />)}</div>
            </div>
          ))}
        </div>
      )}

      {hideTries ? null : <div className="text-[12px] font-bold mb-1.5" style={{ color: INK }}>
        Tries on this step {view.trials.length ? `· ${view.trials.length}` : ""}
      </div>}
      {hideTries ? null : view.trials.length === 0 ? (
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
                  {t.role === "tried-before" ? " · a drawing they had tried before" : ""}
                  {t.role === "guest" ? " · a guest's drawing" : ""}
                  {t.role === "practice" ? " · practice card" : ""}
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
