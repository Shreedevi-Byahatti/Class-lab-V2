/**
 * /home: the paid child's Projects page, built to the CodeAI Studio design
 * sheet frame 01 (docs/student-home-portfolio/design-system/sheet-00.webp,
 * sheet-text.txt:21-65, 186-221). Suneet, 2026-10-29: "match the design
 * exactly, restore everything". That reverses the SPEC v2 removals (D10, D12,
 * D13): the "classes" wording and class numbers, the full track grid with
 * YOU ARE HERE / UP NEXT / LOCKED cards, the products-shipped counter, the
 * filter chips and the lab-bench backdrop are back.
 *
 * Regions (sheet anatomy): header + counters + filter chips, featured band,
 * track header, module grid. Every number is real data:
 *   - the track, its module numbers, class ranges, Ships lines and placeholder
 *     modules: data/tracks/*.json through lib/moduleSheet studentTrackView;
 *   - lessons done, the band's lesson and step: lib/modules moduleView over
 *     the modules the room opened (studentScope), with the room's opening
 *     order for P-29 (lib/studentHome homeCta);
 *   - products shipped: a module's capstone slot that is ready and done
 *     (moduleData finalLessonOf).
 *
 * P-29 (Suneet): when the teacher opened a lesson newer than the unfinished
 * one, the band leads with it ("New: Lesson 6 is open") and keeps "Finish
 * Lesson 5" one tap away in the pick-up block.
 *
 * Follows the child's theme (light, dark, vibe): an .sd-root page reading the
 * role tokens in styles/studio-tokens.css. The sheet is dark-only; light and
 * vibe keep the same layout through the tokens. Page styles: ./studentHome.css.
 *
 * Demo students and teachers never render this page: App.tsx routes them away.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, Navigate } from "react-router-dom";
import { useStudentInfo } from "@/hooks/useStudentInfo";
import { useStudentProgress } from "@/hooks/useStudentProgress";
import { getCurriculum, getModule } from "@/lib/catalog";
import { moduleView, studentScope, type LessonRowView, type ModuleView } from "@/lib/modules";
import { getModuleManifest, studentTrackViewFor } from "@/lib/moduleData";
import { lessonClassNumber, type TrackCard } from "@/lib/moduleSheet";
import {
  bandNextLine,
  homeCta,
  homeSubline,
  lessonRef,
  shipsLine,
  trackButton,
  trackPill,
  type HomeCta,
  type TrackPill,
} from "@/lib/studentHome";
import { tileFor, tintOfTrack } from "@/lib/lessonArt";
import { ArtTile, Bar, Btn, LockIcon } from "@/components/modules/DashboardKit";
import "./studioDashboard.css";
import "./studentHome.css";

/** Every word this page says to a child that is not data. */
const COPY = {
  product: "CodeAI Studio",
  pickUp: "Pick up where you left off",
  startHere: "Start here",
  doneForNow: "Done for now",
  teacherNext: "Your teacher opens the next class.",
  continueModule: "Continue module",
  startModule: "Start module",
  replay: "Replay",
  /** P-29: a lesson the teacher opened after the one in progress. */
  newOpen: (n: number) => `New: Lesson ${n} is open`,
  finish: (n: number) => `Finish Lesson ${n}`,
  startOlder: (n: number) => `Start Lesson ${n}`,
  empty: "Your teacher opens your first lesson in class.",
  checkAgain: "Check again",
  offline: "Can't reach ClassLab right now. Showing what this iPad saved.",
  tryAgain: "Try again",
  inProgress: "In progress",
};

type Filter = "all" | "progress";

