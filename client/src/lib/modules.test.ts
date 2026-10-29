/**
 * lib/modules.ts + data/modules/schema.ts (SPEC §9.1, WP2), on today's data.
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/modules.test.ts
 *
 * Manifests are imported as static JSON and run through parseManifest (never
 * through data/modules/index.ts, which globs). The expected-values table is
 * SPEC §9.1's, UPDATED per SYNC.md "Layout session: reply on PIECE-CONTRACT.md":
 * the final is the manifest's kind:"project" slot row, ready only with a
 * capstone marker, so how-ai-works is coming/placeholder (L9 Drop Day is NOT
 * its final). The markers have landed (agent-l10-handover, m8-l10-ship-day):
 * with the real lookup (portfolio's markerOf over the catalog, the same rule
 * lib/portfolio/pieceData.ts binds in the browser) agent and m8 are READY.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import aiInside from "../data/modules/ai-inside-your-product.json";
import agent from "../data/modules/build-an-ai-agent.json";
import codingFundamentals from "../data/modules/coding-fundamentals.json";
import howAiWorks from "../data/modules/how-ai-works.json";
import teachTheMachine from "../data/modules/teach-the-machine.json";
import { parseManifest, type ModuleManifest } from "../data/modules/schema.ts";
import {
  bandVoice,
  cleanSummary,
  finalLessonOfManifest,
  finalModuleOfManifests,
  gradeVoice,
  moduleCounts,
  moduleView,
  paidCurriculumOf,
  paidModuleOf,
  studentScope,
  type CapstoneMarker,
  type PieceOf,
} from "./modules.ts";
import { mergeLessonProgress, type LessonProgress } from "./studentProgress.ts";
import { getLesson } from "./catalog.ts";
import { markerOf } from "./portfolio/pieces.ts";

const RAW = { codingFundamentals, teachTheMachine, howAiWorks, agent, aiInside };
const M = {
  cf: parseManifest(codingFundamentals),
  ttm: parseManifest(teachTheMachine),
  haw: parseManifest(howAiWorks),
  agent: parseManifest(agent),
  m8: parseManifest(aiInside),
};
const ALL: ModuleManifest[] = Object.values(M);
const NO_PIECES: PieceOf = () => null;
const capstone = (title: string, fixStep: string, piece = "sheet"): CapstoneMarker => ({ role: "capstone", piece, title, fixStep });

// ── schema ────────────────────────────────────────────────────────────────

test("all five manifests parse, each with 1-6 skills and exactly one kind:project slot row", () => {
  assert.deepEqual(ALL.map((m) => m.id), [
    "coding-fundamentals", "teach-the-machine", "how-ai-works", "build-an-ai-agent", "ai-inside-your-product",
  ]);
  for (const m of ALL) {
    assert.ok((m.skills?.length ?? 0) >= 1 && (m.skills?.length ?? 0) <= 6, `${m.id} skills`);
    assert.equal(m.lessons.filter((l) => l.kind === "project").length, 1, `${m.id} slot rows`);
  }
});

test("the capstone slot rows are the four named lessons plus how-ai-works' new placeholder L10", () => {
  const slot = (m: ModuleManifest) => {
    const r = m.lessons.find((l) => l.kind === "project")!;
    return { n: r.n, status: r.status, projectId: r.projectId ?? null, title: r.title };
  };
  assert.deepEqual(slot(M.cf), { n: 10, status: "placeholder", projectId: "tiny-l10-capstone", title: "Home at Last" });
  assert.deepEqual(slot(M.ttm), { n: 10, status: "placeholder", projectId: "doodle-l10-expo", title: "The Doodle Expo" });
  assert.deepEqual(slot(M.haw), { n: 10, status: "placeholder", projectId: null, title: "Final project" });
  assert.deepEqual(slot(M.agent), { n: 10, status: "open", projectId: "agent-l10-handover", title: "Handover" });
  assert.deepEqual(slot(M.m8), { n: 10, status: "open", projectId: "m8-l10-ship-day", title: "Ship Day" });
  assert.equal(M.haw.lessons.find((l) => l.projectId === "blip-l9-drop-day")?.kind, undefined, "Drop Day is not a slot");
});

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const rejects = (mutate: (m: any) => void, re: RegExp) => {
  const bad = clone(RAW.codingFundamentals) as any;
  mutate(bad);
  assert.throws(() => parseManifest(bad), re);
};

test("schema rejects: emoji, em-dash and 'master' in skills; more than 6 skills; a skill naming no row", () => {
  rejects((m) => (m.skills[0].text = "Loops 🔁"), /no emoji/);
  rejects((m) => (m.skills[0].text = "Loops — again"), /em-dash/);
  rejects((m) => (m.skills[0].text = "Master loops"), /master/);
  rejects((m) => (m.skills = Array.from({ length: 7 }, (_, i) => ({ text: `Skill ${i}`, lesson: 1 }))), /6/);
  rejects((m) => (m.skills[0].lesson = 42), /not a row/);
});

test("schema rejects: two slot rows, unknown keys (wing, finalPiece), an open row without projectId, misnumbered rows", () => {
  rejects((m) => (m.lessons[8].kind = "project"), /at most one/);
  rejects((m) => (m.lessons[0].wing = "west"), /Unrecognized key/);
  rejects((m) => (m.finalPiece = { kind: "sheet", title: "x", fixStep: "y" }), /Unrecognized key/);
  rejects((m) => delete m.lessons[0].projectId, /projectId/);
  rejects((m) => (m.lessons[1].n = 7), /numbered/);
  rejects((m) => (m.lessons[0].kind = "capstone"), /Invalid literal/);
});

// ── memberships, counts ───────────────────────────────────────────────────

test("paidModuleOf reads the PAID membership, never memberships[0]", () => {
  assert.equal(getLesson("tiny-l1-signal")?.memberships[0].audience, "demo", "fixture premise: L1's first membership is the demo taster");
  assert.equal(paidModuleOf("tiny-l1-signal"), "coding-fundamentals");
  assert.equal(paidCurriculumOf("tiny-l1-signal"), "coding-g1-2-paid");
  assert.equal(paidModuleOf("blip-l3-train-test"), "how-ai-works");
  assert.equal(paidModuleOf("agent-l10-handover"), "build-an-ai-agent");
  assert.equal(paidModuleOf("robo-big-day-out"), null, "a demo-only lesson has no paid module");
  assert.equal(paidModuleOf("no-such-lesson"), null);
});

test("moduleCounts: 9/9/9/10/10 published lessons; teacher-preview and placeholders never count", () => {
  const totals = ALL.map((m) => moduleCounts(m.id, () => false).total);
  assert.deepEqual(totals, [9, 9, 9, 10, 10]);
  assert.ok(!moduleCounts("teach-the-machine", () => false).published.includes("doodle-l10-expo"));
  const c = moduleCounts("coding-fundamentals", (id) => id === "tiny-l1-signal" || id === "tiny-l10-capstone");
  assert.deepEqual([c.done, c.total], [1, 9]);
  assert.deepEqual(moduleCounts("no-such-module", () => true), { done: 0, total: 0, published: [] });
});

// ── finals (SPEC §9.1 table, updated per the PIECE-CONTRACT reply) ────────

const final = (m: ModuleManifest, pieceOf: PieceOf = NO_PIECES) => {
  const f = finalLessonOfManifest(m, pieceOf)!;
  return f.status === "ready" ? [f.status, f.projectId, f.piece.piece, f.piece.fixStep] : [f.status, f.projectId, f.reason];
};

/** The browser binding's rule (pieceData.pieceOf), without its glob-free import chain. */
const REAL: PieceOf = (id) => markerOf(getLesson(id));

