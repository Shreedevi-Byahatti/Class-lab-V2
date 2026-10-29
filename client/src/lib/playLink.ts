// Builds the text a teacher copies when sharing a student's play link.
//
// Before: the clipboard got a bare URL, so when a teacher pasted it into
// WhatsApp / email / an LMS note, the recipient saw a naked link with no
// context, which kid is this for? Now we copy a short friendly block
// that names the student and explains the link is permanent.
//
// Kept deliberately short so it still pastes cleanly into a chat bubble.
export function buildPlayLinkShare(studentName: string, url: string): string {
  const name = studentName.trim() || "your student";
  return `Hi! Here's the ClassLab link for ${name}:\n${url}\n\nSave it, it's ${name}'s forever bookmark for coding. 🚀`;
}

/** The origin a child's play link is built on. In `pnpm demo` the teacher
 *  works on localhost and children on 127.0.0.1 (two addresses, two separate
 *  logins, client/demo/README.md), so a link copied from the teacher's page
 *  must not switch the teacher's own browser to the child (QA1-17).
 *  Everywhere else: this page's origin, unchanged. */
export function playOrigin(): string {
  if (typeof window === "undefined") return "";
  const { origin, hostname } = window.location;
  if (import.meta.env.VITE_CLASSLAB_DEMO === "1" && hostname === "localhost") return origin.replace("//localhost", "//127.0.0.1");
  return origin;
}
