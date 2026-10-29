// Module 8 "buddy" runtime configuration (batch 8.0).
//
// The route is DARK by default: BUDDY_MODE unset or "off" answers 503. Only
// "simulation" runs, with the fake provider and fake moderation. "live" answers
// 503 too: there is no live provider in 8.0 and never a silent fallback from
// live to simulation (P16). See docs/ai-studio/hatch-m8/batch-8.0-design.md.

export type BuddyMode = "off" | "simulation" | "live";

function envInt(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
}

export function buddyMode(): BuddyMode {
  const m = (process.env.BUDDY_MODE ?? "off").trim().toLowerCase();
  return m === "simulation" ? "simulation" : m === "live" ? "live" : "off";
}

/** Batch 8.2: `live` runs ONLY on staging, with every piece configured. Any
 *  other environment keeps answering 503 LIVE_NOT_CERTIFIED (P16): a live
 *  release to children is a separate, approved step, not an env flip. */
export function liveConfig(): { model: string; effort: "none" | "low"; maxOutputTokens: number; apiKey: string } | null {
  if (buddyMode() !== "live") return null;
  if ((process.env.BUDDY_DEPLOY_ENV ?? "").trim() !== "staging") return null;
  const apiKey = (process.env.BUDDY_OPENAI_API_KEY ?? "").trim();
  const model = (process.env.BUDDY_MODEL ?? "").trim();
  const effort = (process.env.BUDDY_REASONING_EFFORT ?? "none").trim();
  if (!apiKey || !model || (effort !== "none" && effort !== "low")) return null;
  return { model, effort, maxOutputTokens: envInt("BUDDY_MAX_OUTPUT_TOKENS", 300), apiKey };
}

/** D5 (Suneet, 2026-10-14): 40 turns per student and 800 per class per day;
 *  booked-cent caps 60 / 1,200 (a turn books at least 1 cent, see pricing.ts). Counted per
 *  UTC day from the buddy_actions table, so they hold across serverless
 *  instances (unlike the in-memory hourly counters in _utils/limits.ts). */
export const BUDDY_CAPS = {
  studentTurnsPerDay: () => envInt("BUDDY_STUDENT_TURNS_PER_DAY", 40),
  classTurnsPerDay: () => envInt("BUDDY_CLASS_TURNS_PER_DAY", 800),
  studentCentsPerDay: () => envInt("BUDDY_STUDENT_CENTS_PER_DAY", 60),
  classCentsPerDay: () => envInt("BUDDY_CLASS_CENTS_PER_DAY", 1200),
};

/** What one simulated turn is booked as. 0 by default (the fake provider costs
 *  nothing); tests set it to prove a turn is charged exactly once. */
export const simCostCents = () => envInt("BUDDY_SIM_COST_CENTS", 0);

/** D4: child text is kept 30 days, then tombstoned. */
export const RETENTION_DAYS = 30;
export const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;

/** How long the route waits for the provider before the outcome is "unknown". */
export const providerDeadlineMs = () => envInt("BUDDY_PROVIDER_DEADLINE_MS", 20_000);

/** An unknown (in-flight) action older than this is marked abandoned when the
 *  conversation is next used, so a lost reply cannot block it forever. */
export const ABANDON_AFTER_MS = 120_000;

/** The one prompt template in 8.0. Bump the version when its text changes. */
export const TEMPLATE_VERSION = "buddy-tutor-v1";

/** Name recorded for simulated replies. Never a real model id. */
export const SIM_MODEL = "fake-buddy-1";
