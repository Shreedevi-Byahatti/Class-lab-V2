// Fetch wrapper that includes the Supabase JWT on every API call.
import { supabase } from "./supabase";
// DEV-ONLY: in-memory rooms mock (stripped from prod builds, see devRoomsMock.ts).
import { DEV_ROOMS_MOCK, devRooms } from "./devRoomsMock";

import type { LibraryListing } from "./playLibraryRestore";

export type LibraryAsset = {
  id: string;
  user_id: string;
  filename: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  kind: "image" | "video" | "audio" | "design" | "code" | "pdf" | "document" | "other";
  source: "ai-image" | "ai-video" | "ai-audio" | "design-export" | "code-output" | "upload";
  source_project_id: string | null;
  cost_cents: number;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type ProjectStateRow = {
  id: string;
  user_id: string;
  project_id: string;
  state: Record<string, unknown>;
  started_at: string;
  completed_at: string | null;
  total_cost_cents: number;
};

async function authHeader(): Promise<Record<string, string>> {
  // Bypass mode (set via ?bypass=on URL trigger), sends a header the server
  // accepts when CLASSLAB_BYPASS_USER_ID is configured in its env.
  if (
    typeof window !== "undefined" &&
    window.localStorage.getItem("classlab_bypass") === "1"
  ) {
    return { "X-Classlab-Bypass": "1" };
  }
  const { data } = await supabase.auth.getSession();
  const jwt = data.session?.access_token;
  return jwt ? { Authorization: `Bearer ${jwt}` } : {};
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(await authHeader()),
  };
  const r = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* leave as text */
  }
  if (!r.ok) {
    // Surface the HTTP status + parsed body on the error so callers can
    // branch on status (e.g. the 409 re-issue confirm) instead of brittle
    // substring-matching the message.
    const err = new Error(json?.error ?? `${r.status} ${r.statusText}`) as Error & {
      status?: number;
      body?: unknown;
    };
    err.status = r.status;
    err.body = json;
    throw err;
  }
  return json as T;
}

// ── what's new (teacher bulletin read tracking) ──────────────────────────────
/** Fire-and-forget read/ack tracking for the What's New bulletin. Teacher-only
 *  (JWT via authHeader) — callers guard with !isStudentSession(). Uses
 *  keepalive so the "open_lesson" beacon survives the navigation that follows
 *  it; sendBeacon can't carry the Authorization header, hence keepalive fetch.
 *  Never throws — a failed beacon must not disturb the teacher's flow. */
export async function apiWhatsNewTrack(
  slug: string,
  event: "open" | "ack" | "open_lesson"
): Promise<void> {
  try {
    await fetch("/api/whats-new/track", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeader()) },
      body: JSON.stringify({ slug, event }),
      keepalive: true,
    });
  } catch {
    /* fire-and-forget */
  }
}

/** Fire-and-forget: store a teacher's answers to a post's 3-question read-check.
 *  Teacher-only; a SEPARATE write from the "ack" beacon, so marking-as-read
 *  always succeeds regardless of this. Never throws. */
export type WhatsNewAnswer = { i: number; picked: number; correctIndex: number };
export async function apiWhatsNewAnswers(slug: string, answers: WhatsNewAnswer[]): Promise<void> {
  try {
    await fetch("/api/whats-new/answers", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeader()) },
      body: JSON.stringify({ slug, answers }),
      keepalive: true,
    });
  } catch {
    /* fire-and-forget */
  }
}

// ── tools ───────────────────────────────────────────────────────────────────
export function apiGenerateImage(args: {
  prompt: string;
  model?: string;
  imageUrls?: string[];
  aspectRatio?: string;
  projectId: string;
  filename: string;
  /** Server post-processes through background removal for REAL alpha (kit
   *  designer) — fail-safe on the server, old servers just ignore the flag. */
  transparent?: boolean;
  /** Student + server credits: this picture is CHARGED, and the server takes
   *  the credits before generating (store.beginAiCharge mints the key). */
  creditKey?: string;
}) {
  // Student sessions route through the play API (token auth, server keys,
  // per-student event logging). Same response shape.
  if (isStudentSession()) {
    return playRequest<{ asset: LibraryAsset; assets?: LibraryAsset[]; costCents: number; credits?: { balance: number } }>("POST", "/api/play/ai/image", {
      prompt: args.prompt,
      filename: args.filename,
      aspectRatio: args.aspectRatio,
      imageUrls: args.imageUrls,
      transparent: args.transparent,
      credit: args.creditKey ? { key: args.creditKey } : undefined,
    }, { timeoutMs: PLAY_IMAGE_TIMEOUT_MS });
  }
  // `assets` carries every row a regeneration reconciled on the teacher path.
  // creditKey is a student-only field; the teacher route never charges credits
  const { creditKey: _creditKey, ...teacherArgs } = args;
  return request<{ asset: LibraryAsset; assets?: LibraryAsset[]; costCents: number; credits?: { balance: number } }>("POST", "/api/tools/image", teacherArgs);
}

