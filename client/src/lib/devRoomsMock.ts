// DEV-ONLY in-memory mock for the Rooms API.
//
// Why this exists: in local dev the AuthGate auto-bypasses login, but the API
// still requires a real Supabase JWT, so every /api/rooms call 401s and the
// teacher UI shows empty. This module fakes the rooms endpoints with a small
// in-memory store so the whole teacher flow (list → open → create → add
// students → tokens → progress states) is explorable WITHOUT touching prod.
//
// SAFETY: gated on `import.meta.env.DEV`, which is statically false in any
// production build, Vite tree-shakes this whole path out, so it can never
// run against real data or ship. Toggle off in dev with:
//   localStorage.setItem("classlab_rooms_mock", "off")  // then reload
//
// State lives in memory only, a page reload resets to the seed below.

import type {
  RoomRow,
  RoomDetail,
  RoomDetailStudent,
  RoomStudentSummary,
  NewRoomStudent,
} from "./api";

export const DEV_ROOMS_MOCK =
  import.meta.env.DEV && import.meta.env.VITE_CLASSLAB_DEMO !== "1" && // off under `pnpm demo` (its server owns rooms)
  (typeof window === "undefined" ||
    window.localStorage.getItem("classlab_rooms_mock") !== "off");

type MockStudent = {
  id: string;
  name: string;
  grade: number | null;
  token: string;
  created_at: string;
  last_seen_at: string | null;
  current_task_id: string | null;
  completed_task_ids: string[];
  total_elapsed_ms: number;
  lessons_done: number;
  /** Per-project completion %, keyed by projectId, powers the room's
   *  module → project → per-student progress matrix. */
  projectPct: Record<string, number>;
  /** Engagement metrics (mock) for the group rail + student drill-down. */
  metrics?: {
    paceLessonsPerWeek: number;
    firstTryRate: number;   // % of tasks solved on the first Run
    avgAttempts: number;    // avg Runs per task
    streakWeeks: number;
    sessionsPerWeek: number;
    totalTimeMin: number;
    status: "ahead" | "ontrack" | "help";
  };
  /** Per-lesson stats for the drill-down table, keyed by projectId. */
  lessonStats?: Record<string, { timeMin: number; attempts: number; firstTry: boolean }>;
  /** Rich peek-panel review data (dev preview): per-step block snapshots,
   *  per-step time, and Quiz Check answers, so the teacher view for a
   *  quiz lesson is visible locally without any prod data. */
  blocks_by_task?: Record<string, unknown>;
  task_timings?: Record<string, { startedAt?: number; completedAt?: number | null; elapsedMs?: number }>;
  quiz_events?: { payload: Record<string, unknown>; created_at: string }[];
};

type MockSession = { id: string; at: string; projectId: string; attendeeIds: string[] };

type MockRoom = {
  id: string;
  name: string;
  projectId: string;
  createdAt: string;
  students: MockStudent[];
  type: "demo" | "paid";
  scheduledAt: string | null;
  sessions: MockSession[];
  /** Paid rooms: module(s) the backend assigned + which projects the teacher
   *  has unlocked (one-way) for ALL students in the room. */
  modules?: string[];
  unlocked?: string[];
  /** Lessons the TEACHER has marked complete in this room (room-level
   *  progress, drives the classroom ordering "new → most completed"). */
  completed?: string[];
  /** D10 per-lesson "finished by all": projectId → students with
   *  `completed_at` set. Mock-only until PR-A2 adds it to GET /api/rooms/:id. */
  lessonFinished?: Record<string, number>;
};

let seq = 100;
const uid = (p: string) => `${p}-${(seq += 1)}`;
const tok = () =>
  Array.from({ length: 22 }, () =>
    "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"[
      Math.floor(Math.random() * 57)
    ],
  ).join("");
