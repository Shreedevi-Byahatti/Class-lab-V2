import { FIRST_TEACHING_INTERACTIONS } from "./FirstTeachingStep";
import { AI02_N01_ACTIVITIES } from "./Ai02N01Activities";
import { AI02_N02_ACTIVITIES } from "./Ai02N02Activities";
import { AI02_N03_ACTIVITIES } from "./Ai02N03Activities";
import { DOODLE_TEACHING } from "./DoodleTeaching";
import { DoodlePictureLesson } from "./DoodlePictureLessons";
import { AssessmentIntro, StackSlide } from "./StackSlide";
// Blockly latches its stylesheet on the first inject(); injectBlockly() owns that
// ordering (and registers the scoped continuous-toolbox CSS) so no surface can
// inject before it. Never call Blockly.inject() directly — see lib/blockly/inject.ts.
import { injectBlockly } from "@/lib/blockly/inject";
import { Markdown as DocMarkdown } from "@/lib/markdown";

import type { ComponentType } from "react";
import { Fragment, createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as voice from "@/lib/voice";
import { setCurrentBeat, clearCurrentBeat } from "@/lib/reportContext";
import { useStore } from "@/store";
import { XP_AWARDS } from "@/lib/profile";
import { apiPlayEvent } from "@/lib/api";
import { isStudentSession } from "@/lib/studentSession";
import { quizKey, getQuizAnswer, saveQuizAnswer, type QuizAnswer } from "@/lib/quizProgress";
import { taskRevisionOf } from "@/lib/taskRevision";
import type { LessonTheoryBeat } from "@/components/workspace/LessonSidebar";
import { RecipeCard } from "@/components/concepts/RecipeCard";
import { StoryCaption } from "@/components/concepts/StoryCaption";
import { usesStandardSizes } from "@/lib/standardSizes";
import { Spinner8, ProbLine } from "@/components/concepts/ProbabilityDiagrams";
import { JOURNEY_ICONS, WcChampionsScene, Frame, TagPill, Caption, fx, INK, OPEN_GREEN } from "@/components/concepts/LessonDiagrams";
import { ALL_DIAGRAMS } from "@/components/concepts/diagramRegistry";
import { LearnBoard } from "./LearnBoard";
import { TowerLearnBoard } from "./TowerLearnBoard";
import { PlaceChart } from "./PlaceChart";
import { LESSON_INTERACTIONS } from "@/components/concepts/LessonInteractions";
import { PROBABILITY_INTERACTIONS } from "@/components/concepts/ProbabilityInteractions";
import { LINEAR_INTERACTIONS } from "@/components/concepts/LinearInteractions";
import { DOODLE_INTERACTIONS } from "@/components/concepts/DoodleInteractions";
import { DOODLE_M8L1_ACTIVITIES, FRAMED_ACTIVITIES as FRAMED_M8L1 } from "@/components/concepts/DoodleM8L1Activities";
import { DOODLE_M8L2_ACTIVITIES } from "@/components/concepts/DoodleM8L2Activities";
import { DOODLE_M8L3_ACTIVITIES } from "@/components/concepts/DoodleM8L3Activities";
import { TEMPLATE_DEMO_INTERACTIONS } from "@/components/templates";
import { DOODLE_M8L4_ACTIVITIES } from "@/components/concepts/DoodleM8L4Activities";
import { DOODLE_M8L5_ACTIVITIES } from "@/components/concepts/DoodleM8L5Activities";
import { noteBoardPart, type BoardNote } from "@/lib/doodle/noteBoardPart";
import { ActivityFeedbackContext } from "@/components/concepts/ActivityFrame";
import { DOODLE_INTERACTIONS_B } from "@/components/concepts/DoodleInteractionsB";
import { DOODLE_INTERACTIONS_C } from "@/components/concepts/DoodleInteractionsC";
import { DOODLE_INTERACTIONS_D } from "@/components/concepts/DoodleInteractionsD";
import { DOODLE_INTERACTIONS_E } from "@/components/concepts/DoodleInteractionsE";
import { LinearGraphFigure } from "@/components/concepts/LinearDiagrams";
import { OptImage } from "@/components/shared/OptImage";
import { EqualPartsPizza, FractionBar, NumberLineFill, FD } from "@/lib/fractions/FractionDiagrams";
import { COMMANDS_SCENES } from "./scenes/commandsScenes";
import { GAME_MAKER_SCENES } from "./scenes/gameMakerScenes";
import { TINY_SCENES, BeatCaptionContext } from "./scenes/tinyScenes";
import { PLANNER_SCENES } from "./scenes/plannerScenes";
import { BLIP_SCENES } from "./scenes/blipScenes";
import { ROBO_JR_SCENES } from "./roboJrScenes";
import { BandCheckContext, QuizLookContext, playColumns, playLayoutFor, type BandCheck, type PlayLayout } from "./quizLook";
import { stageScale } from "./stage";
import { DoodlePicView, DoodleQuizFigure, type DoodlePic } from "./DoodleQuizFigure";

/** Every coded concept diagram, from both kits. Merged HERE rather than inside
 *  LessonDiagrams because ProbabilityDiagrams imports its primitives (Frame, fx,
 *  INK) from LessonDiagrams — so LessonDiagrams importing the probability set
 *  back closed a cycle, and the spread evaluated before that module had
 *  initialised. Every probability diagram silently became undefined and the page
 *  went white. Typecheck passed on it. */
const SUB = "#475069";

/* `projectId` is optional on every entry, so the diagrams that ignore it (all
   of LessonDiagrams and ProbabilityDiagrams) merge in unchanged. Module 7's
   are SHARED across five lessons and have to know which one they are drawing
   for — the same reason BLIP_SCENES takes it. */
/** Slide density. "filled" (opt-in per lesson via `slideLayout`) renders every
 *  slide at full-board scale: production BLOWS UP the authored 420px card, so
 *  sparse authoring becomes a sparse board — the G8 2/10 layout lesson. */
export const SlideDensityCtx = createContext<"classic" | "filled">("classic");

// ALL_DIAGRAMS moved to concepts/diagramRegistry so the learning page can use
// it too — see that file for why the mixed-format modules happened.
/** Same merge-at-the-lookup-site rule as the diagrams, for the same reason. */
const ALL_INTERACTIONS: Record<string, ComponentType<{ onDone: () => void; projectId?: string; onMentorText?: (text:string)=>void; boardNote?: BoardNote }>> =
  { ...FIRST_TEACHING_INTERACTIONS, ...DOODLE_TEACHING, ...LESSON_INTERACTIONS, ...PROBABILITY_INTERACTIONS, ...LINEAR_INTERACTIONS, ...DOODLE_INTERACTIONS, ...DOODLE_INTERACTIONS_B, ...DOODLE_INTERACTIONS_C, ...DOODLE_INTERACTIONS_D, ...DOODLE_INTERACTIONS_E, ...DOODLE_M8L1_ACTIVITIES, ...DOODLE_M8L2_ACTIVITIES, ...DOODLE_M8L3_ACTIVITIES, ...DOODLE_M8L4_ACTIVITIES, ...DOODLE_M8L5_ACTIVITIES, ...TEMPLATE_DEMO_INTERACTIONS, ...AI02_N01_ACTIVITIES, ...AI02_N02_ACTIVITIES, ...AI02_N03_ACTIVITIES };
/** Interactions drawn in ActivityFrame (Teach the Machine L1, L2): the panel shows its locked Next, not "Give it a try". */
const FRAMED_ACTIVITIES: ReadonlySet<string> = new Set([...FRAMED_M8L1, ...Object.keys(DOODLE_M8L2_ACTIVITIES), ...Object.keys(DOODLE_M8L3_ACTIVITIES), ...Object.keys(DOODLE_M8L4_ACTIVITIES), ...Object.keys(DOODLE_M8L5_ACTIVITIES), ...Object.keys(TEMPLATE_DEMO_INTERACTIONS), ...Object.keys(AI02_N01_ACTIVITIES), ...Object.keys(AI02_N02_ACTIVITIES), ...Object.keys(AI02_N03_ACTIVITIES)]);

/** Beat/figure keys that `client/src/data/projects/schema.ts` (the contract the
 *  lesson JSON is validated against) defines but the hand-written mirror type
 *  `LessonTheoryBeat` in LessonSidebar.tsx does not carry yet. The lesson JSON
 *  reaches this renderer UNPARSED (ProjectWorkspacePage imports the .json
 *  directly), so the values are really there at runtime; these read them without
 *  editing the mirror. Fold them into LessonTheoryBeat when that file is next
 *  touched and delete these.
 *    reveal   — the explanation shown when a question's retry is spent
 *    sentence — the number sentence under a ten-frame
 *    token    — one emoji drawn on each filled ten-frame cell (birds, not candy)
 *    caption  — the line under the bond staircase (overrides the default)
 *    commit   — a PREDICTION beat: locked in, never marked, Next unlocks at once */
type BeatExtras = { reveal?: string; commit?: boolean; submit?: "confirm"; readAloud?: true; layout?: PlayLayout };
/** A quiz option as the schema has it (the sidebar's mirror type has no image). */
type OptionExtras = { image?: string; doodle?: DoodlePic };

/** Read words aloud with the browser's own voice. Markdown marks are dropped
 *  so the voice does not say "asterisk". */
function speak(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text.replace(/[*_`#]/g, "").replace(/\s+/g, " ").trim());
  u.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
const hasSpeechApi = (): boolean => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
const voiceCount = (): number => { try { return hasSpeechApi() ? window.speechSynthesis.getVoices().length : 0; } catch { return 0; } };
/** True once the browser has at least one speech voice. Voices often load a
 *  moment after the page (`voiceschanged`), so the 🔊 appears then; where no
 *  voice ever arrives it never appears, rather than staying silent. */
function useHasVoice(): boolean {
  const [has, setHas] = useState(() => voiceCount() > 0);
  useEffect(() => {
    if (has || !hasSpeechApi()) return;
    const s = window.speechSynthesis;
    const check = () => { if (voiceCount() > 0) setHas(true); };
    s.addEventListener?.("voiceschanged", check);
    return () => s.removeEventListener?.("voiceschanged", check);
  }, [has]);
  return has;
}
type FigureExtras = { sentence?: string; token?: string; caption?: string };

/**
 * ConceptBeats, the K-2 "picture story" player for LabConcepts slides.
 *
 * Beat grammar (2–5 beats per slide). Learn comes BEFORE doing, so beats
 * are forward-framed, they demonstrate, they never claim "you did X"
 * unless X happened in a PREVIOUS, completed step:
 *
 *   1. SET-UP , the problem / state of the world ("code waits…"), or a
 *                recap of the previous step when it motivates this one
 *   2. WATCH  , demo of the concept happening (representational)
 *   3. ANCHOR , real-life pictograms + the NAME badge, revealed last
 *   4. YOUR TURN, the bridge to the task: the exact first move the kid
 *                is about to make (drag → snap → Play), then hand over
 *
 * Rules the player enforces by design:
 *   - one caption line per beat (≤ 12 words), with ONE **signal** word
 *   - narration via TTS on every beat (modality principle)
 *   - tap-to-advance, the kid controls pacing (segmenting principle)
 *   - scenes are animated, not static; each restarts when its beat opens
 *
 * Scenes are pure SVG/emoji/CSS, same visual language as ConceptGraphic.
 * Register new scenes in SCENES below.
 */

/** Measure the panel and return the largest box whose aspect ratio lands
 *  between minRatio and maxRatio — wide panels get the cinematic card, tall
 *  ones flex down instead of stranding a small strip. ResizeObserver-driven. */
function useFitBox(minRatio: number, maxRatio: number) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;
      const w = Math.min(r.width, r.height * maxRatio);
      const h = Math.min(r.height, w / minRatio);
      setBox((prev) => {
        const next = { w: Math.round(w), h: Math.round(h) };
        return prev && prev.w === next.w && prev.h === next.h ? prev : next;
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [minRatio, maxRatio]);
  return { ref, box };
}

/** Story frames with a girl-striker variant, shown to a girl-picker so the "this
 *  is YOU" beats match the player they chose (parity with the sprite + finale).
 *  Keyed by the authored (boy) image; the value is the girl twin. */
const GIRL_VARIANT_IMAGES: Record<string, string> = {
  "/tiny/football/first-goal.png": "/tiny/football/first-goal-girl.png",
  "/tiny/football/the-decider.png": "/tiny/football/the-decider-girl.png",
  "/tiny/football/kit-studio.png": "/tiny/football/kit-studio-girl.png",
};

/** Beat-strip segment states (design system: "Beat strip segment"). */
export type BeatSegmentState = "seen" | "current" | "gated" | "ahead" | "activity";
/** What the player reports upward so the panel can draw the 4px beat strip
 *  and the running score in its top bar. `jump` pages the player. */
export type BeatsProgress = {
  idx: number;
  count: number;
  states: BeatSegmentState[];
  /** Correctly-answered question beats (the "N correct" score). */
  solvedQuestions: number;
  questionCount: number;
  jump: (i: number) => void;
};
/** One verdict for the feedback strip clamped above the band. */
type BeatFeedback = { tone: "correct" | "wrong" | "revealed" | "unlock" | "note"; text: string; icon?: React.ReactNode };

// Semantic pairs are intentionally absolute — the fill/border/ink trio reads
// the same in every theme (design system: "Latte never carries meaning").
export const FEEDBACK_TONE: Record<BeatFeedback["tone"], { bg: string; border: string; ink: string; icon: string }> = {
  correct:  { bg: "#dcfce7", border: "#22c55e", ink: "#15803d", icon: "✅" },
  wrong:    { bg: "#fee2e2", border: "#ef4444", ink: "#b91c1c", icon: "❌" },
  revealed: { bg: "#fef3c7", border: "#f59e0b", ink: "#b45309", icon: "👆" },
  // a board's neutral note ("Your thought came first"): no verdict, so no verdict colour
  note:     { bg: "#f8fafc", border: "#cbd5e1", ink: "#334155", icon: "💡" },
  unlock:   { bg: "#dcfce7", border: "#22c55e", ink: "#15803d", icon: "✨" },
};

/** The strip in the play look: the --play tokens (index.css), the verdict pair the tiles use. */
export const PLAY_STRIP: Record<BeatFeedback["tone"], { bg: string; border: string; ink: string; icon: string }> = {
  correct:  { bg: "var(--play-right-fill)", border: "var(--play-right)", ink: "var(--play-right-ink)", icon: "✓" },
  wrong:    { bg: "var(--play-wrong-fill)", border: "var(--play-wrong)", ink: "var(--play-wrong-ink)", icon: "✕" },
  revealed: { bg: "var(--play-surface)", border: "var(--play-right)", ink: "var(--play-right-ink)", icon: "✓" },
  // a neutral note: the quiet hairline and ink, never green (green dashed = "the right answer is shown")
  note:     { bg: "var(--play-surface)", border: "var(--play-line)", ink: "var(--play-ink)", icon: "💡" },
  unlock:   FEEDBACK_TONE.unlock,
};
/** the tile's own chip, at the strip's size: filled ✓ right, filled ✕ wrong, green-outlined ✓ for the answer shown */
export function StripChip({ tone }: { tone: BeatFeedback["tone"] }) {
  const t = PLAY_STRIP[tone], outlined = tone === "revealed";
  return (
    <span aria-hidden className="shrink-0 inline-flex items-center justify-center rounded-full font-extrabold text-[12px]"
      style={{ width: 22, height: 22, background: outlined ? "var(--play-surface)" : t.border, color: outlined ? t.border : "#ffffff", border: outlined ? `2px solid ${t.border}` : undefined }}>
      {t.icon}
    </span>
  );
}

const readSavedQuizAnswer = getQuizAnswer;
function ConceptBeatsCore({
  density,
  beats,
  projectId,
  taskId,
  fill = false,
  immersive = false,
  showNarration = false,
  mentor,
  requireAllAnswers = false,
  className = "",
  onFinish,
  finishLabel = "Let's try! →",
  onBoardWidth,
  onProgress,
  unlockMoment,
  onBeatChange,
  practice = false,
  onReplay,
}: {
  practice?: boolean;
  onReplay?: () => void;
  beats: LessonTheoryBeat[];
  /** Immersive layout: the board fills the panel and the caption + dots +
   *  Next button overlay the bottom over a scrim (more room for content). */
  immersive?: boolean;
  /** codeLab: display each beat's `say` as readable story text under the
   *  caption. Voice is disabled product-wide, so without this the narrative
   *  never reaches the student and beats read as disconnected captions. */
  density?: "classic" | "filled";
  showNarration?: boolean;
  /** The lesson's mentor: the beat's `say` is shown beside the Next button as
   *  their speech bubble. In the band, never over the board, so the board
   *  keeps its full size and the mentor is in the same place on every slide. */
  mentor?: { name: string; image: string };
  /** The finish button waits until every question beat has an answer; it
   *  jumps to the first unanswered one instead (the audit's L3-08: an exit
   *  quiz completed with one of three questions answered). */
  requireAllAnswers?: boolean;
  /** Lesson + task ids, used to tag persisted quiz-answer telemetry. */
  projectId?: string;
  taskId?: string;
  /** Fill mode: the player stretches to its parent's height, the canvas
   *  flex-grows (its size frozen by the panel, identical on every beat)
   *  and caption + dots + Next pin to the bottom band, no scrolling. */
  fill?: boolean;
  className?: string;
  /** Called when the kid taps the finish button on the LAST beat, the parent
   *  advances the step (to BlockLab if the next step is a puzzle, else on). */
  onFinish?: () => void;
  /** Label for that finish button. "Let's try! →" when the next step is a
   *  BlockLab puzzle; "Next →" / "Finish →" when it isn't. */
  finishLabel?: string;
  /** Reports the fitted board width (fill mode) so the panel chrome can clamp
   *  to the board's edges. */
  onBoardWidth?: (w: number) => void;
  /** Reports beat position + per-beat states so the panel can render the 4px
   *  beat strip (in the slot the decorative gradient stripe held) and the
   *  quiz score. Also hands back a jump() for strip taps. */
  onProgress?: (p: BeatsProgress) => void;
  /** The concept-unlock MOMENT: shown once in the feedback strip when the
   *  step opens (the medallion holds the state from then on). */
  unlockMoment?: { text: string; icon?: React.ReactNode } | null;
  /** Reports the beat index whenever it changes, so the parent can gate
   *  beat-scoped chrome — the 🗝️ teacher key must not float over a STORY
   *  slide showing quiz answers for questions that are not on screen. */
  onBeatChange?: (index: number) => void;
}) {
  const practiceAnswers = useRef<Record<string, QuizAnswer>>({});
  const getQuizAnswer = (key:string) => practice ? practiceAnswers.current[key] ?? null : readSavedQuizAnswer(key);
  const [idx, setIdx] = useState(0);
  // Question beats gate "Next" until the correct option is tapped.
  const [solved, setSolved] = useState(false);
  const [mentorOverride,setMentorOverride] = useState<string>();
  // A stack slide's teacher-held reveal: released by the first Next, cleared on
  // every beat change. Never recorded, never marked, never a gate.
  const [revealed, setRevealed] = useState(false);
  // Furthest beat reached — drives the strip's seen/ahead split.
  const [maxSeen, setMaxSeen] = useState(0);
  // The one verdict strip clamped above the band (design: one at a time,
  // never auto-dismisses, clears on beat change). The unlock MOMENT seeds it
  // once per step open — via the pending ref below, because the player is
  // REUSED across steps (beats swap, no remount).
  const [feedback, setFeedback] = useState<BeatFeedback | null>(null);
  // the play look's Check, lent by the question on screen (QuestionPanel onCheckSlot)
  const [bandCheck, setBandCheck] = useState<BandCheck>(null);
  const unlockRef = useRef(unlockMoment);
  unlockRef.current = unlockMoment;
  const awardXp = useStore((s) => s.awardXp);
  // A girl-picker sees the girl variant of the "this is YOU" story frames.
  const pickedStriker = useStore((s) => (projectId ? s.projects[projectId]?.characterSheet?.strikerSheet : undefined));
  // Bump this when a question is answered so the panel re-reads durable state.
  const [syncTick, forceSync] = useState(0);

  // A fraction lesson (any beat uses a fraction figure) gets a WARM title accent
  // on its explainer slides so the whole card reads in one palette — the purple
  // house title clashed with the tomato/amber fraction figures. Derived from the
  // beats (no per-project hardcoding); coding lessons keep the mauve title.
  const fractionThemed = beats.some(
    (b) => b?.explainer?.model || b?.explainer?.numberLine || ["numberLine", "pizza", "comparePizzas"].includes((b?.figure as { kind?: string })?.kind ?? ""),
  );
  const titleAccent = fractionThemed ? "#b45309" : undefined;

  // One MCQ pick. Persist the selection to telemetry (student sessions only ,
  // a teacher reviewing in sandbox shouldn't pollute the kid's data), record
  // durable per-question state, and award 5 XP the FIRST time this exact
  // question is ever answered correctly (idempotent across remounts/reloads).
  const handleAnswer = (
    beatIndex: number,
    optionIndex: number,
    correct: boolean,
    attempt: number,
    revealed: boolean,
  ) => {
    const opts = beats[beatIndex]?.options ?? [];
    const opt = opts[optionIndex];
    if(practice){practiceAnswers.current[quizKey(projectId,taskId,beatIndex)]={picked:optionIndex,correct,attempts:attempt,revealed,awarded:false,label:opt?.label};forceSync(n=>n+1);return;}
    const correctIndex = opts.findIndex((o) => o?.correct);
    // A COMMIT beat is a prediction, not a question. It has no right answer, so
    // it must never reach the teacher's quiz report as a wrong answer -- a
    // report showing four red crosses against a child who did exactly what the
    // lesson asked is worse than no report.
    const isCommitBeat = !!(beats[beatIndex] as (typeof beats)[number] & BeatExtras)?.commit;
    if (isStudentSession()) {
      // Full, self-describing record of the submission so the teacher review
      // has everything: which question, what the child picked, what the right
      // answer was, correct/incorrect, which try, and whether it was revealed.
      void apiPlayEvent("quiz_answer", {
        projectId: projectId ?? null,
        taskId: taskId ?? null,
        beatIndex,
        question: stripMarkup(beats[beatIndex]?.caption ?? beats[beatIndex]?.say ?? ""),
        optionIndex,
        optionLabel: opt?.label ?? "",
        correct,
        correctIndex,
        correctLabel: correctIndex >= 0 ? (opts[correctIndex]?.label ?? "") : "",
        attempt,
        revealed,
        commit: isCommitBeat,
        // the step's revision (lib/taskRevision): a rewritten question at the
        // same index is a different question, so the teacher's first try
        // must never come from the old one
        revision: (projectId && taskId ? taskRevisionOf(projectId, taskId) : undefined) ?? null,
      }).catch(() => {});
    }
    const key = quizKey(projectId, taskId, beatIndex);
    const prev = getQuizAnswer(key);
    const alreadyAwarded = !!prev?.awarded;
    const payNow = correct && !alreadyAwarded;
    if (payNow) awardXp(XP_AWARDS.quizCorrect, "Quick check ⭐");
    saveQuizAnswer(key, {
      picked: optionIndex,
      correct,
      attempts: attempt,
      revealed,
      awarded: alreadyAwarded || payNow,
      label: opt?.label ?? "",
    });
    forceSync((n) => n + 1);
  };
  // Reset to the first beat when the source array changes, otherwise
  // navigating from a step with N beats to a step with fewer beats can
  // leave idx out of range and the player renders nothing.
  const pendingMomentRef = useRef(true);
  // Progress-report dedupe (see the onProgress effect below).
  const lastProgressKey = useRef("");
  // Keyed on the step + its beat count when the step is known: a same-step
  // rebuild of the beats array (same content, new identity) must not throw a
  // child back to beat 0 mid-quiz (G6-8 L1 critique P1 #3, seen once at 1194).
  const resetKey = taskId ? `${projectId ?? ""}:${taskId}:${beats.length}` : beats;
  useEffect(() => {
    setIdx(0);
    setMaxSeen(0);
    // A fresh step gets its unlock moment (seeded below once idx settles),
    // and the progress dedupe key resets so the new step always re-reports.
    pendingMomentRef.current = true;
    lastProgressKey.current = "";
  }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // Report the beat index whenever it changes, so the parent can gate
  // beat-scoped chrome — the 🗝️ teacher key must not float over a STORY slide.
  useEffect(() => { onBeatChange?.(idx); }, [idx, onBeatChange]);

  const safeIdx = Math.min(idx, beats.length - 1);
  // Track the furthest beat reached; clear the verdict strip on beat change —
  // EXCEPT the settle-to-beat-0 pass right after a step swap, where the
  // pending unlock moment ("«Concept» unlocked") seeds the strip instead.
  const prevIdxRef = useRef<number | null>(null);
  useEffect(() => {
    if (pendingMomentRef.current) {
      // Mid-swap pass: safeIdx still carries the OLD step's clamp — bumping
      // maxSeen here would paint the new step's early beats "seen". Wait for
      // the settle-to-0 pass, then seed the unlock moment.
      prevIdxRef.current = safeIdx;
      if (safeIdx === 0 || beats.length === 1) {
        pendingMomentRef.current = false;
        const um = unlockRef.current;
        setFeedback(um ? { tone: "unlock", text: um.text, icon: um.icon } : null);
      }
      return;
    }
    setMaxSeen((m) => Math.max(m, safeIdx));
    if (prevIdxRef.current !== null && prevIdxRef.current !== safeIdx) setFeedback(null);
    prevIdxRef.current = safeIdx;
  }, [safeIdx, beats]);
  const beat = beats[safeIdx];
  useEffect(()=>setMentorOverride(undefined),[safeIdx,beats]);
  useEffect(()=>setRevealed(false),[safeIdx,beats]);
  const mentorLine = mentorOverride ?? beat?.say;
  const isLast = safeIdx === beats.length - 1;
  const isQuestion = !!beat?.options?.length;
  // requireAllAnswers: the first question beat with no saved answer (-1 = none)
  const firstUnanswered = requireAllAnswers
    ? beats.findIndex((b, i) => !!b.options?.length && !getQuizAnswer(quizKey(projectId, taskId, i)))
    : -1;
  const isInteraction = !!beat?.interaction;
  // Beats that must be completed before "Next" (question OR hands-on).
  const gated = (isQuestion || isInteraction) && !solved;
  // A held reveal turns the next press into "show it", once.
  const stackReveal = beat?.explainer?.layout === "stack" ? beat.explainer.reveal : undefined;
  const holdPending = !!stackReveal && !revealed;
  // The question pager numbers questions, so a checkpoint's introduction card
  // is not "question 1" (every other lesson has no such beat: unchanged).
  const pager = beats.map((_, i) => i).filter((i) => !beats[i]?.assessmentIntro);
  // read before the beat guard below (hook order): the play quiz look renders its questions at 1x
  const playQuiz = useContext(QuizLookContext) === "play";
  // Re-lock the gate whenever the beat changes, but a question that was
  // already resolved on a previous visit (correct, or answer revealed) stays
  // unlocked, so paging back and forth doesn't trap the child.
  useEffect(() => {
    const saved = isQuestion ? getQuizAnswer(quizKey(projectId, taskId, safeIdx)) : null;
    // A commit beat unlocks on ANY recorded pick -- there is no correct answer to
    // wait for, and re-locking it on revisit would trap the child behind a gate
    // whose key does not exist.
    const isCommitBeat = !!(beats[safeIdx] as (typeof beats)[number] & BeatExtras)?.commit;
    setSolved(!!saved && (isCommitBeat || saved.correct || saved.revealed));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeIdx, beats, isQuestion, projectId, taskId]);

  // Report position + per-beat strip states upward. Keyed dedupe so a parent
  // that stores the payload in state can't loop us (its rerender recreates
  // onProgress, the effect refires, and without the key we'd call again).
  useEffect(() => {
    if (!onProgress) return;
    // Mid-swap (pending moment): idx/maxSeen still carry the OLD step's
    // values this commit — skip; the settle pass reports the fresh step.
    if (pendingMomentRef.current) return;
    const states: BeatSegmentState[] = beats.map((b, i) => {
      const isQ = !!b?.options?.length;
      const isInt = !!b?.interaction;
      if (i === safeIdx) {
        if ((isQ || isInt) && !solved) return "gated";
        return isInt ? "activity" : "current";
      }
      return i <= maxSeen ? "seen" : "ahead";
    });
    // GRADED questions only: a commit/prediction beat carries options but is
    // never marked, so it must NOT count toward questionCount (which gates the
    // "N correct" score) or solvedQuestions — otherwise a story step with one
    // prediction + one real question would wrongly read as a 2-question quiz.
    const qIdx = beats
      .map((b, i) => (b?.options?.length && !(b as (typeof beats)[number] & BeatExtras)?.commit ? i : -1))
      .filter((i) => i >= 0);
    const solvedQuestions = qIdx.filter((i) => !!getQuizAnswer(quizKey(projectId, taskId, i))?.correct).length;
    const key = `${safeIdx}|${states.join(",")}|${solvedQuestions}|${qIdx.length}`;
    if (lastProgressKey.current === key) return;
    lastProgressKey.current = key;
    onProgress({
      idx: safeIdx,
      count: beats.length,
      states,
      solvedQuestions,
      questionCount: qIdx.length,
      jump: (i: number) => setIdx(Math.max(0, Math.min(i, beats.length - 1))),
    });
  }, [safeIdx, solved, maxSeen, beats, syncTick, projectId, taskId, onProgress]);

  // Tell the bug-report capture which beat is open (for content reports).
  useEffect(() => {
    setCurrentBeat(safeIdx, beat?.scene ?? beat?.image ?? (beat?.options ? "mcq" : beat?.explainer?.term) ?? null);
  }, [safeIdx, beat]);
  useEffect(() => () => clearCurrentBeat(), []);

  // Pacing is entirely tap-driven, the child/teacher advances each beat with
  // the Next button (or a dot). No auto-advance timer: beats never move on
  // their own, so nobody loses a slide before they're ready to read/watch it.

  // Narrate on every beat change. Cancel any prior speech first so a fast
  // tapper never hears two narrations stacked.
  useEffect(() => {
    const text = beat?.say ?? stripMarkup(beat?.caption ?? beat?.explainer?.text ?? "");
    if (!text) return;
    voice.cancel();
    voice.speak(text).catch(() => {});
    return () => voice.cancel();
  }, [safeIdx, beat]);

  if (!beat) return null;
  const Scene = beat.scene ? SCENES[beat.scene] : undefined;
  const ActivityDiagram = beat.activityLayout && beat.explainer?.diagram ? ALL_DIAGRAMS[beat.explainer.diagram] : undefined;

  // Classic fill mode sizes the card to the panel (fitBox), then scales the
  // authored ~420px slide to match so content grows with the board instead of
  // floating small on big screens. Immersive + non-fill are unchanged.
  const { ref: fitRef, box: fitBox } = useFitBox(4 / 3, 16 / 9);
  const classicFit = fill && !immersive;
  // EXACT-fit scale: slides are authored at a ~420px design height, and the
  // card clips overflow — so the scale must NEVER floor above what fits. The
  // old 0.85 floor cut the bottom ~20% of every slide (the instruction text
  // and the try-it buttons) on short effective viewports — e.g. a 720-800px
  // laptop at "comfortable" density (root zoom 1.2) → card ≈ 280-340px. Field
  // reports: "instruction text not visible" ×12, "give it a try button not
  // working" ×3 (the tap targets were clipped). Text renders smaller on those
  // screens but COMPLETE — and the root density zoom scales it back up
  // physically. 0.5 floor = pathological-viewport backstop only.
  // Text-only beats (no image/scene/model/diagram/example/counter/points) must NOT
  // upscale into a huge block floating in an empty card — cap them near 1.0. Beats
  // with a visual anchor still grow to fill the board.
  const _ex = beat?.explainer as (typeof beat)["explainer"] & { model?: unknown; diagram?: unknown; numberLine?: unknown; example?: unknown; counter?: unknown; points?: unknown[] } | undefined;
  const beatHasVisual = !!(
    beat?.image || beat?.scene || beat?.figure || beat?.recipe || beat?.options || beat?.interaction ||
    _ex?.image || _ex?.model || _ex?.diagram || _ex?.numberLine || _ex?.example || _ex?.counter || (_ex?.points?.length)
  );
  const maxScale = beatHasVisual ? 1.6 : 1.2;
  // 1x, never scaled: activity boards, and play-look questions (their type is the standard sizes and must reach
  // the screen as written: the fit box scaled them x1.1-x1.6 to 22-38 px, Suneet 2026-11-12 font check)
  // The play look never scales a beat (Suneet 2026-11-12: "slides can scale, but font sizes?"): SPACE IS
  // FLUID, TYPE IS FIXED. The fit box used to multiply a whole slide, text included (24/18/14 reached the
  // screen as 27/21/16 on 1470x695, bigger on a big screen). Now its pictures and boxes grow by the stage
  // scale k (stage.ts, --k on the wrapper below) and its words stay on the type scale.
  const fitScale = classicFit && fitBox ? Math.round(Math.min(maxScale, Math.max(0.5, fitBox.h / 420)) * 100) / 100 : 1;
  const contentScale = beat.activityLayout || playQuiz ? 1 : fitScale;
  const stageK = playQuiz && classicFit && fitBox ? stageScale(fitBox.w, fitBox.h) : 1;
  useEffect(() => {
    if (classicFit && fitBox && onBoardWidth) onBoardWidth(fitBox.w);
  }, [classicFit, fitBox, onBoardWidth]);

  // ── IMMERSIVE (opt-in, per project): the "board" was only a container, drop
  //    its card chrome + size caps so the beat CONTENT (scenes / images) lands
  //    directly on the LabConcepts canvas and grows to fill it. The title, ‹ ›
  //    nav and the bottom dots+Next stay exactly where they are. Classic layout
  //    is unchanged when immersive is off.
  // Stage, key on idx so the scene unmounts/remounts and its CSS animations
  // restart from zero every time the beat opens. Classic-fill mode measures +
  // fits the card to the panel; immersive fills the canvas; non-fill is capped.
  // Subtle "tap an answer" nudge, top-centre OF THE STAGE, only while a
  // question is still unanswered, quiet by design (the answers below are the
  // focus). In classic-fill (full-bleed) mode it belongs to the stage
  // surface, not the fitted content box.
  const nudge = isQuestion && gated ? (
    <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
      <span
        className={`${playQuiz ? "text-[12px]" : "text-[11px]"} font-bold px-2.5 py-0.5 rounded-full`}
        style={{ background: "var(--lc-nudge)", color: "var(--lc-subtext)", letterSpacing: "0.02em" }}
      >
        tap an answer
      </span>
    </div>
  ) : null;
  // The faint grid the beat art sits on — drawn across the whole stage
  // surface in full-bleed mode, inside the capped card otherwise. Grid ink
  // is the Aurora mauve at 3.5% (--lc-grid) so the texture belongs to the
  // near-white stage family instead of introducing a second gray.
  const gridOverlay = (
    <div
      aria-hidden
      className="absolute inset-0 pointer-events-none"
      style={{
        backgroundImage:
          "linear-gradient(to right, var(--lc-grid) 1px, transparent 1px)," +
          "linear-gradient(to bottom, var(--lc-grid) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    />
  );

  const stage = (
    <SlideDensityCtx.Provider value={density ?? "classic"}>
      <div
        key={safeIdx}
        className={`relative overflow-hidden ${classicFit ? "" : "w-full"} ${immersive || classicFit ? "" : "rounded-2xl border"} ${fill && !classicFit ? "flex-1 min-h-0" : ""}`}
        style={immersive ? {
          background: "transparent",
          minHeight: 260,
        } : classicFit ? {
          // FULL-BLEED stage: the surface is painted by the measurer, which
          // spans the panel; this fitted box only sizes + centres the
          // authored content (no card chrome — no bg, border, or shadow).
          // ABSOLUTE inside the measurer so the box can never prop its own
          // container open (the shrink feedback loop).
          position: "absolute",
          left: "50%",
          top: 0,
          transform: "translateX(-50%)",
          width: beat.activityLayout ? "100%" : fitBox ? fitBox.w : "100%",
          height: beat.activityLayout ? "100%" : fitBox ? fitBox.h : "100%",
        } : {
          // Aurora stage ground + hairline — the same near-white family as
          // the bars and strip bed (single source: the --lc-* block in
          // index.css; retheme there, not here).
          background: "var(--lc-stage)",
          borderColor: "var(--lc-hairline)",
          boxShadow:
            "inset 0 2px 4px rgba(15,23,42,0.05), 0 4px 18px rgba(15,23,42,0.06)",
          minHeight: 260,
          maxHeight: 420,
          maxWidth: 820,
        }}
      >
        {!immersive && !classicFit && gridOverlay}
        {!classicFit && nudge}
        {/* CONTENT SCALE — the fitted card grows with the panel, but slides are
            authored at a ~420px design size; scale a wrapper sized inversely so
            layout stays exact and everything grows together (transform, NOT css
            zoom — the repo's Blockly zoom gotcha). */}
        <div
          className="relative z-10"
          style={contentScale !== 1 ? {
            width: `${100 / contentScale}%`,
            height: `${100 / contentScale}%`,
            transform: `scale(${contentScale})`,
            transformOrigin: "top left",
          } : { height: "100%", overflow: beat.activityLayout ? "auto" : undefined, ...(playQuiz ? { ["--k" as string]: stageK } : {}) }}
          data-stage-k={playQuiz ? stageK : undefined}
        >
          {isInteraction ? (
            // Registry dispatch: shootout try-its live in LessonInteractions;
            // the built-in panel stays the fallback for any unregistered kind.
            (() => {
              const done = () => {
                setSolved(true);
                // an ActivityFrame says "done" in its own hint line; a second bar would cover it
                if (!FRAMED_ACTIVITIES.has(beat.interaction as string)) setFeedback({ tone: "correct", text: "You did it! 🎉" });
              };
              const Custom = ALL_INTERACTIONS[beat.interaction as string];
              return Custom
                ? <ActivityFeedbackContext.Provider value={setFeedback}><Custom onDone={done} projectId={projectId} onMentorText={setMentorOverride}
                    // what the child does on the board, for the teacher's live view (lib/doodle/noteBoardPart)
                    boardNote={(title: string, facts: string[]) => noteBoardPart(projectId, taskId, title, facts)} /></ActivityFeedbackContext.Provider>
                : <InteractionPanel kind={beat.interaction as string} onDone={done} />;
            })()
          ) : isQuestion ? (
            <QuestionPanel
              // keyed to the STEP as well as the beat: the player is reused
              // across steps, and an unkeyed panel carried one question's
              // chosen/wrong/revealed state into the next step's question
              key={`${taskId ?? ""}::${safeIdx}`}
              beat={beat}
              beatIndex={safeIdx}
              saved={getQuizAnswer(quizKey(projectId, taskId, safeIdx))}
              onAnswer={handleAnswer}
              onResolved={() => setSolved(true)}
              onFeedback={setFeedback}
              onCheckSlot={playQuiz ? setBandCheck : undefined}
              projectId={projectId}
              stepKey={taskId}
              balanced={requireAllAnswers}
            />
          ) : beat.assessmentIntro ? (
            <AssessmentIntro
              term={beat.explainer?.term}
              text={beat.explainer?.text ?? stripMarkup(beat.caption ?? "")}
              image={beat.image ?? beat.explainer?.image}
              questionCount={beats.filter((b) => !!b.options?.length && !(b as (typeof beats)[number] & BeatExtras).commit).length}
              onStart={() => setIdx((i) => Math.min(i + 1, beats.length - 1))}
            />
          ) : beat.recipe ? (
            <div className="h-full w-full grid place-items-center overflow-y-auto py-2 thin-scroll">
              <RecipeCard {...beat.recipe} />
            </div>
          ) : beat.image ? (
            <ImageSlide src={pickedStriker === "strikerGirl" && GIRL_VARIANT_IMAGES[beat.image] ? GIRL_VARIANT_IMAGES[beat.image] : beat.image} caption={beat.caption} say={showNarration ? beat.say : undefined} placement={beat.captionPlacement} preserveScene={beat.activityLayout} fit={beat.imageFit} bg={beat.imageBg} standard={usesStandardSizes(projectId)} />
          ) : beat.figure?.kind === "learnBoard" ? (
            // The learn board is its OWN full slide (2-row panel, its own header),
            // not a capped figure — so it fills the slide instead of the 250px slot.
            beat.figure.board === "tower"
              ? <TowerLearnBoard variant={beat.figure.variant} />
              : <LearnBoard variant={beat.figure.variant} />
          ) : beat.figure?.kind === "placeChart" ? (
            // The place chart is its OWN full teaching slide (labelled columns +
            // its own header), not a capped figure — fills the slide.
            <PlaceChart hundreds={beat.figure.hundreds} tens={beat.figure.tens} ones={beat.figure.ones} worth={beat.figure.worth} />
          ) : beat.figure ? (
            <FigureSlide figure={beat.figure} caption={beat.caption} say={showNarration ? beat.say : undefined} projectId={projectId} />
          ) : beat.explainer ? (
            beat.explainer.layout === "stack" ? <StackSlide term={beat.explainer.term} text={beat.explainer.text} diagram={beat.explainer.diagram} image={beat.explainer.image} reveal={beat.explainer.reveal} revealed={revealed} onReveal={() => setRevealed(true)} accent={titleAccent} projectId={projectId ?? undefined} />
            : beat.explainer.diagram?.startsWith("doodle-play-") ? <DoodlePictureLesson kind={beat.explainer.diagram.replace("doodle-play-", "")} title={beat.explainer.term}/> : ActivityDiagram ? <ActivityDiagram projectId={projectId ?? undefined} title={beat.explainer.term} body={beat.explainer.text}/> : <ExplainerSlide {...beat.explainer} accent={titleAccent} projectId={projectId} />
          ) : Scene ? (
            <BeatCaptionContext.Provider value={beat.caption}>
              <Scene projectId={projectId ?? undefined} />
            </BeatCaptionContext.Provider>
          ) : (
            /* Beat with a not-yet-animated scene id → on-brand placeholder
             *  (Spark floating). The caption + narration below still teach. */
            <div className="h-full w-full grid place-items-center">
              <div style={{ fontSize: 96, animation: "cb-float 2.4s ease-in-out infinite", filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.15))" }} aria-hidden>🐲</div>
              <style>{`@keyframes cb-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}`}</style>
            </div>
          )}
        </div>
      </div>
    </SlideDensityCtx.Provider>
  );

  // the play look's Check (a quiz question or a board lends it, BandCheckContext): the band's ONE main
  // button, in Next's place and look, so the child presses the same spot to check and then to go on
  // (PLAY-DESIGN-RULES.md 5)
  const bandCheckButton = bandCheck ? (
    <button
      type="button"
      data-quiz-check
      disabled={!bandCheck.ready}
      onClick={bandCheck.ready ? bandCheck.run : undefined}
      title={bandCheck.ready ? undefined : "Tap an answer first"}
      className="shrink-0 px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce whitespace-nowrap disabled:cursor-not-allowed"
      style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b", opacity: bandCheck.ready ? 1 : 0.45, boxShadow: bandCheck.ready ? "0 6px 18px rgba(255,45,135,0.4)" : "none" }}
    >
      {bandCheck.label ?? "Check ✓"}
    </button>
  ) : null;

  return (
    <BandCheckContext.Provider value={playQuiz ? setBandCheck : null}>
    <div
      // A stable hook for the beat surface. scripts/doodle-beatwalk.mjs scopes
      // its "did this beat actually paint anything?" checks to this element;
      // without it a test has to match on Tailwind classes, which silently stop
      // matching the moment someone restyles the panel.
      data-beat-panel=""
      className={`select-none relative ${fill ? "flex flex-col items-center" : ""} ${className}`}
    >
      {/* Classic fill mode: the measurer IS the full-bleed stage surface —
          it paints the light board ground edge-to-edge and sizes the fitted
          content box (fitRef). Immersive / non-fill render the card directly. */}
      {classicFit ? (
        <div ref={fitRef} className="relative w-full flex-1 min-h-0 min-w-0 overflow-hidden" style={{ background: "var(--lc-stage)" }}>
          {gridOverlay}
          {nudge}
          {stage}
        </div>
      ) : stage}

      {/* Caption, one big line, one highlighted signal word. FIXED height
       *  so a wrapping caption can never resize the canvas above it. Hidden
       *  when the slide owns its own text (a rich self-contained scene with
       *  caption: "" ), so there's no thin duplicate line under the slide. */}
      {beat.caption && !beat.scene && !beat.image && !beat.figure && !beat.explainer && !beat.recipe && !beat.interaction && !isQuestion ? (
      <div className="mt-3 h-10 shrink-0 flex items-center justify-center gap-2.5 px-2">
        <p
          className="text-center font-extrabold leading-snug"
          style={{ color: "var(--lc-ink)", fontSize: 19 }}
        >
          {renderCaption(beat.caption)}
        </p>
        {/* [voice-ui] "Hear it again" speaker, hidden while voice is
            globally disabled. To restore: un-comment this block + restore
            the real voice.ts implementation. */}
        {/*
        <button
          type="button"
          aria-label="Hear it again"
          title="Hear it again"
          onClick={() => {
            voice.cancel();
            voice.speak(beat.say ?? stripMarkup(beat.caption)).catch(() => {});
          }}
          className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center press-bounce"
          style={{ background: "var(--ctp-surface0)", color: "var(--ctp-subtext1)" }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
            <path d="M18.5 5.5a9 9 0 0 1 0 13" />
          </svg>
        </button>
        */}
      </div>
      ) : null}

      {/* Feedback strip — the ONE fixed place for every verdict, clamped above
       *  the band inside a zero-height anchor so it overlays the stage's foot:
       *  the stage never shrinks and the options never re-centre. It slides up
       *  140ms, never auto-dismisses, and clears on beat change (the effect
       *  above). It replaced the floating sentence under the options that
       *  moved with the content and vanished on tall beats. */}
      <div className="w-full shrink-0 relative z-20" style={{ height: 0 }} aria-live="polite">
        {feedback && (() => {
          // the play look (PLAY-DESIGN-RULES.md 4): the strip speaks the tiles' language, the same chip and the
          // same colour per meaning, so "the answer is shown" is the green dashed line on the tile AND here
          const tone = playQuiz ? PLAY_STRIP[feedback.tone] : FEEDBACK_TONE[feedback.tone];
          return (
            <div
              role="status"
              data-feedback-strip={playQuiz ? feedback.tone : undefined}
              className="absolute bottom-0 left-0 right-0 flex items-center gap-2.5 px-5 py-1.5"
              style={{
                minHeight: 40,
                background: tone.bg,
                borderTop: `2px ${playQuiz && feedback.tone === "revealed" ? "dashed" : "solid"} ${tone.border}`,
                animation: "slide-up 0.14s ease both",
              }}
            >
              {feedback.icon ?? (playQuiz && feedback.tone !== "unlock" && feedback.tone !== "note" ? <StripChip tone={feedback.tone} /> : <span className="text-[15px]" aria-hidden>{tone.icon}</span>)}
              <span className="text-[14px] font-bold leading-snug min-w-0" style={{ color: tone.ink, whiteSpace: "pre-line" }}>
                {renderCaption(feedback.text)}
              </span>
            </div>
          );
        })()}
      </div>

      {/* The band — three slots. Back is a ghost (no fill, no shadow) so the
       *  band holds exactly ONE thing that looks pressable; 30% on the first
       *  beat rather than hidden, so the band never changes shape mid-step.
       *  Markers sit at the band's TRUE centre — absolutely positioned, not
       *  flex-spaced — so a wide CTA never drags them off axis. The CTA holds
       *  the right slot; a gated question has NO CTA at all (the gate is shown
       *  by absence + the stage nudge, never a greyed button). */}
      {/* Height = the global --bottom-nav-h token (index.css), shared with the
       *  right-rail step nav (SproutSidebar) so the two bottom bars are ALWAYS
       *  the same height. A content-driven height flexed 85–90px between teach
       *  and stage steps and never lined up. Change the token to move both. */}
      <div
        className="shrink-0 relative w-full flex items-center gap-2 px-4"
        style={{ height: "var(--bottom-nav-h)", background: "var(--lc-bars)", borderTop: "1px solid var(--lc-hairline)" }}
      >
        {/* Back one beat — a tinted rounded-square arrow at the SAME height and in
         *  the SAME shape language as the right-rail step nav (SproutSidebar), so
         *  the two bottom bars read as one system. Colored via --lc-* tokens so it
         *  still themes with the rest of LabConcepts. */}
        <button
          type="button"
          onClick={safeIdx > 0 ? () => setIdx(safeIdx - 1) : undefined}
          disabled={safeIdx === 0}
          className="shrink-0 w-11 h-11 rounded-[13px] flex items-center justify-center font-extrabold text-[18px] press-bounce transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: "var(--lc-ahead)", color: "var(--lc-subtext)" }}
          aria-label="Back one part"
          title="Back one part"
        >
          ‹
        </button>
        {isLast && !gated && onReplay && <button type="button" className="lesson-retry" onClick={onReplay}>↻ Try again</button>}
        {/* The 4px beat strip at the panel's top edge is the position tracker,
         *  so the band shows a pager ONLY on question steps — where the numbered
         *  pills add tap-to-jump + an answered ✓ that the strip doesn't carry.
         *  Story steps used to duplicate the strip with little part-dots here;
         *  those are gone (one tracker, at the top). */}
        {pager.length > 1 && isQuestion && (
          <span className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5">
            {pager.map((i, pos) => {
              const ans = getQuizAnswer(quizKey(projectId, taskId, i));
              // Three HONEST states, so the trail shows real results instead of a
              // uniform tick (which made a wrong-but-revealed answer look correct):
              //   correct → green ✓ · attempted-but-not-correct → red ✕ · not-attempted → neutral #
              const correct = !!ans?.correct;       // got it right
              const attempted = !!ans;              // resolved: correct OR answer revealed
              const cur = i === safeIdx;
              const bg = cur
                ? "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))"
                : correct ? "var(--lc-seen)"
                : attempted ? "#ef4444"
                : "var(--lc-ahead)";
              const fg = cur ? "#11111b" : (correct || attempted) ? "#ffffff" : "var(--lc-subtext)";
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`Question ${pos + 1}${correct ? " (correct)" : attempted ? " (wrong)" : ""}`}
                  onClick={() => setIdx(i)}
                  className="rounded-full flex items-center justify-center font-extrabold press-bounce transition-all"
                  style={{ width: 28, height: 28, fontSize: 12, background: bg, color: fg, boxShadow: cur ? "0 3px 10px rgba(255,45,135,0.35)" : "none" }}
                >
                  {cur ? pos + 1 : correct ? "✓" : attempted ? "✕" : pos + 1}
                </button>
              );
            })}
          </span>
        )}
        {mentor && mentorLine && !(pager.length > 1 && isQuestion) ? (
          <div data-testid="mentor-says" className="flex-1 min-w-0 flex items-center gap-2" style={{ paddingLeft: 4 }}>
            <img src={mentor.image} alt={mentor.name} width={42} height={42}
              style={{ width: 42, height: 42, borderRadius: 999, border: "2px solid #fed7aa", objectFit: "cover", flex: "none" }} />
            <div title={stripMarkup(mentorLine)} style={{
              minWidth: 0, background: "#fff7ed", border: "2px solid #fed7aa", borderRadius: 14, padding: "5px 11px",
              fontWeight: 800, fontSize: 14.5, lineHeight: "18px", color: "#7c2d12",
              display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
            }}>{stripMarkup(mentorLine)}</div>
          </div>
        ) : <span className="flex-1" />}
        {gated ? (
          /* Questions: the top-centre "tap an answer" nudge covers this, so keep
           *  the band's right slot empty. Hands-on beats still show their hint. */
          isQuestion ? (
            bandCheckButton
          ) : FRAMED_ACTIVITIES.has(beat.interaction as string) && bandCheckButton ? (
            bandCheckButton
          ) : FRAMED_ACTIVITIES.has(beat.interaction as string) ? (
            /* an ActivityFrame turn: Next keeps its place and look, locked
             * until the turn is done, so there is ONE main button and it never moves */
            <button
              type="button"
              data-testid="next-after-activity"
              disabled
              aria-label="Next, after your turn"
              title="Finish your turn first"
              className="shrink-0 px-5 py-2.5 rounded-full font-extrabold text-[14px] whitespace-nowrap"
              style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b", opacity: 0.45, cursor: "not-allowed" }}
            >
              Next →
            </button>
          ) : (
            <span className={`shrink-0 font-bold ${playQuiz ? "text-[14px]" : "text-[13px]"}`} style={{ color: "var(--lc-subtext)" }}>
              Give it a try ↑
            </span>
          )
        ) : holdPending ? (
          /* The held reveal is the in-board pill (StackSlide); Next keeps its
           * place and look but waits for it, so the teacher holds the class on
           * the picture and the button never moves or changes meaning. */
          <button
            type="button"
            data-testid="next-after-reveal"
            disabled
            aria-label={`Next, after "${stackReveal?.label ?? "Show me"}"`}
            title={`Tap "${stackReveal?.label ?? "Show me"}" first`}
            className="shrink-0 px-5 py-2.5 rounded-full font-extrabold text-[14px] whitespace-nowrap"
            style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b", opacity: 0.45, cursor: "not-allowed" }}
          >
            Next →
          </button>
        ) : beat.assessmentIntro && !isLast ? (
          /* the quiz start card owns its one Start button */
          <span className="shrink-0" />
        ) : !isLast ? (
          <button
            aria-label={isQuestion ? "Next question" : "Next part of this step"}
            type="button"
            onClick={() => setIdx((i) => Math.min(i + 1, beats.length - 1))}
            className="shrink-0 px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce whitespace-nowrap"
            style={{
              background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
            }}
          >
            {isQuestion ? "Next question →" : "Next →"}
          </button>
        ) : onFinish && requireAllAnswers && firstUnanswered >= 0 ? (
          <button
            type="button"
            data-testid="answer-first"
            onClick={() => setIdx(firstUnanswered)}
            className="shrink-0 px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce whitespace-nowrap"
            style={{ background: "var(--lc-ahead)", color: "var(--lc-subtext)" }}
          >
            Answer question {beats.slice(0, firstUnanswered + 1).filter((b) => b.options?.length).length} first
          </button>
        ) : onFinish ? (
          <button
            type="button"
            onClick={onFinish}
            className="shrink-0 px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce whitespace-nowrap"
            style={{
              background: "linear-gradient(135deg, #22C55E, #A3E635)",
              color: "#11111b",
              boxShadow: "0 6px 18px rgba(34,197,94,0.45)",
            }}
          >
            {finishLabel}
          </button>
        ) : null}
      </div>
    </div>
    </BandCheckContext.Provider>
  );
}

function stripMarkup(s: string): string {
  return s.replace(/\*\*/g, "");
}

/** **bold** → highlighted signal word (pink, slightly bigger). */
function renderCaption(text: string): React.ReactNode[] {
  // split on **pink-bold** AND `inline code`; anything else passes through verbatim
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <span key={i} style={{ color: "var(--snap-pink)" }}>
          {part.slice(2, -2)}
        </span>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 1) {
      return (
        <code
          key={i}
          style={{
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
            fontSize: "0.92em",
            padding: "0.05em 0.34em",
            borderRadius: 5,
            background: "var(--lc-nudge)",
            color: "var(--lc-activity)",
            fontWeight: 700,
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

/** Inline MCQ for a question beat, renders in the slide canvas (no popup).
 *  Tap an option → its feedback shows. A correct pick locks the panel, awards
 *  XP (via onAnswer) and unlocks "Next" (via onResolved). The child gets ONE
 *  retry: after a second wrong pick we reveal the right answer (highlighted)
 *  and unlock "Next" anyway, so a 6-year-old is never trapped. Every pick ,
 *  right or wrong, is reported to onAnswer for persistence. */
const MAX_TRIES = 2; // first attempt + one retry

/** A coded diagram above a question's options — reuses the shared fraction kit so a
 *  word problem is CONCRETE (two pizzas to compare, a number line, or one pizza),
 *  never floating text. */
/** Candy-shop number-bond figure colours (match CandyStage's stage views). */
const CF = { pink: "#f5588f", blue: "#5b8def", gold: "#f4b942", empty: "#fdeede", border: "#e7b98d" };

/** A ten-frame: `a` pink boxes, `b` blue, the rest empty, so "how many more"
 *  is countable on the teach card just like in the stage. */
/** A clean, outlined TEN-FRAME teaching diagram (coding-diagram house style): a
 *  crisp ink-bordered frame; filled counters are flat pink/blue with one soft
 *  highlight; empty cells are pale with a light outline (the "missing part"). */
/** `extra` = candies that do NOT fit the frame, drawn loose beside it. Without it a
 *  "a full ten and 2 more" card shows a full frame and nothing else, so the "2 more"
 *  — the whole point of the question — is invisible and the child answers from the
 *  words alone. Loose candies make ten-and-some-more countable, which is exactly the
 *  make-a-ten picture the within-20 work rests on. */
/** The leftover candies beside a FULL frame are a THIRD quantity, not more of
 *  the part that completed the ten: on "8 + 5", the 2 that finishes the frame
 *  and the 3 left over were both blue, so the split of the 5 into 2 + 3 — the
 *  whole reason the 5 was broken up — was invisible. Gold marks the leftover. */
function TenFrameFig({ frame, a, b, extra = 0, extraFilled, sentence, token, inQuestion, extraColor = "gold" }: { frame: number; a: number; b: number; extra?: number; extraFilled?: number; sentence?: string; token?: string; inQuestion?: boolean; extraColor?: "gold" | "blue" }) {
  const lit = extraFilled ?? extra; // default: the loose candies are ones the child HAS
  const rows = frame > 5 ? 2 : 1;
  const cols = Math.ceil(frame / rows);
  const cells = Array.from({ length: frame }, (_, i) => (i < a ? "p" : i < a + b ? "b" : "e"));
  const px = 34;
  const Cell = ({ c, loose }: { c: "p" | "b" | "g" | "e"; loose?: boolean }) => (
    // dashed = an EMPTY place waiting to be filled; a real candy keeps a solid
    // outline whether it sits in the frame or loose beside it.
    <div style={{ position: "relative", width: px, height: px, borderRadius: 9, border: `2px ${loose && c === "e" ? "dashed" : "solid"} ${c === "e" ? "#c7cfe0" : INK}`, background: c === "p" ? CF.pink : c === "b" ? CF.blue : c === "g" ? CF.gold : "#f6f8fc", display: "grid", placeItems: "center" }}>
      {c !== "e" && <span aria-hidden style={{ position: "absolute", left: 7, top: 6, width: 10, height: 6, borderRadius: 4, background: "rgba(255,255,255,.55)" }} />}
      {/* a transfer question ("5 birds, 2 more fly in") keeps the 5-and-2
          structure but must NOT show candy — one emoji per filled cell. */}
      {c !== "e" && token ? <span aria-hidden style={{ fontSize: px * 0.58, lineHeight: 1 }}>{token}</span> : null}
    </div>
  );
  // The number sentence the picture is making. Derived (and colour-coded to the
  // counters) for the make-a-ten case — a + b fills the frame exactly and the
  // rest sit loose — so "why was the 5 broken up?" is answered ON the slide
  // instead of in `say`, which a stepFocus lesson never renders.
  // NEVER derived on a question figure: "What number is 10 and 2 more?" is a real
  // beat in the candy lesson (candy-shop-combos.json), and a figure that answers
  // its own question is worse than one that says nothing. A question that WANTS a
  // sentence authors `sentence` explicitly.
  const isMakeTen = !inQuestion && extra > 0 && b > 0 && a + b === frame && lit === extra;
  const Num = ({ v, col }: { v: number; col: string }) => <span style={{ color: col }}>{v}</span>;
  const line = sentence !== undefined
    ? (sentence ? <span>{sentence}</span> : null)
    : isMakeTen
      ? <span><Num v={a} col={CF.pink} /> + <Num v={b} col={CF.blue} /> = {frame}, and <Num v={extra} col={extraColor === "blue" ? CF.blue : "#b8860b"} /> more = {frame + extra}</span>
      : null;
  return (
    <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
        <div style={{ display: "inline-grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 7, padding: 9, borderRadius: 13, background: "#fff", border: `2.5px solid ${INK}`, boxShadow: "0 4px 10px rgba(43,51,80,.12)" }}>
          {cells.map((c, i) => <Cell key={i} c={c} />)}
        </div>
        {extra > 0 ? (
          <>
            <span aria-hidden style={{ fontSize: 22, fontWeight: 900, color: "#7a8296" }}>+</span>
            <div style={{ display: "inline-flex", gap: 7 }}>
              {Array.from({ length: extra }, (_, i) => <Cell key={i} c={i < lit ? (extraColor === "blue" ? "b" : "g") : "e"} loose />)}
            </div>
          </>
        ) : null}
      </div>
      {line ? (
        <div className="font-extrabold tabular-nums" style={{ fontSize: 17, color: "#3d4663", letterSpacing: "0.01em" }}>{line}</div>
      ) : null}
    </div>
  );
}

/** A part-part-whole "cherry": whole on top (gold), two parts below. */
function BondCherryFig({ whole, a, b }: { whole: number; a: number; b: number }) {
  return (
    <svg width="150" height="112" viewBox="0 0 150 112" aria-label="number bond">
      <line x1="75" y1="34" x2="36" y2="82" stroke="#c99" strokeWidth="3" />
      <line x1="75" y1="34" x2="114" y2="82" stroke="#c99" strokeWidth="3" />
      <circle cx="75" cy="24" r="21" fill={CF.gold} stroke="#c99" strokeWidth="3" />
      <text x="75" y="31" textAnchor="middle" fontSize="20" fontWeight="800" fill="#4a2f22">{whole}</text>
      <circle cx="36" cy="88" r="19" fill={CF.pink} stroke="#c99" strokeWidth="3" />
      <text x="36" y="95" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">{a}</text>
      <circle cx="114" cy="88" r="19" fill={CF.blue} stroke="#c99" strokeWidth="3" />
      <text x="114" y="95" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">{b}</text>
    </svg>
  );
}

/** A staircase of a number's DISTINCT bonds (0+n, 1+(n-1) …). `filled` rungs are
 *  revealed with real numbers; the rest are "? and ?" — the prove-it visual for
 *  "how many ways, and have I found them all?". */
/** "Ways to make N" — the systematic decomposition a teacher walks the class
 *  through: the whole is named once, then every part-pair IN ORDER (0+n, 1+…),
 *  each an ink-outlined pink + blue tile summing to the whole. Unfound pairs are
 *  dashed "?" tiles, so "have we found them ALL?" is visible. Coding-diagram style. */
function BondStaircaseFig({ whole, filled, caption }: { whole: number; filled: number; caption?: string }) {
  const rungs = Math.floor(whole / 2) + 1;
  const W = 480;
  // The line the CHILD reads. Authorable because the rule this screen also has
  // to state — a swapped pair is the SAME pair — otherwise lives only in `say`
  // (never rendered on a stepFocus lesson) and `teacherNote` (Tips tab). SVG
  // text does not wrap, so "\n" is an explicit line break and the frame grows.
  const capLines = (caption ?? "One whole, many pairs of parts: part + part = whole.").split("\n").filter(Boolean);
  // Columns are ALIGNED (no per-row stagger). The stagger read as a staircase but
  // fought what this figure is for: seeing the left column climb 0,1,2 while the
  // right falls 5,4,3. Aligned, each column is a sequence you can read down.
  const tileH = 26, gutter = 12, rowH = tileH + gutter, top = 44;
  // bottom allowance clears the caption descenders, +15 per extra caption line
  const H = top + rungs * rowH + 32 + (capLines.length - 1) * 15;
  const xp = 162, xb = xp + 74, tw = 34;   // pink tile, blue tile, tile width
  const yMid = (k: number) => top + k * rowH + tileH / 2;
  const Tile = ({ x, y, val, col, lit }: { x: number; y: number; val: number | string; col: string; lit: boolean }) => (
    <g>
      <rect x={x} y={y} width={tw} height={tileH} rx={7} fill={lit ? col : "#fff"} stroke={lit ? INK : "#b9c2d6"} strokeWidth={1.8} strokeDasharray={lit ? undefined : "3 3"} />
      <text x={x + tw / 2} y={y + tileH / 2 + 6} textAnchor="middle" fontSize={16} fontWeight="900" fill={lit ? "#fff" : "#aab3c6"}>{val}</text>
    </g>
  );
  /** The pattern stated ONCE per column, as an arrow running down beside it.
   *  It was five stacked "+1"/"-1" chips wedged into the row gaps — the gaps are
   *  the tightest space on the figure and the rule is the same every time, so
   *  repeating it just made it unreadable. The empty margins either side are the
   *  right home for it. Just the number: the arrow already carries the direction,
   *  so a "goes up"/"goes down" label only added words too small to read. */
  const Rule = ({ cx, label, col }: { cx: number; label: string; col: string }) => {
    const yA = yMid(0), yB = yMid(Math.min(filled, rungs) - 1);
    const head = yB - 7, mid = (yA + yB) / 2;
    return (
      <g style={fx("ld-rise", 0.5)}>
        <line x1={cx} y1={yA} x2={cx} y2={head} stroke={col} strokeWidth={2.4} strokeLinecap="round" opacity={0.55} />
        <path d={`M ${cx - 5.5} ${head} L ${cx} ${head + 7.5} L ${cx + 5.5} ${head} Z`} fill={col} opacity={0.55} />
        <g transform={`translate(${cx} ${mid})`}>
          <rect x={-21} y={-14} width={42} height={28} rx={14} fill="#fff" stroke={col} strokeWidth={2} />
          <text x={0} y={6} textAnchor="middle" fontSize={16} fontWeight="900" fill={col}>{label}</text>
        </g>
      </g>
    );
  };
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-pop", 0.04)}><TagPill cx={W / 2} y={4} label={`WAYS TO MAKE ${whole}`} color="#c99a2f" /></g>
        {Array.from({ length: rungs }, (_, k) => {
          const lit = k < filled;
          const y = top + k * rowH;
          return (
            <g key={k} style={fx("ld-rise", 0.16 + k * 0.09)}>
              <Tile x={xp} y={y} val={lit ? k : "?"} col={CF.pink} lit={lit} />
              <text x={xp + 54} y={y + tileH / 2 + 4.5} textAnchor="middle" fontSize={12.5} fontWeight="800" fill="#475069">and</text>
              <Tile x={xb} y={y} val={lit ? whole - k : "?"} col={CF.blue} lit={lit} />
              {lit && <text x={xb + tw + 78} y={y + tileH / 2 + 5.5} fontSize={14} fontWeight="900" fill={OPEN_GREEN}>= {whole}</text>}
            </g>
          );
        })}
        {filled > 1 ? <Rule cx={xp - 40} label="+1" col={CF.pink} /> : null}
        {filled > 1 ? <Rule cx={xb + tw + 32} label="−1" col={CF.blue} /> : null}
        <g style={fx("ld-rise", 0.2 + rungs * 0.09)}>
          {capLines.map((ln, i) => (
            <Caption key={i} cx={W / 2} y={H - 13 - (capLines.length - 1 - i) * 15} text={ln} />
          ))}
        </g>
      </svg>
    </Frame>
  );
}

/** One candy cell (a glossy pink/blue candy or an empty box) for the candy
 *  ten-frame, so the concept card reads as the candy shop, not a plain grid. */
function CandyCell({ kind, px = 30 }: { kind: "p" | "b" | "e"; px?: number }) {
  const col = kind === "p" ? CF.pink : kind === "b" ? CF.blue : null;
  return (
    <div className="rounded-md relative" style={{ width: px, height: px, background: col ?? CF.empty, border: `1px solid ${CF.border}` }}>
      {col && <span className="absolute rounded-full" aria-hidden style={{ left: px * 0.2, top: px * 0.17, width: px * 0.3, height: px * 0.2, background: "rgba(255,255,255,.6)" }} />}
    </div>
  );
}

/** A cohesive candy-shop worked example: the CUSTOMER + a candy ten-frame + the
 *  bond cherry + the number sentence, so a concept slide looks like the candy
 *  shop (the order IS the number bond) instead of a floating diagram. */
function BondScene({ whole, a, b, customer }: { whole: number; a: number; b: number; frame?: number; customer?: string }) {
  // little candy dots so a "part" is a NUMBER and a QUANTITY at once.
  const Dots = ({ n, color }: { n: number; color: string }) => (
    <div className="flex flex-wrap justify-center" style={{ gap: 2, maxWidth: 92 }}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="rounded-full" aria-hidden style={{ width: 10, height: 10, background: color, border: "1px solid rgba(0,0,0,.12)" }} />
      ))}
    </div>
  );
  const Node = ({ n, color, label, ink, size, dots }: { n: number; color: string; label: string; ink: string; size: number; dots?: number }) => (
    <div className="flex flex-col items-center" style={{ gap: 5 }}>
      <span className="font-extrabold uppercase" style={{ fontSize: 10, letterSpacing: 1, color: "var(--ctp-subtext1)" }}>{label}</span>
      <div className="grid place-items-center rounded-full" style={{ width: size, height: size, background: color, color: ink, fontSize: Math.round(size * 0.46), fontWeight: 900, border: "3px solid rgba(255,255,255,.7)", boxShadow: "0 3px 0 rgba(0,0,0,.1)" }}>{n}</div>
      {dots != null ? <Dots n={dots} color={color} /> : null}
    </div>
  );
  // Modest, borderless part-part-whole (house scale — supports the title, doesn't
  // dominate): THE WHOLE, connectors down to two PART circles (number + that many
  // candies), and the number sentence. Labels use --ctp- tokens; pink/blue/gold are
  // the lesson's manipulative colours.
  return (
    <div className="flex flex-col items-center" style={{ gap: 7 }}>
      {customer && customer !== "tiny" ? (
        <img src={`/tiny/candy/cast/${customer}.png`} alt="" draggable={false} style={{ height: 40, objectFit: "contain", filter: "drop-shadow(0 2px 2px rgba(0,0,0,.15))" }} />
      ) : null}
      <Node n={whole} color={CF.gold} label="the whole" ink="#4a2f22" size={54} />
      <svg width="140" height="20" viewBox="0 0 140 20" aria-hidden style={{ marginTop: -2, marginBottom: -2 }}>
        <line x1="70" y1="1" x2="34" y2="19" stroke="var(--ctp-overlay1)" strokeWidth="3" strokeLinecap="round" />
        <line x1="70" y1="1" x2="106" y2="19" stroke="var(--ctp-overlay1)" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className="flex items-start justify-center" style={{ gap: 20 }}>
        <Node n={a} color={CF.pink} label="part" ink="#fff" size={46} dots={a} />
        <span className="font-black" style={{ fontSize: 24, color: "var(--ctp-overlay1)", marginTop: 20 }}>+</span>
        <Node n={b} color={CF.blue} label="part" ink="#fff" size={46} dots={b} />
      </div>
      <div className="font-extrabold tabular-nums" style={{ fontSize: 22, lineHeight: 1, marginTop: 3 }}>
        <span style={{ color: CF.pink }}>{a}</span> + <span style={{ color: CF.blue }}>{b}</span> = <span style={{ color: "#3a9d3a" }}>{whole}</span>
      </div>
    </div>
  );
}

/** Two HANDS making a bond: the left hand shows `a` fingers up (pink), the right
 *  shows `b` up (blue) — the embodied "you be the two parts" step. Fingers not
 *  raised sit down and grey, so the count is unmistakable. */
/** A clean, flat OUTLINED hand (coding-diagram style): palm + four fingers + a
 *  thumb, all ink-stroked and tinted. `n` fingers stand up; the rest fold to
 *  short nubs, so the count is unmistakable. baseY = the palm's bottom edge. */
function MiniHand({ n, tint, cx, baseY, flip }: { n: number; tint: string; cx: number; baseY: number; flip?: boolean }) {
  const heights = [22, 27, 24, 18]; // index → pinky raised heights
  const upCount = Math.min(n, 4);
  const palmTop = baseY - 26;
  return (
    <g transform={flip ? `translate(${2 * cx} 0) scale(-1 1)` : undefined}>
      {/* fingers (drawn first; the palm hides their roots) */}
      {heights.map((h, i) => {
        const fh = i < upCount ? h : 7;
        const fxx = cx - 18 + i * 12;
        return <rect key={i} x={fxx - 5} y={palmTop - fh} width={10} height={fh + 12} rx={5} fill={tint} stroke={INK} strokeWidth={1.6} />;
      })}
      {/* thumb (the 5th finger) angled out to the side */}
      <rect x={cx + 17} y={baseY - 18} width={10} height={n >= 5 ? 22 : 12} rx={5} fill={tint} stroke={INK} strokeWidth={1.6} transform={`rotate(36 ${cx + 22} ${baseY - 7})`} />
      {/* palm on top */}
      <rect x={cx - 25} y={palmTop} width={50} height={30} rx={12} fill={tint} stroke={INK} strokeWidth={1.8} />
    </g>
  );
}

/** A part-part-whole NUMBER-BOND teaching diagram: the WHOLE on top, connectors
 *  down to the two PARTS — drawn as two hands (a fingers + b fingers), the
 *  concrete anchor for the unplugged "your two hands are the parts" step. Built
 *  in the coding-diagram house style (ink outlines, TagPill labels, staged
 *  reveal + a Caption a teacher reads), so it EXPLAINS rather than decorates. */
function HandBondFig({ whole, a, b }: { whole: number; a: number; b: number }) {
  const W = 460, H = 216;
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        {/* WHOLE */}
        <g style={fx("ld-pop", 0.05)}>
          <TagPill cx={W / 2} y={2} label="WHOLE" color="#c99a2f" />
          <circle cx={W / 2} cy={50} r={25} fill={CF.gold} stroke={INK} strokeWidth={2.2} />
          <text x={W / 2} y={58} textAnchor="middle" fontSize={25} fontWeight="900" fill="#4a2f22">{whole}</text>
        </g>
        {/* connectors down to the two hands (the parts) */}
        <g style={fx("ld-rise", 0.2)}>
          <line x1={W / 2 - 15} y1={72} x2={162} y2={100} stroke="#64748b" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={W / 2 + 15} y1={72} x2={298} y2={100} stroke="#64748b" strokeWidth={2.5} strokeLinecap="round" />
        </g>
        {/* the two HANDS = the two parts */}
        <g style={fx("ld-pop", 0.32)}><MiniHand n={a} tint="#ffc7dc" cx={150} baseY={156} /></g>
        <g style={fx("ld-pop", 0.42)}><MiniHand n={b} tint="#c9e0ff" cx={310} baseY={156} flip /></g>
        {/* PART labels */}
        {/* "PART: 2" not "PART 2" — without the colon a child reads it as "the second
            part" rather than "a part worth 2", which is the quantity being taught. */}
        <g style={fx("ld-rise", 0.55)}><TagPill cx={150} y={166} label={`PART: ${a}`} color={CF.pink} /></g>
        <g style={fx("ld-rise", 0.6)}><TagPill cx={310} y={166} label={`PART: ${b}`} color={CF.blue} /></g>
        {/* the number sentence + caption */}
        <g style={fx("ld-rise", 0.72)}>
          <text x={W / 2} y={172} textAnchor="middle" fontSize={19} fontWeight="900" fill="#3a3f55">{a} + {b} = {whole}</text>
        </g>
        <g style={fx("ld-rise", 0.82)}><Caption cx={W / 2} y={201} text="Two parts join to make one whole — a number bond." /></g>
      </svg>
    </Frame>
  );
}


/** A CONCEPT slide that is graphics-first: one big coded number-bond figure and
 *  a short caption below (the teacher reads `say` aloud). Keeps the learning
 *  VISUAL for a 6-year-old instead of a paragraph. bondScene is already large,
 *  so it isn't scaled up. */
export function FigureSlide({ figure, caption, say, projectId }: { figure: NonNullable<LessonTheoryBeat["figure"]>; caption?: string; say?: string; projectId?: string }) {
  const filled = useContext(SlideDensityCtx) === "filled";
  // Matches the platform's concept-slide house style (ExplainerSlide): text-forward,
  // centered, fills the board (inset-0), NO background/box of its own, title + say in
  // --ctp- design tokens, and a MODEST supporting figure that never dominates.
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-3 px-6 py-5 overflow-hidden">
      {caption ? (
        <div className="font-extrabold leading-tight" style={{ fontSize: filled ? 21 : 20, color: "var(--ctp-text)", textWrap: "balance", maxWidth: filled ? 760 : 620 }}>{renderCaption(caption)}</div>
      ) : null}
      {/* 250 was a single budget for every figure, but a slide WITHOUT narration
          has that room going spare — and squeezing a tall figure into 250 is what
          forced the bond staircase into a 10px gutter. Give the space back when
          there is no `say` under it. */}
      <div className="grid place-items-center overflow-auto thin-scroll" style={{ maxWidth: "100%", maxHeight: filled ? (say ? 290 : 320) : say ? 250 : 320 }}>
        <QuestionFigure figure={figure} projectId={projectId} />
      </div>
      {say ? (
        <p className="font-semibold" style={{ fontSize: 14, lineHeight: 1.45, color: "var(--ctp-subtext1)", maxWidth: 560, textWrap: "balance" }}>{say}</p>
      ) : null}
    </div>
  );
}

/** One base-10 unit for the place-value figure: a TOWER (ten floors), a FLOOR
 *  (ten rooms) or a single ROOM — the tower lesson's manipulative, drawn small. */
function PVUnit({ kind }: { kind: "tower" | "floor" | "room" }) {
  const clay = "#E4572E", clayD = "#BC3F1B", glow = "#FFCB4D";
  if (kind === "tower") return (
    <div style={{ width: 16, height: 40, background: clay, border: `1.5px solid ${clayD}`, borderRadius: 2, display: "grid", gridTemplateRows: "repeat(5,1fr)", gap: 1, padding: 1.5 }}>
      {Array.from({ length: 10 }, (_, i) => <span key={i} style={{ background: glow, borderRadius: 0.5 }} />)}
    </div>
  );
  if (kind === "floor") return (
    <div style={{ width: 40, height: 10, background: clay, border: `1.5px solid ${clayD}`, borderRadius: 2, display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 1.5, padding: 1.5 }}>
      {Array.from({ length: 5 }, (_, i) => <span key={i} style={{ background: glow }} />)}
    </div>
  );
  return <div style={{ width: 12, height: 12, background: clay, border: `1.5px solid ${clayD}`, borderRadius: 2, display: "grid", placeItems: "center" }}><span style={{ width: 5, height: 5, background: glow }} /></div>;
}
function PVGroup({ count, cap, sub, kind }: { count: number; cap: string; sub: string; kind: "tower" | "floor" | "room" }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex flex-wrap items-end justify-center gap-1" style={{ maxWidth: 108, minHeight: 42 }}>
        {count === 0
          ? <span className="grid place-items-center" style={{ width: 40, height: 40, border: "2px dashed #c99a64", borderRadius: 6, color: "#b07a4e", fontWeight: 900 }}>0</span>
          : Array.from({ length: count }, (_, i) => <PVUnit key={i} kind={kind} />)}
      </div>
      <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1, color: "#E4572E" }}>{count}</div>
      <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1, color: "#0E7C7B" }}>{cap}</div>
      <div style={{ fontSize: 9, fontWeight: 700, color: "#8a5a3a" }}>{sub}</div>
    </div>
  );
}
/** Place-value figure (Maya's Tower Crew): the number as base-10 towers/floors/
 *  rooms + its expanded form, so a concept beat SHOWS the number (like bondScene
 *  shows a bond). An empty (0) group teaches the zero placeholder. */
function PlaceValueFig({ hundreds, tens, ones }: { hundreds: number; tens: number; ones: number }) {
  const n = hundreds * 100 + tens * 10 + ones;
  const three = hundreds > 0 || n >= 100;
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-4 rounded-3xl" style={{ background: "linear-gradient(180deg,#eaf6f0,#d6ede2)", border: "3px solid #b6d8c9", boxShadow: "0 4px 0 #b6d8c9" }}>
      <div className="flex items-end justify-center gap-4 flex-wrap">
        {three && <PVGroup count={hundreds} cap="HUNDREDS" sub="TOWERS" kind="tower" />}
        <PVGroup count={tens} cap="TENS" sub="FLOORS" kind="floor" />
        <PVGroup count={ones} cap="ONES" sub="ROOMS" kind="room" />
      </div>
      <div className="text-[22px] font-extrabold tabular-nums" style={{ color: "#2B2118", lineHeight: 1 }}>
        {three ? <><span style={{ color: "#0E7C7B" }}>{hundreds * 100}</span> + </> : null}
        <span style={{ color: "#0E7C7B" }}>{tens * 10}</span> + <span style={{ color: "#0E7C7B" }}>{ones}</span> = <span style={{ color: "#E4572E" }}>{n}</span>
      </div>
    </div>
  );
}

/* ── Probability kit (G7) ─────────────────────────────────────────────────────
 *  Every one of these is CODED, never art. The lesson is entirely about counting
 *  things accurately, and a diffusion model cannot count: the tower shipped a
 *  12-floor tower under "ten floors make a hundred" and pizza a 6-slice pizza
 *  under "4 kids share 1 pizza". A miscounted spinner here would teach the
 *  opposite of the lesson. */

const PROB_FX = `
@keyframes cb-coin-in { 0% { opacity:0; transform:translateY(-8px) scale(.6) } 70% { opacity:1; transform:translateY(0) scale(1.1) } 100% { opacity:1; transform:none } }
`;

const COIN_HEADS = { face: "#f0c96b", edge: "#b98d24", ink: "#5c440d" };
const COIN_TAILS = { face: "#d3dae4", edge: "#9aa6b6", ink: "#3e4756" };

/** The opening hook: one coin, tossed N times, results in a row. Heads and tails
 *  are tinted differently so "7 heads, 1 tail" reads in a single glance , that
 *  lopsidedness IS the hook. They pop in one at a time (a stagger, not a timer),
 *  because a row that simply appears has no suspense in it. */
function CoinRowFig({ results }: { results: boolean[] }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <style>{PROB_FX}</style>
      <div className="flex items-center justify-center gap-1.5 flex-wrap">
        {results.map((h, i) => {
          const c = h ? COIN_HEADS : COIN_TAILS;
          return (
            <svg
              key={i}
              width={44}
              height={44}
              viewBox="0 0 44 44"
              role="img"
              aria-label={h ? "heads" : "tails"}
              style={{ animation: `cb-coin-in .34s cubic-bezier(.34,1.56,.64,1) both`, animationDelay: `${i * 0.16}s` }}
            >
              <circle cx={22} cy={22} r={19} fill={c.edge} />
              <circle cx={22} cy={22} r={16} fill={c.face} />
              <text x={22} y={23} textAnchor="middle" dominantBaseline="middle" fontSize={17} fontWeight={900} fill={c.ink}>
                {h ? "H" : "T"}
              </text>
            </svg>
          );
        })}
      </div>
      <div className="font-extrabold" style={{ fontSize: 14, color: "var(--ctp-subtext1)" }}>
        {results.filter(Boolean).length} heads · {results.filter((r) => !r).length} {results.filter((r) => !r).length === 1 ? "tail" : "tails"}
      </div>
    </div>
  );
}


/** The 0-to-1 line with its five word anchors. Only 0 and 1 have fixed meanings,
 *  so the ends are inked and the middle three are drawn lighter , the visual says
 *  what the caption says. */
/** A results table (the Lab's rounds, a company's plays, the honest calibration
 *  runs). Deliberately generic , cells arrive pre-formatted as strings, so one
 *  renderer serves every table in the lesson.
 *
 *  It scrolls INSIDE its own container: a five-column table on a phone must not
 *  make the whole board scroll sideways. Digits are tabular so the columns the
 *  child is asked to COMPARE actually line up , that comparison is the lesson. */
function DataTableFig({ cols, rows, caption, highlight }: { cols: string[]; rows: string[][]; caption?: string; highlight?: number }) {
  return (
    <div className="flex flex-col items-center gap-2 w-full">
      {caption ? <div className="font-extrabold" style={{ fontSize: 13.5, color: "var(--ctp-subtext1)" }}>{caption}</div> : null}
      <div className="overflow-x-auto thin-scroll" style={{ maxWidth: "100%" }}>
        <table style={{ borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
          <thead>
            <tr>
              {cols.map((c, i) => (
                <th key={i} style={{ padding: "6px 12px", fontSize: 12, fontWeight: 900, color: "#64748b", textAlign: i === 0 ? "left" : "right", borderBottom: `2px solid ${INK}`, whiteSpace: "nowrap" }}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri} style={highlight === ri ? { background: "#fef3c7" } : undefined}>
                {r.map((cell, ci) => (
                  <td
                    key={ci}
                    style={{
                      padding: "6px 12px",
                      fontSize: 13.5,
                      fontWeight: ci === 0 || highlight === ri ? 900 : 700,
                      color: ci === 0 ? "#334155" : "#1f2937",
                      textAlign: ci === 0 ? "left" : "right",
                      borderBottom: "1px solid #e2e8f0",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** One coded prop for a story beat that has no art.
 *
 *  Without it these beats fall through ConceptBeats' entire branch chain to the
 *  floating-dragon placeholder — fine in a Grade-1 lesson, nonsense in a
 *  Grade-7 one about judging corporate claims. Drawn rather than generated, for
 *  the same reason everything else in this lesson is: the subject is counting,
 *  and a diffusion model cannot count. */
/** A bag of countable objects. The question asks HOW MANY, so the picture has to
 *  be countable — the same rule that makes the pizza get cut in code rather than
 *  illustrated (`FractionDiagrams.tsx:51`). An image model asked for four reds
 *  returns six. */
function CountBagFig({ balls, caption }: { balls: { color: "red" | "blue" | "green" | "yellow"; n: number }[]; caption?: string }) {
  const FILL = { red: "#dc2626", blue: "#2563eb", green: "#15803d", yellow: "#d9a012" } as const;
  const flat = balls.flatMap((b) => Array.from({ length: b.n }, () => b.color));
  const cols = Math.min(6, Math.max(5, Math.ceil(flat.length / 2)));
  const R = 16, GAP = 9;
  const rows = Math.ceil(flat.length / cols);
  const W = cols * (R * 2 + GAP) + GAP + 30;
  const H = rows * (R * 2 + GAP) + GAP + 40 + (caption ? 20 : 0);
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: W, display: "block", margin: "0 auto" }}
         role="img" aria-label={balls.map((b) => `${b.n} ${b.color}`).join(", ")}>
      <rect x={5} y={13} width={W - 10} height={H - (caption ? 36 : 16) - 13} rx={20} fill="#f6f2e8" stroke="#b08a5a" strokeWidth={3} />
      <path d={`M${W / 2 - 34} 15 q34 -17 68 0`} fill="none" stroke="#b08a5a" strokeWidth={3} />
      {flat.map((c, i) => {
        const cx = 15 + GAP + R + (i % cols) * (R * 2 + GAP);
        const cy = 30 + GAP + R + Math.floor(i / cols) * (R * 2 + GAP);
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={R} fill={FILL[c]} />
            <circle cx={cx - R * 0.34} cy={cy - R * 0.36} r={R * 0.26} fill="#ffffff" opacity={0.42} />
          </g>
        );
      })}
      {caption ? (
        <text x={W / 2} y={H - 6} textAnchor="middle" fontSize={12.5} fontWeight={800} fill={SUB}>{caption}</text>
      ) : null}
    </svg>
  );
}

function ProbObjectFig({ object, label }: { object: "cap" | "sealedBox" | "twoClaims" | "coinAndDie" | "spinner8"; label?: string }) {
  const art = (() => {
    // The spinner three questions in a row ask about. Compact variant: legend
    // only, no takeaway line, so it fits above a question's options.
    if (object === "spinner8") return <Spinner8 compact />;
    if (object === "cap") {
      // Asymmetric on purpose and visibly so: the child is about to be asked why
      // it is not 50-50, and "look at the shape" has to be an available answer.
      return (
        <svg width={190} height={130} viewBox="0 0 190 130" role="img" aria-label="a bottle cap, open side up and open side down">
          <g transform="translate(8,18)">
            <ellipse cx={38} cy={62} rx={34} ry={12} fill="#9a3412" />
            <path d="M4 62 L4 48 Q38 34 72 48 L72 62 Z" fill="#c2410c" />
            <ellipse cx={38} cy={48} rx={34} ry={12} fill="#7c2d12" />
            <ellipse cx={38} cy={49} rx={27} ry={8.5} fill="#431407" />
            <text x={38} y={100} textAnchor="middle" fontSize={11} fontWeight={900} fill="#64748b">open side UP</text>
          </g>
          <g transform="translate(104,18)">
            <ellipse cx={38} cy={64} rx={34} ry={11} fill="#7c2d12" />
            <path d="M4 64 L4 54 Q38 30 72 54 L72 64 Z" fill="#ea580c" />
            <path d="M10 56 Q38 36 66 56" stroke="#fb923c" strokeWidth={3} fill="none" strokeLinecap="round" />
            <text x={38} y={100} textAnchor="middle" fontSize={11} fontWeight={900} fill="#64748b">open side DOWN</text>
          </g>
        </svg>
      );
    }
    if (object === "sealedBox") {
      return (
        <svg width={150} height={126} viewBox="0 0 120 100" role="img" aria-label="a sealed box">
          <rect x={16} y={30} width={88} height={58} rx={6} fill="#94a3b8" />
          <rect x={16} y={30} width={88} height={14} rx={5} fill="#64748b" />
          <path d="M16 44 h88" stroke="#475569" strokeWidth={2} />
          <rect x={52} y={26} width={16} height={22} rx={3} fill="#334155" />
          <text x={60} y={72} textAnchor="middle" fontSize={26} fontWeight={900} fill="#f8fafc">?</text>
        </svg>
      );
    }
    if (object === "twoClaims") {
      // Two identical badges. The identical-ness IS the point: nothing about the
      // claims tells them apart, so only the data can.
      return (
        <svg width={300} height={112} viewBox="0 0 300 112" role="img" aria-label="two companies making the same 40 percent claim">
          {[0, 156].map((x, i) => (
            <g key={i} transform={`translate(${x},10)`}>
              <rect x={0} y={0} width={144} height={78} rx={12} fill="#ffffff" stroke="#1e293b" strokeWidth={2.5} />
              <rect x={0} y={0} width={144} height={22} rx={11} fill="#1e293b" />
              <text x={72} y={15.5} textAnchor="middle" fontSize={11.5} fontWeight={900} fill="#f8fafc">
                {i ? "LuckyDrop" : "GemSpin"}
              </text>
              <text x={72} y={52} textAnchor="middle" fontSize={24} fontWeight={900} fill="#3b82f6">40%</text>
              <text x={72} y={68} textAnchor="middle" fontSize={10} fontWeight={800} fill="#64748b">chance to win</text>
            </g>
          ))}
        </svg>
      );
    }
    return (
      <svg width={200} height={116} viewBox="0 0 200 116" role="img" aria-label="a coin and a die">
        <g transform="translate(24,22)">
          <circle cx={34} cy={34} r={32} fill="#b98d24" />
          <circle cx={34} cy={34} r={27} fill="#f0c96b" />
          <text x={34} y={35} textAnchor="middle" dominantBaseline="middle" fontSize={26} fontWeight={900} fill="#5c440d">H</text>
        </g>
        <text x={100} y={62} textAnchor="middle" fontSize={22} fontWeight={900} fill="#64748b">+</text>
        <g transform="translate(120,22)">
          <rect x={0} y={0} width={64} height={64} rx={12} fill="#ffffff" stroke="#1e293b" strokeWidth={2.5} />
          {[[18, 18], [46, 18], [18, 32], [46, 32], [18, 46], [46, 46]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={5} fill="#1e293b" />
          ))}
        </g>
      </svg>
    );
  })();
  return (
    <div className="flex flex-col items-center gap-1.5">
      {art}
      {label ? <span className="font-extrabold" style={{ fontSize: 13, color: "var(--ctp-subtext1)" }}>{label}</span> : null}
    </div>
  );
}

/** Quotes the child's own locked-in prediction back at them.
 *
 *  This exists because the lesson's teaching moments are all prediction-then-
 *  evidence, and in the source material a tutor closes each one by hand ("you
 *  said one half; we got 14 out of 40"). With no tutor in the room, the lesson
 *  has to say it, and it has to say THEIR answer , a generic "you may have
 *  guessed 1/2" is not the same beat at all.
 *
 *  When the source beat was never answered it does NOT return null. "A
 *  slightly emptier slide" is true only where the beat carries something else;
 *  on a beat whose figure is its only visual (blip-l4-new-eyes the-drop-hurts
 *  beat 0 — no options, no explainer, no scene) returning null leaves a card
 *  reading "Here is your call, in your own words" over blank space, and the
 *  validator's blank-beat guard cannot catch it because `figure` counts as a
 *  visual (validate-lessons.ts:280). So say the honest thing instead, and give
 *  the child something to do. Still never fabricates an answer. */
function CommitRecallFig({ projectId, fromTask, fromBeat, prefix }: { projectId?: string; fromTask: string; fromBeat: number; prefix?: string }) {
  const saved = getQuizAnswer(quizKey(projectId, fromTask, fromBeat));
  const label = saved?.label;
  // The honest "no answer saved" box is Module 7's; the shipped G7/G8 lessons
  // keep their original behaviour (nothing) so this branch changes no copy there.
  if (!label && !projectId?.startsWith("blip-")) return null;
  if (!label) return (
    <div
      className="flex flex-col items-center gap-1 rounded-2xl px-5 py-3"
      style={{ background: "#f5f3ff", border: "2px dashed #c7d2fe", maxWidth: 520 }}
    >
      <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".06em", textTransform: "uppercase", color: "#6366f1" }}>
        {prefix ?? "You said"}
      </span>
      <span className="text-center" style={{ fontSize: 15, fontWeight: 800, color: "#4c46a8", lineHeight: 1.35 }}>
        No answer saved. Say your call out loud now, then watch what happens.
      </span>
    </div>
  );
  return (
    <div
      className="flex flex-col items-center gap-1 rounded-2xl px-5 py-3"
      style={{ background: "#eef2ff", border: "2px solid #c7d2fe", maxWidth: 520 }}
    >
      <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".06em", textTransform: "uppercase", color: "#6366f1" }}>
        {prefix ?? "You said"}
      </span>
      <span className="text-center" style={{ fontSize: 15, fontWeight: 800, color: "#312e81", lineHeight: 1.35 }}>
        {label}
      </span>
    </div>
  );
}

export function QuestionFigure({ figure, compact, projectId }: { figure: NonNullable<LessonTheoryBeat["figure"]>; compact?: boolean; projectId?: string }) {
  if (figure.kind === "doodle") return <DoodleQuizFigure figure={figure} />;
  if (figure.kind === "coinRow") return <CoinRowFig results={figure.results} />;
  if (figure.kind === "dataTable") return <DataTableFig cols={figure.cols} rows={figure.rows} caption={figure.caption} highlight={figure.highlight} />;
  if (figure.kind === "probObject") return <ProbObjectFig object={figure.object} label={figure.label} />;
  if (figure.kind === "probLine") {
    return (
      <div style={{ width: "100%", maxWidth: 470, margin: "0 auto" }}>
        <ProbLine
          value={figure.value}
          valueLabel={figure.valueLabel}
          claim={figure.claim}
          band={figure.band}
          trail={figure.trail}
          marks={figure.marks}
          words={figure.words}
          state={figure.value != null ? "set" : "empty"}
        />
      </div>
    );
  }
  if (figure.kind === "countBag") return <CountBagFig balls={figure.balls} caption={figure.caption} />;
  if (figure.kind === "commitRecall") return <CommitRecallFig projectId={projectId} fromTask={figure.fromTask} fromBeat={figure.fromBeat} prefix={figure.prefix} />;
  if (figure.kind === "linearGraph") return <LinearGraphFigure window={figure.window} equalAxis={figure.equalAxis} xLabel={figure.xLabel} yLabel={figure.yLabel} lines={figure.lines} triangles={figure.triangles} points={figure.points} compact={compact} />;
  // Authored keys the mirror type does not carry yet — see BeatExtras/FigureExtras.
  const ex = figure as NonNullable<LessonTheoryBeat["figure"]> & FigureExtras;
  if (figure.kind === "tenFrame") return <TenFrameFig frame={figure.frame} a={figure.a} b={figure.b ?? 0} extra={figure.extra ?? 0} extraFilled={figure.extraFilled} extraColor={figure.extraColor} sentence={ex.sentence} token={ex.token} inQuestion={compact} />;
  if (figure.kind === "bondCherry") return <BondCherryFig whole={figure.whole} a={figure.a} b={figure.b} />;
  if (figure.kind === "bondStaircase") return <BondStaircaseFig whole={figure.whole} filled={figure.filled ?? 0} caption={ex.caption} />;
  // In a QUESTION the card must fit stem + figure + 3 options, so bondScene renders as
  // the small bond CHERRY (compact); the full part-part-whole is for concept slides.
  if (figure.kind === "bondScene") return compact
    ? <BondCherryFig whole={figure.whole} a={figure.a} b={figure.b} />
    : <BondScene whole={figure.whole} a={figure.a} b={figure.b} frame={figure.frame} customer={figure.customer} />;
  if (figure.kind === "handBond") return <HandBondFig whole={figure.whole} a={figure.a} b={figure.b} />;
  if (figure.kind === "learnBoard") return figure.board === "tower" ? <TowerLearnBoard variant={figure.variant} /> : <LearnBoard variant={figure.variant} />;
  if (figure.kind === "placeValue") return <PlaceValueFig hundreds={figure.hundreds} tens={figure.tens} ones={figure.ones} />;
  if (figure.kind === "placeChart") return <PlaceChart hundreds={figure.hundreds} tens={figure.tens} ones={figure.ones} worth={figure.worth} />;
  if (figure.kind === "comparePizzas") {
    return (
      <div className="flex items-end justify-center gap-8">
        {[figure.a, figure.b].map((f, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <EqualPartsPizza n={f.n} shaded={f.shaded ?? 0} size={118} />
            {f.label ? <span className="font-extrabold text-[13px]" style={{ color: "var(--ctp-subtext1)" }}>{f.label}</span> : null}
          </div>
        ))}
      </div>
    );
  }
  // `eaten` draws the gone slices as dashed empty wedges, so "3 eaten, 1 left" is
  // COUNTABLE from the picture. It was accepted by the schema-less figure path and
  // silently dropped, which rendered a whole pizza under "how much did you eat?".
  if (figure.kind === "pizza") return <EqualPartsPizza n={figure.n} shaded={figure.shaded ?? 0} eaten={figure.eaten ?? 0} size={132} />;
  // A row of labelled pizzas: the child compares PICTURES rather than reading four
  // sentences that each describe a pizza they cannot see. `uneven` is the non-example.
  if (figure.kind === "pizzaChoices") {
    const sz = figure.items.length >= 3 ? 104 : 124;
    return (
      <div className="flex items-start justify-center gap-4 flex-wrap">
        {figure.items.map((it, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            {it.uneven ? <UnequalPizza size={sz} /> : <EqualPartsPizza n={it.n ?? 2} size={sz} />}
            <span className="font-extrabold" style={{ fontSize: 16, color: "var(--ctp-subtext1)" }}>{it.label}</span>
          </div>
        ))}
      </div>
    );
  }
  if (figure.kind === "numberLine") return <NumberLineFigure ticks={figure.ticks} marks={figure.marks} width={compact ? 208 : 300} />;
  return null;
}

/** Renders a `numberLine` figure in the chunky filled style (NumberLineFill).
 *  One mark → a single bar; two-or-more marks → stacked bars sharing a 0→1 axis
 *  (equivalence reads as equal-length bars, comparison as different lengths) —
 *  the Duolingo pattern-row layout, in our warm fraction palette. */
function NumberLineFigure({ ticks, marks, width = 300 }: { ticks: number; marks: { n: number; m: number; label?: string; tone?: "a" | "b" }[]; width?: number }) {
  // Numerals live ABOVE the track (0/1 + the value over its marker), so no
  // right-side labels: one line per mark, stacked. Two marks stack as two lines
  // (equivalence reads as equal-length fills, comparison as different lengths).
  if (!marks || marks.length <= 1) {
    const mk = marks?.[0];
    return (
      <div className="flex justify-center" style={{ width, maxWidth: "100%" }}>
        <NumberLineFill n={mk?.n ?? ticks} m={mk?.m ?? 0} label={mk?.label} state={mk ? "set" : "empty"} width={width} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2 items-center" style={{ width, maxWidth: "100%" }}>
      {marks.map((mk, i) => (
        <NumberLineFill key={i} n={mk.n} m={mk.m} label={mk.label} state="set" width={width} />
      ))}
    </div>
  );
}

export function QuestionPanel({
  beat,
  beatIndex,
  saved,
  onAnswer,
  onResolved,
  onFeedback,
  onCheckSlot,
  projectId,
  stepKey,
  balanced = false,
}: {
  beat: LessonTheoryBeat;
  beatIndex: number;
  /** The quiz step's id: with the lesson id, seeds where the correct answer
   *  starts in a `balanced` quiz (see `order` below). */
  stepKey?: string;
  /** Rotate the correct answer through the positions (strict-order lessons:
   *  Teach the Machine). Every other lesson keeps its exact order. */
  balanced?: boolean;
  /** Durable prior answer for this exact question (null if never answered). */
  saved: QuizAnswer | null;
  onAnswer: (beatIndex: number, optionIndex: number, correct: boolean, attempt: number, revealed: boolean) => void;
  onResolved: () => void;
  /** When provided, verdicts are DELIVERED to the host's feedback strip
   *  (clamped above the band) instead of rendering the floating sentence
   *  under the options. Call sites without a strip keep the inline text. */
  onFeedback?: (f: { tone: "correct" | "wrong" | "revealed"; text: string } | null) => void;
  /** The play look's Check (submit "confirm"): handed to the host so it sits in the band's main-button
   *  slot, where Next will appear, styled like Next. Absent: Check renders under the answers (classic). */
  onCheckSlot?: (c: { ready: boolean; run: () => void } | null) => void;
  /** Needed only so a `commitRecall` figure can look up the child's own earlier
   *  answer in the durable quiz bucket. */
  projectId?: string;
}) {
  // Seed from durable state so a revisited question shows the prior answer
  // (locked) instead of resetting, the panel remounts per beat (canvas is
  // keyed on idx), so this initializer runs fresh for each question.
  const [chosen, setChosen] = useState<number | null>(saved ? saved.picked : null);
  const [wrongCount, setWrongCount] = useState(saved ? (saved.correct ? saved.attempts - 1 : saved.attempts) : 0);
  // Retry spent without a correct pick → reveal the answer + let them move on.
  const [revealed, setRevealed] = useState(!!saved?.revealed);

  const opts = beat.options ?? [];
  // The EXPLANATION the child reads once the retry is spent (schema.ts: beat
  // `reveal`). Read through a cast because the hand-written mirror type in
  // LessonSidebar.tsx does not carry it; client/src/data/projects/schema.ts is
  // the contract and the lesson JSON reaches this renderer unparsed.
  const revealText = (beat as LessonTheoryBeat & BeatExtras).reveal;
  // COMMIT: a locked-in prediction, never marked. See schema.ts `commit`.
  const isCommit = !!(beat as LessonTheoryBeat & BeatExtras).commit;
  // Grade 1 route (schema.ts `submit`): a tap selects, Check submits.
  const confirmMode = !isCommit && (beat as LessonTheoryBeat & BeatExtras).submit === "confirm";
  const [pending, setPending] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hasVoice = useHasVoice();
  const readAloud = !!(beat as LessonTheoryBeat & BeatExtras).readAloud && hasVoice;
  // Deterministic per-question display order so the correct answer isn't always
  // first, every checkpoint key is authored at index 0, so without this a kid
  // taps the top option and passes every Quiz Check. Seeded by the question
  // text → STABLE across revisits, so `saved.picked` (an ORIGINAL index) stays
  // valid. Correctness is keyed off opts[i].correct (not position), so only the
  // display order changes; pick/chosen/reveal all keep the original index.
  // Seed = caption + beatIndex, NOT caption alone: with caption-only, a whole
  // checkpoint's 2-option questions could hash the SAME way (World Cup
  // group-check landed correct-at-A on all three → a teacher noticed "the
  // answer is always A"). Mixing in the beat position spreads them (verified
  // 0/24 all-same checkpoints across every lesson vs 6/24 before). The storage
  // key is beatIndex-based and saved.picked is an ORIGINAL index, so this only
  // reshuffles DISPLAY — no persistence break, no correctness change.
  const order = useMemo(() => {
    const n = opts.length;
    const arr = Array.from({ length: n }, (_, i) => i);
    // Commit beats keep their AUTHORED order. The shuffle exists to stop a child
    // learning that "the answer is always A"; with no correct answer there is
    // nothing to hide, and a prediction ladder ("1/2 · more than half · less
    // than half") reads as nonsense out of order.
    if (isCommit) return arr;
    // BALANCED quizzes (strict-order lessons: Teach the Machine) place the correct answer by
    // ROTATION through the positions, question by question, from an offset
    // seeded by the step: no quiz where every answer sits in one slot, no
    // three in a row. The plain shuffle below put 35 of these 72 answers in
    // the last slot (it reads the low bits of an LCG, which cycle fast). Only
    // the display moves; saved.picked stays an ORIGINAL index. Every other
    // lesson keeps its exact order.
    const right = opts.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0);
    if (balanced && right.length === 1 && n > 1) {
      let h = 2166136261;
      const key = `${projectId ?? ""}#${stepKey ?? beat.caption ?? ""}`;
      for (let k = 0; k < key.length; k++) h = Math.imul(h ^ key.charCodeAt(k), 16777619) >>> 0;
      const wrong = arr.filter((i) => i !== right[0]);
      let r = h;
      for (let i = wrong.length - 1; i > 0; i--) {
        r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
        const j = Math.floor((r / 4294967296) * (i + 1));
        [wrong[i], wrong[j]] = [wrong[j], wrong[i]];
      }
      wrong.splice((h + beatIndex) % n, 0, right[0]);
      return wrong;
    }
    const q = `${beat.caption ?? ""}#${beatIndex}`;
    let seed = 2166136261;
    for (let k = 0; k < q.length; k++) seed = Math.imul(seed ^ q.charCodeAt(k), 16777619) >>> 0;
    for (let i = n - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [beat.caption, beatIndex, opts, isCommit, balanced, projectId, stepKey]);
  const chosenOpt = chosen != null ? opts[chosen] : null;
  const gotItRight = !!chosenOpt?.correct;
  // A commit locks on the pick itself: one tap, recorded, move on.
  const locked = isCommit ? chosen != null : gotItRight || revealed;
  // Layout: text-only questions keep a single vertical column. Questions WITH a
  // figure/image pack the options into 2 columns (AB / CD, or AB / C with the
  // odd one spanning) so a tall figure + 3-4 options still fit the card without
  // pushing the last option off the bottom. 4+ options are always a 2-col grid.
  const hasVisual = !!(beat.figure || beat.blocks || beat.image);
  const twoCol = opts.length >= 4 || (hasVisual && opts.length >= 3);
  // The Grades 1-2 "play" look (lesson quizLook): answer TILES in one row (two rows for four),
  // a coloured A/B/C badge each, a pop on the right answer, a shake on a wrong one.
  /* eslint-disable-next-line react-hooks/rules-of-hooks -- unconditional */
  const play = useContext(QuizLookContext) === "play";
  const playLayout = playLayoutFor(opts as { label: string; image?: string; doodle?: unknown }[], (beat as LessonTheoryBeat & BeatExtras).layout);
  const playCols = playColumns(playLayout, opts.length);
  const playMax = playLayout === "list" ? 640 : playLayout === "grid" ? 540 : playCols * (playLayout === "pictures" ? 240 : 240);

  const pick = (i: number) => {
    if (locked) return;
    if (isCommit) {
      // Recorded, never judged, never retried. Unlocking immediately is the whole
      // point: the evidence that settles this arrives a beat or two later, and
      // correcting the child here would destroy it before it lands.
      setChosen(i);
      onAnswer(beatIndex, i, false, 1, false);
      onResolved();
      return;
    }
    const correct = !!opts[i]?.correct;
    const attempt = wrongCount + 1; // 1-based: 1 = first try, 2 = the retry
    setChosen(i);
    // On a TWO-option question a "retry" is a fake choice — the only option
    // left IS the answer, so tapping it teaches nothing (field feedback).
    // Reveal on the first miss instead; 3+ options keep the real retry.
    const tries = opts.length <= 2 ? 1 : MAX_TRIES;
    const willReveal = !correct && attempt >= tries;
    onAnswer(beatIndex, i, correct, attempt, willReveal);
    // Feedback is PER OPTION — the strip delivers the author's sentence
    // verbatim (same copy the inline fallback renders below).
    if (onFeedback) {
      const fb = opts[i]?.feedback;
      if (correct) {
        onFeedback({ tone: "correct", text: fb ?? "Correct!" });
      } else if (willReveal) {
        onFeedback({ tone: "revealed", text: revealText ?? (play ? "The right answer is the green one 👆" : "The answer is highlighted above 👆") });
      } else {
        onFeedback({ tone: "wrong", text: `${fb ?? "Not quite."} One more try 💪` });
      }
    }
    if (correct) {
      onResolved();
    } else {
      setWrongCount(attempt);
      if (willReveal) {
        setRevealed(true);
        onResolved();
      }
    }
  };

  // Check mode's submit: grades the selected answer
  const runCheck = () => {
    if (pending == null) return;
    const p = pending;
    setPending(null);
    pick(p);
    // a wrong try raises the feedback strip over the stage's foot: on a
    // tall question, scroll so Check (and its reserved space) sits above it
    requestAnimationFrame(() => { const el = panelRef.current; if (el && el.scrollHeight > el.clientHeight) el.scrollTop = el.scrollHeight; });
  };
  // the play look lends Check to the band (its main-button slot) while the question is open
  const lentCheck = play && confirmMode && !!onCheckSlot;
  const runCheckRef = useRef(runCheck);
  runCheckRef.current = runCheck;
  useEffect(() => {
    if (!lentCheck) return;
    onCheckSlot!(locked ? null : { ready: pending != null, run: () => runCheckRef.current() });
  }, [lentCheck, locked, pending]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (lentCheck) onCheckSlot!(null); }, [lentCheck]); // eslint-disable-line react-hooks/exhaustive-deps

  /* eslint-disable-next-line react-hooks/rules-of-hooks -- unconditional */
  const filled = useContext(SlideDensityCtx) === "filled";
  // The question line, one element in both looks: the classic look sets it in the centred column, the play
  // look in its fixed 3-line question slot.
  const captionEl = beat.caption ? (
    <p
      // play look only: classic lessons must render byte-identical (PLAY-DESIGN-RULES.md rule 7)
      data-question={play ? "" : undefined}
      // standard sizes only (18 / 20 px, the quiz question in every look), never a fluid in-between size (staging font audit 2026-11-11)
      // play: quizplay-q steps by the PANEL's width, not the screen's (index.css), so a laptop panel gets 18
      // classic look: production's fluid size, unchanged (the demo lessons stay byte-identical, 2026-11-16)
      className={`text-center font-extrabold leading-snug px-2${play ? " quizplay-q" : ""}`}
      style={{ color: "var(--lc-ink)", maxWidth: play ? 760 : filled ? 760 : 620, ...(play ? {} : { fontSize: "clamp(15px, 4.2vw, 19px)" }), textWrap: "balance", margin: play ? 0 : undefined }}
    >
      {renderCaption(beat.caption)}
      {readAloud ? (
        <button type="button" onClick={() => speak(beat.caption ?? "")} aria-label="Read the question aloud" data-read-aloud="question"
          className="ml-2 align-middle rounded-full border-2 press-bounce" style={{ borderColor: "var(--lc-opt-line)", background: "#fff", width: 36, height: 36, fontSize: 17 }}>🔊</button>
      ) : null}
    </p>
  ) : null;
  return (
    // Confirm mode puts a Check button at the foot of the stage, where the
    // host's feedback strip slides up over it (two lines ≈ 60px at 1194×834):
    // reserve that space so a wrong-answer line never covers Check.
    <div ref={panelRef} className={`h-full w-full flex flex-col items-center p-4 overflow-y-auto${play ? " quizplay-panel" : ""}`} data-confirm-pad={confirmMode && onFeedback ? "true" : undefined}
      // the play look reserves the strip on EVERY graded question, not only Check: a two-line verdict
      // covered the answers under a figure or a picture on the laptop (stg-quiz-states, UNDER-STRIP)
      style={confirmMode && onFeedback && !lentCheck ? { paddingBottom: 72 } : play && onFeedback && !isCommit ? { paddingBottom: 64 } : undefined}>
      {/* my-auto centers the block when it fits AND keeps the TOP reachable when it
       *  overflows a short canvas (justify-center clips the question off the top).
       *  Figure questions reserve the "tap an answer" chip band up top — their
       *  taller column otherwise rises under the absolutely-positioned chip. */}
      {/* The play look's QUESTION SLOT (Suneet 2026-11-12, the six layers: the question layer is fixed):
       *  always at the same place under the "tap an answer" chip, always 3 lines tall, the question
       *  centred in it. A question longer than 3 lines is an authoring error (PLAY-DESIGN-RULES.md):
       *  shorten the words, never the type. Everything below it centres in the space that is left. */}
      {play && captionEl ? (
        // the slot carries the question's own size (18 / 20) so "3 lines" is 3 x its line height (leading-snug 1.375)
        <div data-question-slot="" className="w-full shrink-0 flex items-center justify-center quizplay-q" style={{ marginTop: 28, minHeight: "calc(3 * 1.375em)" }}>
          {captionEl}
        </div>
      ) : null}
      <div className="my-auto w-full flex flex-col items-center gap-3" style={!play && (beat.blocks || beat.figure) ? { paddingTop: 30 } : undefined}>
      {/* A real code snippet the question is about: read it FIRST, then the
       *  question. Centered on the question's own column (same width as the
       *  options), so it reads as part of the question, not beside it. */}
      {beat.code ? (
        <div className="w-full flex justify-center [&_pre]:!mb-0 [&>*]:!mb-0" style={{ maxWidth: twoCol ? (filled ? 680 : 448) : (filled ? 640 : 520) }}>
          <DocMarkdown variant="doc" body={"```" + beat.code.lang + "\n" + beat.code.source + "\n```"} className="" />
        </div>
      ) : null}
      {/* The question lives INSIDE the frame, above the options. Font is fluid
       *  (clamp) so it scales down on phones/tablets and never overflows; the
       *  balanced wrap keeps it to tidy lines. */}
      {play ? null : captionEl}
      {/* An optional coded diagram so a word problem is CONCRETE (see the pizzas /
          number line), never floating text. */}
      {beat.figure ? (
        <div className="w-full flex justify-center overflow-x-auto thin-scroll" style={{ maxWidth: "100%" }}>
          <div style={filled ? { transform: "scale(1.05)", transformOrigin: "center", margin: "2px 0" } : undefined}>
            <QuestionFigure figure={beat.figure} compact projectId={projectId} />
          </div>
        </div>
      ) : null}
      {/* REAL Blockly code figure (the L9 trace items): the actual blocks the
          question asks about, rendered by Blockly — loose stacks shown loose. */}
      {/* Question beats share the 420-design-unit card with a stem + 3 options
          + feedback — a 206px figure blows that budget at short panel heights
          (chip/stem collision, option 3 clipped). 150px keeps every figure
          question inside the fit-box formula; Learn beats keep the full size. */}
      {beat.blocks ? <BlockBeat blocks={beat.blocks} maxH={150} /> : null}
      {/* A picture the question is about (e.g. the queue of cards it asks
       *  about). `image` already counted toward the layout (hasVisual) but was
       *  never drawn; same 150px budget as the block figure above. */}
      {beat.image && !beat.figure && !beat.blocks ? (
        <OptImage src={beat.image} alt={(beat as { imageDescription?: string }).imageDescription ?? ""} className="rounded-xl shadow-sm"
          // play: 120 high, so the picture, the 3-line slot, the answers and the strip's room fit the laptop panel
          style={{ maxHeight: play ? 120 : 150, maxWidth: "100%", width: "auto", objectFit: "contain" }} draggable={false} />
      ) : null}
      <div className={play ? "grid w-full" : twoCol ? "grid grid-cols-2 w-full" : "flex flex-col w-full"}
        data-quiz-layout={play ? playLayout : undefined}
        style={play
          ? { gridTemplateColumns: `repeat(${playCols}, minmax(0, 1fr))`, columnGap: "var(--play-gap)", rowGap: playLayout === "list" ? 14 : playLayout === "grid" ? "var(--play-gap)" : 30, maxWidth: playMax, paddingTop: playLayout === "list" ? 4 : 16 }
          : { gap: filled ? 12 : 10, maxWidth: twoCol ? (filled ? 680 : 448) : (filled ? 640 : 520) }}>
        {order.map((i, pos) => {
          // Rendered in shuffled `order`, but `i` is the ORIGINAL option index
          // so pick/chosen/reveal/correct logic is unchanged.
          const o = opts[i];
          // After the retry is spent, highlight the correct answer even if the
          // child never tapped it, so they see what the answer was.
          const showState = chosen === i || (revealed && o.correct);
          // Once the question is closed, the options that carry no verdict
          // fade to 55% — settled, still readable (design: option row).
          const settled = locked && !showState;
          // Commit: the pick is acknowledged (indigo, the same colour the recall
          // card uses later) but never graded. No green, no red, no tick, no cross.
          const picked = isCommit && chosen === i;
          const bg = picked ? "#eef2ff" : !showState ? "#ffffff" : o.correct ? "#dcfce7" : "#fee2e2";
          const border = picked ? "#6366f1" : !showState ? "var(--lc-opt-line)" : o.correct ? "#22c55e" : "#ef4444";
          // In a 2-col grid with an odd count, the last option spans both columns
          // (AB / C) so it stays centered and balanced instead of half-empty.
          const spanLast = twoCol && order.length % 2 === 1 && pos === order.length - 1;
          // Confirm mode: the selected-but-not-submitted option is outlined in
          // purple and carries no verdict until Check.
          const selected = confirmMode && pending === i && !showState;
          const optImage = (o as typeof o & OptionExtras).image;
          const optDoodle = (o as typeof o & OptionExtras).doodle;
          if (play) {
            // the same pick/confirm/commit logic as the rows below; only the look differs
            const right = showState && !!o.correct && !isCommit;
            const wrong = showState && !o.correct && !isCommit;
            const answerShown = right && chosen !== i; // T5: the retry is spent, the right one marked dashed
            // the ClassLab system (--play-* = the LabConcepts tokens + the verdict pair, index.css), drawn the
            // way the template sheet draws a quick check: a hairline tile, the letter in a chip (T4), the verdict
            // on the tile and its chip (T5), a purple tint while selected (T6)
            const fill = answerShown ? "var(--play-surface)" : picked || selected ? "var(--play-pick-fill)" : right ? "var(--play-right-fill)" : wrong ? "var(--play-wrong-fill)" : "var(--play-surface)";
            const line = picked || selected ? "var(--play-pick)" : right ? "var(--play-right)" : wrong ? "var(--play-wrong)" : "var(--play-line)";
            const ink = answerShown || right ? "var(--play-right-ink)" : wrong ? "var(--play-wrong-ink)" : "var(--play-ink)";
            const chip = answerShown
              ? { background: "var(--play-surface)", color: "var(--play-right-ink)", border: "var(--play-border) solid var(--play-right)" }
              : right ? { background: "var(--play-right)", color: "#ffffff" }
              : wrong ? { background: "var(--play-wrong)", color: "#ffffff" }
              : picked || selected ? { background: "var(--play-pick)", color: "#ffffff" }
              : { background: "var(--play-chip)", color: "var(--play-chip-ink)" };
            const asList = playLayout === "list";
            const chipNode = (
              <span aria-hidden className={`grid place-items-center font-extrabold shrink-0 ${asList ? "" : "absolute"}`}
                style={{ ...(asList ? {} : { top: 10, left: 10 }), width: 30, height: 30, borderRadius: 999, fontSize: 14, ...chip }}>
                {right && !answerShown ? "✓" : wrong ? "✕" : String.fromCharCode(65 + pos)}
              </span>
            );
            const tileLook = ({
              // even side padding: the chip sits in the left corner, the answer stays truly centred
              row: { minHeight: 88, padding: "14px 40px" },
              grid: { minHeight: 80, padding: "14px 40px" },
              list: { minHeight: 56, padding: "10px 16px" },
              pictures: { minHeight: 172, padding: "16px 14px 14px" },
            } as Record<PlayLayout, React.CSSProperties>)[playLayout];
            const tile = (
              <button
                key={i}
                type="button"
                data-quiz-option={pos}
                data-quiz-state={right ? "right" : wrong ? "wrong" : picked ? "picked" : selected ? "selected" : "idle"}
                disabled={locked}
                aria-pressed={confirmMode ? selected : undefined}
                onClick={() => (confirmMode ? (showState ? undefined : setPending(i)) : pick(i))}
                className={`quizplay-tile relative flex disabled:cursor-default ${asList ? "flex-row items-center gap-4 text-left" : "flex-col items-center justify-center gap-2 text-center"} ${readAloud ? "flex-1 min-w-0" : "w-full"}`}
                style={{
                  ...tileLook, borderRadius: "var(--play-radius)", border: `var(--play-border) ${answerShown ? "dashed" : "solid"} ${line}`,
                  background: fill, boxShadow: showState || selected || picked ? "none" : "var(--play-shadow)", color: ink, opacity: settled ? 0.45 : 1,
                  animation: chosen === i && right ? "quizplay-pop 360ms ease-out" : chosen === i && wrong ? "quizplay-shake 360ms ease-in-out" : undefined,
                }}
              >
                {chipNode}
                {optImage ? (
                  <OptImage src={optImage} alt={o.label} draggable={false} style={{ height: playLayout === "pictures" ? 112 : 72, maxWidth: "100%", width: "auto", objectFit: "contain" }} />
                ) : optDoodle ? <DoodlePicView pic={optDoodle} size={52} /> : null}
                {/* the quiz answer size in every look: 14 / 16 px (the agreed scale, 2026-11-11) */}
                <span className="font-extrabold leading-snug quizplay-a min-w-0" style={{ textWrap: "balance" }}>{o.label}</span>
              </button>
            );
            if (!readAloud) return tile;
            return (
              <div key={i} className="flex items-stretch gap-1.5">
                {tile}
                <button type="button" onClick={() => speak(o.label)} aria-label={`Read aloud: ${o.label}`} data-read-aloud="option"
                  className="rounded-xl border-2 press-bounce shrink-0" style={{ borderColor: "var(--lc-opt-line)", background: "#fff", width: 44, fontSize: 17 }}>🔊</button>
              </div>
            );
          }
          const button = (
            <button
              key={i}
              type="button"
              disabled={locked}
              aria-pressed={confirmMode ? selected : undefined}
              // confirm mode: the option already marked ✗ cannot be re-armed,
              // or Check would resubmit a known-wrong answer and spend the retry
              onClick={() => (confirmMode ? (showState ? undefined : setPending(i)) : pick(i))}
              // the classic answer keeps production's fluid size (the demo lessons stay byte-identical, 2026-11-16)
              className={`rounded-xl font-extrabold text-left press-bounce border-2 transition-colors disabled:cursor-default ${spanLast && !readAloud ? "col-span-2" : ""} ${readAloud ? "flex-1 min-w-0" : ""}`}
              style={{ background: selected ? "#f3effe" : bg, borderColor: selected ? "#6d4ad6" : border, boxShadow: selected ? "0 0 0 2px #6d4ad6" : showState ? "none" : "0 1px 2px rgba(56,50,79,0.05)", color: "#1f2937", padding: filled ? "11px 15px" : "10px 14px", fontSize: "clamp(13px, 3.4vw, 15px)", lineHeight: 1.3, opacity: settled ? 0.55 : 1 }}
            >
              {optImage ? (
                <OptImage src={optImage} alt={o.label} draggable={false} className="mx-auto mb-1.5"
                  style={{ height: 72, maxWidth: "100%", width: "auto", objectFit: "contain" }} />
              ) : null}
              <span className="flex items-start gap-2">
                <span aria-hidden style={{ flexShrink: 0, color: showState ? undefined : "var(--lc-opt-glyph)" }}>{isCommit ? (picked ? "🔒" : "○") : showState ? (o.correct ? "✅" : "❌") : selected ? "◉" : "○"}</span>
                <span className="min-w-0">{o.label}</span>
              </span>
            </button>
          );
          if (!readAloud) return button;
          // A button cannot hold a button, so the speaker sits beside the option.
          return (
            <div key={i} className={`flex items-stretch gap-1.5 ${spanLast ? "col-span-2" : ""}`}>
              {button}
              <button type="button" onClick={() => speak(o.label)} aria-label={`Read aloud: ${o.label}`} data-read-aloud="option"
                className="rounded-xl border-2 press-bounce shrink-0" style={{ borderColor: "var(--lc-opt-line)", background: "#fff", width: 44, fontSize: 17 }}>🔊</button>
            </div>
          );
        })}
      </div>
      {confirmMode && !locked && !lentCheck ? (
        <button
          type="button"
          data-quiz-check
          disabled={pending == null}
          onClick={runCheck}
          className="rounded-xl font-extrabold press-bounce disabled:opacity-45 disabled:cursor-not-allowed"
          // play: a standard 18 (PLAY-DESIGN-RULES.md 2) in the system's purple; classic keeps its 17
          style={{ background: play ? "var(--play-pick)" : "#5b3bc4", color: "#fff", minWidth: 160, minHeight: 48, padding: "10px 22px", fontSize: play ? 18 : 17 }}
        >
          Check
        </button>
      ) : null}
      {/* Feedback: green on success; on a first wrong try nudge a retry; once
       *  the retry is spent, EXPLAIN the answer (beat `reveal`). A child who has
       *  used both tries is the child who most needs the reasoning, and "the
       *  answer is highlighted above" is a pointer, not a reason — it stays only
       *  as the fallback for a question that authored no `reveal`.
       *  When the host provides a feedback STRIP (onFeedback), a graded verdict
       *  renders there instead — one fixed place, clamped above the band. A
       *  COMMIT beat is never graded (never touches the strip), so its indigo
       *  "locked in" acknowledgement always renders inline here. */}
      {isCommit ? (
        chosenOpt ? (
          <p
            className="text-center font-bold px-3 max-w-[560px]"
            style={{ color: "#4f46e5", fontSize: 14, lineHeight: 1.45, whiteSpace: "pre-line" }}
          >
            {renderCaption(chosenOpt.feedback ?? "Locked in. 🔒")}
          </p>
        ) : null
      ) : onFeedback ? null : revealed && !gotItRight ? (
        <p
          className="text-center font-bold px-3 max-w-[560px]"
          style={{ color: "#b45309", fontSize: 14, lineHeight: 1.45, whiteSpace: "pre-line" }}
        >
          {revealText ? renderCaption(revealText) : "The answer is highlighted above 👆"}
        </p>
      ) : chosenOpt ? (
        <p
          className="text-center font-bold text-[14px] px-3 max-w-[560px]"
          // same treatment as the reveal <p> above: authored line breaks and **bold**
          // were silently collapsing here, so step-by-step feedback ran together.
          style={{ color: chosenOpt.correct ? "#15803d" : "#b91c1c", whiteSpace: "pre-line", lineHeight: 1.45 }}
        >
          {chosenOpt.correct
            ? renderCaption(chosenOpt.feedback ?? "Correct!")
            : renderCaption(`${chosenOpt.feedback ?? "Not quite."} One more try 💪`)}
        </p>
      ) : null}
      </div>
    </div>
  );
}

