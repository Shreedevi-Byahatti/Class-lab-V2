/**
 * /modules — the Modules home: every track the teacher can open, one module
 * featured (the one in progress, else the next one), and a 2-up grid per
 * track where exactly one card says "You are here". Built to the CodeAI
 * Studio design sheet (2026-09-11); see studioDashboard.css for the places
 * it departs from the sheet on purpose.
 *
 * Teacher + admin only for now: students reach paid lessons through a room,
 * never by browsing (same gate as ModulePage).
 */
import { useMemo, type CSSProperties } from "react";
import { Link, Navigate } from "react-router-dom";
import { useStore } from "@/store";
import { isStudentSession } from "@/lib/studentSession";
import { TRACKS } from "@/data/tracks";
import { MODULE_MANIFESTS } from "@/data/modules";
import { classesLabel, homeView, pad2, type TrackModuleView, type TrackView } from "@/lib/modules";
import { Bar, Btn, LockIcon, NumBadge, Pill, stateLabel } from "@/components/modules/DashboardKit";
import "./studioDashboard.css";

const TRACK_COLOR: Record<string, string> = {
  "ai-studio": "var(--purple)",
  "coding-fundamentals": "var(--green)",
};

export function ModulesHomePage() {
  const projects = useStore((s) => s.projects);
  const handle = useStore((s) => s.profile.handle);
  const home = useMemo(() => homeView(TRACKS, MODULE_MANIFESTS, projects), [projects]);
  if (isStudentSession()) return <Navigate to="/projects" replace />;

  const featured = home.featured;
  const featuredTrack = featured ? home.tracks.find((t) => t.modules.includes(featured)) : undefined;
  const backdrop = featuredTrack?.track.backdrop ?? home.tracks.find((t) => t.track.backdrop)?.track.backdrop;

  return (
    <div className="sd-root">
      {backdrop && <div className="sd-bg" style={{ backgroundImage: `url(${backdrop})` }} aria-hidden />}
      <div className="sd-wrap">
        <header>
          <div className="sd-eyebrow">ClassLab · Modules</div>
          <h1 className="sd-greet">Hey, {handle || "coder"} 👋</h1>
          <p className="sd-sub">
            {home.modules} modules, {home.classesTotal} classes, {home.modules} things you ship.
          </p>
          <div className="sd-counters">
            <span>
              {home.classesDone} <span className="den">of {home.classesTotal} classes</span>
            </span>
            <span>
              {home.shipped} <span className="den">of {home.modules} products shipped</span>
            </span>
          </div>
        </header>

        {featured && featuredTrack && <FeaturedBand m={featured} t={featuredTrack} />}

        {home.tracks.map((t) => (
          <TrackSection key={t.track.id} t={t} />
        ))}
      </div>
    </div>
  );
}

/** The active module only: art, the Ships line, one progress bar, and the
 *  page's single primary action. */
