// Pull a student's AI-generated images out of their persisted state blob.
// Shared by the teacher's room-detail panel and the live "watching" peek
// panel so both surface the same creations.
//
// Path: extra.appLabProjects[projectId].workshopFills[slot].imageUrl
// (the paint-rocket flow writes the same combined image to each slot, so
// we dedupe by URL). Defensive about every hop — partial/old blobs happen.

export type StudentAiImage = { url: string; prompt?: string; slot: string };

export function extractAiImages(
  extra: Record<string, unknown> | null | undefined,
  projectId: string,
): StudentAiImage[] {
  if (!extra || typeof extra !== "object") return [];
  const appLabProjects = (extra as { appLabProjects?: Record<string, unknown> }).appLabProjects;
  const proj = appLabProjects?.[projectId] as { workshopFills?: Record<string, unknown> } | undefined;
  const fills = proj?.workshopFills;
  if (!fills || typeof fills !== "object") return [];
  const out: StudentAiImage[] = [];
  const seen = new Set<string>();
  for (const [slot, raw] of Object.entries(fills)) {
    const fill = raw as { imageUrl?: string; prompt?: string } | null;
    const url = fill?.imageUrl;
    if (url && !seen.has(url)) {
      seen.add(url);
      out.push({ url, prompt: fill?.prompt, slot });
    }
  }
  return out;
}