const FRACTION_WORDS: Record<number, string> = { 2: "one half", 3: "one third", 4: "one fourth", 5: "one fifth", 6: "one sixth", 8: "one eighth" };

/** A deliberately UNEQUAL "pizza" (a NON-example): one big piece + one small
 *  piece from an off-centre cut, so a child can SEE why it is not a fraction. */
function UnequalPizza({ size = 96 }: { size?: number }) {
  const C = 50, Ru = 44, cutX = 66; // chord well off-centre → lopsided pieces
  const half = Math.sqrt(Ru * Ru - (cutX - C) * (cutX - C));
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="unequal pieces, not a fraction">
      <circle cx={C} cy={C} r={Ru + 4} fill={FD.crust} />
      <circle cx={C} cy={C} r={Ru + 1.5} fill={FD.rim} />
      <circle cx={C} cy={C} r={Ru} fill={FD.cheese1} stroke={FD.line} strokeWidth="1.2" />
      <line x1={cutX} y1={C - half} x2={cutX} y2={C + half} stroke="#8e2a20" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** Topping colours for a pizza whose parts are DIFFERENT fractions of one whole.
 *  `fill` tints the wedge, `dot` is the topping on it, `edge` outlines the whole
 *  region. The shared kit (FractionDiagrams) paints every shaded slice the same
 *  tomato, which is right for "1/4 of this pizza" and wrong the moment two
 *  fractions must be told apart on ONE pizza. */
const SHARE_TONES = {
  tomato: { fill: "#f8c0ae", dot: FD.shade, edge: "#c1442a" },
  pepperoni: { fill: "#f6b3a2", dot: FD.pep, edge: "#9e2a1e" },
  mushroom: { fill: "#efe3cc", dot: "#8a7a5c", edge: "#7a6a4c" },
  olive: { fill: "#c3bed6", dot: "#3a3550", edge: "#2e2a42" },
  cheese: { fill: FD.cheese, dot: "#e0a92c", edge: "#c08a1c" },
} as const;
export type ShareTone = keyof typeof SHARE_TONES;

/** A pizza in `n` equal slices where CONSECUTIVE RUNS of slices belong to
 *  different parts — the composition picture. Each part is filled in its own
 *  colour, carries its own topping, and is outlined as ONE region: two adjacent
 *  quarters of the same colour then READ as a half (the equivalence is visible,
 *  not asserted), which three separate step-circles can never show. Exact by
 *  construction — every wedge is 360/n, drawn in code, never by an image model. */
function SlicePizza({ n, parts, size = 132 }: { n: number; parts: { slices: number; tone: ShareTone }[]; size?: number }) {
  const CX = 50, CY = 50, R = 44, TAU = Math.PI * 2, START = -Math.PI / 2;
  const step = TAU / n;
  const xy = (ang: number, r: number): [number, number] => [CX + r * Math.cos(ang), CY + r * Math.sin(ang)];
  const pt = (ang: number, r: number) => { const [x, y] = xy(ang, r); return `${x.toFixed(2)} ${y.toFixed(2)}`; };
  /** the pie sector covering slices [from, to) — one path, so a run of slices is one region */
  const sector = (from: number, to: number) => {
    const a0 = START + from * step, a1 = START + to * step;
    if (to - from >= n) return `M ${pt(a0, R)} A ${R} ${R} 0 1 1 ${pt(a0 + Math.PI, R)} A ${R} ${R} 0 1 1 ${pt(a0, R)} Z`;
    const large = (to - from) * step > Math.PI ? 1 : 0;
    return `M ${CX} ${CY} L ${pt(a0, R)} A ${R} ${R} 0 ${large} 1 ${pt(a1, R)} Z`;
  };
  // assign each slice to a part, in order; anything left over stays plain cheese
  const runs: { from: number; to: number; tone: ShareTone }[] = [];
  let at = 0;
  for (const p of parts) {
    const to = Math.min(n, at + p.slices);
    if (to > at) runs.push({ from: at, to, tone: p.tone });
    at = to;
  }
  const toneOf = (i: number) => runs.find((r) => i >= r.from && i < r.to)?.tone;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`one pizza in ${n} equal parts`}>
      <circle cx={CX} cy={CY} r={R + 4.5} fill={FD.crust} />
      <circle cx={CX} cy={CY} r={R + 1.5} fill={FD.rim} />
      {/* every slice: its part's tint (or cheese), thin cut lines between them */}
      {Array.from({ length: n }, (_, i) => {
        const tone = toneOf(i);
        return <path key={`s${i}`} d={sector(i, i + 1)} fill={tone ? SHARE_TONES[tone].fill : FD.cheese} stroke={FD.line} strokeWidth={0.9} strokeLinejoin="round" />;
      })}
      {/* toppings, so the colour is a REASON (pepperoni) and not just a tint.
          A slice NO part claims stays bare cheese: the shared kit sprinkles
          pepperoni on unshaded slices, which is fine on a one-fraction pizza and
          actively misleading here — "1/2 pepperoni" cannot be true while the
          other half also carries pepperoni. */}
      {Array.from({ length: n }, (_, i) => {
        const tone = toneOf(i);
        if (!tone) return null;
        const a = START + (i + 0.5) * step;
        const col = SHARE_TONES[tone].dot;
        const pr = R * 0.6;
        return [-0.3, 0.3].map((off, k) => {
          const [tx, ty] = xy(a + off * 0.34, pr);
          return (
            <circle key={`t${i}-${k}`} cx={tx.toFixed(2)} cy={ty.toFixed(2)}
                    r={(R * 0.088).toFixed(1)} fill={col} stroke={tone === "mushroom" ? "#6b5c42" : FD.pepLine} strokeWidth="0.4" />
          );
        });
      })}
      {/* the REGION outline: a run of slices reads as one part (2/4 = one half) */}
      {runs.map((r, i) => (
        <path key={`r${i}`} d={sector(r.from, r.to)} fill="none" stroke={SHARE_TONES[r.tone].edge} strokeWidth={2.4} strokeLinejoin="round" />
      ))}
    </svg>
  );
}

