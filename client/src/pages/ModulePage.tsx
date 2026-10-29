/**
 * /modules/:moduleId: one module, for a paid student or for a teacher
 * (SPEC §3.2, WP3). Built to the CodeAI Studio sheet (frame 02, module detail)
 * and following the app theme (light, dark, vibe): every colour in
 * modulePage.css is a theme token.
 *
 * Who sees what
 *   - Paid student: only modules in studentScope().modules (each holds at least
 *     one lesson the room opened, D12). Rows are the room's schedule: open rows
 *     link to the lesson, locked rows say "Your teacher opens this one" and
 *     link nowhere. The ONE gradient action is the resume block's
 *     Start/Continue lesson.
 *   - Demo student: /projects (unchanged).
 *   - Teacher or admin: every module, with ready and teacher-preview rows
 *     opening the lesson. No resume block, so no gradient action.
 *
 * Access rule (D11, approved with its reversal clause; replaces the rule from
 * 70f79422 that kept every student off this page): a paid student may open
 * /modules/:id only for a module in studentScope().modules; anything else goes
 * to /home. The room still decides what is open: scope comes only from the
 * room's unlocked lessons, locked rows have no link, and the workspace gate
 * (ProjectWorkspacePage) is unchanged. See SPEC §11 D11.
 *
 * Data: lib/modules.ts (moduleView, studentScope, moduleCounts), the capstone
 * slot from lib/moduleData.ts (finalLessonOf), progress from
 * hooks/useStudentProgress (local store merged with the server), the session
 * from hooks/useStudentInfo. The manifest's `subtitle` and `emoji` are never
 * rendered: every subtitle ends in an emoji and two say "classes".
 */
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { getCurriculum, getLesson, getModule } from "@/lib/catalog";
import { isStudentSession } from "@/lib/studentSession";
import { useStudentInfo } from "@/hooks/useStudentInfo";
import { useStudentProgress } from "@/hooks/useStudentProgress";
import {
  classesLabel,
  moduleCounts,
  moduleView,
  pad2,
  studentScope,
  type LessonRowView,
  type ModuleView,
  type SkillView,
  type StudentScope,
  type Voice,
} from "@/lib/modules";
import { finalLessonOf, getModuleManifest } from "@/lib/moduleData";
import { portfolioEnabled } from "@/lib/portfolio/enabled";
import { tileFor, tintOf } from "@/lib/lessonArt";
import { trackOfModule } from "@/data/tracks";
import { ArtTile, stateLabel } from "@/components/modules/DashboardKit";
import "./modulePage.css";

type Audience = "student" | "teacher";

