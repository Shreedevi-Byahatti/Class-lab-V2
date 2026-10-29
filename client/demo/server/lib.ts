// LOCAL DEMO ONLY. Shared pieces for the fake routes: the credit ledger (a
// copy of api/_utils/studentCredits.ts behaviour) and the placeholder picture
// the AI routes return instead of calling a provider.
import type { DemoState } from "./types";
import type { StudentCtx } from "./router";

// ── credits (api/_utils/creditCosts.ts, studentCredits.ts, lessonCredits.ts)
export const CREDIT_COST: Record<string, number> = {
  "image-basic": 4,
  "image-premium": 8,
  "video-fast-5s": 6,
  "video-pro-5s": 12,
  "video-fast-10s": 12,
  "video-pro-10s": 24,
  "ai-chat": 1,
  "ai-code": 1,
  "ai-prompt": 0,
  "ai-explain": 0,
  "project-unlock": 5,
};
export const REFUNDABLE_OPS = ["image-basic", "image-premium", "video-fast-5s", "video-pro-5s", "video-fast-10s", "video-pro-10s", "ai-chat", "ai-code"];
export const CREDIT_KEY_RE = /^[A-Za-z0-9:_.\-]{1,120}$/;
const STUDENT_STARTER_CREDITS = 25;
const DEFAULT_LESSON_CREDITS = 25;

export type ApplyResult = { status: "applied" | "duplicate" | "insufficient"; balance: number };

const balanceOf = (db: DemoState, sid: string) =>
  db.ledger.filter((r) => r.student_id === sid).reduce((n, r) => n + r.delta, 0);

/** student_credit_apply: keyed rows are idempotent; a debit never goes below 0. */
function apply(db: DemoState, sid: string, delta: number, op: string, reason: string | null, key: string | null, by: string): ApplyResult {
  if (key && db.ledger.some((r) => r.student_id === sid && r.key === key)) {
    return { status: "duplicate", balance: balanceOf(db, sid) };
  }
  const balance = balanceOf(db, sid);
  if (delta < 0 && balance + delta < 0) return { status: "insufficient", balance };
  db.ledger.push({ student_id: sid, delta, op, reason, key, created_by: by, created_at: new Date().toISOString() });
  return { status: "applied", balance: balance + delta };
}

function ensureGrants(db: DemoState, s: StudentCtx): void {
  if (s.type !== "paid") {
    apply(db, s.id, STUDENT_STARTER_CREDITS, "starter", "starting credits", "starter", "system");
    return;
  }
  for (const lesson of new Set(s.unlockedProjects)) {
    apply(db, s.id, DEFAULT_LESSON_CREDITS, "lesson-grant", `lesson ${lesson}`, `lesson-grant:${lesson}`, "system");
  }
}

export function getCredits(db: DemoState, s: StudentCtx): { balance: number; granted: number } {
  ensureGrants(db, s);
  let balance = 0;
  let granted = 0;
  for (const r of db.ledger) {
    if (r.student_id !== s.id) continue;
    balance += r.delta;
    if (r.delta > 0 && r.op !== "refund") granted += r.delta;
  }
  return { balance, granted };
}

export function spendCredits(db: DemoState, s: StudentCtx, op: string, key: string | null, reason: string | null, by = "student") {
  const cost = CREDIT_COST[op] ?? 0;
  if (!cost) return { status: "applied" as const, balance: getCredits(db, s).balance, cost: 0 };
  ensureGrants(db, s);
  return { ...apply(db, s.id, -cost, op, reason, key ? `${op}:${key}` : null, by), cost };
}

export function refundCredits(db: DemoState, s: StudentCtx, op: string, key: string, reason: string | null, onlyBy?: string) {
  const stored = `${op}:${key}`;
  const spend = db.ledger.find((r) => r.student_id === s.id && r.key === stored);
  if (!spend || spend.delta >= 0 || (onlyBy && spend.created_by !== onlyBy)) {
    return { status: "not_found" as const, balance: getCredits(db, s).balance };
  }
  return apply(db, s.id, -spend.delta, "refund", reason ?? `${spend.op} refunded`, `refund:${stored}`, "student");
}

/** aiCharge.chargeAi: no credit mark = free; else charge at the server price. */
export function chargeAi(db: DemoState, s: StudentCtx, op: string, credit: { key?: string } | undefined, reason: string) {
  if (!credit?.key) return { status: "free" as const };
  const r = spendCredits(db, s, op, credit.key, reason, "ai-route");
  if (r.status === "insufficient") return { status: "insufficient" as const, balance: r.balance, cost: r.cost };
  if (r.status === "duplicate") return { status: "key_used" as const, balance: r.balance };
  return { status: "charged" as const, balance: r.balance };
}

// ── placeholder picture ─────────────────────────────────────────────────────
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** An SVG card that says plainly it is a demo picture (no AI was called). */
export function placeholderSvg(prompt: string, w = 768, h = 768): Buffer {
  const words = prompt.replace(/\s+/g, " ").trim().slice(0, 140).split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if ((line + " " + word).trim().length > 26) {
      lines.push(line.trim());
      line = word;
    } else line += " " + word;
  }
  if (line.trim()) lines.push(line.trim());
  const text = lines
    .slice(0, 5)
    .map((l, i) => `<text x="50%" y="${h / 2 + 10 + i * 40}" text-anchor="middle" font-size="30" fill="#4c4f69">${esc(l)}</text>`)
    .join("");
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
      `<rect width="100%" height="100%" fill="#eff1f5"/>` +
      `<rect x="24" y="24" width="${w - 48}" height="${h - 48}" rx="32" fill="none" stroke="#8839ef" stroke-width="6" stroke-dasharray="18 12"/>` +
      `<text x="50%" y="${h / 2 - 70}" text-anchor="middle" font-size="44" font-weight="700" fill="#8839ef">Demo picture</text>` +
      `<text x="50%" y="${h / 2 - 25}" text-anchor="middle" font-size="22" fill="#6c6f85">No AI was used in the local demo</text>` +
      text +
      `</svg>`,
  );
}

export const kindOfMime = (mime: string) =>
  mime === "application/pdf" ? "pdf" : mime.startsWith("image/") ? "image" : "other";