export function apiSubmitVideo(args: {
  prompt: string;
  imageUrl: string;
  duration?: number;
  model?: string;
}) {
  return request<{ requestId: string; model: string; endpoint: string; costCents: number }>(
    "POST",
    "/api/tools/video/submit",
    args,
  );
}

export function apiPollVideo(args: {
  requestId: string;
  model: string;
  projectId: string;
  filename: string;
}) {
  return request<
    | { status: "queued" | "processing" }
    | { status: "complete"; asset: LibraryAsset }
    | { status: "error"; error: string }
  >("POST", "/api/tools/video/poll", args);
}

export function apiUploadAsset(args: {
  projectId: string;
  filename: string;
  mimeType: string;
  dataBase64: string;
  kind: LibraryAsset["kind"];
}) {
  // Student sessions route through the play API (token auth — a play session
  // has no Supabase JWT, so the teacher lane 401s). Same body + response shape.
  if (isStudentSession()) {
    // Size gate BEFORE the network: iPad photos commonly run 3-7MB, and the
    // server-side ceilings above ~3MB each fail uglier than the last (zod 400
    // → express 413 → a non-JSON Vercel error page). One friendly message
    // here beats all three. 3.5M base64 chars ≈ 2.6MB binary, safely under
    // every ceiling.
    if (args.dataBase64.length > 3_500_000) {
      return Promise.reject(
        new Error("That photo is too big — try a smaller picture or a screenshot of it."),
      );
    }
    return playRequest<{ asset: LibraryAsset }>("POST", "/api/play/upload", args);
  }
  return request<{ asset: LibraryAsset }>("POST", "/api/tools/upload", args);
}

export function apiSaveOutput(args: {
  projectId: string;
  filename: string;
  mimeType: string;
  dataBase64: string;
  kind: LibraryAsset["kind"];
  source: "code-output" | "design-export";
}) {
  // Student sessions route through the play API (token auth, server-derived
  // ownership). Without this branch the call went to the teacher-authenticated
  // route and came back 401, so a student's program output never left the
  // browser. Same response shape, like apiGenerateImage above.
  if (isStudentSession()) {
    // Same shape as the teacher branch. A student's save has no aliases to
    // reconcile -- one stable path, one synthetic record -- so `assets` is
    // simply absent, and the caller's `r.assets?.length` check falls through
    // to the single-asset path.
    return playRequest<{ asset: LibraryAsset; assets?: LibraryAsset[] }>("POST", "/api/play/output", {
      projectId: args.projectId,
      filename: args.filename,
      mimeType: args.mimeType,
      dataBase64: args.dataBase64,
      kind: args.kind,
    });
  }
  // `assets` carries every row the save reconciled: a project can hold more
  // than one row aliasing the same stored file, and refreshing only the first
  // leaves the others serving the version before this correction.
  return request<{ asset: LibraryAsset; assets?: LibraryAsset[] }>("POST", "/api/tools/output", args);
}

/** A student's saved code outputs for one project. The progress blob stores
 *  only asset ids and student assets have no DB row, so a reload needs these
 *  back before `outputIds` can resolve to anything. */
export function apiPlayListOutputs(projectId: string) {
  // `complete` is false when the listing was truncated. The caller may only
  // treat an ABSENT file as deleted when the listing is complete.
  // `library` = the AI pictures + uploads (older servers omit it).
  return playRequest<{ assets: LibraryAsset[]; complete?: boolean; library?: LibraryListing[] }>(
    "GET",
    `/api/play/outputs?projectId=${encodeURIComponent(projectId)}`,
  );
}

/** Delete one of the student's own saved outputs. The Files panel's delete
 *  action used the teacher library route, which 401s for a student and has no
 *  row to delete in any case. */
export function apiPlayDeleteOutput(projectId: string, filename: string) {
  return playRequest<{ ok: true; filename: string }>(
    "DELETE",
    `/api/play/output?projectId=${encodeURIComponent(projectId)}&filename=${encodeURIComponent(filename)}`,
  );
}

/**
 * Upload a whiteboard / LabBoard snapshot to Storage. Returns the public URL
 *, the client persists only the URL in project state (not the base64 blob).
 */
export function apiUploadSnapshot(args: {
  projectId: string;
  filename: string;
  dataBase64: string;
}) {
  return request<{ url: string; storagePath: string }>("POST", "/api/tools/snapshot", args);
}

