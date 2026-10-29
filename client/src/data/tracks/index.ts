import { TrackSchema, type Track } from "./schema";
import aiStudio from "./ai-studio.json";
import codingFundamentals from "./coding-fundamentals.json";

/** Programme order: the track a Grades 3-5 child is in first, then the
 *  Grades 1-2 one. Both parse at import time (see schema.ts). */
export const TRACKS: Track[] = [aiStudio, codingFundamentals].map((t) => TrackSchema.parse(t));

export const getTrack = (id: string): Track | undefined => TRACKS.find((t) => t.id === id);

/** The track a module belongs to, if any manifest lists it. */
export const trackOfModule = (moduleId: string): Track | undefined =>
  TRACKS.find((t) => t.modules.some((m) => m.moduleId === moduleId));
