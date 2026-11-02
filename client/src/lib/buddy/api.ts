/** Module 8 (batch 8.1): the buddy routes from a student play session.
 *
 * Every call returns { status, body } and never throws, because the board shows
 * a DIFFERENT state for each answer: 422 redirect / refused / help, 409
 * conflict or stale chat, 429 cap, 503 off or unavailable, 0 network. A
 * failure is never shown as the buddy's answer (A3 "Failures"). The client
 * waits longer than the server's provider deadline (20 s), so it only gives up
 * after the server has; a retry reuses the SAME idempotency key (⟲R4). */
import { getStudentToken, isStudentSession } from "../studentSession";
import type { BuddyServerState } from "./mirror";

export type BuddyResponse<T = Record<string, unknown>> = { status: number; body: T | null; timedOut?: boolean };

const TIMEOUT_MS = 30_000;

/** The server hid a private detail (name, address, phone…) before the buddy saw
 *  it, on a turn, a card or a fact (`notice: "private_hidden"`). Every write
 *  passes through `call`, so this is the one place the board learns about it;
 *  BuddyStage shows the child one notice. Never blocks the child. */
type HiddenListener = () => void;
const hiddenListeners = new Set<HiddenListener>();
export function onPrivateHidden(fn: HiddenListener): () => void {
  hiddenListeners.add(fn);
  return () => { hiddenListeners.delete(fn); };
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<BuddyResponse<T>> {
  const token = getStudentToken();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(`/api/play/buddy${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { "X-Student-Token": token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    });
    const text = await r.text();
    let json: T | null = null;
    try { json = text ? (JSON.parse(text) as T) : null; } catch { json = null; }
    if ((json as { notice?: unknown } | null)?.notice === "private_hidden") for (const fn of hiddenListeners) fn();
    return { status: r.status, body: json };
  } catch (e) {
    return { status: 0, body: null, timedOut: (e as { name?: string })?.name === "AbortError" };
  } finally {
    clearTimeout(timer);
  }
}

/** The buddy runs only for a student play session (the route is student-only). */
export const canReachBuddy = (): boolean => isStudentSession();

export const getBuddyState = () => call<BuddyServerState & { code?: string }>("GET", "/state");
export const saveBuddyCard = (body: Record<string, unknown>) => call("POST", "/card", body);
export const sendBuddyTurn = (body: Record<string, unknown>) => call("POST", "/turn", body);
/** L4+: notes, checks and other facts. A check is always saved as submitted
 *  for teacher review by the server, never auto-accepted. */
export const saveBuddyFacts = (body: Record<string, unknown>) => call("POST", "/facts", body);
/** A 200 carries one status PER fact: only "inserted" or "existing" (an exact
 *  retry) means the server kept it. "bad_generation" / "id_in_use" also come
 *  back inside a 200 (8.4a review F3). */
export const factKept = (r: { status: number; body: unknown }, id: string): boolean =>
  r.status === 200 && ((r.body as { facts?: { id: string; status: string }[] } | null)?.facts ?? [])
    .some((f) => f.id === id && (f.status === "inserted" || f.status === "existing"));

/** One UUID per child action; a network retry reuses it (⟲R4). */
export const newActionKey = (): string =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-4000-8000-000000000000`);