export function StudentHomePage() {
  const { session, status: infoStatus, refresh: refreshInfo } = useStudentInfo();
  const progress = useStudentProgress();
  const [filter, setFilter] = useState<Filter>("all");
  const [preview, setPreview] = useState<TrackCard | null>(null);

  const scope = useMemo(
    () =>
      session
        ? studentScope({ grade: session.grade, activeProjectId: session.projectId, unlocked: session.unlocked })
        : null,
    [session],
  );

  // One student view per module the room opened (the band's source).
  const views = useMemo<ModuleView[]>(() => {
    if (!scope) return [];
    const out: ModuleView[] = [];
    for (const id of scope.modules) {
      const manifest = getModuleManifest(id);
      if (manifest) out.push(moduleView(manifest, { audience: "student", scope, progress: progress.of }));
    }
    return out;
  }, [scope, progress.of]);

  // The room's opening order (P-29): its active lesson and unlocked[] from /hello.
  const cta = useMemo(
    () => (session && views.length ? homeCta(views, { active: session.projectId, unlocked: session.unlocked }) : null),
    [session, views],
  );

  // The whole track (frame 01's grid, counters, chips). The band's module is
  // the grid's "You are here", so the two never disagree.
  const track = useMemo(
    () =>
      scope
        ? studentTrackViewFor(scope.curriculumId, scope, progress.of, {
            currentModuleId: cta && cta.kind !== "replay" ? cta.moduleId : null,
          })
        : null,
    [scope, progress.of, cta],
  );

  // Paid children only. Teachers and demo children go back to "/" (App.tsx
  // sends each to their own front door), per the SPEC §2 route table.
  if (!session || session.type !== "paid" || !scope || !track) return <Navigate to="/" replace />;

  const offline = infoStatus === "offline" || progress.status === "offline";
  const refreshAll = () => Promise.all([refreshInfo(), progress.refresh()]).then(() => undefined);
  const curriculum = scope.curriculumId ? getCurriculum(scope.curriculumId) : undefined;
  const trackTitle = track.track?.title ?? curriculum?.title ?? "ClassLab";
  const gradeBand = track.track?.gradeBand ?? curriculum?.gradeBand ?? null;
  const featuredView = cta ? views.find((v) => v.moduleId === cta.moduleId) : undefined;
  const featuredCard = cta ? (track.modules.find((m) => m.moduleId === cta.moduleId) ?? null) : null;
  const shown = filter === "progress" ? track.modules.filter((m) => m.inCatalog && m.started && !m.finished) : track.modules;
  const nextCard = featuredCard
    ? (track.modules.slice(track.modules.indexOf(featuredCard) + 1).find((m) => !m.finished && !m.shipped) ?? null)
    : null;

  return (
    // .sd-sheet: the sheet's canvas (--page-bg = --frame-bg, #14131f in dark).
    <div className="sd-root sd-sheet sh-root" data-voice={scope.voice} style={{ "--track-color": tintOfTrack(track.track, scope.curriculumId) } as CSSProperties}>
      <div className="sd-backdrop-host sh-page">
        {/* The sheet's lab bench (client/public/home-backdrop.webp), anchored
         *  to the foot of the page behind the grid: the shared .sd-backdrop
         *  (studio-kit.css), as on the module page. Decorative. */}
        <div className="sd-backdrop" aria-hidden />
        <div className="sd-wrap sh-wrap">
          <header className="sh-head">
            <div className="sh-head-l">
              <div className="sd-eyebrow sh-eyebrow">
                {[COPY.product, gradeBand ? `Grades ${gradeBand}` : null, `${trackTitle} track`].filter(Boolean).join(" · ")}
              </div>
              {/* The waving hand is the page's one emoji, OS-native, outside the gradient text. */}
              <h1 className="sh-greet">
                <span className="sh-grad">{session.firstName ? `Hey, ${session.firstName}` : "Hey there"}</span>{" "}
                <span aria-hidden>👋</span>
              </h1>
              {track.modules.length > 0 && (
                <>
                  <p className="sh-sub">
                    {homeSubline({ modules: track.modules.length, classes: track.classes.total, products: track.products.total })}
                  </p>
                  <div className="sh-counters">
                    <span>
                      {track.classes.done} <span className="den">of {track.classes.total} classes</span>
                    </span>
                    <span className="sh-divider" aria-hidden />
                    <span>
                      {track.products.shipped} <span className="den">of {track.products.total} products shipped</span>
                    </span>
                  </div>
                </>
              )}
            </div>
            {track.modules.length > 0 && (
              <div className="sh-chips" role="group" aria-label="Show modules">
                <button type="button" className="sh-fchip" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                  {trackTitle} · {track.modules.length}
                </button>
                <button
                  type="button"
                  className="sh-fchip"
                  aria-pressed={filter === "progress"}
                  disabled={track.inProgress === 0}
                  onClick={() => setFilter(filter === "progress" ? "all" : "progress")}
                >
                  <i className="sh-fchip-dot" aria-hidden />
                  {COPY.inProgress} · {track.inProgress}
                </button>
              </div>
            )}
          </header>

          {offline && (
            <div className="sh-offline" role="status">
              <span>{COPY.offline}</span>
              <Btn size="sm" onClick={() => void refreshAll()}>
                {COPY.tryAgain}
              </Btn>
            </div>
          )}

          {!cta || !featuredView ? (
            <section className="sd-panel sh-empty" aria-label="Your lessons">
              <p>{COPY.empty}</p>
              <Btn variant="primary" size="lg" onClick={() => void refreshAll()}>
                {COPY.checkAgain}
              </Btn>
            </section>
          ) : (
            <FeaturedBand view={featuredView} card={featuredCard} cta={cta} trackTitle={trackTitle} next={nextCard} />
          )}

          {track.modules.length > 0 && (
            <section aria-label={`${trackTitle} modules`}>
              <div className="sd-track sh-track">
                <span className="dot" aria-hidden />
                <span className="label">{trackTitle}</span>
                <span className="count">
                  {track.modules.length} {track.modules.length === 1 ? "module" : "modules"} ·{" "}
                  {track.classRange ? `classes ${track.classRange[0]}-${track.classRange[1]}` : `${track.classes.total} classes`}
                </span>
                <span className="rule" aria-hidden />
              </div>
              <div className={`sh-grid${shown.length % 2 === 1 ? " odd" : ""}`}>
                {shown.map((c, i) => (
                  <ModuleCard key={c.key} card={c} position={i + 1} onPreview={setPreview} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
      {preview && <PreviewDialog card={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}

/** The state pill, drawn: dot, tick, ring or SVG lock, never an emoji. */
function StatePill({ pill }: { pill: TrackPill }) {
  return (
    <span className={`sh-pill ${pill.tone}`}>
      {pill.mark === "dot" && <i className="sh-pill-dot" aria-hidden />}
      {pill.mark === "ring" && <i className="sh-pill-ring" aria-hidden />}
      {pill.mark === "tick" && <span aria-hidden>✓</span>}
      {pill.mark === "lock" && <LockIcon />}
      {pill.label}
    </span>
  );
}

function PlayIcon() {
  return (
    <svg className="sh-play" viewBox="0 0 10 12" aria-hidden>
      <path d="M1 1.2v9.6c0 .5.5.8.9.5l7.4-4.8c.4-.3.4-.8 0-1.1L1.9.6C1.5.4 1 .7 1 1.2Z" fill="currentColor" />
    </svg>
  );
}

/** The featured module: art 300 · copy · resume column behind a hairline,
 *  which owns the page's one primary action (sheet anatomy 2). */
function FeaturedBand({
  view,
  card,
  cta,
  trackTitle,
  next,
}: {
  view: ModuleView;
  card: TrackCard | null;
  cta: HomeCta;
  trackTitle: string;
  next: TrackCard | null;
}) {
  const lesson = cta.lesson;
  const active = cta.kind !== "replay";
  const begun = ctaBegun(cta);
  // P-29: a newer lesson the child has not begun yet reads as "New".
  const fresh = cta.kind === "new" && !begun;
  const counts = view.counts;
  const title = getModule(view.moduleId)?.title ?? view.manifest.title;
  const thumb = lesson?.thumbnail ?? view.lessons.find((l) => l.href && l.thumbnail)?.thumbnail ?? null;
  const art = card?.art ?? thumb;
  const ref = (l: LessonRowView) => lessonRef(l.n, lessonClassNumber(view.moduleId, l.n));
  const countText = `${counts.done} of ${counts.total} classes`;
  const pill: TrackPill | null = !active
    ? card?.shipped
      ? { label: "Shipped", tone: "done", mark: "tick" }
      : null
    : begun
      ? { label: "In progress", tone: "progress", mark: "dot" }
      : fresh
        ? { label: "New", tone: "new", mark: null }
        : { label: "Up next", tone: "next", mark: null };
  const nextLine = bandNextLine(view.lessons, active && lesson ? lesson.n : null, next ? { n: next.n, title: next.title } : null);
  const moduleStarted = view.lessons.some((l) => l.state === "done" || l.state === "inprogress");
  return (
    <section className={`sd-band sh-band${active ? "" : " is-rest"}`} aria-label="Your module">
      <div className="sd-band-art sh-band-art">
        {art ? <span className="sh-band-img" style={{ backgroundImage: `url(${tileFor(art)})` }} /> : <ArtTile fill size="lg" lessonN={lesson?.n ?? null} />}
        {pill && <StatePill pill={pill} />}
      </div>
      <div className="sd-band-body sh-band-body">
        <div className="sd-eyebrow sh-eyebrow">
          {[card?.n != null ? `Module ${card.n}` : null, trackTitle !== title ? trackTitle : null, card?.classesLabel ?? null]
            .filter(Boolean)
            .join(" · ") || trackTitle}
        </div>
        {/* The title is the way to the module page (every class in it). */}
        <h2>
          <Link to={`/modules/${view.moduleId}`} className="sh-band-title">
            {title}
          </Link>
        </h2>
        {card?.ships && (
          <p className="sd-ships sh-ships">
            <b>Ships:</b> {shipsLine(card.ships, "band")}
          </p>
        )}
        <div className="sh-progress">
          <Bar pct={counts.total ? counts.done / counts.total : 0} green={view.finished} label={countText} valueText={countText} />
          <span>
            {counts.done} <span className="den">of {counts.total} classes</span>
          </span>
        </div>
        {nextLine && <p className="sh-next">{nextLine}</p>}
      </div>
      <div className="sd-band-resume sh-resume">
        <div className="sh-resume-k">
          {!active ? COPY.doneForNow : fresh && lesson ? COPY.newOpen(lesson.n) : begun ? COPY.pickUp : COPY.startHere}
        </div>
        {lesson && (
          <div className="sh-resume-t">
            {ref(lesson)} · {lesson.title}
          </div>
        )}
        {active && lesson ? <StepLine lesson={lesson} /> : <div className="sh-resume-s">{COPY.teacherNext}</div>}
        {active ? (
          <Btn to={cta.lesson?.href ?? `/modules/${cta.moduleId}`} variant="primary" pulse className="sh-cta">
            <PlayIcon />
            {moduleStarted ? COPY.continueModule : COPY.startModule}
          </Btn>
        ) : (
          // Neutral, never the gradient: nothing new is waiting.
          lesson?.href && (
            <Btn to={lesson.href} className="sh-cta">
              {COPY.replay} {ref(lesson)}
            </Btn>
          )
        )}
        {/* P-29: the older unfinished lesson stays one tap away, as a text link. */}
        {cta.kind === "new" && cta.also.lesson.href && (
          <Link to={cta.also.lesson.href} className="sh-also">
            {cta.also.kind === "continue" ? COPY.finish(cta.also.lesson.n) : COPY.startOlder(cta.also.lesson.n)}
          </Link>
        )}
      </div>
    </section>
  );
}

function StepLine({ lesson }: { lesson: LessonRowView }) {
  if (lesson.step && lesson.taskCount) {
    return (
      <div className="sh-resume-s">
        Step {lesson.step} of {lesson.taskCount}
      </div>
    );
  }
  return lesson.taskCount ? <div className="sh-resume-s">{lesson.taskCount} {lesson.taskCount === 1 ? "step" : "steps"}</div> : null;
}

/** The band's lesson is already started (Continue, not Start). */
function ctaBegun(cta: HomeCta): boolean {
  return cta.kind === "continue" || (cta.kind === "new" && cta.lesson.state === "inprogress");
}

/** One track module (sheet ModuleCard). A catalog module is a link to its
 *  page, with its button drawn inside as a label; a placeholder module has
 *  no page, so its "Preview" is a real button that opens the preview. Locked
 *  cards swap the whole footer for the unlock sentence. */
function ModuleCard({ card, position, onPreview }: { card: TrackCard; position: number; onPreview: (c: TrackCard) => void }) {
  const pill = trackPill(card);
  const btn = trackButton(card);
  const locked = card.state === "locked";
  const number = card.numberLabel ?? String(position).padStart(2, "0");
  const frac = `${card.lessons.done} of ${card.lessons.total} classes`;
  const label = [`Module ${card.n ?? position}`, card.title, pill.label, locked ? card.unlockLabel : frac].filter(Boolean).join(", ");
  const tone = card.state === "current" ? "current" : card.state === "up-next" ? "next" : locked ? "locked" : card.state === "shipped" || card.state === "done" ? "done" : "todo";
  const body = (
    <>
      <div className="sh-card-top">
        <span className={`sh-num${locked ? " locked" : ""}`} aria-hidden>
          {number}
        </span>
        <StatePill pill={pill} />
        <span className="sp" />
        {card.classesLabel && <span className="sh-card-classes">{card.classesLabel}</span>}
      </div>
      <h3>{card.title}</h3>
      {card.ships && (
        <p className="sh-card-ships">
          <b>Ships:</b> {shipsLine(card.ships, "card")}
        </p>
      )}
      {locked ? (
        card.unlockLabel && <div className="sh-unlock">{card.unlockLabel}</div>
      ) : (
        <div className="sh-card-foot">
          <Bar
            pct={card.lessons.total ? card.lessons.done / card.lessons.total : 0}
            green={card.state === "shipped" || card.state === "done"}
            label={frac}
            valueText={frac}
          />
          <span className="frac">
            {card.lessons.done}
            <span className="den">/{card.lessons.total}</span>
          </span>
          {btn &&
            (card.href ? (
              <span className={`sh-btn ${btn.tone}`}>{btn.label}</span>
            ) : (
              <button type="button" className={`sh-btn ${btn.tone}`} onClick={() => onPreview(card)} aria-label={`${btn.label} ${card.title}`}>
                {btn.label}
              </button>
            ))}
        </div>
      )}
    </>
  );
  const cls = `sh-card is-${tone}`;
  return card.href ? (
    <Link to={card.href} className={cls} aria-label={label}>
      {body}
    </Link>
  ) : (
    <div className={cls} role="group" aria-label={label}>
      {body}
    </div>
  );
}

/** "Preview" on a module that has no page yet (a track placeholder such as
 *  Directing AI): what the track says about it, nothing invented. */
function PreviewDialog({ card, onClose }: { card: TrackCard; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Open as a modal (focus trap, Esc closes). No close() in a cleanup: that
  // fires "close" and would unmount it again under StrictMode's double effect;
  // removing the element is enough.
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal?.();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sh-preview"
      aria-labelledby="sh-preview-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sd-eyebrow sh-eyebrow">
        {[card.n != null ? `Module ${card.n}` : null, card.classesLabel].filter(Boolean).join(" · ")}
      </div>
      <h2 id="sh-preview-title">{card.title}</h2>
      {card.ships && (
        <p className="sd-ships sh-ships">
          <b>Ships:</b> {shipsLine(card.ships, "band")}
        </p>
      )}
      {card.unlockAfter != null && <p className="sh-next">Unlocks after Module {card.unlockAfter}. Your teacher opens its first class.</p>}
      <Btn onClick={onClose} className="sh-preview-close">
        Close
      </Btn>
    </dialog>
  );
}
