// Minimal in-memory Supabase emulator (PostgREST + GoTrue subset) for
// stress-testing the API without real credentials. Implements exactly
// the query patterns supabase-js v2 issues for the routes under test.
//
//   node scripts/mock-supabase.mjs [port]
import http from "node:http";
import crypto from "node:crypto";

const PORT = Number(process.argv[2] ?? 3210);

// ── Tables ────────────────────────────────────────────────────────────
const tables = {
  teachers: [],
  teacher_invites: [],
  classes: [],
  students: [],
  student_progress: [],
  student_events: [],
  room_teacher_progress: [],
  project_states: [],
};
const PKS = {
  teachers: ["id"],
  teacher_invites: ["email"],
  classes: ["id"],
  students: ["id"],
  student_progress: ["student_id", "project_id"],
  student_events: ["id"],
  room_teacher_progress: ["room_id", "teacher_id"],
  project_states: ["id"],
};
let eventSeq = 1;

const EMBEDS = {
  // table → relName → { table, kind, localKey, foreignKey }
  students: {
    classes: { table: "classes", kind: "one", localKey: "class_id", foreignKey: "id" },
  },
  classes: {
    teachers: { table: "teachers", kind: "one", localKey: "teacher_id", foreignKey: "id" },
    students: { table: "students", kind: "many", localKey: "id", foreignKey: "class_id" },
  },
};

// ── Helpers ───────────────────────────────────────────────────────────
function applyDefaults(table, row) {
  const r = { ...row };
  if (table === "student_events") {
    if (r.id == null) r.id = eventSeq++;
    if (r.created_at == null) r.created_at = new Date().toISOString();
  } else {
    if (PKS[table].includes("id") && r.id == null) r.id = crypto.randomUUID();
    if (r.created_at === undefined && ["classes", "students", "teachers", "teacher_invites"].includes(table)) {
      r.created_at = new Date().toISOString();
    }
  }
  if ((table === "student_progress" || table === "room_teacher_progress")) {
    r.updated_at = new Date().toISOString();
  }
  return r;
}

function parseFilters(searchParams) {
  const filters = [];
  let order = null;
  for (const [key, raw] of searchParams.entries()) {
    if (["select", "limit", "offset", "apikey", "on_conflict", "columns"].includes(key)) continue;
    if (key === "order") {
      const [col, dir] = raw.split(".");
      order = { col, desc: dir === "desc" };
      continue;
    }
    const dot = raw.indexOf(".");
    if (dot < 0) continue;
    const op = raw.slice(0, dot);
    const val = raw.slice(dot + 1);
    filters.push({ col: key, op, val });
  }
  return { filters, order };
}

function matches(row, { col, op, val }) {
  const v = row[col];
  switch (op) {
    case "eq": return String(v) === val;
    case "is": return val === "null" ? v == null : String(v) === val;
    case "gte": return String(v) >= val;
    case "in": {
      const items = val.replace(/^\(/, "").replace(/\)$/, "").split(",")
        .map((s) => s.trim().replace(/^"|"$/g, ""));
      return items.includes(String(v));
    }
    default: return true;
  }
}

/** Parse a PostgREST select string into { embeds: [{name}] } — we always
 *  return all scalar columns; only embeds need real handling. */
function parseEmbeds(select) {
  const embeds = [];
  if (!select) return embeds;
  let depth = 0, cur = "";
  const parts = [];
  for (const ch of select) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { parts.push(cur); cur = ""; continue; }
    cur += ch;
  }
  if (cur) parts.push(cur);
  for (const p of parts) {
    const m = p.match(/^\s*([a-zA-Z_]+)\s*\(/);
    if (m) embeds.push(m[1]);
  }
  return embeds;
}

function attachEmbeds(table, rows, embedNames) {
  if (embedNames.length === 0) return rows;
  return rows.map((row) => {
    const out = { ...row };
    for (const name of embedNames) {
      const spec = EMBEDS[table]?.[name];
      if (!spec) { out[name] = null; continue; }
      const related = tables[spec.table].filter(
        (r) => String(r[spec.foreignKey]) === String(row[spec.localKey]),
      );
      out[name] = spec.kind === "one" ? (related[0] ?? null) : related;
    }
    return out;
  });
}

