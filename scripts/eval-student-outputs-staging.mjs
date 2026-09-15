#!/usr/bin/env node
/**
 * eval-student-outputs-staging — black-box exercise of the student output routes
 * against a DEPLOYED staging build. Mints two demo students in their own room so
 * isolation can be tested for real, then drives POST /api/play/output and
 * GET /api/play/outputs over real HTTP.
 *
 *   node scripts/eval-student-outputs-staging.mjs
 *
 * Staging only: reads .env.staging and refuses any other Supabase host, the same
 * hard guard scripts/seed-staging.mjs uses. Writes demo rows to the staging DB.
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash, randomBytes } from "node:crypto";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STAGING_HOST = "wbtxcesxuabjuykhqljc.supabase.co";
const APP = process.env.APP || "https://class-lab-staging.vercel.app";
const PROJECT = "hero-comic-studio";
const OTHER_PROJECT = "world-cup-penalties";
const ROOM_NAME = "Slice2 Output Test Room";
const SEED_EMAIL = "staging-seed-teacher@brightchamps.com";

const fail = (m) => { console.error("✗ " + m); process.exit(1); };
// .env.staging is gitignored, so it lives in the main checkout rather than in a
// worktree. Look there too, and let STAGING_ENV override.
const envCandidates = [
  process.env.STAGING_ENV,
  path.join(ROOT, ".env.staging"),
  "/Users/suneetjagdev/class-lab/.env.staging",
].filter(Boolean);
const envFile = envCandidates.find((p2) => existsSync(p2));
if (!envFile) fail(`.env.staging not found (looked in: ${envCandidates.join(", ")})`);
const e = {};
for (const l of readFileSync(envFile, "utf8").split("\n")) {
  const m = l.match(/^([A-Z_]+)=(.*)$/);
  if (m) e[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
}
const url = e.STAGING_SUPABASE_URL, svc = e.STAGING_SUPABASE_SERVICE_ROLE_KEY;
if (!url || !svc) fail("missing STAGING_* keys");
if (new URL(url).host !== STAGING_HOST) fail(`REFUSING: host ${new URL(url).host} is not staging`);

const H = { apikey: svc, Authorization: `Bearer ${svc}`, "Content-Type": "application/json" };
const rest = (p, init = {}) => fetch(`${url}/rest/v1/${p}`, { ...init, headers: { ...H, ...(init.headers || {}) } });
const auth = (p, init = {}) => fetch(`${url}/auth/v1/${p}`, { ...init, headers: { ...H, ...(init.headers || {}) } });
const j = async (r, what) => { const t = await r.text(); if (!r.ok) fail(`${what}: ${r.status} ${t.slice(0, 200)}`); return t ? JSON.parse(t) : null; };

// ── mint a room bound to the comic lesson + two students in it ───────────────
async function setup() {
  const list = await j(await auth(`admin/users?per_page=200`), "list users");
  let ownerId = (list?.users ?? []).find((u) => u.email === SEED_EMAIL)?.id;
  if (!ownerId) {
    const u = await j(await auth("admin/users", { method: "POST", body: JSON.stringify({ email: SEED_EMAIL, email_confirm: true, password: randomBytes(18).toString("hex") }) }), "create owner");
    ownerId = u.id;
  }
  await j(await rest("teachers", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify({ id: ownerId, email: SEED_EMAIL, display_name: "Staging Seed" }) }), "teachers upsert");

  const found = await j(await rest(`classes?teacher_id=eq.${ownerId}&name=eq.${encodeURIComponent(ROOM_NAME)}&archived_at=is.null&select=id`), "classes lookup");
  let classId = found?.[0]?.id;
  if (!classId) {
    const c = await j(await rest("classes", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ teacher_id: ownerId, name: ROOM_NAME, kind: "group", project_id: PROJECT, type: "demo" }) }), "classes insert");
    classId = (Array.isArray(c) ? c[0] : c).id;
  }
  const mint = async (name) => {
    const plaintext = randomBytes(16).toString("base64url");
    const token_hash = createHash("sha256").update(plaintext).digest("hex");
    const s = await j(await rest("students", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ class_id: classId, name, token: plaintext, token_hash, token_prefix: plaintext.slice(0, 6), grade: 7, type: "demo" }) }), "students insert");
    return { id: (Array.isArray(s) ? s[0] : s).id, token: plaintext, name };
  };
  return { A: await mint("Slice2 Kid A"), B: await mint("Slice2 Kid B") };
}

// ── HTTP helpers against the deployed app ───────────────────────────────────
const post = (tok, body) => fetch(`${APP}/api/play/output`, { method: "POST", headers: { "Content-Type": "application/json", ...(tok ? { "X-Student-Token": tok } : {}) }, body: JSON.stringify(body) });
const list = (tok, projectId) => fetch(`${APP}/api/play/outputs?projectId=${encodeURIComponent(projectId)}`, { headers: { ...(tok ? { "X-Student-Token": tok } : {}) } });
const png = (tag) => Buffer.from(`PNGFAKE-${tag}`).toString("base64");

const results = [];
const check = (id, what, ok, detail = "") => { results.push({ id, what, ok, detail }); console.log(`  ${id.padEnd(5)} ${(ok ? "pass" : "FAIL").padEnd(5)} ${what}${detail ? "  — " + detail : ""}`); };

async function main() {
  console.log(`\nstudent outputs — black box against ${APP}\n`);
  const { A, B } = await setup();
  console.log(`  student A ${A.id}\n  student B ${B.id}\n`);

  // ---- auth surface ----
  check("S1", "no token is rejected", (await post(null, { projectId: PROJECT, filename: "a.png", mimeType: "image/png", dataBase64: png("x"), kind: "image" })).status === 401);
  check("S2", "garbage token is rejected", (await post("not-a-real-token", { projectId: PROJECT, filename: "a.png", mimeType: "image/png", dataBase64: png("x"), kind: "image" })).status === 401);
  check("S3", "no token cannot list", (await list(null, PROJECT)).status === 401);
  check("S4", "garbage token cannot list", (await list("not-a-real-token", PROJECT)).status === 401);

  // ---- lesson lock ----
  check("L1", "demo student cannot save to a lesson they were not assigned",
    (await post(A.token, { projectId: OTHER_PROJECT, filename: "a.png", mimeType: "image/png", dataBase64: png("x"), kind: "image" })).status === 403);
  check("L2", "demo student cannot list another lesson", (await list(A.token, OTHER_PROJECT)).status === 403);

  // ---- input validation ----
  check("V1", "active-content mime is refused",
    (await post(A.token, { projectId: PROJECT, filename: "x.html", mimeType: "text/html", dataBase64: png("x"), kind: "other" })).status === 400);
  check("V2", "svg is refused (public bucket)",
    (await post(A.token, { projectId: PROJECT, filename: "x.svg", mimeType: "image/svg+xml", dataBase64: png("x"), kind: "image" })).status === 400);
  // The serverless body cap rejects this before the handler runs, so the status
  // is the platform's opaque 413, not our 400. Assert "refused", and record which.
  const vBig = await post(A.token, { projectId: PROJECT, filename: "big.png", mimeType: "image/png", dataBase64: "A".repeat(4 * 1024 * 1024 + 10), kind: "image" });
  check("V3", "oversize payload is refused", vBig.status === 400 || vBig.status === 413, `HTTP ${vBig.status}${vBig.status === 413 ? " (platform cap, opaque to the learner)" : ""}`);

  // ---- A saves ----
  const rA1 = await post(A.token, { projectId: PROJECT, filename: "comic_page.png", mimeType: "image/png", dataBase64: png("A-V1"), kind: "image" });
  const aA1 = (await rA1.json()).asset;
  check("W1", "A can save an output", rA1.status === 200 && !!aA1?.public_url, aA1?.id);

  // filename traversal / sanitisation
  const rTrav = await post(A.token, { projectId: PROJECT, filename: "../../evil.png", mimeType: "image/png", dataBase64: png("EVIL"), kind: "image" });
  const aTrav = rTrav.ok ? (await rTrav.json()).asset : null;
  // The property that matters is that the stored key gains exactly ONE segment
  // under the student's own prefix. Literal dots in a name are harmless without
  // a separator, so asserting "no .." would be testing the wrong thing.
  const travPath = aTrav ? decodeURIComponent(new URL(aTrav.public_url).pathname) : "";
  const travTail = travPath.split(`/outputs/`)[1] ?? "";
  check("F1", "traversal filename collapses to ONE segment under the student's prefix",
    !aTrav || (!travTail.includes("/") && travPath.includes(`/${A.id}/`)), `stored as "${travTail}"`);
  const rDots = await post(A.token, { projectId: PROJECT, filename: "..", mimeType: "image/png", dataBase64: png("DOTS"), kind: "image" });
  const aDots = rDots.ok ? (await rDots.json()).asset : null;
  check("F2", "'..' filename never becomes a relative segment", !aDots || aDots.filename !== "..", aDots?.filename);

  // ---- isolation ----
  const lB = await list(B.token, PROJECT);
  const bAssets = lB.ok ? (await lB.json()).assets : [];
  check("I1", "B's list does not contain A's output", lB.status === 200 && !bAssets.some((x) => x.id === aA1.id), `B sees ${bAssets.length}`);
  check("I2", "B's list is empty before B saves anything", bAssets.length === 0);
  // B saves the SAME filename — must not touch A's object
  const rB1 = await post(B.token, { projectId: PROJECT, filename: "comic_page.png", mimeType: "image/png", dataBase64: png("B-V1"), kind: "image" });
  const aB1 = (await rB1.json()).asset;
  check("I3", "B saving the same filename gets a DIFFERENT id", rB1.status === 200 && aB1.id !== aA1.id);
  check("I4", "B's object is at a different URL", aB1.public_url.split("?")[0] !== aA1.public_url.split("?")[0]);
  const aBytesAfterB = await fetch(aA1.public_url, { cache: "no-store" }).then((r) => r.text());
  check("I5", "A's stored bytes are untouched by B's save", aBytesAfterB === "PNGFAKE-A-V1", JSON.stringify(aBytesAfterB.slice(0, 20)));

  // ---- corrected rerun replaces; identical rerun does not duplicate ----
  const rA2 = await post(A.token, { projectId: PROJECT, filename: "comic_page.png", mimeType: "image/png", dataBase64: png("A-V2"), kind: "image" });
  const aA2 = (await rA2.json()).asset;
  check("C1", "corrected rerun keeps the same asset id", aA2.id === aA1.id);
  const freshBytes = await fetch(aA2.public_url, { cache: "no-store" }).then((r) => r.text());
  check("C2", "corrected rerun serves the NEW bytes (cache freshness)", freshBytes === "PNGFAKE-A-V2", JSON.stringify(freshBytes.slice(0, 20)));
  // Freshness comes from the version marker, not from Cache-Control: the CDN
  // serves max-age=0 responses as HITs, so a URL fetched BEFORE an update can
  // still return the old bytes. What must hold is that every URL the client is
  // given after an update is a new cache key.
  check("C3", "an updated output is handed out under a NEW versioned URL",
    aA2.public_url !== aA1.public_url, `v changed: ${aA1.public_url.split("?v=")[1]} -> ${aA2.public_url.split("?v=")[1]}`);
  const lA1 = await list(A.token, PROJECT);
  const aList1 = (await lA1.json()).assets;
  const pageRows = aList1.filter((x) => x.filename === "comic_page.png");
  check("C4", "identical filename did NOT create a duplicate row", pageRows.length === 1, `rows=${pageRows.length}`);

  // ---- reload: ids from a fresh list must match what was saved ----
  check("R1", "reload list returns the same id as the save", pageRows[0]?.id === aA1.id);
  const reloadBytes = await fetch(pageRows[0].public_url, { cache: "no-store" }).then((r) => r.text());
  check("R2", "reload URL serves the current bytes", reloadBytes === "PNGFAKE-A-V2");

  // ---- deletion / recovery ----
  const delPath = `students/${A.id}/${PROJECT}/outputs/comic_page.png`;
  const delRes = await fetch(`${url}/storage/v1/object/class-lab`, {
    method: "DELETE", headers: H, body: JSON.stringify({ prefixes: [delPath] }),
  });
  check("D1", "output deleted from storage", delRes.ok, `HTTP ${delRes.status}`);
  const lAfterDel = await list(A.token, PROJECT);
  const afterDel = (await lAfterDel.json()).assets;
  check("D2", "deleted output disappears from the list", !afterDel.some((x) => x.filename === "comic_page.png"), `now ${afterDel.length}`);
  const rA3 = await post(A.token, { projectId: PROJECT, filename: "comic_page.png", mimeType: "image/png", dataBase64: png("A-V2"), kind: "image" });
  check("D3", "identical rerun after deletion RE-SAVES (recovery)", rA3.status === 200);
  const lAfterRe = await list(A.token, PROJECT);
  const afterRe = (await lAfterRe.json()).assets;
  check("D4", "recovered output is listed again", afterRe.some((x) => x.filename === "comic_page.png"));
  const recoveredBytes = await fetch(afterRe.find((x) => x.filename === "comic_page.png").public_url, { cache: "no-store" }).then((r) => r.text());
  check("D5", "recovered bytes are correct", recoveredBytes === "PNGFAKE-A-V2");

  // ---- P3: names POST accepts must be names GET returns ----
  const rDot = await post(A.token, { projectId: PROJECT, filename: ".hidden.png", mimeType: "image/png", dataBase64: png("DOT"), kind: "image" });
  const aDot = rDot.ok ? (await rDot.json()).asset : null;
  const lDot = await list(A.token, PROJECT);
  const dotList = (await lDot.json()).assets;
  check("P3a", "a dot-prefixed name is folded, not stored hidden", !!aDot && !aDot.filename.startsWith("."), `stored as "${aDot?.filename}"`);
  check("P3b", "the saved name is actually LISTED (save/list parity)",
    !!aDot && dotList.some((x) => x.filename === aDot.filename && x.id === aDot.id));
  const rTravList = await list(A.token, PROJECT);
  const travListed = (await rTravList.json()).assets;
  check("P3c", "the sanitised traversal file is listed too", !aTrav || travListed.some((x) => x.id === aTrav.id), aTrav?.filename);

  // ---- P2: the Files panel delete route, as a student ----
  const delUrl = (tok, fn) => fetch(`${APP}/api/play/output?projectId=${encodeURIComponent(PROJECT)}&filename=${encodeURIComponent(fn)}`, { method: "DELETE", headers: { ...(tok ? { "X-Student-Token": tok } : {}) } });
  check("P2a", "unauthenticated delete is rejected", (await delUrl(null, "comic_page.png")).status === 401);
  check("P2b", "A can delete their OWN output through the student route", (await delUrl(A.token, "comic_page.png")).status === 200);
  const lPostDel = await list(A.token, PROJECT);
  const postDel = (await lPostDel.json()).assets;
  check("P2c", "the deleted output is gone from A's list", !postDel.some((x) => x.filename === "comic_page.png"));
  // B deleting A's filename must only ever touch B's own namespace
  const bBefore = (await (await list(B.token, PROJECT)).json()).assets.length;
  await delUrl(B.token, "comic_page.png");
  const aStill = (await (await list(A.token, PROJECT)).json()).assets;
  check("P2d", "B deleting that filename cannot touch A's remaining files", aStill.length === postDel.length, `A still has ${aStill.length}`);
  const bAfter = (await (await list(B.token, PROJECT)).json()).assets.length;
  check("P2e", "B's own delete only affected B", bAfter <= bBefore);
  // recovery after a UI-route delete
  const rRecov = await post(A.token, { projectId: PROJECT, filename: "comic_page.png", mimeType: "image/png", dataBase64: png("A-V2"), kind: "image" });
  check("P2f", "identical rerun after a student-route delete re-saves", rRecov.status === 200);

  // ---- P1: the listing tells the client whether absence means deleted ----
  const lComplete = await list(A.token, PROJECT);
  const completeBody = await lComplete.json();
  check("P1a", "listing reports completeness so absence can mean deleted", completeBody.complete === true, `complete=${completeBody.complete}`);

  // ---- B still isolated at the end ----
  const lBEnd = await list(B.token, PROJECT);
  const bEnd = (await lBEnd.json()).assets;
  check("I6", "B only ever sees its own outputs", bEnd.every((x) => x.id.includes(B.id)), `B sees ${bEnd.length}`);
  check("I7", "no output of A's is visible to B", !bEnd.some((x) => x.id.includes(A.id)));

  const failed = results.filter((r) => !r.ok);
  console.log(`\n  ${results.length - failed.length}/${results.length} passed\n`);
  if (failed.length) { console.error("STUDENT-OUTPUT STAGING CHECKS FAILED"); process.exit(1); }
  console.log("ALL STUDENT-OUTPUT STAGING CHECKS PASS");
}
main().catch((e) => fail(String(e?.stack ?? e)));
