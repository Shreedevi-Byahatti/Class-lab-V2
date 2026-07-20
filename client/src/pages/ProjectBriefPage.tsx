import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

/**
 * Standalone product brief for a single project. Pulls from the project's
 * JSON definition and renders a presentable, parent/educator-friendly
 * overview: the story, what the kid builds, skills, concepts, tools, the
 * full lesson-by-lesson journey, and (when present) the crew of characters.
 *
 * Designed to stand on its own — a parent could open this link without
 * ever having seen the app, read it once, and understand exactly what
 * their kid is about to do for the next ~45 minutes.
 */

type Crew = { id: string; name: string; emoji: string; tagline: string; voiceLine: string };
type Task = {
  id: string;
  title: string;
  whatYoullLearn?: string;
  conceptIds?: string[];
  introducesConcept?: string;
  estimatedMinutes?: number;
  rescuesFriend?: string;
  instructions?: string;
  theory?: { title?: string; body?: string };
};
type ProjectDef = {
  id: string;
  title: string;
  subtitle: string;
  ageBand: string;
  estimatedMinutes: number;
  thumbnail?: string;
  outputs?: { primary?: string };
  outcomes?: { skills?: string[]; concepts?: string[]; tools?: string[] };
  crew?: Crew[];
  tasks: Task[];
};

const CONCEPT_META: Record<string, { label: string; color: string; icon: string; tagline: string }> = {
  events:             { label: "Events",           color: "var(--ctp-blue)",     icon: "⚡", tagline: "When X happens, do Y" },
  sequencing:         { label: "Sequencing",       color: "var(--ctp-green)",    icon: "📋", tagline: "Order matters" },
  loops:              { label: "Loops",            color: "var(--ctp-mauve)",    icon: "🔁", tagline: "Repeat without typing" },
  decisions:          { label: "Decisions",        color: "var(--ctp-yellow)",   icon: "🚦", tagline: "IF this, THEN that" },
  "ai-as-tool":       { label: "AI as a tool",     color: "var(--ctp-peach)",    icon: "🤖", tagline: "Type a prompt, get a result" },
  "shipping-mindset": { label: "Shipping mindset", color: "var(--ctp-red)",      icon: "🚀", tagline: "Build it, share it, ship it" },
  variables:          { label: "Variables",        color: "var(--ctp-teal)",     icon: "📦", tagline: "A named box that remembers a value" },
  conditionals:       { label: "Conditionals",     color: "var(--ctp-sky)",      icon: "🧩", tagline: "IF this, THEN that, ELSE the other" },
  operators:          { label: "Operators",        color: "var(--ctp-sapphire)", icon: "▷", tagline: "Compare values — true or false decides" },
};

function conceptOf(id: string) {
  return CONCEPT_META[id] ?? { label: id, color: "var(--ctp-overlay1)", icon: "✦", tagline: "" };
}

