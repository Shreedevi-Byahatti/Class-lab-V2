// Room context — when set, the teacher's workspace is scoped to a room
// instead of her sandbox. Set by clicking "Enter room"; cleared by
// "Leave room" / logging out / clicking the project from the home page.
//
// We use the same pattern as studentSession: localStorage + a full page
// reload on transition, because zustand's persist key is captured at
// module load. That way the store boots cleanly under the right
// namespace (sandbox vs. room A vs. room B) — no entanglement.

const ROOM_KEY = "classlab_room_id";

export function getRoomContext(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ROOM_KEY);
}

export function enterRoom(roomId: string, destinationPath = "/"): void {
  window.localStorage.setItem(ROOM_KEY, roomId);
  window.location.assign(destinationPath);
}

export function leaveRoom(destinationPath = "/"): void {
  window.localStorage.removeItem(ROOM_KEY);
  window.location.assign(destinationPath);
}

export function isInRoom(): boolean {
  return !!getRoomContext();
}

// Dev escape hatches — paste these in the console:
//   classlabExitRoom()              leave the current room → home
//   classlabResetProject("id")      wipe progress for one project (current
//                                   namespace = whichever the teacher is in:
//                                   sandbox / room / student session)
//   classlabResetProject()          same, but prompts for the projectId
if (typeof window !== "undefined") {
  type Win = Window & {
    classlabExitRoom?: () => void;
    classlabResetProject?: (projectId?: string) => string;
  };
  const w = window as Win;

  w.classlabExitRoom = () => leaveRoom("/");

  // Reset the per-project slice in zustand. Clears completedTaskIds,
  // wonTaskIds, checkpointsSeen, currentTaskId, the App Lab blocks/pet,
  // workshop fills, rescued friends — everything keyed under that
  // projectId. Whatever namespace the teacher is in (sandbox vs a room
  // vs a student session) is the one that gets wiped, because the
  // store persist key is computed at module load from the current
  // context. Reloads after so the workspace shows a clean slate.
  w.classlabResetProject = (projectId) => {
    const id = projectId ?? window.prompt("Project id to reset?", "robo-big-day-out-v2");
    if (!id) return "cancelled";
    // Dynamic import so this doesn't pull store into every bundle.
    void import("@/store").then(({ useStore }) => {
      useStore.getState().resetProject(id);
      window.setTimeout(() => window.location.reload(), 100);
    });
    return `resetting "${id}" in this namespace…`;
  };
}
