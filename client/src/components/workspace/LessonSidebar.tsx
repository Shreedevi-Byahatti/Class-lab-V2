import { useEffect, useState } from "react";
import { useStore } from "@/store";
import { stickerStyle, StickerSlot } from "@/lib/profile";
import { isK2AgeBand } from "@/lib/gradeMode";
import { TheoryPopup } from "./TheoryPopup";

export type LessonTaskCta = {
  /** Which platform action this step wants the student to take next */
  action:
    | "image"
    | "video"
    | "design"
    | "code"
    | "upload"
    | "whiteboard"
    | "open-editor"   // focus an existing code tab (id = the tab id)
    | "open-file"     // runtime:"web" — focus the file tab named by cta.openFile
    | "next"          // just advance to the next task
    | "visit-portfolio" // mark project complete + navigate to /portfolio
    | "download-app"  // runtime:"web" — download the assembled app, then ship
    | "quiz"          // open the QuizModal with task.quiz
    | "watch-video"   // open a project-level video in the LabConcepts tab
    | "applab"        // open the App Lab pseudo-tab (Blockly-based projects)
    | "character-sheet" // open the Character Sheet capture modal (persists per-project)
    | "ghost-map"      // Module 7: open the printable Ghost Map (GhostMapModal)
    | "external";     // open an external link
  /** Button label shown to the student */
  label: string;
  /** Optional one-liner under the button explaining what it does */
  hint?: string;
  /** For action="external" */
  url?: string;
  /** For action="watch-video", public URL of the MP4 (e.g. /project-videos/x.mp4) */
  videoUrl?: string;
  /** For action="watch-video", optional poster image */
  videoPoster?: string;
  /** For action="image", force the generated file's name (e.g. "hero.png") so
   *  downstream code steps can open it by a stable filename. */
  saveAs?: string;
  /** For action="image", a prompt template whose {hero_name}/{detail}/… are
   *  filled from the Character Sheet and seeded into the generate wizard. */
  promptTemplate?: string;
  /** For action="image": filename of an existing asset to pre-select as the
   *  image-to-image remix source (e.g. "hero.png" → the strip stays YOUR hero). */
  sourceAsset?: string;
  /** For action="image": the rail's "check the AI's work" card; presence makes
   *  completion the learner's decision (lib/artReview.ts). */
  artCheck?: { title?: string; grid?: "2x2"; checks: string[] };
  /** For action="character-sheet", the fields to capture (persisted per-project
   *  and reused into AI prompts + starter code). */
  fields?: { key: string; label: string; placeholder?: string; maxLength?: number; choices?: string[]; default?: string }[];
  /** For action="character-sheet", override the capture modal's header copy
   *  (else it defaults to the comic hero flow's "Character Sheet / Who is your hero?"). */
  title?: string;
  kicker?: string;
  /** For action="open-file" (runtime:"web"), the file tab to focus (e.g. "style.css"). */
  openFile?: string;
};

export type LessonTaskQuiz = {
  /** Headline shown in the quiz modal */
  title?: string;
  /** Ordered list of MCQs, student must answer them all to clear the quiz */
  questions: {
    q: string;
    options: string[];
    /** 0-based index into options */
    correctIndex: number;
    /** Shown after the student answers, works for both right and wrong */
    explain: string;
  }[];
  /** XP bonus when completed; defaults to 15 */
  bonusXp?: number;
};

export type LessonTaskTheory = {
  /** Short headline, e.g. "Why one big image is cheaper than four small ones" */
  title: string;
  /** Plain-text body, paragraphs separated by \n\n. Supports basic ** bold ** */
  body: string;
  /** Optional resource links shown at the bottom */
  references?: { label: string; url: string }[];
  /** Optional video that can be played from inside this theory view, when
   *  present, a "▶ Watch …" button appears above the body. */
  videoUrl?: string;
  videoLabel?: string;
  /** Optional id of a colorful hero illustration (ConceptGraphic) shown at
   *  the top of the LabConcepts reading column, e.g. "events", "loops". */
  graphic?: string;
  /** K-2 "picture story" mode: when present, LabConcepts renders the
   *  tap-to-advance beat player INSTEAD of the prose body. Each beat is an
   *  animated scene + a one-line caption (≤ 12 words), narrated via TTS.
   *  Beats follow Concrete → Representational → Abstract: replay what the
   *  kid just did, show the trick, anchor it in real life + name it last. */
  beats?: LessonTheoryBeat[];
  /** LEARNING-PAGE format (elder-kid scrollable coding doc). When set (with
   *  `body`, no `beats`), LabConcepts renders ONE scrollable page: prose +
   *  fenced code blocks + an inline animated `scene` + a gated end-of-page
   *  `check`. The forward / "Build it" button stays locked until `check` is
   *  answered. Mutually exclusive with `beats` (enforced by the Zod schema). */
  scene?: string;
  check?: {
    question: string;
    /** A real code snippet to read before answering (World Cup-style
     *  "read the code, then reason"), shown above the answer card. */
    code?: { lang: "html" | "css" | "javascript"; source: string };
    options: { label: string; correct?: boolean; feedback?: string; misconception?: string }[];
    figure?:
      | { kind: "pizza"; n: number; shaded?: number; eaten?: number }
      | { kind: "pizzaChoices"; items: { label: string; n?: number; uneven?: boolean }[] }
      | { kind: "comparePizzas"; a: { n: number; shaded?: number; label?: string }; b: { n: number; shaded?: number; label?: string } }
      | { kind: "numberLine"; ticks: number; marks: { n: number; m: number; label?: string; tone?: "a" | "b" }[] }
      | { kind: "tenFrame"; frame: number; a: number; b?: number; extra?: number; extraFilled?: number; extraColor?: "gold" | "blue" }
      | { kind: "bondCherry"; whole: number; a: number; b: number }
      | { kind: "bondStaircase"; whole: number; filled?: number }
      | { kind: "bondScene"; whole: number; a: number; b: number; frame?: number; customer?: "bella" | "remy" | "finn" | "poppy" | "kip" | "olive" | "tiny" }
      | { kind: "handBond"; whole: number; a: number; b: number }
      | { kind: "placeValue"; hundreds: number; tens: number; ones: number }
      | { kind: "placeChart"; hundreds?: number; tens?: number; ones?: number; worth?: boolean }
      | { kind: "learnBoard"; variant: "objective" | "recap"; board?: "candy" | "tower" };
  };
};

