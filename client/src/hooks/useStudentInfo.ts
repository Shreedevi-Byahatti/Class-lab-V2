/**
 * The /play student session, kept fresh (SPEC §9.2, §3.1; WP2).
 *
 *   const { info, session, status, refresh } = useStudentInfo();
 *
 * Renders at once from the cached session (localStorage, written by PlayPage
 * and every successful /hello), then re-asks `POST /api/play/hello` on mount,
 * on window focus, when the tab becomes visible, and on `refresh()` ("Check
 * again"). A mid-lesson unlock by the teacher only reaches the client through
 * /hello, so this is how /home learns a lesson just opened.
 *
 * One shared store for every component that calls the hook: one request in
 * flight at a time, every subscriber re-renders together.
 *
 * Failure keeps the last known session and sets status "offline". A 401 is
 * handled by lib/api.ts (it clears the session and sends the child to
 * /play/<token>), exactly as before.
 *
 * No student token (a teacher or admin): info is null, nothing is fetched.
 * The /hello parsing mirrors LandingPage.tsx's effect (which still runs its own
 * copy, since it also keeps /hello's progress row for the demo screen).
 */
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { apiPlayHello } from "@/lib/api";
import { getStudentInfo, getStudentToken, setStudentSession, type StudentInfo } from "@/lib/studentSession";

export type { StudentInfo };

/** cached: from localStorage, not yet confirmed this page view; fresh: /hello
 *  answered; offline: /hello failed (network, timeout or 5xx). */
export type StudentInfoStatus = "cached" | "fresh" | "offline";

/** The session fields screens read, with the optional/legacy fields resolved. */
export type StudentSession = {
  id: string;
  name: string;
  /** First word of the name, for "Hey, {first}". */
  firstName: string;
  classId: string;
  grade: number | null;
  type: "demo" | "paid";
  /** Lessons the room has opened (append order). Empty for demo students. */
  unlocked: string[];
  /** The room's active lesson (the play link's project). */
  projectId: string;
  roomName: string | null;
};

/** Resolve a cached StudentInfo into the shape screens use. Older cached
 *  sessions predate `grade`, `type` and `unlocked`: grade → null, type →
 *  "demo" (what LandingPage assumes), unlocked → []. */
export function toStudentSession(info: StudentInfo | null): StudentSession | null {
  if (!info) return null;
  return {
    id: info.id,
    name: info.name,
    firstName: (info.name ?? "").trim().split(/\s+/)[0] ?? "",
    classId: info.classId,
    grade: info.grade ?? null,
    type: info.type === "paid" ? "paid" : "demo",
    unlocked: info.unlocked ?? [],
    projectId: info.projectId,
    roomName: info.roomName ?? null,
  };
}

type HelloResponse = Awaited<ReturnType<typeof apiPlayHello>>;

/** The StudentInfo a /hello response describes (same fields LandingPage writes). */
export function studentInfoFromHello(r: HelloResponse): StudentInfo {
  return {
    id: r.student.id,
    name: r.student.name,
    classId: r.classId,
    grade: r.grade,
    projectId: r.projectId,
    roomName: r.roomName,
    teacher: r.teacher,
    members: r.members,
    type: r.studentType,
    unlocked: r.unlocked,
  };
}

// ── the shared store ──────────────────────────────────────────────────────

type Snapshot = { info: StudentInfo | null; status: StudentInfoStatus };

let snapshot: Snapshot = { info: getStudentInfo(), status: "cached" };
let snapshotRaw: string | null = snapshot.info ? JSON.stringify(snapshot.info) : null;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: Snapshot) {
  snapshot = next;
  snapshotRaw = next.info ? JSON.stringify(next.info) : null;
  for (const l of listeners) l();
}

/** The current snapshot, re-synced from localStorage when another writer
 *  changed it (PlayPage signs a child in after this module loaded, or a second
 *  tab took a new play link). Same object while nothing changed, as
 *  useSyncExternalStore requires. */
function getSnapshot(): Snapshot {
  const cur = getStudentInfo();
  const raw = cur ? JSON.stringify(cur) : null;
  if (raw !== snapshotRaw) {
    snapshotRaw = raw;
    snapshot = { info: cur, status: "cached" };
  }
  return snapshot;
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Re-ask /hello. Resolves (never rejects) once the store is updated. */
export function refreshStudentInfo(): Promise<void> {
  const token = getStudentToken();
  if (!token) {
    if (snapshot.info !== null) emit({ info: null, status: "cached" });
    return Promise.resolve();
  }
  if (inflight) return inflight;
  inflight = apiPlayHello(token)
    .then((r) => {
      const info = studentInfoFromHello(r);
      setStudentSession(token, info);
      emit({ info, status: "fresh" });
    })
    .catch(() => {
      // Keep the last known session (a 401 already redirected in lib/api.ts).
      emit({ info: getStudentInfo() ?? snapshot.info, status: "offline" });
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function useStudentInfo(): {
  info: StudentInfo | null;
  /** `info` resolved for screens (null with no student session). */
  session: StudentSession | null;
  status: StudentInfoStatus;
  refresh(): Promise<void>;
} {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    void refreshStudentInfo();
    const onFocus = () => void refreshStudentInfo();
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshStudentInfo();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const refresh = useCallback(() => refreshStudentInfo(), []);
  const session = useMemo(() => toStudentSession(snap.info), [snap.info]);
  return { info: snap.info, session, status: snap.status, refresh };
}
