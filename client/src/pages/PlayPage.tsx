// /play/:token, the student's permanent magic link. Validates the token,
// stores the student session on this device, then HARD-reloads into the
// normal app ("/") so the store boots with the student's own persistence
// key (separate from any teacher/dev state on the same browser).
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { apiPlayHello } from "@/lib/api";
import { setStudentSession } from "@/lib/studentSession";
import { compactStoredSnapshots, isQuotaError } from "@/lib/whiteboardSnapshots";

export function PlayPage() {
  const { token = "" } = useParams<{ token: string }>();
  // "link": the server refused the link. "full": the link is fine but this
  // browser's storage is full, so the session couldn't be saved (it used to
  // show the link message for a valid link; prod, 2026-10-29).
  const [error, setError] = useState<null | "link" | "full">(null);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current || !token) return;
    ran.current = true;
    (async () => {
      let r: Awaited<ReturnType<typeof apiPlayHello>>;
      try {
        r = await apiPlayHello(token);
      } catch {
        setError("link");
        return;
      }
      const save = () => setStudentSession(token, {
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
        curriculumId: r.curriculumId ?? null,
      });
      try {
        try {
          save();
        } catch (e) {
          if (!isQuotaError(e)) throw e;
          // Storage full: free the space a doubled snapshot list took (only
          // exact duplicates go, nothing is lost), then try once more.
          compactStoredSnapshots(window.localStorage);
          save();
        }
        // Full reload (not SPA navigate): the zustand persist key is
        // computed at module load, so the store must boot fresh under
        // the student-scoped key.
        window.location.replace("/");
      } catch (e) {
        setError(isQuotaError(e) ? "full" : "link");
      }
    })();
  }, [token]);

  return (
    <div className="h-full grid place-items-center" style={{ backgroundColor: "var(--ctp-base)" }}>
      {error === "full" ? (
        <div className="text-center max-w-sm px-6" data-testid="play-storage-full">
          <div className="text-6xl mb-4">💾</div>
          <div className="text-xl font-extrabold mb-2" style={{ color: "var(--ctp-text)" }}>
            This computer is out of space for ClassLab
          </div>
          <div className="text-[14px]" style={{ color: "var(--ctp-subtext0)" }}>
            Your link is fine. Ask your teacher to clear ClassLab's saved data in this browser, then open the link again.
          </div>
        </div>
      ) : error ? (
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
