/**
 * /modules/:moduleId: one module, for a paid student or for a teacher.
 * Built to the CodeAI Studio design sheet, frame 02 "Module detail: lesson
 * list and rail" (docs/student-home-portfolio/design-system/sheet-01.webp and
 * sheet-text.txt), element for element: Suneet, 2026-10-29, "match the design
 * exactly, restore everything" (SYNC.md). That decision reverses the SPEC v2
 * removals on this page (D10/D12/D13): stars, minutes, Sort, the ring number,
 * the Module Quiz row, the motivational card and the Ships/story copy for every
 * grade are back.
 *
 * The sheet is dark only. Every colour in modulePage.css is a theme token, so
 * light and vibe keep the same layout on the WP1 tokens (studio-tokens.css).
 *
 * Who sees what
 *   - Paid student: only modules in studentScope().modules (each holds at least
 *     one lesson the room opened, D12). Rows are the room's schedule: open rows
 *     link to the lesson, locked rows link nowhere.
 *   - Demo student: /projects (unchanged).
 *   - Teacher or admin: the same page with no child progress: no resume block,
 *     no stars earned, no ticks, no motivational card.
 *
 * Access rule (D11, unchanged): a paid student may open /modules/:id only for
 * a module in studentScope().modules; anything else goes to /home. The room
 * still decides what is open and the workspace gate is unchanged.
 *
 * Data, real first (lib/moduleSheet.ts):
 *   - "MODULE 7", minutes ("~405 mins", "45 mins"), "Grade 3-5", the next
 *     module (track overlay, placeholders included) and the star totals;
 *   - row stars: the mastery stars the stages award (store `starsByTask`,
 *     shown on the sheet's 5-star scale, 0 until the lesson is done);
 *   - the Module Quiz row is DEMO_QUIZ_ROW: no module quiz exists anywhere, so
 *     the row carries a visible "demo" tag, never links and is never counted.
 * The hero's description is the track overlay's `story` (the sheet's story
 * sentence); without one, the manifest `subtitle` minus its emoji and its
 * lesson-count sentence (lib/modulePageView heroStory). Rows show the
 * manifest's short `blurb`, else the summary's first sentence (rowLine).
 *
 * Not in the sheet, so gone from this page: the "Your final piece" rail card
 * (the portfolio has its own nav item) and the "Coming soon" final-project row
 * style: the capstone slot is an ordinary row, Locked until it exists.
 */
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { getLesson, getModule } from "@/lib/catalog";
import { isStudentSession } from "@/lib/studentSession";
import { useStudentInfo } from "@/hooks/useStudentInfo";
import { useStudentProgress } from "@/hooks/useStudentProgress";
import {
  moduleView,
  pad2,
  studentScope,
  type LessonRowView,
  type ModuleView,
  type StudentScope,
  type Voice,
} from "@/lib/modules";
import { getModuleManifest } from "@/lib/moduleData";
import {
  LESSON_STAR_SCALE,
  minutesLabel,
  moduleSheet,
  type LessonRowExtras,
  type ModuleSheet,
  type NextModule,
  type SkillCheck,
} from "@/lib/moduleSheet";
import { tileFor, tintOfTrack } from "@/lib/lessonArt";
import { trackOfModule } from "@/data/tracks";
import { SORTS, heroStory, rowLine, sortRows, type SortKey } from "@/lib/modulePageView";
import { ArtTile, stateLabel } from "@/components/modules/DashboardKit";
import "./modulePage.css";

type Audience = "student" | "teacher";