test("finalLessonOf on today's data, with the real capstone markers", () => {
  assert.deepEqual(final(M.cf, REAL), ["coming", "tiny-l10-capstone", "placeholder"]);
  assert.deepEqual(final(M.ttm, REAL), ["coming", "doodle-l10-expo", "placeholder"]);
  assert.deepEqual(final(M.haw, REAL), ["coming", null, "placeholder"]);
  assert.deepEqual(final(M.agent, REAL), ["ready", "agent-l10-handover", "sheet", "finish-card"]);
  assert.deepEqual(final(M.m8, REAL), ["ready", "m8-l10-ship-day", "sheet", "print-sheet"]);
  // Demo markers (robo-junior, robo-big-day-out) are never a paid final.
  for (const id of ["robo-junior", "robo-big-day-out", "blip-l9-drop-day", "tiny-l9-synthesis"]) {
    assert.equal(finalModuleOfManifests(ALL, id, REAL), null, id);
  }
  assert.equal(finalModuleOfManifests(ALL, "agent-l10-handover", REAL), "build-an-ai-agent");
  assert.equal(finalModuleOfManifests(ALL, "m8-l10-ship-day", REAL), "ai-inside-your-product");
});

test("finalLessonOf with no marker lookup (every final coming)", () => {
  assert.deepEqual(final(M.cf), ["coming", "tiny-l10-capstone", "placeholder"]);
  assert.deepEqual(final(M.ttm), ["coming", "doodle-l10-expo", "placeholder"]);
  assert.deepEqual(final(M.haw), ["coming", null, "placeholder"]);
  assert.deepEqual(final(M.agent), ["coming", "agent-l10-handover", "no-piece-spec"]);
  assert.deepEqual(final(M.m8), ["coming", "m8-l10-ship-day", "no-piece-spec"]);
  const haw = finalLessonOfManifest(M.haw, NO_PIECES)!;
  assert.equal(haw.n, 10);
  assert.equal(haw.title, "Final project");
});