// ── ai assists ──────────────────────────────────────────────────────────────
export function apiAiPrompt(args: {
  shortDesc: string;
  modality?: "image" | "video";
  styleHint?: string;
  /** Grade band of the current project (e.g. "7-8"); tunes the expansion
   *  prompt's audience clause server-side. Omit to fall back to the safe
   *  middle-school default in expandImagePrompt. */
  ageBand?: string;
}) {
  // Student sessions use the play lane (token auth, server keys, spend caps).
  if (isStudentSession()) {
    return playRequest<{ prompt: string; costCents: number }>("POST", "/api/play/ai/prompt", args);
  }
  return request<{ prompt: string; costCents: number }>("POST", "/api/ai/prompt", args);
}

export function apiAiCode(args: {
  language: "python" | "javascript" | "html" | "css" | "p5js";
  description: string;
  existingCode?: string;
  contextFiles?: { name: string; mime: string; widthPx?: number; heightPx?: number }[];
}) {
  return request<{ code: string; explanation: string; costCents: number }>("POST", "/api/ai/code", args);
}

/** A lesson's own `await ai.ask(prompt)` (Quiz Master): the child's prompt
 *  goes to the live model, unchanged. Students use the play lane. */
export function apiLessonAsk(args: { projectId: string; taskId?: string; taskTitle?: string; prompt: string }) {
  type R = { reply: string; costCents: number; safety?: "input" | "reply" };
  if (isStudentSession()) return playRequest<R>("POST", "/api/play/ai/lesson", args);
  return request<R>("POST", "/api/ai/lesson", args);
}

export function apiAiExplain(args: { language: string; code: string; traceback: string }) {
  // Students use the play lane: the teacher route answered them with a 401.
  if (isStudentSession()) {
    return playRequest<{ explanation: string; suggestedFix?: string; costCents: number }>("POST", "/api/play/ai/explain", args);
  }
  return request<{ explanation: string; suggestedFix?: string; costCents: number }>(
    "POST",
    "/api/ai/explain",
    args,
  );
}

export function apiAiChat(args: {
  messages: { role: "user" | "assistant"; content: string }[];
  context?: {
    projectTitle?: string;
    currentTaskTitle?: string;
    currentCode?: string;
    recentError?: string;
    extra?: string;
  };
  /** Student + server credits: this message is CHARGED, and the server takes
   *  the credit before calling the model (store.beginAiCharge mints the key). */
  creditKey?: string;
  /** The lesson's grade band, so Concy speaks to that age. */
  ageBand?: string;
}) {
  const { creditKey, ...body } = args;
  if (isStudentSession()) {
    return playRequest<ChatReply>("POST", "/api/play/ai/chat", {
      ...body,
      credit: creditKey ? { key: creditKey } : undefined,
    });
  }
  return request<ChatReply>("POST", "/api/ai/chat", body);
}

/** `safety: "input"`: the child's message was blocked and `reply` is a help
 *  line; the chat panel keeps REMOVED_CHAT_MESSAGE in its place so the words
 *  are never saved. `safety: "reply"`: Concy's answer was refused. */
type ChatReply = { reply: string; costCents: number; credits?: { balance: number }; safety?: "input" | "reply" };

/** Must match REMOVED_MESSAGE in api/_liveai/concy.ts: the server reads it to
 *  keep the help line showing if the child keeps talking about it. */
export const REMOVED_CHAT_MESSAGE = "(message removed)";

// ── state ───────────────────────────────────────────────────────────────────
export function apiGetState(projectId: string) {
  return request<{ projectState: ProjectStateRow | null }>("GET", `/api/state/${projectId}`);
}

export function apiListStates() {
  return request<{ projectStates: ProjectStateRow[] }>("GET", "/api/state");
}

export function apiSaveState(
  projectId: string,
  args: { state: Record<string, unknown>; totalCostCents?: number; completed?: boolean },
) {
  return request<{ projectState: ProjectStateRow }>("PUT", `/api/state/${projectId}`, args);
}

// ── settings (per-user keys) ────────────────────────────────────────────────
export type SettingsMe = {
  userId: string;
  email: string;
  role: "user" | "admin" | "teacher";
  hasFalKey: boolean;
  hasOpenAIKey: boolean;
  /** May reach the Invites page (admin OR granted via invite_managers). */
  canManageInvites: boolean;
};
export type KeyProvider = "fal" | "openai";

export function apiGetMe() {
  return request<SettingsMe>("GET", "/api/settings/me");
}

export function apiSaveKey(provider: KeyProvider, key: string) {
  return request<{ ok: true }>("POST", `/api/settings/keys/${provider}`, { key });
}

export function apiDeleteKey(provider: KeyProvider) {
  return request<{ ok: true }>("DELETE", `/api/settings/keys/${provider}`);
}

