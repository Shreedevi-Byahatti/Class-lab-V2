/**
 * DoodleStudioActivity — a Teach the Machine L1-L5 board played in Studio (`stageType: "doodle"`,
 * `stageConfig.mode: "activity"`). Suneet 2026-11-12: a step that is ALL puzzle (at most a story picture
 * before it) moves to Studio; a step that mixes teaching slides with a board keeps it in LabConcepts.
 *
 * The board is the same ActivityFrame component LabConcepts plays, so it looks and behaves the same on both
 * tabs. This host gives it the Lab chrome every Studio board has (strip, title bar, band) and the
 * LabConcepts feedback strip directly above the band. No mentor in the band: Concy is LabChat only.
 */
import { useState, type ComponentType } from "react";
import { ActivityFeedbackContext, ActivityTitleContext, type ActivityHeading, type StripFeedback } from "@/components/concepts/ActivityFrame";
import { PLAY_STRIP, StripChip } from "@/components/concepts/ConceptBeats";
import { QuizLookContext } from "@/components/concepts/quizLook";
import { DOODLE_M8L1_ACTIVITIES } from "@/components/concepts/DoodleM8L1Activities";
import { DOODLE_M8L2_ACTIVITIES } from "@/components/concepts/DoodleM8L2Activities";
import { DOODLE_M8L3_ACTIVITIES } from "@/components/concepts/DoodleM8L3Activities";
import { DOODLE_M8L4_ACTIVITIES } from "@/components/concepts/DoodleM8L4Activities";
import { DOODLE_M8L5_ACTIVITIES } from "@/components/concepts/DoodleM8L5Activities";
import { DOODLE_M8L6_ACTIVITIES } from "@/components/concepts/DoodleM8L6Activities";
import { LabBoardBand, LabBoardStrip, LabBoardTitleBar } from "@/components/workspace/LabBoardChrome";
import { useRailClaimed } from "@/lib/railLive";
import { noteBoardPart, type BoardNote } from "@/lib/doodle/noteBoardPart";

type ActivityProps = { onDone: () => void; projectId?: string; boardNote?: BoardNote };
const ACTIVITIES: Record<string, ComponentType<ActivityProps>> = {
  ...DOODLE_M8L1_ACTIVITIES, ...DOODLE_M8L2_ACTIVITIES, ...DOODLE_M8L3_ACTIVITIES, ...DOODLE_M8L4_ACTIVITIES, ...DOODLE_M8L5_ACTIVITIES, ...DOODLE_M8L6_ACTIVITIES,
};

export function DoodleStudioActivity({ activity, projectId, taskId, onWin, onAdvance }: { activity: string; projectId: string; taskId?: string; onWin: () => void; onAdvance?: () => void }) {
  const [heading, setHeading] = useState<ActivityHeading | null>(null);
  const [feedback, setFeedback] = useState<StripFeedback>(null);
  const [done, setDone] = useState(false);
  // a board holding the rail (its TV there) means the rail is open with its footer on screen (SproutSidebar never
  // folds a claimed rail): that footer is then the one Next. Read only: this host never claims the rail itself.
  const rail = useRailClaimed();
  const Board = ACTIVITIES[activity];
  // the play strip, the one LabConcepts draws in Teach the Machine (the tiles' chips; a note is quiet)
  const tone = feedback ? PLAY_STRIP[feedback.tone] : null;
  const of = heading?.of ?? 1;
  return (
    // the play look: this frame's counter and band hint use the type scale (LabBoardChrome reads it)
    <QuizLookContext.Provider value="play">
    <div className="lab-frame" data-studio-activity={activity}>
      <LabBoardStrip count={of} at={done ? of : Math.max(0, (heading?.step ?? 1) - 1)} />
      {/* the board's parts sit right after its title, exactly where LabConcepts puts them (not in the status slot) */}
      <LabBoardTitleBar title={heading?.title} parts={heading ? { step: heading.step, of } : undefined} />
      <div className="relative flex-1 min-h-0" style={{ background: "#ffffff" }}>
        <ActivityTitleContext.Provider value={setHeading}>
          <ActivityFeedbackContext.Provider value={setFeedback}>
            {Board ? <Board projectId={projectId} onDone={() => { if (!done) { setDone(true); onWin(); } }}
                // what the child does on the board, for the teacher's live view (lib/doodle/noteBoardPart)
                boardNote={(title, facts) => noteBoardPart(projectId, taskId, title, facts)} />
              : <p className="absolute inset-0 m-auto h-fit text-center font-bold" style={{ fontSize: 16, color: "#b91c1c" }}>This board is missing ({activity}).</p>}
          </ActivityFeedbackContext.Provider>
        </ActivityTitleContext.Provider>
      </div>
      {/* the LabConcepts feedback strip, the same look, directly above the band */}
      <div className="w-full shrink-0 relative z-20" style={{ height: 0 }} aria-live="polite">
        {feedback && tone ? (
          <div role="status" data-feedback-strip={feedback.tone} className="absolute bottom-0 left-0 right-0 flex items-center gap-2.5 px-5 py-1.5" style={{ minHeight: 40, background: tone.bg, borderTop: `2px ${feedback.tone === "revealed" ? "dashed" : "solid"} ${tone.border}`, animation: "slide-up 0.14s ease both" }}>
            {feedback.tone === "note" ? <span className="text-[15px]" aria-hidden>{tone.icon}</span> : <StripChip tone={feedback.tone} />}
            <span className="text-[14px] font-bold leading-snug min-w-0" style={{ color: tone.ink, whiteSpace: "pre-line" }}>{feedback.text}</span>
          </div>
        ) : null}
      </div>
      {/* ONE primary call: with the rail on screen its footer is the Next (it turns green when this board is done),
          so the band does not offer a second one; with no rail (a narrow layout) the band's Next is the way on */}
      <LabBoardBand status={done ? "✓ Done" : undefined}
        forward={done ? (onAdvance && !rail ? { kind: "finish", label: "Next step →", onClick: onAdvance } : null) : { kind: "hint", label: "Give it a try" }} />
    </div>
    </QuizLookContext.Provider>
  );
}