export function ModulePage() {
  const { moduleId = "" } = useParams();
  const isStudent = isStudentSession();
  const { session, status: infoStatus, refresh: refreshInfo } = useStudentInfo();
  const progress = useStudentProgress();
  const manifest = getModuleManifest(moduleId);
  const [sort, setSort] = useState<SortKey>("recommended");

  const scope: StudentScope | null = useMemo(
    () =>
      isStudent && session
        ? studentScope({ grade: session.grade, activeProjectId: session.projectId, unlocked: session.unlocked })
        : null,
    [isStudent, session],
  );

  const view: ModuleView | null = useMemo(() => {
    if (!manifest) return null;
    if (scope) return moduleView(manifest, { audience: "student", scope, progress: progress.of });
    return moduleView(manifest, { audience: "teacher" });
  }, [manifest, scope, progress.of]);

  const starsOf = progress.starsByTask;
  const sheet: ModuleSheet | null = useMemo(
    () => (view ? moduleSheet(view, view.audience === "student" ? { starsOf } : {}) : null),
    [view, starsOf],
  );

  // ── guard (SPEC §3.2) ──
  if (isStudent) {
    if (!session || session.type !== "paid") return <Navigate to="/projects" replace />;
    if (!manifest || !view || !sheet || !scope || !scope.modules.includes(moduleId))
      return <Navigate to="/home" replace />;
  } else if (!manifest || !view || !sheet) {
    return <Navigate to="/projects" replace />;
  }

  const audience: Audience = scope ? "student" : "teacher";
  const voice: Voice = scope?.voice ?? "middle";
  const catalogModule = getModule(moduleId);
  // Track tint for art with no picture (lib/lessonArt, shared with /home): the
  // track overlay's sheet colour, else the curriculum tint.
  const tint = tintOfTrack(trackOfModule(moduleId), catalogModule?.curriculum ?? null);
  const firstOpen = view.lessons.find((l) => l.href);
  // The module's own key art (track overlay `art`; moduleSheet drops it when a
  // row already shows that picture); else the first open lesson's cover.
  const heroSrc = sheet.art ?? firstOpen?.thumbnail ?? view.lessons.find((l) => l.thumbnail)?.thumbnail ?? null;
  const heroArt = heroSrc ? tileFor(heroSrc) : null;
  const offline = audience === "student" && (infoStatus === "offline" || progress.status === "offline");

  // "MODULE 7": the programme number from the track overlay; else the
  // module's place in the child's scope; else no number.
  const number = sheet.number ?? (scope && scope.modules.includes(moduleId) ? scope.modules.indexOf(moduleId) + 1 : null);
  const eyebrow = number != null ? `Module ${number}` : "Module";
  // The story sentence (track overlay `story`), else the subtitle without its
  // lesson count, so the hero never contradicts the meta row ("9 lessons").
  const description = heroStory(sheet.story, manifest.subtitle);
  const extras = new Map(sheet.rows.map((r) => [r.n, r]));
  const blurbs = new Map(manifest.lessons.map((l) => [l.n, l.blurb]));
  const rows = sortRows(view.lessons, sort);

  return (
    // .sd-sheet: the sheet's tokens on a page that is not .sd-root (canvas
    // --frame-bg, motion, the shared backdrop's --bd-* values).
    <div className="mp-root sd-sheet" data-voice={voice} style={{ "--track-color": tint } as CSSProperties}>
      {/* The stage carries the lab-bench backdrop (the sheet's canvas art:
       *  bench, flasks, robot, and the rocket and smoke behind the rail):
       *  the shared .sd-backdrop (studio-kit.css), as on /home. */}
      <div className="mp-stage sd-backdrop-host">
      <div className="sd-backdrop" aria-hidden />
      <div className="mp-wrap">
        <Link to={audience === "student" ? "/home" : "/projects"} className="mp-back">
          <ArrowLeft /> Back to modules
        </Link>

        {offline && (
          <div className="mp-offline" role="status">
            <span>Can't reach ClassLab right now. Showing what this iPad saved.</span>
            <button
              type="button"
              className="mp-btn sm"
              onClick={() => {
                void refreshInfo();
                void progress.refresh();
              }}
            >
              Try again
            </button>
          </div>
        )}

        <section className={`mp-hero mp-glass${audience === "teacher" ? " is-teacher" : ""}`} aria-label={manifest.title}>
          <Art className="mp-hero-art" src={heroArt} size="lg" />
          <div className="mp-hero-body">
            <div className="mp-eyebrow">{eyebrow}</div>
            <h1>{manifest.title}</h1>
            {description && <p className="mp-hero-desc">{description}</p>}
            <ul className="mp-meta" aria-label="About this module">
              <li>
                <BookIcon /> {plural(sheet.lessonCount, "lesson")}
              </li>
              {sheet.minutesLabel && (
                <li>
                  <ClockIcon /> {sheet.minutesLabel}
                </li>
              )}
              {sheet.gradeLabel && (
                <li>
                  <BarsIcon /> {sheet.gradeLabel}
                </li>
              )}
            </ul>
          </div>
          {audience === "student" && <Resume view={view} />}
        </section>

        <div className="mp-cols">
          <section className="mp-panel mp-glass mp-list" aria-label="Lessons in this module">
            <div className="mp-panel-h">
              <h2>Lessons in this module</h2>
              <label className="mp-sort">
                <span>Sort by</span>
                <span className="mp-select">
                  {/* select-bare: opts out of index.css's global select skin (!important). */}
                  <select className="select-bare" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                    {SORTS.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <Caret />
                </span>
              </label>
            </div>
            <div className="mp-rows">
              {rows.map((l) => (
                <LessonRow key={l.n} l={l} x={extras.get(l.n)} blurb={blurbs.get(l.n)} audience={audience} />
              ))}
              <QuizRow n={view.lessons.length + 1} quiz={sheet.quiz} />
            </div>
          </section>

          <aside className="mp-rail" aria-label="About this module">
            <ProgressCard view={view} sheet={sheet} audience={audience} />
            {sheet.skills.length > 0 && <SkillsCard skills={sheet.skills} audience={audience} />}
            {audience === "student" && <CheerCard />}
            {sheet.next && <NextModuleCard next={sheet.next} sheet={sheet} view={view} audience={audience} scope={scope} />}
          </aside>
        </div>
      </div>
      </div>
    </div>
  );
}

// ── helpers ───────────────────────────────────────────────────────────────

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Lesson or module art. No art is the designed placeholder (QA3-02), with
 *  no number in it: the number is said once, in the badge. */
function Art({ className, src, size }: { className: string; src: string | null; size?: "sm" | "lg" }) {
  return (
    <div className={`${className}${src ? "" : " is-empty"}`} aria-hidden>
      {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : <ArtTile size={size} />}
    </div>
  );
}

// ── hero: the resume block (student) ──────────────────────────────────────

function Resume({ view }: { view: ModuleView }) {
  const cur = view.current;
  if (!cur || !cur.href) {
    return (
      <div className="mp-hero-resume">
        <div className="mp-resume-k">Done for now</div>
        <div className="mp-resume-s">
          {view.finished ? "You finished every lesson in this module." : "Your teacher opens the next lesson."}
        </div>
      </div>
    );
  }
  const going = cur.state === "inprogress";
  const steps =
    going && cur.step && cur.taskCount
      ? `Step ${cur.step} of ${cur.taskCount}`
      : cur.taskCount
        ? plural(cur.taskCount, "step")
        : null;
  return (
    <div className="mp-hero-resume">
      <div className="mp-resume-k">{going ? "Pick up where you left off" : "Start here"}</div>
      <div className="mp-resume-t">
        {pad2(cur.n)} · {cur.title}
      </div>
      {steps && <div className="mp-resume-s">{steps}</div>}
      <Link to={cur.href} className="mp-btn primary pulse">
        <PlayIcon /> {going ? "Continue lesson" : "Start lesson"}
      </Link>
    </div>
  );
}

// ── lesson rows ───────────────────────────────────────────────────────────

/** The row's one tone (the sheet's STATES table): the child's current lesson
 *  in progress is "current" (pink); the current lesson not yet started, and
 *  the first not-started lesson, are "next" (amber); a teacher's ready row
 *  reads as not started; an unpublished row (the capstone slot) is locked. */
type Tone = "current" | "inprogress" | "next" | "todo" | "done" | "locked";
function toneOf(l: LessonRowView): Tone {
  switch (l.state) {
    case "inprogress":
      return l.current ? "current" : "inprogress";
    case "next":
      return "next";
    case "todo":
      return l.current ? "next" : "todo";
    case "done":
      return "done";
    case "ready":
    case "teacher-preview":
      return "todo";
    case "locked":
    case "coming":
      return "locked";
  }
}

function labelOf(l: LessonRowView, tone: Tone): string {
  if (l.state === "teacher-preview") return stateLabel("teacher-preview");
  if (l.state === "ready") return stateLabel("todo");
  switch (tone) {
    case "current":
    case "inprogress":
      return stateLabel("inprogress");
    case "next":
      return stateLabel("next");
    case "todo":
      return stateLabel("todo");
    case "done":
      return stateLabel("done");
    case "locked":
      return stateLabel("locked");
  }
}

/** Fixed columns: 28 badge · 92 thumb · flex title, chip, summary · 70 stars
 *  · 150 status · 92 action (sheet "LESSON ROW: COLUMN SYSTEM"). */
function LessonRow({
  l,
  x,
  blurb,
  audience,
}: {
  l: LessonRowView;
  x: LessonRowExtras | undefined;
  blurb: string | undefined;
  audience: Audience;
}) {
  const tone = toneOf(l);
  const label = labelOf(l, tone);
  const stars = audience === "student" ? (x?.stars ?? 0) : 0;
  // Every row keeps the detail line: an unwritten lesson (the capstone slot)
  // has no minutes yet, so it says so.
  const detail = x?.minutesLabel ?? (l.state === "coming" ? "Coming soon" : null);
  const summary = rowLine(blurb, l.summary);

  let action: ReactNode = null;
  if (l.href) {
    if (tone === "current") action = <span className="mp-btn sm primary">Continue</span>;
    // Nothing in progress: the current lesson is the next action (the sheet's
    // states table: Up next, amber outline "Start"). Otherwise frame 02's ›.
    else if (audience === "student" && l.current) action = <span className="mp-btn sm amber">Start</span>;
    else
      action = (
        <span className="mp-chev" aria-hidden>
          ›
        </span>
      );
  }

  const body = (
    <>
      <span className={`mp-num is-${tone}`} aria-hidden>
        {l.n}
      </span>
      <Art className="mp-row-thumb" src={l.thumbnail ? tileFor(l.thumbnail) : null} />
      <div className="mp-row-body">
        <div className="mp-row-title">
          <span className="t">{l.title}</span>
          {l.concept && <span className="mp-chip">{l.concept}</span>}
        </div>
        {summary && <p className="mp-row-sum">{summary}</p>}
      </div>
      <Stars n={stars} />
      <div className={`mp-status ${tone}`}>
        <StatusIcon l={l} tone={tone} />
        <span className="lab">{label}</span>
        <span className="det">{detail ?? ""}</span>
      </div>
      <div className="mp-action">{action}</div>
    </>
  );

  const why = l.state === "locked" ? "your teacher opens this one" : l.state === "coming" ? "coming soon" : null;
  const spoken = [
    `Lesson ${l.n}`,
    l.title,
    label,
    why,
    l.state === "inprogress" && l.step && l.taskCount ? `step ${l.step} of ${l.taskCount}` : null,
    audience === "student" && l.state === "done" ? `${stars} of ${LESSON_STAR_SCALE} stars` : null,
    detail,
  ]
    .filter(Boolean)
    .join(", ");
  const cls = `mp-row is-${tone}`;
  if (l.href) {
    return (
      <Link to={l.href} className={cls} aria-label={spoken} title={l.summary || undefined} aria-current={l.current ? "step" : undefined}>
        {body}
      </Link>
    );
  }
  // Locked and unpublished rows: a plain block, not focusable, no link.
  return (
    <div className={cls} role="group" aria-label={spoken} title={why ? cap(why) : undefined}>
      {body}
    </div>
  );
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** The sheet's Module Quiz row. DEMO: no module quiz exists (lib/moduleSheet
 *  DEMO_QUIZ_ROW), so it says "demo", links nowhere and is never counted. */
function QuizRow({ n, quiz }: { n: number; quiz: ModuleSheet["quiz"] }) {
  const mins = minutesLabel(quiz.minutes);
  return (
    <div
      className="mp-row is-todo is-quiz"
      role="group"
      aria-label={`${quiz.title}, demo row: no module quiz exists yet, ${quiz.summary}`}
      title="Demo row: there is no module quiz yet"
    >
      <span className="mp-num is-todo" aria-hidden>
        {n}
      </span>
      <div className="mp-row-thumb mp-quiz-thumb" aria-hidden>
        <QuizIcon />
      </div>
      <div className="mp-row-body">
        <div className="mp-row-title">
          <span className="t">{quiz.title}</span>
          <span className="mp-chip">{quiz.concept}</span>
          <span className="mp-demo">demo</span>
        </div>
        <p className="mp-row-sum">{quiz.summary}</p>
      </div>
      <Stars n={0} />
      <div className="mp-status todo">
        <span className="ic" aria-hidden />
        <span className="lab">{stateLabel("todo")}</span>
        <span className="det">{mins}</span>
      </div>
      <div className="mp-action" />
    </div>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <span className="mp-stars" aria-hidden>
      {Array.from({ length: LESSON_STAR_SCALE }, (_, i) => (
        <span key={i} className={i < n ? "on" : undefined}>
          ★
        </span>
      ))}
    </span>
  );
}

function StatusIcon({ l, tone }: { l: LessonRowView; tone: Tone }) {
  if (tone === "current" || tone === "inprogress") {
    // The ring and the hero's "Step N of M" agree (the sheet: Step 9 of 14 is
    // 64): the step the child is on over the lesson's steps.
    const p = l.taskCount ? Math.max(0, Math.min(1, (l.step ?? l.stepsDone) / l.taskCount)) : 0;
    const C = 2 * Math.PI * 12.5;
    return (
      <span className="ic mp-ring" aria-hidden>
        <svg viewBox="0 0 28 28">
          <circle className="track" cx="14" cy="14" r="12.5" />
          <circle className="fill" cx="14" cy="14" r="12.5" strokeDasharray={`${p * C} ${C}`} transform="rotate(-90 14 14)" />
        </svg>
        <b>{Math.round(p * 100)}</b>
      </span>
    );
  }
  return (
    <span className="ic" aria-hidden>
      {tone === "done" ? <CheckIcon /> : null}
    </span>
  );
}

// ── rail ──────────────────────────────────────────────────────────────────

function ProgressCard({ view, sheet, audience }: { view: ModuleView; sheet: ModuleSheet; audience: Audience }) {
  const { done, total } = view.counts;
  const student = audience === "student";
  const words = `${done} of ${total} lessons`;
  return (
    <div className="mp-panel mp-glass mp-progress">
      <h3>Module progress</h3>
      {student && (
        <span
          className="mp-bar"
          role="progressbar"
          aria-label="Module progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-valuetext={words}
        >
          <i style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
        </span>
      )}
      <div className="mp-frac">
        {student ? (
          <>
            <span className="star">
              ★ {sheet.stars.earned} of {sheet.stars.of} stars
            </span>
            <span className="dim">
              {done} / {total} lessons
            </span>
          </>
        ) : (
          <>
            <span className="star">★ {sheet.stars.of} stars to earn</span>
            <span className="dim">{plural(total, "lesson")}</span>
          </>
        )}
      </div>
    </div>
  );
}

/** "Skills you'll build": a tick box per skill, ticked when its lesson is done. */
function SkillsCard({ skills, audience }: { skills: SkillCheck[]; audience: Audience }) {
  return (
    <div className="mp-panel mp-glass">
      <h3>Skills you'll build</h3>
      <ul className="mp-skills">
        {skills.map((s) => {
          const done = audience === "student" && s.done;
          return (
            <li
              key={`${s.lesson}-${s.text}`}
              className={done ? "done" : s.dim ? "dim" : undefined}
              aria-label={`${s.text}, lesson ${s.lesson}${audience === "student" ? (done ? ", done" : ", not done yet") : ""}`}
            >
              <span className="box" aria-hidden>
                {done ? <CheckIcon /> : <span className="o" />}
              </span>
              <span className="t" aria-hidden>
                {s.text}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CheerCard() {
  return (
    <div className="mp-panel mp-cheer">
      <SparkleStar />
      <p>Small steps every day lead to big progress!</p>
    </div>
  );
}

/** Pinned to the rail's bottom edge: the next module in the track (overlay
 *  order, placeholders included). Student: Up next when one of its lessons is
 *  open, else Locked with this module's progress toward it. Teacher: the next
 *  module, linked when it has a page. */
function NextModuleCard({
  next,
  sheet,
  view,
  audience,
  scope,
}: {
  next: NextModule;
  sheet: ModuleSheet;
  view: ModuleView;
  audience: Audience;
  scope: StudentScope | null;
}) {
  const lessonIds = next.moduleId ? (getModule(next.moduleId)?.lessonIds ?? []) : [];
  const open = audience === "student" ? lessonIds.some((id) => scope?.isOpen(id)) : next.inCatalog;
  const thumb = next.art ?? lessonIds.map((id) => getLesson(id)?.thumbnail).find(Boolean) ?? null;
  const art = thumb ? tileFor(thumb) : null;
  const locked = audience === "student" && !open;
  const { done, total } = view.counts;
  // The sheet's words, and always true: the lessons left in this module
  // ("5 more lessons to unlock"). Once every lesson here is done the
  // condition is met, so what still holds it is the room: the teacher opens it.
  const unlock = sheet.remaining > 0 ? `${plural(sheet.remaining, "more lesson")} to unlock` : "Your teacher opens it next";

  const inner = (
    <>
      <div className="head">
        <h3>Next module</h3>
        {audience === "student" && (open ? <span className="mp-pill next">Up next</span> : <span className="mp-pill locked">Locked</span>)}
      </div>
      <div className="body">
        <Art className={`art${locked ? " is-locked" : ""}`} src={art} />
        <div className="txt">
          {next.n != null && <div className="s">Module {next.n}</div>}
          <div className="t">{next.title}</div>
          <div className="s">
            {plural(next.lessons, "lesson")}
            {next.gradeBand ? ` · Grade ${next.gradeBand}` : ""}
          </div>
        </div>
      </div>
      {locked && (
        <>
          <span className="mp-bar pink" aria-hidden>
            <i style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </span>
          <div className="u">{unlock}</div>
        </>
      )}
    </>
  );
  return open && next.moduleId ? (
    <Link to={`/modules/${next.moduleId}`} className={`mp-panel mp-glass mp-nextmod${audience === "student" ? " is-next" : ""}`}>
      {inner}
    </Link>
  ) : (
    <div className={`mp-panel mp-glass mp-nextmod${locked ? " is-locked" : ""}`}>{inner}</div>
  );
}

// ── icons: drawn, not typed (the sheet allows no emoji on this page) ─────

function CheckIcon() {
  return (
    <svg className="mp-glyph" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowLeft() {
  return (
    <svg className="mp-glyph" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M13 8H3.5M7.5 4L3.5 8l4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg className="mp-glyph play" viewBox="0 0 16 16" aria-hidden>
      <path d="M5 3.2v9.6c0 .5.5.8.9.5l7-4.8a.6.6 0 0 0 0-1L5.9 2.7c-.4-.3-.9 0-.9.5z" fill="currentColor" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg className="mp-glyph" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden>
      <path d="M8 4.2C6.6 3.2 4.6 2.9 2 3v9.3c2.6-.1 4.6.2 6 1.2 1.4-1 3.4-1.3 6-1.2V3c-2.6-.1-4.6.2-6 1.2zM8 4.2v9.3" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg className="mp-glyph" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.8V8l2.2 1.4" />
    </svg>
  );
}

function BarsIcon() {
  return (
    <svg className="mp-glyph" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
      <path d="M3 12.5v-2M6.3 12.5v-5M9.7 12.5V5M13 12.5V3" />
    </svg>
  );
}

function Caret() {
  return (
    <svg className="mp-caret" viewBox="0 0 8 8" aria-hidden>
      <path d="M1 2.5h6L4 6z" fill="currentColor" />
    </svg>
  );
}

function QuizIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4.5" y="4.5" width="15" height="15" rx="3" />
      <path d="M8.5 12.2l2.4 2.4 4.6-5.2" />
    </svg>
  );
}

/** The motivational card's star (the sheet's 🌟, drawn: no emoji on the page). */
function SparkleStar() {
  return (
    <svg className="mp-cheer-star" viewBox="0 0 32 32" aria-hidden>
      <path
        d="M16 2.5l3.6 8.1 8.8.9-6.6 5.9 1.9 8.7L16 21.6l-7.7 4.5 1.9-8.7-6.6-5.9 8.8-.9z"
        fill="var(--snap-yellow)"
        stroke="color-mix(in srgb, var(--snap-yellow), var(--ctp-peach) 55%)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M3 4.5l.8 1.7 1.7.8-1.7.8L3 9.5l-.8-1.7L.5 7l1.7-.8zM28.5 23l.6 1.3 1.4.6-1.4.6-.6 1.4-.6-1.4-1.3-.6 1.3-.6z" fill="var(--snap-yellow)" />
    </svg>
  );
}
