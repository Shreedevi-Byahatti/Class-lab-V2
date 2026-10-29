#!/usr/bin/env node
// demo-reset-check.mjs: checklist item 5 (SYNC "ACK the local-showcase
// milestone"). Proves the LOCAL demo's reset is repeatable: reset, the
// launcher's Reset button (it calls the same GET /api/__demo/reset,
// client/src/demo/Launcher.tsx) and a fresh boot all give the same seed, and
// reset clears the portfolio's state.
//
//   pnpm demo                                   # in another terminal
//   node scripts/demo-reset-check.mjs           # (a)-(e) below
//   node scripts/demo-reset-check.mjs --save <fp.json>
//       also writes the reset fingerprint to <fp.json>
//   node scripts/demo-reset-check.mjs --current <fp.json>
//       FIRST fingerprints the state as it is now (no reset) and compares it
//       with <fp.json>. Use it after a fresh boot (stop the demo, delete
//       client/demo/.state.json, start it) or after clicking the launcher's
//       Reset button, then the normal checks run.
//
// Checks:
//   (a) GET /api/__demo/reset, fingerprint GET /api/__demo/state;
//   (b) mutate through the real routes: a child's progress PUT, a teacher
//       unlock, a placeholder AI picture (a stored file, an asset and a credit
//       charge), and a portfolio send (Meera's Agent Card: wall name + send);
//   (c) reset again: the fingerprint equals (a), ext (portfolio) is empty,
//       and the picture's file URL is gone;
//   (d) reset twice in a row: equal;
//   (e) one PASS/FAIL line per check, and the exit code is the failure count.
//
// THE FINGERPRINT (what is stripped, and why). buildSeed(now) stamps every
// time from one `now`, which is also `seededAt`, so seeded times are written
// as an offset from seededAt (ms) instead of being dropped: a changed offset
// is a changed seed. Stripped entirely:
//   - `seededAt` itself (the wall-clock time of the reset);
//   - files[].created_at / files[].updated_at (putFile stamps them with its
//     own clock a few ms after the seed; the file's id, path, mime, bytes and
//     the sha256 of its content, fetched from /demo-files/<id>, are kept).
// Ids are NOT stripped: seed ids are fixed uuid-shaped strings
// (seed.ts id()), so a reset that mints a new id is a failure.
//
// Talks to http://localhost:5174 only (the fake server inside `pnpm demo`);
// it refuses any other base. It RESETS the demo data, so never run it during
// a showcase.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const BASE = "http://localhost:5174";
if (!/^http:\/\/(localhost|127\.0\.0\.1):5174$/.test(BASE)) throw new Error("local demo only");
const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const SAVE = arg("--save");
const CURRENT = arg("--current");

let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

async function req(method, path, { token, body } = {}) {
  const r = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { "X-Student-Token": token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: r.status, body: json };
}

// ── fingerprint ─────────────────────────────────────────────────────────
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
/** Epoch-ms fields in progress[].extra (the client's own state blob). */
const MS_KEYS = new Set(["startedAt", "completedAt", "celebratedCompletionAt"]);

function relTimes(v, t0, key) {
  if (typeof v === "string" && ISO.test(v)) return `t${Date.parse(v) - t0}`;
  if (typeof v === "number" && MS_KEYS.has(key)) return `t${v - t0}`;
  if (Array.isArray(v)) return v.map((x) => relTimes(x, t0, ""));
  if (v && typeof v === "object") {
    const out = {};
    for (const k of Object.keys(v).sort()) out[k] = relTimes(v[k], t0, k);
    return out;
  }
  return v;
}

async function fingerprint() {
  const st = await req("GET", "/api/__demo/state");
  if (st.status !== 200) throw new Error(`GET /api/__demo/state answered ${st.status}`);
  const state = st.body;
  const t0 = Date.parse(state.seededAt);
  const { seededAt: _seeded, files, ...rest } = state;
  const canon = relTimes(rest, t0, "");
  canon.files = [];
  for (const f of [...files].sort((a, b) => a.id.localeCompare(b.id))) {
    const r = await fetch(`${BASE}/demo-files/${encodeURIComponent(f.id)}`);
    const bytes = r.ok ? Buffer.from(await r.arrayBuffer()) : null;
    canon.files.push({
      id: f.id,
      path: f.path,
      mime: f.mime,
      bytes: f.bytes,
      sha256: bytes ? createHash("sha256").update(bytes).digest("hex") : `missing (${r.status})`,
    });
  }
  const text = JSON.stringify(canon);
  return {
    hash: createHash("sha256").update(text).digest("hex"),
    text,
    state,
    summary: `rooms ${state.rooms.length}, students ${state.students.length}, progress ${state.progress.length}, files ${files.length}, assets ${state.assets.length}, ledger ${state.ledger.length}, ext keys [${Object.keys(state.ext ?? {}).join(",")}]`,
  };
}

/** First differing path, so a FAIL says where. */
function firstDiff(a, b, at = "$") {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (a && b && typeof a === "object" && typeof b === "object") {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = firstDiff(a[k], b[k], `${at}.${k}`);
      if (d) return d;
    }
  }
  return `${at}: ${JSON.stringify(a)?.slice(0, 120)} vs ${JSON.stringify(b)?.slice(0, 120)}`;
}
const same = (x, y) => x.hash === y.hash;
const diffOf = (x, y) => firstDiff(JSON.parse(x.text), JSON.parse(y.text));

