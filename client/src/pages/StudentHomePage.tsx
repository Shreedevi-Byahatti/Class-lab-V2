/**
 * /home: the paid child's front door (SPEC §3.1, WP3; D11-D13).
 *
 * What the child sees is decided by the ROOM, never by browsing: only modules
 * holding at least one lesson the teacher opened (studentScope, D12). The
 * grade decides only how the copy reads (voice: young / middle / older).
 *
 * One featured band with the page's ONE gradient action (lib/studentHome.ts
 * homeCta), then, with two or more modules, a 2-up grid where the featured
 * module is the one "You are here". Counts are "d of t lessons" from
 * moduleCounts (via moduleView): never a percentage, never stars, minutes,
 * points, a quiz row or a motivational card (D13).
 *
 * Follows the child's theme: it is an .sd-root page, and the role tokens it
 * reads follow data-theme (styles/studio-tokens.css, WP1). Page-only styles
 * are in ./studentHome.css and read tokens only.
 *
 * Demo students and teachers never render this page: App.tsx routes them away.
 */
import { useMemo, type CSSProperties } from "react";
import { Link, Navigate } from "react-router-dom";
import { useStudentInfo } from "@/hooks/useStudentInfo";
import { useStudentProgress } from "@/hooks/useStudentProgress";
import { getCurriculum, getModule } from "@/lib/catalog";
import { moduleView, pad2, studentScope, type LessonRowView, type ModuleView, type Voice } from "@/lib/modules";
import { finalLessonOf, getModuleManifest } from "@/lib/moduleData";
import { portfolioEnabled } from "@/lib/portfolio/enabled";
import { cardState, homeCta, homeTotals, plural, type CardState, type HomeCta } from "@/lib/studentHome";
import { tileFor } from "@/lib/lessonArt";
import { trackOfModule } from "@/data/tracks";
import { Bar, Btn, NumBadge, Pill, type State } from "@/components/modules/DashboardKit";
import "./studioDashboard.css";
import "./studentHome.css";

/** Curriculum tint for an art block with no picture (every Grades 6-8 lesson). */
const CURRICULUM_TINT: Record<string, string> = {
  "coding-g1-2-paid": "var(--ctp-green)",
  "coding-g3-5-paid": "var(--ctp-mauve)",
  "coding-g6-8-paid": "var(--ctp-blue)",
};

/** Every word this page says to a child, by voice. One map (SPEC §3.1). */
const COPY = {
  ready: "Ready for your next lesson?",
  continue: "Continue",
  start: "Start",
  open: "Open",
  pickUp: "Pick up where you left off",
  startHere: "Start here",
  doneForNow: "Done for now",
  /** P-29: a lesson the teacher opened after the one in progress. */
  newOpen: (n: number) => `New: Lesson ${n} is open`,
  newPill: "New",
  finish: (n: number) => `Finish Lesson ${n}`,
  startOlder: (n: number) => `Start Lesson ${n}`,
  doneLine: "Done for now. Your teacher opens the next lesson.",
  empty: "Your teacher opens your first lesson in class.",
  checkAgain: "Check again",
  allLessons: "See all lessons",
  offline: "Can't reach ClassLab right now. Showing what this iPad saved.",
  tryAgain: "Try again",
  card: {
    current: "You are here",
    inprogress: "In progress",
    next: "Up next",
    waiting: "Done for now",
    finished: "Finished",
  } satisfies Record<CardState, string>,
};

/** Card state → the DashboardKit pill/badge class family. */
const KIT_STATE: Record<CardState, State> = {
  current: "inprogress",
  inprogress: "inprogress",
  next: "next",
  waiting: "todo",
  finished: "done",
};

type ModuleCardData = {
  moduleId: string;
  /** 1-based position in the child's scope ("Module 01"). Never the programme number. */
  position: number;
  title: string;
  /** Overlay Ships line, verbatim; null when missing or for the young voice. */
  ships: string | null;
  view: ModuleView;
};

