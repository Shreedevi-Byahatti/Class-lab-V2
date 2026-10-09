import { Link, useParams, Navigate } from "react-router-dom";
import { useStore } from "@/store";
import { getStudentInfo, isStudentSession } from "@/lib/studentSession";
import { getLesson } from "@/lib/catalog";
import { OptImage } from "@/components/shared/OptImage";

/** An "open" lesson whose catalog status is teacher-preview: teachers can play
 *  it, students are turned away at the door, so the page must say so. */
function isTeacherPreview(projectId?: string): boolean {
  return !!projectId && getLesson(projectId)?.status === "teacher-preview";
}

/** Cover art for a lesson, if the catalog has any. */
function thumbOf(projectId?: string): string | undefined {
  return (projectId && getLesson(projectId)?.thumbnail) || undefined;
}

/**
 * The SMALL variant of a cover, written beside it by scripts/gen-lesson-tiles.mjs
 * and enforced by `pnpm gen:tiles --check`.
 *
 * This page draws covers at 104x60 and 168x96. The full-size cover is ~57 KB —
 * 588 KB of art on a ten-lesson module page, for pictures the size of a stamp.
 * The tile is ~10 KB and still 360px wide, so it stays crisp on a retina iPad.
 * Keep this replacement in lockstep with tilePath() in that script.
 */
function tileFor(src: string): string {
  return src.replace(/\.(webp|jpe?g|png)$/i, "-tile.webp");
}

/**
 * The lesson's tile. A module page is the first thing a teacher sees of a
 * module, and a column of numbered dots tells them nothing about what the ten
 * lessons actually are — so where the lesson HAS cover art, the tile becomes
 * that art with the step number badged onto it. Lessons with no art (and the
 * placeholder "coming soon" rows) keep the plain numbered square, so nothing
 * regresses for a module whose lessons are not illustrated yet.
 */
function LessonTile({ lesson, done, open }: { lesson: Lesson; done: boolean; open: boolean }) {
  const src = open ? thumbOf(lesson.projectId) : undefined;
  // Only the DONE tick. The number used to sit here too, over the artwork,
  // repeating the "Lesson 3 · Testing" line two centimetres to its right. The
  // tick is not repeated anywhere, so it stays — and on a lesson not yet
  // finished the thumbnail is now just the thumbnail.
  const badge = done ? (
    <span
      className="grid place-items-center font-extrabold rounded-lg"
      style={{
        width: 26,
        height: 26,
        fontSize: 15,
        backgroundColor: "var(--ctp-mauve)",
        color: "#11111b",
      }}
    >
      ✓
    </span>
  ) : null;
  // No artwork. Two different cases share this branch and they must not say the
  // same thing:
  //   · a "coming soon" placeholder → 🔒, which is what the module header
  //     already counts with ("🔒 4 coming soon").
  //   · an OPEN, playable lesson that simply has no cover art yet → its number.
  //     A lock there would tell a child a lesson they can play is locked. No
  //     shipped lesson hits this today (every open row has a catalog thumbnail),
  //     which is exactly why it would ship unnoticed the day one does not.
  if (!src) {
    return (
      <div
        className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
        style={{
          backgroundColor: open ? "var(--ctp-mauve)" : "var(--ctp-surface0)",
          color: open ? "#11111b" : "var(--ctp-overlay1)",
          fontSize: 15,
        }}
        aria-hidden
      >
        {done ? "✓" : open ? lesson.n : "🔒"}
      </div>
    );
  }
  return (
    <div
      className="relative rounded-xl overflow-hidden shrink-0"
      style={{ width: 104, height: 60, backgroundColor: "var(--ctp-surface0)" }}
    >
      <OptImage
        src={tileFor(src)}
        alt=""
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover"
      />
      {badge && <div className="absolute left-1 bottom-1">{badge}</div>}
    </div>
  );
}