// ── report a problem ─────────────────────────────────────────────────────────
export function apiReportBug(args: {
  category: string;
  /** Specific sub-reason within the category (e.g. "typo", "layout"). */
  reason?: string;
  message?: string;
  projectId?: string;
  taskId?: string;
  stepLabel?: string;
  url?: string;
  context?: Record<string, unknown>;
}) {
  // Route by role so the report is tagged to the right reporter: a student
  // play session goes through the play token (→ student_id + teacher_id); a
  // teacher/admin goes through the JWT path (→ teacher_id).
  if (isStudentSession()) {
    return playRequest<{ ok: boolean }>("POST", "/api/play/report", args);
  }
  return request<{ ok: boolean }>("POST", "/api/report", args);
}

// ── library ─────────────────────────────────────────────────────────────────
export function apiListLibrary(filters: { kind?: string; source?: string; projectId?: string } = {}) {
  const q = new URLSearchParams();
  if (filters.kind) q.set("kind", filters.kind);
  if (filters.source) q.set("source", filters.source);
  if (filters.projectId) q.set("projectId", filters.projectId);
  const qs = q.toString();
  return request<{ assets: LibraryAsset[] }>("GET", `/api/library${qs ? `?${qs}` : ""}`);
}

export function apiDeleteAsset(assetId: string) {
  // `deletedIds` lists every row that aliased the same storage object, all of
  // which the caller must forget: the object is gone, so a surviving sibling
  // would reference bytes that no longer exist.
  return request<{ ok: true; deletedIds?: string[] }>("DELETE", `/api/library/${assetId}`);
}

export function apiRenameAsset(assetId: string, filename: string) {
  return request<{ asset: LibraryAsset }>("PATCH", `/api/library/${assetId}`, { filename });
}

// ── Auth / access gate ───────────────────────────────────────────────

export type Whoami = {
  userId: string;
  email: string;
  role: "teacher";
  displayName: string;
  isAdmin: boolean;
  /** May reach the Invites page (admin OR granted via invite_managers). */
  canManageInvites: boolean;
};

/** Post-login gate check. Returns the teacher identity, or
 *  { allowed: false } when the account exists but isn't invited. */
export async function apiWhoami(): Promise<
  { allowed: true; me: Whoami } | { allowed: false; reason: string }
> {
  const headers = await (async () => ({
    "Content-Type": "application/json",
    ...(await authHeader()),
  }))();
  const r = await fetch("/api/auth/whoami", { headers });
  if (r.ok) {
    return { allowed: true, me: (await r.json()) as Whoami };
  }
  // ONLY a real 403 "not invited" is a denial. A 401 (expired session) or a
  // 5xx (server/config error, e.g. a missing SUPABASE_ANON_KEY) must NOT
  // masquerade as "not invited", or a legitimately-invited teacher gets
  // trapped on the denied screen by a transient hiccup. Throw instead, so
  // AuthGate falls back to login/retry.
  if (r.status === 403) {
    let reason = "not_invited";
    try {
      const j = await r.json();
      if (j?.error) reason = j.error;
    } catch { /* ignore */ }
    return { allowed: false, reason };
  }
  let msg = `whoami failed (${r.status})`;
  try {
    const j = await r.json();
    if (j?.error) msg = j.error;
  } catch { /* ignore */ }
  throw new Error(msg);
}

/** "Email me a new link" (public): the server emails a fresh activation or
 *  reset link to that address if it belongs to an invited teacher. Same answer
 *  either way. emailConfigured=false means the server can't send mail, so the
 *  caller falls back to Supabase's own reset email. */
export function apiSendLink(email: string) {
  return request<{ ok: boolean; emailConfigured: boolean }>("POST", "/api/auth/send-link", { email });
}

/** Record a teacher invite and mint their activation link (canManageInvites).
 *  Pass sendEmail=true to ALSO email the link to the teacher (when delivery is
 *  configured); the link is always returned for manual sharing too.
 *  Pass confirmReissue=true to override the server's re-mint guard for
 *  already-activated teachers (admins only). */
export function apiInviteTeacher(email: string, confirmReissue = false, sendEmail = false) {
  return request<{
    ok: boolean;
    email: string;
    inviteLink: string;
    emailed?: boolean;
    emailConfigured?: boolean;
    emailError?: string;
  }>("POST", "/api/auth/invite", { email, confirmReissue, sendEmail });
}

export type InviteRow = {
  email: string;
  invitedAt: string;
  activated: boolean;
  /** ISO when the activation email was last delivered, or null (never emailed). */
  sentAt: string | null;
  /** Last delivery error (bounce / provider reject) — set means "needs resend". */
  sendError: string | null;
};

export type InviteStatus = "all" | "pending" | "activated" | "emailed" | "needs_resend";

