// LOCAL DEMO ONLY. The seed for `pnpm demo`: one teacher (Ms. Rao), her rooms
// and students, and progress that makes every screen show something real.
//
// Fixture set: SPEC §10.2 item 4 (docs/student-home-portfolio/SPEC.md).
// Every project id and task id below is a real one from client/src/data; the
// store runs checkSeed() on every reseed and prints a SEED WARNING for any id
// that does not exist, so a renamed lesson shows up instead of silently
// rendering an empty card.
//
// Ids are uuid-shaped like the real database's, so client code that parses
// ids (lib/playLibraryRestore.ts libraryStamp) behaves as it does on prod.
import fs from "node:fs";
import path from "node:path";
import {
  DEMO_STATE_VERSION,
  type DemoProgress,
  type DemoRoom,
  type DemoState,
  type DemoStudent,
} from "./types";

const id = (kind: "a" | "b" | "c", n: number) =>
  `d${kind}000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const DEMO_TEACHER_ID = id("c", 1);

/** Task ids, copied from the lesson JSON (checkSeed verifies them). */
const TASKS: Record<string, string[]> = {
  "tiny-l1-signal": ["story-hook", "be-the-robot", "what-is-a-command", "commands-in-order", "quick-check", "jump-over", "call-for-pib", "big-crossing", "draw-a-line", "draw-a-square", "create-signal", "big-check", "wrap-up", "you-did-it"],
  "tiny-l2-kitchen": ["kitchen-arrival", "trace-first", "what-is-a-plan", "order-the-path", "long-counter", "quick-check", "broken-plan", "fix-again", "design-your-kitchen", "big-check", "plan-first", "you-did-it"],
  "tiny-l3-loops": ["the-living-room", "clap-loop", "whats-a-loop", "loop-across", "weave-it", "count-it", "quick-check", "fix-the-plan", "build-stairs", "big-check", "loop-master", "you-did-it"],
  "blip-l1-hatch": ["paper-sort", "look-closely", "lab-hatch", "crew-check", "one-result", "fix-the-name", "my-hatch", "big-check", "what-we-learned"],
  "blip-l2-feed-it": ["paper-sort", "look-closely", "lab-queue", "crew-check", "find-the-copy", "make-sense", "my-collection", "big-check", "what-we-learned"],
  "blip-l3-train-test": ["look-closely", "fair-test", "envelope", "crew-check", "make-sense", "two-versions", "fix-the-report", "big-check", "what-we-learned"],
  "blip-l4-new-eyes": ["paper-swap", "look-closely", "other-hands", "crew-check", "make-sense", "new-artist-claim", "my-variety", "big-check", "what-we-learned"],
  "blip-l5-break-it": ["paper-fault", "look-closely", "sandbox-sabotage", "crew-check", "junk-fault", "make-sense", "sabotage-report", "big-check", "what-we-learned"],
  "agent-l1-full-command": ["the-switch", "first-call", "three-times", "no-error", "wrap"],
  "agent-l2-structure": ["paragraph-problem", "naive-parse", "handle-it", "agent-card"],
  "agent-l3-prompt-is-code": ["not-a-message", "vague-vs-sharp", "review-it", "card-line"],
  "agent-l4-give-it-hands": ["the-gap", "register-tool", "read-trace", "card-touch"],
  "agent-l5-wrong-tool": ["untrusted", "asked-back", "invented-tool", "card-refuse"],
  "agent-l6-chaining": ["what-is-a-chain", "build-chain", "decay", "card-steps"],
  "agent-l7-guardrails": ["blast-radius", "approval-gate", "bounds", "card-refuses"],
  "agent-l8-real-task": ["whose-time", "interview", "write-spec", "out-of-scope"],
  "agent-l9-build": ["the-parts", "assemble", "peer-review", "act-on-it"],
  "agent-l10-handover": ["hands-off", "finish-card", "hand-it-over", "what-you-built"],
  "robo-junior": ["wake-up", "to-the-rocket", "gather-parts", "quick-check", "climb-tall", "climb-loop", "blast-off"],
};

/** Steps whose stage scores a win with mastery stars (AppLabPanel's
 *  BlockLab maze steps, `stageType: "maze"` in the lesson JSON). A finished
 *  lesson's seed records 3 stars on each, as the real win path does
 *  (handleMazeWin -> recordTaskStars; forcing is strict, so a recorded win is
 *  always 3). Story, quick-check and trainer steps never record stars. */
const STARRED: Record<string, string[]> = {
  "tiny-l1-signal": ["what-is-a-command", "commands-in-order", "jump-over", "call-for-pib", "big-crossing", "draw-a-line", "draw-a-square", "create-signal"],
  "tiny-l2-kitchen": ["what-is-a-plan", "order-the-path", "long-counter", "broken-plan", "fix-again", "design-your-kitchen"],
  "tiny-l3-loops": [],
};

/** Where a child is in one lesson. `upTo` = the current task: every task
 *  before it is done. `done: true` = the whole lesson finished. */
type Where = { done: true; mins: number; daysAgo: number } | { upTo: string; mins: number; minsAgo: number };

type StudentSpec = {
  n: number;
  name: string;
  grade: number | null;
  /** Tail of the play token (the whole token is `demo-<room>-<tail>`). */
  tail: string;
  lastSeenMinsAgo: number | null;
  lessons: Record<string, Where>;
};

type RoomSpec = {
  n: number;
  slug: string;
  name: string;
  type: "classroom" | "demo";
  module: string | null;
  active: string;
  unlocked: string[];
  createdDaysAgo: number;
  students: StudentSpec[];
};

const BLIP = ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it"];

export const ROOM_SPECS: RoomSpec[] = [
  {
    n: 1,
    slug: "g1",
    name: "Grade 1 · Coding Fundamentals",
    type: "classroom",
    module: "coding-fundamentals",
    active: "tiny-l3-loops",
    unlocked: ["tiny-l1-signal", "tiny-l2-kitchen", "tiny-l3-loops"],
    createdDaysAgo: 21,
    students: [
      { n: 1, name: "Diya", grade: 1, tail: "diya-play-link", lastSeenMinsAgo: 6, lessons: {
        "tiny-l1-signal": { done: true, mins: 41, daysAgo: 14 },
        "tiny-l2-kitchen": { done: true, mins: 44, daysAgo: 7 },
        "tiny-l3-loops": { upTo: "loop-across", mins: 12, minsAgo: 6 },
      } },
      { n: 2, name: "Kabir", grade: 2, tail: "kabir-play-link", lastSeenMinsAgo: 60 * 26, lessons: {
        "tiny-l1-signal": { done: true, mins: 48, daysAgo: 13 },
        "tiny-l2-kitchen": { upTo: "order-the-path", mins: 15, minsAgo: 60 * 26 },
      } },
      // SPEC §10.2 item 4: a Kindergarten child in a Grades 1-2 room
      { n: 3, name: "Mia", grade: 0, tail: "mia-play-link", lastSeenMinsAgo: 60 * 50, lessons: {
        "tiny-l1-signal": { upTo: "commands-in-order", mins: 9, minsAgo: 60 * 50 },
      } },
      // SPEC §10.2 item 4: a child with no grade set
      { n: 4, name: "Sam", grade: null, tail: "sam-play-link", lastSeenMinsAgo: null, lessons: {} },
    ],
  },
  {
    n: 2,
    slug: "g4",
    name: "Grade 4 · How AI Works",
    type: "classroom",
    module: "how-ai-works",
    active: "blip-l5-break-it",
    unlocked: BLIP,
    createdDaysAgo: 35,
    students: [
      // the child who is mid-lesson right now
      { n: 11, name: "Anika", grade: 4, tail: "anika-play-link", lastSeenMinsAgo: 3, lessons: {
        "blip-l1-hatch": { done: true, mins: 43, daysAgo: 28 },
        "blip-l2-feed-it": { done: true, mins: 46, daysAgo: 21 },
        "blip-l3-train-test": { done: true, mins: 40, daysAgo: 14 },
        "blip-l4-new-eyes": { done: true, mins: 45, daysAgo: 7 },
        "blip-l5-break-it": { upTo: "junk-fault", mins: 18, minsAgo: 3 },
      } },
      // the child who finished L1-L3
      { n: 12, name: "Rohan", grade: 4, tail: "rohan-play-link", lastSeenMinsAgo: 60 * 24 * 6, lessons: {
        "blip-l1-hatch": { done: true, mins: 39, daysAgo: 27 },
        "blip-l2-feed-it": { done: true, mins: 50, daysAgo: 20 },
        "blip-l3-train-test": { done: true, mins: 44, daysAgo: 6 },
      } },
      { n: 13, name: "Zara", grade: 4, tail: "zara-play-link", lastSeenMinsAgo: 60 * 24 * 2, lessons: {
        "blip-l1-hatch": { done: true, mins: 47, daysAgo: 26 },
        "blip-l2-feed-it": { upTo: "find-the-copy", mins: 20, minsAgo: 60 * 24 * 2 },
      } },
      { n: 14, name: "Vivaan", grade: 4, tail: "vivaan-play-link", lastSeenMinsAgo: null, lessons: {} },
    ],
  },
  {
    n: 3,
    slug: "g7",
    name: "Grade 7 · Build an AI Agent",
    type: "classroom",
    module: "build-an-ai-agent",
    active: "agent-l2-structure",
    unlocked: ["agent-l1-full-command", "agent-l2-structure"],
    createdDaysAgo: 12,
    students: [
      { n: 21, name: "Kiran", grade: 7, tail: "kiran-play-link", lastSeenMinsAgo: 25, lessons: {
        "agent-l1-full-command": { done: true, mins: 38, daysAgo: 7 },
        "agent-l2-structure": { upTo: "naive-parse", mins: 11, minsAgo: 25 },
      } },
      { n: 22, name: "Tara", grade: 7, tail: "tara-play-link", lastSeenMinsAgo: 60 * 24 * 7, lessons: {
        "agent-l1-full-command": { done: true, mins: 42, daysAgo: 7 },
      } },
    ],
  },
  {
    // One room, two 1:1 children in different bands. A real `classes` row has
    // ONE module_id, so this room has none (null), and the teacher has opened
    // one lesson from each band. See README "Defaults chosen".
    n: 4,
    slug: "mix",
    name: "Mixed 1:1s",
    type: "classroom",
    module: null,
    active: "blip-l1-hatch",
    unlocked: ["blip-l1-hatch", "agent-l1-full-command"],
    createdDaysAgo: 9,
    students: [
      { n: 31, name: "Nisha", grade: 4, tail: "nisha-play-link", lastSeenMinsAgo: 60 * 3, lessons: {
        "blip-l1-hatch": { upTo: "lab-hatch", mins: 14, minsAgo: 60 * 3 },
      } },
      { n: 32, name: "Dev", grade: 7, tail: "dev-play-link", lastSeenMinsAgo: 60 * 24, lessons: {
        "agent-l1-full-command": { done: true, mins: 36, daysAgo: 1 },
      } },
    ],
  },
  {
    // DEMO FIXTURE persona (portfolio request, SYNC "Portfolio routes in pnpm
    // demo"): a Grade 7 child whose Agent Card capstone is OPEN and finished,
    // with the CT-4 wall copy already saved (see seedFiles below), so the paid
    // "Send to my teacher" flow can be tried from the launcher. Kiran in the
    // g7 room above stays LOCKED (L1-L2 only) so the closed path is still shown.
    n: 6,
    slug: "g7card",
    name: "Grade 7 · Agent Card ready (DEMO FIXTURE)",
    type: "classroom",
    module: "build-an-ai-agent",
    active: "agent-l10-handover",
    unlocked: [
      "agent-l1-full-command", "agent-l2-structure", "agent-l3-prompt-is-code", "agent-l4-give-it-hands",
      "agent-l5-wrong-tool", "agent-l6-chaining", "agent-l7-guardrails", "agent-l8-real-task",
      "agent-l9-build", "agent-l10-handover",
    ],
    createdDaysAgo: 40,
    students: [
      { n: 51, name: "Meera", grade: 7, tail: "meera-play-link", lastSeenMinsAgo: 30, lessons: {
        // L1-L9 finished too, so /home reads as a child at the end of the
        // module rather than "start Lesson 2" (QA2-08).
        "agent-l1-full-command": { done: true, mins: 40, daysAgo: 35 },
        "agent-l2-structure": { done: true, mins: 38, daysAgo: 31 },
        "agent-l3-prompt-is-code": { done: true, mins: 41, daysAgo: 27 },
        "agent-l4-give-it-hands": { done: true, mins: 39, daysAgo: 23 },
        "agent-l5-wrong-tool": { done: true, mins: 42, daysAgo: 19 },
        "agent-l6-chaining": { done: true, mins: 37, daysAgo: 15 },
        "agent-l7-guardrails": { done: true, mins: 40, daysAgo: 11 },
        "agent-l8-real-task": { done: true, mins: 43, daysAgo: 7 },
        "agent-l9-build": { done: true, mins: 45, daysAgo: 3 },
        "agent-l10-handover": { done: true, mins: 44, daysAgo: 0 },
      } },
    ],
  },
  {
    n: 5,
    slug: "demo",
    name: "Saturday Demo · Robo",
    type: "demo",
    module: null,
    active: "robo-junior",
    unlocked: [],
    createdDaysAgo: 0,
    students: [
      { n: 41, name: "Aanya", grade: 1, tail: "aanya-play-link", lastSeenMinsAgo: null, lessons: {} },
    ],
  },
];

export const tokenOf = (room: RoomSpec, s: StudentSpec) => `demo-${room.slug}-${s.tail}`;

export function buildSeed(now: number): DemoState {
  const iso = (msAgo: number) => new Date(now - msAgo).toISOString();
  const MIN = 60_000;
  const DAY = 24 * 60 * MIN;

  const rooms: DemoRoom[] = [];
  const students: DemoStudent[] = [];
  const progress: DemoProgress[] = [];

  for (const r of ROOM_SPECS) {
    const roomId = id("a", r.n);
    rooms.push({
      id: roomId,
      teacher_id: DEMO_TEACHER_ID,
      name: r.name,
      project_id: r.active,
      type: r.type,
      module_id: r.module,
      unlocked_projects: [...r.unlocked],
      completed: [],
      created_at: iso(r.createdDaysAgo * DAY + 60 * MIN),
      archived_at: null,
    });
    for (const s of r.students) {
      const sid = id("b", s.n);
      const token = tokenOf(r, s);
      students.push({
        id: sid,
        class_id: roomId,
        name: s.name,
        grade: s.grade,
        type: r.type === "classroom" ? "paid" : "demo",
        token,
        token_prefix: token.slice(0, 8),
        created_at: iso(r.createdDaysAgo * DAY),
        last_seen_at: s.lastSeenMinsAgo == null ? null : iso(s.lastSeenMinsAgo * MIN),
        deleted_at: null,
      });
      for (const [projectId, where] of Object.entries(s.lessons)) {
        const tasks = TASKS[projectId] ?? [];
        const doneAll = "done" in where;
        const at = doneAll ? now - where.daysAgo * DAY : now - where.minsAgo * MIN;
        const cut = doneAll ? tasks.length : Math.max(0, tasks.indexOf(where.upTo));
        const completed = tasks.slice(0, cut);
        const current = doneAll ? tasks[tasks.length - 1] ?? null : where.upTo;
        const elapsed = where.mins * MIN;
        const completedAt = doneAll ? at : null;
        progress.push({
          student_id: sid,
          room_id: roomId,
          project_id: projectId,
          current_task_id: current,
          completed_task_ids: completed,
          total_elapsed_ms: elapsed,
          blocks_json: null,
          blocks_by_task: null,
          rescued_friends: [],
          // The client's own state blob (store.ts ProjectStateLocal, partial):
          // what GET /progress hands back for the workspace to hydrate from.
          extra: {
            projectId,
            currentTaskId: current,
            completedTaskIds: completed,
            totalElapsedMs: elapsed,
            introSeen: true,
            startedAt: at - elapsed,
            completedAt,
            celebratedCompletionAt: completedAt,
            // Mastery stars per won step (store.ts starsByTask; the module
            // page's star column, lib/lessonStars). Finished lessons only.
            ...(doneAll && (STARRED[projectId]?.length ?? 0) > 0
              ? {
                  appLabProjects: {
                    [projectId]: {
                      starsByTask: Object.fromEntries((STARRED[projectId] ?? []).map((t) => [t, 3])),
                      lastSaved: at,
                    },
                  },
                }
              : {}),
          },
          completed_at: completedAt == null ? null : new Date(completedAt).toISOString(),
          updated_at: new Date(at).toISOString(),
        });
      }
    }
  }

  return {
    version: DEMO_STATE_VERSION,
    seededAt: new Date(now).toISOString(),
    teacher: {
      id: DEMO_TEACHER_ID,
      email: "ms.rao@demo.classlab.invalid",
      display_name: "Ms. Rao",
      isAdmin: false,
      canManageInvites: false,
    },
    rooms,
    students,
    progress,
    teacherProgress: {},
    events: [],
    ledger: [],
    files: [],
    assets: [],
    projectStates: [],
    ext: {},
  };
}

/** Every project id the seed uses must be in the catalog, and every task id in
 *  that lesson's JSON. Returns human-readable warnings (empty = all good). */
export function checkSeed(state: DemoState, dataDir: string): string[] {
  const warnings: string[] = [];
  let catalogIds = new Set<string>();
  let moduleIds = new Set<string>();
  try {
    const catalog = JSON.parse(fs.readFileSync(path.join(dataDir, "catalog.generated.json"), "utf8")) as {
      lessons: { id: string }[];
      modules: { id: string }[];
    };
    catalogIds = new Set(catalog.lessons.map((l) => l.id));
    moduleIds = new Set(catalog.modules.map((m) => m.id));
  } catch (e) {
    return [`could not read catalog.generated.json: ${(e as Error).message}`];
  }
  const taskCache = new Map<string, Set<string> | null>();
  const tasksOf = (projectId: string) => {
    if (!taskCache.has(projectId)) {
      try {
        const p = JSON.parse(fs.readFileSync(path.join(dataDir, "projects", `${projectId}.json`), "utf8")) as {
          tasks?: { id: string }[];
        };
        taskCache.set(projectId, new Set((p.tasks ?? []).map((t) => t.id)));
      } catch {
        taskCache.set(projectId, null);
      }
    }
    return taskCache.get(projectId)!;
  };
  for (const r of state.rooms) {
    if (r.module_id && !moduleIds.has(r.module_id)) warnings.push(`room "${r.name}": unknown module ${r.module_id}`);
    for (const p of [r.project_id, ...r.unlocked_projects]) {
      if (!catalogIds.has(p)) warnings.push(`room "${r.name}": unknown lesson ${p}`);
    }
  }
  for (const row of state.progress) {
    if (!catalogIds.has(row.project_id)) warnings.push(`progress: unknown lesson ${row.project_id}`);
    const tasks = tasksOf(row.project_id);
    if (!tasks) {
      warnings.push(`progress: no lesson file for ${row.project_id}`);
      continue;
    }
    for (const t of [...row.completed_task_ids, row.current_task_id].filter(Boolean) as string[]) {
      if (!tasks.has(t)) warnings.push(`progress: ${row.project_id} has no task "${t}"`);
    }
    const extra = row.extra as { appLabProjects?: Record<string, { starsByTask?: Record<string, number> }> } | null;
    for (const t of Object.keys(extra?.appLabProjects?.[row.project_id]?.starsByTask ?? {})) {
      if (!tasks.has(t)) warnings.push(`progress: ${row.project_id} has stars for no task "${t}" (STARRED in seed.ts)`);
    }
    // A finished lesson must have every step done, or the room and /home
    // disagree ("10 of 10 lessons" next to "13 of 41 steps", QA3-06). This
    // is what a lesson missing from TASKS above looks like.
    if (row.completed_at && row.completed_task_ids.length !== tasks.size) {
      warnings.push(`progress: ${row.project_id} is marked done with ${row.completed_task_ids.length} of ${tasks.size} steps (add it to TASKS in seed.ts)`);
    }
  }
  return warnings;
}

/** Files the seed writes to the demo file store on reseed. DEMO FIXTURE only:
 *  agent-l10-handover does not write agent_card_final.json yet (CT-4 lands
 *  after PR-S), so the g7card child gets the copy CT-4 will produce. Same
 *  id and path scheme as POST /api/play/output (routes/play.ts). First names
 *  and roles only, never a full name (PIECE-CONTRACT §4 item 3). */
export function seedFiles(state: DemoState): { id: string; path: string; mime: string; data: Buffer }[] {
  const room = state.rooms.find((r) => r.name.startsWith("Grade 7 · Agent Card ready"));
  const child = room && state.students.find((s) => s.class_id === room.id && s.name === "Meera");
  if (!child) return [];
  const pid = "agent-l10-handover";
  const name = "agent_card_final.json";
  const card = {
    For: "my gran",
    Job: "Tells her if she needs an umbrella on Sunday",
    "Not doing": "It never books anything",
    Steps: "Reads the forecast and sends one line",
  };
  return [{
    id: `play-out-${child.id}-${pid}-${name}`,
    path: `students/${child.id}/${pid}/outputs/${name}`,
    mime: "application/json",
    data: Buffer.from(JSON.stringify(card)),
  }];
}
