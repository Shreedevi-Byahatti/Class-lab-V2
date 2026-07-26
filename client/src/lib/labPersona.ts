// Dev-only persona preview for the Phase-2 lab pages (ideation branch).
// sessionStorage-backed so ALL lab pages (board, module detail, demo module)
// agree on the persona — the previous board-local toggle meant the student
// journey couldn't be QA'd end to end. Real student sessions always win.
import { isStudentSession } from "@/lib/studentSession";

const KEY = "classlab-dev-student-view";

/** True when the dev preview flag is set (teachers only; ignored for real students). */
export function isDevStudentView(): boolean {
  try {
    return typeof sessionStorage !== "undefined" && sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** The persona every lab page renders for: real student session OR dev preview. */
export function isStudentView(): boolean {
  return isStudentSession() || isDevStudentView();
}

/** Flip the dev preview and reload so every page re-renders consistently. */
export function toggleDevStudentView(): void {
  try {
    if (isDevStudentView()) sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, "1");
  } catch { /* private mode: no preview, no crash */ }
  window.location.reload();
}