const ago = (mins: number) => new Date(Date.now() - mins * 60_000).toISOString();
// A class time today at a given local hour:minute, returned as UTC ISO
// (mirrors how the backend stores scheduled_at).
const todayAt = (h: number, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};
const inDays = (days: number, h: number, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

function mkStudent(
  name: string,
  grade: number | null,
  opts: Partial<MockStudent> = {},
): MockStudent {
  return {
    id: uid("stu"),
    name,
    grade,
    token: tok(),
    created_at: ago(60 * 24),
    last_seen_at: null,
    current_task_id: null,
    completed_task_ids: [],
    total_elapsed_ms: 0,
    lessons_done: 0,
    projectPct: {},
    ...opts,
  };
}

// ── Quiz-review demo (Lesson 1) ─────────────────────────────────────────
// A dev-only group mapped to tiny-l1-signal with students who have per-step
// time, per-step block snapshots, and Quiz Check answers, so the teacher
// peek panel's quiz review + timings render locally without any prod data.
type MoveOpcode = "movement_up" | "movement_down" | "movement_left" | "movement_right" | "movement_jump" | "tiny_call";
function flagProgram(moves: MoveOpcode[]): unknown {
  let next: { block: Record<string, unknown> } | undefined;
  for (let i = moves.length - 1; i >= 0; i--) {
    next = { block: { type: moves[i], ...(next ? { next } : {}) } };
  }
  return { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", x: 24, y: 24, ...(next ? { next } : {}) }] } };
}
function qEvt(taskId: string, beatIndex: number, question: string, optionLabel: string, correct: boolean, correctLabel: string, attempt: number, revealed: boolean, minsAgo: number) {
  return {
    payload: { projectId: "tiny-l1-signal", taskId, beatIndex, question, optionLabel, correct, correctIndex: 0, correctLabel, attempt, revealed },
    created_at: ago(minsAgo),
  };
}
const aria = mkStudent("Aria", 1, {
  last_seen_at: ago(2),
  current_task_id: "wrap-up",
  completed_task_ids: [
    "story-hook", "be-the-robot", "what-is-a-command", "commands-in-order", "quick-check",
    "jump-over", "call-for-pib", "big-crossing", "draw-a-line", "draw-a-square", "create-signal", "big-check",
  ],
  total_elapsed_ms: 24 * 60_000,
  lessons_done: 0,
  task_timings: {
    "what-is-a-command": { elapsedMs: 95_000 },
    "commands-in-order": { elapsedMs: 168_000 },
    "quick-check": { elapsedMs: 74_000 },
    "jump-over": { elapsedMs: 132_000 },
    "call-for-pib": { elapsedMs: 61_000 },
    "big-crossing": { elapsedMs: 121_000 },
    "draw-a-line": { elapsedMs: 58_000 },
    "draw-a-square": { elapsedMs: 141_000 },
    "create-signal": { elapsedMs: 96_000 },
    "big-check": { elapsedMs: 88_000 },
  },
  blocks_by_task: {
    "what-is-a-command": flagProgram(["movement_right"]),
    "commands-in-order": flagProgram(["movement_right", "movement_right", "movement_up"]),
    "jump-over": flagProgram(["movement_right", "movement_jump", "movement_right"]),
    "call-for-pib": flagProgram(["movement_up", "tiny_call"]),
    "big-crossing": flagProgram(["movement_right", "movement_right", "tiny_call", "movement_up"]),
  },
  quiz_events: [
    qEvt("quick-check", 0, "What is a command?", "One instruction that tells Tiny to do ONE thing", true, "One instruction that tells Tiny to do ONE thing", 1, false, 46),
    qEvt("quick-check", 1, "Tiny does your commands in what order?", "Top to bottom, one after another", true, "Top to bottom, one after another", 2, false, 45),
    qEvt("quick-check", 2, "You want Tiny to go RIGHT, then UP. Which block goes first?", "Move right", true, "Move right", 1, false, 44),
    qEvt("big-check", 0, "A command is…", "One exact instruction for Tiny", true, "One exact instruction for Tiny", 1, false, 8),
    qEvt("big-check", 1, "What makes the order of blocks matter?", "Tiny does them top-to-bottom, so a different order takes a different path", true, "Tiny does them top-to-bottom, so a different order takes a different path", 1, false, 8),
    qEvt("big-check", 2, "A wall blocks the way. Which block hops over it?", "➡️ Move right", false, "⤴️ Jump over", 2, true, 7),
    qEvt("big-check", 3, "How does Tiny shout for Pib?", "📣 Call for Pib", true, "📣 Call for Pib", 1, false, 7),
    qEvt("big-check", 4, "Tiny runs your plan and BONKS a wall. What most likely happened?", "The commands were in the wrong ORDER", true, "The commands were in the wrong ORDER", 1, false, 6),
  ],
});
const rohan = mkStudent("Rohan", 2, {
  last_seen_at: ago(9),
  current_task_id: "jump-over",
  completed_task_ids: ["story-hook", "be-the-robot", "what-is-a-command", "commands-in-order", "quick-check"],
  total_elapsed_ms: 12 * 60_000,
  task_timings: {
    "what-is-a-command": { elapsedMs: 140_000 },
    "commands-in-order": { elapsedMs: 210_000 },
    "quick-check": { elapsedMs: 165_000 },
    "jump-over": { elapsedMs: 39_000 },
  },
  blocks_by_task: {
    "what-is-a-command": flagProgram(["movement_right"]),
    "commands-in-order": flagProgram(["movement_up", "movement_right"]),
  },
  quiz_events: [
    qEvt("quick-check", 0, "What is a command?", "A big pile of all the blocks", false, "One instruction that tells Tiny to do ONE thing", 2, true, 30),
    qEvt("quick-check", 1, "Tiny does your commands in what order?", "Top to bottom, one after another", true, "Top to bottom, one after another", 2, false, 29),
    qEvt("quick-check", 2, "You want Tiny to go RIGHT, then UP. Which block goes first?", "Move right", true, "Move right", 1, false, 28),
  ],
});

// ── Seed data ───────────────────────────────────────────────────────────
// Two worlds: DEMOS (self-created Robo trials, walk-in, no schedule) and
// PAID CLASSES (backend-scheduled Tiny classrooms, each possibly on a
// different lesson + class time, each with an auto-logged session history).
// Students are created first so sessions can reference their real ids.
const ses = (daysAgo: number, projectId: string, attendeeIds: string[]): MockSession => ({
  id: uid("ses"),
  at: inDays(-daysAgo, 17, 0),
  projectId,
  attendeeIds,
});

const diya = mkStudent("Diya", 1, {
  last_seen_at: ago(1),
  current_task_id: "commands-in-order",
  completed_task_ids: ["what-is-a-command", "two-steps", "the-long-walk"],
  total_elapsed_ms: 38 * 60_000,
});
const kabir = mkStudent("Kabir", 2, {
  last_seen_at: ago(140),
  current_task_id: "two-steps",
  completed_task_ids: ["what-is-a-command"],
  total_elapsed_ms: 22 * 60_000,
});
const myra = mkStudent("Myra", 2, {
  last_seen_at: ago(48 * 60),
  current_task_id: "around-the-fork",
  completed_task_ids: ["what-is-a-plan"],
  total_elapsed_ms: 17 * 60_000,
  lessons_done: 1, // finished L1
});
const arjun = mkStudent("Arjun", 2, {
  last_seen_at: ago(60 * 24),
  current_task_id: "loop-the-rug",
  completed_task_ids: ["long-floorboard"],
  total_elapsed_ms: 51 * 60_000,
  lessons_done: 2, // finished L1 + L2
});
const ishaan = mkStudent("Ishaan", 2, { last_seen_at: ago(60 * 50), current_task_id: "around-the-fork", completed_task_ids: ["what-is-a-plan"], total_elapsed_ms: 28 * 60_000, lessons_done: 1 });
const sara = mkStudent("Sara", 1, { current_task_id: "what-is-a-command", completed_task_ids: [], total_elapsed_ms: 4 * 60_000 });
const imran = mkStudent("Imran", 2, { current_task_id: "what-is-a-command", completed_task_ids: [], total_elapsed_ms: 2 * 60_000 });
const aanya = mkStudent("Aanya", 2, { last_seen_at: ago(3), current_task_id: "save-whiskers", completed_task_ids: ["wake-up", "front-door"], total_elapsed_ms: 14 * 60_000 });
const vihaan = mkStudent("Vihaan", 1, { last_seen_at: ago(11), current_task_id: "front-door", completed_task_ids: ["wake-up"], total_elapsed_ms: 6 * 60_000 });

// Grades 3-8 paid rooms (SPEC §10.2 item 4): the teacher picker must offer
// How AI Works to a Grade 4 room, and group modules by band in a mixed room.
const zara = mkStudent("Zara", 4, { last_seen_at: ago(4), current_task_id: "fair-test", completed_task_ids: ["look-closely"], total_elapsed_ms: 9 * 60_000, lessons_done: 2 });
const leo = mkStudent("Leo", 4, { last_seen_at: ago(6), current_task_id: "envelope", completed_task_ids: ["look-closely", "fair-test"], total_elapsed_ms: 13 * 60_000, lessons_done: 2 });
const meher = mkStudent("Meher", 4, { last_seen_at: ago(60 * 26), current_task_id: "look-closely", completed_task_ids: [], total_elapsed_ms: 2 * 60_000, lessons_done: 1 });
const kian = mkStudent("Kian", 4, { last_seen_at: ago(15), current_task_id: "look-closely", completed_task_ids: [], total_elapsed_ms: 60_000, lessons_done: 2 });
const tara = mkStudent("Tara", 4, { last_seen_at: ago(60 * 3), current_task_id: "naive-parse", completed_task_ids: ["paragraph-problem"], total_elapsed_ms: 11 * 60_000, lessons_done: 2 });
const dev = mkStudent("Dev", 7, { last_seen_at: ago(20), current_task_id: "handle-it", completed_task_ids: ["paragraph-problem", "naive-parse"], total_elapsed_ms: 19 * 60_000, lessons_done: 1 });

const rooms: MockRoom[] = [
  // ── Quiz-review demo group (dev preview of the teacher peek panel) ──
  {
    id: "room-quiz-demo",
    name: "Quiz Demo · Lesson 1",
    type: "demo",
    projectId: "tiny-l1-signal",
    scheduledAt: null,
    createdAt: ago(60 * 24 * 3),
    students: [aria, rohan],
    sessions: [ses(1, "tiny-l1-signal", [aria.id, rohan.id])],
  },
  // ── Paid classes (scheduled, Tiny, varied lessons + times + history) ──
  {
    id: uid("room"),
    name: "Diya & Kabir",
    type: "paid",
    projectId: "tiny-l1-signal",
    scheduledAt: todayAt(17, 0), // today 5:00 PM
    createdAt: ago(60 * 24 * 16),
    students: [diya, kabir],
    sessions: [
      ses(2, "tiny-l1-signal", [diya.id, kabir.id]),
      ses(9, "tiny-l1-signal", [diya.id]), // Kabir missed
      ses(16, "tiny-l1-signal", [diya.id, kabir.id]),
    ],
  },
  {
    id: uid("room"),
    name: "Myra · 1:1",
    type: "paid",
    projectId: "tiny-l2-kitchen", // advanced to L2
    scheduledAt: todayAt(18, 30), // today 6:30 PM
    createdAt: ago(60 * 24 * 30),
    students: [myra],
    sessions: [
      ses(4, "tiny-l2-kitchen", [myra.id]),
      ses(11, "tiny-l1-signal", [myra.id]),
      ses(18, "tiny-l1-signal", [myra.id]),
      ses(25, "tiny-l1-signal", [myra.id]),
    ],
  },
  {
    id: uid("room"),
    name: "Arjun · 1:1",
    type: "paid",
    projectId: "tiny-l3-loops", // advanced to L3
    scheduledAt: inDays(1, 16, 0), // tomorrow 4:00 PM
    createdAt: ago(60 * 24 * 45),
    students: [arjun],
    sessions: [
      ses(3, "tiny-l3-loops", [arjun.id]),
      ses(10, "tiny-l2-kitchen", [arjun.id]),
      ses(17, "tiny-l2-kitchen", [arjun.id]),
      ses(24, "tiny-l1-signal", [arjun.id]),
    ],
  },
  {
    id: uid("room"),
    name: "Saturday cohort",
    type: "paid",
    projectId: "tiny-l1-signal",
    scheduledAt: inDays(3, 11, 0), // in 3 days, 11:00 AM
    createdAt: ago(60 * 24 * 5),
    students: [sara, imran],
    sessions: [ses(4, "tiny-l1-signal", [sara.id, imran.id])],
  },
  {
    id: uid("room"),
    name: "Ishaan · 1:1",
    type: "paid",
    projectId: "tiny-l2-kitchen",
    scheduledAt: inDays(-2, 17, 0), // 2 days ago, class run, not yet re-scheduled
    createdAt: ago(60 * 24 * 22),
    students: [ishaan],
    sessions: [ses(2, "tiny-l2-kitchen", [ishaan.id]), ses(9, "tiny-l1-signal", [ishaan.id])],
  },
  {
    id: "room-g4-how-ai-works",
    name: "Grade 4 · How AI Works",
    type: "paid",
    projectId: "blip-l3-train-test",
    scheduledAt: inDays(2, 15, 30),
    createdAt: ago(60 * 24 * 20),
    students: [zara, leo, meher, kian],
    sessions: [
      ses(5, "blip-l2-feed-it", [zara.id, leo.id, kian.id]),
      ses(12, "blip-l1-hatch", [zara.id, leo.id, meher.id, kian.id]),
    ],
    modules: ["how-ai-works"],
    unlocked: ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test"],
    completed: [],
    lessonFinished: { "blip-l1-hatch": 4, "blip-l2-feed-it": 3, "blip-l3-train-test": 0 },
  },
  {
    id: "room-mixed-1to1s",
    name: "Mixed 1:1s",
    type: "paid",
    projectId: "agent-l2-structure",
    scheduledAt: inDays(1, 18, 0),
    createdAt: ago(60 * 24 * 14),
    students: [tara, dev],
    sessions: [ses(6, "agent-l1-full-command", [tara.id, dev.id]), ses(13, "blip-l1-hatch", [tara.id])],
    modules: ["how-ai-works", "build-an-ai-agent"],
    unlocked: ["blip-l1-hatch", "agent-l1-full-command", "agent-l2-structure"],
    completed: [],
    lessonFinished: { "blip-l1-hatch": 1, "agent-l1-full-command": 2, "agent-l2-structure": 0 },
  },
  // ── Demos (Robo, walk-in, no schedule, no session history) ──
  {
    id: uid("room"),
    name: "Saturday Demo · 11 AM",
    type: "demo",
    projectId: "robo-big-day-out",
    scheduledAt: null,
    createdAt: ago(30),
    students: [aanya, vihaan],
    sessions: [],
  },
  {
    id: uid("room"),
    name: "Thursday Demo · 6 PM",
    type: "demo",
    projectId: "robo-big-day-out",
    scheduledAt: null,
    createdAt: ago(90),
    students: [], // "No students yet" empty state
    sessions: [],
  },
];

// ── Paid-room module assignment + unlock state + per-project progress ──
// Every paid room is assigned the Coding Fundamentals module; the teacher has
// unlocked a subset of its projects (one-way). Each student carries per-project
// completion %.
diya.projectPct = { "tiny-l1-signal": 100, "tiny-l2-kitchen": 30 };
kabir.projectPct = { "tiny-l1-signal": 60, "tiny-l2-kitchen": 0 };
myra.projectPct = { "tiny-l1-signal": 100, "tiny-l2-kitchen": 45 };
arjun.projectPct = { "tiny-l1-signal": 100, "tiny-l2-kitchen": 100, "tiny-l3-climb": 40 };
sara.projectPct = { "tiny-l1-signal": 15 };
imran.projectPct = { "tiny-l1-signal": 8 };
ishaan.projectPct = { "tiny-l1-signal": 100, "tiny-l2-kitchen": 50 };
// Engagement metrics + per-lesson stats (mock).
const setMetrics = (
  s: MockStudent,
  metrics: NonNullable<MockStudent["metrics"]>,
  lessonStats: MockStudent["lessonStats"],
) => { s.metrics = metrics; s.lessonStats = lessonStats; };
setMetrics(diya, { paceLessonsPerWeek: 1.0, firstTryRate: 68, avgAttempts: 1.7, streakWeeks: 4, sessionsPerWeek: 2, totalTimeMin: 150, status: "ontrack" }, {
  "tiny-l1-signal": { timeMin: 92, attempts: 1.4, firstTry: true },
  "tiny-l2-kitchen": { timeMin: 28, attempts: 2.1, firstTry: false },
});
setMetrics(kabir, { paceLessonsPerWeek: 0.4, firstTryRate: 41, avgAttempts: 3.3, streakWeeks: 1, sessionsPerWeek: 1, totalTimeMin: 72, status: "help" }, {
  "tiny-l1-signal": { timeMin: 64, attempts: 3.3, firstTry: false },
});
setMetrics(myra, { paceLessonsPerWeek: 0.9, firstTryRate: 73, avgAttempts: 1.5, streakWeeks: 3, sessionsPerWeek: 2, totalTimeMin: 134, status: "ontrack" }, {
  "tiny-l1-signal": { timeMin: 88, attempts: 1.3, firstTry: true },
  "tiny-l2-kitchen": { timeMin: 46, attempts: 1.8, firstTry: true },
});
setMetrics(arjun, { paceLessonsPerWeek: 1.6, firstTryRate: 82, avgAttempts: 1.3, streakWeeks: 6, sessionsPerWeek: 3, totalTimeMin: 261, status: "ahead" }, {
  "tiny-l1-signal": { timeMin: 70, attempts: 1.1, firstTry: true },
  "tiny-l2-kitchen": { timeMin: 84, attempts: 1.2, firstTry: true },
  "tiny-l3-climb": { timeMin: 51, attempts: 1.7, firstTry: false },
});
setMetrics(sara, { paceLessonsPerWeek: 0.3, firstTryRate: 60, avgAttempts: 1.9, streakWeeks: 1, sessionsPerWeek: 1, totalTimeMin: 18, status: "ontrack" }, {
  "tiny-l1-signal": { timeMin: 18, attempts: 1.9, firstTry: true },
});
setMetrics(imran, { paceLessonsPerWeek: 0.2, firstTryRate: 50, avgAttempts: 2.4, streakWeeks: 1, sessionsPerWeek: 1, totalTimeMin: 11, status: "help" }, {
  "tiny-l1-signal": { timeMin: 11, attempts: 2.4, firstTry: false },
});
setMetrics(ishaan, { paceLessonsPerWeek: 0.8, firstTryRate: 71, avgAttempts: 1.6, streakWeeks: 2, sessionsPerWeek: 2, totalTimeMin: 119, status: "ontrack" }, {
  "tiny-l1-signal": { timeMin: 81, attempts: 1.4, firstTry: true },
  "tiny-l2-kitchen": { timeMin: 38, attempts: 1.9, firstTry: false },
});

const setPaid = (name: string, unlocked: string[], completed: string[] = []) => {
  const r = rooms.find((x) => x.name === name);
  if (r) { r.modules = ["coding-fundamentals"]; r.unlocked = unlocked; r.completed = completed; }
};
setPaid("Diya & Kabir", ["tiny-l1-signal", "tiny-l2-kitchen"], ["tiny-l1-signal"]);
setPaid("Myra · 1:1", ["tiny-l1-signal", "tiny-l2-kitchen"], ["tiny-l1-signal"]);
setPaid("Arjun · 1:1", ["tiny-l1-signal", "tiny-l2-kitchen", "tiny-l3-climb"], ["tiny-l1-signal", "tiny-l2-kitchen"]);
setPaid("Saturday cohort", ["tiny-l1-signal"], []);
setPaid("Ishaan · 1:1", ["tiny-l1-signal", "tiny-l2-kitchen"], ["tiny-l1-signal"]);
// Demonstrate scale: a room assigned many modules (the extras have no JSON yet,
// so they render as empty "coming soon" modules).
{
  const r = rooms.find((x) => x.name === "Arjun · 1:1");
  if (r) r.modules = ["coding-fundamentals", "game-maker", "creative-coding", "robotics-basics", "web-builder", "ai-explorers", "math-quests", "science-lab", "music-makers", "story-coders"];
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

function toSummary(s: MockStudent): RoomStudentSummary {
  return {
    id: s.id,
    name: s.name,
    grade: s.grade,
    currentTaskId: s.current_task_id,
    completedCount: s.completed_task_ids.length,
    lastActive: s.last_seen_at,
    lessonsCompleted: s.lessons_done,
  };
}
function toDetailStudent(s: MockStudent): RoomDetailStudent {
  return {
    id: s.id,
    name: s.name,
    grade: s.grade,
    token: s.token,
    created_at: s.created_at,
    last_seen_at: s.last_seen_at,
    projectPct: s.projectPct,
    metrics: s.metrics,
    lessonStats: s.lessonStats,
  };
}

// ── Mock endpoint implementations ───────────────────────────────────────
export const devRooms = {
  list(): { rooms: RoomRow[] } {
    return {
      rooms: clone(
        rooms.map((r) => ({
          id: r.id,
          name: r.name,
          projectId: r.projectId,
          createdAt: r.createdAt,
          students: r.students.map(toSummary),
          type: r.type,
          scheduledAt: r.scheduledAt,
          completedLessons: (r.completed ?? []).length,
        })),
      ),
    };
  },

  get(roomId: string): RoomDetail {
    const r = rooms.find((x) => x.id === roomId) ?? rooms[0];
    return clone({
      room: {
        id: r.id,
        name: r.name,
        projectId: r.projectId,
        createdAt: r.createdAt,
        type: r.type,
        scheduledAt: r.scheduledAt,
        modules: r.modules ?? [],
        unlocked: r.unlocked ?? [],
        completed: r.completed ?? [],
      },
      ...(r.lessonFinished ? { lessonFinished: r.lessonFinished } : {}),
      sessions: [...r.sessions].sort((a, b) => b.at.localeCompare(a.at)),
      students: r.students.map(toDetailStudent),
      progress: r.students.map((s) => ({
        student_id: s.id,
        project_id: r.projectId,
        current_task_id: s.current_task_id,
        completed_task_ids: s.completed_task_ids,
        total_elapsed_ms: s.total_elapsed_ms,
        blocks_json: null,
        updated_at: s.last_seen_at ?? s.created_at,
      })),
    });
  },

  getStudent(roomId: string, studentId: string) {
    const r = rooms.find((x) => x.id === roomId);
    const s = r?.students.find((x) => x.id === studentId);
    return clone({
      student: s ? { id: s.id, name: s.name, grade: s.grade } : { id: studentId, name: "Student", grade: null },
      progress: s
        ? {
            project_id: r!.projectId,
            current_task_id: s.current_task_id,
            completed_task_ids: s.completed_task_ids,
            total_elapsed_ms: s.total_elapsed_ms,
            blocks_json: s.current_task_id ? (s.blocks_by_task?.[s.current_task_id] ?? null) : null,
            blocks_by_task: s.blocks_by_task ?? null,
            extra: s.task_timings ? { taskTimings: s.task_timings } : null,
            updated_at: s.last_seen_at ?? s.created_at,
          }
        : null,
      quizEvents: s?.quiz_events ?? [],
    });
  },

  create(args: { name: string; projectId: string; students: NewRoomStudent[] }) {
    const room: MockRoom = {
      id: uid("room"),
      name: args.name,
      type: "demo", // the in-app create flow is the demo flow
      scheduledAt: null,
      projectId: args.projectId,
      createdAt: new Date().toISOString(),
      students: args.students.map((s) => mkStudent(s.name, s.grade)),
      sessions: [],
    };
    rooms.unshift(room);
    return clone({
      room: { id: room.id, name: room.name, projectId: room.projectId, createdAt: room.createdAt },
      students: room.students.map(toDetailStudent),
    });
  },

  addStudents(roomId: string, students: NewRoomStudent[]) {
    const r = rooms.find((x) => x.id === roomId);
    const added = students.map((s) => mkStudent(s.name, s.grade));
    if (r) r.students.push(...added);
    return clone({ students: added.map(toDetailStudent) });
  },

  regenerate(roomId: string, studentId: string) {
    const s = rooms.find((x) => x.id === roomId)?.students.find((y) => y.id === studentId);
    if (s) s.token = tok();
    return clone({ student: { id: studentId, name: s?.name ?? "Student", token: s?.token ?? tok() } });
  },

  archive(roomId: string) {
    const i = rooms.findIndex((x) => x.id === roomId);
    if (i >= 0) rooms.splice(i, 1);
    return { ok: true };
  },

  unlock(roomId: string, projectId: string) {
    const r = rooms.find((x) => x.id === roomId);
    if (r) {
      r.unlocked = r.unlocked ?? [];
      if (!r.unlocked.includes(projectId)) r.unlocked.push(projectId); // one-way
    }
    return { ok: true, unlocked: clone(r?.unlocked ?? []) };
  },
  // Set the ACTIVE lesson the whole room works on (what students open). Also
  // unlocks it one-way, unlocking is permanent, so switching back among
  // already-unlocked lessons is free (no re-confirm on the teacher side).
  setLesson(roomId: string, projectId: string) {
    const r = rooms.find((x) => x.id === roomId);
    if (r) {
      r.projectId = projectId;
      r.unlocked = r.unlocked ?? [];
      if (!r.unlocked.includes(projectId)) r.unlocked.push(projectId);
    }
    return { ok: true, projectId, unlocked: clone(r?.unlocked ?? []) };
  },

  // Teacher marks a lesson complete in this room (toggle, for the mock).
  completeLesson(roomId: string, projectId: string) {
    const r = rooms.find((x) => x.id === roomId);
    if (r) {
      r.completed = r.completed ?? [];
      r.completed = r.completed.includes(projectId)
        ? r.completed.filter((p) => p !== projectId)
        : [...r.completed, projectId];
    }
    return { ok: true, completed: clone(r?.completed ?? []) };
  },
};
