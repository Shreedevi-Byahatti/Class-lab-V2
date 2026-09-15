#!/usr/bin/env node
/**
 * staging-alias-fixture — create (or remove) the disposable multi-alias fixture
 * the E3 deletion cases need, in STAGING only.
 *
 *   node scripts/staging-alias-fixture.mjs --create
 *   node scripts/staging-alias-fixture.mjs --remove
 *   node scripts/staging-alias-fixture.mjs --verify
 *
 * Creates, owner-scoped to the staging teacher:
 *   TWO library_assets rows sharing ONE storage object   (the alias case)
 *   ONE row with the SAME filename on a DIFFERENT path   (the control)
 * The blob is a real decodable PNG, and every row/path carries a unique run tag
 * so a run can be removed without touching anything else.
 *
 * Refuses any Supabase host that is not the verified staging project.
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes, createHash } from "node:crypto";
import { deflateSync } from "node:zlib";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STAGING_HOST = "wbtxcesxuabjuykhqljc.supabase.co";
const TEACHER_EMAIL = process.env.FIXTURE_TEACHER_EMAIL || "suneetmansi.studio@gmail.com";
const PROJECT = "hero-comic-studio";
const FILENAME = "alias_fixture.png";
const TAG_PREFIX = "e3fixture";

const fail = (m) => { console.error("✗ " + m); process.exit(1); };
const envFile = [process.env.STAGING_ENV, path.join(ROOT, ".env.staging"),
  "/Users/suneetjagdev/class-lab/.env.staging"].filter(Boolean).find((p) => existsSync(p));
if (!envFile) fail(".env.staging not found");
const e = {};
for (const l of readFileSync(envFile, "utf8").split("\n")) {
  const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) e[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
}
const url = e.STAGING_SUPABASE_URL, svc = e.STAGING_SUPABASE_SERVICE_ROLE_KEY;
if (!url || !svc) fail("missing STAGING_* keys");
if (new URL(url).host !== STAGING_HOST) fail(`REFUSING: host ${new URL(url).host} is not the staging project`);

const H = { apikey: svc, Authorization: `Bearer ${svc}`, "Content-Type": "application/json" };
const rest = (p, i = {}) => fetch(`${url}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
const j = async (r, what) => { const t = await r.text(); if (!r.ok) fail(`${what}: ${r.status} ${t.slice(0, 200)}`); return t ? JSON.parse(t) : null; };

/** A real, decodable PNG (solid colour), so previews and PIL both work. */
function png(w, h, [r, g, b]) {
  const crcT = [...Array(256)].map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const byte of buf) c = crcT[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, cr]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolour
  const raw = Buffer.concat([...Array(h)].map(() =>
    Buffer.concat([Buffer.from([0]), Buffer.concat([...Array(w)].map(() => Buffer.from([r, g, b])))])));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

async function teacherId() {
  const list = await j(await fetch(`${url}/auth/v1/admin/users?per_page=200`, { headers: H }), "list users");
  const u = (list.users || []).find((x) => x.email === TEACHER_EMAIL);
  if (!u) fail(`no staging auth user for ${TEACHER_EMAIL}`);
  const t = await j(await rest(`teachers?id=eq.${u.id}&select=id`), "teachers lookup");
  if (!t?.length) fail(`${TEACHER_EMAIL} has no teachers row on staging`);
  return u.id;
}
const publicUrl = (p) => `${url}/storage/v1/object/public/class-lab/${p}`;