/** A structured, multi-lesson course (net-new layer above projects). One module
 *  groups N ordered lessons; each "open" lesson points at a project JSON that
 *  renders in the normal workspace. Placeholders carry metadata only (the real
 *  lesson content lands later). Rendered in the native Catppuccin design. */

type Lesson = {
  n: number;
  title: string;
  concept: string;
  summary: string;
  objectives: string[];
  status: string; // "open" | "placeholder"
  projectId?: string;
};
type ModuleData = {
  id: string;
  title: string;
  subtitle: string;
  ageBand: string;
  courseTitle: string;
  curriculumTitle: string;
  world: string;
  hero: string;
  emoji: string;
  estimatedWeeks: number;
  lessons: Lesson[];
};

/** Every module manifest in data/modules, keyed by its own id.
 *
 *  This was three hand-written imports and a hand-written map. A module added
 *  to the catalogue but not to that map still rendered its card on /projects
 *  and then bounced to /projects when tapped, because `MODULES[id]` was
 *  undefined and the guard below reads that as "no such module". The failure
 *  is silent: no error, no 404, just a redirect that looks like a dead tile.
 *  build-an-ai-agent shipped to staging that way.
 *
 *  A glob removes the step you can forget. Dropping a manifest in the folder
 *  is now the whole job. */
const MODULES: Record<string, ModuleData> = Object.fromEntries(
  Object.values(
    import.meta.glob<{ default: ModuleData }>("../data/modules/*.json", { eager: true }),
  ).map((m) => [m.default.id, m.default]),
);

