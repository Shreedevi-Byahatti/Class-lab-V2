/**
 * /modules/:moduleId — one module: its hero with the resume block, the
 * lesson list in fixed columns (state said once, in the status column), and
 * the rail (progress, what you will learn, the next module pinned to the
 * bottom). Built to the CodeAI Studio design sheet (2026-09-11); see
 * studioDashboard.css for the places it departs from the sheet on purpose.
 *
 * Paid curriculum modules are teacher + admin only: students reach paid
 * lessons via a backend-scheduled room, never by browsing the module page.
 */
import { useMemo } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useStore } from "@/store";
import { isStudentSession } from "@/lib/studentSession";
import { getModuleManifest, MODULE_MANIFESTS } from "@/data/modules";
import { trackOfModule } from "@/data/tracks";
import { moduleView, trackView, pad2, type LessonView, type TrackModuleView } from "@/lib/modules";
import { Bar, Btn, LockIcon, NumBadge, Pill, Ring, stateLabel } from "@/components/modules/DashboardKit";
import "./studioDashboard.css";

export function ModulePage() {
  const { moduleId } = useParams();
  const projects = useStore((s) => s.projects);
  const manifest = moduleId ? getModuleManifest(moduleId) : undefined;
  const view = useMemo(() => (manifest ? moduleView(manifest, projects) : null), [manifest, projects]);
  const track = manifest ? trackOfModule(manifest.id) : undefined;
  const tv = useMemo(() => (track ? trackView(track, MODULE_MANIFESTS, projects) : null), [track, projects]);
  if (!manifest || !view) return <Navigate to="/modules" replace />;
  if (isStudentSession()) return <Navigate to="/projects" replace />;

  const tm = tv?.modules.find((m) => m.moduleId === manifest.id) ?? null;
  const idx = tv && tm ? tv.modules.indexOf(tm) : -1;
  const nextMod = tv && idx >= 0 ? (tv.modules[idx + 1] ?? null) : null;
  const cur = view.current;
  const art = tm?.art ?? view.lessons.find((l) => l.thumbnail)?.thumbnail ?? undefined;
  const minutes = view.lessons.find((l) => l.minutes)?.minutes ?? null;
  const started = view.lessons.some((l) => l.state === "inprogress" || l.state === "done");
  const coming = view.total - view.open;

  return (
    <div className="sd-root">
      {track?.backdrop && <div className="sd-bg" style={{ backgroundImage: `url(${track.backdrop})` }} aria-hidden />}
      <div className="sd-wrap">
        <Link to="/modules" className="sd-back">
          ← Back to modules
        </Link>

        <section className="sd-hero" aria-label={manifest.title}>
          <div className="sd-hero-art" style={art ? { backgroundImage: `url(${art})` } : undefined} />
          <div className="sd-hero-body">
            <div className="sd-eyebrow">
              {tm ? `Module ${pad2(tm.n)}` : "Module"}
              {track ? ` · ${track.title}` : ""}
              {tm?.classes ? ` · Classes ${tm.classes[0]}-${tm.classes[1]}` : ""}
            </div>
            <h1>{manifest.title}</h1>
            <p className="sd-hero-desc">{manifest.subtitle}</p>
            <div className="sd-meta">
              <span>{view.total} lessons</span>
              {minutes && <span>{minutes} min each</span>}
              <span>Grades {manifest.ageBand}</span>
              <span>World: {manifest.world}</span>
            </div>
          </div>
          <div className="sd-hero-resume">
            <div className="sd-resume-k">{started ? "Pick up where you left off" : "Start here"}</div>
            {cur ? (
              <>
                <div className="sd-resume-t">
                  {pad2(cur.n)} · {cur.title}
                </div>
                <div className="sd-resume-s">
                  {cur.step && cur.taskCount
                    ? `Step ${cur.step} of ${cur.taskCount}`
                    : `${cur.taskCount ?? "?"} steps · ${cur.minutes ?? 45} min`}
                </div>
                <Btn to={`/projects/${cur.projectId}`} variant="primary" size="lg" pulse>
                  {cur.state === "inprogress" ? "Continue lesson" : "Start lesson"}
                </Btn>
              </>
            ) : (
              <div className="sd-resume-s">{view.open ? "Every open lesson is done." : "No lessons are open yet."}</div>
            )}
          </div>
        </section>

        <div className="sd-cols">
          <section className="sd-panel" aria-label="Lessons">
            <div className="sd-panel-h">
              <h2>Lessons in this module</h2>
              <span className="n">
                {view.open} ready{coming > 0 ? ` · ${coming} coming` : ""}
              </span>
            </div>
            <div className="sd-rows">
              {view.lessons.map((l) => (
                <LessonRow key={l.n} l={l} />
              ))}
            </div>
          </section>

          <aside className="sd-rail" aria-label="Module progress">
            <div className="sd-panel">
              <h3>Module progress</h3>
              <Bar pct={view.pct} green label="Module progress" />
              <div className="sd-frac">
                <span>
                  {view.done} <span className="dim">/ {view.total} lessons</span>
                </span>
                <span className="dim">
                  {view.stepsDone} / {view.stepsTotal} steps
                </span>
              </div>
            </div>
            <div className="sd-panel">
              <h3>What you will learn</h3>
              <ul className="sd-skills">
                {view.lessons.map((l) => (
                  <li key={l.n} className={l.state === "done" ? "done" : l.state === "coming" ? "coming" : ""}>
                    <span className="tick" aria-hidden>
                      {l.state === "done" ? "✓" : ""}
                    </span>
                    {l.concept}
                  </li>
                ))}
              </ul>
            </div>
            {nextMod && <NextModule m={nextMod} />}
          </aside>
        </div>
      </div>
    </div>
  );
}

