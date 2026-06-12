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

// Dev escape hatch — paste `classlabExitRoom()` in the console to leave.
if (typeof window !== "undefined") {
  (window as unknown as { classlabExitRoom?: () => void }).classlabExitRoom = () => leaveRoom("/");
}