export function StudentHomePage() {
  const { session, status: infoStatus, refresh: refreshInfo } = useStudentInfo();
  const progress = useStudentProgress();

  const scope = useMemo(
    () =>
      session
        ? studentScope({ grade: session.grade, activeProjectId: session.projectId, unlocked: session.unlocked })
        : null,
    [session],
  );

  const cards = useMemo<ModuleCardData[]>(() => {
    if (!scope) return [];
    const out: ModuleCardData[] = [];
    for (const id of scope.modules) {
      const manifest = getModuleManifest(id);
      if (!manifest) continue;
      const view = moduleView(manifest, { audience: "student", scope, progress: progress.of });
      const overlay = trackOfModule(id)?.modules.find((m) => m.moduleId === id);
      out.push({
        moduleId: id,
        position: out.length + 1,
        title: getModule(id)?.title ?? manifest.title,
        ships: scope.voice === "young" ? null : (overlay?.ships ?? null),
        view,
      });
    }
    return out;
  }, [scope, progress.of]);

  // Paid children only. Teachers and demo children go back to "/" (App.tsx
  // sends each to their own front door), per the SPEC §2 route table.
  if (!session || session.type !== "paid" || !scope) return <Navigate to="/" replace />;

  const views = cards.map((c) => c.view);
  // The room's opening order (P-29): its active lesson and unlocked[] from /hello.
  const cta = homeCta(views, { active: session.projectId, unlocked: session.unlocked });
  const voice = scope.voice;
  const offline = infoStatus === "offline" || progress.status === "offline";
  const refreshAll = () => Promise.all([refreshInfo(), progress.refresh()]).then(() => undefined);
  const curriculum = scope.curriculumId ? getCurriculum(scope.curriculumId) : undefined;
  const tint = (scope.curriculumId && CURRICULUM_TINT[scope.curriculumId]) || "var(--ctp-mauve)";
  const featured = cta ? cards.find((c) => c.moduleId === cta.moduleId) : undefined;
  const backdrop = featured ? trackOfModule(featured.moduleId)?.backdrop : undefined;

  return (
    <div className="sd-root sh-root" data-voice={voice} style={{ "--track-color": tint } as CSSProperties}>
      {backdrop && <div className="sd-bg" style={{ backgroundImage: `url(${backdrop})` }} aria-hidden />}
      <div className="sd-wrap">
        <Header
          firstName={session.firstName}
          voice={voice}
          curriculumTitle={curriculum?.title ?? null}
          cards={cards}
          waiting={cta !== null && cta.kind !== "replay"}
        />

        {offline && (
          <div className="sh-offline" role="status">
            <span>{COPY.offline}</span>
            <Btn size="sm" onClick={() => void refreshAll()}>
              {COPY.tryAgain}
            </Btn>
          </div>
        )}

        {cards.length === 0 || !cta || !featured ? (
          <section className="sd-panel sh-empty" aria-label="Your lessons">
            <p>{COPY.empty}</p>
            <Btn variant="primary" size="lg" onClick={() => void refreshAll()}>
              {COPY.checkAgain}
            </Btn>
          </section>
        ) : (
          <>
            {/* With a grid, the featured card says "You are here"; the band
             *  does not say it a second time (one accent per screen). */}
            <FeaturedBand card={featured} cta={cta} voice={voice} pill={cards.length < 2} isOpen={scope.isOpen} />
            {cards.length >= 2 && (
              <section aria-label="Your modules">
                <div className={`sd-grid sh-grid${cards.length % 2 === 1 ? " odd" : ""}`}>
                  {cards.map((c) => (
                    <ModuleCard key={c.moduleId} card={c} state={cardState(c.view, cta)} begun={ctaBegun(cta)} isOpen={scope.isOpen} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Header({
  firstName,
  voice,
  curriculumTitle,
  cards,
  waiting,
}: {
  firstName: string;
  voice: Voice;
  curriculumTitle: string | null;
  cards: ModuleCardData[];
  /** A lesson waits (Continue or Start), so "Ready for your next lesson?" is true. */
  waiting: boolean;
}) {
  const totals = homeTotals(cards.map((c) => c.view));
  return (
    <header className="sh-head">
      <div className="sd-eyebrow">{curriculumTitle ? `ClassLab · ${curriculumTitle}` : "ClassLab"}</div>
      {/* The waving hand is the one emoji on an .sd page (SPEC §3 rules), OS-native. */}
      <h1 className="sd-greet">
        {firstName ? `Hey, ${firstName}` : "Hey there"} <span aria-hidden>👋</span>
      </h1>
      {voice === "young" ? (
        waiting && <p className="sd-sub sh-ready">{COPY.ready}</p>
      ) : (
        cards.length > 0 && (
          <>
            <p className="sd-sub">
              {plural(cards.length, "module")} · {plural(totals.total, "lesson")}
            </p>
            <div className="sd-counters">
              <span>
                {totals.done} <span className="den">of {plural(totals.total, "lesson")}</span>
              </span>
              {/* "{s} of {k} on my wall" waits for the portfolio (E22). */}
            </div>
          </>
        )
      )}
    </header>
  );
}

/** The featured module: art, the Ships line, one bar, and the page's only primary action. */
function FeaturedBand({
  card,
  cta,
  voice,
  pill,
  isOpen,
}: {
  card: ModuleCardData;
  cta: HomeCta;
  voice: Voice;
  /** No grid below (one module): the band carries the state pill, the way to
   *  the module page and the final-piece chip itself (QA1-01). */
  pill: boolean;
  isOpen: (projectId: string) => boolean;
}) {
  const v = card.view;
  const lesson = cta.lesson;
  const thumb = lesson?.thumbnail ?? v.lessons.find((l) => l.href && l.thumbnail)?.thumbnail ?? null;
  const active = cta.kind !== "replay";
  const begun = ctaBegun(cta);
  // P-29: a newer lesson the child has not begun yet reads as "New".
  const fresh = cta.kind === "new" && !begun;
  const counts = v.counts;
  const countText = `${counts.done} of ${plural(counts.total, "lesson")}`;
  return (
    <section
      className={`sd-band sh-band${cta.kind === "replay" ? " is-next is-rest" : !begun ? " is-next" : ""}`}
      aria-label="Your module"
    >
      <div className={`sd-band-art${thumb ? "" : " sh-art-block"}`} style={thumb ? { backgroundImage: `url(${tileFor(thumb)})` } : undefined}>
        {active && pill && (
          <Pill state={begun ? "inprogress" : "next"}>
            {begun ? COPY.card.inprogress : fresh ? COPY.newPill : COPY.card.next}
          </Pill>
        )}
      </div>
      <div className="sd-band-body">
        <div className="sd-eyebrow">Module {pad2(card.position)}</div>
        {/* The title is the way to the module page (every lesson in it). */}
        <h2>
          <Link to={`/modules/${card.moduleId}`} className="sh-band-title">
            {card.title}
          </Link>
        </h2>
        {card.ships && (
          <p className="sd-ships">
            <b>Ships:</b> {card.ships}
          </p>
        )}
        <div className="sd-progress-line">
          <Bar pct={counts.total ? counts.done / counts.total : 0} green={v.finished} label={countText} valueText={countText} />
          <span>
            {counts.done} <span className="den">of {plural(counts.total, "lesson")}</span>
          </span>
        </div>
        {active && lesson ? (
          <p className="sd-next">
            <b>{begun ? "Now:" : fresh ? "New:" : "Next:"}</b> Lesson {lesson.n} · {lesson.title}
          </p>
        ) : (
          <p className="sd-next">{COPY.doneLine}</p>
        )}
        {pill && <FinalChip moduleId={card.moduleId} isOpen={isOpen} />}
      </div>
      <div className="sd-band-resume">
        <div className="sd-resume-k">
          {cta.kind === "replay" ? COPY.doneForNow : fresh && lesson ? COPY.newOpen(lesson.n) : begun ? COPY.pickUp : COPY.startHere}
        </div>
        {lesson && (
          <div className="sd-resume-t">
            Lesson {lesson.n} · {lesson.title}
          </div>
        )}
        {voice !== "young" && lesson && active && <StepLine lesson={lesson} />}
        <BandAction cta={cta} />
        {/* P-29: the older unfinished lesson stays one tap away, as a text link. */}
        {cta.kind === "new" && cta.also.lesson.href && (
          <Link
            to={cta.also.lesson.href}
            className="sh-also"
            aria-label={`${cta.also.kind === "continue" ? COPY.finish(cta.also.lesson.n) : COPY.startOlder(cta.also.lesson.n)}, ${cta.also.lesson.title}`}
          >
            {cta.also.kind === "continue" ? COPY.finish(cta.also.lesson.n) : COPY.startOlder(cta.also.lesson.n)}
          </Link>
        )}
        {/* A quiet text link, never a second button: the band keeps one action. */}
        <Link to={`/modules/${card.moduleId}`} className="sh-all">
          {COPY.allLessons}
        </Link>
      </div>
    </section>
  );
}

function StepLine({ lesson }: { lesson: LessonRowView }) {
  if (lesson.step && lesson.taskCount) {
    return (
      <div className="sd-resume-s">
        Step {lesson.step} of {lesson.taskCount}
      </div>
    );
  }
  return lesson.taskCount ? <div className="sd-resume-s">{plural(lesson.taskCount, "step")}</div> : null;
}

function BandAction({ cta }: { cta: HomeCta }) {
  const lesson = cta.lesson;
  if (cta.kind === "replay") {
    // Neutral, never the gradient: nothing new is waiting.
    return lesson?.href ? (
      <Btn to={lesson.href} size="lg">
        Replay Lesson {lesson.n}
      </Btn>
    ) : null;
  }
  return (
    <Btn to={cta.lesson.href ?? `/modules/${cta.moduleId}`} variant="primary" size="lg" pulse>
      {ctaBegun(cta) ? COPY.continue : COPY.start}
    </Btn>
  );
}

/** The band's lesson is already started (Continue, not Start). */
function ctaBegun(cta: HomeCta): boolean {
  return cta.kind === "continue" || (cta.kind === "new" && cta.lesson.state === "inprogress");
}

/** One module. The card is the link; its footer button is a label inside it,
 *  never a second primary action (the band owns that).
 *
 *  Final-piece chip (SPEC §2 links, §3.1): only with the portfolio on
 *  (portfolioEnabled(): `pnpm demo` today, off in production until PR-5/6) and
 *  only when the module's final is "ready" (a published slot lesson with a
 *  capstone marker). It links to the child's /portfolio, so it sits beside the
 *  card link, never inside it (no nested links). Its state is the capstone's
 *  open or locked state only: lib/portfolio exports no piece-state helper, and
 *  the chip never guesses one. */
function ModuleCard({
  card,
  state,
  begun,
  isOpen,
}: {
  card: ModuleCardData;
  state: CardState;
  /** The band's lesson is started: the "current" card says what the band says. */
  begun: boolean;
  isOpen: (projectId: string) => boolean;
}) {
  const v = card.view;
  const kit = KIT_STATE[state];
  const action =
    state === "current"
      ? begun
        ? COPY.continue
        : COPY.start
      : state === "inprogress"
        ? COPY.continue
        : state === "next"
          ? COPY.start
          : COPY.open;
  const actionTone = state === "next" ? " amber" : state === "current" || state === "inprogress" ? "" : " purple";
  const ready = readyFinal(card.moduleId);
  return (
    <div className="sh-cell">
    <Link
      to={`/modules/${card.moduleId}`}
      className={`sd-card is-${state === "current" ? "current" : kit} sh-card-${state}${ready ? " has-final" : ""}`}
      aria-label={`Module ${card.position}, ${card.title}, ${COPY.card[state]}, ${v.counts.done} of ${plural(v.counts.total, "lesson")}`}
    >
      <div className="sd-card-top">
        <NumBadge n={pad2(card.position)} state={kit} current={state === "current"} />
        <Pill state={kit}>{COPY.card[state]}</Pill>
      </div>
      <h3>{card.title}</h3>
      {card.ships && (
        <p className="sd-ships">
          <b>Ships:</b> {card.ships}
        </p>
      )}
      <div className="sd-card-foot">
        <Bar
          pct={v.counts.total ? v.counts.done / v.counts.total : 0}
          green={state === "finished"}
          label={`${v.counts.done} of ${plural(v.counts.total, "lesson")}`}
          valueText={`${v.counts.done} of ${plural(v.counts.total, "lesson")}`}
        />
        <span className="frac">
          {v.counts.done}
          <span className="den">/{v.counts.total}</span>
        </span>
        <span className={`sd-btn sm${actionTone}`}>{action}</span>
      </div>
    </Link>
      {ready && <FinalChip moduleId={card.moduleId} isOpen={isOpen} className="sh-final" />}
    </div>
  );
}

/** The module's final piece, only with the portfolio on and a "ready" final. */
function readyFinal(moduleId: string) {
  const final = portfolioEnabled() ? finalLessonOf(moduleId) : null;
  return final?.status === "ready" ? final : null;
}

/** Final-piece chip: links to the child's /portfolio. Its state is the
 *  capstone's open or locked state only (see ModuleCard). */
function FinalChip({ moduleId, isOpen, className }: { moduleId: string; isOpen: (projectId: string) => boolean; className?: string }) {
  const ready = readyFinal(moduleId);
  if (!ready) return null;
  const open = isOpen(ready.projectId);
  return (
    <Link
      to={`/portfolio#${ready.projectId}`}
      className={`sd-chip quiet${className ? ` ${className}` : " sh-band-final"}`}
      aria-label={`Final piece, Lesson ${ready.n}, ${open ? "open" : "locked"}. Open my portfolio`}
    >
      {`Final piece: Lesson ${ready.n}${open ? "" : " · Locked"}`}
    </Link>
  );
}