export function ModulePage() {
  const { moduleId = "" } = useParams();
  const isStudent = isStudentSession();
  const { session, status: infoStatus, refresh: refreshInfo } = useStudentInfo();
  const progress = useStudentProgress();
  const manifest = getModuleManifest(moduleId);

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

  // ── guard (SPEC §3.2) ──
  if (isStudent) {
    if (!session || session.type !== "paid") return <Navigate to="/projects" replace />;
    if (!manifest || !view || !scope || !scope.modules.includes(moduleId)) return <Navigate to="/home" replace />;
  } else if (!manifest || !view) {
    return <Navigate to="/projects" replace />;
  }

  const audience: Audience = scope ? "student" : "teacher";
  const voice: Voice = scope?.voice ?? "middle";
  const catalogModule = getModule(moduleId);
  const curriculumId = catalogModule?.curriculum ?? null;
  // Curriculum tint for art with no picture (lib/lessonArt, shared with /home).
  const tint = tintOf(curriculumId);
  const track = trackOfModule(moduleId);
  const overlay = track?.modules.find((m) => m.moduleId === moduleId);
  const band = track?.gradeBand ?? catalogModule?.gradeBand ?? manifest.ageBand;
  // Ships is quoted verbatim from the overlay, never the subtitle as a fallback;
  // hidden for the young voice (D13: Ships for Grades 3-8, hidden for 1-2).
  const ships = audience === "student" && voice === "young" ? null : (overlay?.ships ?? null);
  const firstOpen = view.lessons.find((l) => l.href);
  // The module's own key art (track overlay `art`) when it has one, so the hero
  // never repeats the first row's picture; else the first open lesson's cover.
  // Both go through tileFor(): gen:tiles writes a tile for track art as well.
  const heroSrc = overlay?.art ?? firstOpen?.thumbnail ?? null;
  const heroArt = heroSrc ? tileFor(heroSrc) : null;
  const offline = audience === "student" && (infoStatus === "offline" || progress.status === "offline");

  const eyebrow =
    audience === "student"
      ? `Module ${pad2(scope!.modules.indexOf(moduleId) + 1)}`
      : (curriculumId && getCurriculum(curriculumId)?.title) || "Module";
  const classes = audience === "teacher" && overlay ? classesLabel(overlay) : null;

  return (
    <div className="mp-root" data-voice={voice} style={{ "--track-color": tint } as CSSProperties}>
      <div className="mp-wrap">
        {/* Both go back to "Projects": the child's is /home, the teacher's
         *  /projects (no teacher /modules page yet, R1). */}
        <Link to={audience === "student" ? "/home" : "/projects"} className="mp-back">
          ← Projects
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

        <section className={`mp-hero${audience === "teacher" ? " is-teacher" : ""}`} aria-label={manifest.title}>
          <Art className="mp-hero-art" src={heroArt} size="lg" />
          <div className="mp-hero-body">
            <div className="mp-eyebrow">{eyebrow}</div>
            <h1>{manifest.title}</h1>
            {ships && <p className="mp-hero-desc">{ships}</p>}
            <div className="mp-meta">
              <span>{lessonCountLabel(view)}</span>
              {audience === "teacher" && <span>One class each</span>}
              <span>Grades {band}</span>
              {classes && <span>{classes}</span>}
            </div>
          </div>
          {audience === "student" && <Resume view={view} voice={voice} />}
        </section>

        <div className="mp-cols">
          <section className="mp-panel mp-list" aria-label="Lessons in this module">
            <div className="mp-panel-h">
              <h2>Lessons in this module</h2>
              <span className="n">{lessonCountLabel(view)}</span>
            </div>
            <div className="mp-rows">
              {view.lessons.map((l) => (
                <LessonRow key={l.n} l={l} audience={audience} />
              ))}
            </div>
          </section>

          <aside className="mp-rail" aria-label="About this module">
            <ProgressCard view={view} audience={audience} />
            {view.skills.length > 0 && <SkillsCard skills={view.skills} audience={audience} />}
            {/* "Your final piece" follows portfolioEnabled() (SPEC §9.3): on in
             *  `pnpm demo`, off in production until the portfolio ships. */}
            {audience === "student" && portfolioEnabled() && scope && <FinalPieceCard moduleId={moduleId} scope={scope} />}
            <NextModuleCard moduleId={moduleId} audience={audience} scope={scope} />
          </aside>
        </div>
      </div>
    </div>
  );
}

// ── pieces ────────────────────────────────────────────────────────────────

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

/** One lesson count for the whole page (QA2-11): the counted lessons (the
 *  same denominator as /home), plus the rows that are not counted yet, named.
 *  How AI Works: "9 lessons + final project". */
function lessonCountLabel(view: ModuleView): string {
  const extra = view.lessons.length - view.counts.total;
  const base = plural(view.counts.total, "lesson");
  if (extra <= 0) return base;
  const last = view.lessons[view.lessons.length - 1];
  if (extra === 1 && last?.isProjectSlot) return `${base} + final project`;
  return `${base} + ${extra} coming`;
}

/** Lesson or module art. No art is the designed placeholder (QA3-02): the
 *  curriculum tint, a glyph and, for a lesson, its number. Never a grey box. */
function Art({ className, src, lessonN, size }: { className: string; src: string | null; lessonN?: number; size?: "sm" | "lg" }) {
  return (
    <div className={`${className}${src ? "" : " is-empty"}`} aria-hidden>
      {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : <ArtTile lessonN={lessonN} size={size} />}
    </div>
  );
}

/** The hero's right column (student only). The page's one gradient action. */
function Resume({ view, voice }: { view: ModuleView; voice: Voice }) {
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
        Lesson {cur.n} · {cur.title}
      </div>
      {steps && voice !== "young" && <div className="mp-resume-s">{steps}</div>}
      <Link to={cur.href} className="mp-btn primary lg pulse">
        {going ? "Continue lesson" : "Start lesson"}
      </Link>
    </div>
  );
}

/** Words for a row's state, said once, in the status column. */
function statusOf(l: LessonRowView): { label: string | null; detail: string | null; spoken: string } {
  const steps = l.taskCount ? plural(l.taskCount, "step") : null;
  switch (l.state) {
    case "done":
      return { label: stateLabel("done"), detail: steps, spoken: "done" };
    case "inprogress":
      return {
        label: stateLabel("inprogress", { current: l.current }),
        detail: l.step && l.taskCount ? `Step ${l.step} of ${l.taskCount}` : steps,
        spoken: l.current ? "you are here" : "in progress",
      };
    case "next":
      return { label: stateLabel("next"), detail: steps, spoken: "up next" };
    case "todo":
      return { label: stateLabel("todo"), detail: steps, spoken: "not started" };
    case "locked":
      return { label: stateLabel("locked"), detail: "Your teacher opens this one", spoken: "locked" };
    case "coming":
      return { label: stateLabel("coming"), detail: null, spoken: "coming soon" };
    case "ready":
      return { label: stateLabel("ready"), detail: steps, spoken: "ready" };
    case "teacher-preview":
      // Teacher only (a child sees a teacher-preview lesson as coming soon).
      return { label: null, detail: steps, spoken: "teacher preview" };
  }
}

