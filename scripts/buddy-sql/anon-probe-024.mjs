#!/usr/bin/env node
// 024: the public (anon) key must not read or write buddy_reviews on staging.
// Reads .env.staging itself; prints statuses only, never a key.
import { readFileSync } from "node:fs";
const MAIN = process.env.MAIN_CHECKOUT ?? "/Users/suneetjagdev/class-lab";
const env = Object.fromEntries(readFileSync(`${MAIN}/.env.staging`, "utf8").split("\n")
  .map((l) => /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")]));
const url = `${env.STAGING_SUPABASE_URL}/rest/v1/buddy_reviews`;
const h = { apikey: env.STAGING_SUPABASE_ANON_KEY, Authorization: `Bearer ${env.STAGING_SUPABASE_ANON_KEY}`, "Content-Type": "application/json" };
const read = await fetch(`${url}?select=*`, { headers: h });
const readBody = await read.text();
const write = await fetch(url, { method: "POST", headers: h, body: JSON.stringify({ fact_id: crypto.randomUUID(), teacher_id: crypto.randomUUID(), mark: "looks-right" }) });
const readOk = !read.ok || readBody.trim() === "[]";
console.log(`anon read: http ${read.status}, ${read.ok ? `${JSON.parse(readBody).length} rows` : "refused"}`);
console.log(`anon write: http ${write.status} ${write.ok ? "ACCEPTED" : "refused"}`);
console.log(readOk && !write.ok ? "PASS: anon can neither read nor write buddy_reviews" : "FAIL");
process.exit(readOk && !write.ok ? 0 : 1);
