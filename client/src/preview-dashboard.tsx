/**
 * Standalone LOCAL preview of the REAL Modules home and module page with the
 * store seeded to a known state. No auth, no DB, no TopNav, no network: every
 * /api call is answered here.
 *
 *   /preview-dashboard.html?page=home&scenario=mid
 *   /preview-dashboard.html?page=module&module=how-ai-works&scenario=fresh
 *   /preview-dashboard.html?page=module&module=coding-fundamentals&scenario=mid&student=g1&theme=dark
 *
 * scenario: fresh (nothing touched) · mid (the module's first three published
 * lessons done, the fourth in progress at step 4) · done (every published
 * lesson in the module finished). It seeds the lessons of `module`
 * (default how-ai-works).
 *
 * student: who is looking. Omitted or "teacher": no student session (teacher
 * mode). g1 / g4 / g7: a PAID child in a Grades 1-2 / 3-5 / 6-8 room, grade 1 /
 * 4 / 7, with the room's opened lessons below (plus every lesson the scenario
 * touched, since a child only plays an opened lesson). "demo": a demo child.
 *
 * opened: N cuts the room's opened lessons to its first N (and the room's
 * active lesson to the Nth). `?student=g4&scenario=mid&opened=4` is the sheet's
 * state: lessons 1-3 done, lesson 4 in progress AND the room's latest opened
 * lesson (without it g4 opens L5-L6 too, the P-29 "New: Lesson 6" state).
 *
 * theme: light (default) · dark · vibe, set on <html data-theme>.
 *
 * chrome: "1" renders the real TopNav above the page, as App.tsx lays it out.
 * "sheet" also seeds the sheet's right-cluster values (600/600 credits, level
 * 11 at 440/575 XP, avatar 0, tag 2135) so the bar compares 1:1 with
 * sheet-00 frame 01. Without chrome the page renders alone, as before.
 *
 * page=home with a PAID child (g1 / g4 / g7) renders that child's /home
 * (StudentHomePage); with a teacher it renders the Modules home (/modules).
 *
 * scripts/check-theme.mjs drives this in a browser (contrast per theme);
 * scripts/dashboard-check.mjs, which asserted the September layout, is retired.
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { useStore } from "@/store";
import { ModulesHomePage } from "@/pages/ModulesHomePage";
import { ModulePage } from "@/pages/ModulePage";
import { StudentHomePage } from "@/pages/StudentHomePage";
import { getLesson, getModule } from "@/lib/catalog";
import { setStudentSession, clearStudentSession, type StudentInfo } from "@/lib/studentSession";
import { TopNav } from "@/components/TopNav";
import conceptIndex from "@/data/concept-index.generated.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
const q = new URLSearchParams(window.location.search);
const scenario = q.get("scenario") ?? "mid";
const page = q.get("page") ?? "home";
const moduleId = q.get("module") ?? "how-ai-works";
const student = q.get("student") ?? "teacher";
const theme = q.get("theme") ?? "light";
const chrome = q.get("chrome");
const openedN = q.get("opened") != null ? Math.max(1, Number(q.get("opened")) || 1) : null;
document.documentElement.dataset.theme = theme;
const NOW = Date.now();
const H = 3600_000;

/** The lesson's real task ids (the generated concept index lists them), so
 *  concept progress (the TopNav "Concepts" badge) reads a seeded lesson as
 *  played; synthetic ids for a lesson the index does not list. */
const INDEX_TASKS = new Map((conceptIndex as { id: string; tasks: { id: string }[] }[]).map((p) => [p.id, p.tasks.map((t) => t.id)]));
const taskIds = (id: string): string[] => {
  const n = getLesson(id)?.taskCount ?? 0;
  const real = INDEX_TASKS.get(id);
  return real && real.length === n ? real : Array.from({ length: n }, (_, k) => `${id}-task-${k + 1}`);
};

const entry = (id: string, doneCount: number, opts: { finishedAgo?: number; startedAgo?: number }): any => {
  const ids = taskIds(id);
  const done = ids.slice(0, doneCount);
  const finished = opts.finishedAgo != null;
  return {
    projectId: id,
    currentTaskId: finished ? ids[ids.length - 1] : ids[Math.min(doneCount, ids.length - 1)],
    completedTaskIds: finished ? ids : done,
    taskTimings: {},
    totalElapsedMs: 0,
    assetIds: [],
    outputIds: [],
    codeBuffers: {},
    designCanvases: {},
    notesPerTask: {},
    chatMessages: [],
    whiteboardSnapshots: [],
    xpAwardedTaskIds: [],
    checkpointsSeen: [],
    wonTaskIds: finished ? ids : done,
    taskAttempts: {},
    introSeen: true,
    appLabProjects: {},
    startedAt: NOW - (opts.startedAgo ?? opts.finishedAgo ?? 0) - H,
    completedAt: finished ? NOW - (opts.finishedAgo ?? 0) : null,
  };
};