/** Fixed columns: 30 badge · 92 thumb · title, chip, summary · 170 status · 104 action. */
function LessonRow({ l, audience }: { l: LessonRowView; audience: Audience }) {
  const st = statusOf(l);
  // Exactly one "you are here": the current row the child is part way through.
  const tone = l.current && l.state === "inprogress" ? "current" : l.state;
  const cls = `mp-row is-${tone}${l.current ? " is-pick" : ""}`;

  let action: ReactNode = null;
  if (l.href) {
    if (audience === "teacher") action = <span className="mp-btn sm">Open</span>;
    else if (l.current && l.state === "inprogress") action = <span className="mp-btn sm pink">Continue</span>;
    // The single Up next row is the next action (sheet states table: amber
    // outline, "Start"), whether or not the child is part way through another
    // lesson (QA3-17).
    else if (l.current || l.state === "next") action = <span className="mp-btn sm amber">Start</span>;
    else
      action = (
        <span className="mp-chev" aria-hidden>
          ›
        </span>
      );
  }

  const body = (
    <>
      <span className={`mp-num is-${l.current ? "pick" : l.state}`} aria-hidden>
        {l.n}
      </span>
      <Art className="mp-row-thumb" src={l.thumbnail ? tileFor(l.thumbnail) : null} lessonN={l.n} />
      <div className="mp-row-body">
        <div className="mp-row-title">
          <span>{l.title}</span>
          {l.isProjectSlot ? <span className="mp-chip quiet">Project</span> : <span className="mp-chip">{l.concept}</span>}
        </div>
        {l.summary && <p className="mp-row-sum">{l.summary}</p>}
      </div>
      <div className={`mp-status ${tone}`}>
        <StatusIcon l={l} />
        {st.label !== null ? <span className="lab">{st.label}</span> : <span className="mp-chip quiet">Teacher preview</span>}
        <span className="det">{st.detail ?? ""}</span>
      </div>
      <div className="mp-action">{action}</div>
    </>
  );

  if (l.href) {
    const spoken = [`Lesson ${l.n}`, l.title, st.spoken, st.detail].filter(Boolean).join(", ");
    return (
      <Link to={l.href} className={cls} aria-label={spoken} aria-current={l.current ? "step" : undefined}>
        {body}
      </Link>
    );
  }
  // Locked and coming rows: a plain block, not focusable, no link.
  return <div className={cls}>{body}</div>;
}

function StatusIcon({ l }: { l: LessonRowView }) {
  if (l.state === "inprogress") {
    const p = l.taskCount ? Math.max(0, Math.min(1, l.stepsDone / l.taskCount)) : 0;
    const C = 2 * Math.PI * 10;
    return (
      <svg className="ic mp-ring" viewBox="0 0 26 26" aria-hidden>
        <circle className="track" cx="13" cy="13" r="10" />
        <circle className="fill" cx="13" cy="13" r="10" strokeDasharray={`${p * C} ${C}`} transform="rotate(-90 13 13)" />
      </svg>
    );
  }
  return (
    <span className="ic" aria-hidden>
      {l.state === "done" ? <CheckIcon /> : l.state === "locked" || l.state === "coming" ? <LockIcon /> : null}
    </span>
  );
}

function ProgressCard({ view, audience }: { view: ModuleView; audience: Audience }) {
  const { done, total } = view.counts;
  if (audience === "teacher") {
    return (
      <div className="mp-panel">
        <h3>Module progress</h3>
        <div className="mp-frac">
          <span>{plural(total, "lesson")}</span>
          <span className="dim">{plural(view.steps.total, "step")}</span>
        </div>
      </div>
    );
  }
  const words = `${done} of ${total} lessons`;
  return (
    <div className="mp-panel">
      <h3>Module progress</h3>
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
      <div className="mp-frac">
        <span>{words}</span>
        <span className="dim">
          {view.steps.done} of {view.steps.total} steps
        </span>
      </div>
    </div>
  );
}

