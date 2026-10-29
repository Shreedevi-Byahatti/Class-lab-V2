#!/usr/bin/env node
// Local api for the M8 8.1 preview: STAGING Supabase, the buddy in simulation
// (fake provider), every AI key blanked. Never production: it refuses to start
// if the staging URL equals the production one in api/.env.
//   node scripts/buddy-sql/dev-api-staging.mjs        (BUDDY_MODE=simulation)
//   BUDDY_MODE=off node scripts/buddy-sql/dev-api-staging.mjs
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const MAIN = process.env.MAIN_CHECKOUT ?? "/Users/suneetjagdev/class-lab";
const read = (p) => Object.fromEntries(readFileSync(p, "utf8").split("\n").map((l) => /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")]));
const st = read(`${MAIN}/.env.staging`);
const prodEnv = `${MAIN}/api/.env`;
if (existsSync(prodEnv) && read(prodEnv).SUPABASE_URL === st.STAGING_SUPABASE_URL) throw new Error("refusing: the staging URL equals production");
const env = {
  PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "development",
  SERVER_PORT: process.env.SERVER_PORT ?? "3098",
  SUPABASE_URL: st.STAGING_SUPABASE_URL, SUPABASE_ANON_KEY: st.STAGING_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: st.STAGING_SUPABASE_SERVICE_ROLE_KEY,
  OPENAI_API_KEY: "", FAL_KEY: "", ANTHROPIC_API_KEY: "", RESEND_API_KEY: "",
  BUDDY_MODE: process.env.BUDDY_MODE ?? "simulation",
  // repeated playtests from one machine reach the 120/IP/hour sign-in limit;
  // a local run may raise it (never set on a deployed environment by this script)
  ...(process.env.PLAY_HELLO_PER_IP_PER_HOUR ? { PLAY_HELLO_PER_IP_PER_HOUR: process.env.PLAY_HELLO_PER_IP_PER_HOUR } : {}),
  // the dev-only teacher bypass (NODE_ENV=development), to view a STAGING
  // fixture room as its teacher; never set on a deployed environment
  ...(process.env.CLASSLAB_BYPASS_USER_ID ? { CLASSLAB_BYPASS_USER_ID: process.env.CLASSLAB_BYPASS_USER_ID } : {}),
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith("BUDDY_") && k !== "BUDDY_MODE")),
};
console.log(`[dev-api-staging] staging Supabase, BUDDY_MODE=${env.BUDDY_MODE}, port ${env.SERVER_PORT}, AI keys blank`);
const child = spawn(join(ROOT, "api/node_modules/.bin/tsx"), ["index.ts"], { cwd: join(ROOT, "api"), env, stdio: "inherit" });
const stop = () => child.kill();
process.on("SIGINT", stop); process.on("SIGTERM", stop);
child.on("exit", (c) => process.exit(c ?? 0));
