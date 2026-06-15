// Builds the text a teacher copies when sharing a student's play link.
//
// Before: the clipboard got a bare URL, so when a teacher pasted it into
// WhatsApp / email / an LMS note, the recipient saw a naked link with no
// context — which kid is this for? Now we copy a short friendly block
// that names the student and explains the link is permanent.
//
// Kept deliberately short so it still pastes cleanly into a chat bubble.
export function buildPlayLinkShare(studentName: string, url: string): string {
  const name = studentName.trim() || "your student";
  return `Hi! Here's the ClassLab link for ${name}:\n${url}\n\nSave it — it's ${name}'s forever bookmark for coding. 🚀`;
}