/** Invite roster (canManageInvites), searchable/filterable/paginated
 *  server-side. totalCount is the count AFTER filters (for pagination). */
export function apiListInvites(
  opts: { q?: string; status?: InviteStatus; limit?: number; offset?: number; dir?: "asc" | "desc" } = {},
) {
  const p = new URLSearchParams();
  if (opts.q) p.set("q", opts.q);
  if (opts.status && opts.status !== "all") p.set("status", opts.status);
  if (opts.limit != null) p.set("limit", String(opts.limit));
  if (opts.offset != null) p.set("offset", String(opts.offset));
  if (opts.dir) p.set("dir", opts.dir);
  const qs = p.toString();
  return request<{
    invites: InviteRow[];
    totalCount: number;
    limit: number;
    offset: number;
    emailConfigured: boolean;
  }>("GET", `/api/auth/invites${qs ? `?${qs}` : ""}`);
}

/** Revoke a PENDING invite (canManageInvites). Rejects with a 409 for an
 *  already-activated teacher (they hold a teachers row — revoking the
 *  invite would not remove access). */
export function apiRevokeInvite(email: string) {
  return request<{ ok: boolean; email: string }>("DELETE", "/api/auth/invite", { email });
}

// ── invite managers (who — besides admins — may manage invites) ──────
// Admin-only to read/edit (the server enforces isAdminEmail).
export type InviteManager = { email: string; grantedAt: string };

export function apiListInviteManagers() {
  return request<{ managers: InviteManager[] }>("GET", "/api/auth/invite-managers");
}

export function apiAddInviteManager(email: string) {
  return request<{ ok: boolean; email: string }>("POST", "/api/auth/invite-managers", { email });
}

export function apiRemoveInviteManager(email: string) {
  return request<{ ok: boolean; email: string }>("DELETE", "/api/auth/invite-managers", { email });
}

export type InviteBatchResult = {
  email: string;
  status: "invited" | "reinvited" | "already_activated" | "exists_admin_only" | "error";
  link?: string;
  error?: string;
};

/** Admin-only: bulk-mint up to 50 invites per call (callers chunk bigger
 *  lists). sendEmail delivers via the server's email provider when
 *  configured; links always come back for manual delivery / CSV. */
export function apiInviteBatch(emails: string[], sendEmail: boolean) {
  return request<{
    results: InviteBatchResult[];
    emailed: boolean;
    emailConfigured: boolean;
    emailError?: string;
  }>("POST", "/api/auth/invite-batch", { emails, sendEmail });
}

// ── Student play API (token-authenticated, no JWT) ───────────────────
import { getStudentToken, isStudentSession, clearStudentSession } from "./studentSession";

export type PlayProgress = {
  project_id: string;
  current_task_id: string | null;
  completed_task_ids: string[];
  total_elapsed_ms: number;
  extra: Record<string, unknown>;
  updated_at: string;
} | null;

/** Ceiling on a student request. vercel.json allows the function 300s; without
 *  a client-side limit a request that is never answered leaves a child staring
 *  at a loading screen for five minutes with no error and no way back. On
 *  2026-08-16 a malformed /play token did exactly that (the server fix is in
 *  play.routes.ts), and nothing on this side ever gave up. 30s is far above a
 *  normal call — /hello answers in ~2s, AI generation has its own longer path. */
const PLAY_TIMEOUT_MS = 30_000;
/** Image generation is the one student call that legitimately runs long: the
 *  server polls fal for up to ~120s and then downloads the result. Under the
 *  30s ceiling the client declared failure (and the child saw a retry) while
 *  the server finished, stored the picture and charged for it -- a late result
 *  nobody owned. This bound sits above the server's own, so the client only
 *  gives up after the server has. */
export const PLAY_IMAGE_TIMEOUT_MS = 150_000;

