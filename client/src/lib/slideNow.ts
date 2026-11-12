/**
 * Which slide the class is looking at right now: written by the slide player (LabConceptsPanel), read by the
 * lesson rail's teacher brief (railTeacher.tsx) to show that slide's own teacher note (Suneet 2026-11-13:
 * "pause on each slide ... what should be the best experience there"). Not persisted: it is only "now".
 */
import { create } from "zustand";

type SlideNow = { taskId: string | null; index: number; set: (taskId: string | null, index: number) => void };

export const useSlideNow = create<SlideNow>((set) => ({
  taskId: null,
  index: 0,
  set: (taskId, index) => set({ taskId, index }),
}));