/** Fixed columns: 30 badge · 92 thumb · title + chips + summary · 170 status · 104 action.
 *  The status column is a two-row grid with a fixed label row, so every row's
 *  label shares one baseline whether or not a detail line sits under it. */
function LessonRow({ l }: { l: LessonView }) {
  const coming = l.state === "coming";
  const tone = l.current && l.state === "inprogress" ? "current" : l.state;
  const cls = `sd-row is-${tone}`;
  const summary = l.summary?.replace(/^PLACEHOLDER\s*,?\s*/, "");
  const mins = l.minutes ? `${l.minutes} min` : "";
  const detail =
    l.state === "inprogress" && l.step && l.taskCount
      ? `Step ${l.step} of ${l.taskCount}`
      : coming
        ? "Not written yet"
        : mins;
  const action =
    l.state === "inprogress" ? (
      <span className="sd-btn sm">Continue</span>
    ) : l.state === "next" ? (
      <span className="sd-btn sm amber">Start</span>
    ) : l.state === "done" ? (
      <span className="sd-btn sm">Replay</span>
    ) : coming ? null : (
      <span className="sd-chev" aria-hidden>
        ›
      </span>
    );
  const body = (
    <>
      <NumBadge n={l.n} state={l.state} current={l.current} />
      <div className="sd-row-thumb" style={l.thumbnail ? { backgroundImage: `url(${l.thumbnail})` } : undefined} aria-hidden />
      <div className="sd-row-body">
        <div className="sd-row-title">
          <span>{l.title}</span>
          <span className="sd-chip">{l.concept}</span>
          {l.wing && <span className="sd-chip quiet">{l.wing}</span>}
        </div>
        <p className="sd-row-sum">{summary}</p>
      </div>
      <div className={`sd-status ${l.state}`}>
        {l.state === "inprogress" ? (
          <Ring pct={l.taskCount ? l.tasksDone / l.taskCount : 0} />
        ) : (
          <span className="ic" aria-hidden>
            {l.state === "done" ? "✓" : coming ? <LockIcon /> : ""}
          </span>
        )}
        <span className="lab">{stateLabel(l.state)}</span>
        <span className="det">{detail}</span>
      </div>
      <div className="sd-action">{action}</div>
    </>
  );
  return coming || !l.projectId ? (
    <div className={cls} aria-disabled="true">
      {body}
    </div>
  ) : (
    <Link to={`/projects/${l.projectId}`} className={cls}>
      {body}
    </Link>
  );
}

/** Pinned to the rail's bottom edge: what comes after this module, in words. */
function NextModule({ m }: { m: TrackModuleView }) {
  const isComing = m.state === "coming";
  return (
    <div className="sd-panel sd-nextmod">
      <div className="head">
        <span className="k">Next module</span>
        <Pill state={isComing ? "coming" : "todo"}>{isComing ? "Coming soon" : "Up next"}</Pill>
      </div>
      <div className="body">
        <div className="art" style={m.art ? { backgroundImage: `url(${m.art})` } : undefined} aria-hidden />
        <div>
          <div className="k">Module {pad2(m.n)}</div>
          <div className="t">{m.title}</div>
          <div className="s">
            {m.classesTotal} classes{m.classes ? ` · ${m.classes[0]}-${m.classes[1]}` : ""}
          </div>
        </div>
      </div>
      {isComing && (
        <div className="u">
          <LockIcon /> Coming after Module {m.unlockAfter}
        </div>
      )}
    </div>
  );
}