export function ModulePage() {
  const { moduleId } = useParams();
  const projects = useStore((s) => s.projects);
  const mod = moduleId ? MODULES[moduleId] : undefined;
  if (!mod) return <Navigate to="/projects" replace />;
  // Teachers see every lesson. A PAID student sees the module too, with only
  // the lessons their teacher has unlocked playable (Projects shows them this
  // module at the bottom). Demo students never browse paid modules.
  const student = isStudentSession() ? getStudentInfo() : null;
  if (student && student.type !== "paid") return <Navigate to="/projects" replace />;
  const unlocked = student ? new Set(student.unlocked ?? []) : null;

  const readyCount = mod.lessons.filter((l) => l.status === "open").length;
  const doneCount = mod.lessons.filter(
    (l) => l.projectId && projects[l.projectId]?.completedAt,
  ).length;

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-4xl mx-auto px-8 py-10">
        {/* breadcrumb */}
        <div className="text-[12px] mb-3" style={{ color: "var(--ctp-overlay1)" }}>
          <Link to="/projects" style={{ color: "var(--ctp-subtext0)" }}>
            Projects
          </Link>
          <span>{` / ${mod.curriculumTitle} / ${mod.courseTitle}`}</span>
        </div>

        {/* module header */}
        <div
          className="rounded-lg p-6 mb-8 flex items-start gap-4"
          style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
        >
          {(() => {
            // The module's own face: the first ready lesson's cover, falling
            // back to the emoji tile for a module with no art yet.
            const cover = thumbOf(mod.lessons.find((l) => l.status === "open")?.projectId);
            if (!cover) {
              return (
                <div
                  className="w-16 h-16 rounded-2xl grid place-items-center text-4xl shrink-0"
                  style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
                >
                  {mod.emoji}
                </div>
              );
            }
            return (
              <div
                className="rounded-2xl overflow-hidden shrink-0"
                style={{ width: 168, height: 96, border: "1px solid var(--ctp-surface0)" }}
              >
                <OptImage src={tileFor(cover)} alt="" className="w-full h-full object-cover" />
              </div>
            );
          })()}
          <div className="flex-1 min-w-0">
            <div
              className="text-[10px] uppercase tracking-wider font-bold mb-1"
              style={{ color: "var(--ctp-mauve)" }}
            >
              {`Module · ${mod.lessons.length} lessons · Grade ${mod.ageBand}`}
            </div>
            <h1 className="text-2xl font-extrabold" style={{ color: "var(--ctp-text)" }}>
              {mod.title}
            </h1>
            <p className="text-[14px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              {mod.subtitle}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
              <Pill>{`${mod.emoji} World: ${mod.world}`}</Pill>
              <Pill>{`✅ ${doneCount} done`}</Pill>
              <Pill>{`▶ ${readyCount} lesson${readyCount === 1 ? "" : "s"}`}</Pill>
              <Pill>{`🔒 ${mod.lessons.length - readyCount} coming soon`}</Pill>
            </div>
          </div>
        </div>

        {/* lessons */}
        <h2
          className="text-[12px] font-bold uppercase tracking-wider mb-3"
          style={{ color: "var(--ctp-subtext0)" }}
        >
          Lessons
        </h2>
        <div className="space-y-2">
          {mod.lessons.map((l) => (
            <LessonRow
              key={l.n}
              lesson={l}
              done={!!(l.projectId && projects[l.projectId]?.completedAt)}
              locked={!!unlocked && l.status === "open" && !(l.projectId && unlocked.has(l.projectId))}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function LessonRow({ lesson, done, locked = false }: { lesson: Lesson; done: boolean; locked?: boolean }) {
  // `locked`: a paid student whose teacher has not unlocked this lesson yet.
  const open = lesson.status === "open" && !locked;
  const preview = open && isTeacherPreview(lesson.projectId);
  const inner = (
    <div
      className="flex items-start gap-4 p-4 rounded-lg transition-all"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-surface0)",
        opacity: open ? 1 : 0.6,
      }}
    >
      <LessonTile lesson={lesson} done={done} open={open} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span
            className="text-[10px] uppercase tracking-wider font-bold"
            style={{ color: open ? "var(--ctp-mauve)" : "var(--ctp-overlay1)" }}
          >
            {`Lesson ${lesson.n} · ${lesson.concept}`}
          </span>
          {!open && (
            <span
              className="text-[9px] px-1.5 py-0.5 rounded font-bold uppercase"
              style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-overlay1)" }}
            >
              {locked ? "🔒 Your teacher unlocks this" : "Coming soon"}
            </span>
          )}
          {preview && (
            <span
              className="text-[9px] px-1.5 py-0.5 rounded font-bold uppercase"
              style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-peach)" }}
              title="Teachers can open this lesson. Students cannot yet."
            >
              Teacher preview
            </span>
          )}
        </div>
        <div className="text-[15px] font-semibold mt-0.5" style={{ color: "var(--ctp-text)" }}>
          {lesson.title}
        </div>
        <p className="text-[13px] mt-0.5 line-clamp-2" style={{ color: "var(--ctp-subtext0)" }}>
          {/* Strip the author "PLACEHOLDER," draft marker so a child never sees
              it on the post-lesson module screen (mirrors RoomDetailPage). */}
          {lesson.summary?.replace(/^PLACEHOLDER\s*,?\s*/, "")}
        </p>
      </div>
      {/* right column: the one control, right-aligned.
          There used to be a yellow "Guard 🏅" / "Golden 🏅" / "Ghost-Hunter 🏅"
          chip above it — a per-lesson `wing` label that named nothing the child
          or the teacher can act on and that no other screen ever showed. It
          stacked a third badge onto a row that already carries the concept and
          the access state, so it went, along with the field behind it. */}
      <div className="shrink-0 self-center flex flex-col items-end gap-2">
        {open && lesson.projectId && (
          <Link
            to={`/projects/${lesson.projectId}`}
            className="inline-block px-6 py-2.5 rounded-full font-extrabold text-[13px] text-center press-bounce"
            style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}
          >
            {/* Always "Play". A teacher-preview lesson opens the REAL, complete,
                playable lesson — "Preview" promised something lesser and named
                the access state a second time, which the badge already does. */}
            ▶ Play
          </Link>
        )}
      </div>
    </div>
  );

  return <div className={open ? "" : "cursor-not-allowed"}>{inner}</div>;
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="px-2 py-0.5 rounded font-medium"
      style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}
    >
      {children}
    </span>
  );
}
