/**
 * Which child is offered which wall piece (PIECE-CONTRACT.md, SYNC "five points").
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/portfolio/pieces.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Lesson } from "../catalog.ts";
import { capstoneOfModule, markerOf, wallOfferFor } from "./pieces.ts";
import { getLesson, getModule } from "../catalog.ts";

const base = { title: "T", subtitle: null, ageBand: null, estimatedMinutes: null, thumbnail: null, stage: null, sidebarMode: null, taskCount: 3, concepts: [] };
const demoM = { course: "coding", curriculum: "coding-g1-2-demo", module: "coding-taster", audience: "demo" as const, gradeBand: "1-2", order: 1 };
const paidM = (module: string, order = 1) => ({ course: "coding", curriculum: "coding-g6-8-paid", module, audience: "paid" as const, gradeBand: "6-8", order });
const marker = (role: "demo" | "capstone", piece = "sheet") => ({ role, piece, title: "My Card", summary: "A card.", fixStep: "s1" });

const fixtures: Record<string, Lesson> = {
  // tiny-l1-signal's real shape: a demo lesson that is also paid L1
  both: { ...base, id: "both", status: "published", memberships: [demoM, paidM("coding-fundamentals")], portfolio: marker("demo", "maze-run") } as Lesson,
  cap: { ...base, id: "cap", status: "published", memberships: [paidM("build-an-ai-agent", 10)], portfolio: marker("capstone") } as Lesson,
  draft: { ...base, id: "draft", status: "teacher-preview", memberships: [paidM("teach-the-machine", 10)], portfolio: marker("capstone", "sheet") } as Lesson,
  comic: { ...base, id: "comic", status: "published", memberships: [{ ...demoM, curriculum: "coding-g7-8-demo", module: "python-studio" }], portfolio: marker("demo", "comic") } as Lesson,
  plain: { ...base, id: "plain", status: "published", memberships: [paidM("build-an-ai-agent", 9)] } as Lesson,
};
const lookup = (id: string) => fixtures[id];
const demoKid = { type: "demo" as const, scopeModules: [] };
const paidKid = (...m: string[]) => ({ type: "paid" as const, scopeModules: m });

test("a demo child finishing a demo lesson is offered its demo piece", () => {
  const o = wallOfferFor("both", demoKid, lookup);
  assert.equal(o?.role, "demo");
  assert.equal(o?.moduleId, "coding-taster");
  assert.equal(o?.piece, "maze-run");
});

test("a paid child finishing the same lesson (paid L1) is offered nothing", () => {
  assert.equal(wallOfferFor("both", paidKid("coding-fundamentals"), lookup), null);
});

test("a paid child is offered the capstone only when its module is in scope", () => {
  assert.equal(wallOfferFor("cap", paidKid("build-an-ai-agent"), lookup)?.moduleId, "build-an-ai-agent");
  assert.equal(wallOfferFor("cap", paidKid("ai-inside-your-product"), lookup), null);
  assert.equal(wallOfferFor("cap", demoKid, lookup), null);
});

test("never offered: an unpublished capstone, a kind with no freezer, an unmarked lesson", () => {
  assert.equal(wallOfferFor("draft", paidKid("teach-the-machine"), lookup), null);
  assert.equal(wallOfferFor("comic", demoKid, lookup), null);
  assert.equal(wallOfferFor("plain", paidKid("build-an-ai-agent"), lookup), null);
  assert.equal(wallOfferFor("missing", demoKid, lookup), null);
});

test("a malformed marker is not a portfolio lesson", () => {
  assert.equal(markerOf({ portfolio: { role: "final", piece: "sheet", title: "x", summary: "y", fixStep: "z" } as never }), null);
  assert.equal(markerOf({ portfolio: { role: "demo", piece: "video", title: "x", summary: "y", fixStep: "z" } as never }), null);
  assert.equal(markerOf(undefined), null);
});

test("capstoneOfModule reads the marker, not the position", () => {
  assert.equal(capstoneOfModule("build-an-ai-agent", ["plain", "cap"], lookup), "cap");
  assert.equal(capstoneOfModule("build-an-ai-agent", ["plain"], lookup), null);
});

test("today's catalog: the three marked lessons", () => {
  assert.equal(getLesson("robo-big-day-out")?.portfolio?.role, "demo");
  assert.equal(wallOfferFor("robo-big-day-out", demoKid, getLesson)?.moduleId, "robo-adventures");
  assert.equal(wallOfferFor("agent-l10-handover", paidKid("build-an-ai-agent"), getLesson)?.title, "My Agent Card");
  assert.equal(
    capstoneOfModule("ai-inside-your-product", getModule("ai-inside-your-product")?.lessonIds ?? [], getLesson),
    "m8-l10-ship-day",
  );
  // tiny-l1-signal is a coding demo AND paid Coding Fundamentals L1: only a demo child is offered it.
  assert.equal(wallOfferFor("tiny-l1-signal", demoKid, getLesson)?.moduleId, "coding-taster");
  assert.equal(wallOfferFor("tiny-l1-signal", paidKid("coding-fundamentals"), getLesson), null);
  // A maths demo is never a piece.
  assert.equal(getLesson("pizza-fractions")?.portfolio, undefined);
  // How AI Works has no capstone yet: L9 Drop Day is not one (Suneet, 2026-10-29).
  assert.equal(capstoneOfModule("how-ai-works", getModule("how-ai-works")?.lessonIds ?? [], getLesson), null);
});