// What portfolio's markers say once they land (PIECE-CONTRACT.md; values
// mirror the portfolio session's agent-l10-handover / m8-l10-ship-day blocks).
const MARKERS: Record<string, CapstoneMarker> = {
  "agent-l10-handover": capstone("My Agent Card", "finish-card"),
  "m8-l10-ship-day": capstone("My Results Sheet", "print-sheet"),
  // A marker on the wrong lesson must change nothing: Drop Day is not a slot.
  "blip-l9-drop-day": capstone("My Exhibit", "my-exhibit", "hatch-exhibit"),
};
const withMarkers: PieceOf = (id) => MARKERS[id] ?? null;

test("with capstone markers: agent and m8 are ready; how-ai-works stays coming (L9 is never its final)", () => {
  assert.deepEqual(final(M.agent, withMarkers), ["ready", "agent-l10-handover", "sheet", "finish-card"]);
  assert.deepEqual(final(M.m8, withMarkers), ["ready", "m8-l10-ship-day", "sheet", "print-sheet"]);
  assert.deepEqual(final(M.haw, withMarkers), ["coming", null, "placeholder"]);
});

test("a demo-role marker on the slot lesson is not a capstone", () => {
  const demo: PieceOf = (id) => (id === "agent-l10-handover" ? { ...MARKERS[id], role: "demo" } : null);
  assert.deepEqual(final(M.agent, demo), ["coming", "agent-l10-handover", "no-piece-spec"]);
});

test("slot row flipped to open: ttm → not-published (teacher-preview), cf → missing-file (no lesson file)", () => {
  const flip = (m: ModuleManifest) => {
    const c = clone(m);
    c.lessons.find((l) => l.kind === "project")!.status = "open";
    return c;
  };
  assert.deepEqual(final(flip(M.ttm)), ["coming", "doodle-l10-expo", "not-published"]);
  assert.deepEqual(final(flip(M.cf)), ["coming", "tiny-l10-capstone", "missing-file"]);
});

test("a manifest with no slot row has no final", () => {
  const c = clone(M.agent);
  delete c.lessons[9].kind;
  assert.equal(finalLessonOfManifest(c, withMarkers), null);
});

test("isFinalLesson / finalModuleOf: only a READY slot lesson is a final", () => {
  const fm = (id: string, p: PieceOf = NO_PIECES) => finalModuleOfManifests(ALL, id, p);
  for (const id of ["tiny-l9-synthesis", "tiny-l10-capstone", "doodle-l10-expo", "blip-l9-drop-day", "agent-l10-handover", "m8-l10-ship-day"]) {
    assert.equal(fm(id), null, `${id} with no markers`);
  }
  assert.equal(fm("agent-l10-handover", withMarkers), "build-an-ai-agent");
  assert.equal(fm("m8-l10-ship-day", withMarkers), "ai-inside-your-product");
  assert.equal(fm("blip-l9-drop-day", withMarkers), null);
  assert.equal(fm("tiny-l9-synthesis", withMarkers), null);
});

// ── scope ─────────────────────────────────────────────────────────────────

test("studentScope: Grade 2, L1 open → coding-fundamentals only (the demo taster module never appears)", () => {
  const s = studentScope({ grade: 2, activeProjectId: "tiny-l1-signal", unlocked: ["tiny-l1-signal"] });
  assert.equal(s.curriculumId, "coding-g1-2-paid");
  assert.equal(s.band, "1-2");
  assert.deepEqual(s.modules, ["coding-fundamentals"]);
  assert.equal(s.voice, "young");
});

