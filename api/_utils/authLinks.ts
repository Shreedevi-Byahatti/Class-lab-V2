// Teacher activation / password-reset links that survive email scanners.
//
// Supabase's own action link (…/auth/v1/verify?token=…) is spent by the FIRST
// GET. School and Outlook mailboxes open every link to scan it, so the teacher's
// later click got "otp_expired" and the link looked like it had died within
// hours (RCA: docs/incidents/2026-10-14-teacher-links-expire.md). Instead we
// email a link to our own /auth/welcome page carrying the token HASH. Opening
// that page spends nothing; the token is only redeemed (supabase verifyOtp)
// when the teacher submits the set-password form, which a scanner never does.
//
// Pure, so it runs under `node --test`.

/** The only verification types /auth/welcome redeems. */
export const WELCOME_TYPES = ["invite", "recovery"] as const;
export type WelcomeType = (typeof WELCOME_TYPES)[number];

/** `${origin}/auth/welcome?token_hash=…&type=…`. Throws on a type the
 *  welcome page would not redeem, so a bad mint never reaches an inbox. */
export function welcomeLink(appOrigin: string, hashedToken: string, type: string): string {
  if (!(WELCOME_TYPES as readonly string[]).includes(type)) throw new Error(`unsupported link type: ${type}`);
  if (!/^[A-Za-z0-9_-]+$/.test(hashedToken)) throw new Error("malformed token hash");
  const origin = appOrigin.replace(/\/+$/, "");
  return `${origin}/auth/welcome?token_hash=${encodeURIComponent(hashedToken)}&type=${type}`;
}

/** Minimum gap between two self-serve link emails to one address. Every new
 *  link cancels the previous one, so a tight loop of requests (a double tap,
 *  or someone else hammering the form) would keep killing the link the
 *  teacher is about to click. */
export const SEND_LINK_GAP_MS = 60_000;

/** True when a link was emailed to this address too recently to send another.
 *  `lastSent` comes from teacher_invites.sent_at (shared across serverless
 *  instances) and/or this instance's own memory; the newer one wins. */
export function sentTooRecently(lastSent: Array<string | number | null | undefined>, now: number, gapMs = SEND_LINK_GAP_MS): boolean {
  const times = lastSent
    .map((t) => (typeof t === "string" ? Date.parse(t) : t ?? NaN))
    .filter((t) => Number.isFinite(t)) as number[];
  if (times.length === 0) return false;
  return now - Math.max(...times) < gapMs;
}