export type LessonTheoryBeat = {
  concept?: string;
  /** Native-size controls for opt-in activity beats; never scale down text. */
  activityLayout?: true;
  /** Move this beat's caption band to the top of the art (low-subject art). */
  captionPlacement?: "bottom" | "top";
  /** "contain": the complete story image, letterboxed on imageBg (G6-8 framing). */
  imageFit?: "contain" | "cover";
  imageBg?: string;
  /** Scene id registered in ConceptBeats.tsx, e.g. "loops-stack". Omitted on
   *  question beats (the MCQ panel replaces the scene). */
  scene?: string;
  /** Facilitation note for the teacher: what to say / watch for on this beat.
   *  RENDERED, teacher-only: ProjectWorkspacePage collects every beat's
   *  teacherNote for the current step into the 💡 Tips tab (beside Notes and
   *  Console), one numbered line per slide, gated on focusTeacherAllowed.
   *  This is the surface for facilitation prose — the slide caption stays
   *  short because students read it too, and on a stepFocus lesson `say` is
   *  never rendered at all (voice is a no-op; showNarration is codeLab-only),
   *  so anything a teacher must SAY belongs here, not in `say`. */
  teacherNote?: string;
  /** Full-bleed story image (public path), when set, the beat renders the
   *  image (object-cover) with the caption overlaid, like the onboarding
   *  storyboard. Lets a step open with image slides the teacher narrates. */
  image?: string;
  /** A text-forward definition / explainer slide (no visual scene) for ideas
   *  that need spelling out in detail, not just a one-line caption. Optionally
   *  carries CODED teaching visuals so the "learn" moment SHOWS the idea, not
   *  just states it: a `model` (area pizza + number line), a stepped worked
   *  `example` ("I do"), and a `counter` non-example (marked ✗). */
  explainer?: {
    diagram?: string;    term?: string;
    text: string;
    image?: string;
    /** "stack" = the paid Learn slide (title → dominant visual → short text). */
    layout?: "wide" | "stack";
    /** A teacher-held reveal on a stack slide (schema.ts). */
    reveal?: { label?: string; text?: string; diagram?: string; image?: string; replacesText?: true };
    points?: string[];
    model?: { n: number; m?: number; word?: string };
    /** A 0—1 number line: the fraction as a point (up to two marks, e.g. 1/4 vs 1/8). */
    numberLine?: { ticks: number; marks: { n: number; m: number; label?: string; tone?: "a" | "b" }[] };
    example?: { title?: string; steps: { n: number; shaded?: number; label: string }[] };
    counter?: { label: string; n?: number };
  };
  /** One short caption line. Supports **bold** for the single signal word.
   *  On a question beat this is the question itself. Optional on explainer/
   *  image beats, which own their own text. */
  caption?: string;
  /** What the narrator says (defaults to the caption stripped of markup). */
  say?: string;
  /** When present, this beat is an inline MCQ knowledge-check: the kid taps an
   *  option, sees its feedback, and can only advance after the correct one. */
  options?: { label: string; correct?: boolean; feedback?: string }[];
  /** COMMITMENT beat: a locked-in prediction that is never marked. No option
   *  carries `correct`, nothing goes green or red, and Next unlocks on the pick.
   *  See schema.ts for why this exists. */
  commit?: boolean;
  /** The opening beat of a checkpoint: its introduction card, and the switch
   *  into the purple assessment view (schema.ts). */
  assessmentIntro?: true;
  /** Optional coded diagram shown ABOVE a question's options so a word problem is
   *  concrete: two pizzas to compare, a number line, or one pizza. */
  figure?:
    | { kind: "pizza"; n: number; shaded?: number; eaten?: number }
      | { kind: "pizzaChoices"; items: { label: string; n?: number; uneven?: boolean }[] }
    | { kind: "comparePizzas"; a: { n: number; shaded?: number; label?: string }; b: { n: number; shaded?: number; label?: string } }
    | { kind: "numberLine"; ticks: number; marks: { n: number; m: number; label?: string; tone?: "a" | "b" }[] }
    | { kind: "tenFrame"; frame: number; a: number; b?: number; extra?: number; extraFilled?: number; extraColor?: "gold" | "blue" }
    | { kind: "bondCherry"; whole: number; a: number; b: number }
    | { kind: "bondStaircase"; whole: number; filled?: number }
    | { kind: "bondScene"; whole: number; a: number; b: number; frame?: number; customer?: "bella" | "remy" | "finn" | "poppy" | "kip" | "olive" | "tiny" }
    | { kind: "handBond"; whole: number; a: number; b: number }
    | { kind: "placeValue"; hundreds: number; tens: number; ones: number }
    | { kind: "placeChart"; hundreds?: number; tens?: number; ones?: number; worth?: boolean }
    | { kind: "learnBoard"; variant: "objective" | "recap"; board?: "candy" | "tower" }
    /* Probability kit (G7) — schema.ts is the contract these mirror. */
    | { kind: "coinRow"; results: boolean[] }
    | { kind: "probLine"; value?: number; valueLabel?: string; claim?: number; band?: [number, number]; trail?: number[]; marks?: { at: number; label: string; tone?: "good" | "bad" }[]; words?: boolean }
    | { kind: "countBag"; balls: { color: "red" | "blue" | "green" | "yellow"; n: number }[]; caption?: string }
    | { kind: "dataTable"; cols: string[]; rows: string[][]; caption?: string; highlight?: number }
    | { kind: "probObject"; object: "cap" | "sealedBox" | "twoClaims" | "coinAndDie" | "spinner8"; label?: string }
    | { kind: "commitRecall"; fromTask: string; fromBeat: number; prefix?: string }
    /* Linear kit (G8) — schema.ts is the contract this mirrors. */
    | { kind: "linearGraph"; window: { x0: number; x1: number; y0: number; y1: number }; equalAxis?: boolean; xLabel?: string; yLabel?: string; lines: { m: number; b: number; tone?: "plan" | "alt" | "fall" | "ghost"; label?: string; labelAt?: "start" | "end"; dash?: boolean }[]; triangles?: { line: number; x1: number; x2: number }[]; points?: { x: number; y: number; label?: string }[] };
  /** REAL Blockly code figure on a question beat: a workspace serialization
   *  (same shape as solutionBlocks; may hold several top-level stacks, loose
   *  blocks rendered loose) shown via the BlockBeat renderer — e.g. the L9
   *  whistle-hat vs loose-block trace item. */
  blocks?: unknown;
  /** A real code snippet to READ with a question (learning-page checks):
   *  rendered centered above the question, like `blocks` is for Blockly. */
  code?: { lang: "html" | "css" | "javascript"; source: string };
  /** When present, this beat is a hands-on micro-interaction (e.g. "tiny-step":
   *  tap a command, watch Tiny obey). Advancing is gated until it's done. */
  interaction?: string;
  /** A themed "Nonna's Recipe Card" concept slide (pizza content-design theme):
   *  a coded exact fraction diagram + the triple + recipe-step bullets. */
  recipe?: {
    secretNo?: number;
    title: string;
    text?: string;
    points?: string[];
    word?: string;
    symbol?: string;
    diagram?:
      | { kind: "pizza"; n: number; shaded?: number; eaten?: number }
      | { kind: "bar"; n: number; m: number }
      | { kind: "compare"; a: { n: number; m?: number }; b: { n: number; m?: number } };
  };
};