/** ONE whole shared between several fractions: the pizza with a coloured region
 *  per part, a legend, the number sentence at FULL size (it is the point of the
 *  screen, not a footnote), and an optional 0→1 bar in the same colours so the
 *  area and linear models tell one story. */
function ShareWholeFig({ n, parts, equation, bar }: { n: number; parts: { slices: number; label: string; tone: ShareTone }[]; equation?: string; bar?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex items-center justify-center gap-4 flex-wrap">
        <SlicePizza n={n} parts={parts} size={132} />
        <div className="flex flex-col items-start gap-1.5">
          {parts.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <span aria-hidden style={{ width: 15, height: 15, borderRadius: 4, background: SHARE_TONES[p.tone].fill, border: `2px solid ${SHARE_TONES[p.tone].edge}` }} />
              <span className="font-bold" style={{ fontSize: 13.5, color: "var(--ctp-subtext1)" }}>{p.label}</span>
            </div>
          ))}
        </div>
      </div>
      {bar ? (
        <div className="flex flex-col items-center gap-0.5" style={{ width: 250, maxWidth: "100%" }}>
          <div className="flex w-full" style={{ height: 22, borderRadius: 7, overflow: "hidden", border: `2px solid ${FD.ink}` }}>
            {Array.from({ length: n }, (_, i) => {
              let seen = 0, tone: ShareTone | undefined;
              for (const p of parts) { if (i >= seen && i < seen + p.slices) { tone = p.tone; break; } seen += p.slices; }
              return <span key={i} style={{ flex: 1, background: tone ? SHARE_TONES[tone].fill : FD.barEmpty, borderRight: i < n - 1 ? `1px solid ${FD.line}` : undefined }} />;
            })}
          </div>
          <div className="flex w-full justify-between font-extrabold" style={{ fontSize: 12, color: FD.ink }}><span>0</span><span>1</span></div>
        </div>
      ) : null}
      {equation ? (
        <div className="font-extrabold text-center" style={{ fontSize: 22, lineHeight: 1.2, color: "#b45309" }}>{equation}</div>
      ) : null}
    </div>
  );
}