function FeaturedBand({ m, t }: { m: TrackModuleView; t: TrackView }) {
  const v = m.view;
  if (!v || !m.moduleId) return null;
  const cur = v.current;
  const inProgress = m.state === "inprogress";
  const art = m.art ?? v.lessons.find((l) => l.thumbnail)?.thumbnail ?? undefined;
  const classNo = m.classes && cur ? m.classes[0] + cur.n - 1 : null;
  const resumeTo = cur?.projectId ? `/projects/${cur.projectId}` : `/modules/${m.moduleId}`;
  const unit = m.classes ? "classes" : "lessons";
  return (
    <section className={`sd-band${inProgress ? "" : " is-next"}`} aria-label="Your module">
      <div className="sd-band-art" style={art ? { backgroundImage: `url(${art})` } : undefined}>
        <Pill state={m.state}>{inProgress ? "In progress" : "Up next"}</Pill>
      </div>
      <div className="sd-band-body">
        <div className="sd-eyebrow">
          Module {pad2(m.n)} · {t.track.title}
          {m.classes ? ` · Classes ${m.classes[0]}-${m.classes[1]}` : ""}
        </div>
        <h2>{m.title}</h2>
        {m.ships ? (
          <p className="sd-ships">
            <b>Ships:</b> {m.ships}
          </p>
        ) : (
          <p className="sd-ships">{v.manifest.subtitle}</p>
        )}
        <div className="sd-progress-line">
          <Bar pct={v.pct} label={`${m.title} progress`} />
          <span>
            {v.done} <span className="den">of {v.total} {unit}</span>
          </span>
        </div>
        {cur && (
          <p className="sd-next">
            <b>{cur.state === "inprogress" ? "Now:" : "Next:"}</b> Lesson {cur.n} · {cur.title}
          </p>
        )}
      </div>
      <div className="sd-band-resume">
        <div className="sd-resume-k">{inProgress ? "Pick up where you left off" : "Start here"}</div>
        {cur && (
          <div className="sd-resume-t">
            {classNo ? `Class ${classNo}` : `Lesson ${cur.n}`} · {cur.title}
          </div>
        )}
        {cur && (
          <div className="sd-resume-s">
            {cur.step && cur.taskCount
              ? `Step ${cur.step} of ${cur.taskCount}`
              : cur.taskCount
                ? `${cur.taskCount} steps · ${cur.minutes ?? 45} min`
                : ""}
          </div>
        )}
        <Btn to={resumeTo} variant="primary" size="lg" pulse>
          {inProgress ? "Continue module" : "Start module"}
        </Btn>
      </div>
    </section>
  );
}

function TrackSection({ t }: { t: TrackView }) {
  const n = t.modules.length;
  const first = t.modules[0]?.classes?.[0];
  const last = t.modules[n - 1]?.classes?.[1];
  const plural = n === 1 ? "module" : "modules";
  const count = first && last ? `${n} ${plural} · classes ${first}-${last}` : `${n} ${plural} · ${t.classesTotal} lessons`;
  return (
    <section aria-label={t.track.title}>
      <div className="sd-track" style={{ "--track-color": TRACK_COLOR[t.track.id] ?? "var(--purple)" } as CSSProperties}>
        <span className="dot" />
        <span className="label">{t.track.title}</span>
        <span className="count">{count}</span>
        <span className="rule" />
      </div>
      <div className={`sd-grid${n === 1 ? " one" : ""}`}>
        {t.modules.map((m) => (
          <ModuleCard key={m.n} m={m} />
        ))}
      </div>
    </section>
  );
}

/** One module. The card is the link; its footer button is a label inside
 *  it, never a second primary action (the band owns that). */
function ModuleCard({ m }: { m: TrackModuleView }) {
  const v = m.view;
  const tone = m.current && m.state === "inprogress" ? "current" : m.state;
  const classes = classesLabel(m);
  const action = m.state === "inprogress" ? "Continue" : m.state === "next" ? "Start" : "Open";
  const actionTone = m.state === "next" ? " amber" : m.state === "done" || m.state === "inprogress" ? "" : " purple";
  const body = (
    <>
      <div className="sd-card-top">
        <NumBadge n={pad2(m.n)} state={m.state} current={m.current} />
        <Pill state={m.state}>{stateLabel(m.state, { current: m.current, module: true })}</Pill>
        <span className="sp" />
        {classes && <span className="sd-card-classes">{classes}</span>}
      </div>
      <h3>{m.title}</h3>
      {m.ships ? (
        <p className="sd-ships">
          <b>Ships:</b> {m.ships}
        </p>
      ) : v ? (
        <p className="sd-ships">{v.manifest.subtitle}</p>
      ) : null}
      {v ? (
        <div className="sd-card-foot">
          <Bar pct={v.pct} green={m.state === "done"} label={`${m.title} progress`} />
          <span className="frac">
            {v.done}
            <span className="den">/{v.total}</span>
          </span>
          <span className={`sd-btn sm${actionTone}`}>{action}</span>
        </div>
      ) : (
        <div className="sd-unlock">
          <LockIcon /> Coming after Module {m.unlockAfter}
        </div>
      )}
    </>
  );
  const cls = `sd-card is-${tone}`;
  return v && m.moduleId ? (
    <Link to={`/modules/${m.moduleId}`} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls} aria-disabled="true">
      {body}
    </div>
  );
}
