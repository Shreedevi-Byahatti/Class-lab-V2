// Room presence, joins `room:<roomId>` on Supabase Realtime, broadcasts
// our identity + current step, returns the live map of who else is in
// the channel. Both teachers and students subscribe.
//
// We rebroadcast (channel.track) whenever currentTaskId or completedCount
// changes so peer avatars stay accurate without a separate REST poll.
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

/** `pnpm demo` has no realtime server (its Supabase URL is the discard port),
 *  so every channel retried a WebSocket forever and logged ~150 console errors
 *  per page (QA1-13). There, nothing subscribes: the room page's ~9s poll and
 *  each panel's fetch still keep the views current. Production is unchanged. */
const REALTIME_OFF = import.meta.env.VITE_CLASSLAB_DEMO === "1";
const noop = () => {};

export type PresenceMe = {
  kind: "teacher" | "student";
  id: string;
  name: string;
};

export type PresenceMember = PresenceMe & {
  currentTaskId: string | null;
  completedCount: number;
};

export type PresenceMap = Record<string, PresenceMember>;

export function useRoomPresence(args: {
  roomId: string | null;
  me: PresenceMe | null;
  currentTaskId: string | null;
  completedCount: number;
}): PresenceMap {
  const [peers, setPeers] = useState<PresenceMap>({});
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const meKey = args.me ? `${args.me.kind}:${args.me.id}` : null;

  useEffect(() => {
    if (!args.roomId || !args.me || REALTIME_OFF) return;
    const ch = supabase.channel(`room:${args.roomId}`, {
      config: { presence: { key: `${args.me.kind}:${args.me.id}` } },
    });
    channelRef.current = ch;

    ch.on("presence", { event: "sync" }, () => {
      const state = ch.presenceState() as Record<string, Array<Record<string, unknown>>>;
      const next: PresenceMap = {};
      for (const [key, refs] of Object.entries(state)) {
        const ref = refs[0] as unknown as PresenceMember | undefined;
        if (!ref) continue;
        next[key] = {
          kind: ref.kind,
          id: ref.id,
          name: ref.name,
          currentTaskId: ref.currentTaskId ?? null,
          completedCount: ref.completedCount ?? 0,
        };
      }
      setPeers(next);
    });

    ch.subscribe(async (status) => {
      if (status === "SUBSCRIBED" && args.me) {
        await ch.track({
          kind: args.me.kind,
          id: args.me.id,
          name: args.me.name,
          currentTaskId: args.currentTaskId,
          completedCount: args.completedCount,
        });
      }
    });

    return () => {
      void supabase.removeChannel(ch);
      channelRef.current = null;
    };
    // We intentionally key the effect on roomId + identity only, task
    // changes are re-tracked by the second effect below without forcing a
    // resubscribe (which would flap presence).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [args.roomId, meKey]);

  useEffect(() => {
    const ch = channelRef.current;
    if (!ch || !args.me) return;
    void ch.track({
      kind: args.me.kind,
      id: args.me.id,
      name: args.me.name,
      currentTaskId: args.currentTaskId,
      completedCount: args.completedCount,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [args.currentTaskId, args.completedCount]);

  return peers;
}

/** Live row from student_progress for the teacher's peek panel. Subscribes
 *  via Realtime (authenticated session → RLS lets teachers read their own
 *  students). Fires `onChange` with the latest blocks_json + current_task_id. */
export function subscribeStudentProgress(
  studentId: string,
  onChange: (row: {
    current_task_id: string | null;
    completed_task_ids: string[];
    total_elapsed_ms: number;
    blocks_json: unknown | null;
    blocks_by_task?: Record<string, unknown> | null;
    // Full state blob (incl. AI images), postgres_changes sends the whole
    // row, so this rides along and the peek panel updates creations live.
    extra?: Record<string, unknown> | null;
    updated_at: string;
  }) => void,
): () => void {
  if (REALTIME_OFF) return noop;
  const ch = supabase
    .channel(`stu-progress:${studentId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "student_progress",
        filter: `student_id=eq.${studentId}`,
      },
      (payload) => {
        const row = (payload.new ?? payload.old) as Parameters<typeof onChange>[0] | null;
        if (row) onChange(row);
      },
    )
    .subscribe();
  return () => { void supabase.removeChannel(ch); };
}

/** Live room-wide progress, ONE channel for the whole room, filtered by
 *  student_progress.room_id (migration 013). Replaces N per-student
 *  subscriptions: O(1) in class size, so the teacher's live view scales the
 *  same at 2, 5, or 20+ students. Fires `onChange` per changed student. RLS is
 *  unchanged (teachers still only see their own students). */
export function subscribeRoomProgress(
  roomId: string,
  onChange: (row: {
    student_id: string;
    current_task_id: string | null;
    completed_task_ids: string[];
    total_elapsed_ms: number;
    project_id: string;
    updated_at: string;
  }) => void,
): () => void {
  if (REALTIME_OFF) return noop;
  const ch = supabase
    .channel(`room-progress:${roomId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "student_progress",
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        const row = (payload.new ?? payload.old) as Parameters<typeof onChange>[0] | null;
        if (row) onChange(row);
      },
    )
    .subscribe();
  return () => { void supabase.removeChannel(ch); };
}

/** Live quiz-answer events for the peek panel. student_events is append-only,
 *  so we subscribe to INSERTs (the table is already in the supabase_realtime
 *  publication, 001_classroom.sql). Each new `quiz_answer` row's payload is
 *  handed to `onAnswer` so the teacher's checkpoint review updates as the child
 *  submits, instead of freezing at the snapshot taken when the panel opened. */
export function subscribeStudentQuizEvents(
  studentId: string,
  onAnswer: (answerPayload: Record<string, unknown>) => void,
): () => void {
  if (REALTIME_OFF) return noop;
  const ch = supabase
    .channel(`stu-events:${studentId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "student_events",
        filter: `student_id=eq.${studentId}`,
      },
      (payload) => {
        const row = payload.new as { type?: string; payload?: Record<string, unknown> } | null;
        if (row?.type === "quiz_answer" && row.payload) onAnswer(row.payload);
      },
    )
    .subscribe();
  return () => { void supabase.removeChannel(ch); };
}

/** Live alerts for the peek panel: a new Concy trace whose message the safety
 *  check flagged (student_events type `ai_trace`, `alert: true`). Same
 *  append-only INSERT stream as the quiz answers above; RLS lets a teacher
 *  receive only their own students' rows. */
export function subscribeStudentAlerts(
  studentId: string,
  onAlert: (row: { id: number | string; created_at: string; payload: Record<string, any> }) => void,
): () => void {
  if (REALTIME_OFF) return noop;
  const ch = supabase
    .channel(`stu-alerts:${studentId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "student_events",
        filter: `student_id=eq.${studentId}`,
      },
      (payload) => {
        const row = payload.new as { id?: number | string; type?: string; created_at?: string; payload?: Record<string, any> } | null;
        if (row?.type === "ai_trace" && row.payload?.alert === true && row.id !== undefined && row.created_at) {
          onAlert({ id: row.id, created_at: row.created_at, payload: row.payload });
        }
      },
    )
    .subscribe();
  return () => { void supabase.removeChannel(ch); };
}