/** Authored skills, no tick (X3): a done lesson reads "Tried in Lesson n". */
function SkillsCard({ skills, audience }: { skills: SkillView[]; audience: Audience }) {
  return (
    <div className="mp-panel">
      <h3>Skills you'll build</h3>
      <ul className="mp-skills">
        {skills.map((s) => {
          const tried = audience === "student" && s.tried;
          const spoken =
            audience === "teacher"
              ? `${s.text}, lesson ${s.lesson}`
              : tried
                ? `${s.text}, tried in lesson ${s.lesson}`
                : `${s.text}, lesson ${s.lesson}, not done yet`;
          return (
            <li key={`${s.lesson}-${s.text}`} className={s.dim ? "dim" : tried ? "tried" : ""} aria-label={spoken}>
              <span className="t" aria-hidden>
                {s.text}
              </span>
              <span className="s" aria-hidden>
                {tried ? `Tried in Lesson ${s.lesson}` : `Lesson ${s.lesson}`}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The module's capstone slot, as the child's portfolio sees it (SPEC §3.2, §3.3).
 *  Coming: "Final lesson coming soon". Ready: the capstone's open or locked
 *  state (the room decides, scope.isOpen) and a link to the child's
 *  /portfolio. lib/portfolio exports no piece-state helper, so the card never
 *  claims "on my wall" or "with my teacher": that is the portfolio page's job. */
function FinalPieceCard({ moduleId, scope }: { moduleId: string; scope: StudentScope }) {
  const final = finalLessonOf(moduleId);
  if (!final) return null;
  const open = final.status === "ready" && scope.isOpen(final.projectId);
  return (
    <div className="mp-panel mp-final">
      <h3>Your final piece</h3>
      <div className="mp-final-t">
        Lesson {final.n} · {final.title}
      </div>
      {final.status === "coming" ? (
        <div className="mp-final-s">Final lesson coming soon</div>
      ) : (
        <>
          {!open && (
            <div className="mp-final-s">
              <LockIcon /> Your teacher opens this one
            </div>
          )}
          <Link to={`/portfolio#${final.projectId}`} className="mp-btn sm">
            Open my portfolio
          </Link>
        </>
      )}
    </div>
  );
}

/** Pinned to the rail's bottom edge. Student: the next module in the child's
 *  curriculum (curricula.json order, not scope.modules, so the Locked state is
 *  reachable); open when any of its lessons is open. Teacher: the next module
 *  in this module's own curriculum, never locked. */
function NextModuleCard({
  moduleId,
  audience,
  scope,
}: {
  moduleId: string;
  audience: Audience;
  scope: StudentScope | null;
}) {
  const curriculumId = audience === "student" ? scope?.curriculumId : getModule(moduleId)?.curriculum;
  const ids = (curriculumId && getCurriculum(curriculumId)?.moduleIds) || [];
  const at = ids.indexOf(moduleId);
  const nextId = at >= 0 ? ids[at + 1] : undefined;
  if (!nextId) return null;
  const mod = getModule(nextId);
  const title = getModuleManifest(nextId)?.title ?? mod?.title ?? nextId;
  const total = moduleCounts(nextId, () => false).total;
  const lessonIds = mod?.lessonIds ?? [];
  const thumb = lessonIds.map((id) => getLesson(id)?.thumbnail).find(Boolean) ?? null;
  const art = thumb ? tileFor(thumb) : null;
  const open = audience === "teacher" || lessonIds.some((id) => scope?.isOpen(id));

  const inner = (
    <>
      <div className="head">
        <span className="k">Next module</span>
        {audience === "student" &&
          (open ? (
            <span className="mp-pill next">Up next</span>
          ) : (
            <span className="mp-pill locked">
              <LockIcon /> Locked
            </span>
          ))}
      </div>
      <div className="body">
        <Art className={`art${open ? "" : " is-locked"}`} src={art} />
        <div>
          <div className="t">{title}</div>
          <div className="s">
            {plural(total, "lesson")}
            {audience === "teacher" && mod?.gradeBand ? ` · Grades ${mod.gradeBand}` : ""}
          </div>
        </div>
      </div>
      {!open && <div className="u">Your teacher opens this one</div>}
    </>
  );
  return open ? (
    <Link to={`/modules/${nextId}`} className={`mp-panel mp-nextmod${audience === "student" ? " is-next" : ""}`}>
      {inner}
    </Link>
  ) : (
    <div className="mp-panel mp-nextmod is-locked">{inner}</div>
  );
}

/** Drawn, not typed: no emoji or dingbat glyphs on .sd pages. */
function CheckIcon() {
  return (
    <svg className="mp-glyph" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg className="mp-glyph" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="3" y="7" width="10" height="7" rx="1.8" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}