async function playRequest<T>(method: string, path: string, body?: unknown, opts: { timeoutMs?: number } = {}): Promise<T> {
  const token = getStudentToken();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? PLAY_TIMEOUT_MS);
  let r: Response;
  try {
    r = await fetch(path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "X-Student-Token": token } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
  } catch (e: any) {
    // Surface the timeout as a real error so callers' catch blocks run. Without
    // this the promise simply never settles and every caller hangs with it.
    if (e?.name === "AbortError") {
      const err: any = new Error("That took too long. Check your connection and try again.");
      err.status = 0;
      err.timeout = true;
      throw err;
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
  const text = await r.text();
  // Guarded like request(): a platform-level error (e.g. Vercel's payload-
  // too-large page) is HTML, and an unguarded parse would surface a raw
  // SyntaxError to a kid instead of the friendly message below.
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON body — fall through to the status-based error */
  }
  if (!r.ok) {
    // A 401 mid-session means the token was revoked/regenerated by the
    // teacher (or expired), the cached student session is now a zombie that
    // silently fails every save/AI call. Clear it and bounce to the play
    // page, which re-validates and shows an explicit "ask your teacher for a
    // new link" screen (and self-heals if it was just a transient blip).
    // We skip this on the /play/ page itself (PlayPage owns hello errors) to
    // avoid a redirect loop.
    if (
      r.status === 401 &&
      token &&
      typeof window !== "undefined" &&
      !window.location.pathname.startsWith("/play/")
    ) {
      clearStudentSession();
      window.location.replace(`/play/${token}`);
    }
    // status + body ride along so a caller can read a structured refusal
    // (e.g. 402 not_enough_credits carries the real balance).
    const err: any = new Error(json?.error ?? `play api ${r.status}`);
    err.status = r.status;
    err.body = json;
    throw err;
  }
  return json as T;
}

export function apiPlayHello(token: string) {
  return playRequest<{
    student: { id: string; name: string };
    classId: string;
    /** The caller's own grade (null when unset). Scopes the enrolled catalog to
     *  the paid curriculum for this grade's band (see gradeToBand). */
    grade: number | null;
    roomName: string;
    teacher: { id: string; name: string } | null;
    members: { id: string; name: string; grade: number | null }[];
    projectId: string;
    /** "demo" | "paid". Paid = a classroom student; the projects grid then
     *  locks any lesson not in `unlocked`. */
    studentType: "demo" | "paid";
    unlocked: string[];
    /** Paid: the room's course + grade (paid curriculum) Home lists. Null for
     *  demo; absent from older servers. */
    curriculumId?: string | null;
    progress: PlayProgress;
  }>("POST", "/api/play/hello", { token });
}

export function apiPlayProgressGet(projectId?: string) {
  // Address the specific lesson (per-lesson rows, 012 Phase C). Omitting it
  // falls back server-side to the student's active lesson.
  const q = projectId ? `?projectId=${encodeURIComponent(projectId)}` : "";
  return playRequest<{ progress: PlayProgress }>("GET", `/api/play/progress${q}`);
}

export function apiPlayProgressPut(projectId: string, state: Record<string, unknown>) {
  return playRequest<{ ok: boolean }>("PUT", "/api/play/progress", { projectId, state });
}

/** P7-lite: summary of EVERY progress row for the calling student (no state
 *  blobs). Powers cross-device lesson states on the Projects page. */
export type PlayProgressSummary = {
  project_id: string;
  current_task_id: string | null;
  completed_task_ids: string[];
  total_elapsed_ms: number;
  completed_at: string | null;
  updated_at: string;
};
export function apiPlayProgressAll() {
  return playRequest<{ progress: PlayProgressSummary[] }>("GET", "/api/play/progress/all");
}

/** Liveness heartbeat, stamps students.last_seen_at (via requireStudent) so the
 *  teacher's live view shows a working student as active even if the realtime
 *  socket drops. Returns 204 (no body). */
export function apiPlayPing() {
  return playRequest<null>("POST", "/api/play/ping");
}

export function apiPlayEvent(type: string, payload?: Record<string, unknown>) {
  return playRequest<{ ok: boolean }>("POST", "/api/play/event", { type, payload });
}

// ── Credits, kept on the server (migration 021) ──────────────────────────
// The app names the action; the server prices it. A 503 credits_unavailable
// means the server has no credits table yet and the browser wallet stays.
export type CreditApply = { status: "applied" | "duplicate"; balance: number; cost?: number };

export function apiPlayCredits() {
  return playRequest<{ balance: number; granted: number }>("GET", "/api/play/credits");
}

export function apiPlaySpendCredits(op: string, key: string | undefined, reason?: string) {
  return playRequest<CreditApply>("POST", "/api/play/credits/spend", { op, key, reason });
}

export function apiPlayRefundCredits(op: string, key: string, reason?: string) {
  return playRequest<CreditApply>("POST", "/api/play/credits/refund", { op, key, reason });
}

// ── Rooms (the teacher's classroom container) ────────────────────────

export type RoomStudentSummary = {
  id: string;
  name: string;
  grade: number | null;
  currentTaskId: string | null;
  completedCount: number;
  lastActive: string | null;
  /** How many whole lessons this student has finished (across the curriculum).
   *  Optional until the backend computes it; the dev mock populates it. */
  lessonsCompleted?: number;
};

