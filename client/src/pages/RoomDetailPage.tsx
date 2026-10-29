// Room detail, the teacher's view of a single room. Two zones:
//   • Roster overview (everyone's current step + last-active)
//   • Click a student → read-only Blockly mirror of their workspace
// The "Enter room" button puts the teacher INTO the project, scoped to
// this room's progress (her sandbox state stays untouched).
import { Suspense, lazy, useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  apiAddRoomStudents,
  apiArchiveRoom,
  apiGetRoom,
  apiGetRoomStudent,
  type RoomDetail,
  type RoomDetailProgress,
  type RoomDetailStudent,
} from "@/lib/api";
import { LessonSelector, countsFrom } from "@/components/rooms/LessonSelector";
import { enterRoom } from "@/lib/roomContext";
import { GRADE_OPTIONS, gradeLabel } from "@/lib/grade";
import { buildPlayLinkShare, playOrigin } from "@/lib/playLink";
import { extractAiImages, type StudentAiImage } from "@/lib/studentArtifacts";
const PeekPanel = lazy(() => import("@/components/rooms/PeekPanel").then((m) => ({ default: m.PeekPanel })));
import { subscribeRoomProgress } from "@/lib/realtime/roomPresence";
import { portfolioEnabled } from "@/lib/portfolio/enabled";
import { refreshPortfolioSummary, usePortfolioSummary } from "@/lib/portfolioSummary";
import { getModule } from "@/lib/catalog";
import { paidModuleOf } from "@/lib/modules";

/** "Lesson N · Title" for the room subtitle, as most lesson titles already
 *  read; a title without the number gets it from its paid module (QA1-19:
 *  "Handover 📦" next to rooms showing "Lesson 5 · Break It"). */
function roomLessonLabel(projectId: string, title: string): string {
  if (/^Lesson \d/.test(title)) return title;
  const m = paidModuleOf(projectId);
  const i = m ? (getModule(m)?.lessonIds.indexOf(projectId) ?? -1) : -1;
  return i >= 0 ? `Lesson ${i + 1} · ${title}` : title;
}

// The teacher's portfolio work for this room (Work to check, Walls), portfolio-
// owned. Lazy, and only ever rendered when portfolioEnabled() (pnpm demo today).
const TeacherPortfolio = lazy(() =>
  import("@/components/portfolio/teacher/TeacherPortfolio").then((m) => ({ default: m.TeacherPortfolio })),
);

/** The room page's tabs (SPEC §3.5): Class (today's view, the default) and,
 *  with the portfolio on, Portfolio. `?tab=check|walls` deep-links into the
 *  Portfolio tab's own Work to check / Walls tabs (the room card pill and the
 *  demo launcher use it). */
type RoomTab = "class" | "check" | "walls";
const tabFromSearch = (v: string | null): RoomTab => (portfolioEnabled() && (v === "check" || v === "walls") ? v : "class");