test("studentScope: Grade 4 in a Grades 1-2 room follows the room's lessons, in the middle voice", () => {
  const s = studentScope({ grade: 4, activeProjectId: "tiny-l1-signal", unlocked: ["tiny-l1-signal"] });
  assert.equal(s.curriculumId, "coding-g1-2-paid");
  assert.deepEqual(s.modules, ["coding-fundamentals"]);
  assert.equal(s.isOpen("tiny-l1-signal"), true);
  assert.equal(s.isOpen("tiny-l2-kitchen"), false);
  assert.equal(s.voice, "middle");
});

test("studentScope: null grade takes the band's voice; nothing open and no grade is middle with no curriculum", () => {
  assert.equal(studentScope({ grade: null, activeProjectId: "tiny-l1-signal", unlocked: ["tiny-l1-signal"] }).voice, "young");
  const none = studentScope({ grade: null, activeProjectId: null, unlocked: [] });
  assert.deepEqual([none.curriculumId, none.band, none.voice, none.modules], [null, null, "middle", []]);
});

test("studentScope: nothing open falls back to the grade's curriculum (D5) but shows no module (D12)", () => {
  const g4 = studentScope({ grade: 4, activeProjectId: "blip-l1-hatch", unlocked: [] });
  assert.deepEqual([g4.curriculumId, g4.band, g4.voice, g4.modules], ["coding-g3-5-paid", "3-5", "middle", []]);
  const g7 = studentScope({ grade: 7, activeProjectId: null, unlocked: [] });
  assert.deepEqual([g7.curriculumId, g7.band, g7.voice], ["coding-g6-8-paid", "6-8", "older"]);
  const k = studentScope({ grade: 0, activeProjectId: null, unlocked: [] });
  assert.deepEqual([k.curriculumId, k.voice], [null, "young"]);
});

test("studentScope: Grade 7 room with agent and m8 lessons open sees both modules in curriculum order", () => {
  const s = studentScope({ grade: 7, activeProjectId: "m8-l1-where-ai-helps", unlocked: ["agent-l1-full-command", "m8-l1-where-ai-helps"] });
  assert.equal(s.curriculumId, "coding-g6-8-paid");
  assert.deepEqual(s.modules, ["build-an-ai-agent", "ai-inside-your-product"]);
  assert.equal(s.voice, "older");
});

test("studentScope: the curriculum is the active lesson's, else the LAST open unlocked entry's; its modules lead", () => {
  const active = studentScope({ grade: 4, activeProjectId: "tiny-l1-signal", unlocked: ["tiny-l1-signal", "blip-l1-hatch"] });
  assert.equal(active.curriculumId, "coding-g1-2-paid");
  assert.deepEqual(active.modules, ["coding-fundamentals", "how-ai-works"]);
  const last = studentScope({ grade: 4, activeProjectId: "robo-big-day-out", unlocked: ["tiny-l1-signal", "blip-l1-hatch"] });
  assert.equal(last.curriculumId, "coding-g3-5-paid");
  assert.deepEqual(last.modules, ["how-ai-works", "coding-fundamentals"]);
});

test("studentScope.isOpen: unknown, teacher-preview and demo-only ids are never open", () => {
  const s = studentScope({ grade: 2, activeProjectId: null, unlocked: ["nope", "doodle-l10-expo", "robo-big-day-out", "tiny-l1-signal"] });
  assert.equal(s.isOpen("nope"), false);
  assert.equal(s.isOpen("doodle-l10-expo"), false);
  assert.equal(s.isOpen("robo-big-day-out"), false);
  assert.deepEqual(s.modules, ["coding-fundamentals"], "teach-the-machine has no OPEN lesson, so it is not shown");
});

test("gradeVoice / bandVoice", () => {
  assert.deepEqual([0, 1, 2, 3, 5, 6, 8, 12].map(gradeVoice), ["young", "young", "young", "middle", "middle", "older", "older", "older"]);
  assert.equal(gradeVoice(null), null);
  assert.deepEqual(["1-2", "3-5", "6-8", null].map((b) => bandVoice(b as any)), ["young", "middle", "older", null]);
});

// ── moduleView ────────────────────────────────────────────────────────────

const progressFrom = (rows: Record<string, Partial<LessonProgress>>) => (id: string): LessonProgress => ({
  ...mergeLessonProgress(undefined, undefined, getLesson(id)?.taskCount ?? 0),
  ...(rows[id] ?? {}),
});