/** Text-forward teaching slide in the app's native beat style (matches the
 *  QuestionPanel look: centred, light card, ctp text + #b45309/#b91c1c accents
 * , no coloured "infographic" boxes). Optional coded visuals: a `model` (area
 *  pizza + number line), a stepped `example`, and a `counter` non-example (❌).
 *  Content must FIT the 420px card, so a dense concept is authored as TWO beats
 *  (definition+model, then example+counter) rather than one scrolling slide. */
/**
 * Renders the ACTUAL palette block(s) from a Blockly serialization (same shape as
 * solutionBlocks) as an inline SVG — so a Learn beat shows the real block the kid
 * will drag, never a stylized stand-in. Uses an offscreen read-only Zelos
 * workspace (the AppLabSidebarToolbox capture technique). Blockly + the archery
 * block defs are dynamic-imported so this costs nothing on lessons that never use
 * it, and it fails soft (renders nothing) if a block type isn't registered.
 */
function BlockBeat({ blocks, maxH: maxHIn = 206 }: { blocks: unknown; maxH?: number }) {
  const [svg, setSvg] = useState<string>("");
  // Blockly scopes its field CSS to the renderer + theme classes on the
  // injection div (`.zelos-renderer.classic-theme .blocklyEditableField>rect`).
  // The copied SVG lives outside that div, so a text-input field drew as a
  // solid BLACK box. Python line blocks are all text fields, so their figures
  // are wrapped in those classes; other lessons' figures are left as they ship.
  const [scopeCls, setScopeCls] = useState("");
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify(blocks);
  // The Sorting Yard's programs (Lesson 4's two stacks: about 400px) must still show at BlockLab's own size; the
  // 206px cap shrank them to half, too small for a child to read. Other lessons keep their cap.
  const isYard = key.includes('"yard_');
  const maxH = isYard ? Math.max(maxHIn, 440) : maxHIn;
  // ...but on a short screen the slide squeezes the picture's box, so the yard's picture shrinks to the box (100%)
  // instead of being cut off at the bottom (Lesson 4's 382px program lost its last block at 1280x720).
  const capCss = (px: number) => (isYard ? `min(${px}px, 100%)` : `${px}px`);
  useEffect(() => {
    let cancelled = false;
    type PreviewWs = { dispose(): void; getCanvas(): SVGGElement; getParentSvg(): SVGElement };
    let ws: PreviewWs | null = null;
    let hidden: HTMLDivElement | null = null;
    (async () => {
      try {
        const Blockly = await import("blockly/core");
        await import("blockly/blocks"); // register standard shadow blocks (math_number, controls_if)
        await import("@/lib/blockly/blocks-archery"); // register the archery block defs
        // register the shootout block defs (the World Cup quiz code figures)
        await import("@/lib/blockly/blocks-shootout");
        await import("@/lib/blockly/blocks-shootout-events");
        // the Python line blocks (Times-Table Machine slides show the REAL blocks).
        // Only when this figure uses them: an extra chunk every other lesson's
        // figures would otherwise wait on (and lose, if a stale tab can't load it).
        if (key.includes('"py_')) await import("@/lib/blockly/blocks-python");
        // The Sorting Yard's ask + put (Teach the Machine L3's repeat slide). The slide comes BEFORE BlockLab
        // opens, so the blocks must be registered here, with the English labels (the stdlib repeat block has no
        // words until the locale is set, which BlockLab does on mount).
        if (key.includes('"yard_')) {
          await import("@/lib/blockly/blocks"); await import("@/lib/blockly/blocks-yard");
          (await import("@/lib/blockly/locale")).installBlocklyLocale();
        }
        if (cancelled) return; // unmounted during the async imports — don't inject
        hidden = document.createElement("div");
        hidden.style.cssText = "position:absolute;left:-99999px;top:-99999px;width:900px;height:700px;pointer-events:none;";
        document.body.appendChild(hidden);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const injected = injectBlockly(hidden, { renderer: "zelos", readOnly: true, sounds: false, trashcan: false, move: { scrollbars: false, drag: false, wheel: false } }) as any;
        ws = injected as PreviewWs;
        // Append EACH top block at the origin (transform-free) and capture its
        // own svgRoot + bbox — the proven useBlockPreviews technique. (Loading a
        // whole workspace instead puts a transform on the canvas that misaligns
        // the bbox.) Multiple top stacks — e.g. the L9 "loose block below the
        // whistle hat" figure — are then STACKED vertically in the output SVG,
        // so the figure honestly shows a disconnected block as disconnected.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const state = blocks as any;
        const list = state?.blocks?.blocks ?? (state?.type ? [state] : []);
        if (!list.length) throw new Error("no blocks");
        const defs = injected.getParentSvg().querySelector("defs")?.outerHTML ?? "";
        const isPy = JSON.stringify(list).includes('"py_');
        const injCls = (hidden.querySelector(".injectionDiv")?.className ?? "").split(/\s+/).filter((c) => c && c !== "injectionDiv").join(" ");
        const shots: { svg: string; w: number; h: number; x: number; y: number }[] = [];
        for (const raw of list) {
          const one = { ...raw }; delete one.x; delete one.y;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const block = Blockly.serialization.blocks.append(one, injected) as any;
          block?.render?.();
          const svgRoot: SVGGElement | undefined = block?.getSvgRoot?.();
          if (!svgRoot) throw new Error("no svgRoot");
          const bbox = svgRoot.getBBox();
          if (bbox.width < 1 || bbox.height < 1) throw new Error("empty render");
          shots.push({ svg: svgRoot.outerHTML, w: bbox.width, h: bbox.height, x: bbox.x, y: bbox.y });
          block?.dispose?.(false);
        }
        const pad = 6, gap = 10;
        const vbW = Math.max(...shots.map((s) => s.w)) + pad * 2;
        const vbH = shots.reduce((a, s) => a + s.h, 0) + gap * (shots.length - 1) + pad * 2;
        let yCursor = pad;
        const groups = shots
          .map((s) => {
            const g = `<g transform="translate(${pad - s.x}, ${yCursor - s.y})">${s.svg}</g>`;
            yCursor += s.h + gap;
            return g;
          })
          .join("");
        // Every lesson, the Sorting Yard's included, shows the real blocks at BlockLab's own size (Suneet, 17 Nov: the
        // yard's 2× blocks looked "super big" next to the live demo lessons). The yard keeps the injection scope so its
        // labels are white and bold, as in BlockLab.
        const yard = key.includes('"yard_');
        const s =
          `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(vbW)}" height="${Math.ceil(vbH)}" ` +
          `viewBox="0 0 ${vbW} ${vbH}" ` +
          `style="display:block;max-width:100%;height:auto;max-height:${capCss(maxH - 4)};">` +
          `${defs}${groups}</svg>`;
        if (!cancelled) { setSvg(s); setScopeCls(isPy || yard ? injCls : ""); }
      } catch (e) {
        if (!cancelled) setFailed(true);
        if (typeof console !== "undefined") console.warn("[BlockBeat] render failed", e);
      } finally {
        try { ws?.dispose(); } catch { /* ignore */ }
        hidden?.remove();
      }
    })();
    return () => { cancelled = true; };
  }, [key]);
  if (failed) return null;
  return svg
    ? <div className={("w-auto " + scopeCls).trim()} style={{ maxWidth: "min(560px,100%)", maxHeight: maxH, overflow: "hidden", ...(isYard ? { minHeight: 0, display: "flex", justifyContent: "center" } : {}) }} dangerouslySetInnerHTML={{ __html: svg }} />
    : <div style={{ height: 56 }} aria-hidden />;
}