export type LessonTask = {
  id: string;
  title: string;
  /** A mid-lesson rank the child earns (schema.ts `milestone`): a real place to stop. */
  milestone?: {
    over: string; title: string; sub: string;
    learned: { concept: string; color: string }[]; next: { task: string; concept?: string }[];
    continueLabel?: string;
  };
  whatYoullLearn?: string;
  instructions?: string;
  estimatedMinutes: number;
  hints?: string[];
  /** Facilitator-only: the step's intended solution in plain words — the
   *  teacher key AppLabPanel shows next to Play (never for /play students). */
  intendedSolution?: string;
  /** Facilitator-only: the FULL intended solution as Blockly workspace JSON —
   *  rendered as real read-only blocks in the 🗝️ teacher-key popover. */
  solutionBlocks?: object;
  /** Facilitator-only: the task-level teacher "cheat note" (why this step, what
   *  to watch for) rendered UNDER the solution in the 🗝️ popover. A step with
   *  only a note (no solution) still gets the key. Never shown to students. */
  teacherNote?: string;
  starterCode?: string;
  language?: "python" | "javascript" | "html" | "css" | "p5js";
  validator?: string;
  /** Shown instead of the generic line when a stdout_regex rule fails. See schema.ts. */
  failHint?: string;
  /** Primary call-to-action shown in the NOW panel */
  cta?: LessonTaskCta;
  /** Optional theory popover, "📚 Learn the concept" button */
  theory?: LessonTaskTheory;
  /** Optional MCQ quiz, paired with a CTA action: "quiz" to open it */
  quiz?: LessonTaskQuiz;
  /** Concept IDs unlocked when this task is marked complete. Resolved against
   *  client/src/data/concepts/registry.json. Order doesn't matter; duplicates
   *  across tasks/projects are de-duped in the store. */
  conceptIds?: string[];
  /** Stage configuration for the active stage type. Shape is opaque to the
   *  platform, each stage component knows how to read it (MazeStage reads
   *  gridSize/startPos/targetPos/obstacles; SpriteStage ignores this). */
  stageConfig?: Record<string, unknown>;
  /** Optional pre-loaded BlockLab program (a Blockly workspace-save JSON) that
   *  loads when the child ARRIVES at this task and hasn't solved it yet, e.g.
   *  a BROKEN plan for a debugging step to fix. No-op for tasks without it. */
  starterBlocks?: object;
  /** runtime:"web" (WebBlockLab) or a python lesson (PyBlockLab) — present ⇒ this step edits with the Blockly block
   *  canvas (WebBlockLab) instead of the code editor. `toolbox` names the web
   *  palette. Generated HTML/CSS/JS is written into the same codeBuffers, so
   *  grading/preview/download are unchanged. */
  blockCanvas?: { toolbox: string };
  /** Typed step seeded from the child's own block-generated program (see schema). */
  seedFromTask?: string[];
  /** What success looks like. On a Python-blocks step it is also the story
   *  persona's reaction on the machine card when the step passes. */
  success?: string;
  /** Python-blocks: what this step's homework sheet asks for (schema.ts). */
  pySheet?: { goal?: "name" | "row1" | "table" | "range" | "list" };
  /** Optional per-task override for which Stage component to mount. When
   *  unset, the lesson-level `stage` is used. Lets a single project mix
   *  stage flavors step-by-step (e.g. Robo uses "maze" for path-walking
   *  steps and "workshop" for build steps). */
  stageType?: "sprite" | "maze" | "workshop" | "teach" | "sink" | "pizza" | "candy" | "tower" | "bridge" | "coord" | "probability" | "linear" | "shootout" | "archery" | "trainer" | "doodle" | "world";
  /** Optional per-task palette override (a named toolbox). Falls back to the
   *  project-level `toolbox`. Lets a mixed lesson swap palettes per step. */
  toolbox?: string;
  /** Rescue-arc projects (Robo's Big Day Out): id of a Crew friend that
   *  this task rescues on completion. The friend gets added to
   *  appLabProjects[projectId].rescuedFriends and the level-complete
   *  splash shows their banner + speaks their voice line. */
  rescuesFriend?: string;
  /** Concept id (from data/concepts/registry.json) that this task is
   *  the FIRST to introduce. Tasks that reinforce a concept already
   *  taught earlier in the project shouldn't set this, only the
   *  introducing task. SproutSidebar renders a "🆕 NEW" badge inline
   *  in the step block so the kid sees what they're about to learn. */
  introducesConcept?: string;
  /** Content revision (schema.ts Task.revision, lib/taskRevision.ts). */
  revision?: string;
  /** Teach steps only: a hands-on micro-activity in the RIGHT-rail stage
   *  (e.g. "tiny-step"), while the center teaches. */
  interaction?: string;
  /** Celebrate/finale steps only: override the finale card's headline + body
   *  so it reflects THIS lesson's story. When unset, the card keeps its
   *  default copy — so existing lessons render unchanged. */
  finaleTitle?: string;
  finaleBody?: string;
  /** Celebrate/finale card: override the eyebrow kicker + the big emoji
   *  (defaults: "🚀 Mission Complete" + 🪐). */
  finaleKicker?: string;
  finaleEmoji?: string;
};

/** A collectible friend on a rescue-arc project, declared at the lesson
 *  level (LessonProject.crew) and referenced by task.rescuesFriend. */
