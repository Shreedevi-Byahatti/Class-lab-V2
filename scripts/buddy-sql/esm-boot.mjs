#!/usr/bin/env node
// Layer-2 boot check for batch 8.0: load the COMPILED api (api/dist/api, emitted
// with module=nodenext) under Node's strict ESM loader and send real HTTP
// requests to the new routes. Supabase points at a dead local port, so no
// request can leave this machine. Run after:
//   pnpm -F @class-lab/api exec tsc --module nodenext --moduleResolution nodenext --noEmit false --outDir dist
import { once } from "node:events";

process.env.VERCEL = "1"; // index.ts must not listen by itself
process.env.SUPABASE_URL = "http://127.0.0.1:9";
process.env.SUPABASE_SERVICE_ROLE_KEY = "boot-check";
process.env.SUPABASE_ANON_KEY = "boot-check";
delete process.env.BUDDY_MODE;

const { default: app } = await import(new URL("../../api/dist/api/index.js", import.meta.url).href);
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
let failed = 0;
async function expect(label, method, path, status, init = {}) {
  const res = await fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", ...(init.headers ?? {}) }, body: init.body });
  const ok = res.status === status;
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}: ${label} → ${res.status}${ok ? "" : ` (want ${status})`}`);
}

await expect("health boots", "GET", "/api/health", 200);
await expect("buddy state without a play token", "GET", "/api/play/buddy/state", 401);
await expect("buddy turn without a play token", "POST", "/api/play/buddy/turn", 401, { body: "{}" });
await expect("teacher deletion without a session", "DELETE", "/api/buddy-teacher/students/x/text", 401, { body: "{}" });
await expect("existing play route still mounted", "POST", "/api/play/hello", 400, { body: "{}" });
// malformed JSON is a 400 and its raw body (possibly child text) is never logged
const logged = [];
const realError = console.error;
console.error = (...a) => { logged.push(a.map(String).join(" ")); };
await expect("malformed JSON body is a 400", "POST", "/api/play/buddy/turn", 400, { body: '{"message":"SECRET-CHILD-TEXT' });
console.error = realError;
if (logged.some((l) => l.includes("SECRET-CHILD-TEXT"))) { failed += 1; console.log("FAIL: the malformed body was logged"); }
else console.log("PASS: the malformed body was not logged");
process.env.BUDDY_MODE = "simulation";
await expect("simulation mode still requires a play token", "POST", "/api/play/buddy/turn", 401, { body: "{}" });

server.close();
console.log(failed === 0 ? "ESM BOOT OK" : `ESM BOOT FAILED (${failed})`);
process.exit(failed === 0 ? 0 : 1);