export type RoomRow = {
  id: string;
  name: string;
  projectId: string;
  createdAt: string;
  students: RoomStudentSummary[];
  /** Platform split: "demo" = self-created Robo trial (today's flow);
   *  "paid" = backend-scheduled Tiny classroom. Optional until the
   *  `classes.type` column lands; the dev mock populates it now. */
  type?: "demo" | "paid";
  /** Paid classes only, the scheduled class time, stored UTC, set by the
   *  backend. Null/absent for walk-in demos. */
  scheduledAt?: string | null;
  /** Classroom rooms: how many lessons the teacher has completed in this room
   *  (room-level progress, used to order the classroom list). */
  completedLessons?: number;
  /** Classroom rooms: the course + grade (paid curriculum) the room teaches,
   *  its assigned module ids and its unlocked lesson ids. Optional: the dev
   *  rooms mock and older servers send none. */
  curriculumId?: string | null;
  modules?: string[];
  unlocked?: string[];
};

export type RoomDetailStudent = {
  id: string;
  name: string;
  grade: number | null;
  token: string;
  created_at: string;
  last_seen_at: string | null;
  /** Per-project completion % (paid rooms), keyed by projectId. */
  projectPct?: Record<string, number>;
  /** Engagement metrics for the group rail + student drill-down. */
  metrics?: {
    paceLessonsPerWeek: number;
    firstTryRate: number;
    avgAttempts: number;
    streakWeeks: number;
    sessionsPerWeek: number;
    totalTimeMin: number;
    status: "ahead" | "ontrack" | "help";
  };
  lessonStats?: Record<string, { timeMin: number; attempts: number; firstTry: boolean }>;
};

export type RoomDetailProgress = {
  student_id: string;
  project_id: string;
  current_task_id: string | null;
  completed_task_ids: string[];
  total_elapsed_ms: number;
  blocks_json: unknown | null;
  updated_at: string;
};

/** One past teaching session, auto-logged when the teacher enters a room.
 *  Captures only what was taught + who showed up (no notes, by design). */
export type RoomSession = {
  id: string;
  at: string;          // UTC ISO, when the session ran
  projectId: string;   // the lesson taught that session
  attendeeIds: string[];
};

export type RoomDetail = {
  room: {
    id: string;
    name: string;
    projectId: string;
    createdAt: string;
    type?: "demo" | "paid";
    scheduledAt?: string | null;
    /** Paid rooms: assigned module ids + teacher-unlocked project ids +
     *  teacher-completed lesson ids. */
    modules?: string[];
    /** Paid rooms: the course + grade the lesson picker is scoped to (null
     *  when it cannot be told; absent from older servers and the dev mock). */
    curriculumId?: string | null;
    unlocked?: string[];
    completed?: string[];
  };
  students: RoomDetailStudent[];
  progress: RoomDetailProgress[];
  sessions?: RoomSession[];
  /** Concy messages the safety check flagged in the last 12 hours (teacher
   *  only). Optional: the dev rooms mock and older servers send none. */
  alerts?: RoomAlert[];
};

/** One flagged Concy message, read from the turn's trace. `question` is the
 *  child's words (private details already replaced by a tag). */
export type RoomAlert = {
  id: string;
  studentId: string;
  at: string;
  surface: string;
  category: "distress" | "harm" | "personal" | null;
  disclosure: boolean;
  question: string;
  reply: string | null;
  task: string | null;
  projectId: string | null;
};

export type NewRoomStudent = { name: string; grade: number | null };

export function apiListRooms() {
  if (DEV_ROOMS_MOCK) return Promise.resolve(devRooms.list());
  return request<{ rooms: RoomRow[] }>("GET", "/api/rooms");
}

export function apiCreateRoom(args: {
  name: string;
  projectId: string;
  students: NewRoomStudent[];
}) {
  if (DEV_ROOMS_MOCK) return Promise.resolve(devRooms.create(args));
  return request<{
    room: { id: string; name: string; projectId: string; createdAt: string };
    students: RoomDetailStudent[];
  }>("POST", "/api/rooms", args);
}

export function apiGetRoomStudent(roomId: string, studentId: string) {
  if (DEV_ROOMS_MOCK) return Promise.resolve(devRooms.getStudent(roomId, studentId));
  return request<{
    student: { id: string; name: string; grade: number | null };
    progress: {
      project_id: string;
      current_task_id: string | null;
      completed_task_ids: string[];
      total_elapsed_ms: number;
      blocks_json: unknown | null;
      /** Full client state blob, holds appLabProjects[projectId].workshopFills,
       *  i.e. the student's AI-generated images. Only present on this
       *  per-student detail endpoint, not the bulk room list. */
      extra: Record<string, unknown> | null;
      updated_at: string;
    } | null;
    /** My Hatch / Teach the Machine only: the child's other lessons' ledgers
     *  (lessonId → ledger), so the panel folds them as the child's app does. */
    carry?: Record<string, { hatch?: unknown; doodle?: unknown }>;
    /** Every flagged Concy message from this child (newest first). */
    alerts?: RoomAlert[];
    /** Checkpoint quiz answers for the teacher review (per-student). Optional
     *  so the dev rooms mock (no events) still satisfies the shape. */
    quizEvents?: {
      payload: {
        projectId?: string | null;
        taskId?: string | null;
        beatIndex?: number;
        question?: string;
        optionIndex?: number;
        optionLabel?: string;
        correct?: boolean;
        correctIndex?: number;
        correctLabel?: string;
        attempt?: number;
        revealed?: boolean;
      };
      created_at: string;
    }[];
  }>("GET", `/api/rooms/${roomId}/students/${studentId}`);
}