test("moduleView (student): done, in progress (current), next, locked, coming; links only on open rows", () => {
  const scope = studentScope({ grade: 1, activeProjectId: "tiny-l2-kitchen", unlocked: ["tiny-l1-signal", "tiny-l2-kitchen", "tiny-l3-loops"] });
  const v = moduleView(M.cf, {
    audience: "student",
    scope,
    progress: progressFrom({
      "tiny-l1-signal": { started: true, done: true, stepsDone: 14, lastTouch: 10 },
      "tiny-l2-kitchen": { started: true, stepsDone: 3, step: 4, lastTouch: 20 },
    }),
  });
  assert.deepEqual(v.lessons.map((r) => r.state), [
    "done", "inprogress", "next", "locked", "locked", "locked", "locked", "locked", "locked", "coming",
  ]);
  assert.deepEqual(v.lessons.filter((r) => r.current).map((r) => r.n), [2]);
  assert.equal(v.current?.projectId, "tiny-l2-kitchen");
  assert.equal(v.current?.step, 4);
  assert.deepEqual(v.lessons.filter((r) => r.href).map((r) => r.href), [
    "/projects/tiny-l1-signal", "/projects/tiny-l2-kitchen", "/projects/tiny-l3-loops",
  ]);
  assert.equal(v.lessons[9].isProjectSlot, true);
  assert.equal(v.lessons[9].href, null);
  assert.deepEqual(v.counts, { done: 1, total: 9 });
  assert.equal(v.steps.done, 17);
  assert.equal(v.steps.total, 14 + 12 * 8);
  assert.equal(v.finished, false);
  // Skills: L1 tried; L3 open, not tried; L4-L6 locked → dim. Never a tick.
  assert.deepEqual(v.skills.map((s) => [s.lesson, s.tried, s.dim]), [
    [1, true, false], [3, false, false], [4, false, true], [5, false, true], [6, false, true],
  ]);
  assert.ok(!v.lessons.some((r) => /PLACEHOLDER/.test(r.summary)), "the draft marker is stripped");
});

test("moduleView (student): a fresh child's current row is the first open lesson; all open done → Done for now", () => {
  const scope = studentScope({ grade: 1, activeProjectId: "tiny-l1-signal", unlocked: ["tiny-l1-signal"] });
  const fresh = moduleView(M.cf, { audience: "student", scope, progress: progressFrom({}) });
  assert.equal(fresh.current?.n, 1);
  assert.equal(fresh.lessons[0].state, "next");
  const doneAll = moduleView(M.cf, { audience: "student", scope, progress: progressFrom({ "tiny-l1-signal": { started: true, done: true } }) });
  assert.equal(doneAll.current, null);
  assert.equal(doneAll.finished, false, "finished means every PUBLISHED lesson, not every open one");
});

test("moduleView (student): a teacher-preview file is 'coming' for a child, even if its row is open", () => {
  const scope = studentScope({ grade: 1, activeProjectId: null, unlocked: ["doodle-l1-two-jobs"] });
  const open = clone(M.ttm);
  open.lessons[9].status = "open";
  const v = moduleView(open, { audience: "student", scope, progress: progressFrom({}) });
  assert.equal(v.lessons[9].state, "coming");
  assert.equal(v.lessons[9].href, null);
});

test("moduleView (teacher): ready / teacher-preview / coming, links on the first two, no progress", () => {
  const ttm = moduleView(M.ttm, { audience: "teacher" });
  assert.deepEqual(ttm.lessons.map((r) => r.state), [...Array(9).fill("ready"), "teacher-preview"]);
  assert.equal(ttm.lessons[9].href, "/projects/doodle-l10-expo");
  assert.equal(ttm.current, null);
  assert.deepEqual(ttm.counts, { done: 0, total: 9 });
  assert.ok(ttm.skills.every((s) => !s.tried));
  const cf = moduleView(M.cf, { audience: "teacher" });
  assert.equal(cf.lessons[9].state, "coming");
  assert.equal(cf.lessons[9].href, null);
  const haw = moduleView(M.haw, { audience: "teacher" });
  assert.deepEqual([haw.lessons[9].state, haw.lessons[9].projectId, haw.lessons[9].isProjectSlot], ["coming", null, true]);
});

test("cleanSummary strips the PLACEHOLDER marker and a trailing pictograph", () => {
  assert.equal(cleanSummary("PLACEHOLDER, Sneak past the cat."), "Sneak past the cat.");
  assert.equal(cleanSummary("Home at last 🏠"), "Home at last");
  assert.equal(cleanSummary("Plain."), "Plain.");
});