export function ExplainerSlide({
  term,
  text,
  points,
  pointsLayout,
  diagram,
  image,
  blocks,
  model,
  numberLine,
  example,
  share,
  counter,
  accent,
  projectId,
  layout,
}: {
  term?: string;
  text: string;
  /** "wide": diagram-dominant two-column slide (see schema). A "stack" beat is
   *  routed to StackSlide before it reaches here; here it is the centred column. */
  layout?: "wide" | "stack";
  /** Title colour override (fraction lessons pass a warm accent so the title
   *  matches the figures; undefined keeps the mauve house colour). */
  accent?: string;
  points?: string[];
  /** "journey" renders points as a horizontal road strip (World Cup recap). */
  pointsLayout?: string;
  /** A coded concept diagram (World Cup) keyed into LESSON_DIAGRAMS. */
  diagram?: string;
  /** Which lesson is being drawn. Module 7's diagrams are shared across five
   *  lessons and read their cards and tray size off it (BlipDiagrams
   *  BeforeAfter); every other diagram ignores it. */
  projectId?: string;
  /** An authored diagram PNG (comic lessons) shown in the same slot as
   *  `diagram` — contained, never cropped, no story-caption pill. */
  image?: string;
  /** A Blockly serialization rendered as the REAL palette block(s). */
  blocks?: unknown;
  model?: { n: number; m?: number; word?: string; eaten?: number; topping?: "olive" | "mushroom" | "pepperoni"; scheme?: "eaten-left" };
  numberLine?: { ticks: number; marks: { n: number; m: number; label?: string; tone?: "a" | "b" }[] };
  example?: { title?: string; sep?: "arrow" | "plus" | "none"; steps: { n: number; shaded?: number; label: string; tone?: ShareTone }[] };
  /** ONE whole shared between several fractions (see ShareWholeFig). */
  share?: { n: number; parts: { slices: number; label: string; tone: ShareTone }[]; equation?: string; bar?: boolean };
  counter?: { label: string; n?: number };
}) {
  const mm = model ? model.m ?? 1 : 1;
  const word = model?.word ?? (mm === 1 ? FRACTION_WORDS[model?.n ?? 0] : undefined);
  const DiagramCmp = diagram ? ALL_DIAGRAMS[diagram] : undefined;
  const journey = pointsLayout === "journey" && !!points?.length;
  const filled = useContext(SlideDensityCtx) === "filled";

  /* WIDE: the diagram dominates the left, the words sit beside it — the slide
   * fills the board instead of floating small in its centre. Opt-in per beat
   * (shipped lessons keep the centered column). */
  if (layout === "wide" && (DiagramCmp || image)) {
    return (
      <div className="absolute inset-0 flex items-center justify-center gap-8 px-8 py-6 overflow-hidden">
        <div className="flex items-center justify-center" style={{ flex: "1 1 55%", minWidth: 0, maxWidth: "56%" }}>
          {DiagramCmp ? <div data-figure={diagram} style={{ width: "100%" }}><DiagramCmp /></div>
            : <img src={image} alt="" style={{ maxWidth: "100%", maxHeight: 340, objectFit: "contain" }} draggable={false} />}
        </div>
        <div className="flex flex-col items-start text-left gap-3" style={{ flex: "1 1 42%", minWidth: 0 }}>
          {term ? (
            <div className="flex items-center gap-2">
              <span className="font-extrabold leading-tight" style={{ fontSize: 21, color: accent ?? "var(--ctp-mauve)", textWrap: "balance" }}>
                <span aria-hidden style={{ marginRight: 8 }}>📖</span>{renderCaption(term)}
              </span>
            </div>
          ) : null}
          {text ? (
            <p className="font-semibold" style={{ fontSize: 15.5, lineHeight: 1.6, color: "var(--ctp-text)", whiteSpace: "pre-line" }}>{renderCaption(text)}</p>
          ) : null}
          {points?.length ? (
            <ul className="flex flex-col gap-2.5" style={{ marginTop: 2 }}>
              {points.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 font-semibold" style={{ fontSize: 14.5, lineHeight: 1.5, color: "var(--ctp-text)" }}>
                  <span aria-hidden style={{ color: "#16a34a", fontWeight: 900, marginTop: 1 }}>✓</span>
                  <span>{renderCaption(pt)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-3 px-6 py-5 overflow-hidden">
      {term ? (
        // The 📖 used to be a flex SIBLING of the heading. A heading short
        // enough to sit on one line looked right; one that wrapped left the
        // emoji stranded at the far edge of the row while the balanced text
        // centred itself inside its own box (L10 "Approve, then share"). Inline
        // it flows and centres with the first word, at any length.
        <div className="flex items-center justify-center gap-2">
          <span className="font-extrabold leading-tight" style={{ fontSize: filled ? 21 : 20, color: accent ?? "var(--ctp-mauve)", textWrap: "balance" }}>
            <span aria-hidden style={{ marginRight: 8 }}>📖</span>{renderCaption(term)}
          </span>
        </div>
      ) : null}
      {/* pre-line: an authored line break becomes a real one. The review asked
          repeatedly for explanation text to be broken one step per line — Grade
          2/3 readers lose their place in a solid block — and without this the
          break rendered as a literal backslash-n in front of the child. */}
      {text ? (
        <p className="font-semibold" style={{ maxWidth: filled ? 720 : 620, fontSize: filled ? 16 : 15.5, lineHeight: 1.55, color: "var(--ctp-text)", textWrap: "balance", whiteSpace: "pre-line" }}>{renderCaption(text)}</p>
      ) : null}

      {image ? (
        /* Modest figure, house scale: the card stays text-forward (like the
         * fraction models) — the diagram supports, it doesn't dominate. */
        <img
          src={image}
          alt=""
          className="w-auto"
          style={{ maxWidth: "min(540px, 100%)", maxHeight: 210, objectFit: "contain" }}
          draggable={false}
        />
      ) : null}

      {/* the REAL palette block(s), rendered by Blockly (not stylized art) */}
      {blocks ? <BlockBeat blocks={blocks} /> : null}

      {/* World Cup coded concept diagram (registry-keyed; other lessons don't set it). */}
      {DiagramCmp ? <div data-figure={diagram}><DiagramCmp projectId={projectId} /></div> : null}

      {/* the coded model:
          · model + numberLine → area pizza + NUMBER LINE side by side (compact); the
            striped length bar is dropped as redundant with the line (keeps the card
            short so it never clips the 420px canvas), pizza + number line only.
          · model only          → area pizza + symbol + length bar (unchanged).
          · numberLine only      → the number line alone (e.g. the 1/4-vs-1/8 compare). */}
      {model && numberLine ? (
        <div className="flex items-center justify-center gap-5 flex-wrap">
          <EqualPartsPizza n={model.n} shaded={mm} eaten={model.eaten ?? 0} scheme={model.scheme} topping={model.topping} size={104} labelParts />
          {/* eaten-left: the line shows the SAME grey-eaten / orange-left split as the pizza
              (no longer the old single tomato fill that meant "eaten" here but "left" there). */}
          {model.scheme === "eaten-left" && model.eaten ? (
            <NumberLineFill n={model.n} m={mm} eaten={model.eaten} width={250} />
          ) : (
            <NumberLineFigure ticks={numberLine.ticks} marks={numberLine.marks} width={250} />
          )}
        </div>
      ) : model ? (
        <div className="flex items-center justify-center gap-5">
          <EqualPartsPizza n={model.n} shaded={mm} eaten={model.eaten ?? 0} topping={model.topping} size={108} labelParts />
          <div className="flex flex-col items-start gap-1.5">
            <div className="flex items-baseline gap-2">
              <span style={{ fontSize: 32, fontWeight: 900, color: "#b45309", lineHeight: 1 }}>{mm}/{model.n}</span>
              {word ? <span className="font-bold" style={{ fontSize: 14, color: "var(--ctp-subtext1)" }}>{word}</span> : null}
            </div>
            <FractionBar n={model.n} m={mm} showLabel={false} width={210} />
          </div>
        </div>
      ) : numberLine ? (
        <div className="flex justify-center w-full">
          <NumberLineFigure ticks={numberLine.ticks} marks={numberLine.marks} width={280} />
        </div>
      ) : null}

      {/* ONE pizza shared between several fractions (composition), not several
          pizzas side by side — see ShareWholeFig. */}
      {share ? <ShareWholeFig n={share.n} parts={share.parts} equation={share.equation} bar={share.bar} /> : null}

      {/* a short worked example, step by step (no box). The join between steps is
          AUTHORED: "→" states a sequence, which is right for a worked method and
          wrong for a gallery of examples ("1/2 → 1/4" reads as a transformation
          that never happens) or for parts being ADDED. Default stays "arrow" so
          nothing already authored changes. */}
      {example && example.steps.length ? (
        <div className="flex flex-col items-center gap-1.5">
          {example.title ? (
            <span className="font-bold uppercase" style={{ fontSize: 11, letterSpacing: "0.07em", color: "var(--ctp-subtext0)" }}>{example.title}</span>
          ) : null}
          {/* The pizzas were a fixed 56px, a size chosen for the recap's four-in-a-row.
              The 1/4-vs-1/8 comparison shows only TWO, and SEEING that the fourth is the
              bigger piece IS that screen's lesson, so it now scales with the count:
              fewer pizzas, bigger pizzas. Used by this lesson only (3 beats). */}
          <div className="flex items-center justify-center gap-1 flex-wrap">
            {example.steps.map((s, i) => {
              const n = example.steps.length;
              const pieSize = n <= 2 ? 108 : n === 3 ? 86 : 60;
              const colW = pieSize + 20;
              const labelSize = n <= 2 ? 15 : n === 3 ? 13 : 11;
              const sep = example.sep ?? "arrow";
              const join = sep === "arrow" ? "→" : sep === "plus" ? "+" : "";
              return (
                <div key={i} className={`flex items-center ${sep === "none" ? "gap-2" : "gap-1"}`}>
                  {i > 0 && join ? <span aria-hidden style={{ fontSize: 18, color: "var(--ctp-overlay1)", fontWeight: 900 }}>{join}</span> : null}
                  <div className="flex flex-col items-center gap-1" style={{ width: colW }}>
                    {/* a step with its own `tone` is drawn by the per-slice kit, so two
                        steps can be the SAME colour when they are the same thing */}
                    {s.tone
                      ? <SlicePizza n={s.n} parts={[{ slices: s.shaded ?? 0, tone: s.tone }]} size={pieSize} />
                      : <EqualPartsPizza n={s.n} shaded={s.shaded ?? 0} size={pieSize} />}
                    <span className="text-center font-bold" style={{ fontSize: labelSize, lineHeight: 1.2, color: "var(--ctp-subtext1)" }}>{s.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* a rendered non-example the child must reject (no box) */}
      {counter ? (
        <div className="flex items-center justify-center gap-2.5">
          <div className="relative shrink-0">
            <UnequalPizza size={68} />
            <span className="absolute -right-1.5 -top-1.5" style={{ fontSize: 20 }} aria-hidden>❌</span>
          </div>
          <span className="font-bold text-left" style={{ fontSize: 14.5, color: "#b91c1c", maxWidth: 280 }}>{renderCaption(counter.label)}</span>
        </div>
      ) : null}

      {points && points.length ? (
        journey ? (
          <JourneyStrip points={points} />
        ) : (
          <ul className="flex flex-col gap-1.5 m-0 p-0 text-left" style={{ listStyle: "none" }}>
            {points.map((p, i) => (
              <li key={i} className="flex items-start gap-2" style={{ fontSize: 14.5, color: "var(--ctp-subtext1)" }}>
                <span style={{ color: "var(--ctp-green)", fontWeight: 800 }}>✓</span>
                <span>{renderCaption(p)}</span>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}

/** `points` as a horizontal ROAD (pointsLayout "journey") — each point parses
 *  as "ICON Title: sub (chip)" into a stop: icon disc (ICON = a JOURNEY_ICONS
 *  key, an image path, or a raw glyph), name, one-liner, and
 *  an optional concept pill; stops join with dashed road segments and the last
 *  stop (the cup) gets the gold treatment. Fixed stop widths so the strip fits
 *  the 4:3 worst-case card (~500px of content width for four stops) and only
 *  ever scales via the deck's uniform contentScale — it must never wrap. */
function JourneyStrip({ points }: { points: string[] }) {
  const stops = points.map((p) => {
    const m = p.match(/^(\S+)\s+([^:]+?):\s+(.+?)(?:\s*\((.+)\))?$/);
    return m
      ? { icon: m[1], title: m[2], sub: m[3], chip: m[4] ?? "" }
      : { icon: "✦", title: p, sub: "", chip: "" };
  });
  const last = stops.length - 1;
  return (
    // Road segments FLEX between fixed-width stops: they stretch into a real
    // dashed road on a wide card and compress (min 12) at the 4:3 floor.
    <div className="flex items-start justify-center" style={{ width: "100%", maxWidth: 620 }}>
      {stops.map((s, i) => (
        <Fragment key={i}>
          {i > 0 ? (
            <div
              aria-hidden
              style={{ flex: "1 1 16px", minWidth: 12, maxWidth: 52, marginTop: 22, borderTop: "3px dashed var(--ctp-overlay1)", opacity: 0.55 }}
            />
          ) : null}
          <div className="flex flex-col items-center gap-1" style={{ width: 112 }}>
            <div
              className="grid place-items-center rounded-full shrink-0"
              style={{
                width: 46,
                height: 46,
                fontSize: 24,
                background: i === last ? "linear-gradient(160deg,#fef3c7,#fde68a)" : "rgba(136,57,239,0.09)",
                boxShadow: i === last ? "0 0 0 2.5px rgba(245,158,11,0.35)" : "inset 0 0 0 1.5px rgba(136,57,239,0.22)",
              }}
            >
              {/* visual-first: authored emoji is only the KEY — the disc draws
                  a coded icon; unknown keys fall back to the raw glyph. */}
              {(() => {
                // An image path ("/demo/…/chip.webp") is drawn as a picture.
                if (s.icon.startsWith("/")) return <img src={s.icon} alt="" aria-hidden width={30} height={30} style={{ objectFit: "contain" }} />;
                const Icon = JOURNEY_ICONS[s.icon];
                return Icon ? <Icon size={27} /> : <span aria-hidden>{s.icon}</span>;
              })()}
            </div>
            <span className="font-extrabold leading-tight" style={{ fontSize: 12.5, color: i === last ? "#b45309" : "var(--ctp-text)" }}>
              {s.title}
            </span>
            {s.sub ? (
              // minHeight reserves two sub lines so a lone two-line stop
              // doesn't push its concept pill below the others' row.
              <span className="font-semibold leading-snug" style={{ fontSize: 11, color: "var(--ctp-subtext1)", minHeight: 28 }}>
                {s.sub}
              </span>
            ) : null}
            {s.chip ? (
              // The CODING-IDEA pill — the whole point of the journey (field
              // feedback: it read as decoration). Solid mauve + white so the
              // four ideas pop as the things being collected.
              <span
                className="font-extrabold rounded-full whitespace-nowrap"
                style={{ fontSize: 11, padding: "2.5px 9px", color: "#fff", background: "var(--ctp-mauve)", boxShadow: "0 2px 6px rgba(136,57,239,0.35)" }}
              >
                {s.chip}
              </span>
            ) : null}
          </div>
        </Fragment>
      ))}
    </div>
  );
}

/** Full-bleed story image with the caption overlaid, image slides a teacher
 *  narrates (like the onboarding storyboard). Falls back if the image 404s. */
export function ImageSlide({ src, caption, say, placement, preserveScene = false, fit, bg, standard = false }: { src: string; caption?: string; say?: string; placement?: "bottom" | "top"; preserveScene?: boolean; fit?: "contain" | "cover"; bg?: string; standard?: boolean }) {
  const [broken, setBroken] = useState(false);
  // Reset the fallback whenever the image changes. Without this, a 404 on one
  // step's image leaves `broken` true, and because the slide element is reused
  // across steps (same key), it would hide the NEXT step's valid image.
  useEffect(() => { setBroken(false); }, [src]);
  // fit "cover": fill the board edge to edge, unless the board is so much
  // narrower than the 16:9 art that the crop would cut more than ~8% off each
  // side (a child at the edge); then the whole picture shows on its blurred
  // extension, as before. Wide boards crop a little sky and floor instead.
  const frame = useRef<HTMLDivElement>(null);
  const [tooNarrow, setTooNarrow] = useState(false);
  useLayoutEffect(() => {
    const el = frame.current;
    if (fit !== "cover" || !el) return;
    const measure = () => { const { width, height } = el.getBoundingClientRect(); if (height > 0) setTooNarrow(width / height < (16 / 9) * 0.84); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);
  const cover = fit === "cover" && !tooNarrow;
  return (
    /* NO own corner radius: the image fills inset-0 and the parent board
     * (ConceptBeatsPlayer stage) clips it with its own overflow-hidden +
     * radius, so the crop always matches the LabConcepts board exactly
     * (a self-radius here sits ~1px inside the board's border → mismatch). */
    <div ref={frame} className="absolute inset-0 overflow-hidden" data-testid="story-image-frame" data-preserve-scene={preserveScene ? "true" : "false"} data-fit={fit === "cover" ? (cover ? "cover" : "whole") : undefined}>
      {broken ? (
        /* No art yet → a clean, FULL-BLEED slide showing the beat's text (same
         *  full-bleed treatment as the L1 unplugged beats, no floating card /
         *  dashed box), so a story beat reads as an intentional "art goes here"
         *  slide instead of a random bordered box. */
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-10 text-center"
          style={{ background: "linear-gradient(160deg,#f4f7fc,#e7edf8)" }}
        >
          <div style={{ fontSize: 50, opacity: 0.5 }} aria-hidden>🖼️</div>
          {caption && (
            <div style={{ fontSize: 22, fontWeight: 800, color: "#334155", lineHeight: 1.3, maxWidth: 460, whiteSpace: "pre-line" }}>
              {renderCaption(caption)}
            </div>
          )}
        </div>
      ) : (
        (preserveScene || fit === "cover") && !cover ? (
          <>
            {/* Keep a painted edge-to-edge backdrop without cropping the story.
                Only this decorative extension is blurred; the actual art stays sharp. */}
            <OptImage src={src} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" draggable={false}
              style={{ filter: "blur(24px) brightness(.72)", transform: "scale(1.08)", pointerEvents: "none" }} />
            <OptImage src={src} alt="" data-testid="story-artwork" className="absolute inset-0 w-full h-full object-contain" draggable={false}
              onError={() => setBroken(true)} />
          </>
        ) : fit === "contain" ? (
          /* G6-8 framing rule: the COMPLETE picture, never cropped; the spare space is the scene's own colour
           *  (imageBg), not a frame. Only a beat that sets imageFit "contain". */
          <div className="absolute inset-0" style={{ background: bg ?? "#1f2433" }}>
            <OptImage src={src} alt="" className="absolute inset-0 w-full h-full object-contain" draggable={false} onError={() => setBroken(true)} />
          </div>
        ) : <OptImage src={src} alt="" className="absolute inset-0 w-full h-full object-cover" draggable={false} onError={() => setBroken(true)} />
      )}
      {caption && !broken && (
        <StoryCaption caption={caption} say={say} placement={placement} standard={standard} renderCaption={renderCaption} />
      )}
    </div>
  );
}

/** Hands-on micro-interaction in the slide canvas. The child's FIRST command:
 *  tap "➡️ step" and Tiny obeys, one square at a time, until it reaches the 🍄
 * , then onDone() unlocks the finish button. (kind reserved for future
 *  interactions; only "tiny-step" exists today.) */
export function InteractionPanel({ onDone }: { kind: string; onDone: () => void }) {
  const COLS = 2;
  const TARGET = 1;
  const [pos, setPos] = useState(0);
  useEffect(() => { setPos(0); }, []);
  const done = pos >= TARGET;
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6">
      <div className="text-center text-[15px] font-extrabold" style={{ color: "#1e293b" }}>
        Your turn: tap <span style={{ color: "#4EA1FF" }}>step</span> to walk Tiny to the 🍄
      </div>
      <div className="flex gap-1.5">
        {Array.from({ length: COLS }).map((_, i) => (
          <div
            key={i}
            className="grid place-items-center rounded-lg"
            style={{ width: 54, height: 54, background: i === pos ? "#eef2fb" : "#f7f8fc", border: "1px solid #e2e8f0" }}
          >
            {i === pos ? (
              <span key={pos} style={{ fontSize: 28, animation: "ip-hop .45s ease" }}>🐭</span>
            ) : i === TARGET ? (
              <span style={{ fontSize: 24 }}>🍄</span>
            ) : null}
          </div>
        ))}
      </div>
      {done ? (
        <p className="text-center font-bold text-[14px]" style={{ color: "#15803d" }}>
          ✨ You commanded Tiny! Each tap = one step.
        </p>
      ) : (
        <button
          type="button"
          onClick={() => {
            const n = Math.min(pos + 1, TARGET);
            setPos(n);
            if (n >= TARGET) onDone();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl px-5 py-3 text-white font-extrabold text-[15px] press-bounce"
          style={{ background: "#4EA1FF", boxShadow: "0 4px 0 #2f7fd6" }}
        >
          ➡️ step
        </button>
      )}
      <style>{`@keyframes ip-hop{0%{transform:translateY(-10px)}100%{transform:translateY(0)}}`}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  SCENE REGISTRY
 * ═══════════════════════════════════════════════════════════════════════ */

export const SCENES: Record<string, React.ComponentType<{ projectId?: string }>> = {
  // World Cup Shootout — the champions finale hero.
  "wc-champions": WcChampionsScene,
  // Events (slide 1)
  "events-wait": EventsWaitScene,
  "events-tap": EventsTapScene,
  "events-life": EventsLifeScene,
  "events-your-turn": EventsYourTurnScene,
  // Sequencing (slide 2)
  "seq-one": SeqOneScene,
  "seq-three": SeqThreeScene,
  "seq-life": SeqLifeScene,
  "seq-your-turn": SeqYourTurnScene,
  // Mixing directions (slide 3)
  "mix-path": MixPathScene,
  "dodge-tree": DodgeTreeScene,
  "mix-trace": MixTraceScene,
  "mix-your-turn": MixYourTurnScene,
  // Park pain (slide 4), reuses LoopsStackScene but with the engine
  // emoji at the top of the climb track to match step 4's '🔧 on the
  // tall shelf' refactor (NOT the dog from step 5's Beep rescue).
  "count-five": CountFiveScene,
  "stack-sweat": () => <LoopsStackScene topEmoji="🔧" />,
  "gift-tease": GiftTeaseScene,
  // Loops (slide 5), the recap beats look BACK at the park (step 4), whose
  // target was the 🔧 engine, so they show 🔧 (not step 5's own Beep 🐶).
  "loops-stack": () => <LoopsStackScene topEmoji="🔧" />,
  "loops-squash": LoopsSquashScene,
  "loops-life": LoopsLifeScene,
  "loops-your-turn": LoopsYourTurnScene,
  // Sparky's cave (slide 6)
  "mix-blocks": MixBlocksScene,
  "loop-climb": LoopClimbScene,
  "code-diet": CodeDietScene,
  "cave-your-turn": CaveYourTurnScene,
  // Decisions (slide 7)
  "decide-problem": DecideProblemScene,
  "decide-check": DecideCheckScene,
  "decide-ifthen": DecideIfThenScene,
  "decide-life": DecideLifeScene,
  "decide-your-turn": DecideYourTurnScene,
  // Smart code (slide 8)
  "brain-loop": BrainLoopScene,
  "auto-robo": AutoRoboScene,
  "smart-your-turn": SmartYourTurnScene,
  // AI as tool (slide 9)
  "ai-magic": AiMagicScene,
  "ai-clear": AiClearScene,
  "ai-life": AiLifeScene,
  "ai-your-turn": AiYourTurnScene,
  // Launch (slide 10)
  "dodge-timing": DodgeTimingScene,
  "loop-motion": LoopMotionScene,
  // Party + wrap (slides 11-12)
  "party-trio": PartyTrioScene,
  "party-crew": PartyCrewScene,
  "journey-map": JourneyMapScene,
  "ship-life": ShipLifeScene,
  // Coding Fundamentals · Lesson 1 (Commands), animated beat scenes.
  ...COMMANDS_SCENES,
  // Game Maker · Module 1, clean emoji/CSS beat scenes.
  ...GAME_MAKER_SCENES,
  ...BLIP_SCENES,
  // Tiny & the Giant World · Module 1, clean emoji/CSS beat scenes.
  ...TINY_SCENES,
  // Build Your Planner · Grade 7-8, coded/animated web-dev beat scenes.
  ...PLANNER_SCENES,
  ...ROBO_JR_SCENES,
};

/* Shared bits ─────────────────────────────────────────────────────────── */

const BLOCK_BLUE = "#3B82F6";
const BLOCK_BLUE_DARK = "#1D4ED8";
const LOOP_GREEN = "#10B981";
const LOOP_GREEN_DARK = "#047857";

function MoveBlock({ style, className = "" }: { style?: React.CSSProperties; className?: string }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 w-[150px] ${className}`}
      style={{
        background: BLOCK_BLUE,
        borderBottom: `3px solid ${BLOCK_BLUE_DARK}`,
        color: "white",
        ...style,
      }}
    >
      <span className="text-[12px]" aria-hidden>⬆️</span>
      <span className="text-[11px] font-extrabold tracking-wide">Move up</span>
    </div>
  );
}

/** Vertical climb track: 6 cells, robot climbs from the bottom cell to the
 *  top following `climbAnim` (a keyframes name defined by the scene). */
function ClimbTrack({ cycle, climbAnim, topEmoji = "🐶" }: { cycle: number; climbAnim: string; topEmoji?: string }) {
  const CELL = 34;
  return (
    <div className="relative flex flex-col gap-1" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg flex items-center justify-center"
          style={{
            width: CELL,
            height: CELL,
            background: "rgba(255,255,255,0.85)",
            boxShadow: "inset 0 -2px 0 rgba(59,130,246,0.10), 0 1px 2px rgba(15,23,42,0.06)",
          }}
        >
          {i === 0 && <span className="text-[17px]">{topEmoji}</span>}
        </div>
      ))}
      <span
        className="absolute text-[19px]"
        style={{
          left: "50%",
          bottom: 6,
          transform: "translateX(-50%)",
          animation: `${climbAnim} ${cycle}ms linear infinite`,
        }}
      >
        🤖
      </span>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 1, CONCRETE: "You just did this."
 *  Five Move-up blocks fire one by one; Robo climbs a tile per block; a
 *  sweat-drop pops at the end. Loops forever so the kid can just watch.
 * ───────────────────────────────────────────────────────────────────────── */
function LoopsStackScene({ topEmoji = "🐶" }: { topEmoji?: string } = {}) {
  const N = 5;
  const STEP = 700;
  const HOLD = 1400;
  const CYCLE = N * STEP + HOLD;
  // Robot climbs one 38px cell (34 + 4 gap) as each block fires.
  const stops = Array.from({ length: N + 1 }, (_, k) => {
    const pct = ((k * STEP) / CYCLE) * 100;
    return { pct, y: -(k * 38) };
  });
  const climbKf = stops
    .map((s, k) => {
      const next = stops[k + 1];
      const end = next ? next.pct : 100;
      return `${s.pct.toFixed(2)}%, ${Math.max(end - 0.01, s.pct).toFixed(2)}% { transform: translateX(-50%) translateY(${s.y}px); }`;
    })
    .join("\n");

  return (
    <div className="h-full flex items-center justify-center gap-10 py-4" style={{ minHeight: 260 }}>
      {/* The exhausting stack */}
      <div className="flex flex-col items-center gap-1.5">
        {Array.from({ length: N }).map((_, i) => (
          <MoveBlock
            key={i}
            style={{
              animation: `lbs-fire ${CYCLE}ms linear infinite`,
              animationDelay: `${i * STEP}ms`,
            }}
          />
        ))}
        <div
          className="mt-1 text-[22px]"
          style={{ animation: `lbs-sweat ${CYCLE}ms linear infinite` }}
          aria-hidden
        >
          😅
        </div>
      </div>

      <ClimbTrack cycle={CYCLE} climbAnim="lbs-climb" topEmoji={topEmoji} />

      <style>{`
        @keyframes lbs-fire {
          0%, ${((STEP * 0.55) / CYCLE * 100).toFixed(2)}% {
            transform: scale(1.06);
            box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(0,0,0,0.16);
            filter: brightness(1.1);
          }
          ${((STEP * 0.8) / CYCLE * 100).toFixed(2)}%, 100% {
            transform: scale(1);
            box-shadow: none;
            filter: brightness(0.85);
          }
        }
        @keyframes lbs-sweat {
          0%, ${((N * STEP) / CYCLE * 100).toFixed(2)}% { opacity: 0; transform: scale(0.5); }
          ${((N * STEP + 300) / CYCLE * 100).toFixed(2)}%, 92% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(0.8); }
        }
        @keyframes lbs-climb {
          ${climbKf}
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 2, REPRESENTATIONAL: the trick. The five blocks SQUASH into one
 *  green "repeat 5 times" block, which then pulses 5× with a live counter
 *  while Robo does the exact same climb.
 * ───────────────────────────────────────────────────────────────────────── */
function LoopsSquashScene() {
  const N = 5;
  const CYCLE = 7600;
  // Timeline (as % of CYCLE):
  //   0–8     blocks sit there
  //   8–22    blocks collapse toward the center, fade out
  //   20–28   green repeat block pops in
  //   32–88   5 pulses (~11.2% apart); robot climbs a cell per pulse;
  //           counter shows 1..5 in the same windows
  //   88–100  sparkle + hold
  const collapseStart = 8;
  const popIn = 20;
  const pulseStart = 32;
  const pulseEnd = 88;
  const pulseSpan = (pulseEnd - pulseStart) / N;

  // Per-block collapse keyframes: each block translates toward the stack's
  // vertical center (block 2) and fades.
  const BLOCK_H = 34; // 28px block + 6px gap
  const collapseKf = (i: number) => {
    const dy = (2 - i) * BLOCK_H;
    return `
      @keyframes lsq-collapse-${i} {
        0%, ${collapseStart}% { transform: translateY(0) scaleY(1); opacity: 1; }
        ${collapseStart + 12}% { transform: translateY(${dy}px) scaleY(0.25); opacity: 0; }
        100% { transform: translateY(${dy}px) scaleY(0.25); opacity: 0; }
      }
    `;
  };

  // Green block: hidden → pop → 5 pulses → rest.
  const pulses = Array.from({ length: N }, (_, k) => {
    const at = pulseStart + k * pulseSpan;
    return `
      ${at.toFixed(2)}% { transform: scale(1.1); box-shadow: 0 0 0 4px rgba(255,255,255,0.95), 0 8px 20px rgba(16,185,129,0.45); }
      ${(at + pulseSpan * 0.5).toFixed(2)}% { transform: scale(1); box-shadow: 0 4px 10px rgba(16,185,129,0.25); }
    `;
  }).join("\n");

  // Counter spans: number k visible in its pulse window.
  const counterKf = (k: number) => {
    const start = pulseStart + k * pulseSpan;
    const end = k === N - 1 ? 96 : pulseStart + (k + 1) * pulseSpan;
    return `
      @keyframes lsq-count-${k} {
        0%, ${Math.max(start - 0.01, 0).toFixed(2)}% { opacity: 0; transform: scale(0.6); }
        ${(start + 1).toFixed(2)}%, ${(end - 0.01).toFixed(2)}% { opacity: 1; transform: scale(1); }
        ${end.toFixed(2)}%, 100% { opacity: 0; transform: scale(0.6); }
      }
    `;
  };

  // Robot climb: one cell per pulse.
  const climbKf = Array.from({ length: N + 1 }, (_, k) => {
    const pct = k === 0 ? 0 : pulseStart + (k - 1) * pulseSpan + 1;
    const next = k === N ? 100 : pulseStart + k * pulseSpan + 1;
    return `${pct.toFixed(2)}%, ${Math.max(next - 0.01, pct).toFixed(2)}% { transform: translateX(-50%) translateY(${-(k * 38)}px); }`;
  }).join("\n");

  return (
    <div className="h-full flex items-center justify-center gap-10 py-4" style={{ minHeight: 260 }}>
      <div className="relative flex flex-col items-center">
        {/* The five blocks that collapse */}
        <div className="flex flex-col gap-1.5">
          {Array.from({ length: N }).map((_, i) => (
            <MoveBlock
              key={i}
              style={{ animation: `lsq-collapse-${i} ${CYCLE}ms linear infinite` }}
            />
          ))}
        </div>

        {/* The green repeat block, pops in at the stack's center */}
        <div
          className="absolute flex items-center gap-2 rounded-xl px-3.5 py-2.5"
          style={{
            top: "50%",
            transform: "translateY(-50%)",
            background: LOOP_GREEN,
            borderBottom: `4px solid ${LOOP_GREEN_DARK}`,
            color: "white",
            animation: `lsq-pop ${CYCLE}ms linear infinite`,
          }}
        >
          <span className="text-[14px]" aria-hidden>🔁</span>
          <span className="text-[12px] font-extrabold tracking-wide whitespace-nowrap">
            repeat 5 times → ⬆️
          </span>
          {/* Live counter chip */}
          <span
            className="relative w-6 h-6 rounded-full bg-white flex items-center justify-center"
            aria-hidden
          >
            {Array.from({ length: N }).map((_, k) => (
              <span
                key={k}
                className="absolute text-[12px] font-extrabold"
                style={{
                  color: LOOP_GREEN_DARK,
                  animation: `lsq-count-${k} ${CYCLE}ms linear infinite`,
                  opacity: 0,
                }}
              >
                {k + 1}
              </span>
            ))}
          </span>
        </div>

        {/* Sparkle at the end of the cycle */}
        <div
          className="absolute -top-2 -right-3 text-[20px]"
          style={{ animation: `lsq-spark ${CYCLE}ms linear infinite` }}
          aria-hidden
        >
          ✨
        </div>
      </div>

      <ClimbTrack cycle={CYCLE} climbAnim="lsq-climb" topEmoji="🔧" />

      <style>{`
        ${Array.from({ length: N }, (_, i) => collapseKf(i)).join("\n")}
        ${Array.from({ length: N }, (_, k) => counterKf(k)).join("\n")}
        @keyframes lsq-pop {
          0%, ${popIn}% { opacity: 0; transform: translateY(-50%) scale(0.3); }
          ${popIn + 6}% { opacity: 1; transform: translateY(-50%) scale(1.08); }
          ${popIn + 9}% { transform: translateY(-50%) scale(1); }
          ${pulses}
          100% { opacity: 1; transform: translateY(-50%) scale(1); }
        }
        @keyframes lsq-spark {
          0%, 88% { opacity: 0; transform: scale(0.4) rotate(0deg); }
          92%, 97% { opacity: 1; transform: scale(1.15) rotate(18deg); }
          100% { opacity: 0; transform: scale(0.6) rotate(30deg); }
        }
        @keyframes lsq-climb {
          ${climbKf}
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 3, ANCHOR + NAME: loops live in real life (brush, clap, jump),
 *  then the big reveal badge, "It's called a LOOP!", pops in LAST.
 * ───────────────────────────────────────────────────────────────────────── */
function LoopsLifeScene() {
  const CYCLE = 8000;
  const cards = [
    { emoji: "🪥", label: "brush ×3" },
    { emoji: "👏", label: "clap ×3" },
    { emoji: "🦘", label: "jump ×3" },
  ];
  // Each card highlights + wiggles in its own window; badge pops after all 3.
  const CARD_SPAN = 22; // % of cycle per card
  const badgeAt = 3 * CARD_SPAN + 4; // 70%

  return (
    <div className="h-full flex flex-col items-center justify-center gap-6 py-4" style={{ minHeight: 260 }}>
      <div className="flex items-center gap-4">
        {cards.map((c, i) => (
          <div
            key={i}
            className="flex flex-col items-center gap-1.5 rounded-2xl px-5 py-4 bg-white"
            style={{
              border: "1px solid #E2E8F0",
              animation: `llf-card ${CYCLE}ms linear infinite`,
              animationDelay: `${(i * CARD_SPAN * CYCLE) / 100}ms`,
            }}
          >
            <span
              className="text-[34px]"
              style={{
                animation: `llf-wiggle ${CYCLE}ms ease-in-out infinite`,
                animationDelay: `${(i * CARD_SPAN * CYCLE) / 100}ms`,
                display: "inline-block",
              }}
              aria-hidden
            >
              {c.emoji}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "#64748B" }}>
              <span aria-hidden>🔁</span> {c.label}
            </span>
          </div>
        ))}
      </div>

      {/* The reveal, concept named LAST, as the reward. */}
      <div
        className="flex items-center gap-3 rounded-full px-6 py-3"
        style={{
          background: LOOP_GREEN,
          color: "white",
          boxShadow: "0 10px 30px rgba(16,185,129,0.4)",
          animation: `llf-badge ${CYCLE}ms linear infinite`,
        }}
      >
        <span className="text-[24px]" aria-hidden>🔁</span>
        <span className="text-[18px] font-extrabold tracking-wide">It's called a LOOP!</span>
      </div>

      <style>{`
        @keyframes llf-card {
          0%, 2% { box-shadow: 0 2px 8px rgba(15,23,42,0.06); transform: scale(1); border-color: #E2E8F0; }
          4%, ${CARD_SPAN - 4}% { box-shadow: 0 8px 24px rgba(16,185,129,0.30); transform: scale(1.06); }
          ${CARD_SPAN}%, 100% { box-shadow: 0 2px 8px rgba(15,23,42,0.06); transform: scale(1); }
        }
        @keyframes llf-wiggle {
          0%, 3% { transform: rotate(0deg); }
          5%  { transform: rotate(-14deg); }
          8%  { transform: rotate(12deg); }
          11% { transform: rotate(-10deg); }
          14% { transform: rotate(8deg); }
          17% { transform: rotate(0deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes llf-badge {
          0%, ${badgeAt}% { opacity: 0; transform: scale(0.3); }
          ${badgeAt + 4}% { opacity: 1; transform: scale(1.12); }
          ${badgeAt + 7}%, 100% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  EVENTS SCENES, slide 1 ("Wake up, Robo!")
 * ═══════════════════════════════════════════════════════════════════════ */

const EVENT_AMBER = "#F59E0B";
const EVENT_AMBER_DARK = "#B45309";

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 1, CONCRETE: "You tapped Play, Robo woke up!" A finger taps the
 *  green Play disc, a signal travels down, Robo springs awake under a sun.
 * ───────────────────────────────────────────────────────────────────────── */
function EventsTapScene() {
  const CYCLE = 4200;
  return (
    <div className="h-full flex flex-col items-center justify-center gap-3 py-4" style={{ minHeight: 260 }}>
      {/* Play disc + tapping finger */}
      <div className="relative" aria-hidden>
        <div
          className="flex items-center justify-center rounded-full"
          style={{
            width: 72,
            height: 72,
            background: "#10B981",
            boxShadow: "0 0 0 6px #10B98122, 0 6px 18px #10B98155",
            animation: `evt-disc ${CYCLE}ms ease-in-out infinite`,
          }}
        >
          <svg width="30" height="30" viewBox="0 0 24 24" fill="white">
            <path d="M 8 5 L 19 12 L 8 19 Z" />
          </svg>
        </div>
        <span
          className="absolute text-[30px]"
          style={{
            right: -22,
            bottom: -16,
            animation: `evt-finger ${CYCLE}ms ease-in-out infinite`,
            display: "inline-block",
            transformOrigin: "bottom right",
          }}
        >
          👆
        </span>
        {/* Tap ring */}
        <span
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            border: "3px solid #10B981",
            animation: `evt-ring ${CYCLE}ms ease-out infinite`,
            opacity: 0,
          }}
        />
      </div>

      {/* Signal traveling down */}
      <div className="relative w-1 h-10 rounded-full overflow-hidden" style={{ background: "#E2E8F0" }} aria-hidden>
        <span
          className="absolute left-0 right-0 h-4 rounded-full"
          style={{ background: "#10B981", animation: `evt-signal ${CYCLE}ms linear infinite` }}
        />
      </div>

      {/* Robo wakes up */}
      <div className="relative flex flex-col items-center" aria-hidden>
        <span
          className="absolute -top-5 -right-7 text-[22px]"
          style={{ animation: `evt-sun ${CYCLE}ms ease-in-out infinite` }}
        >
          ☀️
        </span>
        <span
          className="text-[44px]"
          style={{ display: "inline-block", animation: `evt-robo ${CYCLE}ms ease-in-out infinite` }}
        >
          🤖
        </span>
        <span
          className="mt-1 px-3 py-1 rounded-full text-[11px] font-extrabold"
          style={{
            background: "white",
            border: "1px solid #E2E8F0",
            color: "#1E293B",
            animation: `evt-label ${CYCLE}ms ease-in-out infinite`,
          }}
        >
          Robo wakes up!
        </span>
      </div>

      <style>{`
        @keyframes evt-finger {
          0%, 14%  { transform: translate(6px, 6px) scale(1); }
          20%, 26% { transform: translate(-4px, -8px) scale(0.92); }
          34%, 100%{ transform: translate(6px, 6px) scale(1); }
        }
        @keyframes evt-disc {
          0%, 19%  { transform: scale(1); }
          24%      { transform: scale(0.9); }
          30%, 100%{ transform: scale(1); }
        }
        @keyframes evt-ring {
          0%, 24%  { opacity: 0; transform: scale(1); }
          28%      { opacity: 0.9; transform: scale(1.05); }
          48%, 100%{ opacity: 0; transform: scale(1.8); }
        }
        @keyframes evt-signal {
          0%, 26%  { transform: translateY(-18px); opacity: 0; }
          30%      { opacity: 1; }
          44%      { transform: translateY(44px); opacity: 1; }
          50%, 100%{ transform: translateY(44px); opacity: 0; }
        }
        @keyframes evt-robo {
          0%, 44%  { transform: scale(0.92) rotate(0deg); filter: grayscale(0.9) brightness(0.85); }
          50%      { transform: scale(1.18) rotate(-8deg); filter: none; }
          56%      { transform: scale(1.05) rotate(6deg); }
          62%, 88% { transform: scale(1.08) rotate(0deg); filter: none; }
          100%     { transform: scale(0.92); filter: grayscale(0.9) brightness(0.85); }
        }
        @keyframes evt-sun {
          0%, 46%  { opacity: 0; transform: scale(0.3) rotate(-30deg); }
          54%, 88% { opacity: 1; transform: scale(1) rotate(0deg); }
          100%     { opacity: 0; transform: scale(0.5); }
        }
        @keyframes evt-label {
          0%, 48%  { opacity: 0; transform: translateY(6px); }
          56%, 88% { opacity: 1; transform: translateY(0); }
          100%     { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 2, REPRESENTATIONAL: code WAITS. The green-flag block snoozes
 *  (💤) until the tap lands, then it lights and the blocks below fire.
 * ───────────────────────────────────────────────────────────────────────── */
function EventsWaitScene() {
  const CYCLE = 5600;
  // Phases (% of cycle): 0-38 snooze · 38-46 tap · 46-78 blocks fire · hold
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="relative flex flex-col items-center gap-1.5">
        {/* Hat block with snooze */}
        <div className="relative">
          <div
            className="flex items-center gap-2 rounded-xl px-4 py-2.5 w-[230px]"
            style={{
              background: EVENT_AMBER,
              borderBottom: `4px solid ${EVENT_AMBER_DARK}`,
              color: "white",
              animation: `evw-hat ${CYCLE}ms linear infinite`,
            }}
          >
            <span className="text-[14px]" aria-hidden>🟢</span>
            <span className="text-[12px] font-extrabold tracking-wide">when ▶️ Play is clicked</span>
          </div>
          <span
            className="absolute -top-4 -right-4 text-[20px]"
            style={{ animation: `evw-zzz ${CYCLE}ms linear infinite`, display: "inline-block" }}
            aria-hidden
          >
            💤
          </span>
          <span
            className="absolute text-[26px]"
            style={{
              right: -30,
              bottom: -10,
              animation: `evw-finger ${CYCLE}ms ease-in-out infinite`,
              display: "inline-block",
            }}
            aria-hidden
          >
            👆
          </span>
        </div>

        {/* Two action blocks below */}
        {[0, 1].map((i) => (
          <div
            key={i}
            className="flex items-center gap-2 rounded-lg px-3 py-1.5 w-[170px]"
            style={{
              background: BLOCK_BLUE,
              borderBottom: `3px solid ${BLOCK_BLUE_DARK}`,
              color: "white",
              animation: `evw-block-${i} ${CYCLE}ms linear infinite`,
            }}
          >
            <span className="text-[12px]" aria-hidden>⬆️</span>
            <span className="text-[11px] font-extrabold tracking-wide">Move up</span>
          </div>
        ))}

        {/* WAITING / GO! status pill */}
        <div className="relative h-8 mt-2 w-[120px]" aria-hidden>
          <span
            className="absolute inset-0 flex items-center justify-center rounded-full text-[11px] font-extrabold uppercase tracking-wider"
            style={{
              background: "#F1F5F9",
              color: "#94A3B8",
              animation: `evw-wait-pill ${CYCLE}ms linear infinite`,
            }}
          >
            waiting…
          </span>
          <span
            className="absolute inset-0 flex items-center justify-center rounded-full text-[11px] font-extrabold uppercase tracking-wider"
            style={{
              background: "#10B981",
              color: "white",
              animation: `evw-go-pill ${CYCLE}ms linear infinite`,
              opacity: 0,
            }}
          >
            GO!
          </span>
        </div>
      </div>

      <style>{`
        @keyframes evw-hat {
          0%, 40%  { filter: brightness(0.8) saturate(0.6); transform: scale(1); box-shadow: none; }
          44%, 50% { filter: brightness(1.12); transform: scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 16px rgba(245,158,11,0.45); }
          56%, 100%{ filter: brightness(1); transform: scale(1); box-shadow: none; }
        }
        @keyframes evw-zzz {
          0%       { opacity: 0.9; transform: translateY(0) scale(1); }
          12%      { opacity: 0.5; transform: translateY(-7px) scale(1.15); }
          24%      { opacity: 0.9; transform: translateY(0) scale(1); }
          36%      { opacity: 0.5; transform: translateY(-7px) scale(1.15); }
          42%, 100%{ opacity: 0; transform: translateY(-12px) scale(0.6); }
        }
        @keyframes evw-finger {
          0%, 30%  { opacity: 0; transform: translate(14px, 14px); }
          36%      { opacity: 1; transform: translate(8px, 8px); }
          42%, 46% { opacity: 1; transform: translate(-2px, -4px) scale(0.92); }
          54%, 100%{ opacity: 0; transform: translate(10px, 10px); }
        }
        @keyframes evw-block-0 {
          0%, 50%  { filter: brightness(0.7) saturate(0.5); transform: scale(1); box-shadow: none; }
          54%, 60% { filter: brightness(1.1); transform: scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(0,0,0,0.16); }
          66%, 100%{ filter: brightness(0.95); transform: scale(1); box-shadow: none; }
        }
        @keyframes evw-block-1 {
          0%, 62%  { filter: brightness(0.7) saturate(0.5); transform: scale(1); box-shadow: none; }
          66%, 72% { filter: brightness(1.1); transform: scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(0,0,0,0.16); }
          78%, 100%{ filter: brightness(0.95); transform: scale(1); box-shadow: none; }
        }
        @keyframes evw-wait-pill {
          0%, 42%  { opacity: 1; }
          48%, 100%{ opacity: 0; }
        }
        @keyframes evw-go-pill {
          0%, 46%  { opacity: 0; transform: scale(0.7); }
          52%, 84% { opacity: 1; transform: scale(1); }
          92%, 100%{ opacity: 0; }
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 *  BEAT 3, ANCHOR + NAME: events in real life (doorbell → bark, tap →
 *  app opens, alarm → wake up), then the badge: "It's called an EVENT!"
 * ───────────────────────────────────────────────────────────────────────── */
function EventsLifeScene() {
  const CYCLE = 8000;
  const cards = [
    { trigger: "🔔", result: "🐶", label: "ring → bark" },
    { trigger: "👆", result: "📱", label: "tap → open" },
    { trigger: "⏰", result: "🙋", label: "rrring → wake" },
  ];
  const CARD_SPAN = 22;
  const badgeAt = 3 * CARD_SPAN + 4;

  return (
    <div className="h-full flex flex-col items-center justify-center gap-6 py-4" style={{ minHeight: 260 }}>
      <div className="flex items-center gap-4">
        {cards.map((c, i) => (
          <div
            key={i}
            className="flex flex-col items-center gap-1.5 rounded-2xl px-4 py-4 bg-white"
            style={{
              border: "1px solid #E2E8F0",
              animation: `llf-card ${CYCLE}ms linear infinite`,
              animationDelay: `${(i * CARD_SPAN * CYCLE) / 100}ms`,
            }}
          >
            <span className="flex items-center gap-1.5" aria-hidden>
              <span
                className="text-[28px]"
                style={{
                  display: "inline-block",
                  animation: `llf-wiggle ${CYCLE}ms ease-in-out infinite`,
                  animationDelay: `${(i * CARD_SPAN * CYCLE) / 100}ms`,
                }}
              >
                {c.trigger}
              </span>
              <span className="text-[15px] font-extrabold" style={{ color: "#94A3B8" }}>→</span>
              <span
                className="text-[28px]"
                style={{
                  display: "inline-block",
                  animation: `evl-result ${CYCLE}ms ease-in-out infinite`,
                  animationDelay: `${(i * CARD_SPAN * CYCLE) / 100}ms`,
                }}
              >
                {c.result}
              </span>
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: "#64748B" }}>
              {c.label}
            </span>
          </div>
        ))}
      </div>

      {/* The reveal badge, named LAST. */}
      <div
        className="flex items-center gap-3 rounded-full px-6 py-3"
        style={{
          background: EVENT_AMBER,
          color: "white",
          boxShadow: "0 10px 30px rgba(245,158,11,0.4)",
          animation: `llf-badge ${CYCLE}ms linear infinite`,
        }}
      >
        <span className="text-[24px]" aria-hidden>⚡</span>
        <span className="text-[18px] font-extrabold tracking-wide">It's called an EVENT!</span>
      </div>

      <style>{`
        @keyframes llf-card {
          0%, 2% { box-shadow: 0 2px 8px rgba(15,23,42,0.06); transform: scale(1); }
          4%, 18% { box-shadow: 0 8px 24px rgba(245,158,11,0.30); transform: scale(1.06); }
          22%, 100% { box-shadow: 0 2px 8px rgba(15,23,42,0.06); transform: scale(1); }
        }
        @keyframes llf-wiggle {
          0%, 3% { transform: rotate(0deg); }
          5%  { transform: rotate(-14deg); }
          8%  { transform: rotate(12deg); }
          11% { transform: rotate(-10deg); }
          14% { transform: rotate(8deg); }
          17% { transform: rotate(0deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes evl-result {
          0%, 8%   { transform: scale(0.85); filter: grayscale(0.8) brightness(0.9); }
          12%, 20% { transform: scale(1.15); filter: none; }
          24%, 100%{ transform: scale(1); filter: none; }
        }
        @keyframes llf-badge {
          0%, ${badgeAt}% { opacity: 0; transform: scale(0.3); }
          ${badgeAt + 4}% { opacity: 1; transform: scale(1.12); }
          ${badgeAt + 7}%, 100% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  "YOUR TURN" SCENES, the final beat of every concept slide. Bridges
 *  Learn → Do: demonstrates the exact first move the kid is about to
 *  make (drag the block into the slot under the green flag, tap Play),
 *  then hands over. Forward-framed by design, the kid has NOT acted yet.
 * ═══════════════════════════════════════════════════════════════════════ */

function DragSnapScene({
  blockEmoji,
  blockLabel,
  blockColor,
  blockDark,
}: {
  blockEmoji: string;
  blockLabel: string;
  blockColor: string;
  blockDark: string;
}) {
  const CYCLE = 6000;
  // Timeline (% of cycle):
  //   0–10   idle, dashed slot blinks under the hat
  //   10–42  block + finger glide from bottom-right into the slot
  //   42–50  SNAP, flash ring, slot turns solid
  //   55–72  finger hops to the Play disc and taps it
  //   72–95  GO! pulse + sparkle, hold
  return (
    <div className="h-full flex flex-col items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="flex items-center gap-12">
        {/* Hat + slot + the dragged block */}
        <div className="relative">
          <div
            className="flex items-center gap-2 rounded-xl px-4 py-2.5 w-[220px]"
            style={{
              background: "#F59E0B",
              borderBottom: "4px solid #B45309",
              color: "white",
            }}
          >
            <span className="text-[14px]" aria-hidden>🟢</span>
            <span className="text-[12px] font-extrabold tracking-wide">when ▶️ Play is clicked</span>
          </div>

          {/* Dashed target slot */}
          <div
            className="mt-1.5 rounded-lg w-[170px] h-[34px]"
            style={{ animation: `dst-slot ${CYCLE}ms linear infinite` }}
            aria-hidden
          />

          {/* The block being dragged in, finger attached */}
          <div
            className="absolute flex items-center gap-2 rounded-lg px-3 py-1.5 w-[170px]"
            style={{
              left: 0,
              top: 54,
              background: blockColor,
              borderBottom: `3px solid ${blockDark}`,
              color: "white",
              animation: `dst-drag ${CYCLE}ms ease-in-out infinite`,
            }}
            aria-hidden
          >
            <span className="text-[12px]">{blockEmoji}</span>
            <span className="text-[11px] font-extrabold tracking-wide">{blockLabel}</span>
            <span
              className="absolute text-[26px]"
              style={{ right: -16, bottom: -18, animation: `dst-finger-fade ${CYCLE}ms linear infinite` }}
            >
              👆
            </span>
          </div>

          {/* Snap flash */}
          <span
            className="absolute rounded-lg pointer-events-none"
            style={{
              left: -4,
              top: 50,
              width: 178,
              height: 42,
              border: "3px solid #10B981",
              animation: `dst-snapflash ${CYCLE}ms linear infinite`,
              opacity: 0,
            }}
            aria-hidden
          />
        </div>

        {/* Play disc the finger taps after the snap */}
        <div className="relative" aria-hidden>
          <div
            className="flex items-center justify-center rounded-full"
            style={{
              width: 64,
              height: 64,
              background: "#10B981",
              boxShadow: "0 0 0 6px #10B98122, 0 6px 18px #10B98155",
              animation: `dst-play ${CYCLE}ms linear infinite`,
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="white">
              <path d="M 8 5 L 19 12 L 8 19 Z" />
            </svg>
          </div>
          <span
            className="absolute text-[26px]"
            style={{
              right: -14,
              bottom: -14,
              animation: `dst-finger2 ${CYCLE}ms ease-in-out infinite`,
              opacity: 0,
              display: "inline-block",
            }}
          >
            👆
          </span>
          <span
            className="absolute -top-3 -right-4 text-[20px]"
            style={{ animation: `dst-spark ${CYCLE}ms linear infinite`, opacity: 0 }}
          >
            ✨
          </span>
        </div>
      </div>

      <style>{`
        @keyframes dst-slot {
          0%, 41%  { border: 2px dashed #94A3B8; background: rgba(148,163,184,0.10); }
          20.5%    { border-color: #475569; }
          42%, 100%{ border: 2px dashed transparent; background: transparent; }
        }
        @keyframes dst-drag {
          0%, 10%  { transform: translate(150px, 130px) rotate(4deg); }
          40%      { transform: translate(0px, 0px) rotate(0deg); }
          43%      { transform: translate(0px, -3px); }
          46%, 100%{ transform: translate(0px, 0px); }
        }
        @keyframes dst-finger-fade {
          0%, 48%  { opacity: 1; }
          54%, 100%{ opacity: 0; }
        }
        @keyframes dst-snapflash {
          0%, 42%  { opacity: 0; transform: scale(1); }
          46%      { opacity: 1; transform: scale(1.06); }
          56%, 100%{ opacity: 0; transform: scale(1.15); }
        }
        @keyframes dst-play {
          0%, 64%  { transform: scale(1); }
          69%, 72% { transform: scale(0.88); }
          78%      { transform: scale(1.1); }
          84%, 100%{ transform: scale(1); }
        }
        @keyframes dst-finger2 {
          0%, 56%  { opacity: 0; transform: translate(20px, 20px); }
          64%      { opacity: 1; transform: translate(0, 0); }
          69%, 72% { opacity: 1; transform: translate(-3px, -5px) scale(0.92); }
          82%, 100%{ opacity: 0; }
        }
        @keyframes dst-spark {
          0%, 74%  { opacity: 0; transform: scale(0.4); }
          80%, 92% { opacity: 1; transform: scale(1.15) rotate(18deg); }
          100%     { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

function EventsYourTurnScene() {
  return (
    <DragSnapScene
      blockEmoji="⬆️"
      blockLabel="Move up"
      blockColor={BLOCK_BLUE}
      blockDark={BLOCK_BLUE_DARK}
    />
  );
}

function LoopsYourTurnScene() {
  return (
    <DragSnapScene
      blockEmoji="🔁"
      blockLabel="repeat 4 times"
      blockColor={LOOP_GREEN}
      blockDark={LOOP_GREEN_DARK}
    />
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  GENERIC PRIMITIVES for the remaining slides
 * ═══════════════════════════════════════════════════════════════════════ */

const DECIDE_PINK = "#F43F5E";
const DECIDE_DARK = "#BE123C";
const AI_ORANGE = "#F97316";
const AI_DARK = "#C2410C";

/** N blocks fire top-to-bottom while the robot climbs an (n+1)-cell track. */
function StackFireScene({ n, topEmoji, blockEmoji = "⬆️", blockLabel = "Move up" }: {
  n: number; topEmoji: string; blockEmoji?: string; blockLabel?: string;
}) {
  const STEP = 800;
  const HOLD = 1500;
  const CYCLE = n * STEP + HOLD;
  const CELL = 34;
  const stops = Array.from({ length: n + 1 }, (_, k) => ({
    pct: ((k * STEP) / CYCLE) * 100,
    y: -(k * (CELL + 4)),
  }));
  const climbKf = stops
    .map((s, k) => {
      const end = stops[k + 1] ? stops[k + 1].pct : 100;
      return `${s.pct.toFixed(2)}%, ${Math.max(end - 0.01, s.pct).toFixed(2)}% { transform: translateX(-50%) translateY(${s.y}px); }`;
    })
    .join("\n");
  return (
    <div className="h-full flex items-center justify-center gap-12 py-4" style={{ minHeight: 260 }}>
      <div className="flex flex-col items-center gap-1.5">
        {Array.from({ length: n }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-2 rounded-lg px-3 py-1.5 w-[150px]"
            style={{
              background: BLOCK_BLUE,
              borderBottom: `3px solid ${BLOCK_BLUE_DARK}`,
              color: "white",
              animation: `sfs-fire ${CYCLE}ms linear infinite`,
              animationDelay: `${i * STEP}ms`,
            }}
          >
            <span className="text-[12px]" aria-hidden>{blockEmoji}</span>
            <span className="text-[11px] font-extrabold tracking-wide">{blockLabel}</span>
          </div>
        ))}
      </div>
      <div className="relative flex flex-col gap-1" aria-hidden>
        {Array.from({ length: n + 1 }).map((_, i) => (
          <div
            key={i}
            className="rounded-lg flex items-center justify-center"
            style={{
              width: CELL, height: CELL,
              background: "rgba(255,255,255,0.85)",
              boxShadow: "inset 0 -2px 0 rgba(59,130,246,0.10), 0 1px 2px rgba(15,23,42,0.06)",
            }}
          >
            {i === 0 && <span className="text-[17px]">{topEmoji}</span>}
          </div>
        ))}
        <span
          className="absolute text-[19px]"
          style={{ left: "50%", bottom: 6, transform: "translateX(-50%)", animation: `sfs-climb ${CYCLE}ms linear infinite` }}
        >
          🤖
        </span>
      </div>
      <style>{`
        @keyframes sfs-fire {
          0%, ${((STEP * 0.55) / CYCLE * 100).toFixed(2)}% {
            transform: scale(1.06);
            box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(0,0,0,0.16);
            filter: brightness(1.1);
          }
          ${((STEP * 0.8) / CYCLE * 100).toFixed(2)}%, 100% {
            transform: scale(1); box-shadow: none; filter: brightness(0.85);
          }
        }
        @keyframes sfs-climb { ${climbKf} }
      `}</style>
    </div>
  );
}

function SeqOneScene()   { return <StackFireScene n={1} topEmoji="☀️" />; }
function SeqThreeScene() { return <StackFireScene n={3} topEmoji="🚪" />; }

/** Real-life anchor cards + the name badge revealed last. Cards highlight
 *  in turn; pair cards (emoji → emoji2) pop the result on highlight. */
type AnchorCard = { emoji: string; emoji2?: string; label: string };
function AnchorNameScene({ cards, badgeEmoji, badgeText, badgeColor }: {
  cards: AnchorCard[]; badgeEmoji: string; badgeText: string; badgeColor: string;
}) {
  const CYCLE = 8000;
  const SPAN = 14;
  // Badge appears just after the cards finish their wiggle (~45% in) and
  // stays for the rest of the cycle, previously it waited until 70%,
  // leaving the bottom half empty for 5+ seconds and reading as "off
  // centre / nothing there".
  const badgeAt = Math.min(cards.length * SPAN + 4, 48);
  return (
    <div className="h-full flex flex-col items-center justify-center gap-6 py-4" style={{ minHeight: 260 }}>
      <div className="flex items-center gap-4">
        {cards.map((c, i) => (
          <div
            key={i}
            className="flex flex-col items-center gap-1.5 rounded-2xl px-4 py-4 bg-white"
            style={{
              border: "1px solid #E2E8F0",
              animation: `ans-card ${CYCLE}ms linear infinite`,
              animationDelay: `${(i * SPAN * CYCLE) / 100}ms`,
            }}
          >
            <span className="flex items-center gap-1.5" aria-hidden>
              <span
                className="text-[30px]"
                style={{
                  display: "inline-block",
                  animation: `ans-wiggle ${CYCLE}ms ease-in-out infinite`,
                  animationDelay: `${(i * SPAN * CYCLE) / 100}ms`,
                }}
              >
                {c.emoji}
              </span>
              {c.emoji2 && (
                <>
                  <span className="text-[15px] font-extrabold" style={{ color: "#94A3B8" }}>→</span>
                  <span
                    className="text-[30px]"
                    style={{
                      display: "inline-block",
                      animation: `ans-result ${CYCLE}ms ease-in-out infinite`,
                      animationDelay: `${(i * SPAN * CYCLE) / 100}ms`,
                    }}
                  >
                    {c.emoji2}
                  </span>
                </>
              )}
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-center" style={{ color: "#64748B" }}>
              {c.label}
            </span>
          </div>
        ))}
      </div>
      <div
        className="flex items-center gap-3 rounded-full px-6 py-3"
        style={{
          background: badgeColor,
          color: "white",
          boxShadow: `0 10px 30px ${badgeColor}66`,
          animation: `ans-badge ${CYCLE}ms linear infinite`,
        }}
      >
        <span className="text-[24px]" aria-hidden>{badgeEmoji}</span>
        <span className="text-[18px] font-extrabold tracking-wide">{badgeText}</span>
      </div>
      <style>{`
        @keyframes ans-card {
          0%, 2% { box-shadow: 0 2px 8px rgba(15,23,42,0.06); transform: scale(1); }
          4%, ${SPAN - 4}% { box-shadow: 0 8px 24px ${badgeColor}4D; transform: scale(1.06); }
          ${SPAN}%, 100% { box-shadow: 0 2px 8px rgba(15,23,42,0.06); transform: scale(1); }
        }
        @keyframes ans-wiggle {
          0%, 3% { transform: rotate(0deg); }
          5%  { transform: rotate(-14deg); }
          8%  { transform: rotate(12deg); }
          11% { transform: rotate(-10deg); }
          14% { transform: rotate(8deg); }
          17%, 100% { transform: rotate(0deg); }
        }
        @keyframes ans-result {
          0%, 8%   { transform: scale(0.85); filter: grayscale(0.8) brightness(0.9); }
          12%, 20% { transform: scale(1.15); filter: none; }
          24%, 100%{ transform: scale(1); filter: none; }
        }
        @keyframes ans-badge {
          0%, ${badgeAt}% { opacity: 0; transform: scale(0.3); }
          ${badgeAt + 4}% { opacity: 1; transform: scale(1.12); }
          ${badgeAt + 7}%, 100% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

function SeqLifeScene() {
  return (
    <AnchorNameScene
      cards={[
        { emoji: "🧦", emoji2: "👟", label: "socks → shoes" },
        { emoji: "🥚", emoji2: "🍳", label: "crack → cook" },
        { emoji: "🪥", emoji2: "✨", label: "brush → shine" },
      ]}
      badgeEmoji="📋" badgeText="It's called SEQUENCING!" badgeColor="#3B82F6"
    />
  );
}
function DecideLifeScene() {
  return (
    <AnchorNameScene
      cards={[
        { emoji: "🌧️", emoji2: "☂️", label: "rain → umbrella" },
        { emoji: "🔴", emoji2: "✋", label: "red → stop" },
        { emoji: "🥶", emoji2: "🧥", label: "cold → jacket" },
      ]}
      badgeEmoji="🚦" badgeText="It's called a DECISION!" badgeColor={DECIDE_PINK}
    />
  );
}
function AiLifeScene() {
  return (
    <AnchorNameScene
      cards={[
        { emoji: "💭", label: "you imagine" },
        { emoji: "⌨️", label: "you type" },
        { emoji: "🤖", label: "AI draws" },
      ]}
      badgeEmoji="🤖" badgeText="AI is your TOOL!" badgeColor={AI_ORANGE}
    />
  );
}
function PartyTrioScene() {
  return (
    <AnchorNameScene
      cards={[
        { emoji: "📋", label: "order" },
        { emoji: "🔁", label: "repeat" },
        { emoji: "🚦", label: "decide" },
      ]}
      badgeEmoji="🎉" badgeText="You used ALL three!" badgeColor="#8B5CF6"
    />
  );
}
function ShipLifeScene() {
  return (
    <AnchorNameScene
      cards={[
        { emoji: "🛠️", label: "you built it" },
        { emoji: "🎨", label: "made it yours" },
        { emoji: "🏁", label: "finished it" },
      ]}
      badgeEmoji="🚀" badgeText="You SHIPPED it!" badgeColor="#EF4444"
    />
  );
}

function SeqYourTurnScene() {
  return <DragSnapScene blockEmoji="⬆️" blockLabel="Move up" blockColor={BLOCK_BLUE} blockDark={BLOCK_BLUE_DARK} />;
}
function DecideYourTurnScene() {
  return <DragSnapScene blockEmoji="🚦" blockLabel="if path clear → ⬆️" blockColor={DECIDE_PINK} blockDark={DECIDE_DARK} />;
}
function AiYourTurnScene() {
  return <DragSnapScene blockEmoji="🎨" blockLabel="paint the nose like…" blockColor={AI_ORANGE} blockDark={AI_DARK} />;
}
// Step 8's "your turn", unlike step 7 (drag ONE if-block), here the kid
// assembles a 🔁 repeat with TWO checks inside. Showing a single dragged
// block (the shared DecideYourTurnScene) contradicted the "two checks inside
// a repeat" caption, so this scene draws the actual target structure.
function SmartYourTurnScene() {
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="flex flex-col items-start gap-1.5" style={{ animation: "syt-pulse 2.4s ease-in-out infinite" }}>
        {/* green-flag hat */}
        <div
          className="flex items-center gap-2 rounded-xl px-4 py-2.5 w-[210px]"
          style={{ background: EVENT_AMBER, borderBottom: `4px solid ${EVENT_AMBER_DARK}`, color: "white" }}
        >
          <span className="text-[13px]" aria-hidden>🟢</span>
          <span className="text-[12px] font-extrabold tracking-wide">when ▶️ Play is clicked</span>
        </div>
        {/* repeat */}
        <div
          className="flex items-center gap-2 rounded-lg px-3 py-1.5 ml-1"
          style={{ background: LOOP_GREEN, borderBottom: `3px solid ${LOOP_GREEN_DARK}`, color: "white" }}
        >
          <span className="text-[13px]" aria-hidden>🔁</span>
          <span className="text-[11px] font-extrabold tracking-wide">repeat</span>
        </div>
        {/* two guarded checks, nested under the repeat */}
        <div className="flex flex-col gap-1.5 pl-6">
          <div
            className="flex items-center gap-2 rounded-lg px-3 py-1.5"
            style={{ background: DECIDE_PINK, borderBottom: `3px solid ${DECIDE_DARK}`, color: "white" }}
          >
            <span className="text-[12px]" aria-hidden>🚦</span>
            <span className="text-[10px] font-extrabold tracking-wide">if clear ➡️ → ➡️</span>
          </div>
          <div
            className="flex items-center gap-2 rounded-lg px-3 py-1.5"
            style={{ background: DECIDE_PINK, borderBottom: `3px solid ${DECIDE_DARK}`, color: "white" }}
          >
            <span className="text-[12px]" aria-hidden>🚦</span>
            <span className="text-[10px] font-extrabold tracking-wide">if clear ⬆️ → ⬆️</span>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes syt-pulse {
          0%, 100% { transform: scale(1); }
          50%      { transform: scale(1.04); }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  SLIDE 3, MIXING DIRECTIONS (recap)
 * ═══════════════════════════════════════════════════════════════════════ */

const GRID_CELL = 52;
const GRID_GAP = 6;
function MiniGrid({ children }: { children?: React.ReactNode }) {
  return (
    <div className="relative" style={{ width: GRID_CELL * 3 + GRID_GAP * 2, height: GRID_CELL * 3 + GRID_GAP * 2 }} aria-hidden>
      {Array.from({ length: 9 }).map((_, i) => (
        <div
          key={i}
          className="absolute rounded-lg"
          style={{
            width: GRID_CELL, height: GRID_CELL,
            left: (i % 3) * (GRID_CELL + GRID_GAP),
            top: Math.floor(i / 3) * (GRID_CELL + GRID_GAP),
            background: "rgba(255,255,255,0.85)",
            boxShadow: "inset 0 -2px 0 rgba(59,130,246,0.10), 0 1px 2px rgba(15,23,42,0.06)",
          }}
        />
      ))}
      {children}
    </div>
  );
}

function MixPathScene() {
  const CYCLE = 6000;
  const STEP = 1000;
  const START = 600;
  const blocks = [
    { emoji: "⬆️", label: "Move up" },
    { emoji: "⬆️", label: "Move up" },
    { emoji: "➡️", label: "Move right" },
    { emoji: "➡️", label: "Move right" },
  ];
  // Robot path on the 3x3 grid: (0,2)→(0,1)→(0,0)→(1,0)→(2,0)
  const path = [ [0,2], [0,1], [0,0], [1,0], [2,0] ];
  const pos = (c: number[]) =>
    `translate(${c[0] * (GRID_CELL + GRID_GAP) + GRID_CELL / 2}px, ${c[1] * (GRID_CELL + GRID_GAP) + GRID_CELL / 2}px) translate(-50%, -50%)`;
  const walkKf = path
    .map((c, k) => {
      const at = ((START + k * STEP) / CYCLE) * 100;
      const end = k === path.length - 1 ? 100 : ((START + (k + 1) * STEP) / CYCLE) * 100;
      return `${at.toFixed(2)}%, ${Math.max(end - 0.01, at).toFixed(2)}% { transform: ${pos(c)}; }`;
    })
    .join("\n");
  return (
    <div className="h-full flex items-center justify-center gap-12 py-4" style={{ minHeight: 260 }}>
      <div className="flex flex-col items-center gap-1.5">
        {blocks.map((b, i) => (
          <div
            key={i}
            className="flex items-center gap-2 rounded-lg px-3 py-1.5 w-[150px]"
            style={{
              background: BLOCK_BLUE, borderBottom: `3px solid ${BLOCK_BLUE_DARK}`, color: "white",
              animation: `mxp-fire ${CYCLE}ms linear infinite`,
              animationDelay: `${START + i * STEP}ms`,
            }}
          >
            <span className="text-[12px]" aria-hidden>{b.emoji}</span>
            <span className="text-[11px] font-extrabold tracking-wide">{b.label}</span>
          </div>
        ))}
      </div>
      <MiniGrid>
        <span className="absolute text-[20px]" style={{ right: 12, top: 10 }}>🐱</span>
        <span className="absolute text-[20px]" style={{ left: 0, top: 0, animation: `mxp-walk ${CYCLE}ms linear infinite` }}>🤖</span>
      </MiniGrid>
      <style>{`
        @keyframes mxp-fire {
          0%, ${((STEP * 0.5) / CYCLE * 100).toFixed(2)}% {
            transform: scale(1.06);
            box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(0,0,0,0.16);
            filter: brightness(1.1);
          }
          ${((STEP * 0.75) / CYCLE * 100).toFixed(2)}%, 100% {
            transform: scale(1); box-shadow: none; filter: brightness(0.85);
          }
        }
        @keyframes mxp-walk { ${walkKf} }
      `}</style>
    </div>
  );
}

function MixTraceScene() {
  const CYCLE = 5200;
  // Finger traces the same L-path the robot will walk: up the left edge,
  // across the top. Dashed line "draws" behind it, ✓ pops at the end.
  const c0 = GRID_CELL / 2;
  const c1 = GRID_CELL + GRID_GAP + GRID_CELL / 2;
  const c2 = 2 * (GRID_CELL + GRID_GAP) + GRID_CELL / 2;
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="relative">
        <MiniGrid>
          <span className="absolute text-[20px]" style={{ right: 12, top: 10 }}>🐱</span>
          <span className="absolute text-[20px]" style={{ left: 14, bottom: 10 }}>🤖</span>
          <svg className="absolute inset-0 pointer-events-none" width={GRID_CELL * 3 + GRID_GAP * 2} height={GRID_CELL * 3 + GRID_GAP * 2}>
            <polyline
              points={`${c0},${c2} ${c0},${c0} ${c2},${c0}`}
              fill="none" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray="8 8"
              style={{ animation: `mxt-draw ${CYCLE}ms linear infinite` }}
            />
          </svg>
          <span
            className="absolute text-[26px]"
            style={{ left: 0, top: 0, animation: `mxt-finger ${CYCLE}ms ease-in-out infinite`, display: "inline-block" }}
          >
            👆
          </span>
          <span
            className="absolute text-[26px]"
            style={{ right: -10, top: -12, animation: `mxt-check ${CYCLE}ms linear infinite`, opacity: 0 }}
          >
            ✅
          </span>
        </MiniGrid>
      </div>
      <style>{`
        @keyframes mxt-draw {
          0%, 8%   { stroke-dashoffset: 340; opacity: 0.4; }
          12%      { opacity: 1; }
          62%      { stroke-dashoffset: 0; opacity: 1; }
          88%      { stroke-dashoffset: 0; opacity: 1; }
          100%     { stroke-dashoffset: 0; opacity: 0.3; }
        }
        @keyframes mxt-finger {
          0%, 8%   { transform: translate(${c0 - 8}px, ${c2 - 6}px); opacity: 1; }
          36%      { transform: translate(${c0 - 8}px, ${c0 - 6}px); opacity: 1; }
          62%      { transform: translate(${c2 - 8}px, ${c0 - 6}px); opacity: 1; }
          72%, 100%{ transform: translate(${c2 - 8}px, ${c0 - 6}px); opacity: 0; }
        }
        @keyframes mxt-check {
          0%, 64%  { opacity: 0; transform: scale(0.4); }
          70%, 90% { opacity: 1; transform: scale(1.1); }
          100%     { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  SLIDE 4, PARK PAIN (count, sweat, tease)
 * ═══════════════════════════════════════════════════════════════════════ */

function CountFiveScene() {
  const CYCLE = 5600;
  const CELL = 36;
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="relative flex flex-col gap-1" aria-hidden>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="relative rounded-lg flex items-center justify-center"
            style={{
              width: CELL, height: CELL,
              background: "rgba(255,255,255,0.85)",
              boxShadow: "inset 0 -2px 0 rgba(59,130,246,0.10), 0 1px 2px rgba(15,23,42,0.06)",
            }}
          >
            {/* Step 4 was reframed from 'find Beep' to '🔧 engine on the
                tall shelf', top emoji follows the refactor so the
                animation matches the lesson title + caption. */}
            {i === 0 && <span className="text-[18px]">🔧</span>}
            {i === 5 && <span className="text-[18px]">🤖</span>}
            {i >= 0 && i < 5 && (
              <span
                className="absolute text-[17px] font-extrabold"
                style={{
                  right: -34,
                  color: "#1E3A8A",
                  animation: `cf-num ${CYCLE}ms linear infinite`,
                  animationDelay: `${(4 - i) * 700 + 600}ms`,
                  opacity: 0,
                }}
              >
                {5 - i}
              </span>
            )}
          </div>
        ))}
      </div>
      <style>{`
        @keyframes cf-num {
          0%   { opacity: 0; transform: scale(0.4); }
          6%   { opacity: 1; transform: scale(1.25); }
          10%, 78% { opacity: 1; transform: scale(1); }
          88%, 100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

function GiftTeaseScene() {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-3 py-4" style={{ minHeight: 260 }}>
      <div className="relative" aria-hidden>
        <span className="absolute inset-0 rounded-full" style={{
          background: "radial-gradient(circle, rgba(16,185,129,0.30) 0%, rgba(16,185,129,0) 70%)",
          transform: "scale(2.2)",
          animation: "gt-glow 2.4s ease-in-out infinite",
        }} />
        <span className="relative inline-block text-[64px]" style={{ animation: "gt-bounce 1.6s ease-in-out infinite" }}>🎁</span>
        <span className="absolute -top-5 -right-7 text-[26px] font-extrabold" style={{ color: "#10B981", animation: "gt-q 2.4s ease-in-out infinite" }}>?</span>
        <span className="absolute -top-2 -left-8 text-[18px] font-extrabold" style={{ color: "#94A3B8", animation: "gt-q 2.4s ease-in-out 0.7s infinite" }}>?</span>
      </div>
      <span className="text-[12px] font-extrabold uppercase tracking-[0.14em]" style={{ color: "#94A3B8" }}>
        A better way is coming…
      </span>
      <style>{`
        @keyframes gt-bounce {
          0%, 100% { transform: translateY(0) rotate(-3deg); }
          50%      { transform: translateY(-12px) rotate(3deg); }
        }
        @keyframes gt-glow {
          0%, 100% { opacity: 0.5; }
          50%      { opacity: 1; }
        }
        @keyframes gt-q {
          0%, 100% { opacity: 0.3; transform: translateY(0) scale(0.9); }
          50%      { opacity: 1; transform: translateY(-6px) scale(1.15); }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  SLIDE 6, SPARKY'S CAVE (mix tools, code diet)
 * ═══════════════════════════════════════════════════════════════════════ */

function MixBlocksScene() {
  const CYCLE = 5400;
  const STEP = 1100;
  const items = [
    { green: true,  emoji: "🔁", label: "repeat 2 → ⬆️" },
    { green: false, emoji: "➡️", label: "Move right" },
    { green: true,  emoji: "🔁", label: "repeat 2 → ⬆️" },
  ];
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="flex flex-col items-center gap-1.5">
        {items.map((b, i) => (
          <div
            key={i}
            className="flex items-center gap-2 rounded-lg px-3.5 py-2 w-[190px]"
            style={{
              background: b.green ? LOOP_GREEN : BLOCK_BLUE,
              borderBottom: `3px solid ${b.green ? LOOP_GREEN_DARK : BLOCK_BLUE_DARK}`,
              color: "white",
              animation: `mxb-fire ${CYCLE}ms linear infinite`,
              animationDelay: `${500 + i * STEP}ms`,
            }}
          >
            <span className="text-[13px]" aria-hidden>{b.emoji}</span>
            <span className="text-[12px] font-extrabold tracking-wide">{b.label}</span>
          </div>
        ))}
      </div>
      <style>{`
        @keyframes mxb-fire {
          0%, ${((STEP * 0.5) / CYCLE * 100).toFixed(2)}% {
            transform: scale(1.06);
            box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(0,0,0,0.16);
            filter: brightness(1.1);
          }
          ${((STEP * 0.8) / CYCLE * 100).toFixed(2)}%, 100% {
            transform: scale(1); box-shadow: none; filter: brightness(0.85);
          }
        }
      `}</style>
    </div>
  );
}

function CodeDietScene() {
  const CYCLE = 4800;
  return (
    <div className="h-full flex items-center justify-center gap-8 py-4" style={{ minHeight: 260 }}>
      <div className="flex flex-col items-center gap-2">
        <div className="flex flex-col gap-1" style={{ animation: `cdt-dim ${CYCLE}ms ease-in-out infinite` }} aria-hidden>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded" style={{ width: 92, height: 11, background: BLOCK_BLUE, opacity: 0.9 }} />
          ))}
        </div>
        <span className="text-[20px]" aria-hidden>😅</span>
        <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: "#94A3B8" }}>8 blocks</span>
      </div>
      <span className="text-[24px] font-extrabold" style={{ color: "#94A3B8" }} aria-hidden>=</span>
      <div className="flex flex-col items-center gap-2" style={{ animation: `cdt-win ${CYCLE}ms ease-in-out infinite` }}>
        <div className="flex flex-col gap-1" aria-hidden>
          <div className="rounded flex items-center justify-center text-[9px] font-extrabold text-white" style={{ width: 110, height: 24, background: LOOP_GREEN }}>🔁 repeat 2 ⬆️</div>
          <div className="rounded flex items-center justify-center text-[9px] font-extrabold text-white" style={{ width: 110, height: 24, background: LOOP_GREEN }}>🔁 repeat 2 ➡️</div>
          <div className="rounded flex items-center justify-center text-[9px] font-extrabold text-white" style={{ width: 110, height: 24, background: LOOP_GREEN }}>🔁 repeat 2 ⬆️</div>
          <div className="rounded flex items-center justify-center text-[9px] font-extrabold text-white" style={{ width: 110, height: 24, background: LOOP_GREEN }}>🔁 repeat 2 ➡️</div>
        </div>
        <span className="text-[20px]" aria-hidden>😎</span>
        <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: LOOP_GREEN_DARK }}>4 blocks!</span>
      </div>
      <style>{`
        @keyframes cdt-dim {
          0%, 35%  { opacity: 1; filter: none; }
          55%, 85% { opacity: 0.45; filter: grayscale(0.7); }
          100%     { opacity: 1; }
        }
        @keyframes cdt-win {
          0%, 35%  { transform: scale(1); }
          55%, 85% { transform: scale(1.08); filter: drop-shadow(0 8px 20px rgba(16,185,129,0.35)); }
          100%     { transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  SLIDE 7, DECISIONS (problem, check, if-then)
 * ═══════════════════════════════════════════════════════════════════════ */

function DecideProblemScene() {
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="relative rounded-2xl px-10 py-8 flex items-end gap-8" style={{ background: "#1E293B" }}>
        <div className="rounded-lg flex items-center justify-center" style={{ width: 52, height: 52, background: "rgba(255,255,255,0.08)" }} aria-hidden>
          <span className="text-[22px]" style={{ opacity: 0.25 }}>🪨</span>
        </div>
        <div className="relative flex flex-col items-center" aria-hidden>
          <span className="text-[26px] font-extrabold mb-1" style={{ color: "#F8FAFC", animation: "dp-q 1.6s ease-in-out infinite", display: "inline-block" }}>?</span>
          <span className="text-[34px]">🤖</span>
        </div>
        <div className="rounded-lg" style={{ width: 52, height: 52, background: "rgba(255,255,255,0.08)" }} aria-hidden />
        <span className="absolute left-6 bottom-3 text-[14px]" style={{ color: "#64748B" }} aria-hidden>⬅️</span>
        <span className="absolute right-6 bottom-3 text-[14px]" style={{ color: "#64748B" }} aria-hidden>➡️</span>
      </div>
      <style>{`
        @keyframes dp-q {
          0%, 100% { transform: translateY(0) scale(1); opacity: 0.7; }
          50%      { transform: translateY(-6px) scale(1.2); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

function DecideCheckScene() {
  const CYCLE = 6000;
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="relative rounded-2xl px-10 py-8 flex items-end gap-8" style={{ background: "#1E293B" }}>
        {/* Left cell, beam reveals a rock, ✗ */}
        <div className="relative rounded-lg flex items-center justify-center" style={{ width: 52, height: 52, background: "rgba(255,255,255,0.08)" }} aria-hidden>
          <span className="text-[22px]" style={{ animation: `dc-rock ${CYCLE}ms linear infinite`, opacity: 0.2 }}>🪨</span>
          <span className="absolute -top-3 -right-2 text-[18px]" style={{ animation: `dc-x ${CYCLE}ms linear infinite`, opacity: 0 }}>❌</span>
          <span className="absolute inset-0 rounded-lg" style={{ background: "rgba(253,224,71,0.25)", animation: `dc-beam-l ${CYCLE}ms linear infinite`, opacity: 0 }} />
        </div>
        <div className="flex flex-col items-center" aria-hidden>
          <span className="text-[20px] mb-1" style={{ animation: `dc-torch ${CYCLE}ms ease-in-out infinite`, display: "inline-block" }}>🔦</span>
          <span className="text-[34px]">🤖</span>
        </div>
        {/* Right cell, beam reveals clear, ✓ */}
        <div className="relative rounded-lg flex items-center justify-center" style={{ width: 52, height: 52, background: "rgba(255,255,255,0.08)" }} aria-hidden>
          <span className="absolute -top-3 -right-2 text-[18px]" style={{ animation: `dc-check ${CYCLE}ms linear infinite`, opacity: 0 }}>✅</span>
          <span className="absolute inset-0 rounded-lg" style={{ background: "rgba(253,224,71,0.25)", animation: `dc-beam-r ${CYCLE}ms linear infinite`, opacity: 0 }} />
        </div>
      </div>
      <style>{`
        @keyframes dc-torch {
          0%, 38%  { transform: rotate(-30deg); }
          50%, 88% { transform: rotate(30deg); }
          100%     { transform: rotate(-30deg); }
        }
        @keyframes dc-beam-l {
          5%, 35%  { opacity: 1; }
          0%, 45%, 100% { opacity: 0; }
        }
        @keyframes dc-rock {
          5%, 40%  { opacity: 1; transform: scale(1.05); }
          0%, 50%, 100% { opacity: 0.2; transform: scale(1); }
        }
        @keyframes dc-x {
          12%, 38% { opacity: 1; transform: scale(1.1); }
          0%, 46%, 100% { opacity: 0; transform: scale(0.5); }
        }
        @keyframes dc-beam-r {
          55%, 85% { opacity: 1; }
          0%, 48%, 95%, 100% { opacity: 0; }
        }
        @keyframes dc-check {
          62%, 90% { opacity: 1; transform: scale(1.1); }
          0%, 54%, 97%, 100% { opacity: 0; transform: scale(0.5); }
        }
      `}</style>
    </div>
  );
}

function DecideIfThenScene() {
  const CYCLE = 6400;
  // Phase A (8–44%): clear → block fires → robot hops up.
  // Phase B (52–92%): blocked → block dims → robot turns right instead.
  return (
    <div className="h-full flex flex-col items-center justify-center gap-4 py-4" style={{ minHeight: 260 }}>
      <div className="relative h-8" aria-hidden>
        <span
          className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider"
          style={{ background: "#DCFCE7", color: "#15803D", animation: `dit-clear ${CYCLE}ms linear infinite`, opacity: 0 }}
        >
          ✓ path clear!
        </span>
        <span
          className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider"
          style={{ background: "#FEE2E2", color: "#B91C1C", animation: `dit-blocked ${CYCLE}ms linear infinite`, opacity: 0 }}
        >
          ✗ blocked!
        </span>
      </div>
      <div
        className="flex items-center gap-2 rounded-xl px-4 py-2.5"
        style={{
          background: DECIDE_PINK,
          borderBottom: `4px solid ${DECIDE_DARK}`,
          color: "white",
          animation: `dit-block ${CYCLE}ms linear infinite`,
        }}
      >
        <span className="text-[14px]" aria-hidden>🚦</span>
        <span className="text-[12px] font-extrabold tracking-wide">if path clear → ⬆️ Move up</span>
      </div>
      <div className="relative h-12 w-24" aria-hidden>
        <span className="absolute left-1/2 -translate-x-1/2 bottom-0 text-[30px]" style={{ animation: `dit-robot ${CYCLE}ms ease-in-out infinite`, display: "inline-block" }}>🤖</span>
        <span className="absolute right-0 bottom-2 text-[16px]" style={{ animation: `dit-turn ${CYCLE}ms linear infinite`, opacity: 0 }}>➡️</span>
      </div>
      <style>{`
        @keyframes dit-clear {
          8%, 40%  { opacity: 1; transform: translateX(-50%) scale(1); }
          0%, 46%, 100% { opacity: 0; transform: translateX(-50%) scale(0.8); }
        }
        @keyframes dit-blocked {
          52%, 88% { opacity: 1; transform: translateX(-50%) scale(1); }
          0%, 46%, 94%, 100% { opacity: 0; transform: translateX(-50%) scale(0.8); }
        }
        @keyframes dit-block {
          10%, 16% { transform: scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 16px rgba(244,63,94,0.4); filter: brightness(1.1); }
          0%, 24%, 100% { transform: scale(1); box-shadow: none; filter: none; }
          54%, 86% { filter: brightness(0.7) saturate(0.6); }
        }
        @keyframes dit-robot {
          0%, 14%  { transform: translateX(-50%) translateY(0); }
          22%, 44% { transform: translateX(-50%) translateY(-14px); }
          50%      { transform: translateX(-50%) translateY(0); }
          58%      { transform: translateX(-50%) rotate(-8deg); }
          64%      { transform: translateX(-50%) rotate(8deg); }
          70%      { transform: translateX(-50%) rotate(0deg); }
          100%     { transform: translateX(-50%) translateY(0); }
        }
        @keyframes dit-turn {
          66%, 88% { opacity: 1; transform: translateX(6px); }
          0%, 60%, 94%, 100% { opacity: 0; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  SLIDE 8, SMART CODE (brain loop, auto robot)
 * ═══════════════════════════════════════════════════════════════════════ */

function BrainLoopScene() {
  const CYCLE = 4200;
  // Fixed card + container geometry so the brain can sit at the exact
  // centroid of the three node centers (no reliance on container %, which
  // mis-centers because the bottom cards extend past the midpoint).
  const W = 84, H = 70;          // card size
  const CW = 280, CH = 200;      // container size (fits all cards + brain)
  const nodes = [
    { emoji: "🔁", label: "loop",   left: (CW - W) / 2, top: 8   },
    { emoji: "👀", label: "look",   left: 14,           top: 112 },
    { emoji: "🚦", label: "decide", left: CW - W - 14,  top: 112 },
  ];
  // centroid of the three card centers
  const cx = nodes.reduce((s, n) => s + n.left + W / 2, 0) / nodes.length;
  const cy = nodes.reduce((s, n) => s + n.top + H / 2, 0) / nodes.length;
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="relative" style={{ width: CW, height: CH }}>
        <span className="absolute text-[34px]" style={{ left: cx, top: cy, transform: "translate(-50%, -50%)", animation: "bl-brain 2.1s ease-in-out infinite" }} aria-hidden>🧠</span>
        {nodes.map((n, i) => (
          <div
            key={i}
            className="absolute flex flex-col items-center justify-center gap-0.5 rounded-2xl bg-white"
            style={{
              left: n.left, top: n.top, width: W, height: H,
              border: "1px solid #E2E8F0",
              animation: `bl-node ${CYCLE}ms linear infinite`,
              animationDelay: `${(i * CYCLE) / 3}ms`,
            }}
          >
            <span className="text-[22px]" aria-hidden>{n.emoji}</span>
            <span className="text-[9px] font-extrabold uppercase tracking-wider" style={{ color: "#64748B" }}>{n.label}</span>
          </div>
        ))}
      </div>
      <style>{`
        @keyframes bl-node {
          0%, 4%   { transform: scale(1.1); box-shadow: 0 8px 24px rgba(139,92,246,0.35); border-color: #8B5CF6; }
          28%, 100%{ transform: scale(1);   box-shadow: 0 2px 8px rgba(15,23,42,0.06); }
        }
        @keyframes bl-brain {
          0%, 100% { transform: translate(-50%, -50%) scale(1); }
          50%      { transform: translate(-50%, -50%) scale(1.15); }
        }
      `}</style>
    </div>
  );
}

function AutoRoboScene() {
  // The REAL smart-code program (the same blocks the kid builds on this level)
  // next to a robot taking DISCRETE cardinal steps, right when the path is
  // clear, UP when right is blocked by a boulder. Every walk keyframe shares
  // one axis with its neighbour, so a move is never diagonal: it's always a
  // single clean hop, with a hold between, then the next decision.
  const CYCLE = 7200;
  const C = 40, G = 6;
  const x = (i: number) => i * (C + G);     // column 0,1,2
  const yr = (r: number) => r * (C + G);    // row 0 = top, row 1 = bottom
  const cells: [number, number][] = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]];
  return (
    <div className="h-full flex items-center justify-center gap-6 py-4" style={{ minHeight: 260 }}>
      {/* Left: the actual smart-code blocks (loop with two guarded checks) */}
      <div className="flex flex-col items-start gap-1.5">
        <div
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5"
          style={{ background: LOOP_GREEN, borderBottom: `3px solid ${LOOP_GREEN_DARK}`, color: "white" }}
        >
          <span className="text-[13px]" aria-hidden>🔁</span>
          <span className="text-[11px] font-extrabold tracking-wide">repeat</span>
        </div>
        <div className="flex flex-col gap-1.5 pl-4">
          <div
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5"
            style={{ background: DECIDE_PINK, borderBottom: `3px solid ${DECIDE_DARK}`, color: "white", animation: `arn-right ${CYCLE}ms linear infinite` }}
          >
            <span className="text-[12px]" aria-hidden>🚦</span>
            <span className="text-[10px] font-extrabold tracking-wide">if clear ➡️ → ➡️</span>
          </div>
          <div
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5"
            style={{ background: DECIDE_PINK, borderBottom: `3px solid ${DECIDE_DARK}`, color: "white", animation: `arn-up ${CYCLE}ms linear infinite` }}
          >
            <span className="text-[12px]" aria-hidden>🚦</span>
            <span className="text-[10px] font-extrabold tracking-wide">if clear ⬆️ → ⬆️</span>
          </div>
        </div>
      </div>
      {/* Right: a tiny grid Robo walks one cardinal hop at a time */}
      <div className="relative" style={{ width: 3 * C + 2 * G, height: 2 * C + G }}>
        {cells.map(([cx, cy], i) => (
          <div key={i} className="absolute rounded-lg" style={{
            left: x(cx), top: yr(cy), width: C, height: C,
            background: "rgba(255,255,255,0.85)",
            boxShadow: "inset 0 -2px 0 rgba(101,163,13,0.12), 0 1px 2px rgba(15,23,42,0.06)",
          }} aria-hidden />
        ))}
        <span className="absolute text-[18px]" style={{ left: x(2) + 10, top: yr(1) + 9 }} aria-hidden>🪨</span>
        <span className="absolute text-[17px]" style={{ left: x(2) + 11, top: yr(0) + 10 }} aria-hidden>🦄</span>
        <span className="absolute text-[13px] font-extrabold" style={{ left: x(2) + 4, top: yr(1) - 12, color: "#B91C1C", animation: `arn-blocked ${CYCLE}ms linear infinite`, opacity: 0 }} aria-hidden>✗</span>
        <span className="absolute text-[19px]" style={{ left: 0, top: 0, animation: `arn-walk ${CYCLE}ms linear infinite` }} aria-hidden>🤖</span>
        <span className="absolute text-[15px]" style={{ left: x(2) + 2, top: yr(0) - 4, animation: `arn-spark ${CYCLE}ms linear infinite`, opacity: 0 }} aria-hidden>✨</span>
      </div>
      <style>{`
        @keyframes arn-walk {
          0%, 14%   { transform: translate(${x(0) + 10}px, ${yr(1) + 10}px); }
          22%, 32%  { transform: translate(${x(1) + 10}px, ${yr(1) + 10}px); }
          40%, 50%  { transform: translate(${x(1) + 10}px, ${yr(0) + 10}px); }
          58%, 100% { transform: translate(${x(2) + 10}px, ${yr(0) + 10}px); }
        }
        @keyframes arn-right {
          0%, 12%   { transform: scale(1); box-shadow: none; filter: brightness(0.88); }
          15%, 21%  { transform: scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(244,63,94,0.4); filter: brightness(1.12); }
          26%, 49%  { transform: scale(1); box-shadow: none; filter: brightness(0.88); }
          52%, 58%  { transform: scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(244,63,94,0.4); filter: brightness(1.12); }
          63%, 100% { transform: scale(1); box-shadow: none; filter: brightness(0.88); }
        }
        @keyframes arn-up {
          0%, 30%   { transform: scale(1); box-shadow: none; filter: brightness(0.88); }
          33%, 39%  { transform: scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(244,63,94,0.4); filter: brightness(1.12); }
          43%, 100% { transform: scale(1); box-shadow: none; filter: brightness(0.88); }
        }
        @keyframes arn-blocked {
          0%, 23%   { opacity: 0; transform: scale(0.6); }
          26%, 31%  { opacity: 1; transform: scale(1); }
          34%, 100% { opacity: 0; transform: scale(0.6); }
        }
        @keyframes arn-spark {
          0%, 60%   { opacity: 0; transform: scale(0.4); }
          66%, 82%  { opacity: 1; transform: scale(1.2); }
          100%      { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  EXTRA SCAFFOLDING for the harder steps (3 & 6), concrete grid walks that
 *  show the ACTUAL level move (go around the tree; loop up then across),
 *  plus a "your turn" bridge, so these steps match the 4-beat rhythm of the
 *  steps that already land well. All hops are discrete + cardinal.
 * ═══════════════════════════════════════════════════════════════════════ */

// Shared: turn a path of [col,row] cells into a discrete cardinal walk
// keyframe string on the 3×3 MiniGrid (one clean hop per step, hold between).
function gridWalkKf(path: number[][], cycle: number, step: number, start: number): string {
  const pos = (c: number[]) =>
    `translate(${c[0] * (GRID_CELL + GRID_GAP) + GRID_CELL / 2}px, ${c[1] * (GRID_CELL + GRID_GAP) + GRID_CELL / 2}px) translate(-50%, -50%)`;
  return path
    .map((c, k) => {
      const at = ((start + k * step) / cycle) * 100;
      const end = k === path.length - 1 ? 100 : ((start + (k + 1) * step) / cycle) * 100;
      return `${at.toFixed(2)}%, ${Math.max(end - 0.01, at).toFixed(2)}% { transform: ${pos(c)}; }`;
    })
    .join("\n");
}
const cellMid = (i: number) => i * (GRID_CELL + GRID_GAP) + GRID_CELL / 2;

function DodgeTreeScene() {
  // Step 3: a 🌳 blocks the way, Robo hops UP, RIGHT, RIGHT, DOWN around it
  // to Whiskers. Never diagonal; the detour is the whole point.
  const CYCLE = 6400, STEP = 950, START = 700;
  const walk = gridWalkKf([[0, 2], [0, 1], [1, 1], [2, 1], [2, 2]], CYCLE, STEP, START);
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <MiniGrid>
        <span className="absolute text-[28px]" style={{ left: cellMid(1), top: cellMid(2), transform: "translate(-50%,-50%)" }} aria-hidden>🌳</span>
        <span className="absolute text-[22px]" style={{ left: cellMid(2), top: cellMid(2), transform: "translate(-50%,-50%)" }} aria-hidden>🐱</span>
        <span className="absolute text-[22px]" style={{ left: 0, top: 0, animation: `dtr-walk ${CYCLE}ms linear infinite` }} aria-hidden>🤖</span>
      </MiniGrid>
      <style>{`@keyframes dtr-walk { ${walk} }`}</style>
    </div>
  );
}

function LoopClimbScene() {
  // Step 6: one loop carries Robo UP the wall (repeat ⬆️), a second loop
  // carries him ACROSS (repeat ➡️) to Sparky, the cave's loop+turn idea,
  // with each loop block lighting up as its run runs.
  const CYCLE = 6800, STEP = 900, START = 800;
  const walk = gridWalkKf([[0, 2], [0, 1], [0, 0], [1, 0], [2, 0]], CYCLE, STEP, START);
  const pct = (m: number) => ((START + m * STEP) / CYCLE) * 100;
  const a0 = pct(0), b0 = pct(2), a1 = pct(2), b1 = pct(4);
  const fire = "scale(1.06); box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 6px 14px rgba(16,185,129,0.4); filter: brightness(1.12)";
  const rest = "scale(1); box-shadow: none; filter: brightness(0.9)";
  const loopBlock = (anim: string, label: string) => (
    <div className="flex items-center gap-2 rounded-lg px-3 py-1.5" style={{ background: LOOP_GREEN, borderBottom: `3px solid ${LOOP_GREEN_DARK}`, color: "white", animation: `${anim} ${CYCLE}ms linear infinite` }}>
      <span className="text-[12px]" aria-hidden>🔁</span>
      <span className="text-[11px] font-extrabold tracking-wide">{label}</span>
    </div>
  );
  return (
    <div className="h-full flex items-center justify-center gap-8 py-4" style={{ minHeight: 260 }}>
      <div className="flex flex-col items-center gap-2">
        {loopBlock("lpc-b0", "repeat 2 ⬆️")}
        {loopBlock("lpc-b1", "repeat 2 ➡️")}
      </div>
      <MiniGrid>
        <span className="absolute text-[22px]" style={{ left: cellMid(2), top: cellMid(0), transform: "translate(-50%,-50%)" }} aria-hidden>🐉</span>
        <span className="absolute text-[22px]" style={{ left: 0, top: 0, animation: `lpc-walk ${CYCLE}ms linear infinite` }} aria-hidden>🤖</span>
      </MiniGrid>
      <style>{`
        @keyframes lpc-walk { ${walk} }
        @keyframes lpc-b0 {
          0%, ${(a0 - 2).toFixed(1)}% { transform: ${rest}; }
          ${a0.toFixed(1)}%, ${(b0 - 2).toFixed(1)}% { transform: ${fire}; }
          ${b0.toFixed(1)}%, 100% { transform: ${rest}; }
        }
        @keyframes lpc-b1 {
          0%, ${(a1 - 2).toFixed(1)}% { transform: ${rest}; }
          ${a1.toFixed(1)}%, ${(b1 - 2).toFixed(1)}% { transform: ${fire}; }
          ${b1.toFixed(1)}%, 100% { transform: ${rest}; }
        }
      `}</style>
    </div>
  );
}

function MixYourTurnScene() {
  return <DragSnapScene blockEmoji="➡️" blockLabel="Move right" blockColor={BLOCK_BLUE} blockDark={BLOCK_BLUE_DARK} />;
}

// Step 6's cave is solved with repeat 2 (not step 5's repeat 4), so its
// "your turn" block shows the right count.
function CaveYourTurnScene() {
  return <DragSnapScene blockEmoji="🔁" blockLabel="repeat 2 times" blockColor={LOOP_GREEN} blockDark={LOOP_GREEN_DARK} />;
}

/* ═════════════════════════════════════════════════════════════════════════
 *  SLIDE 9, AI AS TOOL (magic prompt, clearer words)
 * ═══════════════════════════════════════════════════════════════════════ */

function AiMagicScene() {
  const CYCLE = 5600;
  return (
    <div className="h-full flex items-center justify-center gap-8 py-4" style={{ minHeight: 260 }}>
      <div className="rounded-xl bg-white px-4 py-3" style={{ border: "1px solid #E2E8F0", boxShadow: "0 4px 14px rgba(15,23,42,0.08)" }}>
        <div className="text-[9px] font-extrabold uppercase tracking-wider mb-1" style={{ color: "#94A3B8" }}>
          paint the nose like…
        </div>
        <div className="flex items-center font-mono text-[16px] font-bold" style={{ color: "#1E293B" }}>
          <span className="overflow-hidden whitespace-nowrap" style={{ animation: `aim-type ${CYCLE}ms steps(7, end) infinite` }}>a tiger</span>
          <span className="inline-block w-[2px] h-[18px] ml-0.5" style={{ background: "#1E293B", animation: "aim-caret 0.8s step-end infinite" }} />
        </div>
      </div>
      <span className="text-[22px] font-extrabold" style={{ color: "#94A3B8" }} aria-hidden>→</span>
      <div className="relative flex flex-col items-center" aria-hidden>
        <span className="absolute -top-4 -left-5 text-[20px]" style={{ animation: `aim-spark ${CYCLE}ms linear infinite`, opacity: 0 }}>✨</span>
        <span className="absolute -top-2 -right-6 text-[16px]" style={{ animation: `aim-spark ${CYCLE}ms linear 300ms infinite`, opacity: 0 }}>✨</span>
        <div style={{
          width: 0, height: 0,
          borderLeft: "34px solid transparent", borderRight: "34px solid transparent",
          borderBottom: "58px solid #E2E8F0",
        }} />
        <span className="absolute top-5 text-[30px]" style={{ animation: `aim-tiger ${CYCLE}ms linear infinite`, opacity: 0 }}>🐯</span>
      </div>
      <style>{`
        @keyframes aim-type {
          0%, 8%   { max-width: 0; }
          40%, 100%{ max-width: 90px; }
        }
        @keyframes aim-caret { 50% { opacity: 0; } }
        @keyframes aim-spark {
          0%, 44%  { opacity: 0; transform: scale(0.3) rotate(0deg); }
          52%, 64% { opacity: 1; transform: scale(1.2) rotate(20deg); }
          74%, 100%{ opacity: 0; }
        }
        @keyframes aim-tiger {
          0%, 50%  { opacity: 0; transform: scale(0.3); }
          58%      { opacity: 1; transform: scale(1.25); }
          64%, 92% { opacity: 1; transform: scale(1); }
          100%     { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

function AiClearScene() {
  const CYCLE = 6400;
  return (
    <div className="h-full flex flex-col items-center justify-center gap-4 py-4" style={{ minHeight: 260 }}>
      <div className="flex items-center gap-4" style={{ animation: `aic-a ${CYCLE}ms linear infinite` }}>
        <span className="rounded-full px-3.5 py-1.5 font-mono text-[12px] font-bold bg-white" style={{ border: "1px solid #E2E8F0", color: "#475569" }}>"cat"</span>
        <span className="text-[15px] font-extrabold" style={{ color: "#94A3B8" }} aria-hidden>→</span>
        <span className="text-[26px]" aria-hidden>🐱</span>
        <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: "#94A3B8" }}>ok</span>
      </div>
      <div className="flex items-center gap-4 rounded-2xl px-4 py-2.5" style={{ animation: `aic-b ${CYCLE}ms linear infinite` }}>
        <span className="rounded-full px-3.5 py-1.5 font-mono text-[12px] font-bold bg-white" style={{ border: "1px solid #E2E8F0", color: "#1E293B" }}>"a flying rainbow cat"</span>
        <span className="text-[15px] font-extrabold" style={{ color: "#94A3B8" }} aria-hidden>→</span>
        <span className="text-[28px] tracking-tight" aria-hidden>🐱🌈✨</span>
        <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: AI_DARK }}>WOW!</span>
      </div>
      <style>{`
        @keyframes aic-a {
          0%, 8%   { opacity: 0.3; }
          12%, 40% { opacity: 1; }
          50%, 100%{ opacity: 0.45; }
        }
        @keyframes aic-b {
          0%, 44%  { opacity: 0.35; transform: scale(1); box-shadow: none; }
          54%, 90% { opacity: 1; transform: scale(1.06); box-shadow: 0 10px 28px rgba(249,115,22,0.25); }
          100%     { opacity: 0.9; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  SLIDE 10, LAUNCH (timing, loop motion)
 * ═══════════════════════════════════════════════════════════════════════ */

function DodgeTimingScene() {
  const CYCLE = 6400;
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="relative rounded-2xl" style={{ width: 320, height: 150, background: "#1E1B4B", overflow: "hidden" }}>
        <span className="absolute text-[10px]" style={{ left: "18%", top: "22%", color: "white", opacity: 0.5 }} aria-hidden>✦</span>
        <span className="absolute text-[8px]"  style={{ left: "64%", top: "12%", color: "white", opacity: 0.4 }} aria-hidden>✦</span>
        <span className="absolute text-[9px]"  style={{ left: "82%", top: "58%", color: "white", opacity: 0.5 }} aria-hidden>✦</span>
        <span className="absolute text-[22px]" style={{ left: 148, top: 0, animation: `dgt-ast ${CYCLE}ms ease-in-out infinite` }} aria-hidden>☄️</span>
        <span className="absolute text-[22px]" style={{ left: 14, bottom: 14, animation: `dgt-rocket ${CYCLE}ms ease-in-out infinite`, display: "inline-block" }} aria-hidden>🚀</span>
        <span className="absolute text-[22px]" style={{ right: 12, bottom: 12 }} aria-hidden>🏠</span>
        <span className="absolute text-[16px]" style={{ right: 8, bottom: 36, animation: `dgt-spark ${CYCLE}ms linear infinite`, opacity: 0 }} aria-hidden>✨</span>
      </div>
      <style>{`
        @keyframes dgt-ast {
          0%       { transform: translateY(8px); }
          25%      { transform: translateY(104px); }
          50%      { transform: translateY(8px); }
          75%      { transform: translateY(104px); }
          100%     { transform: translateY(8px); }
        }
        @keyframes dgt-rocket {
          0%, 42%  { transform: translateX(0) rotate(45deg); }
          50%, 58% { transform: translateX(125px) rotate(45deg); }
          66%, 90% { transform: translateX(252px) rotate(45deg); }
          100%     { transform: translateX(252px) rotate(45deg); opacity: 0; }
        }
        @keyframes dgt-spark {
          0%, 66%  { opacity: 0; transform: scale(0.3); }
          72%, 88% { opacity: 1; transform: scale(1.2); }
          100%     { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

function LoopMotionScene() {
  const CYCLE = 6000;
  const N = 4;
  const pulseStart = 25, pulseEnd = 85;
  const span = (pulseEnd - pulseStart) / N;
  const pulses = Array.from({ length: N }, (_, k) => {
    const at = pulseStart + k * span;
    return `
      ${at.toFixed(2)}% { transform: scale(1.08); box-shadow: 0 0 0 4px rgba(255,255,255,0.95), 0 8px 20px rgba(16,185,129,0.45); }
      ${(at + span * 0.5).toFixed(2)}% { transform: scale(1); box-shadow: 0 4px 10px rgba(16,185,129,0.25); }
    `;
  }).join("\n");
  const strideKf = Array.from({ length: N + 1 }, (_, k) => {
    const pct = k === 0 ? 0 : pulseStart + (k - 1) * span + 2;
    const next = k === N ? 100 : pulseStart + k * span + 2;
    return `${pct.toFixed(2)}%, ${Math.max(next - 0.01, pct).toFixed(2)}% { transform: translateX(${k * 52}px); }`;
  }).join("\n");
  return (
    <div className="h-full flex flex-col items-center justify-center gap-6 py-4" style={{ minHeight: 260 }}>
      <div
        className="flex items-center gap-2 rounded-xl px-4 py-2.5"
        style={{
          background: LOOP_GREEN, borderBottom: `4px solid ${LOOP_GREEN_DARK}`, color: "white",
          animation: `lpm-pulse ${CYCLE}ms linear infinite`,
        }}
      >
        <span className="text-[14px]" aria-hidden>🔁</span>
        <span className="text-[12px] font-extrabold tracking-wide">repeat 4 times → ➡️</span>
      </div>
      <div className="relative" style={{ width: 5 * 52, height: 44 }} aria-hidden>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="absolute rounded-lg" style={{
            left: i * 52, top: 0, width: 44, height: 44,
            background: "rgba(255,255,255,0.85)",
            boxShadow: "inset 0 -2px 0 rgba(59,130,246,0.10), 0 1px 2px rgba(15,23,42,0.06)",
          }} />
        ))}
        <span className="absolute text-[18px]" style={{ right: -30, top: 10 }}>🪐</span>
        <span className="absolute text-[20px]" style={{ left: 10, top: 8, animation: `lpm-stride ${CYCLE}ms linear infinite`, display: "inline-block" }}>🚀</span>
      </div>
      <style>{`
        @keyframes lpm-pulse { ${pulses} 0%, 100% { transform: scale(1); } }
        @keyframes lpm-stride { ${strideKf} }
      `}</style>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 *  SLIDES 11 & 12, PARTY + WRAP
 * ═══════════════════════════════════════════════════════════════════════ */

function PartyCrewScene() {
  const crew = ["🤖", "🐱", "🐶", "🐉", "🦄"];
  return (
    <div className="h-full flex flex-col items-center justify-center gap-6 py-4" style={{ minHeight: 260 }}>
      <div className="flex items-end gap-3" aria-hidden>
        {crew.map((c, i) => (
          <span key={i} className="text-[36px]" style={{ display: "inline-block", animation: `pc-bounce 1.2s ease-in-out ${i * 0.12}s infinite` }}>
            {c}
          </span>
        ))}
      </div>
      <div
        className="flex items-center gap-3 rounded-full px-6 py-3"
        style={{
          background: "linear-gradient(135deg, #FF2D87, #FFC700)",
          color: "#11111b",
          boxShadow: "0 10px 30px rgba(255,45,135,0.4)",
          animation: "pc-badge 4s linear infinite",
        }}
      >
        <span className="text-[24px]" aria-hidden>🧑‍💻</span>
        <span className="text-[18px] font-extrabold tracking-wide">You're a CODER!</span>
      </div>
      <span className="absolute text-[18px]" style={{ left: "22%", top: "18%", animation: "pc-confetti 2.6s ease-in infinite" }} aria-hidden>🎉</span>
      <span className="absolute text-[15px]" style={{ left: "72%", top: "14%", animation: "pc-confetti 2.6s ease-in 0.9s infinite" }} aria-hidden>🎊</span>
      <span className="absolute text-[14px]" style={{ left: "48%", top: "10%", animation: "pc-confetti 2.6s ease-in 1.7s infinite" }} aria-hidden>✨</span>
      <style>{`
        @keyframes pc-bounce {
          0%, 100% { transform: translateY(0); }
          45%      { transform: translateY(-14px); }
        }
        @keyframes pc-badge {
          0%, 40%  { opacity: 0; transform: scale(0.4); }
          48%      { opacity: 1; transform: scale(1.1); }
          54%, 100%{ opacity: 1; transform: scale(1); }
        }
        @keyframes pc-confetti {
          0%   { opacity: 0; transform: translateY(-10px) rotate(0deg); }
          20%  { opacity: 1; }
          100% { opacity: 0; transform: translateY(60px) rotate(160deg); }
        }
      `}</style>
    </div>
  );
}

function JourneyMapScene() {
  const CYCLE = 7000;
  const stops = ["⚡", "📋", "🔁", "🚦", "🎨", "🚀"];
  return (
    <div className="h-full flex items-center justify-center py-4" style={{ minHeight: 260 }}>
      <div className="relative flex items-center gap-0">
        {stops.map((s, i) => (
          <div key={i} className="flex items-center">
            <div
              className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-[20px]"
              style={{
                border: "2px solid #E2E8F0",
                animation: `jm-node ${CYCLE}ms linear infinite`,
                animationDelay: `${i * (CYCLE * 0.12)}ms`,
              }}
              aria-hidden
            >
              {s}
            </div>
            {i < stops.length - 1 && (
              <div className="h-[3px] w-7 rounded-full" style={{
                background: "#E2E8F0",
                animation: `jm-link ${CYCLE}ms linear infinite`,
                animationDelay: `${i * (CYCLE * 0.12) + CYCLE * 0.06}ms`,
              }} aria-hidden />
            )}
          </div>
        ))}
        <span className="ml-3 text-[28px]" style={{ animation: `jm-home ${CYCLE}ms linear infinite`, display: "inline-block" }} aria-hidden>🏠</span>
      </div>
      <style>{`
        @keyframes jm-node {
          0%   { transform: scale(1); border-color: #E2E8F0; box-shadow: none; }
          4%   { transform: scale(1.18); border-color: #8B5CF6; box-shadow: 0 8px 22px rgba(139,92,246,0.35); }
          10%, 100% { transform: scale(1); border-color: #C4B5FD; box-shadow: 0 2px 8px rgba(15,23,42,0.06); }
        }
        @keyframes jm-link {
          0%   { background: #E2E8F0; }
          4%, 100% { background: #C4B5FD; }
        }
        @keyframes jm-home {
          0%, 76%  { transform: scale(1); filter: grayscale(0.6); }
          82%, 94% { transform: scale(1.25); filter: none; }
          100%     { transform: scale(1.1); filter: none; }
        }
      `}</style>
    </div>
  );
}

/** Practice uses local answers only; it cannot rewrite assessment history or award XP. */
export function ConceptBeatsPlayer(props:Parameters<typeof ConceptBeatsCore>[0]) {
  const [practice,setPractice]=useState(false);
  useEffect(()=>setPractice(false),[props.taskId]);
  // Try again belongs to the strict-order lessons (Teach the Machine). Every other lesson
  // keeps the player exactly as before: no replay, and reused across steps (no remount).
  if(!props.requireAllAnswers) return <ConceptBeatsCore {...props}/>;
  const checkpoint=props.beats.length>0&&props.beats.every(b=>!!b.options?.length);
  const completed=checkpoint&&props.beats.every((_,i)=>{const a=readSavedQuizAnswer(quizKey(props.projectId,props.taskId,i));return a&&(a.correct||a.revealed);});
  return <ConceptBeatsCore key={`${props.taskId}-${practice?'practice':'saved'}`} {...props} practice={practice} onReplay={completed&&!practice?()=>setPractice(true):undefined}/>;
}