export type LessonCrewMember = {
  id: string;
  name: string;
  emoji: string;
  tagline?: string;
  voiceLine?: string;
};

export type LessonOutcomes = {
  /** What the student can DO after finishing, actionable verbs.
   *  e.g. "Crop and stitch images with Python (PIL)" */
  skills: string[];
  /** What the student UNDERSTANDS, conceptual takeaways.
   *  e.g. "Why one multi-panel image is cheaper than four single ones" */
  concepts: string[];
  /** Concrete tech / tools used, name-droppable on a college app.
   *  e.g. "Python", "Pillow (PIL)", "fal.ai Nano Banana 2" */
  tools: string[];
};

export type LessonProject = {
  id: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  tasks: LessonTask[];
  suggestedTools?: { tool: string; label: string; promptTemplate?: string; saveAs?: string }[];
  /** Bundled fallback input files fed to the code runtime when a matching real
   *  asset (e.g. an AI-generated image) isn't present, so a text-coding lesson
   *  runs offline / without live AI. A real same-named asset takes precedence. */
  seedAssets?: { filename: string; url: string }[];
  /** THE LEDGER — files an earlier lesson's program wrote, staged into this
   *  lesson's filesystem so the child's own code can open last week's work.
   *  See the same field in data/projects/schema.ts for why it exists. */
  carryFiles?: { from: string; file: string }[];
  /** See the same field in data/projects/schema.ts. */
  quickCheck?: "advisory" | "gate";
  /** Curated learning outcomes, used by ProjectIntroOverlay and (later)
   *  by parent-facing portfolio summaries. Authored, not inferred. */
  outcomes?: LessonOutcomes;
  /** Grade band string e.g. "9-12", "1-3". Drives age-appropriate UI
   *  affordances: ageBand starting with "1" or "2" enables the 🔊 Read
   *  aloud button next to every task's instructions (pre-/emerging readers
   *  in K-2 can have Concy speak the text). */
  ageBand?: string;
  /** Which Stage component to mount inside BlockLab. "sprite" (default) =
   *  pet + answer buttons (Magic Pet style). "maze" = grid + robot (Robot
   *  Home style). New stages register in client/src/lib/blockly/
   *  stages. Tasks can override per-step via `task.stageType`. */
  stage?: "sprite" | "maze" | "workshop" | "teach" | "pizza" | "candy" | "tower" | "bridge" | "coord" | "probability" | "linear" | "shootout" | "archery" | "trainer" | "doodle" | "world";
  /** Lesson-declared Blockly palette (data-driven). Names a toolbox registered
   *  in toolbox.ts (TOOLBOXES_BY_NAME), e.g. "robot-home" (Start + 4 Move
   *  blocks) for a maze lesson. Omit to fall back to the legacy per-id mapping. */
  toolbox?: string;
  /** Right-rail layout for this project. "stepList" (default) shows the
   *  full task list with the active task expanded, good for older grades
   *  who can navigate a checklist. "stepFocus" shows ONE step at a time
   *  with prev/next arrows and the stage embedded in the same column ,
   *  good for K-2 projects (Robot Home). Drives whether
   *  ProjectWorkspacePage mounts LessonSidebar or SproutSidebar. "shell"
   *  is the next-gen layout: a stable shell (boards-in-one-container with
   *  crossfade · BlockLab+stage doing-zone · activity-navigator rail) that
   *  reuses the same real panels, gated so "stepFocus" projects (Robo) are
   *  untouched. Mounts WorkspaceShell. "codeLab" is the grade 7-8 text-coding
   *  layout: an editor-only center + a right-rail accordion (This Step / Steps
   *  / Console / Files / Concy). Mounts CodeLabSidebar. */
  sidebarMode?: "stepList" | "stepFocus" | "shell" | "codeLab";
  /** Show each beat's `say` (read-aloud script) ON the beat (subtitle under the
   *  caption / supporting line under a figure). Default OFF; forced ON for
   *  codeLab. Opt-in for a stepFocus lesson so a projected teacher + class SEE
   *  the words, not just one caption line. */
  showNarration?: boolean;
  /** Young-learner FOCUS layout (opt-in, one project at a time). For a stepFocus
   *  lesson: the right rail becomes a pure step-list tracker (no decorative
   *  ambient stage, no expand/collapse toggle — the list is the only state), so
   *  the child's whole attention is the center (slides + canvas). On tablets it
   *  further collapses to a thin status strip. Unset = today's rail behavior for
   *  every other stepFocus lesson (Robo, Tiny L1–L9, Pizza) — untouched. */
  focusMode?: boolean;
  railCollapsible?: boolean;
  railStartsCollapsed?: boolean;
  /** verified teachers see each step's brief on the rail (schema.ts railTeacherBrief) */
  railTeacherBrief?: boolean;
  /** right-answer and all-done celebrations (schema.ts celebrations) */
  celebrations?: boolean;
  /** railTeacherBrief lessons: one line a teacher needs before class (materials, the same device) */
  teacherBeforeClass?: string;
  /** The lesson's mentor: each slide's `say` is shown in the slide band as
   *  their speech bubble (voice is off platform-wide, so it is read). */
  mentor?: { name: string; image: string };
  /** Students cannot move past a board they have not finished (lib/stepGate.ts). */
  strictOrder?: boolean;
  /** Module 8 batch 8.1: a developer-only simulation preview (nothing counts). */
  preview?: "simulation";
  slideLayout?: "filled";
  /** Code runtime for codeLab projects. "python" (Pyodide, default/comic) or
   *  "web" (student's HTML/CSS/JS assembled into the sandboxed phone-frame live
   *  preview). Omit = "python". */
  runtime?: "python" | "web";
  /** runtime:"web" only — the project-level files edited as tabs (index.html /
   *  style.css / script.js). `starter` seeds the buffer with {placeholder}s
   *  filled from the Character Sheet pick. */
  files?: { name: string; language: "html" | "css" | "javascript"; starter?: string }[];
  /** Authoring surface (additive + gated). "tap" = Level-1 tap-to-connect
   *  tray for pre-readers (no drag flyout, pan disabled). Omit = drag Blockly. */
  authoring?: "tap";
  /** Immersive beats: LabConcepts board fills the panel with title + caption +
   *  navigation overlaid (opt-in; unset = classic card layout). */
  immersiveBeats?: boolean;
  /** codeLab (Python) layout opt-in: pin the run OUTPUT (ConsolePanel) in the
   *  CodeLabSidebar rail instead of the bottom drawer, for scrollable
   *  learning-page code lessons (comic-code). Unset = classic bottom drawer. */
  outputInRail?: boolean;
  /** Python-blocks machine card: its name + the persona who reacts (schema.ts). */
  pyMachine?: { title: string; persona?: string; answers?: string[] };
  /** Collectible cast for rescue-arc projects. SproutSidebar renders a
   *  Crew strip showing each slot (silhouette when not yet rescued, full
   *  emoji + name when collected). Tasks reference these via
   *  task.rescuesFriend. */
  crew?: LessonCrewMember[];
};