async function reset() {
  const r = await req("GET", "/api/__demo/reset");
  if (r.status !== 200 || !r.body?.ok) throw new Error(`reset answered ${r.status}`);
}

// ── run ─────────────────────────────────────────────────────────────────
console.log(`demo-reset-check against ${BASE}`);
try {
  await req("GET", "/api/__demo/routes");
} catch (e) {
  console.log(`FAIL  the demo server answers  (${e.cause?.code ?? e.message}; is \`pnpm demo\` running?)`);
  process.exit(1);
}

if (CURRENT) {
  const saved = JSON.parse(readFileSync(CURRENT, "utf8"));
  const now = await fingerprint();
  console.log(`      current state: ${now.summary}`);
  check(
    `current state (no reset) equals the saved reset seed ${saved.hash.slice(0, 12)}`,
    now.hash === saved.hash,
    now.hash === saved.hash ? now.hash.slice(0, 12) : firstDiff(JSON.parse(saved.text), JSON.parse(now.text)),
  );
}

// (a)
await reset();
const a = await fingerprint();
console.log(`      seed: ${a.summary}`);
check("(a) reset gives a seed with an empty ext (no portfolio state)", Object.keys(a.state.ext ?? {}).length === 0, `fingerprint ${a.hash.slice(0, 12)}`);
if (SAVE) {
  writeFileSync(SAVE, JSON.stringify({ hash: a.hash, text: a.text }));
  console.log(`      saved the fingerprint to ${SAVE}`);
}

// (b) mutate through the real routes
const rooms = (await req("GET", "/api/rooms")).body.rooms;
const roomByName = (n) => rooms.find((r) => r.name === n);
const kidsOf = async (roomId) => (await req("GET", `/api/rooms/${roomId}`)).body.students;
const g4 = roomByName("Grade 4 · How AI Works");
const anika = (await kidsOf(g4.id)).find((s) => s.name === "Anika");
const g7card = roomByName("Grade 7 · Agent Card ready (DEMO FIXTURE)");
const meera = (await kidsOf(g7card.id)).find((s) => s.name === "Meera");

const put = await req("PUT", "/api/play/progress", {
  token: anika.token,
  body: {
    projectId: "blip-l5-break-it",
    state: { currentTaskId: "make-sense", completedTaskIds: ["paper-fault", "look-closely", "sandbox-sabotage", "crew-check", "junk-fault"], totalElapsedMs: 1 },
  },
});
check("(b) child progress PUT (Anika, blip-l5 to make-sense)", put.status === 200, `status ${put.status}`);
const unlock = await req("POST", `/api/rooms/${g4.id}/unlock`, { body: { projectId: "blip-l6-unfair" } });
check("(b) teacher unlock (Grade 4 opens blip-l6-unfair)", unlock.status === 200 && unlock.body.unlocked?.includes("blip-l6-unfair"), `status ${unlock.status}`);
const img = await req("POST", "/api/play/ai/image", { token: anika.token, body: { prompt: "a red rocket", filename: "rocket.png", credit: { key: "reset-check" } } });
const imgUrl = img.body?.asset?.public_url;
check("(b) placeholder AI picture stored (a file and a credit charge)", img.status === 200 && !!imgUrl, `status ${img.status}`);
const wall = await req("PUT", "/api/play/portfolio/wall", { token: meera.token, body: { wallName: "Swift Comet" } });
const send = await req("POST", "/api/play/portfolio/pieces/agent-l10-handover/send", { token: meera.token, body: { caption: "My helper tells my gran about rain" } });
check("(b) portfolio send (Meera: wall name, then the Agent Card to her teacher)", wall.status === 200 && send.status === 200 && send.body?.status === "with_teacher", `wall ${wall.status}, send ${send.status} ${send.body?.status ?? send.body?.error ?? ""}`);
const b = await fingerprint();
console.log(`      mutated: ${b.summary}`);
check("(b) the mutations changed the fingerprint and wrote portfolio state", !same(a, b) && !!b.state.ext?.portfolio, `fingerprint ${b.hash.slice(0, 12)}`);

// (c)
await reset();
const c = await fingerprint();
check("(c) reset after the mutations equals (a)", same(a, c), same(a, c) ? c.hash.slice(0, 12) : diffOf(a, c));
check("(c) portfolio ext state is empty after reset", Object.keys(c.state.ext ?? {}).length === 0, `ext keys [${Object.keys(c.state.ext ?? {}).join(",")}]`);
const gone = imgUrl ? (await fetch(BASE + imgUrl)).status : 0;
check("(c) the picture stored in (b) is gone from the file store", gone === 404, `GET ${imgUrl} → ${gone}`);
const hello = await req("POST", "/api/play/hello", { body: { token: anika.token } });
check("(c) the teacher's unlock is undone (Anika's hello)", hello.status === 200 && Array.isArray(hello.body?.unlocked) && !hello.body.unlocked.includes("blip-l6-unfair"), `status ${hello.status}, unlocked ${hello.body?.unlocked?.length}`);

// (d)
await reset();
const d1 = await fingerprint();
await reset();
const d2 = await fingerprint();
check("(d) reset twice in a row gives the same seed", same(d1, d2), same(d1, d2) ? d2.hash.slice(0, 12) : diffOf(d1, d2));
check("(d) and it equals (a)", same(a, d2), same(a, d2) ? "" : diffOf(a, d2));

// (e)
console.log(failed ? `FAIL  ${failed} check(s) failed` : "PASS  all reset checks passed");
process.exit(failed);
