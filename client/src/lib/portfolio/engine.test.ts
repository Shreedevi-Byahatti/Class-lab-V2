/**
 * The portfolio's rules, end to end: child sends → teacher approves → parent
 * approves → public → update or hide. The demo fake server and the real api
 * both follow what these tests pin.
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/portfolio/engine.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as E from "./engine.ts";
import type { FrozenPiece, SheetPiece, WallOffer } from "./types.ts";
import { projectSheetForPublic } from "./freeze.ts";

function deps(): E.Deps {
  let n = 0, t = 0;
  return {
    now: () => new Date(Date.UTC(2026, 9, 29, 9, 0, t++)).toISOString(),
    newId: () => `id${++n}`,
    mintLinkId: () => `Link${String(++n).padStart(8, "x")}`,
    mintParentCode: () => `code-${++n}`,
    sha256: (s) => createHash("sha256").update(s).digest("hex"),
  };
}
const aarav: E.StudentInfo = { id: "s1", classId: "c1", name: "Aarav Mehta", grade: 7 };
const priya: E.StudentInfo = { id: "s2", classId: "c1", name: "Priya Shah", grade: 7 };
const roster = [aarav, priya];
const offer: WallOffer = { projectId: "agent-l10-handover", role: "capstone", piece: "sheet", title: "My Agent Card", summary: "s", fixStep: "finish-card", moduleId: "build-an-ai-agent" };
const sheet = (job: string): SheetPiece => ({
  v: 1, kind: "sheet", projectId: offer.projectId, lessonTitle: "Handover", title: "My Agent Card",
  frozenAt: "2026-10-29T09:00:00.000Z", concepts: [], steps: { done: 4, total: 4 },
  fields: [{ label: "For", value: "my gran Asha", hidden: "rule" }, { label: "Job", value: job }],
});
const project = (f: FrozenPiece, hidden: string[]) => (f.kind === "sheet" ? projectSheetForPublic(f, hidden) : f);
const active = () => true;
const approve = (v: { frozenSha: string }) => ({ action: "approve" as const, checks: { noPersonalDetails: true as const }, frozenSha: v.frozenSha });

function ready() {
  const st = E.emptyState();
  const d = deps();
  E.setWall(st, aarav, { wallName: "Brave Otter" }, d);
  return { st, d };
}

test("the whole flow: send → teacher approves → parent approves → public", () => {
  const { st, d } = ready();
  const v = E.send(st, aarav, offer, { caption: "I built a weather helper", frozen: sheet("Checks the weather"), frozenSha: "h1" }, d);
  assert.equal(v.status, "with_teacher");
  assert.equal(E.queue(st, "c1", roster).length, 1);
  assert.equal(E.myPortfolio(st, aarav, [offer], true).linkId, null);

  E.review(st, "c1", v.id, approve(v), { roster, teacherName: "Ms Rao" }, d);
  assert.equal(st.versions[v.id].status, "teacher_approved");
  assert.equal(E.queue(st, "c1", roster).length, 0);
  assert.equal(E.publicWall(st, st.walls.s1.linkId, active, project, () => 0), null, "not public before the parent says yes");

  const code = E.mintParentLink(st, aarav, d);
  assert.equal(E.studentByParentCode(st, code, d), "s1");
  assert.notEqual(st.walls.s1.parentTokenHash, code, "only the hash is stored");
  const fam = E.familyView(st, aarav, () => ["Build an agent"], true);
  assert.equal(fam.childFirstName, "Aarav");
  assert.equal(fam.awaiting.length, 1);
  assert.equal(fam.linkId, null);

  E.parentApprove(st, "s1", v.id, "h1", d);
  const wall = E.publicWall(st, st.walls.s1.linkId, active, project, () => 0);
  assert.ok(wall);
  assert.equal(wall.wallName, "Brave Otter");
  assert.equal(wall.pieces[0].caption, "I built a weather helper");
  assert.equal(wall.pieces[0].madeIn, "2026-10");
  assert.ok(!JSON.stringify(wall).includes("Asha"), "the For person never reaches the public");
  assert.ok(!JSON.stringify(wall).includes("Aarav"), "no real name in public");
  assert.equal(E.myPortfolio(st, aarav, [offer], true).linkId, st.walls.s1.linkId, "the child gets the link once public (B4)");
});

test("update: the old version stays up until the new one is parent-approved", () => {
  const { st, d } = ready();
  const v1 = E.send(st, aarav, offer, { caption: "First card", frozen: sheet("one"), frozenSha: "h1" }, d);
  E.review(st, "c1", v1.id, approve(v1), { roster, teacherName: "Ms Rao" }, d);
  E.parentApprove(st, "s1", v1.id, "h1", d);

  const v2 = E.send(st, aarav, offer, { caption: "Better card", frozen: sheet("two"), frozenSha: "h2" }, d);
  assert.equal(v2.n, 2);
  const link = st.walls.s1.linkId;
  assert.equal(E.publicWall(st, link, active, project, () => 0)?.pieces[0].caption, "First card");
  E.review(st, "c1", v2.id, approve(v2), { roster, teacherName: "Ms Rao" }, d);
  assert.equal(E.publicWall(st, link, active, project, () => 0)?.pieces[0].caption, "First card");
  E.parentApprove(st, "s1", v2.id, "h2", d);
  assert.equal(E.publicWall(st, link, active, project, () => 0)?.pieces[0].caption, "Better card");
  assert.equal(st.versions[v1.id].status, "superseded");
});

test("a new send replaces a pending one: one per piece in the teacher's queue", () => {
  const { st, d } = ready();
  const a = E.send(st, aarav, offer, { caption: "One", frozen: sheet("a"), frozenSha: "a" }, d);
  const b = E.send(st, aarav, offer, { caption: "Two", frozen: sheet("b"), frozenSha: "b" }, d);
  assert.equal(st.versions[a.id].status, "superseded");
  assert.deepEqual(E.queue(st, "c1", roster).map((q) => q.version.id), [b.id]);
});

test("send back keeps the note for the child only; resend goes back to the teacher", () => {
  const { st, d } = ready();
  const v = E.send(st, aarav, offer, { caption: "Card", frozen: sheet("x"), frozenSha: "h" }, d);
  assert.throws(() => E.review(st, "c1", v.id, { action: "send_back", returnNote: " ", frozenSha: "h" }, { roster, teacherName: "T" }, d), /return_note|Write/);
  E.review(st, "c1", v.id, { action: "send_back", returnNote: "Priya's name is in it", frozenSha: "h" }, { roster, teacherName: "T" }, d);
  const mine = E.myPortfolio(st, aarav, [offer], true).pieces[0];
  assert.equal(mine.pending?.status, "sent_back");
  assert.equal(mine.pending?.returnNote, "Priya's name is in it");
  const v2 = E.send(st, aarav, offer, { caption: "Fixed card", frozen: sheet("y"), frozenSha: "h2" }, d);
  assert.equal(E.queue(st, "c1", roster)[0].version.id, v2.id);
});

test("teacher approval rules: the tick, a stale preview, classmate names", () => {
  const { st, d } = ready();
  const v = E.send(st, aarav, offer, { caption: "Made with priya", frozen: sheet("x"), frozenSha: "h" }, d);
  const ctx = { roster, teacherName: "Ms Rao" };
  assert.throws(() => E.review(st, "c1", v.id, { ...approve(v), checks: { noPersonalDetails: false as unknown as true } }, ctx, d), /Tick/);
  assert.throws(() => E.review(st, "c1", v.id, { ...approve(v), frozenSha: "old" }, ctx, d), /changed/);
  try {
    E.review(st, "c1", v.id, approve(v), ctx, d);
    assert.fail("should ask to confirm");
  } catch (e) {
    assert.equal((e as E.PortfolioError).code, "names_unconfirmed");
    assert.deepEqual((e as E.PortfolioError).details?.names, ["Priya"]);
  }
  E.review(st, "c1", v.id, { ...approve(v), namesSeen: ["Priya"] }, ctx, d);
  assert.equal(st.versions[v.id].status, "teacher_approved");
  assert.throws(() => E.review(st, "c2", v.id, approve(v), ctx, d), /not_found/, "another room's teacher can't touch it");
});

test("the wall note refuses the child's and the teacher's names", () => {
  const { st, d } = ready();
  const v = E.send(st, aarav, offer, { caption: "Card", frozen: sheet("x"), frozenSha: "h" }, d);
  assert.throws(() => E.review(st, "c1", v.id, { ...approve(v), wallNote: "Great job aarav!" }, { roster, teacherName: "Ms Rao" }, d), /Leave out names/);
  assert.throws(() => E.review(st, "c1", v.id, { ...approve(v), wallNote: "From Ms Rao" }, { roster, teacherName: "Ms Rao" }, d), /Leave out names/);
});

test("the child can't send with their own name, or before picking a wall name", () => {
  const st = E.emptyState();
  const d = deps();
  assert.throws(() => E.send(st, aarav, offer, { caption: "Card", frozen: sheet("x"), frozenSha: "h" }, d), /wall name/);
  E.setWall(st, aarav, { wallName: "Brave Otter" }, d);
  assert.throws(() => E.send(st, aarav, offer, { caption: "by aarav", frozen: sheet("x"), frozenSha: "h" }, d), /real name/);
  assert.throws(() => E.setWall(st, priya, { wallName: "Brave Otter" }, d), /took that one/);
});

function published() {
  const { st, d } = ready();
  const v = E.send(st, aarav, offer, { caption: "Card", frozen: sheet("x"), frozenSha: "h" }, d);
  E.review(st, "c1", v.id, approve(v), { roster, teacherName: "T" }, d);
  E.parentApprove(st, "s1", v.id, "h", d);
  return { st, d, v, link: st.walls.s1.linkId };
}
const isUp = (st: E.PortfolioState, link: string, roomActive = active) => E.publicWall(st, link, roomActive, project, () => 0) !== null;

test("hide is instant; showing the same version again needs no approval", () => {
  const { st, link } = published();
  E.setHidden(st, "s1", offer.projectId, true);
  assert.equal(isUp(st, link), false);
  E.setHidden(st, "s1", offer.projectId, false);
  assert.equal(isUp(st, link), true);
});

test("take-down, archived room, reports", () => {
  const { st, d, v, link } = published();
  assert.equal(isUp(st, link, () => false), false, "archived or deleted room: down");

  E.report(st, link, { reason: "grown_up_stop", projectId: offer.projectId }, d);
  assert.equal(isUp(st, link), false, "a grown-up stop hides the whole wall at once");
  const rep = Object.values(st.reports)[0];
  assert.equal(rep.projectId, null);
  assert.equal(st.versions[v.id].status, "published", "a report never revokes by itself (B1)");
  E.resolveReport(st, "c1", rep.id, "restore");
  assert.equal(isUp(st, link), true);

  E.report(st, "not-a-link", { reason: "unkind" }, d); // silently ignored
  assert.equal(Object.keys(st.reports).length, 1);

  E.takeDown(st, "c1", v.id, { reason: "personal_detail" });
  assert.equal(isUp(st, link), false);
  assert.equal(E.myPortfolio(st, aarav, [offer], true).pieces[0].live, null);
});

test("parent stop: everything comes down and old links die", () => {
  const { st, d, link } = published();
  E.parentStop(st, "s1", d);
  assert.equal(isUp(st, link), false);
  assert.ok(st.retiredLinks.includes(link));
  assert.notEqual(st.walls.s1.linkId, link);
  assert.equal(Object.values(st.versions)[0].takeDown?.reason, "grown_up_asked");
});

test("a new parent code retires the old one", () => {
  const { st, d } = ready();
  const c1 = E.mintParentLink(st, aarav, d);
  const c2 = E.mintParentLink(st, aarav, d);
  assert.equal(E.studentByParentCode(st, c1, d), null);
  assert.equal(E.studentByParentCode(st, c2, d), "s1");
  assert.equal(E.studentByParentCode(st, "", d), null);
});

test("roomWalls counts per child", () => {
  const { st, d } = published();
  E.setWall(st, priya, { wallName: "Quiet Fox" }, d);
  const v = E.send(st, priya, offer, { caption: "Mine", frozen: sheet("p"), frozenSha: "p" }, d);
  E.review(st, "c1", v.id, approve(v), { roster, teacherName: "T" }, d);
  const rows = E.roomWalls(st, "c1", roster);
  assert.deepEqual(rows.map((r) => [r.studentId, r.published, r.awaitingParent, r.withTeacher]), [["s1", 1, 0, 0], ["s2", 0, 1, 0]]);
});

test("the wall's look follows the child and reaches the public and the parent (QA2-02, D2)", () => {
  const { st, d } = ready();
  E.setWall(st, aarav, { look: { theme: "dark", avatarId: 3 } }, d);
  const v = E.send(st, aarav, offer, { caption: "I built a weather helper", frozen: sheet("Checks the weather"), frozenSha: "h1" }, d);
  E.review(st, "c1", v.id, approve(v), { roster, teacherName: "Ms Rao" }, d);
  assert.equal(E.familyView(st, aarav, () => [], true).theme, "dark");
  E.parentApprove(st, "s1", v.id, "h1", d);
  E.setWall(st, aarav, { look: { theme: "vibe", avatarId: 3 } }, d);
  const wall = E.publicWall(st, st.walls.s1.linkId, active, project, () => 0);
  assert.equal(wall?.theme, "vibe");
  assert.equal(wall?.avatarId, 3);
  assert.throws(() => E.setWall(st, aarav, { look: { theme: "neon" as never, avatarId: 3 } }, d), /look/);
  assert.throws(() => E.setWall(st, aarav, { look: { theme: "dark", avatarId: 42 } }, d), /look/);
});

test("My favourite: only a piece on the wall; it comes first on the public wall, tagged", () => {
  const { st, d } = ready();
  const offer2: WallOffer = { ...offer, projectId: "m8-l10-ship-day", title: "My Ship Day", moduleId: "ai-inside-your-product" };
  const live = (o: WallOffer, job: string) => {
    const v = E.send(st, aarav, o, { caption: `About ${job}`, frozen: { ...sheet(job), projectId: o.projectId }, frozenSha: job }, d);
    E.review(st, "c1", v.id, approve(v), { roster, teacherName: "Ms Rao" }, d);
    E.parentApprove(st, "s1", v.id, job, d);
  };
  assert.throws(() => E.setFavourite(st, aarav, offer.projectId, d), /not_on_wall|favourite/, "a piece not on the wall can't be the favourite");
  live(offer, "first");
  live(offer2, "second");
  const order = (pid: string) => (pid === offer.projectId ? 1 : 2);
  const eyebrow = (p: E.PieceRecord) => (p.role === "capstone" ? `Module ${p.moduleId}` : null);
  let wall = E.publicWall(st, st.walls.s1.linkId, active, project, order, eyebrow)!;
  assert.deepEqual(wall.pieces.map((p) => p.projectId), [offer.projectId, offer2.projectId], "module order without a favourite");
  assert.equal(wall.pieces[0].eyebrow, "Module build-an-ai-agent");
  assert.equal(wall.pieces[0].favourite, undefined);
  E.setFavourite(st, aarav, offer2.projectId, d);
  assert.equal(E.myPortfolio(st, aarav, [offer, offer2], true).favourite, offer2.projectId);
  wall = E.publicWall(st, st.walls.s1.linkId, active, project, order, eyebrow)!;
  assert.deepEqual(wall.pieces.map((p) => p.projectId), [offer2.projectId, offer.projectId], "the favourite comes first");
  assert.equal(wall.pieces[0].favourite, true);
  // Hidden: off the wall; shown again: back first, no new choice needed.
  E.setHidden(st, "s1", offer2.projectId, true);
  assert.deepEqual(E.publicWall(st, st.walls.s1.linkId, active, project, order, eyebrow)!.pieces.map((p) => p.projectId), [offer.projectId]);
  E.setHidden(st, "s1", offer2.projectId, false);
  assert.equal(E.publicWall(st, st.walls.s1.linkId, active, project, order, eyebrow)!.pieces[0].projectId, offer2.projectId);
  E.setFavourite(st, aarav, null, d);
  assert.equal(E.myPortfolio(st, aarav, [offer, offer2], true).favourite, null);
});
