/** Curriculum V2 AI02 (Suneet, 2026-12-08): no grade name on any screen a child sees for these lessons. Every
 *  other lesson keeps its grade label exactly as it shipped. */
export function showsGrade(lessonId: string | null | undefined): boolean {
  return !(lessonId ?? "").startsWith("ai02-");
}