/** M8 D9 (migration 024): a child's submitted buddy check, as the class
 *  teacher sees it. Only what assessing it needs (D4): the claim and reason
 *  while they last, the verdict, the cited packet sentences, the mark. */
export type BuddyReviewMark = "looks-right" | "lets-talk";
export type RoomBuddyCheck = {
  factId: string; studentId: string; studentName: string; createdAt: string;
  verdict: "supported" | "contradicted" | "not-in-notes"; reasonId: string | null;
  claim: string | null; reason: string | null; textRemoved: boolean;
  evidence: { id: string; text: string | null }[];
  review: { mark: BuddyReviewMark; at: string } | null;
};
export function apiRoomBuddyChecks(roomId: string) {
  return request<{ checks: RoomBuddyCheck[] }>("GET", `/api/buddy-teacher/rooms/${roomId}/checks`);
}
export function apiReviewBuddyCheck(factId: string, mark: BuddyReviewMark) {
  return request<{ review: { mark: BuddyReviewMark; at: string } }>("PUT", `/api/buddy-teacher/checks/${factId}/review`, { mark });
}

export function apiGetRoom(roomId: string) {
  if (DEV_ROOMS_MOCK) return Promise.resolve(devRooms.get(roomId));
  return request<RoomDetail>("GET", `/api/rooms/${roomId}`);
}

export function apiAddRoomStudents(roomId: string, students: NewRoomStudent[]) {
  if (DEV_ROOMS_MOCK) return Promise.resolve(devRooms.addStudents(roomId, students));
  return request<{ students: RoomDetailStudent[] }>(
    "POST",
    `/api/rooms/${roomId}/students`,
    { students },
  );
}

export function apiRegenerateRoomToken(roomId: string, studentId: string) {
  if (DEV_ROOMS_MOCK) return Promise.resolve(devRooms.regenerate(roomId, studentId));
  return request<{ student: { id: string; name: string; token: string } }>(
    "POST",
    `/api/rooms/${roomId}/students/${studentId}/regenerate`,
  );
}

export function apiArchiveRoom(roomId: string) {
  if (DEV_ROOMS_MOCK) return Promise.resolve(devRooms.archive(roomId));
  return request<{ ok: boolean }>("POST", `/api/rooms/${roomId}/archive`);
}

/** Teacher unlocks a project (one-way) for ALL students in a paid room. */
export function apiUnlockRoomProject(roomId: string, projectId: string) {
  if (DEV_ROOMS_MOCK) return Promise.resolve(devRooms.unlock(roomId, projectId));
  return request<{ ok: boolean; unlocked: string[] }>(
    "POST",
    `/api/rooms/${roomId}/unlock`,
    { projectId },
  );
}

/** Teacher sets the ACTIVE lesson for a room (what students open). Also unlocks
 *  it one-way, so switching among already-unlocked lessons needs no re-confirm. */
export function apiSetRoomLesson(roomId: string, projectId: string) {
  if (DEV_ROOMS_MOCK) return Promise.resolve(devRooms.setLesson(roomId, projectId));
  return request<{ ok: boolean; projectId: string; unlocked: string[] }>(
    "POST",
    `/api/rooms/${roomId}/lesson`,
    { projectId },
  );
}

/** Teacher marks a lesson complete (or un-completes) in a room. */
export function apiCompleteRoomLesson(roomId: string, projectId: string) {
  if (DEV_ROOMS_MOCK) return Promise.resolve(devRooms.completeLesson(roomId, projectId));
  return request<{ ok: boolean; completed: string[] }>(
    "POST",
    `/api/rooms/${roomId}/complete`,
    { projectId },
  );
}

export function apiGetRoomTeacherProgress(roomId: string) {
  return request<{ progress: PlayProgress }>("GET", `/api/rooms/${roomId}/me/progress`);
}

export function apiSaveRoomTeacherProgress(
  roomId: string,
  projectId: string,
  state: Record<string, unknown>,
) {
  return request<{ ok: boolean }>(
    "PUT",
    `/api/rooms/${roomId}/me/progress`,
    { projectId, state },
  );
}