async function create() {
  const uid = await teacherId();
  const tag = `${TAG_PREFIX}-${randomBytes(4).toString("hex")}`;
  const shared = `users/${uid}/projects/${PROJECT}/output/${tag}-shared-${FILENAME}`;
  const other = `users/${uid}/projects/${PROJECT}/output/${tag}-control-${FILENAME}`;
  const sharedBytes = png(12, 6, [255, 0, 255]);
  const otherBytes = png(8, 8, [0, 200, 0]);

  for (const [p, buf] of [[shared, sharedBytes], [other, otherBytes]]) {
    const r = await fetch(`${url}/storage/v1/object/class-lab/${p}`, {
      method: "POST",
      headers: { apikey: svc, Authorization: `Bearer ${svc}`, "Content-Type": "image/png", "x-upsert": "true" },
      body: buf,
    });
    if (!r.ok) fail(`upload ${p}: ${r.status} ${(await r.text()).slice(0, 160)}`);
  }

  const row = (storage_path) => ({
    user_id: uid, filename: FILENAME, storage_path,
    public_url: publicUrl(storage_path), mime_type: "image/png", kind: "image",
    source: "code-output", source_project_id: PROJECT, cost_cents: 0,
    metadata: { fixture: tag },
  });
  // TWO rows on the SHARED path (the alias case) + ONE control on another path
  const made = await j(await rest("library_assets", {
    method: "POST", headers: { Prefer: "return=representation" },
    body: JSON.stringify([row(shared), row(shared), row(other)]),
  }), "insert fixture rows");

  console.log(`\nfixture tag: ${tag}`);
  console.log(`teacher    : ${TEACHER_EMAIL} (${uid})`);
  console.log(`project    : ${PROJECT}\n`);
  console.log("  aliases (SAME storage object, two rows):");
  for (const r of made.filter((x) => x.storage_path === shared)) console.log(`    row ${r.id}  ${r.storage_path}`);
  console.log(`    bytes sha256 ${createHash("sha256").update(sharedBytes).digest("hex").slice(0, 16)}… (12x6 magenta)`);
  console.log("  control (same filename, DIFFERENT object):");
  for (const r of made.filter((x) => x.storage_path === other)) console.log(`    row ${r.id}  ${r.storage_path}`);
  console.log(`    bytes sha256 ${createHash("sha256").update(otherBytes).digest("hex").slice(0, 16)}… (8x8 green)`);
  console.log(`\nremove with: node scripts/staging-alias-fixture.mjs --remove\n`);
}

async function verify() {
  const uid = await teacherId();
  const rows = await j(await rest(`library_assets?user_id=eq.${uid}&filename=eq.${FILENAME}&select=id,storage_path,metadata`), "verify");
  const byPath = {};
  for (const r of rows) (byPath[r.storage_path] ??= []).push(r.id);
  console.log(`\n${rows.length} fixture-named rows for this teacher:`);
  for (const [p, ids] of Object.entries(byPath)) {
    const head = await fetch(publicUrl(p), { method: "GET", cache: "no-store" });
    console.log(`  ${ids.length} row(s)  object ${head.ok ? "PRESENT" : "ABSENT"}  ${p}`);
  }
  const aliased = Object.values(byPath).filter((ids) => ids.length > 1).length;
  console.log(`\n  multi-alias groups: ${aliased}  ${aliased ? "(ready for the deletion case)" : "(NOT ready — run --create)"}\n`);
}

async function remove() {
  const uid = await teacherId();
  const rows = await j(await rest(`library_assets?user_id=eq.${uid}&filename=eq.${FILENAME}&select=id,storage_path`), "list to remove");
  const paths = [...new Set(rows.map((r) => r.storage_path))].filter((p) => p.includes(TAG_PREFIX));
  if (paths.length) {
    await fetch(`${url}/storage/v1/object/class-lab`, { method: "DELETE", headers: H, body: JSON.stringify({ prefixes: paths }) });
  }
  const ids = rows.filter((r) => r.storage_path.includes(TAG_PREFIX)).map((r) => r.id);
  if (ids.length) {
    await fetch(`${url}/rest/v1/library_assets?id=in.(${ids.join(",")})`, { method: "DELETE", headers: H });
  }
  console.log(`removed ${ids.length} row(s) and ${paths.length} object(s) tagged ${TAG_PREFIX}`);
}

const mode = process.argv[2] ?? "--verify";
if (mode === "--create") await create();
else if (mode === "--remove") await remove();
else await verify();