export function ProjectBriefPage() {
  const { projectId = "" } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<ProjectDef | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void import(`@/data/projects/${projectId}.json`)
      .then((m) => { if (!cancelled) setProject(m.default as ProjectDef); })
      .catch(() => { if (!cancelled) setMissing(true); });
    return () => { cancelled = true; };
  }, [projectId]);

  if (missing) {
    return (
      <div className="h-full grid place-items-center" style={{ backgroundColor: "var(--ctp-base)" }}>
        <div className="text-center">
          <div className="text-5xl mb-3">🔎</div>
          <div className="text-[15px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
            Project not found
          </div>
          <Link to="/" className="text-[13px] underline" style={{ color: "var(--ctp-blue)" }}>
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="h-full grid place-items-center" style={{ backgroundColor: "var(--ctp-base)" }}>
        <div className="text-[13px]" style={{ color: "var(--ctp-overlay0)" }}>Loading brief…</div>
      </div>
    );
  }

  const conceptIds = project.outcomes?.concepts
    ? Object.keys(CONCEPT_META).filter((k) => project.tasks.some((t) => t.conceptIds?.includes(k)))
    : [];
  const totalMinutes = project.tasks.reduce((s, t) => s + (t.estimatedMinutes ?? 0), 0) || project.estimatedMinutes;
  const rescues = project.tasks.filter((t) => t.rescuesFriend).length;
  const ageLabel = project.ageBand.includes("-") ? `Grades ${project.ageBand}` : `Grade ${project.ageBand}`;

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <Hero project={project} ageLabel={ageLabel} totalMinutes={totalMinutes} />

      <div className="max-w-5xl mx-auto px-10 pb-16">
        <StatStrip
          steps={project.tasks.length}
          minutes={totalMinutes}
          concepts={conceptIds.length}
          rescues={rescues}
        />

        <Section eyebrow="The mission" title="What the kid is about to do">
          <p className="text-[15px] leading-relaxed" style={{ color: "var(--ctp-subtext1)" }}>
            {project.subtitle}
          </p>
          {project.outputs?.primary && (
            <div
              className="mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[12px]"
              style={{
                backgroundColor: "var(--ctp-mantle)",
                border: "1px solid var(--ctp-surface0)",
                color: "var(--ctp-subtext0)",
              }}
            >
              <span style={{ color: "var(--ctp-green)" }}>●</span>
              Ships as <span style={{ color: "var(--ctp-text)", fontWeight: 600 }}>{project.outputs.primary}</span>
            </div>
          )}
        </Section>

        {!!project.outcomes?.skills?.length && (
          <Section eyebrow="Skills practiced" title="What they'll be able to do after">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {project.outcomes.skills.map((s, i) => (
                <SkillCard key={i} index={i + 1} text={s} />
              ))}
            </div>
          </Section>
        )}

        {!!conceptIds.length && (
          <Section eyebrow="Core concepts" title="The big ideas underneath">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {conceptIds.map((cid) => {
                const c = conceptOf(cid);
                return (
                  <div
                    key={cid}
                    className="rounded-xl p-4"
                    style={{
                      backgroundColor: "var(--ctp-mantle)",
                      border: "1px solid var(--ctp-surface0)",
                      borderLeft: `3px solid ${c.color}`,
                    }}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-xl">{c.icon}</span>
                      <span className="text-[14px] font-bold" style={{ color: "var(--ctp-text)" }}>
                        {c.label}
                      </span>
                    </div>
                    <p className="text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>
                      {c.tagline}
                    </p>
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        {!!project.outcomes?.tools?.length && (
          <Section eyebrow="In the toolbox" title="What they're using to build it">
            <div className="flex flex-wrap gap-2">
              {project.outcomes.tools.map((t, i) => (
                <span
                  key={i}
                  className="text-[12px] rounded-full px-3 py-1.5"
                  style={{
                    backgroundColor: "var(--ctp-mantle)",
                    border: "1px solid var(--ctp-surface0)",
                    color: "var(--ctp-subtext1)",
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
          </Section>
        )}

        {!!project.crew?.length && (
          <Section eyebrow="The crew" title="Friends Robo rescues along the way">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {project.crew.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl p-4 text-center"
                  style={{
                    backgroundColor: "var(--ctp-mantle)",
                    border: "1px solid var(--ctp-surface0)",
                  }}
                >
                  <div className="text-4xl mb-2">{c.emoji}</div>
                  <div className="text-[13px] font-bold" style={{ color: "var(--ctp-text)" }}>
                    {c.name}
                  </div>
                  <div className="text-[11px] capitalize" style={{ color: "var(--ctp-overlay1)" }}>
                    {c.tagline}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        <Section eyebrow="The journey" title={`${project.tasks.length} steps, start to finish`}>
          <Timeline tasks={project.tasks} />
        </Section>

        <ClosingCta projectId={project.id} />
      </div>
    </div>
  );
}

function Hero({ project, ageLabel, totalMinutes }: { project: ProjectDef; ageLabel: string; totalMinutes: number }) {
  return (
    <div
      className="relative overflow-hidden"
      style={{
        background:
          "linear-gradient(135deg, var(--ctp-mantle) 0%, var(--ctp-base) 60%), radial-gradient(circle at 20% 20%, rgba(203,166,247,0.18), transparent 40%), radial-gradient(circle at 80% 0%, rgba(137,180,250,0.15), transparent 50%)",
        borderBottom: "1px solid var(--ctp-surface0)",
      }}
    >
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle at 15% 30%, rgba(203,166,247,0.18), transparent 35%), radial-gradient(circle at 85% 10%, rgba(137,180,250,0.15), transparent 40%), radial-gradient(circle at 75% 80%, rgba(250,179,135,0.10), transparent 40%)",
        }}
      />
      <div className="relative max-w-5xl mx-auto px-10 pt-14 pb-12">
        <div className="flex items-center gap-2 mb-4">
          <span
            className="text-[10px] uppercase tracking-[0.18em] font-bold px-2.5 py-1 rounded-full"
            style={{
              backgroundColor: "rgba(203,166,247,0.12)",
              color: "var(--ctp-mauve)",
              border: "1px solid rgba(203,166,247,0.25)",
            }}
          >
            Project Brief
          </span>
          <span className="text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>·</span>
          <span className="text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>ClassLab</span>
        </div>

        <h1
          className="font-bold leading-[1.05] tracking-tight mb-3"
          style={{
            color: "var(--ctp-text)",
            fontSize: "clamp(2.25rem, 5vw, 3.75rem)",
          }}
        >
          {project.title}
        </h1>

        <p
          className="max-w-3xl mb-7"
          style={{
            color: "var(--ctp-subtext1)",
            fontSize: "clamp(1rem, 1.4vw, 1.125rem)",
            lineHeight: 1.55,
          }}
        >
          {project.subtitle}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <HeroChip icon="🎯" label={ageLabel} />
          <HeroChip icon="⏱" label={`~${totalMinutes} min class`} />
          <HeroChip icon="🧩" label={`${project.tasks.length} guided steps`} />
        </div>
      </div>
    </div>
  );
}

function HeroChip({ icon, label }: { icon: string; label: string }) {
  return (
    <span
      className="inline-flex items-center gap-2 text-[12px] font-medium rounded-full px-3 py-1.5"
      style={{
        backgroundColor: "rgba(30,30,46,0.6)",
        border: "1px solid var(--ctp-surface0)",
        color: "var(--ctp-subtext1)",
        backdropFilter: "blur(8px)",
      }}
    >
      <span className="text-[13px]">{icon}</span>
      {label}
    </span>
  );
}

function StatStrip({ steps, minutes, concepts, rescues }: {
  steps: number; minutes: number; concepts: number; rescues: number;
}) {
  const stats: Array<{ k: string; v: string | number; color: string }> = [
    { k: "Steps",     v: steps,    color: "var(--ctp-blue)" },
    { k: "Minutes",   v: minutes,  color: "var(--ctp-green)" },
    { k: "Concepts",  v: concepts, color: "var(--ctp-mauve)" },
  ];
  if (rescues > 0) stats.push({ k: "Friends saved", v: rescues, color: "var(--ctp-yellow)" });
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 -mt-8 mb-12 relative z-10">
      {stats.map((s) => (
        <div
          key={s.k}
          className="rounded-xl p-4"
          style={{
            backgroundColor: "var(--ctp-mantle)",
            border: "1px solid var(--ctp-surface0)",
            boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
          }}
        >
          <div
            className="text-[10px] uppercase tracking-wider font-bold flex items-center gap-2"
            style={{ color: "var(--ctp-subtext0)" }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: s.color }} />
            {s.k}
          </div>
          <div className="text-[28px] font-bold mt-1 leading-none" style={{ color: "var(--ctp-text)" }}>
            {s.v}
          </div>
        </div>
      ))}
    </div>
  );
}

function Section({ eyebrow, title, children }: {
  eyebrow: string; title: string; children: React.ReactNode;
}) {
  return (
    <section className="mb-12">
      <div className="text-[10px] uppercase tracking-[0.18em] font-bold mb-1.5" style={{ color: "var(--ctp-mauve)" }}>
        {eyebrow}
      </div>
      <h2 className="text-[22px] font-bold mb-5 tracking-tight" style={{ color: "var(--ctp-text)" }}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function SkillCard({ index, text }: { index: number; text: string }) {
  return (
    <div
      className="rounded-xl p-4 flex items-start gap-3"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-surface0)",
      }}
    >
      <div
        className="shrink-0 w-7 h-7 rounded-full grid place-items-center text-[11px] font-bold"
        style={{
          backgroundColor: "rgba(166,227,161,0.12)",
          color: "var(--ctp-green)",
          border: "1px solid rgba(166,227,161,0.3)",
        }}
      >
        {index}
      </div>
      <div className="text-[14px] leading-snug pt-0.5" style={{ color: "var(--ctp-text)" }}>
        {text}
      </div>
    </div>
  );
}

function Timeline({ tasks }: { tasks: Task[] }) {
  return (
    <ol className="relative pl-1">
      {tasks.map((task, i) => {
        const introduces = task.introducesConcept ? conceptOf(task.introducesConcept) : null;
        const isFirst = i === 0;
        const isLast = i === tasks.length - 1;
        return (
          <li key={task.id} className="relative pl-10 pb-6">
            {/* Vertical rail */}
            {!isLast && (
              <span
                aria-hidden
                className="absolute left-[14px] top-7 bottom-0 w-px"
                style={{ backgroundColor: "var(--ctp-surface0)" }}
              />
            )}
            {/* Step dot */}
            <span
              className="absolute left-0 top-1 w-7 h-7 rounded-full grid place-items-center text-[11px] font-bold"
              style={{
                backgroundColor: isFirst || isLast ? "var(--ctp-mauve)" : "var(--ctp-mantle)",
                color: isFirst || isLast ? "var(--ctp-base)" : "var(--ctp-subtext1)",
                border: `1px solid ${isFirst || isLast ? "var(--ctp-mauve)" : "var(--ctp-surface1)"}`,
              }}
            >
              {i + 1}
            </span>
            <div
              className="rounded-xl p-4"
              style={{
                backgroundColor: "var(--ctp-mantle)",
                border: "1px solid var(--ctp-surface0)",
              }}
            >
              <div className="flex items-start justify-between gap-3 mb-1">
                <div className="text-[15px] font-bold" style={{ color: "var(--ctp-text)" }}>
                  {task.title}
                </div>
                {task.estimatedMinutes && (
                  <span
                    className="shrink-0 text-[10px] rounded-full px-2 py-0.5"
                    style={{
                      backgroundColor: "var(--ctp-base)",
                      border: "1px solid var(--ctp-surface0)",
                      color: "var(--ctp-overlay1)",
                    }}
                  >
                    {task.estimatedMinutes} min
                  </span>
                )}
              </div>
              {task.whatYoullLearn && (
                <div className="text-[12px] mb-2" style={{ color: "var(--ctp-subtext0)" }}>
                  {task.whatYoullLearn}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                {introduces && (
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider rounded-full px-2 py-0.5 inline-flex items-center gap-1"
                    style={{
                      backgroundColor: "rgba(203,166,247,0.10)",
                      color: introduces.color,
                      border: `1px solid ${introduces.color}40`,
                    }}
                  >
                    <span>✨</span> introduces {introduces.label}
                  </span>
                )}
                {!introduces && task.conceptIds?.map((cid) => {
                  const c = conceptOf(cid);
                  return (
                    <span
                      key={cid}
                      className="text-[10px] rounded-full px-2 py-0.5 inline-flex items-center gap-1"
                      style={{
                        backgroundColor: "var(--ctp-base)",
                        color: c.color,
                        border: `1px solid ${c.color}40`,
                      }}
                    >
                      <span>{c.icon}</span> {c.label}
                    </span>
                  );
                })}
                {task.rescuesFriend && (
                  <span
                    className="text-[10px] rounded-full px-2 py-0.5"
                    style={{
                      backgroundColor: "rgba(249,226,175,0.10)",
                      color: "var(--ctp-yellow)",
                      border: "1px solid rgba(249,226,175,0.3)",
                    }}
                  >
                    🤝 rescues {task.rescuesFriend}
                  </span>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function ClosingCta({ projectId }: { projectId: string }) {
  return (
    <div
      className="rounded-2xl p-8 text-center mt-4 relative overflow-hidden"
      style={{
        background:
          "linear-gradient(135deg, rgba(203,166,247,0.15) 0%, rgba(137,180,250,0.10) 100%)",
        border: "1px solid var(--ctp-surface0)",
      }}
    >
      <div className="text-[10px] uppercase tracking-[0.18em] font-bold mb-2" style={{ color: "var(--ctp-mauve)" }}>
        Ready when you are
      </div>
      <h3 className="text-[24px] font-bold mb-2 tracking-tight" style={{ color: "var(--ctp-text)" }}>
        Let's start the adventure
      </h3>
      <p className="text-[13px] mb-6 max-w-md mx-auto" style={{ color: "var(--ctp-subtext1)" }}>
        Everything saves automatically. Pause anytime, come back later — the project picks up right where you left off.
      </p>
      <Link
        to={`/projects/${projectId}`}
        className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-bold transition-transform hover:scale-[1.03]"
        style={{
          background: "linear-gradient(135deg, var(--ctp-mauve), var(--ctp-blue))",
          color: "var(--ctp-base)",
          boxShadow: "0 10px 30px rgba(203,166,247,0.3)",
        }}
      >
        Start the project →
      </Link>
    </div>
  );
}