export function RoomDetailPage() {
  const { roomId = "" } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<RoomDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [taskTitles, setTaskTitles] = useState<Record<string, string>>({});
  const [taskOrder, setTaskOrder] = useState<string[]>([]);
  // Learner-level milestones the lesson declares (task.milestone), in order.
  const [milestones, setMilestones] = useState<RoomMilestone[]>([]);
  const [projectTitle, setProjectTitle] = useState<string | null>(null);
  // AI images the selected student generated. Fetched lazily (one student
  // at a time) via the per-student detail endpoint, which returns the full
  // `extra` blob; the bulk room list deliberately omits it to stay light.
  const [aiImages, setAiImages] = useState<{ studentId: string; images: StudentAiImage[] } | null>(null);
  const [search, setSearch] = useSearchParams();
  const tab = tabFromSearch(search.get("tab"));
  const setTab = (next: RoomTab) =>
    setSearch((prev) => {
      const p = new URLSearchParams(prev);
      if (next === "class") p.delete("tab");
      else p.set("tab", next);
      return p;
    }, { replace: true });
  // "Portfolio · N to check": pieces waiting for this teacher in this room.
  // The shared summary copy, which TeacherPortfolio refreshes after every
  // approve or send back, so the tab label drops at once (QA1-04).
  const summary = usePortfolioSummary();
  const toCheck = summary ? (summary[roomId]?.toCheck ?? 0) : null;

  async function refresh() {
    if (portfolioEnabled()) void refreshPortfolioSummary();
    try {
      const r = await apiGetRoom(roomId);
      setData(r);
      // Only auto-select on first load; a functional update reads the CURRENT
      // selection so polling never overrides the teacher's chosen student.
      setSelectedId((cur) => cur ?? (r.students[0]?.id ?? null));
    } catch (e: any) {
      setError(e?.message ?? "Failed to load room");
    }
  }
  // Auto-refresh: poll the durable roster (last_seen_at + progress) every ~9s so
  // the view is actually live (it was a one-shot fetch despite the "Auto-
  // refreshing" label). Paused when the teacher's tab is hidden.
  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => { if (!document.hidden) void refresh(); }, 9000);
    const onVis = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Live progress, ONE room-scoped realtime channel (migration 013) merges
  // each student's latest progress instantly, on top of the ~9s poll floor. One
  // channel for the whole room, so it costs the same at 2 or 20 students.
  useEffect(() => {
    if (!roomId) return;
    const unsub = subscribeRoomProgress(roomId, (row) => {
      setData((prev) => {
        if (!prev || row.project_id !== prev.room.projectId) return prev;
        const exists = prev.progress.some((p) => p.student_id === row.student_id);
        const progress = exists
          ? prev.progress.map((p) => (p.student_id === row.student_id ? ({ ...p, ...row } as RoomDetailProgress) : p))
          : [...prev.progress, row as unknown as RoomDetailProgress];
        return { ...prev, progress };
      });
    });
    return unsub;
  }, [roomId]);

  // Pull the project's task list for nice "Step 6: Sparky's Cave" labels.
  useEffect(() => {
    if (!data?.room.projectId) return;
    void import(`@/data/projects/${data.room.projectId}.json`).then((m) => {
      const lesson = m.default as { title?: string; sidebarMode?: string; tasks: ({ id: string; title: string; stepType?: string; stageType?: string; instructions?: string; milestone?: { title: string } } & Record<string, unknown>)[] };
      const tasks = lesson.tasks ?? [];
      setTaskOrder(tasks.map((t) => t.id));
      setMilestones(tasks.flatMap((t) => (t.milestone ? [{ taskId: t.id, title: t.milestone.title }] : [])));
      setTaskTitles(Object.fromEntries(tasks.map((t) => [t.id, t.title])));
      setProjectTitle(lesson.title ?? null);
    }).catch(() => {});
  }, [data?.room.projectId]);

  const selectedUpdatedAt = selectedId ? (data?.progress ?? []).find((p) => p.student_id === selectedId)?.updated_at : undefined;

  const progressByStudent = useMemo(() => {
    const m = new Map<string, RoomDetailProgress>();
    (data?.progress ?? []).forEach((p) => m.set(p.student_id, p));
    return m;
  }, [data]);

  // When the teacher selects a student, pull their detail blob and extract
  // any AI-generated images so she can see what the kid actually made.
  useEffect(() => {
    if (!selectedId || !roomId) { setAiImages(null); return; }
    let cancelled = false;
    void apiGetRoomStudent(roomId, selectedId)
      .then((res) => {
        if (cancelled) return;
        const projectId = res.progress?.project_id ?? data?.room.projectId ?? "";
        setAiImages({ studentId: selectedId, images: extractAiImages(res.progress?.extra, projectId) });
      })
      .catch(() => { if (!cancelled) setAiImages({ studentId: selectedId, images: [] }); });
    return () => { cancelled = true; };
    // the selected child's progress row changing (poll or realtime) refreshes it
  }, [selectedId, roomId, data?.room.projectId, selectedUpdatedAt]);

  if (error) {
    return (
      <div className="h-full grid place-items-center" style={{ background: "var(--ctp-base)" }}>
        <div className="text-center">
          <div className="text-4xl mb-3">🪐</div>
          <div className="text-[15px] font-bold" style={{ color: "var(--ctp-text)" }}>{error}</div>
          <Link to="/rooms" className="text-[13px] mt-2 inline-block" style={{ color: "var(--ctp-blue)" }}>
            All rooms
          </Link>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="h-full grid place-items-center" style={{ background: "var(--ctp-base)" }}>
        <div className="text-[13px] animate-pulse" style={{ color: "var(--ctp-overlay0)" }}>Loading room…</div>
      </div>
    );
  }

  const selected = data.students.find((s) => s.id === selectedId) ?? null;
  const selectedProgress = selected ? progressByStudent.get(selected.id) ?? null : null;

  const studentCountLabel =
    data.students.length === 1 ? "1 student" : `${data.students.length} students`;

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-6xl mx-auto px-10 py-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <button onClick={() => navigate("/rooms")} className="text-[12px] mb-2"
                    style={{ color: "var(--ctp-blue)" }}>
              ← All rooms
            </button>
            {/* Plain h1, matches Portfolio / Library / Concepts. No more
                hero-text gradient title. */}
            <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>
              {data.room.name}
            </h1>
            <div className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              {projectTitle ? roomLessonLabel(data.room.projectId, projectTitle) : "Loading…"} · {studentCountLabel}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {data.room.type === "paid" && (
              <LessonSelector
                room={data.room}
                grades={data.students.map((s) => s.grade)}
                counts={countsFrom((data as RoomDetail & { lessonFinished?: Record<string, number> }).lessonFinished, data.students.length)}
                onChanged={() => void refresh()}
              />
            )}
            {/* Demo rooms only, a paid classroom is school-provisioned, so the
                teacher can't delete it (mirrors the hidden add-student form). */}
            {data.room.type !== "paid" && (
              <DeleteRoomButton roomId={data.room.id} onDeleted={() => navigate("/rooms")} />
            )}
            <button
              onClick={() => enterRoom(data.room.id, `/projects/${data.room.projectId}`)}
              className="px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce"
              style={{
                background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
                boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
              }}
            >
              Enter room →
            </button>
          </div>
        </div>

        {portfolioEnabled() && (
          <RoomTabs tab={tab} toCheck={toCheck} onSelect={(t) => { setTab(t); void refresh(); }} />
        )}

        {tab !== "class" ? (
          <div role="tabpanel" id="room-tab-portfolio" aria-labelledby="room-tab-btn-portfolio">
            {/* TeacherPortfolio owns its own embedded .sd-root scope (portfolio
             *  c11ca1f7), so it mounts directly: no wrapper here. */}
            <Suspense fallback={<div className="text-[12px]" style={{ color: "var(--ctp-overlay0)" }}>Loading…</div>}>
              {/* Keyed on the room only: the sub-tab lives in the URL
               *  (?tab=check|walls) without remounting (QA1-19). */}
              <TeacherPortfolio key={roomId} roomId={roomId} initialTab={tab === "walls" ? "walls" : "check"} onTabChange={setTab} />
            </Suspense>
          </div>
        ) : data.students.length === 0 ? (
          <div className="rounded-lg p-10 text-center"
               style={{ backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}>
            <div className="text-5xl mb-3">👋</div>
            <div className="text-[15px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
              No students yet
            </div>
            <div className="text-[13px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
              {data.room.type === "paid"
                ? "Students are added to this classroom by your school."
                : "Add your first student to mint a play link."}
            </div>
            {data.room.type !== "paid" && (
              <div className="max-w-xs mx-auto text-left">
                <AddStudentForm roomId={data.room.id} onAdded={refresh} />
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-6" style={{ gridTemplateColumns: "minmax(260px, 320px) 1fr" }}>
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider"
                   style={{ color: "var(--ctp-subtext0)" }}>
                Students
              </div>
              {data.students.map((s) => {
                const p = progressByStudent.get(s.id);
                return (
                  <StudentRow
                    key={s.id}
                    student={s}
                    progress={p ?? null}
                    selected={s.id === selectedId}
                    onSelect={() => setSelectedId(s.id)}
                    taskTitles={taskTitles}
                    taskOrder={taskOrder}
                    milestones={milestones}
                  />
                );
              })}
              {/* Paid classrooms are rostered from the backend, the teacher
                  cannot add students; only demo rooms mint their own. */}
              {data.room.type !== "paid" && (
                <AddStudentForm roomId={data.room.id} onAdded={refresh} />
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <div className="text-[10px] font-bold uppercase tracking-wider"
                     style={{ color: "var(--ctp-subtext0)" }}>
                  Live workspace
                </div>
                {selected && (
                  <div className="text-[11px]" style={{ color: "var(--ctp-overlay0)" }}>
                    Auto-refreshing · <button onClick={refresh}
                      className="font-semibold transition-colors"
                      style={{ color: "var(--ctp-mauve)" }}
                      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}>
                      refresh now
                    </button>
                  </div>
                )}
              </div>

              {selected ? (
                <>
                  <div className="rounded-lg p-3 mb-2"
                       style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
                    <div className="text-[15px] font-semibold" style={{ color: "var(--ctp-text)" }}>
                      {selected.name}
                      {selected.grade != null && (
                        <span className="ml-2 text-[11px] font-normal" style={{ color: "var(--ctp-subtext0)" }}>
                          {gradeLabel(selected.grade)}
                        </span>
                      )}
                    </div>
                    {selectedProgress && (
                      <div className="text-[11px] mt-1" style={{ color: "var(--ctp-overlay0)" }}>
                        {labelForTask(taskTitles, taskOrder, selectedProgress.current_task_id)}
                        {" · "}
                        {selectedProgress.completed_task_ids.length}/{taskOrder.length || 12} done
                        {" · "}
                        {Math.round(selectedProgress.total_elapsed_ms / 60000)} min spent
                        <MilestoneChip milestones={milestones} taskOrder={taskOrder} done={selectedProgress.completed_task_ids} />
                      </div>
                    )}
                  </div>
                  {/* The same live view as the avatar strip's panel (every lab
                      format, quiz answers, Hatch and Doodle work), drawn in
                      place. It used to be a second, weaker copy that showed a
                      quiz or celebration step over leftover blocks. */}
                  <Suspense fallback={<div className="text-[12px]" style={{ color: "var(--ctp-overlay0)" }}>Loading…</div>}>
                    <PeekPanel key={`${selected.id}:${data.room.projectId ?? ""}`} inline roomId={data.room.id} studentId={selected.id} projectId={data.room.projectId ?? undefined} />
                  </Suspense>
                  {aiImages?.studentId === selected.id && aiImages.images.length > 0 && (
                    <StudentAiGallery images={aiImages.images} />
                  )}
                </>
              ) : (
                <div className="text-[13px] text-center py-8" style={{ color: "var(--ctp-overlay0)" }}>
                  Click a student on the left to see their workspace.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Class · Portfolio. ARIA tabs: arrow keys move between them. Native room
 *  look (ctp palette, like the Rooms page's own toggle), not the studio kit. */
function RoomTabs({ tab, toCheck, onSelect }: { tab: RoomTab; toCheck: number | null; onSelect: (t: RoomTab) => void }) {
  const items: { id: "class" | "portfolio"; label: string; to: RoomTab }[] = [
    { id: "class", label: "Class", to: "class" },
    { id: "portfolio", label: toCheck ? `Portfolio · ${toCheck} to check` : "Portfolio", to: tab === "walls" ? "walls" : "check" },
  ];
  const current = tab === "class" ? "class" : "portfolio";
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = items[(items.findIndex((i) => i.id === current) + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length];
    onSelect(next.to);
    document.getElementById(`room-tab-btn-${next.id}`)?.focus();
  };
  return (
    <div role="tablist" aria-label="Room" className="flex gap-1 mb-5" style={{ borderBottom: "1px solid var(--ctp-surface0)" }} onKeyDown={onKey}>
      {items.map((i) => {
        const selected = i.id === current;
        return (
          <button
            key={i.id}
            id={`room-tab-btn-${i.id}`}
            role="tab"
            type="button"
            aria-selected={selected}
            aria-controls={i.id === "class" ? undefined : "room-tab-portfolio"}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(i.to)}
            className="px-3 py-2 text-[13px] font-semibold transition-colors"
            style={{
              color: selected ? "var(--ctp-text)" : "var(--ctp-subtext0)",
              borderBottom: `2px solid ${selected ? "var(--ctp-mauve)" : "transparent"}`,
              marginBottom: -1,
            }}
          >
            {i.label}
          </button>
        );
      })}
    </div>
  );
}

/** Thumbnail strip of the student's AI creations, shown under the workspace
 *  mirror so the teacher can see what the kid actually generated. Click a
 *  thumbnail to open the full image in a new tab. */
function StudentAiGallery({ images }: { images: StudentAiImage[] }) {
  return (
    <div className="rounded-lg p-3 mt-2"
         style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
      <div className="text-[10px] font-bold uppercase tracking-wider mb-2"
           style={{ color: "var(--ctp-subtext0)" }}>
        🎨 AI creations
      </div>
      <div className="flex flex-wrap gap-2">
        {images.map((img) => (
          <a
            key={img.url}
            href={img.url}
            target="_blank"
            rel="noreferrer"
            title={img.prompt ? `"${img.prompt}"` : img.slot}
            className="block rounded-lg overflow-hidden shrink-0"
            style={{ border: "1px solid var(--ctp-surface0)", width: 96, height: 96 }}
          >
            <img
              src={img.url}
              alt={img.prompt ?? img.slot}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </a>
        ))}
      </div>
    </div>
  );
}

type RoomMilestone = { taskId: string; title: string };

/** The title a child has EARNED in the lesson's own story (its mid-lesson
 *  ranks), or "Shipped" once the final step is done. A title, never a
 *  slow/medium label. Nothing for lessons without ranks, or before the first. */
function MilestoneChip({ milestones, taskOrder, done, row }: { milestones: RoomMilestone[]; taskOrder: string[]; done: string[]; row?: boolean }) {
  if (!milestones.length) return null;
  const last = taskOrder[taskOrder.length - 1];
  const shipped = !!last && done.includes(last);
  // Reached = the milestone step is done AND every earlier milestone is too:
  // a child who jumped ahead to step 9 but never finished step 7 is not "Core".
  let reached: RoomMilestone | undefined;
  for (const m of milestones) {
    if (!done.includes(m.taskId)) break;
    reached = m;
  }
  if (!shipped && !reached) return null;
  const label = shipped ? "🚀 Shipped" : `🏅 ${reached!.title}`;
  const chip = (
    <span
      title={shipped ? "Finished the whole project and shipped it." : `Earned "${reached!.title}"`}
      className="ml-1.5 inline-block rounded-full font-bold align-middle"
      // Theme-following tint + ink (SPEC §7 WP1): the accent at 14% for the
      // fill, and the accent pulled toward the theme's text colour for the
      // label, so it reads in light, dark and vibe (scripts/check-theme.mjs).
      style={{
        fontSize: 10,
        padding: "1px 7px",
        background: `color-mix(in srgb, var(${shipped ? "--ctp-green" : "--ctp-mauve"}) 14%, transparent)`,
        color: `color-mix(in srgb, var(${shipped ? "--ctp-green" : "--ctp-mauve"}), var(--ctp-text) 68%)`,
      }}
    >
      {label}
    </span>
  );
  // `row`: its own line in a student row, only when there is a chip (no
  // empty gap for a child who has not reached a milestone yet).
  return row ? <div className="mb-1.5 -ml-1.5">{chip}</div> : chip;
}

function labelForTask(titles: Record<string, string>, order: string[], id: string | null): string {
  if (!id) return "Hasn't started yet";
  const idx = order.indexOf(id);
  const title = titles[id] ?? id;
  return idx >= 0 ? `Step ${idx + 1}: ${title}` : title;
}

function StudentRow({
  student,
  progress,
  selected,
  onSelect,
  taskTitles,
  taskOrder,
  milestones,
}: {
  student: RoomDetailStudent;
  progress: RoomDetailProgress | null;
  selected: boolean;
  onSelect: () => void;
  taskTitles: Record<string, string>;
  taskOrder: string[];
  milestones: RoomMilestone[];
}) {
  const completed = progress?.completed_task_ids.length ?? 0;
  const total = taskOrder.length || 12;
  const minutes = progress ? Math.round(progress.total_elapsed_ms / 60000) : 0;
  const lastSeen = student.last_seen_at ? humanAge(new Date(student.last_seen_at)) : null;
  // "active now" = a very recent last_seen_at. The ~15s student heartbeat keeps
  // this fresh for a working student even if their realtime socket dropped, so
  // this is the reliable liveness signal (not the fragile WebSocket presence).
  const activeNow = !!student.last_seen_at && Date.now() - new Date(student.last_seen_at).getTime() < 35_000;
  const [copied, setCopied] = useState(false);
  const playUrl = `${playOrigin()}/play/${student.token}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(buildPlayLinkShare(student.name, playUrl));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {/* ignore */}
  }

  // Status palette mirrors Portfolio's exact convention:
  //   green  = Completed (everything done)
  //   yellow = In progress (the vibrant orange-yellow you see on Portfolio's
  //            "IN PROGRESS" pill)
  //   muted  = Not started (overlay1, visible enough to read, not loud)
  const status = completed >= total && total > 0
    ? { color: "var(--ctp-green)",    label: "Completed" }
    : completed > 0
      ? { color: "var(--ctp-yellow)", label: "In progress" }
      : { color: "var(--ctp-overlay1)", label: "Not started" };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onSelect(); }}
      className="w-full text-left rounded-lg p-3 transition-colors cursor-pointer"
      style={{
        // Selected stays on mantle (same surface as unselected) so the
        // overlay0 meta text keeps its crispness; selection is signalled by
        // a mauve LEFT-border accent + slight border-color shift instead of
        // a darker bg wash. Keeps the title/meta contrast Portfolio relies on.
        backgroundColor: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-surface0)",
        borderLeft: `3px solid ${selected ? "var(--ctp-mauve)" : "transparent"}`,
        paddingLeft: selected ? "9px" : "12px", // compensate so content doesn't shift
      }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-mantle)"; }}
    >
      {/* Status pill (dot + 10px uppercase label), Portfolio pattern. The
          label takes the status color so the status reads visually FIRST. */}
      <div className="flex items-center gap-1.5 mb-1">
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: status.color }} />
        <span
          className="text-[10px] uppercase tracking-wider font-bold"
          style={{ color: status.color }}
        >
          {status.label}
        </span>
        {(activeNow || lastSeen) && (
          <span className="ml-auto flex items-center gap-1">
            {activeNow && (
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: "var(--ctp-green)", boxShadow: "0 0 0 2px rgba(166,227,161,0.35)" }}
              />
            )}
            <span
              className="text-[10px]"
              style={{ color: activeNow ? "var(--ctp-green)" : "var(--ctp-overlay0)", fontWeight: activeNow ? 700 : 400 }}
            >
              {activeNow ? "active now" : lastSeen}
            </span>
          </span>
        )}
      </div>

      {/* Name (dominant) + quiet copy-link */}
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="text-[15px] font-semibold truncate" style={{ color: "var(--ctp-text)" }}>
          {student.name}
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); void copyLink(); }}
          title="Copy this student's play link"
          className="text-[11px] font-semibold transition-colors shrink-0"
          style={{ color: copied ? "var(--ctp-green)" : "var(--ctp-mauve)" }}
          onMouseEnter={(e) => { if (!copied) e.currentTarget.style.textDecoration = "underline"; }}
          onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
        >
          {copied ? "✓ Copied" : "Copy link"}
        </button>
      </div>

      {/* Step label, muted (overlay0) so the name dominates, exact same
          token Portfolio uses for "Shipped … · Cost $X.XX". */}
      <div className="text-[11px] mb-1.5 truncate" style={{ color: "var(--ctp-overlay0)" }}>
        {labelForTask(taskTitles, taskOrder, progress?.current_task_id ?? null)}
      </div>
      {progress && <MilestoneChip row milestones={milestones} taskOrder={taskOrder} done={progress.completed_task_ids} />}

      {/* Progress bar, calm mauve fill, surface0 track, muted counters. */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--ctp-surface0)" }}>
          <div
            className="h-full rounded-full"
            style={{ width: `${(completed / total) * 100}%`, backgroundColor: "var(--ctp-mauve)" }}
          />
        </div>
        <span className="text-[10px] font-bold tabular-nums" style={{ color: "var(--ctp-overlay0)" }}>
          {completed}/{total}
        </span>
        {minutes > 0 && (
          <span className="text-[10px] tabular-nums" style={{ color: "var(--ctp-overlay0)" }}>
            {minutes}m
          </span>
        )}
      </div>
    </div>
  );
}

/** Add a student to an existing room, for the common case where a kid
 *  joins late. Collapsed to a dashed "+ Add student" button; expands to the
 *  same name + grade pair used in the create-room dialog, so the experience
 *  matches. On success the parent refetches so the new student appears in
 *  the roster with their own Copy-link button. */
const ADD_GRADES = GRADE_OPTIONS;

function AddStudentForm({ roomId, onAdded }: { roomId: string; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const canSubmit = name.trim().length > 0 && grade !== "" && !busy;

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    setErr(null);
    try {
      await apiAddRoomStudents(roomId, [{ name: name.trim(), grade: Number(grade) }]);
      setName("");
      setGrade("");
      setOpen(false);
      onAdded();
    } catch (e: any) {
      setErr(e?.message ?? "Couldn't add student");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full mt-1 rounded-lg p-2.5 text-[13px] font-semibold transition-colors"
        style={{ border: "1px dashed var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = "var(--ctp-mantle)";
          e.currentTarget.style.color = "var(--ctp-text)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = "transparent";
          e.currentTarget.style.color = "var(--ctp-subtext0)";
        }}
      >
        + Add student
      </button>
    );
  }

  return (
    <div className="rounded-lg p-3 space-y-2 mt-1"
         style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
      {/* Same grid layout as the create-room dialog's StudentRow: name on
          the left, grade dropdown on the right. Both required so every
          student in the room has the same shape regardless of where they
          were added. */}
      <div className="grid gap-2" style={{ gridTemplateColumns: "1fr 120px" }}>
        <input
          autoFocus
          className="input"
          placeholder="Student name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") void submit(); }}
        />
        <select
          className="input"
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
        >
          <option value="">Grade…</option>
          {ADD_GRADES.map((g) => (
            <option key={g} value={g}>{gradeLabel(g)}</option>
          ))}
        </select>
      </div>
      {err && <div className="text-[11px]" style={{ color: "var(--ctp-red)" }}>{err}</div>}
      <div className="flex items-center gap-2 justify-end">
        <button
          onClick={() => { setOpen(false); setName(""); setGrade(""); setErr(null); }}
          className="px-3 py-1.5 text-[12px] font-semibold"
          style={{ color: "var(--ctp-subtext0)" }}
        >
          Cancel
        </button>
        <button
          onClick={() => void submit()}
          disabled={!canSubmit}
          className="px-3 py-1.5 rounded-full text-[12px] font-bold"
          style={{ backgroundColor: "var(--ctp-mauve)", color: "var(--ctp-crust)", opacity: canSubmit ? 1 : 0.5 }}
        >
          {busy ? "Adding…" : "Add"}
        </button>
      </div>
    </div>
  );
}

function humanAge(d: Date): string {
  const ms = Date.now() - d.getTime();
  const min = Math.floor(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  return `${day}d ago`;
}

/** Two-click delete: first click arms it, second click archives the room.
 *  Archiving kills every play link instantly, the token resolver rejects
 *  students whose room has archived_at set, and hides the room from the
 *  teacher's list. Data (progress, events) is retained server-side. */
function DeleteRoomButton({ roomId, onDeleted }: { roomId: string; onDeleted: () => void }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  async function onClick() {
    if (!armed) { setArmed(true); return; }
    setBusy(true);
    try {
      await apiArchiveRoom(roomId);
      onDeleted();
    } catch (e: any) {
      console.error("[room] delete failed:", e);
      setBusy(false);
      setArmed(false);
    }
  }

  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="px-4 py-2.5 rounded-full font-bold text-[13px] transition-colors"
      style={
        armed
          ? { background: "var(--ctp-red)", color: "#11111b" }
          : {
              background: "transparent",
              color: "var(--ctp-red)",
              border: "1px solid rgba(243,139,168,0.4)",
            }
      }
      title="Deleting a room deactivates every student play link immediately."
    >
      {busy ? "Deleting…" : armed ? "Click again to delete" : "Delete room"}
    </button>
  );
}
