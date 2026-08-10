// /play/:token, the student's permanent magic link. Validates the token,
// stores the student session on this device, then HARD-reloads into the
// normal app ("/") so the store boots with the student's own persistence
// key (separate from any teacher/dev state on the same browser).
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { apiPlayHello } from "@/lib/api";
import { setStudentSession } from "@/lib/studentSession";

export function PlayPage() {
  const { token = "" } = useParams<{ token: string }>();
  const [error, setError] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current || !token) return;
    ran.current = true;
    (async () => {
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
      } catch {
        setError(true);
      }
    })();
  }, [token]);

  return (
    <div className="h-full grid place-items-center" style={{ backgroundColor: "var(--ctp-base)" }}>
      {error ? (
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
