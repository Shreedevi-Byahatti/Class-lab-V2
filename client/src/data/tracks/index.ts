import { TrackSchema, type Track } from "./schema";
import aiStudio from "./ai-studio.json";
import aiStudioG68 from "./ai-studio-g6-8.json";
import codingFundamentals from "./coding-fundamentals.json";

/** Programme order: the track a Grades 3-5 child is in first, then the
 *  Grades 1-2 one, then Grades 6-8 (its backdrop and Module 7 art are MOCK
 *  placeholders, client/public/mock-art/README.md). All parse at import time
 *  (see schema.ts). */
export const TRACKS: Track[] = [aiStudio, codingFundamentals, aiStudioG68].map((t) => TrackSchema.parse(t));

export const getTrack = (id: string): Track | undefined => TRACKS.find((t) => t.id === id);

/** The track a module belongs to, if any manifest lists it. */
export const trackOfModule = (moduleId: string): Track | undefined =>
  TRACKS.find((t) => t.modules.some((m) => m.moduleId === moduleId));

/** The track of a curriculum (`Track.curriculumId`), if one is written. */
export const trackOfCurriculum = (curriculumId: string): Track | undefined =>
  TRACKS.find((t) => t.curriculumId === curriculumId);