/** The module's published lessons, in catalog order. */
const published = (getModule(moduleId)?.lessonIds ?? []).filter((id) => getLesson(id)?.status === "published");

function seed(): Record<string, any> {
  if (scenario === "mid") {
    const [a, b, c, d] = published;
    const out: Record<string, any> = {};
    [a, b, c].forEach((id, k) => id && (out[id] = entry(id, 0, { finishedAgo: (72 - 24 * k) * H })));
    if (d) out[d] = entry(d, 3, { startedAgo: 1 * H });
    return out;
  }
  if (scenario === "done") {
    return Object.fromEntries(
      published.map((id, k) => [id, entry(id, 0, { finishedAgo: (published.length - k) * 24 * H })]),
    );
  }
  return {};
}
const projects = seed();

useStore.setState((s: any) => ({
  profile: {
    ...s.profile,
    handle: "coder",
    onboarded: true,
    // xpProgress(3465) = level 11, 440 of 575 into it: the sheet's numbers.
    ...(chrome === "sheet" ? { avatarId: 0, tag: "2135", xp: 3465, status: "online", credits: { balance: 600, starter: 600, mode: "server" } } : {}),
  },
  projects,
}));

/** Each persona's room: the lessons the teacher has opened (append order). */
const ROOMS: Record<string, { grade: number; name: string; unlocked: string[] }> = {
  g1: {
    grade: 1,
    name: "Mia Lopez",
    unlocked: ["tiny-l1-signal", "tiny-l2-kitchen", "tiny-l3-loops", "tiny-l4-events", "tiny-l5-conditionals", "tiny-l6-variables"],
  },
  g4: {
    grade: 4,
    name: "Ravi Shah",
    unlocked: ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it", "blip-l6-unfair"],
  },
  g7: {
    grade: 7,
    name: "Ana Costa",
    unlocked: [
      "agent-l1-full-command",
      "agent-l2-structure",
      "agent-l3-prompt-is-code",
      "agent-l4-give-it-hands",
      "agent-l5-wrong-tool",
      "agent-l6-chaining",
      "m8-l1-where-ai-helps",
    ],
  },
};

let info: StudentInfo | null = null;
if (student === "teacher") {
  clearStudentSession();
} else if (student === "demo") {
  info = { id: "demo-kid", name: "Sam Demo", classId: "room-demo", grade: 3, projectId: "tiny-l1-signal", type: "demo", unlocked: [] };
} else if (ROOMS[student]) {
  const base = ROOMS[student];
  const r = openedN != null ? { ...base, unlocked: base.unlocked.slice(0, openedN) } : base;
  const unlocked = [...r.unlocked];
  for (const id of Object.keys(projects)) if (!unlocked.includes(id)) unlocked.push(id);
  info = {
    id: `kid-${student}`,
    name: r.name,
    classId: `room-${student}`,
    grade: r.grade,
    projectId: r.unlocked[r.unlocked.length - 1],
    roomName: `Room ${student.toUpperCase()}`,
    type: "paid",
    unlocked,
  };
}
if (info) setStudentSession(`preview-token-${student}`, info);

/** No network: answer the two student endpoints the pages call, refuse the rest. */
const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const path = new URL(url, window.location.origin).pathname;
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  if (path === "/api/play/hello" && info) {
    return json({
      student: { id: info.id, name: info.name },
      classId: info.classId,
      grade: info.grade ?? null,
      roomName: info.roomName ?? "Room",
      teacher: { id: "t1", name: "Ms. Rivera" },
      members: [],
      projectId: info.projectId,
      studentType: info.type,
      unlocked: info.unlocked ?? [],
      progress: null,
    });
  }
  if (path === "/api/play/progress/all") return json({ progress: [] });
  if (path.startsWith("/api/")) return json({ error: "preview: no api" }, 503);
  return realFetch(input, init);
};

/** Where a click would have taken the child: the check reads this. */
function Where() {
  const loc = useLocation();
  return (
    <div data-testid="where" style={{ padding: 20, color: "#fff", fontFamily: "monospace" }}>
      → {loc.pathname}
    </div>
  );
}

const path = page === "module" ? `/modules/${moduleId}` : info?.type === "paid" ? "/home" : "/modules";
createRoot(document.getElementById("root")!).render(
  <MemoryRouter initialEntries={[path]}>
    <div style={{ height: "100%" }} className={chrome ? "flex flex-col" : undefined}>
      {chrome && <TopNav />}
      <main className={chrome ? "flex-1 min-h-0 overflow-hidden" : undefined} style={chrome ? undefined : { height: "100%" }}>
        <Routes>
          <Route path="/modules" element={<ModulesHomePage />} />
          <Route path="/home" element={<StudentHomePage />} />
          <Route path="/modules/:moduleId" element={<ModulePage />} />
          <Route path="*" element={<Where />} />
        </Routes>
      </main>
    </div>
  </MemoryRouter>,
);
(window as any).__dashboardReady = true;
