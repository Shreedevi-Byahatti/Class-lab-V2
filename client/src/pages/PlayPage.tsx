// /play/:token, the student's permanent magic link. Validates the token,
// stores the student session on this device, then HARD-reloads into the
// normal app ("/") so the store boots with the student's own persistence
// key (separate from any teacher/dev state on the same browser).
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { apiPlayHello } from "@/lib/api";
import { setStudentSession } from "@/lib/studentSession";
import { BUSY_RETRY_COOLDOWN_SEC, classifyPlayHelloError, type PlayHelloFailure } from "@/lib/playHelloError";

export function PlayPage() {
  const { token = "" } = useParams<{ token: string }>();
  const [error, setError] = useState<PlayHelloFailure | null>(null);
  // Seconds left before "Try again" wakes up on the busy screen.
  const [cooldown, setCooldown] = useState(0);
  const ran = useRef(false);

  const hello = useCallback(async () => {
    setError(null);
    try {
      const r = await apiPlayHello(token);
      setStudentSession(token, {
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
      });
      // Full reload (not SPA navigate): the zustand persist key is
      // computed at module load, so the store must boot fresh under
      // the student-scoped key.
      window.location.replace("/");
    } catch (e) {
      const kind = classifyPlayHelloError(e);
      if (kind === "busy") setCooldown(BUSY_RETRY_COOLDOWN_SEC);
      setError(kind);
    }
  }, [token]);

  useEffect(() => {
    if (ran.current || !token) return;
    ran.current = true;
    void hello();
  }, [token, hello]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  return (
    <div className="h-full grid place-items-center" style={{ backgroundColor: "var(--ctp-base)" }}>
      {error === "busy" ? (
        <div className="text-center max-w-md px-6">
          <div className="text-6xl mb-4">🚌</div>
          <div className="text-xl font-extrabold mb-2" style={{ color: "var(--ctp-text)" }}>
            Lots of friends are joining right now.
          </div>
          <div className="text-[14px] mb-5" style={{ color: "var(--ctp-subtext0)" }}>
            Wait a minute and try again.
          </div>
          <button
            type="button"
            onClick={() => void hello()}
            disabled={cooldown > 0}
            className="px-6 py-3 rounded-full text-lg font-extrabold transition-opacity disabled:opacity-40"
            style={{ backgroundColor: "var(--ctp-blue)", color: "var(--ctp-base)" }}
          >
            {cooldown > 0 ? "⏳ Try again" : "Try again"}
          </button>
        </div>
      ) : error === "invalid" ? (
        <div className="text-center max-w-sm px-6">
          <div className="text-6xl mb-4">🔗</div>
          <div className="text-xl font-extrabold mb-2" style={{ color: "var(--ctp-text)" }}>
            This link doesn't work anymore
          </div>
          <div className="text-[14px]" style={{ color: "var(--ctp-subtext0)" }}>
            Ask your teacher to send you a new ClassLab link!
          </div>
        </div>
      ) : (
        <div className="text-center">
          <div className="text-6xl mb-4 animate-bounce">🚀</div>
          <div className="text-lg font-extrabold" style={{ color: "var(--ctp-text)" }}>
            Getting your lab ready…
          </div>
        </div>
      )}
    </div>
  );
}