export function LessonSidebar({
  project,
  open,
  onToggle,
  onSelectTask,
  onCtaAction,
  onTheoryOpen,
}: {
  project: LessonProject;
  open: boolean;
  onToggle: () => void;
  onSelectTask: (taskId: string) => void;
  /** Fired when the student clicks the task's primary CTA. Parent decides
   *  what to do (open a tool modal, focus an editor tab, mark complete, etc.). */
  onCtaAction?: (action: LessonTaskCta["action"], task: LessonTask) => void;
  /** Fired when the secondary "📚 Learn the concept" button is clicked.
   *  If provided, the parent (workspace) handles surfacing the theory ,
   *  e.g. routing to the LabConcepts tab. If not, the sidebar falls back
   *  to opening TheoryPopup as a modal in-place. */
  onTheoryOpen?: (task: LessonTask) => void;
}) {
  const ps = useStore((s) => s.projects[project.id]);
  const currentTaskId = ps?.currentTaskId;
  const completed = new Set(ps?.completedTaskIds ?? []);
  const markTaskComplete = useStore((s) => s.markTaskComplete);
  const unmarkTaskComplete = useStore((s) => s.unmarkTaskComplete);
  const stopTimer = useStore((s) => s.stopTimer);
  const unlockConcepts = useStore((s) => s.unlockConcepts);
  // K-2 mode strips time pressure, swaps the dense `0/7` counter for a star
  // row, hides per-row timers, and surfaces a giant "I did it! 🎉" button in
  // the active task's detail panel. Same data, friendlier surfacing.
  const k2 = isK2AgeBand(project.ageBand);

  // Tick every second for live timers. K-2 mode HIDES per-row timers, so the
  // tick is pure waste there, and because the maze stage renders inside this
  // sidebar, a 1s re-render mid-run interrupts Robo's step/breathe animations
  // and reads as lag. Only run the timer where a timer is actually shown.
  const [, force] = useState(0);
  useEffect(() => {
    if (k2) return;
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [k2]);

  const totalElapsedMs = computeTotalElapsed(ps?.taskTimings ?? {});
  const totalBudgetMin = project.estimatedMinutes;
  const totalPct = totalElapsedMs / (totalBudgetMin * 60_000);
  const totalColor = totalPct >= 1 ? "var(--ctp-red)" : totalPct >= 0.5 ? "var(--ctp-yellow)" : "var(--ctp-green)";

  if (!open) {
    return (
      <button
        className="w-9 flex flex-col items-center justify-start pt-3 transition-colors"
        style={{
          backgroundColor: "var(--ctp-mantle)",
          color: "var(--ctp-subtext0)",
          borderLeft: "1px solid var(--ctp-crust)",
        }}
        onClick={onToggle}
        title="Open lesson"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <polyline points="15 18 9 12 15 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    );
  }

  return (
    <aside
      className="w-72 shrink-0 flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        borderLeft: "1px solid var(--ctp-crust)",
      }}
    >
      {/* Top: project header (like a Discord server header) */}
      <div
        className="h-12 px-4 flex items-center justify-between gap-2 shadow-sm"
        style={{
          borderBottom: "1px solid var(--ctp-crust)",
          boxShadow: "0 1px 0 rgba(0,0,0,0.2)",
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
            {project.title}
          </div>
          {!k2 && (
            <div className="text-[10px] font-mono" style={{ color: totalColor }}>
              ⏱ {formatMs(totalElapsedMs)} / {totalBudgetMin}:00
            </div>
          )}
        </div>
        <button
          onClick={onToggle}
          className="w-6 h-6 rounded flex items-center justify-center transition-colors"
          style={{ color: "var(--ctp-subtext0)" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "var(--ctp-text)"; e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; e.currentTarget.style.backgroundColor = "transparent"; }}
          title="Collapse"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      {/* Task list */}
      <div className="flex-1 min-h-0 overflow-y-auto py-2">
        <div className="px-2 pt-1 pb-2 flex items-center">
          <span className="text-[11px] uppercase tracking-wide font-bold" style={{ color: "var(--ctp-subtext0)" }}>
            {k2 ? "Steps" : "Tasks"}
          </span>
          {k2 ? (
            <StarRow done={completed.size} total={project.tasks.length} className="ml-auto" />
          ) : (
            <span className="ml-auto text-[10px] font-mono" style={{ color: "var(--ctp-overlay0)" }}>
              {completed.size}/{project.tasks.length}
            </span>
          )}
        </div>
        <div className="px-2 space-y-px">
          {project.tasks.map((t) => {
            const isDone = completed.has(t.id);
            const isCurrent = t.id === currentTaskId;
            const timing = ps?.taskTimings[t.id];
            return (
              <div key={t.id}>
                <TaskRow
                  task={t}
                  isDone={isDone}
                  isCurrent={isCurrent}
                  timing={timing}
                  k2={k2}
                  onClick={() => onSelectTask(t.id)}
                  onMarkDone={isDone ? undefined : () => {
                    stopTimer(project.id, t.id);
                    markTaskComplete(project.id, t.id);
                    unlockConcepts(t.conceptIds ?? [], project.id, t.id);
                  }}
                  onUnmark={isDone ? () => unmarkTaskComplete(project.id, t.id) : undefined}
                />
                {/* Accordion: detail panel expands inline under the active task */}
                {isCurrent && (
                  <TaskDetail
                    task={t}
                    projectId={project.id}
                    ageBand={project.ageBand}
                    k2={k2}
                    isDone={isDone}
                    onMarkDone={() => {
                      stopTimer(project.id, t.id);
                      markTaskComplete(project.id, t.id);
                      unlockConcepts(t.conceptIds ?? [], project.id, t.id);
                    }}
                    onCtaAction={onCtaAction}
                    onTheoryOpen={onTheoryOpen}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

/**
 * Inline accordion body for the active task. Mirrors the visual treatment
 * of the old "NOW" pinned panel (crust background, generous spacing) but
 * sits underneath the row instead of in a separate pane.
 */
function TaskDetail({
  task,
  projectId,
  ageBand,
  k2,
  isDone,
  onMarkDone,
  onCtaAction,
  onTheoryOpen,
}: {
  task: LessonTask;
  projectId: string;
  ageBand?: string;
  /** K-2 mode: hide the "what you'll learn" eyebrow, swap "Hints" labels,
   *  add a giant "I did it!" button at the bottom. */
  k2: boolean;
  isDone: boolean;
  onMarkDone: () => void;
  onCtaAction?: (action: LessonTaskCta["action"], task: LessonTask) => void;
  onTheoryOpen?: (task: LessonTask) => void;
}) {
  // 🔊 Read aloud, only surfaces in K-2 lessons. Grade 1 kids can't
  // reliably read; Concy speaking the instruction is the difference between
  // an inaccessible and an independent experience.
  const showReadAloud = k2 && !!task.instructions;
  return (
    <div
      className="px-3 py-3 mx-1 mt-2 mb-2 space-y-2 rounded-md animate-fade-in"
      style={{ backgroundColor: "var(--ctp-crust)" }}
    >
      {/* "What you'll learn" eyebrow is meta-info, useful for older students
       *  and parents, noise for a 6-year-old. Hide in K-2. */}
      {task.whatYoullLearn && !k2 && (
        <div className="flex items-start gap-1.5 text-[11px]" style={{ color: "var(--ctp-overlay2)" }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
          </svg>
          <span>{task.whatYoullLearn}</span>
        </div>
      )}
      {task.instructions && (
        <div className="space-y-1.5">
          <p
            className={`leading-relaxed ${k2 ? "text-[14px]" : "text-[12px]"}`}
            style={{ color: "var(--ctp-subtext1)" }}
          >
            {task.instructions}
          </p>
          {/* [voice-ui] 🔊 Read aloud, hidden while voice is globally
              disabled. To restore: un-comment + restore voice.ts. */}
          {/*
          {showReadAloud && (
            <ReadAloudButton text={`${task.title}. ${task.instructions}`} />
          )}
          */}
        </div>
      )}
      {(task.cta || task.theory) && (
        <TaskActions task={task} k2={k2} onCtaAction={onCtaAction} projectId={projectId} onTheoryOpen={onTheoryOpen} />
      )}
      {task.hints && task.hints.length > 0 && (
        <Hints hints={task.hints} k2={k2} />
      )}
      {k2 && !isDone && (() => {
        // Same gate as SproutSidebar: theory-only tasks (no stageType) stay
        // freely clickable; tasks that have a stage must actually emit a
        // 'win' before the kid can mark themselves done.
        const requiresWin = !!task.stageType && task.stageType !== "teach";
        const winReached = (useStore.getState().projects[projectId]?.wonTaskIds ?? []).includes(task.id);
        const enabled = !requiresWin || winReached;
        return (
          <button
            type="button"
            onClick={() => enabled && onMarkDone()}
            disabled={!enabled}
            title={enabled
              ? undefined
              : "Run your program and reach the goal first."}
            aria-disabled={!enabled}
            className="w-full mt-1 inline-flex items-center justify-center gap-2 px-3 py-3 rounded-full text-[15px] font-extrabold press-bounce transition-transform"
            style={enabled
              ? {
                  background: "linear-gradient(135deg, var(--ctp-green), var(--snap-yellow))",
                  color: "#11111b",
                  boxShadow: "0 8px 22px rgba(166,227,161,0.45)",
                }
              : {
                  background: "var(--ctp-surface0)",
                  color: "var(--ctp-subtext0)",
                  boxShadow: "none",
                  cursor: "not-allowed",
                }}
            aria-label={enabled ? "I did it" : "Run your program first"}
          >
            <span aria-hidden>{enabled ? "✅" : "🔒"}</span>
            <span>{enabled ? "I did it! 🎉" : "Run your program first"}</span>
          </button>
        );
      })()}
    </div>
  );
}

/**
 * Small inline button that speaks the given text via browser SpeechSynthesis.
 * Mounted only for K-2 lessons by TaskDetail. Stateful, turns into a "Stop"
 * button while speech is in-flight so kids can cancel by tapping again.
 */
function ReadAloudButton({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);
  // Lazy import the voice helper so this still tree-shakes for non-K-2 lessons.
  return (
    <button
      type="button"
      onClick={async () => {
        const { speak, cancel } = await import("@/lib/voice");
        if (speaking) {
          cancel();
          setSpeaking(false);
          return;
        }
        setSpeaking(true);
        try {
          await speak(text);
        } finally {
          setSpeaking(false);
        }
      }}
      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] font-bold transition-colors press-bounce"
      style={{
        background: speaking ? "var(--ctp-red)" : "var(--ctp-mauve)",
        color: "var(--ctp-crust)",
      }}
      title={speaking ? "Stop reading" : "Read aloud"}
      aria-label={speaking ? "Stop reading" : "Read this aloud"}
    >
      <span aria-hidden>{speaking ? "⏹" : "🔊"}</span>
      <span>{speaking ? "Stop" : "Read aloud"}</span>
    </button>
  );
}

/**
 * Renders the primary CTA button + optional "📚 Learn the concept" pill below
 * the instructions. The CTA action is routed up to ProjectWorkspacePage via
 * onCtaAction, which knows how to open the right modal / focus the editor.
 */
function TaskActions({
  task,
  k2,
  onCtaAction,
  projectId,
  onTheoryOpen,
}: {
  task: LessonTask;
  /** K-2 mode drops redundant chrome: "Learn the concept" (Concy narrates
   *  the theory anyway) + the applab CTA (the kid is already in BlockLab). */
  k2: boolean;
  onCtaAction?: (action: LessonTaskCta["action"], task: LessonTask) => void;
  projectId: string;
  onTheoryOpen?: (task: LessonTask) => void;
}) {
  const [theoryOpen, setTheoryOpen] = useState(false);

  function fireCta() {
    if (!task.cta) return;
    if (task.cta.action === "external" && task.cta.url) {
      window.open(task.cta.url, "_blank", "noopener,noreferrer");
      return;
    }
    onCtaAction?.(task.cta.action, task);
  }

  // K-2 gates: skip the theory pill entirely (auto-narration covers it),
  // and skip the primary CTA when its action is "applab" (Sprout-tier
  // students land on BlockLab automatically, the button does nothing).
  const showTheoryPill = !k2 && !!task.theory;
  const showCta = !!task.cta && !(k2 && task.cta.action === "applab");

  return (
    <div className="mt-2 space-y-2">
      {showTheoryPill && (
        <button
          onClick={() => {
            if (onTheoryOpen) onTheoryOpen(task);
            else setTheoryOpen(true);
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors"
          style={{
            color: "var(--ctp-mauve)",
            border: "1px solid var(--ctp-surface0)",
            background: "rgba(203,166,247,0.06)",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(203,166,247,0.15)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(203,166,247,0.06)"; }}
        >
          <span>📚</span>
          <span>Learn the concept</span>
        </button>
      )}
      {showCta && (
        <button
          onClick={fireCta}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-full text-[13px] font-extrabold press-bounce transition-transform"
          style={{
            background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
            color: "#11111b",
            boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
          }}
        >
          <span>✨</span>
          <span>{task.cta!.label}</span>
          <span>→</span>
        </button>
      )}
      {theoryOpen && task.theory && (
        <TheoryPopup
          theory={task.theory}
          conceptIds={task.conceptIds}
          projectId={projectId}
          taskId={task.id}
          onClose={() => setTheoryOpen(false)}
        />
      )}
    </div>
  );
}

type TaskCategory = StickerSlot;

function categoryOf(task: LessonTask): TaskCategory {
  if (task.starterCode) return "code";
  const t = task.title.toLowerCase();
  if (t.includes("image") || t.includes("portrait") || t.includes("cover") || t.includes("hero")) return "image";
  if (t.includes("video") || t.includes("strip") || t.includes("scene")) return "video";
  if (t.includes("design") || t.includes("paint") || t.includes("draw")) return "design";
  if (t.includes("open") || t.includes("portfolio") || t.includes("ship") || t.includes("publish")) return "ship";
  return "info";
}

/**
 * Renders one cell of the AI-generated icons-sprite.png. We use background-image
 * + clip rather than separate PNGs so the whole sprite ships as a single asset.
 */
function CategoryIcon({ category, dimmed }: { category: TaskCategory; dimmed?: boolean }) {
  return (
    <span
      className="w-7 h-7 rounded-md shrink-0"
      style={{
        ...stickerStyle(category),
        opacity: dimmed ? 0.4 : 1,
        filter: dimmed ? "grayscale(0.6)" : "none",
        transition: "filter 0.2s ease, opacity 0.2s ease",
      }}
      title={category}
    />
  );
}

function TaskRow({
  task,
  isDone,
  isCurrent,
  timing,
  k2,
  onClick,
  onMarkDone,
  onUnmark,
}: {
  task: LessonTask;
  isDone: boolean;
  isCurrent: boolean;
  timing?: { startedAt: number; completedAt: number | null; elapsedMs: number };
  /** K-2 mode hides per-row time pressure. */
  k2: boolean;
  onClick: () => void;
  /** Click handler on the status dot to manually mark complete. Only wired
   *  when not already done. */
  onMarkDone?: () => void;
  /** Click handler on the green check to mark NOT done again. Only wired
   *  when currently done. */
  onUnmark?: () => void;
}) {
  const category = categoryOf(task);
  const bg = isCurrent ? "var(--ctp-surface1)" : "transparent";
  const fg = isCurrent ? "var(--ctp-text)" : isDone ? "var(--ctp-subtext0)" : "var(--ctp-subtext0)";
  return (
    // Use a div (with role=button) instead of a real <button>: the dot inside
    // is itself a button, and nesting buttons is invalid HTML, browsers
    // dispatch hover events inconsistently which caused a zoom flicker loop.
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}
      className="w-full text-left px-2 py-1.5 rounded flex items-center gap-2 transition-colors group cursor-pointer"
      style={{ backgroundColor: bg, color: fg }}
      onMouseEnter={(e) => {
        if (!isCurrent) {
          e.currentTarget.style.backgroundColor = "var(--ctp-surface0)";
          e.currentTarget.style.color = "var(--ctp-text)";
        }
      }}
      onMouseLeave={(e) => {
        if (!isCurrent) {
          e.currentTarget.style.backgroundColor = "transparent";
          e.currentTarget.style.color = fg;
        }
      }}
    >
      <CategoryIcon category={category} dimmed={isDone} />
      <div className="flex-1 min-w-0">
        <div
          className={`text-[13px] leading-snug ${isCurrent ? "font-semibold" : "font-medium truncate"} ${isDone ? "line-through" : ""}`}
          title={task.title}
        >
          {task.title}
        </div>
        {!k2 && (
          <div className="text-[10px] font-mono" style={{ color: "var(--ctp-overlay0)" }}>
            <TaskTimer estimatedMin={task.estimatedMinutes} timing={timing} isCurrent={isCurrent} isDone={isDone} />
          </div>
        )}
      </div>
      <StatusDot isDone={isDone} isCurrent={isCurrent} onMarkDone={onMarkDone} onUnmark={onUnmark} />
    </div>
  );
}

function StatusDot({ isDone, isCurrent, onMarkDone, onUnmark }: { isDone: boolean; isCurrent: boolean; onMarkDone?: () => void; onUnmark?: () => void }) {
  if (isDone) return <DoneDot onUnmark={onUnmark} />;
  // Pending or current → render an interactive dot that grows + reveals a
  // tick on hover. Click marks the task complete (with a quick pulse).
  return <MarkDoneDot isCurrent={isCurrent} onClick={onMarkDone} />;
}

function DoneDot({ onUnmark }: { onUnmark?: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onUnmark?.(); }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="shrink-0 rounded-full flex items-center justify-center transition-transform"
      title={onUnmark ? "Click to mark not done" : "Done"}
      aria-label={onUnmark ? "Mark step not done" : "Done"}
      style={{
        // Fixed box size, only the VISUAL changes on hover (transform doesn't
        // trigger layout, so the cursor never falls outside its own bounds).
        width: 18,
        height: 18,
        background: hover ? "var(--ctp-red)" : "var(--ctp-green)",
        transform: hover ? "scale(1.15)" : "scale(1)",
        transition: "transform 120ms ease, background-color 120ms ease",
      }}
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--ctp-crust)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        {hover
          ? <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>
          : <polyline points="20 6 9 17 4 12" />}
      </svg>
    </button>
  );
}

function MarkDoneDot({ isCurrent, onClick }: { isCurrent: boolean; onClick?: () => void }) {
  const [hover, setHover] = useState(false);
  const [animating, setAnimating] = useState(false);
  // Fixed 18px hit-area; the inner disc is what changes size visually. Keeps
  // the cursor inside the same bounding box no matter the hover state, so
  // mouseenter/mouseleave doesn't loop. (Earlier impl resized the box itself
  // which caused a flicker when the cursor sat near the edge.)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (!onClick) return;
        setAnimating(true);
        setTimeout(() => onClick(), 250);
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="shrink-0 rounded-full flex items-center justify-center"
      title="Click to mark this step done"
      aria-label="Mark step done"
      style={{ width: 18, height: 18, background: "transparent", border: "none", padding: 0 }}
    >
      <span
        className="rounded-full flex items-center justify-center"
        style={{
          width: 12,
          height: 12,
          background: animating
            ? "var(--ctp-green)"
            : hover
            ? "rgba(166,227,161,0.18)"
            : "transparent",
          border: `2px solid ${
            animating ? "var(--ctp-green)"
            : hover ? "var(--ctp-green)"
            : isCurrent ? "var(--ctp-mauve)" : "var(--ctp-surface2)"
          }`,
          boxShadow: isCurrent && !hover && !animating
            ? "0 0 0 2px rgba(203,166,247,0.25)"
            : "none",
          transform: hover || animating ? "scale(1.5)" : "scale(1)",
          transition: "transform 140ms ease, background-color 140ms ease, border-color 140ms ease",
        }}
      >
        {(hover || animating) && (
          <svg
            width="9" height="9" viewBox="0 0 24 24" fill="none"
            stroke={animating ? "var(--ctp-crust)" : "var(--ctp-green)"}
            strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </span>
    </button>
  );
}

function TaskTimer({
  estimatedMin,
  timing,
  isCurrent,
  isDone,
}: {
  estimatedMin: number;
  timing?: { startedAt: number; completedAt: number | null; elapsedMs: number };
  isCurrent: boolean;
  isDone: boolean;
}) {
  if (isDone && timing) {
    return <span style={{ color: "var(--ctp-green)" }}>✓ {formatMs(timing.elapsedMs)}</span>;
  }
  if (isCurrent && timing?.startedAt && !timing.completedAt) {
    const elapsed = Date.now() - timing.startedAt;
    const pct = elapsed / (estimatedMin * 60_000);
    const color = pct >= 1 ? "var(--ctp-red)" : pct >= 0.5 ? "var(--ctp-yellow)" : "var(--ctp-text)";
    return <span style={{ color }}>⏱ {formatMs(elapsed)} / {estimatedMin}:00</span>;
  }
  return <span>{estimatedMin}:00</span>;
}

function Hints({ hints, k2 }: { hints: string[]; k2: boolean }) {
  const [revealed, setRevealed] = useState(0);
  const [open, setOpen] = useState(false);

  // K-2: always show the first hint as a soft inline tip. Older grades keep
  // the gated "reveal one at a time" affordance so they have to think first.
  if (k2) {
    if (hints.length === 0) return null;
    return (
      <div
        className="mt-2 rounded-xl px-3 py-2 flex items-start gap-2"
        style={{
          background: "rgba(137,180,250,0.10)",
          border: "1px solid rgba(137,180,250,0.25)",
        }}
      >
        <span aria-hidden className="text-base leading-none mt-0.5">💡</span>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] uppercase tracking-wide font-extrabold mb-0.5" style={{ color: "var(--ctp-blue)" }}>
            Tip
          </div>
          <p className="text-[12px] leading-snug" style={{ color: "var(--ctp-subtext1)" }}>{hints[0]}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="text-[11px]">
      <button
        onClick={() => setOpen((v) => !v)}
        className="font-semibold inline-flex items-center gap-1 transition-colors"
        style={{ color: "var(--ctp-blue)" }}
      >
        <svg
          width="10"
          height="10"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.15s ease" }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
        Need help? ({revealed}/{hints.length})
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {hints.slice(0, revealed).map((h, i) => (
            <div
              key={i}
              className="rounded px-2 py-1.5"
              style={{
                backgroundColor: "var(--ctp-base)",
                borderLeft: "3px solid var(--ctp-mauve)",
              }}
            >
              <div className="text-[9px] uppercase tracking-wide font-bold mb-0.5" style={{ color: "var(--ctp-mauve)" }}>
                Hint {i + 1}
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[11px]" style={{ color: "var(--ctp-subtext1)" }}>{h}</pre>
            </div>
          ))}
          {revealed < hints.length && (
            <button
              onClick={() => setRevealed((n) => n + 1)}
              className="text-[11px] font-semibold transition-colors"
              style={{ color: "var(--ctp-blue)" }}
            >
              Reveal next hint →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function computeTotalElapsed(timings: Record<string, { startedAt: number; completedAt: number | null; elapsedMs: number }>): number {
  let total = 0;
  const now = Date.now();
  for (const t of Object.values(timings)) {
    if (t.completedAt) total += t.elapsedMs;
    else if (t.startedAt) total += now - t.startedAt;
  }
  return total;
}

function formatMs(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const ss = String(s % 60).padStart(2, "0");
  return `${m}:${ss}`;
}

/**
 * K-2 task counter, one star per task, filled when complete. Replaces the
 * fraction `0/7` style, which six-year-olds don't parse as progress.
 */
function StarRow({ done, total, className = "" }: { done: number; total: number; className?: string }) {
  return (
    <div className={`flex items-center gap-0.5 ${className}`} aria-label={`${done} of ${total} steps done`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className="text-[13px] leading-none"
          style={{
            color: i < done ? "var(--snap-yellow)" : "var(--ctp-overlay0)",
            filter: i < done ? "drop-shadow(0 0 4px rgba(255,252,0,0.6))" : "none",
          }}
          aria-hidden
        >
          {i < done ? "★" : "☆"}
        </span>
      ))}
    </div>
  );
}