function pkMatch(table, a, b) {
  return PKS[table].every((k) => String(a[k]) === String(b[k]));
}

// ── Server ────────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://x`);
  const send = (code, body) => {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(body === undefined ? "" : JSON.stringify(body));
  };

  // GoTrue: GET /auth/v1/user
  if (url.pathname === "/auth/v1/user") {
    const auth = req.headers.authorization ?? "";
    if (auth === "Bearer stress-teacher") {
      return send(200, {
        id: "00000000-0000-4000-8000-000000000001",
        email: "stress@test.dev",
        aud: "authenticated",
        role: "authenticated",
      });
    }
    return send(401, { message: "invalid token" });
  }

  const m = url.pathname.match(/^\/rest\/v1\/([a-z_]+)$/);
  if (!m) return send(404, { message: `no route ${url.pathname}` });
  const table = m[1];
  if (!tables[table]) return send(404, { message: `no table ${table}` });

  const { filters, order } = parseFilters(url.searchParams);
  const embeds = parseEmbeds(url.searchParams.get("select") ?? "");
  const wantsObject = (req.headers.accept ?? "").includes("vnd.pgrst.object");
  const prefer = String(req.headers.prefer ?? "");

  let body = "";
  for await (const chunk of req) body += chunk;
  const payload = body ? JSON.parse(body) : null;

  if (req.method === "GET") {
    let rows = tables[table].filter((r) => filters.every((f) => matches(r, f)));
    if (order) {
      rows = rows.slice().sort((a, b) => {
        const x = String(a[order.col] ?? ""), y = String(b[order.col] ?? "");
        return order.desc ? y.localeCompare(x) : x.localeCompare(y);
      });
    }
    rows = attachEmbeds(table, rows, embeds);
    if (wantsObject) {
      if (rows.length === 1) return send(200, rows[0]);
      return send(406, { code: "PGRST116", message: `${rows.length} rows` });
    }
    return send(200, rows);
  }

  if (req.method === "POST") {
    const incoming = Array.isArray(payload) ? payload : [payload];
    const isUpsert = prefer.includes("merge-duplicates") ||
      // supabase-js .upsert() may omit the Prefer when defaults are used;
      // treat single-row POST on a PK-conflicting row as upsert too.
      incoming.some((r) => tables[table].some((ex) => pkMatch(table, ex, r)));
    const results = [];
    for (const r of incoming) {
      const existingIdx = tables[table].findIndex((ex) => pkMatch(table, ex, { ...applyDefaults(table, r), ...r }));
      if (isUpsert && existingIdx >= 0) {
        tables[table][existingIdx] = applyDefaults(table, { ...tables[table][existingIdx], ...r });
        results.push(tables[table][existingIdx]);
      } else {
        const row = applyDefaults(table, r);
        tables[table].push(row);
        results.push(row);
      }
    }
    if (prefer.includes("return=representation")) {
      const out = attachEmbeds(table, results, embeds);
      return send(201, wantsObject ? out[0] : out);
    }
    return send(201, undefined);
  }

  if (req.method === "PATCH") {
    let count = 0;
    for (const row of tables[table]) {
      if (filters.every((f) => matches(row, f))) {
        Object.assign(row, payload);
        if (table === "student_progress" || table === "room_teacher_progress") {
          row.updated_at = new Date().toISOString();
        }
        count++;
      }
    }
    if (prefer.includes("return=representation")) {
      const rows = tables[table].filter((r) => filters.every((f) => matches(r, f)));
      return send(200, wantsObject ? (rows[0] ?? null) : rows);
    }
    return send(204, undefined);
  }

  return send(405, { message: "method not allowed" });
});

server.listen(PORT, () => {
  console.log(`[mock-supabase] listening on http://127.0.0.1:${PORT}`);
});
